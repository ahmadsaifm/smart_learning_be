const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { hasAnyPosition, isHomeroomOf } = require("../utils/positions");
const { monthRange } = require("../utils/attendance");

const EMPTY_COUNTS = { present: 0, late: 0, excused: 0, absent: 0 };

function summarize(student, entry, extra = {}) {
  const counts = entry || EMPTY_COUNTS;
  const total =
    counts.present + counts.late + counts.excused + counts.absent;

  return {
    id: student.id,
    name: student.user?.name,
    nisn: student.nisn,
    ...extra,
    present: counts.present,
    late: counts.late,
    excused: counts.excused,
    absent: counts.absent,
    total,
    percentage: total > 0 ? Math.round((counts.present / total) * 100) : 0,
  };
}

exports.attendance = async (actor, filters = {}) => {
  const { classId, periodId } = filters;

  if (!classId) {
    throw new AppError(400, "classId wajib diisi");
  }

  const schoolClass = await prisma.schoolClass.findUnique({
    where: { id: classId },
  });

  if (!schoolClass) {
    throw new AppError(404, "Kelas tidak ditemukan");
  }

  const allowed =
    (await hasAnyPosition(actor, "bp_bk", "kesiswaan")) ||
    (await isHomeroomOf(actor, classId));

  if (!allowed) {
    throw new AppError(403, "Anda tidak berhak melihat absensi kelas ini");
  }

  const recordWhere = { classId };
  if (periodId) recordWhere.periodId = periodId;
  if (filters.month) recordWhere.date = monthRange(filters.month);

  const [students, records] = await Promise.all([
    prisma.student.findMany({
      where: { classId },
      include: {
        user: { select: { name: true } },
      },
      orderBy: { user: { name: "asc" } },
    }),

    prisma.dailyAttendance.findMany({
      where: recordWhere,
      select: { studentId: true, status: true },
    }),
  ]);

  const counts = new Map();

  for (const item of records) {
    const entry = counts.get(item.studentId) || { ...EMPTY_COUNTS };
    entry[item.status] = (entry[item.status] || 0) + 1;
    counts.set(item.studentId, entry);
  }

  return {
    classInfo: { id: schoolClass.id, name: schoolClass.name },
    month: filters.month || null,
    students: students.map((student) =>
      summarize(student, counts.get(student.id)),
    ),
  };
};

exports.students = async (actor, filters = {}) => {
  if (!(await hasAnyPosition(actor, "bp_bk", "kesiswaan"))) {
    throw new AppError(
      403,
      "Anda tidak berhak melihat data monitoring siswa",
    );
  }

  const studentWhere = {};
  if (filters.classId) studentWhere.classId = filters.classId;

  const students = await prisma.student.findMany({
    where: studentWhere,
    include: {
      user: { select: { name: true } },
      class: true,
    },
    orderBy: { user: { name: "asc" } },
  });

  const studentIds = students.map((student) => student.id);

  const attendanceWhere = { studentId: { in: studentIds } };
  const violationWhere = { studentId: { in: studentIds } };

  if (filters.periodId) {
    attendanceWhere.periodId = filters.periodId;
    violationWhere.periodId = filters.periodId;
  }

  const [records, violations] = await Promise.all([
    prisma.dailyAttendance.findMany({
      where: attendanceWhere,
      select: { studentId: true, status: true },
    }),

    prisma.violation.findMany({
      where: violationWhere,
      select: { studentId: true, points: true, status: true },
    }),
  ]);

  const attendanceCounts = new Map();

  for (const item of records) {
    const entry = attendanceCounts.get(item.studentId) || {
      ...EMPTY_COUNTS,
    };

    entry[item.status] = (entry[item.status] || 0) + 1;
    attendanceCounts.set(item.studentId, entry);
  }

  const violationStats = new Map();

  for (const item of violations) {
    const entry = violationStats.get(item.studentId) || {
      violationCount: 0,
      openViolationCount: 0,
      violationPoints: 0,
    };

    entry.violationCount += 1;
    entry.violationPoints += item.points || 0;

    if (item.status !== "resolved") {
      entry.openViolationCount += 1;
    }

    violationStats.set(item.studentId, entry);
  }

  return {
    students: students.map((student) =>
      summarize(student, attendanceCounts.get(student.id), {
        class: student.class
          ? { id: student.class.id, name: student.class.name }
          : null,
        ...(violationStats.get(student.id) || {
          violationCount: 0,
          openViolationCount: 0,
          violationPoints: 0,
        }),
      }),
    ),
  };
};

exports.kbm = async (actor, filters = {}) => {
  if (!(await hasAnyPosition(actor, "kurikulum", "kepala_sekolah"))) {
    throw new AppError(403, "Anda tidak berhak melihat monitoring KBM");
  }

  const teachingWhere = {};

  if (filters.classId) teachingWhere.classId = filters.classId;
  if (filters.subjectId) teachingWhere.subjectId = filters.subjectId;
  if (filters.teacherId) teachingWhere.teacherId = filters.teacherId;

  const teachings = await prisma.teaching.findMany({
    where: teachingWhere,
    include: {
      teacher: { include: { user: { select: { id: true, name: true } } } },
      subject: true,
      class: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const ids = teachings.map((item) => item.id);
  const emptySummary = {
    teachings: 0,
    meetings: 0,
    attendanceRecords: 0,
    journals: 0,
    documents: 0,
    materials: 0,
    assignments: 0,
  };

  if (ids.length === 0) {
    return { periodId: filters.periodId || null, teachings: [], summary: emptySummary };
  }

  const periodId = filters.periodId || undefined;
  const periodFilter = periodId ? { periodId } : {};

  const materialWhere = { teachingId: { in: ids } };

  if (periodId) {
    const period = await prisma.academicPeriod.findUnique({
      where: { id: periodId },
      select: { startDate: true, endDate: true },
    });

    if (period) {
      materialWhere.createdAt = {
        gte: period.startDate,
        lte: period.endDate,
      };
    }
  }

  const [attendances, journals, documents, materials, assignments] =
    await Promise.all([
      prisma.attendance.findMany({
        where: { teachingId: { in: ids }, ...periodFilter },
        select: { teachingId: true, date: true },
      }),
      prisma.teachingJournal.findMany({
        where: { teachingId: { in: ids }, ...periodFilter },
        select: { teachingId: true },
      }),
      prisma.teachingDocument.findMany({
        where: { teachingId: { in: ids }, ...periodFilter },
        select: { teachingId: true },
      }),
      prisma.material.findMany({
        where: materialWhere,
        select: { teachingId: true },
      }),
      prisma.assignment.findMany({
        where: { teachingId: { in: ids }, ...periodFilter },
        select: { teachingId: true },
      }),
    ]);

  const stats = new Map();
  const ensureStats = (id) => {
    if (!stats.has(id)) {
      stats.set(id, {
        dates: new Set(),
        attendanceRecords: 0,
        journals: 0,
        documents: 0,
        materials: 0,
        assignments: 0,
      });
    }

    return stats.get(id);
  };

  for (const item of attendances) {
    const entry = ensureStats(item.teachingId);
    entry.attendanceRecords += 1;
    entry.dates.add(String(item.date).slice(0, 10));
  }

  for (const item of journals) ensureStats(item.teachingId).journals += 1;
  for (const item of documents) ensureStats(item.teachingId).documents += 1;
  for (const item of materials) ensureStats(item.teachingId).materials += 1;
  for (const item of assignments) ensureStats(item.teachingId).assignments += 1;

  const rows = teachings.map((teaching) => {
    const entry = stats.get(teaching.id);

    return {
      id: teaching.id,
      teacher: {
        id: teaching.teacher?.user?.id,
        name: teaching.teacher?.user?.name,
      },
      subject: {
        id: teaching.subject?.id,
        name: teaching.subject?.name,
      },
      class: {
        id: teaching.class?.id,
        name: teaching.class?.name,
      },
      meetings: entry ? entry.dates.size : 0,
      attendanceRecords: entry?.attendanceRecords || 0,
      journals: entry?.journals || 0,
      documents: entry?.documents || 0,
      materials: entry?.materials || 0,
      assignments: entry?.assignments || 0,
    };
  });

  return {
    periodId: periodId || null,
    teachings: rows,
    summary: {
      teachings: rows.length,
      meetings: rows.reduce((total, row) => total + row.meetings, 0),
      attendanceRecords: rows.reduce(
        (total, row) => total + row.attendanceRecords,
        0,
      ),
      journals: rows.reduce((total, row) => total + row.journals, 0),
      documents: rows.reduce((total, row) => total + row.documents, 0),
      materials: rows.reduce((total, row) => total + row.materials, 0),
      assignments: rows.reduce((total, row) => total + row.assignments, 0),
    },
  };
};

exports.materials = async (actor, filters = {}) => {
  if (!(await hasAnyPosition(actor, "kurikulum", "kepala_sekolah"))) {
    throw new AppError(
      403,
      "Anda tidak berhak melihat monitoring materi",
    );
  }

  const where = {};

  if (filters.teachingId) where.teachingId = filters.teachingId;

  if (filters.periodId) {
    const period = await prisma.academicPeriod.findUnique({
      where: { id: filters.periodId },
      select: { startDate: true, endDate: true },
    });

    if (!period) {
      throw new AppError(404, "Tahun ajaran tidak ditemukan");
    }

    where.createdAt = {
      gte: period.startDate,
      lte: period.endDate,
    };
  }

  const teachingFilter = {};

  if (filters.classId) teachingFilter.classId = filters.classId;
  if (filters.subjectId) teachingFilter.subjectId = filters.subjectId;
  if (filters.teacherId) teachingFilter.teacherId = filters.teacherId;

  if (Object.keys(teachingFilter).length > 0) {
    where.teaching = teachingFilter;
  }

  return prisma.material.findMany({
    where,
    include: {
      teaching: {
        include: {
          subject: true,
          class: true,
          teacher: {
            include: { user: { select: { id: true, name: true } } },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

exports.inventory = async (actor) => {
  if (!(await hasAnyPosition(actor, "sarpras", "kepala_sekolah"))) {
    throw new AppError(
      403,
      "Anda tidak berhak melihat monitoring inventaris",
    );
  }

  const items = await prisma.inventoryItem.findMany({
    include: { class: { select: { id: true, name: true } } },
  });

  const summary = {
    totalRecords: items.length,
    totalQuantity: 0,
    byCondition: { good: 0, minor_damage: 0, broken: 0 },
    byLocation: { school: 0, class: 0 },
  };

  const classMap = new Map();

  for (const item of items) {
    summary.totalQuantity += item.quantity;

    if (summary.byCondition[item.condition] !== undefined) {
      summary.byCondition[item.condition] += item.quantity;
    }

    summary.byLocation[item.locationType] =
      (summary.byLocation[item.locationType] || 0) + item.quantity;

    if (item.locationType === "class" && item.classId) {
      const entry = classMap.get(item.classId) || {
        classId: item.classId,
        className: item.class?.name || "-",
        quantity: 0,
        items: 0,
      };

      entry.quantity += item.quantity;
      entry.items += 1;
      classMap.set(item.classId, entry);
    }
  }

  return {
    summary,
    byClass: [...classMap.values()].sort((a, b) =>
      a.className.localeCompare(b.className),
    ),
  };
};

exports.overview = async (actor) => {
  if (!(await hasAnyPosition(actor, "kepala_sekolah"))) {
    throw new AppError(403, "Anda tidak berhak melihat ringkasan sekolah");
  }

  const activePeriod = await prisma.academicPeriod.findFirst({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  const [
    users,
    teachers,
    students,
    classes,
    teachings,
    materials,
    assignments,
    submissions,
    attendances,
    journals,
    documents,
    schedules,
    violationGroups,
    procurementGroups,
    approvalGroups,
    inventoryItems,
    recentAudit,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.teacher.count(),
    prisma.student.count(),
    prisma.schoolClass.count(),
    prisma.teaching.count(),
    prisma.material.count(),
    prisma.assignment.count(),
    prisma.submission.count(),
    prisma.attendance.count(),
    prisma.teachingJournal.count(),
    prisma.teachingDocument.count(),
    prisma.schedule.count(),
    prisma.violation.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.procurementRequest.groupBy({
      by: ["status"],
      _count: { _all: true },
      _sum: { estimatedCost: true },
    }),
    prisma.approvalRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.inventoryItem.findMany({
      select: { quantity: true, condition: true, locationType: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { user: { select: { id: true, name: true } } },
    }),
  ]);

  const violations = { reported: 0, in_progress: 0, resolved: 0 };

  for (const row of violationGroups) {
    violations[row.status] = row._count._all;
  }

  const procurement = {
    draft: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    estimatedCost: { draft: 0, submitted: 0, approved: 0, rejected: 0 },
  };

  for (const row of procurementGroups) {
    procurement[row.status] = row._count._all;
    procurement.estimatedCost[row.status] = row._sum?.estimatedCost || 0;
  }

  const approvals = { pending: 0, approved: 0, rejected: 0 };

  for (const row of approvalGroups) {
    approvals[row.status] = row._count._all;
  }

  const inventory = {
    totalQuantity: 0,
    good: 0,
    minor_damage: 0,
    broken: 0,
    school: 0,
    class: 0,
  };

  for (const item of inventoryItems) {
    inventory.totalQuantity += item.quantity;

    if (inventory[item.condition] !== undefined) {
      inventory[item.condition] += item.quantity;
    }

    if (inventory[item.locationType] !== undefined) {
      inventory[item.locationType] += item.quantity;
    }
  }

  return {
    period: activePeriod,
    counts: {
      users,
      teachers,
      students,
      classes,
      teachings,
      materials,
      assignments,
      submissions,
      attendances,
      journals,
      documents,
      schedules,
    },
    violations,
    procurement,
    approvals,
    inventory,
    recentAudit: recentAudit.map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      entityId: row.entityId,
      meta: row.meta,
      createdAt: row.createdAt,
      user: row.user,
    })),
  };
};

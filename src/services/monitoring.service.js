const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { hasAnyPosition, isHomeroomOf } = require("../utils/positions");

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

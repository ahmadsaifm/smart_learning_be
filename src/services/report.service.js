const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

function teachingWhere(actor, filters, ignoreTeacher = false) {
  const where = {};

  if (actor.role === "teacher" && !ignoreTeacher) {
    where.teacher = { userId: actor.id };
  }

  if (filters.teachingId) where.id = filters.teachingId;
  if (filters.classId) where.classId = filters.classId;
  if (filters.subjectId) where.subjectId = filters.subjectId;

  return where;
}

async function getScopeTeachings(actor, filters, ignoreTeacher = false) {
  return prisma.teaching.findMany({
    where: teachingWhere(actor, filters, ignoreTeacher),

    select: {
      id: true,
      classId: true,
    },
  });
}

async function getClassOrThrow(classId) {
  if (!classId) {
    throw new AppError(400, "classId wajib diisi");
  }

  const schoolClass = await prisma.schoolClass.findUnique({
    where: { id: classId },
  });

  if (!schoolClass) {
    throw new AppError(404, "Kelas tidak ditemukan");
  }

  return schoolClass;
}

async function resolveTeacherClassAccess(actor, classId) {
  if (actor.role !== "teacher") return { homeroom: false };

  const [teaching, homeroom] = await Promise.all([
    prisma.teaching.findFirst({
      where: {
        classId,
        teacher: { userId: actor.id },
      },
      select: { id: true },
    }),

    prisma.staffAssignment.findFirst({
      where: {
        userId: actor.id,
        position: "wali_kelas",
        classId,
        period: { isActive: true },
      },
      select: { id: true },
    }),
  ]);

  if (!teaching && !homeroom) {
    throw new AppError(403, "Anda tidak berhak melihat kelas ini");
  }

  return { homeroom: Boolean(homeroom) };
}

exports.grades = async (actor, filters) => {
  const schoolClass = await getClassOrThrow(filters.classId);
  const { homeroom } = await resolveTeacherClassAccess(actor, filters.classId);
  const teachings = await getScopeTeachings(
    actor,
    {
      classId: filters.classId,
      subjectId: filters.subjectId,
      teachingId: filters.teachingId,
    },
    homeroom,
  );

  const teachingIds = teachings.map((item) => item.id);

  const assignmentWhere = {
    teachingId: { in: teachingIds },
  };

  if (filters.periodId) assignmentWhere.periodId = filters.periodId;

  const assignments = await prisma.assignment.findMany({
    where: assignmentWhere,

    include: {
      teaching: {
        include: {
          subject: true,
        },
      },
    },

    orderBy: {
      deadline: "asc",
    },
  });

  const assignmentIds = assignments.map((item) => item.id);

  const [students, submissions] = await Promise.all([
    prisma.student.findMany({
      where: { classId: filters.classId },

      include: {
        user: {
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        user: {
          name: "asc",
        },
      },
    }),

    prisma.submission.findMany({
      where: {
        assignmentId: { in: assignmentIds },
      },

      select: {
        assignmentId: true,
        studentId: true,
        score: true,
        submittedAt: true,
      },
    }),
  ]);

  const submissionMap = new Map();

  for (const submission of submissions) {
    submissionMap.set(
      `${submission.assignmentId}:${submission.studentId}`,
      submission,
    );
  }

  const rows = students.map((student) => {
    const scores = {};
    const scoreValues = [];
    let submittedCount = 0;

    for (const assignment of assignments) {
      const submission = submissionMap.get(
        `${assignment.id}:${student.id}`,
      );

      scores[assignment.id] = submission
        ? {
            score: submission.score,
            submitted: true,
            submittedAt: submission.submittedAt,
          }
        : {
            score: null,
            submitted: false,
            submittedAt: null,
          };

      if (submission) submittedCount += 1;

      if (
        submission &&
        submission.score !== null &&
        submission.score !== undefined
      ) {
        scoreValues.push(submission.score);
      }
    }

    const average =
      scoreValues.length > 0
        ? Math.round(
            scoreValues.reduce((total, value) => total + value, 0) /
              scoreValues.length,
          )
        : null;

    return {
      id: student.id,
      name: student.user?.name,
      nisn: student.nisn,
      scores,
      average,
      submittedCount,
      gradedCount: scoreValues.length,
    };
  });

  return {
    classInfo: {
      id: schoolClass.id,
      name: schoolClass.name,
    },

    assignments: assignments.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      type: assignment.type,
      deadline: assignment.deadline,
      subject: assignment.teaching?.subject?.name,
    })),

    students: rows,
  };
};

exports.attendance = async (actor, filters) => {
  const schoolClass = await getClassOrThrow(filters.classId);
  const { homeroom } = await resolveTeacherClassAccess(actor, filters.classId);
  const teachings = await getScopeTeachings(
    actor,
    {
      classId: filters.classId,
      subjectId: filters.subjectId,
      teachingId: filters.teachingId,
    },
    homeroom,
  );

  const teachingIds = teachings.map((item) => item.id);

  const where = {
    teachingId: { in: teachingIds },
  };

  if (filters.periodId) where.periodId = filters.periodId;

  const [students, attendances] = await Promise.all([
    prisma.student.findMany({
      where: { classId: filters.classId },

      include: {
        user: {
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        user: {
          name: "asc",
        },
      },
    }),

    prisma.attendance.findMany({
      where,

      select: {
        studentId: true,
        status: true,
      },
    }),
  ]);

  const counts = new Map();

  for (const item of attendances) {
    const entry = counts.get(item.studentId) || {
      present: 0,
      late: 0,
      excused: 0,
      absent: 0,
    };

    entry[item.status] = (entry[item.status] || 0) + 1;
    counts.set(item.studentId, entry);
  }

  const rows = students.map((student) => {
    const entry = counts.get(student.id) || {
      present: 0,
      late: 0,
      excused: 0,
      absent: 0,
    };

    const total = entry.present + entry.late + entry.excused + entry.absent;

    return {
      id: student.id,
      name: student.user?.name,
      nisn: student.nisn,
      ...entry,
      total,
      percentage: total > 0 ? Math.round((entry.present / total) * 100) : 0,
    };
  });

  return {
    classInfo: {
      id: schoolClass.id,
      name: schoolClass.name,
    },
    students: rows,
  };
};

exports.journals = async (actor, filters) => {
  const teachings = await getScopeTeachings(actor, {
    teachingId: filters.teachingId,
    classId: filters.classId,
    subjectId: filters.subjectId,
  });

  const teachingIds = teachings.map((item) => item.id);

  const where = {
    teachingId: { in: teachingIds },
  };

  if (filters.periodId) where.periodId = filters.periodId;

  return prisma.teachingJournal.findMany({
    where,

    include: {
      teaching: {
        include: {
          subject: true,
          class: true,
          teacher: {
            include: {
              user: true,
            },
          },
        },
      },
    },

    orderBy: {
      date: "desc",
    },
  });
};

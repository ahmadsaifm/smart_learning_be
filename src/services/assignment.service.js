const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");

const teachingInclude = {
  subject: true,
  class: true,
  teacher: {
    include: {
      user: true,
    },
  },
};

async function getAssignmentOrThrow(id) {
  const assignment = await prisma.assignment.findUnique({
    where: { id },

    include: {
      teaching: {
        include: {
          teacher: true,
        },
      },
    },
  });

  if (!assignment) {
    throw new AppError(404, "Tugas tidak ditemukan");
  }

  return assignment;
}

function ensureOwner(assignment, actor) {
  if (
    actor.role === "teacher" &&
    assignment.teaching.teacher.userId !== actor.id
  ) {
    throw new AppError(403, "Anda tidak berhak mengubah tugas ini");
  }
}

exports.create = async (payload) => {
  const teaching = await prisma.teaching.findUnique({
    where: { id: payload.teachingId },
  });

  if (!teaching) {
    throw new AppError(404, "Teaching tidak ditemukan");
  }

  const periodId = await resolvePeriodId(payload.periodId);

  return prisma.assignment.create({
    data: {
      teachingId: payload.teachingId,
      periodId,
      title: payload.title,
      description: payload.description,
      fileUrl: payload.fileUrl,
      type: payload.type ?? "file",
      deadline: payload.deadline,
    },

    include: {
      teaching: {
        include: teachingInclude,
      },

      period: true,
    },
  });
};

exports.findAll = async (teachingId, classId) => {
  const where = {};

  if (teachingId) where.teachingId = teachingId;
  if (classId) where.teaching = { classId };

  return prisma.assignment.findMany({
    where,

    include: {
      teaching: {
        include: teachingInclude,
      },

      period: true,
    },

    orderBy: {
      deadline: "asc",
    },
  });
};

exports.findById = async (id, options = {}) => {
  const assignment = await prisma.assignment.findUnique({
    where: { id },

    include: {
      teaching: {
        include: teachingInclude,
      },

      period: true,

      questions: {
        orderBy: {
          order: "asc",
        },
      },

      submissions: {
        where: options.studentId ? { studentId: options.studentId } : undefined,

        include: {
          student: {
            include: {
              user: true,
              class: true,
            },
          },

          answers: true,
        },
      },
    },
  });

  if (!assignment) return null;

  if (!options.includeAnswerKey) {
    assignment.questions = assignment.questions.map((question) => {
      const { correctAnswer, ...rest } = question;

      return rest;
    });
  }

  return assignment;
};

exports.update = async (id, payload, actor) => {
  const assignment = await getAssignmentOrThrow(id);

  ensureOwner(assignment, actor);

  const data = {};

  if (payload.title !== undefined) data.title = payload.title;
  if (payload.description !== undefined) data.description = payload.description;
  if (payload.fileUrl !== undefined) data.fileUrl = payload.fileUrl;
  if (payload.type !== undefined) data.type = payload.type;

  if (payload.periodId !== undefined) {
    data.periodId = await resolvePeriodId(payload.periodId);
  }

  if (payload.deadline !== undefined) {
    const deadline = new Date(payload.deadline);

    if (Number.isNaN(deadline.getTime())) {
      throw new AppError(400, "Deadline tidak valid");
    }

    data.deadline = deadline;
  }

  return prisma.assignment.update({
    where: { id },
    data,

    include: {
      teaching: {
        include: teachingInclude,
      },

      period: true,
    },
  });
};

exports.remove = async (id, actor) => {
  const assignment = await getAssignmentOrThrow(id);

  ensureOwner(assignment, actor);

  await prisma.$transaction([
    prisma.submission.deleteMany({
      where: { assignmentId: id },
    }),

    prisma.assignment.delete({
      where: { id },
    }),
  ]);

  return { message: "Tugas dihapus" };
};

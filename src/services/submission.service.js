const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

exports.create = async (payload) => {
  const existingSubmission = await prisma.submission.findFirst({
    where: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
    },
  });

  if (existingSubmission) {
    throw new AppError(409, "Siswa sudah submit tugas ini");
  }

  return prisma.submission.create({
    data: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
      fileUrl: payload.fileUrl,
    },

    include: {
      assignment: true,
      student: {
        include: {
          user: true,
        },
      },
    },
  });
};

exports.findByAssignment = async (assignmentId) => {
  return prisma.submission.findMany({
    where: {
      assignmentId,
    },

    include: {
      student: {
        include: {
          user: true,
        },
      },
    },

    orderBy: {
      submittedAt: "desc",
    },
  });
};

exports.findMine = async (userId) => {
  const student = await prisma.student.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!student) return [];

  return prisma.submission.findMany({
    where: { studentId: student.id },

    include: {
      assignment: {
        include: {
          teaching: {
            include: {
              subject: true,
              class: true,
            },
          },
        },
      },
    },

    orderBy: {
      submittedAt: "desc",
    },
  });
};

exports.updateScore = async (id, score) => {
  const submission = await prisma.submission.findUnique({
    where: { id },
  });

  if (!submission) {
    throw new AppError(404, "Submission tidak ditemukan");
  }

  return prisma.submission.update({
    where: { id },

    data: {
      score,
    },

    include: {
      assignment: true,
      student: {
        include: {
          user: true,
        },
      },
    },
  });
};

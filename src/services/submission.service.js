const prisma = require("../prisma/client");

exports.create = async (payload) => {
  const existingSubmission = await prisma.submission.findFirst({
    where: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
    },
  });

  if (existingSubmission) {
    throw new Error("Siswa sudah submit tugas ini");
  }

  return prisma.submission.create({
    data: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
      fileUrl: payload.fileUrl,
    },

    include: {
      assignment: true,
      student: true,
    },
  });
};

exports.findByAssignment = async (assignmentId) => {
  return prisma.submission.findMany({
    where: {
      assignmentId,
    },

    include: {
      student: true,
      grade: true,
    },
  });
};

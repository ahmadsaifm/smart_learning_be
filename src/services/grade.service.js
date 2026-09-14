const prisma = require("../prisma/client");

exports.create = async (payload) => {
  const existingGrade = await prisma.grade.findFirst({
    where: {
      submissionId: payload.submissionId,
    },
  });

  if (existingGrade) {
    throw new Error("Submission sudah dinilai");
  }

  return prisma.grade.create({
    data: {
      submissionId: payload.submissionId,
      score: payload.score,
      feedback: payload.feedback,
    },

    include: {
      submission: {
        include: {
          student: true,
          assignment: true,
        },
      },
    },
  });
};

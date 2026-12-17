const prisma = require("../prisma/client");

exports.findAll = async (classId) => {
  return prisma.student.findMany({
    where: classId ? { classId } : undefined,

    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      class: true,
    },

    orderBy: {
      user: {
        name: "asc",
      },
    },
  });
};

exports.findByUserId = async (userId) => {
  return prisma.student.findUnique({
    where: { userId },

    include: {
      class: true,
    },
  });
};

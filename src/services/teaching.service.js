const prisma = require("../prisma/client");

exports.findAll = async (filters = {}) => {
  const where = {};

  if (filters.teacherId) where.teacherId = filters.teacherId;
  if (filters.classId) where.classId = filters.classId;
  if (filters.subjectId) where.subjectId = filters.subjectId;

  return prisma.teaching.findMany({
    where,

    include: {
      teacher: {
        include: {
          user: true,
        },
      },

      subject: true,
      class: true,
    },

    orderBy: {
      createdAt: "desc",
    },
  });
};

exports.create = async (payload) => {
  const existingTeaching = await prisma.teaching.findFirst({
    where: {
      teacherId: payload.teacherId,
      subjectId: payload.subjectId,
      classId: payload.classId,
    },
  });

  if (existingTeaching) {
    throw new Error("Pengajaran ini sudah ada");
  }

  return prisma.teaching.create({
    data: {
      teacherId: payload.teacherId,
      subjectId: payload.subjectId,
      classId: payload.classId,
    },

    include: {
      teacher: {
        include: {
          user: true,
        },
      },

      subject: true,
      class: true,
    },
  });
};

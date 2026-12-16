const prisma = require("../prisma/client");

const teachingInclude = {
  subject: true,
  class: true,
  teacher: {
    include: {
      user: true,
    },
  },
};

exports.create = async (payload) => {
  const teaching = await prisma.teaching.findUnique({
    where: { id: payload.teachingId },
  });

  if (!teaching) {
    throw new Error("Teaching tidak ditemukan");
  }

  return prisma.assignment.create({
    data: {
      teachingId: payload.teachingId,
      title: payload.title,
      description: payload.description,
      fileUrl: payload.fileUrl,
      deadline: new Date(payload.deadline),
    },

    include: {
      teaching: {
        include: teachingInclude,
      },
    },
  });
};

exports.findAll = async (teachingId) => {
  return prisma.assignment.findMany({
    where: teachingId ? { teachingId } : undefined,

    include: {
      teaching: {
        include: teachingInclude,
      },
    },

    orderBy: {
      deadline: "asc",
    },
  });
};

exports.findById = async (id) => {
  return prisma.assignment.findUnique({
    where: { id },

    include: {
      teaching: {
        include: teachingInclude,
      },

      submissions: {
        include: {
          student: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  });
};

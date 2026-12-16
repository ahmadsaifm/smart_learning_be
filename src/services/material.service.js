const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

const teachingInclude = {
  subject: true,
  class: true,
  teacher: {
    include: {
      user: true,
    },
  },
};

exports.findAll = async (teachingId) => {
  return prisma.material.findMany({
    where: teachingId ? { teachingId } : undefined,

    include: {
      teaching: {
        include: teachingInclude,
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });
};

exports.create = async (payload) => {
  const teaching = await prisma.teaching.findUnique({
    where: { id: payload.teachingId },
  });

  if (!teaching) {
    throw new AppError(404, "Teaching tidak ditemukan");
  }

  return prisma.material.create({
    data: {
      teachingId: payload.teachingId,
      title: payload.title,
      description: payload.description,
      fileUrl: payload.fileUrl,
    },

    include: {
      teaching: {
        include: teachingInclude,
      },
    },
  });
};

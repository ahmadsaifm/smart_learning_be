const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

const include = {
  teacher: {
    include: {
      user: true,
    },
  },

  subject: true,
  class: true,
};

exports.findAll = async (filters = {}) => {
  const where = {};

  if (filters.teacherId) where.teacherId = filters.teacherId;
  if (filters.classId) where.classId = filters.classId;
  if (filters.subjectId) where.subjectId = filters.subjectId;

  return prisma.teaching.findMany({
    where,

    include,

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
    throw new AppError(409, "Pengajaran ini sudah ada");
  }

  return prisma.teaching.create({
    data: {
      teacherId: payload.teacherId,
      subjectId: payload.subjectId,
      classId: payload.classId,
    },

    include,
  });
};

exports.update = async (id, payload) => {
  const teaching = await prisma.teaching.findUnique({
    where: { id },
  });

  if (!teaching) {
    throw new AppError(404, "Pengajaran tidak ditemukan");
  }

  const duplicate = await prisma.teaching.findFirst({
    where: {
      teacherId: payload.teacherId,
      subjectId: payload.subjectId,
      classId: payload.classId,
      NOT: { id },
    },
  });

  if (duplicate) {
    throw new AppError(409, "Pengajaran ini sudah ada");
  }

  return prisma.teaching.update({
    where: { id },

    data: {
      teacherId: payload.teacherId,
      subjectId: payload.subjectId,
      classId: payload.classId,
    },

    include,
  });
};

exports.remove = async (id) => {
  const teaching = await prisma.teaching.findUnique({
    where: { id },
  });

  if (!teaching) {
    throw new AppError(404, "Pengajaran tidak ditemukan");
  }

  return prisma.teaching.delete({
    where: { id },
  });
};

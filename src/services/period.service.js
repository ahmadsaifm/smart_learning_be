const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

function parseDates(payload) {
  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new AppError(400, "Tanggal mulai/selesai tidak valid");
  }

  if (endDate <= startDate) {
    throw new AppError(400, "Tanggal selesai harus setelah tanggal mulai");
  }

  return { startDate, endDate };
}

exports.findAll = async () => {
  return prisma.academicPeriod.findMany({
    orderBy: {
      startDate: "desc",
    },
  });
};

exports.create = async (payload) => {
  const dates = parseDates(payload);
  const isActive = Boolean(payload.isActive);

  return prisma.$transaction(async (tx) => {
    if (isActive) {
      await tx.academicPeriod.updateMany({
        data: { isActive: false },
      });
    }

    return tx.academicPeriod.create({
      data: {
        name: payload.name,
        startDate: dates.startDate,
        endDate: dates.endDate,
        isActive,
      },
    });
  });
};

exports.update = async (id, payload) => {
  const dates = parseDates(payload);
  const isActive = Boolean(payload.isActive);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.academicPeriod.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(404, "Tahun ajaran tidak ditemukan");
    }

    if (isActive) {
      await tx.academicPeriod.updateMany({
        where: { NOT: { id } },
        data: { isActive: false },
      });
    }

    return tx.academicPeriod.update({
      where: { id },

      data: {
        name: payload.name,
        startDate: dates.startDate,
        endDate: dates.endDate,
        isActive,
      },
    });
  });
};

exports.remove = async (id) => {
  return prisma.academicPeriod.delete({
    where: { id },
  });
};

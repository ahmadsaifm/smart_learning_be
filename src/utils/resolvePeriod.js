const prisma = require("../prisma/client");
const AppError = require("./appError");

async function resolvePeriodId(periodId) {
  if (periodId) {
    const period = await prisma.academicPeriod.findUnique({
      where: { id: periodId },
    });

    if (!period) {
      throw new AppError(404, "Tahun ajaran tidak ditemukan");
    }

    return period.id;
  }

  const active = await prisma.academicPeriod.findFirst({
    where: { isActive: true },
  });

  return active?.id ?? null;
}

module.exports = { resolvePeriodId };

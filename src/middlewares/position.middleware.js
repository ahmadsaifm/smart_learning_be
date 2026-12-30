const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

function requirePosition(...positions) {
  return async (req, res, next) => {
    if (!req.user) {
      throw new AppError(401, "Token tidak ditemukan");
    }

    if (req.user.role === "admin") {
      return next();
    }

    const activePeriod = await prisma.academicPeriod.findFirst({
      where: { isActive: true },
      select: { id: true },
    });

    if (!activePeriod) {
      throw new AppError(403, "Akses ditolak: tahun ajaran aktif belum ada");
    }

    const assignment = await prisma.staffAssignment.findFirst({
      where: {
        userId: req.user.id,
        position: { in: positions },
        periodId: activePeriod.id,
      },
    });

    if (!assignment) {
      throw new AppError(403, "Akses ditolak: jabatan tidak sesuai");
    }

    next();
  };
}

module.exports = { requirePosition };

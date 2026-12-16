const prisma = require("../prisma/client");
const AppError = require("./appError");

async function ensureTeachingAccess(teachingId, actor) {
  const teaching = await prisma.teaching.findUnique({
    where: { id: teachingId },

    include: {
      teacher: true,
    },
  });

  if (!teaching) {
    throw new AppError(404, "Pengajaran tidak ditemukan");
  }

  if (actor.role === "teacher" && teaching.teacher.userId !== actor.id) {
    throw new AppError(403, "Anda tidak berhak mengelola pengajaran ini");
  }

  return teaching;
}

module.exports = { ensureTeachingAccess };

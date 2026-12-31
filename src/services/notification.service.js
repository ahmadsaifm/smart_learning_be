const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

exports.findAll = async (actor) => {
  return prisma.notification.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
};

exports.markRead = async (actor, id) => {
  const existing = await prisma.notification.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Notifikasi tidak ditemukan");
  }

  if (existing.userId !== actor.id) {
    throw new AppError(403, "Anda tidak berhak mengakses notifikasi ini");
  }

  return prisma.notification.update({
    where: { id },
    data: { readAt: existing.readAt || new Date() },
  });
};

exports.markAllRead = async (actor) => {
  const result = await prisma.notification.updateMany({
    where: { userId: actor.id, readAt: null },
    data: { readAt: new Date() },
  });

  return { updated: result.count };
};

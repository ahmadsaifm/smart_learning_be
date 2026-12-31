const prisma = require("../prisma/client");

exports.findAll = async (filters = {}) => {
  const where = {};

  if (filters.action) where.action = filters.action;
  if (filters.entity) where.entity = filters.entity;
  if (filters.userId) where.userId = filters.userId;

  const take = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);

  return prisma.auditLog.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
};

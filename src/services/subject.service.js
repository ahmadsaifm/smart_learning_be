const prisma = require("../prisma/client");

exports.findAll = async () => {
  return prisma.subject.findMany({
    orderBy: {
      name: "asc",
    },
  });
};

exports.create = async (payload) => {
  return prisma.subject.create({
    data: {
      name: payload.name,
    },
  });
};

exports.update = async (id, payload) => {
  return prisma.subject.update({
    where: { id },
    data: {
      name: payload.name,
    },
  });
};

exports.remove = async (id) => {
  return prisma.subject.delete({
    where: { id },
  });
};

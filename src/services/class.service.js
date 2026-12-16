const prisma = require("../prisma/client");

exports.findAll = async () => {
  return prisma.schoolClass.findMany({
    orderBy: {
      name: "asc",
    },
  });
};

exports.create = async (payload) => {
  return prisma.schoolClass.create({
    data: {
      name: payload.name,
    },
  });
};

exports.update = async (id, payload) => {
  return prisma.schoolClass.update({
    where: { id },
    data: {
      name: payload.name,
    },
  });
};

exports.remove = async (id) => {
  return prisma.schoolClass.delete({
    where: { id },
  });
};

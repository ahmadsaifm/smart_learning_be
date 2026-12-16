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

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

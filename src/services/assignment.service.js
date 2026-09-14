const prisma = require("../prisma/client");

exports.create = async (req, res) => {
  const id = req.params.id;
  const { guruId, subjectId, classId, title, description, deadline } = req.body;
  const guru = await prisma.user.findFirst({
    where: {
      id: BigInt(guruId),
      role: "guru",
    },
  });

  if (!guru) {
    throw new Error("Guru tidak ditemukan");
  }
  return prisma.assignment.create({
    data: {
      guruId,
      subjectId,
      classId,
      title,
      description,
      deadline: new Date(deadline),
    },
  });
};

exports.findAll = async () => {
  return prisma.assignment.findMany({
    include: {
      guru: true,
      subject: true,
      class: true,
    },
  });
};

exports.findById = async (id) => {
  return prisma.assignment.findUnique({
    where: { id },

    include: {
      guru: true,
      subject: true,
      class: true,
      submissions: {
        include: {
          student: true,
          grade: true,
        },
      },
    },
  });
};

const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { ensureTeachingAccess } = require("../utils/teachingAccess");
const { parseDate } = require("../utils/attendance");

const teachingInclude = {
  subject: true,
  class: true,
  teacher: {
    include: {
      user: true,
    },
  },
};

exports.findAll = async (teachingId) => {
  if (!teachingId) {
    throw new AppError(400, "teachingId wajib diisi");
  }

  return prisma.teachingJournal.findMany({
    where: { teachingId },

    include: {
      teaching: {
        include: teachingInclude,
      },
    },

    orderBy: {
      date: "desc",
    },
  });
};

exports.create = async (payload, actor) => {
  await ensureTeachingAccess(payload.teachingId, actor);

  return prisma.teachingJournal.create({
    data: {
      teachingId: payload.teachingId,
      date: parseDate(payload.date),
      topic: payload.topic,
      activity: payload.activity,
      note: payload.note,
    },

    include: {
      teaching: {
        include: teachingInclude,
      },
    },
  });
};

exports.remove = async (id, actor) => {
  const journal = await prisma.teachingJournal.findUnique({
    where: { id },

    include: {
      teaching: {
        include: {
          teacher: true,
        },
      },
    },
  });

  if (!journal) {
    throw new AppError(404, "Jurnal tidak ditemukan");
  }

  if (actor.role === "teacher" && journal.teaching.teacher.userId !== actor.id) {
    throw new AppError(403, "Anda tidak berhak menghapus jurnal ini");
  }

  await prisma.teachingJournal.delete({
    where: { id },
  });

  return { message: "Jurnal dihapus" };
};

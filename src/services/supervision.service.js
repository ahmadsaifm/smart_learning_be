const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { parseDate } = require("../utils/attendance");
const { resolvePeriodId } = require("../utils/resolvePeriod");

const STATUSES = ["submitted", "in_progress", "done"];

const include = {
  supervisor: {
    select: {
      id: true,
      name: true,
      role: true,
    },
  },

  target: {
    select: {
      id: true,
      name: true,
      role: true,
    },
  },

  period: true,
};

function ensureSupervisor(supervision, actor) {
  if (actor.role !== "admin" && supervision.supervisorId !== actor.id) {
    throw new AppError(403, "Anda tidak berhak mengubah pengawasan ini");
  }
}

exports.findAll = async (actor) => {
  let where = {};

  if (actor.role === "teacher") {
    where = {
      OR: [{ supervisorId: actor.id }, { targetUserId: actor.id }],
    };
  } else if (actor.role === "student") {
    where = { targetUserId: actor.id };
  }

  return prisma.supervision.findMany({
    where,
    include,
    orderBy: { date: "desc" },
  });
};

exports.create = async (payload, actor) => {
  const target = await prisma.user.findUnique({
    where: { id: payload.targetUserId },
  });

  if (!target) {
    throw new AppError(404, "Pengguna target tidak ditemukan");
  }

  if (target.id === actor.id) {
    throw new AppError(400, "Tidak bisa mengawasi diri sendiri");
  }

  if (actor.role === "teacher" && target.role !== "student") {
    throw new AppError(403, "Guru hanya dapat mengawasi siswa");
  }

  const periodId = await resolvePeriodId(payload.periodId);

  return prisma.supervision.create({
    data: {
      supervisorId: actor.id,
      targetUserId: payload.targetUserId,
      periodId,
      title: payload.title,
      date: parseDate(payload.date),
      findings: payload.findings,
      followUp: payload.followUp,
    },

    include,
  });
};

exports.update = async (id, payload, actor) => {
  const supervision = await prisma.supervision.findUnique({
    where: { id },
  });

  if (!supervision) {
    throw new AppError(404, "Pengawasan tidak ditemukan");
  }

  ensureSupervisor(supervision, actor);

  const data = {};

  if (payload.title !== undefined) data.title = payload.title;
  if (payload.findings !== undefined) data.findings = payload.findings;
  if (payload.followUp !== undefined) data.followUp = payload.followUp;

  if (payload.date !== undefined) {
    data.date = parseDate(payload.date);
  }

  if (payload.status !== undefined) {
    if (!STATUSES.includes(payload.status)) {
      throw new AppError(400, "Status pengawasan tidak valid");
    }

    data.status = payload.status;
  }

  if (payload.periodId !== undefined) {
    data.periodId = await resolvePeriodId(payload.periodId);
  }

  return prisma.supervision.update({
    where: { id },
    data,
    include,
  });
};

exports.remove = async (id, actor) => {
  const supervision = await prisma.supervision.findUnique({
    where: { id },
  });

  if (!supervision) {
    throw new AppError(404, "Pengawasan tidak ditemukan");
  }

  ensureSupervisor(supervision, actor);

  await prisma.supervision.delete({
    where: { id },
  });

  return { message: "Pengawasan dihapus" };
};

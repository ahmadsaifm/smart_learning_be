const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { parseDate } = require("../utils/attendance");
const { resolvePeriodId } = require("../utils/resolvePeriod");
const { hasAnyPosition } = require("../utils/positions");

const STATUSES = ["reported", "in_progress", "resolved"];

const include = {
  student: {
    include: {
      user: true,
      class: true,
    },
  },
  reportedBy: {
    select: {
      id: true,
      name: true,
      role: true,
    },
  },
  period: true,
};

function parsePoints(value) {
  if (value === undefined || value === null || value === "") return 0;

  const points = Number(value);

  if (!Number.isInteger(points) || points < 0) {
    throw new AppError(400, "Poin harus bilangan bulat minimal 0");
  }

  return points;
}

exports.findAll = async (actor, filters = {}) => {
  const where = {};
  const seeAll = await hasAnyPosition(actor, "bp_bk", "kesiswaan");

  if (!seeAll) {
    where.reportedById = actor.id;
  }

  if (filters.studentId) where.studentId = filters.studentId;
  if (filters.classId) where.student = { classId: filters.classId };

  if (filters.status) {
    if (!STATUSES.includes(filters.status)) {
      throw new AppError(400, "Status pelanggaran tidak valid");
    }

    where.status = filters.status;
  }

  return prisma.violation.findMany({
    where,
    include,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
};

exports.create = async (payload, actor) => {
  const student = await prisma.student.findUnique({
    where: { id: payload.studentId },
    select: { id: true },
  });

  if (!student) {
    throw new AppError(404, "Siswa tidak ditemukan");
  }

  const periodId = await resolvePeriodId(payload.periodId);
  const date = payload.date ? parseDate(payload.date) : parseDate(new Date());

  return prisma.violation.create({
    data: {
      studentId: payload.studentId,
      reportedById: actor.id,
      periodId,
      category: payload.category,
      description: payload.description,
      points: parsePoints(payload.points),
      action: payload.action,
      date,
    },
    include,
  });
};

exports.update = async (id, payload, actor) => {
  if (!(await hasAnyPosition(actor, "bp_bk"))) {
    throw new AppError(
      403,
      "Hanya BP/BK atau admin yang dapat menindaklanjuti pelanggaran",
    );
  }

  const existing = await prisma.violation.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Pelanggaran tidak ditemukan");
  }

  const data = {};

  if (payload.category !== undefined) data.category = payload.category;
  if (payload.description !== undefined) {
    data.description = payload.description;
  }
  if (payload.points !== undefined) data.points = parsePoints(payload.points);
  if (payload.action !== undefined) data.action = payload.action;
  if (payload.followUp !== undefined) data.followUp = payload.followUp;
  if (payload.date !== undefined) data.date = parseDate(payload.date);

  if (payload.status !== undefined) {
    if (!STATUSES.includes(payload.status)) {
      throw new AppError(400, "Status pelanggaran tidak valid");
    }

    data.status = payload.status;
  }

  return prisma.violation.update({
    where: { id },
    data,
    include,
  });
};

exports.remove = async (id, actor) => {
  if (!(await hasAnyPosition(actor, "bp_bk"))) {
    throw new AppError(
      403,
      "Hanya BP/BK atau admin yang dapat menghapus pelanggaran",
    );
  }

  const existing = await prisma.violation.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Pelanggaran tidak ditemukan");
  }

  await prisma.violation.delete({ where: { id } });

  return { message: "Pelanggaran dihapus" };
};

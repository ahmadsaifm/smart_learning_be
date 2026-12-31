const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const include = {
  teaching: {
    include: {
      subject: true,
      class: true,
      teacher: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  },
  period: {
    select: { id: true, name: true, isActive: true },
  },
};

function toMinutes(value) {
  const [hours, minutes] = String(value).split(":").map(Number);
  return hours * 60 + minutes;
}

async function buildData(payload, existing = null) {
  const teachingId = payload.teachingId ?? existing?.teachingId;

  if (!teachingId) {
    throw new AppError(400, "teachingId wajib diisi");
  }

  const dayOfWeek = Number(payload.dayOfWeek ?? existing?.dayOfWeek);

  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7) {
    throw new AppError(400, "Hari tidak valid (1-7)");
  }

  const startTime = payload.startTime ?? existing?.startTime;
  const endTime = payload.endTime ?? existing?.endTime;

  if (
    !TIME_PATTERN.test(String(startTime)) ||
    !TIME_PATTERN.test(String(endTime))
  ) {
    throw new AppError(400, "Format jam harus HH:MM");
  }

  if (toMinutes(startTime) >= toMinutes(endTime)) {
    throw new AppError(400, "Jam selesai harus setelah jam mulai");
  }

  const teaching = await prisma.teaching.findUnique({
    where: { id: teachingId },
    select: { id: true, teacherId: true, classId: true },
  });

  if (!teaching) {
    throw new AppError(404, "Pengajaran tidak ditemukan");
  }

  const periodId =
    payload.periodId ?? existing?.periodId ?? (await resolvePeriodId());

  if (!periodId) {
    throw new AppError(400, "Tahun ajaran aktif belum ada");
  }

  const room =
    payload.room !== undefined ? payload.room || null : (existing?.room ?? null);

  const conflicts = await prisma.schedule.findMany({
    where: {
      dayOfWeek,
      periodId,
      ...(existing ? { NOT: { id: existing.id } } : {}),
    },
    include: {
      teaching: { select: { teacherId: true, classId: true } },
    },
  });

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  for (const item of conflicts) {
    const otherStart = toMinutes(item.startTime);
    const otherEnd = toMinutes(item.endTime);
    const overlap = start < otherEnd && end > otherStart;

    if (!overlap) continue;

    if (item.teachingId === teachingId) {
      throw new AppError(
        409,
        "Pengajaran ini sudah memiliki jadwal pada hari dan jam tersebut",
      );
    }

    if (item.teaching.teacherId === teaching.teacherId) {
      throw new AppError(
        409,
        "Jadwal bentrok: guru sudah mengajar pada hari dan jam tersebut",
      );
    }

    if (item.teaching.classId === teaching.classId) {
      throw new AppError(
        409,
        "Jadwal bentrok: kelas sudah memiliki pelajaran pada hari dan jam tersebut",
      );
    }
  }

  return { teachingId, dayOfWeek, startTime, endTime, room, periodId };
}

exports.findAll = async (filters = {}) => {
  const where = {};

  if (filters.periodId) where.periodId = filters.periodId;
  if (filters.dayOfWeek) where.dayOfWeek = Number(filters.dayOfWeek);

  const teachingFilter = {};

  if (filters.classId) teachingFilter.classId = filters.classId;
  if (filters.teacherId) teachingFilter.teacherId = filters.teacherId;
  if (filters.subjectId) teachingFilter.subjectId = filters.subjectId;

  if (Object.keys(teachingFilter).length > 0) {
    where.teaching = teachingFilter;
  }

  return prisma.schedule.findMany({
    where,
    include,
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
};

exports.create = async (payload) => {
  const data = await buildData(payload);

  return prisma.schedule.create({ data, include });
};

exports.update = async (id, payload) => {
  const existing = await prisma.schedule.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Jadwal tidak ditemukan");
  }

  const data = await buildData(payload, existing);

  return prisma.schedule.update({
    where: { id },
    data,
    include,
  });
};

exports.remove = async (id) => {
  const existing = await prisma.schedule.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Jadwal tidak ditemukan");
  }

  await prisma.schedule.delete({ where: { id } });

  return { message: "Jadwal dihapus" };
};

const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");

const POSITIONS = [
  "guru",
  "wali_kelas",
  "bp_bk",
  "kurikulum",
  "kesiswaan",
  "sarpras",
  "kepala_program",
];

const include = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  period: true,
  class: true,
};

async function buildData(payload, existing = null) {
  const position = payload.position ?? existing?.position;

  if (!POSITIONS.includes(position)) {
    throw new AppError(400, "Jabatan tidak valid");
  }

  const userId = payload.userId ?? existing?.userId;

  if (!userId) {
    throw new AppError(400, "userId wajib diisi");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  if (!user) {
    throw new AppError(404, "Pengguna tidak ditemukan");
  }

  if (user.role !== "teacher") {
    throw new AppError(400, "Jabatan hanya dapat diberikan kepada guru");
  }

  const periodId =
    payload.periodId || existing?.periodId || (await resolvePeriodId());

  if (!periodId) {
    throw new AppError(400, "Tahun ajaran aktif belum ada");
  }

  const period = await prisma.academicPeriod.findUnique({
    where: { id: periodId },
    select: { id: true },
  });

  if (!period) {
    throw new AppError(404, "Tahun ajaran tidak ditemukan");
  }

  let classId = null;

  if (position === "wali_kelas") {
    classId = payload.classId || existing?.classId;

    if (!classId) {
      throw new AppError(400, "Kelas wajib diisi untuk jabatan wali kelas");
    }

    const schoolClass = await prisma.schoolClass.findUnique({
      where: { id: classId },
      select: { id: true },
    });

    if (!schoolClass) {
      throw new AppError(404, "Kelas tidak ditemukan");
    }

    const otherHomeroom = await prisma.staffAssignment.findFirst({
      where: {
        position: "wali_kelas",
        classId,
        periodId,
        ...(existing ? { NOT: { id: existing.id } } : {}),
      },
    });

    if (otherHomeroom) {
      throw new AppError(
        409,
        "Kelas ini sudah memiliki wali kelas pada periode tersebut",
      );
    }
  } else if (payload.classId) {
    throw new AppError(400, "Kelas hanya untuk jabatan wali kelas");
  }

  const duplicate = await prisma.staffAssignment.findFirst({
    where: {
      userId,
      position,
      periodId,
      classId,
      ...(existing ? { NOT: { id: existing.id } } : {}),
    },
  });

  if (duplicate) {
    throw new AppError(
      409,
      "Jabatan ini sudah ditetapkan untuk pengguna pada periode tersebut",
    );
  }

  return { userId, position, periodId, classId };
}

exports.findAll = async (filters = {}) => {
  const where = {};

  if (filters.userId) where.userId = filters.userId;
  if (filters.position) where.position = filters.position;
  if (filters.periodId) where.periodId = filters.periodId;

  return prisma.staffAssignment.findMany({
    where,
    include,
    orderBy: [{ createdAt: "asc" }],
  });
};

exports.create = async (payload) => {
  const data = await buildData(payload);

  return prisma.staffAssignment.create({ data, include });
};

exports.update = async (id, payload) => {
  const existing = await prisma.staffAssignment.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, "Jabatan tidak ditemukan");
  }

  const data = await buildData(payload, existing);

  return prisma.staffAssignment.update({
    where: { id },
    data,
    include,
  });
};

exports.remove = async (id) => {
  const existing = await prisma.staffAssignment.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError(404, "Jabatan tidak ditemukan");
  }

  await prisma.staffAssignment.delete({
    where: { id },
  });

  return { message: "Jabatan dihapus" };
};

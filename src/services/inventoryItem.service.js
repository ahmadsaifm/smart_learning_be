const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { hasAnyPosition } = require("../utils/positions");

const CONDITIONS = ["good", "minor_damage", "broken"];
const LOCATION_TYPES = ["school", "class"];

const include = {
  class: { select: { id: true, name: true } },
};

async function ensureSarpras(actor) {
  if (!(await hasAnyPosition(actor, "sarpras"))) {
    throw new AppError(403, "Akses ditolak: jabatan sarpras diperlukan");
  }
}

function parseAcquiredAt(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "Tanggal perolehan tidak valid");
  }

  return date;
}

async function buildData(payload, existing = null) {
  const code = String(payload.code ?? existing?.code ?? "").trim();
  const name = String(payload.name ?? existing?.name ?? "").trim();

  if (!code) {
    throw new AppError(400, "Kode barang wajib diisi");
  }

  if (!name) {
    throw new AppError(400, "Nama barang wajib diisi");
  }

  const duplicate = await prisma.inventoryItem.findFirst({
    where: {
      code,
      ...(existing ? { NOT: { id: existing.id } } : {}),
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(409, "Kode barang sudah dipakai");
  }

  const locationType = payload.locationType ?? existing?.locationType ?? "school";

  if (!LOCATION_TYPES.includes(locationType)) {
    throw new AppError(400, "Lokasi barang tidak valid");
  }

  let classId = null;

  if (locationType === "class") {
    classId = payload.classId ?? existing?.classId;

    if (!classId) {
      throw new AppError(400, "Kelas wajib diisi untuk lokasi kelas");
    }

    const schoolClass = await prisma.schoolClass.findUnique({
      where: { id: classId },
      select: { id: true },
    });

    if (!schoolClass) {
      throw new AppError(404, "Kelas tidak ditemukan");
    }
  } else if (payload.classId) {
    throw new AppError(400, "Kelas hanya untuk barang berlokasi kelas");
  }

  const quantity = Number(payload.quantity ?? existing?.quantity ?? 1);

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new AppError(400, "Jumlah barang minimal 1");
  }

  const condition = payload.condition ?? existing?.condition ?? "good";

  if (!CONDITIONS.includes(condition)) {
    throw new AppError(400, "Kondisi barang tidak valid");
  }

  const acquiredAt =
    payload.acquiredAt !== undefined
      ? parseAcquiredAt(payload.acquiredAt)
      : (existing?.acquiredAt ?? null);
  const category =
    payload.category !== undefined
      ? String(payload.category || "").trim() || null
      : (existing?.category ?? null);
  const note =
    payload.note !== undefined
      ? String(payload.note || "").trim() || null
      : (existing?.note ?? null);

  return {
    code,
    name,
    category,
    locationType,
    classId,
    quantity,
    condition,
    acquiredAt,
    note,
  };
}

exports.findAll = async (actor, filters = {}) => {
  if (!(await hasAnyPosition(actor, "sarpras", "kepala_sekolah"))) {
    throw new AppError(403, "Anda tidak berhak melihat inventaris");
  }

  const where = {};

  if (filters.classId) where.classId = filters.classId;
  if (filters.locationType) where.locationType = filters.locationType;
  if (filters.condition) where.condition = filters.condition;

  return prisma.inventoryItem.findMany({
    where,
    include,
    orderBy: { code: "asc" },
  });
};

exports.create = async (actor, payload) => {
  await ensureSarpras(actor);

  const data = await buildData(payload);

  return prisma.inventoryItem.create({ data, include });
};

exports.update = async (actor, id, payload) => {
  await ensureSarpras(actor);

  const existing = await prisma.inventoryItem.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Barang inventaris tidak ditemukan");
  }

  const data = await buildData(payload, existing);

  return prisma.inventoryItem.update({
    where: { id },
    data,
    include,
  });
};

exports.remove = async (actor, id) => {
  await ensureSarpras(actor);

  const existing = await prisma.inventoryItem.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Barang inventaris tidak ditemukan");
  }

  await prisma.inventoryItem.delete({ where: { id } });

  return { message: "Barang inventaris dihapus" };
};

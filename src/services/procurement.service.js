const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");
const { hasAnyPosition } = require("../utils/positions");
const approvalFlow = require("./approvalFlow");

const EDITABLE_STATUSES = ["draft", "submitted"];

const include = {
  requestedBy: {
    select: { id: true, name: true, email: true },
  },
  period: {
    select: { id: true, name: true, isActive: true },
  },
};

async function ensureSarpras(actor) {
  if (!(await hasAnyPosition(actor, "sarpras"))) {
    throw new AppError(403, "Akses ditolak: jabatan sarpras diperlukan");
  }
}

async function buildData(payload, existing = null) {
  if (existing && !EDITABLE_STATUSES.includes(existing.status)) {
    throw new AppError(
      400,
      "Pengajuan yang sudah diputuskan tidak dapat diubah",
    );
  }

  const title = String(payload.title ?? existing?.title ?? "").trim();

  if (!title) {
    throw new AppError(400, "Judul pengajuan wajib diisi");
  }

  const description =
    payload.description !== undefined
      ? String(payload.description || "").trim() || null
      : (existing?.description ?? null);

  const estimatedCost = Number(
    payload.estimatedCost ?? existing?.estimatedCost ?? 0,
  );

  if (!Number.isInteger(estimatedCost) || estimatedCost < 0) {
    throw new AppError(400, "Estimasi biaya harus bilangan bulat minimal 0");
  }

  const status = payload.status ?? existing?.status ?? "draft";

  if (!EDITABLE_STATUSES.includes(status)) {
    if (["approved", "rejected"].includes(status)) {
      throw new AppError(
        400,
        "Status persetujuan hanya dapat diubah melalui alur approval",
      );
    }

    throw new AppError(400, "Status pengajuan tidak valid");
  }

  const periodId =
    payload.periodId ?? existing?.periodId ?? (await resolvePeriodId());

  if (!periodId) {
    throw new AppError(400, "Tahun ajaran aktif belum ada");
  }

  return { title, description, estimatedCost, status, periodId };
}

exports.findAll = async (actor, filters = {}) => {
  if (!(await hasAnyPosition(actor, "sarpras", "kepala_sekolah"))) {
    throw new AppError(403, "Anda tidak berhak melihat pengajuan pengadaan");
  }

  const where = {};

  if (filters.status) where.status = filters.status;
  if (filters.periodId) where.periodId = filters.periodId;

  return prisma.procurementRequest.findMany({
    where,
    include,
    orderBy: { createdAt: "desc" },
  });
};

exports.create = async (actor, payload) => {
  await ensureSarpras(actor);

  const data = await buildData(payload);

  const created = await prisma.procurementRequest.create({
    data: { ...data, requestedById: actor.id },
    include,
  });

  if (created.status === "submitted") {
    await approvalFlow.ensureRequest(prisma, {
      requesterId: actor.id,
      type: "procurement",
      title: `Pengadaan: ${created.title}`,
      description: created.description,
      refModel: "ProcurementRequest",
      refId: created.id,
      periodId: created.periodId,
    });
  }

  return created;
};

exports.update = async (actor, id, payload) => {
  await ensureSarpras(actor);

  const existing = await prisma.procurementRequest.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Pengajuan pengadaan tidak ditemukan");
  }

  const data = await buildData(payload, existing);

  const updated = await prisma.procurementRequest.update({
    where: { id },
    data,
    include,
  });

  if (updated.status === "submitted") {
    await approvalFlow.ensureRequest(prisma, {
      requesterId: actor.id,
      type: "procurement",
      title: `Pengadaan: ${updated.title}`,
      description: updated.description,
      refModel: "ProcurementRequest",
      refId: updated.id,
      periodId: updated.periodId,
    });
  }

  return updated;
};

const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");
const { ensureTeachingAccess } = require("../utils/teachingAccess");
const { hasAnyPosition } = require("../utils/positions");
const approvalFlow = require("./approvalFlow");

const STATUSES = ["draft", "submitted", "approved", "rejected"];

const include = {
  teaching: {
    include: {
      teacher: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
      subject: true,
      class: true,
    },
  },
  period: {
    select: { id: true, name: true, isActive: true },
  },
};

async function canMonitor(actor) {
  return hasAnyPosition(actor, "kurikulum", "kepala_sekolah");
}

function validateStatus(status) {
  if (!STATUSES.includes(status)) {
    throw new AppError(400, "Status dokumen tidak valid");
  }
}

exports.findAll = async (actor, filters = {}) => {
  const where = {};

  if (filters.teachingId) where.teachingId = filters.teachingId;
  if (filters.periodId) where.periodId = filters.periodId;
  if (filters.status) where.status = filters.status;
  if (filters.type) where.type = filters.type;

  if (!(await canMonitor(actor))) {
    if (actor.role !== "teacher") {
      throw new AppError(
        403,
        "Anda tidak berhak melihat dokumen pembelajaran",
      );
    }

    const teacher = await prisma.teacher.findUnique({
      where: { userId: actor.id },
      select: { id: true },
    });

    if (!teacher) return [];

    where.teaching = { teacherId: teacher.id };
  }

  return prisma.teachingDocument.findMany({
    where,
    include,
    orderBy: { createdAt: "desc" },
  });
};

exports.create = async (actor, payload) => {
  await ensureTeachingAccess(payload.teachingId, actor);

  const periodId = await resolvePeriodId(payload.periodId);

  if (!periodId) {
    throw new AppError(400, "Tahun ajaran aktif belum ada");
  }

  const monitor = await canMonitor(actor);
  let status = "submitted";

  if (payload.status) {
    validateStatus(payload.status);

    if (
      !monitor &&
      !["draft", "submitted"].includes(payload.status)
    ) {
      throw new AppError(
        403,
        "Hanya kurikulum atau admin yang dapat memverifikasi dokumen",
      );
    }

    status = payload.status;
  }

  const created = await prisma.teachingDocument.create({
    data: {
      teachingId: payload.teachingId,
      periodId,
      title: String(payload.title).trim(),
      type: String(payload.type).trim(),
      fileUrl: payload.fileUrl || null,
      status,
    },
    include,
  });

  if (actor.role === "teacher" && status === "submitted") {
    await approvalFlow.ensureRequest(prisma, {
      requesterId: actor.id,
      type: "teaching_document",
      title: `Dokumen pembelajaran: ${created.title}`,
      description: [
        created.type,
        created.teaching?.subject?.name,
        created.teaching?.class?.name,
      ]
        .filter(Boolean)
        .join(" · "),
      refModel: "TeachingDocument",
      refId: created.id,
      periodId,
    });
  }

  return created;
};

exports.update = async (actor, id, payload) => {
  const existing = await prisma.teachingDocument.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Dokumen pembelajaran tidak ditemukan");
  }

  const monitor = await canMonitor(actor);
  const teachingId = payload.teachingId ?? existing.teachingId;

  if (!monitor) {
    await ensureTeachingAccess(teachingId, actor);
  }

  if (payload.status !== undefined) {
    validateStatus(payload.status);

    if (
      !monitor &&
      !["draft", "submitted"].includes(payload.status)
    ) {
      throw new AppError(
        403,
        "Hanya kurikulum atau admin yang dapat memverifikasi dokumen",
      );
    }
  }

  const periodId =
    payload.periodId ?? existing.periodId ?? (await resolvePeriodId());

  const updated = await prisma.teachingDocument.update({
    where: { id },
    data: {
      teachingId,
      periodId,
      title:
        payload.title !== undefined
          ? String(payload.title).trim()
          : existing.title,
      type:
        payload.type !== undefined
          ? String(payload.type).trim()
          : existing.type,
      fileUrl:
        payload.fileUrl !== undefined
          ? payload.fileUrl || null
          : existing.fileUrl,
      status: payload.status ?? existing.status,
    },
    include,
  });

  if (actor.role === "teacher" && updated.status === "submitted") {
    await approvalFlow.ensureRequest(prisma, {
      requesterId: actor.id,
      type: "teaching_document",
      title: `Dokumen pembelajaran: ${updated.title}`,
      description: [
        updated.type,
        updated.teaching?.subject?.name,
        updated.teaching?.class?.name,
      ]
        .filter(Boolean)
        .join(" · "),
      refModel: "TeachingDocument",
      refId: updated.id,
      periodId,
    });
  }

  return updated;
};

exports.remove = async (actor, id) => {
  const existing = await prisma.teachingDocument.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Dokumen pembelajaran tidak ditemukan");
  }

  if (!(await canMonitor(actor))) {
    await ensureTeachingAccess(existing.teachingId, actor);
  }

  await prisma.teachingDocument.delete({ where: { id } });

  return { message: "Dokumen pembelajaran dihapus" };
};

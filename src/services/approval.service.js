const prisma = require("../prisma/client");
const AppError = require("../utils/appError");
const { resolvePeriodId } = require("../utils/resolvePeriod");
const { getActivePositions, hasAnyPosition } = require("../utils/positions");
const approvalFlow = require("./approvalFlow");

const TYPE_LABELS = {
  teaching_document: "Administrasi pembelajaran",
  procurement: "Pengadaan barang",
  class_activity: "Kegiatan kelas",
  violation_handling: "Penanganan pelanggaran",
  program_report: "Laporan program wakil kepala sekolah",
};

const POSITION_LABELS = {
  guru: "Guru mapel",
  wali_kelas: "Wali kelas",
  bp_bk: "Wakasek BP/BK",
  kurikulum: "Wakasek Kurikulum",
  kesiswaan: "Wakasek Kesiswaan",
  sarpras: "Wakasek Sarpras",
  kepala_program: "Kepala program",
  kepala_sekolah: "Kepala sekolah",
};

const MANUAL_TYPES = [
  "class_activity",
  "violation_handling",
  "program_report",
];

const REQUIRED_POSITIONS = {
  class_activity: ["wali_kelas"],
  violation_handling: ["bp_bk"],
  program_report: [
    "kurikulum",
    "kesiswaan",
    "sarpras",
    "bp_bk",
    "kepala_program",
  ],
};

const APPROVER_POSITIONS = [
  "kurikulum",
  "kesiswaan",
  "bp_bk",
  "kepala_sekolah",
];

const include = {
  requester: { select: { id: true, name: true, email: true } },
  period: { select: { id: true, name: true, isActive: true } },
  steps: {
    orderBy: { order: "asc" },
    include: {
      approver: { select: { id: true, name: true } },
    },
  },
};

exports.findAll = async (actor, filters = {}) => {
  const where = {};

  if (filters.status) where.status = filters.status;
  if (filters.type) where.type = filters.type;
  if (filters.periodId) where.periodId = filters.periodId;

  if (actor.role !== "admin") {
    const activePositions = await getActivePositions(actor);
    const relevant = activePositions.filter((position) =>
      APPROVER_POSITIONS.includes(position),
    );

    const scope = [{ requesterId: actor.id }];

    if (relevant.length > 0) {
      scope.push({
        steps: { some: { approverPosition: { in: relevant } } },
      });
    }

    where.OR = scope;
  }

  return prisma.approvalRequest.findMany({
    where,
    include,
    orderBy: { createdAt: "desc" },
  });
};

exports.create = async (actor, payload) => {
  const type = payload.type;

  if (!MANUAL_TYPES.includes(type)) {
    if (["teaching_document", "procurement"].includes(type)) {
      throw new AppError(
        400,
        "Jenis pengajuan ini dibuat otomatis dari modulnya",
      );
    }

    throw new AppError(400, "Jenis approval tidak valid");
  }

  if (!(await hasAnyPosition(actor, ...REQUIRED_POSITIONS[type]))) {
    throw new AppError(
      403,
      `Anda tidak berhak membuat pengajuan ${TYPE_LABELS[type]}`,
    );
  }

  const title = String(payload.title || "").trim();

  if (!title) {
    throw new AppError(400, "Judul pengajuan wajib diisi");
  }

  const periodId = await resolvePeriodId(payload.periodId);

  if (!periodId) {
    throw new AppError(400, "Tahun ajaran aktif belum ada");
  }

  let refModel = null;
  let refId = null;

  if (type === "violation_handling" && payload.violationId) {
    const violation = await prisma.violation.findUnique({
      where: { id: payload.violationId },
      select: { id: true },
    });

    if (!violation) {
      throw new AppError(404, "Pelanggaran tidak ditemukan");
    }

    refModel = "Violation";
    refId = violation.id;
  }

  const request = await approvalFlow.createRequest(prisma, {
    requesterId: actor.id,
    type,
    title,
    description: payload.description,
    refModel,
    refId,
    periodId,
  });

  return prisma.approvalRequest.findUnique({
    where: { id: request.id },
    include,
  });
};

exports.decide = async (
  actor,
  id,
  { decision, note: rawNote } = {},
) => {
  if (!["approved", "rejected"].includes(decision)) {
    throw new AppError(400, "Keputusan harus approved atau rejected");
  }

  const note = String(rawNote || "").trim() || null;

  if (decision === "rejected" && !note) {
    throw new AppError(400, "Catatan penolakan wajib diisi");
  }

  const request = await prisma.approvalRequest.findUnique({
    where: { id },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  if (!request) {
    throw new AppError(404, "Pengajuan approval tidak ditemukan");
  }

  if (request.status !== "pending") {
    throw new AppError(400, "Pengajuan ini sudah diputuskan");
  }

  const currentStep = request.steps.find((step) => step.status === "pending");

  if (!currentStep) {
    throw new AppError(400, "Tidak ada tahap approval yang menunggu");
  }

  const allowed =
    actor.role === "admin" ||
    (await hasAnyPosition(actor, currentStep.approverPosition));

  if (!allowed) {
    throw new AppError(
      403,
      `Akses ditolak: tahap ini membutuhkan jabatan ${
        POSITION_LABELS[currentStep.approverPosition] ||
        currentStep.approverPosition
      }`,
    );
  }

  const nextStep = request.steps.find(
    (step) => step.order > currentStep.order && step.status === "pending",
  );

  await prisma.$transaction(async (tx) => {
    await tx.approvalStep.update({
      where: { id: currentStep.id },
      data: {
        status: decision,
        note,
        approverId: actor.id,
        decidedAt: new Date(),
      },
    });

    if (decision === "rejected") {
      await tx.approvalRequest.update({
        where: { id },
        data: { status: "rejected" },
      });

      await approvalFlow.syncEntity(tx, {
        refModel: request.refModel,
        refId: request.refId,
        status: "rejected",
      });

      await approvalFlow.notifyUser(tx, {
        userId: request.requesterId,
        title: "Pengajuan ditolak",
        message: `${request.title} ditolak: ${note}`,
        link: "/approvals",
      });

      return;
    }

    if (nextStep) {
      await approvalFlow.notifyPosition(tx, {
        position: nextStep.approverPosition,
        periodId: request.periodId,
        title: "Pengajuan menunggu persetujuan",
        message: `${request.title} telah disetujui tahap ${currentStep.order} dan menunggu tahap berikutnya.`,
        link: "/approvals",
      });

      await approvalFlow.notifyUser(tx, {
        userId: request.requesterId,
        title: "Pengajuan disetujui sebagian",
        message: `${request.title} disetujui tahap ${currentStep.order}; menunggu ${
          POSITION_LABELS[nextStep.approverPosition] ||
          nextStep.approverPosition
        }.`,
        link: "/approvals",
      });

      return;
    }

    await tx.approvalRequest.update({
      where: { id },
      data: { status: "approved" },
    });

    await approvalFlow.syncEntity(tx, {
      refModel: request.refModel,
      refId: request.refId,
      status: "approved",
    });

    await approvalFlow.notifyUser(tx, {
      userId: request.requesterId,
      title: "Pengajuan disetujui",
      message: `${request.title} disetujui seluruhnya.`,
      link: "/approvals",
    });
  });

  return prisma.approvalRequest.findUnique({ where: { id }, include });
};

exports.TYPE_LABELS = TYPE_LABELS;

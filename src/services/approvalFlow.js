const AppError = require("../utils/appError");

const STEP_POSITIONS = {
  teaching_document: ["kurikulum", "kepala_sekolah"],
  procurement: ["kepala_sekolah"],
  class_activity: ["kesiswaan", "kepala_sekolah"],
  violation_handling: ["kepala_sekolah"],
  program_report: ["kepala_sekolah"],
};

const ENTITY_SYNC = {
  TeachingDocument: {
    approved: { status: "approved" },
    rejected: { status: "rejected" },
  },
  ProcurementRequest: {
    approved: { status: "approved" },
    rejected: { status: "rejected" },
  },
  Violation: {
    approved: { status: "resolved" },
  },
};

async function notifyUser(client, { userId, title, message, link }) {
  if (!userId) return null;

  return client.notification.create({
    data: { userId, title, message, link: link || null },
  });
}

async function notifyPosition(
  client,
  { position, periodId, title, message, link, excludeUserId },
) {
  const period =
    periodId ||
    (
      await client.academicPeriod.findFirst({
        where: { isActive: true },
        select: { id: true },
      })
    )?.id;

  const assignments = await client.staffAssignment.findMany({
    where: {
      position,
      ...(period ? { periodId: period } : {}),
    },
    select: { userId: true },
  });

  const candidateIds = assignments.map((item) => item.userId);

  if (position === "kepala_sekolah") {
    const principals = await client.user.findMany({
      where: { role: "kepala_sekolah" },
      select: { id: true },
    });

    candidateIds.push(...principals.map((item) => item.id));
  }

  const userIds = [...new Set(candidateIds)].filter(
    (userId) => userId !== excludeUserId,
  );

  if (userIds.length === 0) return;

  await client.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      title,
      message,
      link: link || null,
    })),
  });
}

async function createRequest(
  client,
  {
    requesterId,
    type,
    title,
    description,
    refModel,
    refId,
    periodId,
  },
) {
  const positions = STEP_POSITIONS[type];

  if (!positions) {
    throw new AppError(400, "Jenis approval tidak valid");
  }

  const request = await client.approvalRequest.create({
    data: {
      requesterId,
      type,
      title,
      description: description || null,
      refModel: refModel || null,
      refId: refId || null,
      periodId: periodId || null,
      steps: {
        create: positions.map((position, index) => ({
          approverPosition: position,
          order: index + 1,
        })),
      },
    },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  const firstStep = request.steps[0];

  if (firstStep) {
    await notifyPosition(client, {
      position: firstStep.approverPosition,
      periodId,
      title: "Pengajuan approval baru",
      message: `${title} menunggu persetujuan Anda.`,
      link: "/approvals",
      excludeUserId: requesterId,
    });
  }

  return request;
}

async function ensureRequest(client, params) {
  const existing = await client.approvalRequest.findFirst({
    where: {
      refModel: params.refModel,
      refId: params.refId,
      status: "pending",
    },
    select: { id: true },
  });

  if (existing) return null;

  return createRequest(client, params);
}

async function syncEntity(client, { refModel, refId, status }) {
  if (!refModel || !refId) return;

  const data = ENTITY_SYNC[refModel]?.[status];

  if (!data) return;

  if (refModel === "TeachingDocument") {
    await client.teachingDocument.updateMany({
      where: { id: refId },
      data,
    });
  } else if (refModel === "ProcurementRequest") {
    await client.procurementRequest.updateMany({
      where: { id: refId },
      data,
    });
  } else if (refModel === "Violation") {
    await client.violation.updateMany({
      where: { id: refId },
      data,
    });
  }
}

module.exports = {
  STEP_POSITIONS,
  createRequest,
  ensureRequest,
  notifyUser,
  notifyPosition,
  syncEntity,
};

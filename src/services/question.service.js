const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

const QUESTION_TYPES = ["multiple_choice", "essay"];

async function getAssignmentOrThrow(assignmentId) {
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },

    include: {
      teaching: {
        include: {
          teacher: true,
        },
      },
    },
  });

  if (!assignment) {
    throw new AppError(404, "Tugas tidak ditemukan");
  }

  return assignment;
}

function ensureOwner(assignment, actor) {
  if (
    actor.role === "teacher" &&
    assignment.teaching.teacher.userId !== actor.id
  ) {
    throw new AppError(403, "Anda tidak berhak mengubah soal tugas ini");
  }
}

function validateQuestion(payload) {
  if (!QUESTION_TYPES.includes(payload.type)) {
    throw new AppError(400, "Tipe soal harus multiple_choice atau essay");
  }

  if (!payload.question) {
    throw new AppError(400, "Pertanyaan wajib diisi");
  }

  if (payload.type === "multiple_choice") {
    if (!Array.isArray(payload.options) || payload.options.length < 2) {
      throw new AppError(400, "Soal pilihan ganda minimal punya 2 opsi");
    }

    if (!payload.correctAnswer) {
      throw new AppError(400, "Kunci jawaban wajib diisi");
    }

    if (!payload.options.includes(payload.correctAnswer)) {
      throw new AppError(400, "Kunci jawaban harus salah satu opsi");
    }
  }

  if (
    payload.points !== undefined &&
    (!Number.isInteger(payload.points) || payload.points < 1)
  ) {
    throw new AppError(400, "Poin harus bilangan bulat minimal 1");
  }
}

exports.findAll = async (assignmentId, actor) => {
  const assignment = await getAssignmentOrThrow(assignmentId);

  ensureOwner(assignment, actor);

  return prisma.testQuestion.findMany({
    where: { assignmentId },

    orderBy: {
      order: "asc",
    },
  });
};

exports.create = async (assignmentId, payload, actor) => {
  const assignment = await getAssignmentOrThrow(assignmentId);

  ensureOwner(assignment, actor);

  if (assignment.type !== "test") {
    throw new AppError(400, "Soal hanya bisa ditambahkan pada tugas tipe test");
  }

  validateQuestion(payload);

  return prisma.testQuestion.create({
    data: {
      assignmentId,
      type: payload.type,
      question: payload.question,
      options: payload.options,
      correctAnswer: payload.correctAnswer,
      points: payload.points ?? 1,
      order: payload.order ?? 0,
    },
  });
};

exports.update = async (id, payload, actor) => {
  const question = await prisma.testQuestion.findUnique({
    where: { id },
  });

  if (!question) {
    throw new AppError(404, "Soal tidak ditemukan");
  }

  const assignment = await getAssignmentOrThrow(question.assignmentId);

  ensureOwner(assignment, actor);

  const merged = {
    type: payload.type ?? question.type,
    question: payload.question ?? question.question,
    options: payload.options ?? question.options ?? undefined,
    correctAnswer: payload.correctAnswer ?? question.correctAnswer ?? undefined,
    points: payload.points ?? question.points,
    order: payload.order ?? question.order,
  };

  validateQuestion(merged);

  return prisma.testQuestion.update({
    where: { id },

    data: {
      type: merged.type,
      question: merged.question,
      options: merged.options,
      correctAnswer: merged.correctAnswer,
      points: merged.points,
      order: merged.order,
    },
  });
};

exports.remove = async (id, actor) => {
  const question = await prisma.testQuestion.findUnique({
    where: { id },
  });

  if (!question) {
    throw new AppError(404, "Soal tidak ditemukan");
  }

  const assignment = await getAssignmentOrThrow(question.assignmentId);

  ensureOwner(assignment, actor);

  await prisma.testQuestion.delete({
    where: { id },
  });

  return { message: "Soal dihapus" };
};

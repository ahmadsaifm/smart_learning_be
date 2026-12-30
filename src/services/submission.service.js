const prisma = require("../prisma/client");
const AppError = require("../utils/appError");

const submissionInclude = {
  assignment: {
    include: {
      teaching: {
        include: {
          subject: true,
          class: true,
        },
      },
    },
  },

  student: {
    include: {
      user: true,
    },
  },

  answers: {
    include: {
      question: true,
    },
  },
};

function autoGrade(question, answer) {
  if (question.type !== "multiple_choice") {
    return null;
  }

  return answer === question.correctAnswer ? question.points : 0;
}

async function getSubmissionWithOwner(id) {
  const submission = await prisma.submission.findUnique({
    where: { id },

    include: {
      assignment: {
        include: {
          teaching: {
            include: {
              teacher: true,
            },
          },
        },
      },

      answers: {
        include: {
          question: true,
        },
      },
    },
  });

  if (!submission) {
    throw new AppError(404, "Submission tidak ditemukan");
  }

  return submission;
}

function ensureOwner(submission, actor) {
  if (
    actor.role === "teacher" &&
    submission.assignment.teaching.teacher.userId !== actor.id
  ) {
    throw new AppError(403, "Anda tidak berhak menilai tugas ini");
  }
}

exports.create = async (payload) => {
  const assignment = await prisma.assignment.findUnique({
    where: { id: payload.assignmentId },

    include: {
      questions: {
        orderBy: {
          order: "asc",
        },
      },
    },
  });

  if (!assignment) {
    throw new AppError(404, "Tugas tidak ditemukan");
  }

  const existingSubmission = await prisma.submission.findFirst({
    where: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
    },
  });

  if (existingSubmission) {
    throw new AppError(409, "Siswa sudah submit tugas ini");
  }

  if (assignment.type === "test") {
    const answers = Array.isArray(payload.answers) ? payload.answers : [];

    if (assignment.questions.length === 0) {
      throw new AppError(400, "Tugas ini belum memiliki soal");
    }

    if (answers.length !== assignment.questions.length) {
      throw new AppError(400, "Semua soal wajib dijawab");
    }

    const answerData = assignment.questions.map((question) => {
      const found = answers.find((item) => item.questionId === question.id);

      if (!found || !String(found.answer ?? "").trim()) {
        throw new AppError(400, "Semua soal wajib dijawab");
      }

      const answer = String(found.answer);

      return {
        questionId: question.id,
        answer,
        autoScore: autoGrade(question, answer),
      };
    });

    const allAuto = assignment.questions.every(
      (question) => question.type === "multiple_choice",
    );

    const totalAuto = answerData.reduce(
      (total, item) => total + (item.autoScore ?? 0),
      0,
    );

    return prisma.submission.create({
      data: {
        assignmentId: payload.assignmentId,
        studentId: payload.studentId,
        answers: {
          create: answerData,
        },
        score: allAuto ? totalAuto : null,
        gradedAt: allAuto ? new Date() : null,
      },

      include: submissionInclude,
    });
  }

  if (!payload.fileUrl && !payload.answerText) {
    throw new AppError(400, "Unggah file atau isi jawaban teks");
  }

  return prisma.submission.create({
    data: {
      assignmentId: payload.assignmentId,
      studentId: payload.studentId,
      fileUrl: payload.fileUrl,
      answerText: payload.answerText,
    },

    include: submissionInclude,
  });
};

exports.findByAssignment = async (assignmentId) => {
  return prisma.submission.findMany({
    where: {
      assignmentId,
    },

    include: {
      student: {
        include: {
          user: true,
          class: true,
        },
      },

      answers: {
        include: {
          question: true,
        },
      },
    },

    orderBy: {
      submittedAt: "desc",
    },
  });
};

exports.findMine = async (userId) => {
  const student = await prisma.student.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!student) return [];

  return prisma.submission.findMany({
    where: { studentId: student.id },

    include: {
      assignment: {
        include: {
          teaching: {
            include: {
              subject: true,
              class: true,
            },
          },
        },
      },

      answers: {
        include: {
          question: true,
        },
      },
    },

    orderBy: {
      submittedAt: "desc",
    },
  });
};

exports.review = async (id, payload, actor) => {
  const submission = await getSubmissionWithOwner(id);

  ensureOwner(submission, actor);

  const data = {
    gradedAt: new Date(),
    gradedById: actor.id,
  };

  if (payload.score !== undefined) {
    if (
      !Number.isInteger(payload.score) ||
      payload.score < 0 ||
      payload.score > 100
    ) {
      throw new AppError(400, "Nilai harus bilangan bulat 0 sampai 100");
    }

    data.score = payload.score;
  }

  if (payload.feedback !== undefined) {
    data.feedback = payload.feedback;
  }

  return prisma.submission.update({
    where: { id },
    data,
    include: submissionInclude,
  });
};

exports.gradeAnswer = async (id, answerId, finalScore, actor) => {
  const submission = await getSubmissionWithOwner(id);

  ensureOwner(submission, actor);

  const answer = submission.answers.find((item) => item.id === answerId);

  if (!answer) {
    throw new AppError(404, "Jawaban tidak ditemukan");
  }

  if (
    !Number.isInteger(finalScore) ||
    finalScore < 0 ||
    finalScore > answer.question.points
  ) {
    throw new AppError(
      400,
      `Nilai jawaban harus 0 sampai ${answer.question.points}`,
    );
  }

  await prisma.submissionAnswer.update({
    where: { id: answerId },
    data: { finalScore },
  });

  const updatedAnswers = await prisma.submissionAnswer.findMany({
    where: { submissionId: id },

    include: {
      question: true,
    },
  });

  const complete = updatedAnswers.every((item) => {
    const value = item.finalScore ?? item.autoScore;

    return value !== null && value !== undefined;
  });

  const total = updatedAnswers.reduce(
    (sum, item) => sum + (item.finalScore ?? item.autoScore ?? 0),
    0,
  );

  const data = {};

  if (complete) {
    data.score = total;
    data.gradedAt = new Date();
    data.gradedById = actor.id;
  }

  return prisma.submission.update({
    where: { id },
    data,
    include: submissionInclude,
  });
};

exports.updateScore = async (id, score, actor) => {
  return exports.review(id, { score }, actor);
};

const submissionService = require("../services/submission.service");
const AppError = require("../utils/appError");
const { requireFields } = require("../utils/validate");

exports.create = async (req, res) => {
  requireFields(req.body, ["assignmentId", "studentId"]);

  const result = await submissionService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.findMine = async (req, res) => {
  const result = await submissionService.findMine(req.user.id);

  res.json({
    success: true,
    data: result,
  });
};

exports.findByAssignment = async (req, res) => {
  const result = await submissionService.findByAssignment(
    req.params.assignmentId,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.updateScore = async (req, res) => {
  const { score, feedback } = req.body;

  if (score === undefined && feedback === undefined) {
    throw new AppError(400, "Nilai atau komentar wajib diisi");
  }

  let parsedScore;

  if (score !== undefined) {
    parsedScore = Number(score);

    if (!Number.isInteger(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      throw new AppError(400, "Nilai harus bilangan bulat 0 sampai 100");
    }
  }

  const result = await submissionService.review(
    req.params.id,
    { score: parsedScore, feedback },
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.gradeAnswer = async (req, res) => {
  const finalScore = Number(req.body.finalScore);

  if (!Number.isInteger(finalScore) || finalScore < 0) {
    throw new AppError(400, "Nilai jawaban harus bilangan bulat minimal 0");
  }

  const result = await submissionService.gradeAnswer(
    req.params.id,
    req.params.answerId,
    finalScore,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

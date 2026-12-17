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
  const score = Number(req.body.score);

  if (!Number.isInteger(score) || score < 0 || score > 100) {
    throw new AppError(400, "Nilai harus bilangan bulat 0 sampai 100");
  }

  const result = await submissionService.updateScore(req.params.id, score);

  res.json({
    success: true,
    data: result,
  });
};

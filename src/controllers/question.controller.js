const questionService = require("../services/question.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await questionService.findAll(
    req.params.id,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["type", "question"]);

  const result = await questionService.create(
    req.params.id,
    req.body,
    req.user,
  );

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await questionService.update(
    req.params.questionId,
    req.body,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await questionService.remove(
    req.params.questionId,
    req.user,
  );

  res.json({
    success: true,
    message: result.message,
  });
};

const violationService = require("../services/violation.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await violationService.findAll(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["studentId", "category", "description"]);

  const result = await violationService.create(req.body, req.user);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await violationService.update(
    req.params.id,
    req.body,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await violationService.remove(req.params.id, req.user);

  res.json({
    success: true,
    message: result.message,
  });
};

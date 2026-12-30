const staffAssignmentService = require("../services/staffAssignment.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await staffAssignmentService.findAll(req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["userId", "position"]);

  const result = await staffAssignmentService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await staffAssignmentService.update(
    req.params.id,
    req.body,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await staffAssignmentService.remove(req.params.id);

  res.json({
    success: true,
    message: result.message,
  });
};

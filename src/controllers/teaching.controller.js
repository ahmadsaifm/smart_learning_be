const teachingService = require("../services/teaching.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await teachingService.findAll(req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teacherId", "subjectId", "classId"]);

  const result = await teachingService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  requireFields(req.body, ["teacherId", "subjectId", "classId"]);

  const result = await teachingService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  await teachingService.remove(req.params.id);

  res.json({
    success: true,
    message: "Pengajaran dihapus",
  });
};

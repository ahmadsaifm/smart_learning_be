const subjectService = require("../services/subject.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await subjectService.findAll();

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["name"]);

  const result = await subjectService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  requireFields(req.body, ["name"]);

  const result = await subjectService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  await subjectService.remove(req.params.id);

  res.json({
    success: true,
    message: "Mata pelajaran dihapus",
  });
};

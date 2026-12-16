const classService = require("../services/class.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await classService.findAll();

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["name"]);

  const result = await classService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  requireFields(req.body, ["name"]);

  const result = await classService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  await classService.remove(req.params.id);

  res.json({
    success: true,
    message: "Kelas dihapus",
  });
};

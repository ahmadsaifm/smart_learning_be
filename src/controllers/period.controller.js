const periodService = require("../services/period.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await periodService.findAll();

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["name", "startDate", "endDate"]);

  const result = await periodService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  requireFields(req.body, ["name", "startDate", "endDate"]);

  const result = await periodService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  await periodService.remove(req.params.id);

  res.json({
    success: true,
    message: "Tahun ajaran dihapus",
  });
};

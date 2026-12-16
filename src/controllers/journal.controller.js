const journalService = require("../services/journal.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await journalService.findAll(req.query.teachingId);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "date", "topic"]);

  const result = await journalService.create(req.body, req.user);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await journalService.remove(req.params.id, req.user);

  res.json({
    success: true,
    message: result.message,
  });
};

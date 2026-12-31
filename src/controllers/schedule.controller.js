const scheduleService = require("../services/schedule.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await scheduleService.findAll(req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "dayOfWeek", "startTime", "endTime"]);

  const result = await scheduleService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await scheduleService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await scheduleService.remove(req.params.id);

  res.json({
    success: true,
    data: result,
  });
};

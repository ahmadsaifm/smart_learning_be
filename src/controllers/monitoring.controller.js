const monitoringService = require("../services/monitoring.service");

exports.attendance = async (req, res) => {
  const result = await monitoringService.attendance(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.students = async (req, res) => {
  const result = await monitoringService.students(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.kbm = async (req, res) => {
  const result = await monitoringService.kbm(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.materials = async (req, res) => {
  const result = await monitoringService.materials(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.inventory = async (req, res) => {
  const result = await monitoringService.inventory(req.user);

  res.json({
    success: true,
    data: result,
  });
};

exports.overview = async (req, res) => {
  const result = await monitoringService.overview(req.user);

  res.json({
    success: true,
    data: result,
  });
};

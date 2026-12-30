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

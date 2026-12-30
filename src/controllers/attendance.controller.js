const attendanceService = require("../services/attendance.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await attendanceService.findAll(
    req.query.teachingId,
    req.query.date,
    req.query.month,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.findMine = async (req, res) => {
  const result = await attendanceService.findMine(req.user.id);

  res.json({
    success: true,
    data: result,
  });
};

exports.saveBulk = async (req, res) => {
  requireFields(req.body, ["teachingId", "date", "records"]);

  const result = await attendanceService.saveBulk(req.body, req.user);

  res.json({
    success: true,
    data: result,
  });
};

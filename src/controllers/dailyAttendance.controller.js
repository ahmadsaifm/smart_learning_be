const dailyAttendanceService = require("../services/dailyAttendance.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await dailyAttendanceService.findAll(
    req.user,
    req.query.classId,
    req.query.date,
    req.query.month,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.saveBulk = async (req, res) => {
  requireFields(req.body, ["classId", "date", "records"]);

  const result = await dailyAttendanceService.saveBulk(req.body, req.user);

  res.json({
    success: true,
    data: result,
  });
};

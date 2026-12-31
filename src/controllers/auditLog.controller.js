const auditLogService = require("../services/auditLog.service");

exports.findAll = async (req, res) => {
  const result = await auditLogService.findAll(req.query);

  res.json({
    success: true,
    data: result,
  });
};

const notificationService = require("../services/notification.service");

exports.findAll = async (req, res) => {
  const result = await notificationService.findAll(req.user);

  res.json({
    success: true,
    data: result,
  });
};

exports.markRead = async (req, res) => {
  const result = await notificationService.markRead(req.user, req.params.id);

  res.json({
    success: true,
    data: result,
  });
};

exports.markAllRead = async (req, res) => {
  const result = await notificationService.markAllRead(req.user);

  res.json({
    success: true,
    data: result,
  });
};

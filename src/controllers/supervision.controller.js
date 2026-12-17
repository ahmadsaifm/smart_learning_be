const supervisionService = require("../services/supervision.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await supervisionService.findAll(req.user);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["targetUserId", "title", "date"]);

  const result = await supervisionService.create(req.body, req.user);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await supervisionService.update(
    req.params.id,
    req.body,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await supervisionService.remove(req.params.id, req.user);

  res.json({
    success: true,
    message: result.message,
  });
};

const procurementService = require("../services/procurement.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await procurementService.findAll(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["title"]);

  const result = await procurementService.create(req.user, req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await procurementService.update(
    req.user,
    req.params.id,
    req.body,
  );

  res.json({
    success: true,
    data: result,
  });
};

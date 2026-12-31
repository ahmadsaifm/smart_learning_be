const inventoryItemService = require("../services/inventoryItem.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await inventoryItemService.findAll(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["code", "name"]);

  const result = await inventoryItemService.create(req.user, req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await inventoryItemService.update(
    req.user,
    req.params.id,
    req.body,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await inventoryItemService.remove(req.user, req.params.id);

  res.json({
    success: true,
    data: result,
  });
};

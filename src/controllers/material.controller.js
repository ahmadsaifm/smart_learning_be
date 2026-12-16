const materialService = require("../services/material.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await materialService.findAll(req.query.teachingId);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "title"]);

  const result = await materialService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

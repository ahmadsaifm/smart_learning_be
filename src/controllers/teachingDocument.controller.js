const teachingDocumentService = require("../services/teachingDocument.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await teachingDocumentService.findAll(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "title", "type"]);

  const result = await teachingDocumentService.create(req.user, req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await teachingDocumentService.update(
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
  const result = await teachingDocumentService.remove(req.user, req.params.id);

  res.json({
    success: true,
    data: result,
  });
};

const approvalService = require("../services/approval.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  const result = await approvalService.findAll(req.user, req.query);

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["type", "title"]);

  const result = await approvalService.create(req.user, req.body);

  res.locals.audit = {
    action: "create",
    entity: "ApprovalRequest",
    entityId: result.id,
    meta: { type: result.type, title: result.title },
  };

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.decide = async (req, res) => {
  const result = await approvalService.decide(
    req.user,
    req.params.id,
    req.body,
  );

  res.locals.audit = {
    action: result.status === "rejected" ? "reject" : "approve",
    entity: "ApprovalRequest",
    entityId: result.id,
    meta: {
      title: result.title,
      decision: req.body?.decision,
      status: result.status,
    },
  };

  res.json({
    success: true,
    data: result,
  });
};

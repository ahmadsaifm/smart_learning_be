const userService = require("../services/user.service");
const AppError = require("../utils/appError");
const { requireFields } = require("../utils/validate");

const ROLES = ["teacher", "student", "admin", "kepala_sekolah"];

exports.me = async (req, res) => {
  const result = await userService.findById(req.user.id);

  if (!result) {
    throw new AppError(404, "User tidak ditemukan");
  }

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["name", "email", "password", "role"]);

  if (!ROLES.includes(req.body.role)) {
    throw new AppError(400, "Role tidak valid");
  }

  if (req.body.role === "student") {
    requireFields(req.body, ["classId"]);
  }

  const result = await userService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.findAll = async (req, res) => {
  const result = await userService.findAll();

  res.json({
    success: true,
    data: result,
  });
};

exports.findById = async (req, res) => {
  const result = await userService.findById(req.params.id);

  if (!result) {
    throw new AppError(404, "User tidak ditemukan");
  }

  res.json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await userService.update(req.params.id, req.body);

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  await userService.remove(req.params.id);

  res.json({
    success: true,
    message: "User deleted",
  });
};

const authService = require("../services/auth.service");
const AppError = require("../utils/appError");
const { requireFields } = require("../utils/validate");

exports.login = async (req, res) => {
  requireFields(req.body, ["email", "password"]);

  const result = await authService.login(req.body.email, req.body.password);

  if (!result) {
    throw new AppError(401, "Email atau password salah");
  }

  res.json({
    success: true,
    data: result,
  });
};

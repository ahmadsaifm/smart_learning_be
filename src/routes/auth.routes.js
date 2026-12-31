const router = require("express").Router();
const authController = require("../controllers/auth.controller");
const { createRateLimiter } = require("../middlewares/rateLimit.middleware");

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Terlalu banyak percobaan login, coba lagi beberapa saat lagi",
});

router.post("/login", loginLimiter, authController.login);

module.exports = router;

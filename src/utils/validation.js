const AppError = require("./appError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(value) {
  return typeof value === "string" && EMAIL_PATTERN.test(value.trim());
}

function isStrongPassword(value) {
  if (typeof value !== "string" || value.length < 8) return false;

  return /[A-Za-z]/.test(value) && /\d/.test(value);
}

function validateEmail(value) {
  if (!isValidEmail(value)) {
    throw new AppError(400, "Format email tidak valid");
  }
}

function validatePassword(value) {
  if (!isStrongPassword(value)) {
    throw new AppError(
      400,
      "Password minimal 8 karakter dan mengandung huruf serta angka",
    );
  }
}

module.exports = {
  EMAIL_PATTERN,
  isValidEmail,
  isStrongPassword,
  validateEmail,
  validatePassword,
};

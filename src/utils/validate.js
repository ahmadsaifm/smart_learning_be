const AppError = require("./appError");

function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body?.[field];

    return value === undefined || value === null || String(value).trim() === "";
  });

  if (missing.length > 0) {
    throw new AppError(400, `Field wajib belum diisi: ${missing.join(", ")}`);
  }
}

module.exports = { requireFields };

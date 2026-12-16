const AppError = require("./appError");

const STATUSES = ["present", "late", "excused", "absent"];

function parseDate(value) {
  if (!value) {
    throw new AppError(400, "Tanggal wajib diisi");
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, "Tanggal tidak valid");
  }

  return new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
    ),
  );
}

module.exports = { STATUSES, parseDate };

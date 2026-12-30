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

function monthRange(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value));

  if (!match) {
    throw new AppError(400, "Format bulan harus YYYY-MM");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) {
    throw new AppError(400, "Bulan tidak valid");
  }

  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  };
}

module.exports = { STATUSES, parseDate, monthRange };

const { Prisma } = require("@prisma/client");
const multer = require("multer");
const AppError = require("../utils/appError");

function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
}

function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Ukuran file melebihi batas 20 MB"
          : error.message,
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Data sudah ada (duplikat)",
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Data tidak ditemukan",
      });
    }

    if (error.code === "P2003") {
      return res.status(400).json({
        success: false,
        message: "Operasi gagal: data masih berelasi dengan data lain",
      });
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      message: "Data yang dikirim tidak valid",
    });
  }

  console.error(error);

  res.status(500).json({
    success: false,
    message: error.message || "Terjadi kesalahan pada server",
  });
}

module.exports = { notFound, errorHandler };

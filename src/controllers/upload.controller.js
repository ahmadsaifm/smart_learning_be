const AppError = require("../utils/appError");

exports.create = async (req, res) => {
  if (!req.file) {
    throw new AppError(400, "File wajib diunggah");
  }

  res.status(201).json({
    success: true,

    data: {
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    },
  });
};

const teachingService = require("../services/teaching.service");

exports.findAll = async (req, res) => {
  try {
    const result = await teachingService.findAll(req.query);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.create = async (req, res) => {
  try {
    const result = await teachingService.create(req.body);

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

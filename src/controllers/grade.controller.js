const gradeService = require("../services/grade.service");

exports.create = async (req, res) => {
  try {
    const result = await gradeService.create(req.body);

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

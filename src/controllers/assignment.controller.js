const assignmentService = require("../services/assignment.service");

exports.create = async (req, res) => {
  try {
    const result = await assignmentService.create(req.body);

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

exports.findAll = async (req, res) => {
  try {
    const result = await assignmentService.findAll(req.query.teachingId);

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

exports.findById = async (req, res) => {
  try {
    const result = await assignmentService.findById(req.params.id);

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

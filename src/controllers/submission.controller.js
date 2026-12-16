const submissionService = require("../services/submission.service");

exports.create = async (req, res) => {
  try {
    const result = await submissionService.create(req.body);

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

exports.findByAssignment = async (req, res) => {
  try {
    const result = await submissionService.findByAssignment(
      req.params.assignmentId,
    );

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

exports.updateScore = async (req, res) => {
  try {
    const result = await submissionService.updateScore(
      req.params.id,
      req.body.score,
    );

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

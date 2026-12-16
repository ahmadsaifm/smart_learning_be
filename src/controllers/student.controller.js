const studentService = require("../services/student.service");

exports.findAll = async (req, res) => {
  const result = await studentService.findAll(req.query.classId);

  res.json({
    success: true,
    data: result,
  });
};

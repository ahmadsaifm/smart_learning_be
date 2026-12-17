const materialService = require("../services/material.service");
const studentService = require("../services/student.service");
const { requireFields } = require("../utils/validate");

exports.findAll = async (req, res) => {
  let classId = req.query.classId;

  if (req.user.role === "student") {
    const student = await studentService.findByUserId(req.user.id);
    classId = student?.classId ?? "none";
  }

  const result = await materialService.findAll(
    req.query.teachingId,
    classId,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "title"]);

  const result = await materialService.create(req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
};

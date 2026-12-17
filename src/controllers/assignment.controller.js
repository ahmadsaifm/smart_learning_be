const assignmentService = require("../services/assignment.service");
const studentService = require("../services/student.service");
const AppError = require("../utils/appError");
const { requireFields } = require("../utils/validate");

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "title", "deadline"]);

  const deadline = new Date(req.body.deadline);

  if (Number.isNaN(deadline.getTime())) {
    throw new AppError(400, "Deadline tidak valid");
  }

  const result = await assignmentService.create({
    ...req.body,
    deadline,
  });

  res.status(201).json({
    success: true,
    data: result,
  });
};

exports.findAll = async (req, res) => {
  let classId = req.query.classId;

  if (req.user.role === "student") {
    const student = await studentService.findByUserId(req.user.id);
    classId = student?.classId ?? "none";
  }

  const result = await assignmentService.findAll(
    req.query.teachingId,
    classId,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.findById = async (req, res) => {
  const result = await assignmentService.findById(req.params.id);

  if (!result) {
    throw new AppError(404, "Tugas tidak ditemukan");
  }

  res.json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  const result = await assignmentService.update(
    req.params.id,
    req.body,
    req.user,
  );

  res.json({
    success: true,
    data: result,
  });
};

exports.remove = async (req, res) => {
  const result = await assignmentService.remove(req.params.id, req.user);

  res.json({
    success: true,
    message: result.message,
  });
};

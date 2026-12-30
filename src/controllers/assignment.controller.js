const assignmentService = require("../services/assignment.service");
const studentService = require("../services/student.service");
const AppError = require("../utils/appError");
const { requireFields } = require("../utils/validate");

const ASSIGNMENT_TYPES = ["file", "test"];

function ensureType(type) {
  if (type !== undefined && !ASSIGNMENT_TYPES.includes(type)) {
    throw new AppError(400, "Tipe tugas harus file atau test");
  }
}

exports.create = async (req, res) => {
  requireFields(req.body, ["teachingId", "title", "deadline"]);
  ensureType(req.body.type);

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
  let studentId;

  if (req.user.role === "student") {
    const student = await studentService.findByUserId(req.user.id);
    studentId = student?.id ?? "none";
  }

  const result = await assignmentService.findById(req.params.id, {
    studentId,
    includeAnswerKey: ["admin", "teacher"].includes(req.user.role),
  });

  if (!result) {
    throw new AppError(404, "Tugas tidak ditemukan");
  }

  res.json({
    success: true,
    data: result,
  });
};

exports.update = async (req, res) => {
  ensureType(req.body.type);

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

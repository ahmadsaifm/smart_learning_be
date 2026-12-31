require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");

const app = express();

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const classRoutes = require("./routes/class.routes");
const subjectRoutes = require("./routes/subject.routes");
const teachingRoutes = require("./routes/teaching.routes");
const materialRoutes = require("./routes/material.routes");
const assignmentRoutes = require("./routes/assignment.routes");
const submissionRoutes = require("./routes/submission.routes");
const studentRoutes = require("./routes/student.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const journalRoutes = require("./routes/journal.routes");
const periodRoutes = require("./routes/period.routes");
const supervisionRoutes = require("./routes/supervision.routes");
const uploadRoutes = require("./routes/upload.routes");
const questionRoutes = require("./routes/question.routes");
const reportRoutes = require("./routes/report.routes");
const staffAssignmentRoutes = require("./routes/staffAssignment.routes");
const dailyAttendanceRoutes = require("./routes/dailyAttendance.routes");
const violationRoutes = require("./routes/violation.routes");
const monitoringRoutes = require("./routes/monitoring.routes");
const scheduleRoutes = require("./routes/schedule.routes");
const teachingDocumentRoutes = require("./routes/teachingDocument.routes");
const inventoryItemRoutes = require("./routes/inventoryItem.routes");
const procurementRoutes = require("./routes/procurement.routes");
const approvalRoutes = require("./routes/approval.routes");
const notificationRoutes = require("./routes/notification.routes");
const auditLogRoutes = require("./routes/auditLog.routes");
const auditMiddleware = require("./middlewares/audit.middleware");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : null;

app.use(cors(corsOrigins ? { origin: corsOrigins } : undefined));
app.use(express.json({ limit: "1mb" }));
app.use(auditMiddleware);

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Smart School API",
    endpoints: {
      auth: "/auth/login",
      users: "/users",
      classes: "/classes",
      subjects: "/subjects",
      teachings: "/teachings",
      materials: "/materials",
      assignments: "/assignments",
      submissions: "/submissions",
      students: "/students",
      attendances: "/attendances",
      journals: "/journals",
      periods: "/periods",
      supervisions: "/supervisions",
      uploads: "/uploads",
      reports: "/reports",
      staffAssignments: "/staff-assignments",
      dailyAttendances: "/daily-attendances",
      violations: "/violations",
      monitoring: "/monitoring",
      schedules: "/schedules",
      teachingDocuments: "/teaching-documents",
      inventoryItems: "/inventory-items",
      procurementRequests: "/procurement-requests",
      monitoringInventory: "/monitoring/inventory",
      approvals: "/approvals",
      notifications: "/notifications",
      auditLogs: "/audit-logs",
      monitoringOverview: "/monitoring/overview",
    },
  });
});

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/classes", classRoutes);
app.use("/subjects", subjectRoutes);
app.use("/teachings", teachingRoutes);
app.use("/materials", materialRoutes);
app.use("/uploads", uploadRoutes);
app.use("/assignments", questionRoutes);
app.use("/assignments", assignmentRoutes);
app.use("/submissions", submissionRoutes);
app.use("/students", studentRoutes);
app.use("/attendances", attendanceRoutes);
app.use("/journals", journalRoutes);
app.use("/periods", periodRoutes);
app.use("/supervisions", supervisionRoutes);
app.use("/reports", reportRoutes);
app.use("/staff-assignments", staffAssignmentRoutes);
app.use("/daily-attendances", dailyAttendanceRoutes);
app.use("/violations", violationRoutes);
app.use("/monitoring", monitoringRoutes);
app.use("/schedules", scheduleRoutes);
app.use("/teaching-documents", teachingDocumentRoutes);
app.use("/inventory-items", inventoryItemRoutes);
app.use("/procurement-requests", procurementRoutes);
app.use("/approvals", approvalRoutes);
app.use("/notifications", notificationRoutes);
app.use("/audit-logs", auditLogRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

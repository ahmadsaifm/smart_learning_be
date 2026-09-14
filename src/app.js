const express = require('express');
const cors = require('cors');

const app = express();

const userRoutes = require("./routes/user.routes");
// const subjectRoutes = require("./routes/subject.routes");
// const classRoutes = require("./routes/class.routes");
const assignmentRoutes = require("./routes/assignment.routes");
const submissionRoutes = require("./routes/submission.routes");
const gradeRoutes = require("./routes/grade.routes");

app.use(cors());
app.use(express.json());

app.use("/users", userRoutes);
// app.use("/subjects", subjectRoutes);
// app.use("/classes", classRoutes);
app.use("/assignments", assignmentRoutes);
app.use("/submissions", submissionRoutes);
app.use("/grades", gradeRoutes);


module.exports = app;
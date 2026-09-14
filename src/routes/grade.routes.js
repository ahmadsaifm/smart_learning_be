const router = require("express").Router();
const gradeController = require("../controllers/grade.controller");

router.post("/", gradeController.create);

module.exports = router;

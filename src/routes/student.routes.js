const router = require("express").Router();
const studentController = require("../controllers/student.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", studentController.findAll);

module.exports = router;

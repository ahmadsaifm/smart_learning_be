const router = require("express").Router();
const attendanceController = require("../controllers/attendance.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/mine", authorize("student"), attendanceController.findMine);
router.get("/", authorize("teacher", "admin"), attendanceController.findAll);
router.put("/", authorize("teacher", "admin"), attendanceController.saveBulk);

module.exports = router;

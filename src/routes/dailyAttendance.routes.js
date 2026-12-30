const router = require("express").Router();
const dailyAttendanceController = require("../controllers/dailyAttendance.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", dailyAttendanceController.findAll);
router.put("/", dailyAttendanceController.saveBulk);

module.exports = router;

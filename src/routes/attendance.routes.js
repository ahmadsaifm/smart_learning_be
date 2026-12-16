const router = require("express").Router();
const attendanceController = require("../controllers/attendance.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", attendanceController.findAll);
router.put("/", attendanceController.saveBulk);

module.exports = router;

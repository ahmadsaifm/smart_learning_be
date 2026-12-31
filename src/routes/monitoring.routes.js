const router = require("express").Router();
const monitoringController = require("../controllers/monitoring.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/attendance", monitoringController.attendance);
router.get("/students", monitoringController.students);
router.get("/kbm", monitoringController.kbm);
router.get("/materials", monitoringController.materials);

module.exports = router;

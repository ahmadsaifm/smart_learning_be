const router = require("express").Router();
const reportController = require("../controllers/report.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/grades", reportController.grades);
router.get("/attendance", reportController.attendance);
router.get("/journals", reportController.journals);

module.exports = router;

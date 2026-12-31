const router = require("express").Router();
const auditLogController = require("../controllers/auditLog.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("admin"));

router.get("/", auditLogController.findAll);

module.exports = router;

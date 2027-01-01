const router = require("express").Router();
const approvalController = require("../controllers/approval.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin", "kepala_sekolah"));

router.get("/", approvalController.findAll);
router.post("/", approvalController.create);
router.patch("/:id/decide", approvalController.decide);

module.exports = router;

const router = require("express").Router();
const staffAssignmentController = require("../controllers/staffAssignment.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("admin", "kepala_sekolah"));

router.get("/", staffAssignmentController.findAll);
router.post("/", staffAssignmentController.create);
router.put("/:id", staffAssignmentController.update);
router.delete("/:id", staffAssignmentController.remove);

module.exports = router;

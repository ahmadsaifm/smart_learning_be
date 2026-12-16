const router = require("express").Router();
const assignmentController = require("../controllers/assignment.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.post("/", authorize("teacher", "admin"), assignmentController.create);
router.get("/", assignmentController.findAll);
router.get("/:id", assignmentController.findById);

module.exports = router;

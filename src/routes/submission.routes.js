const router = require("express").Router();
const submissionController = require("../controllers/submission.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.post("/", authorize("student"), submissionController.create);
router.get("/mine", authorize("student"), submissionController.findMine);
router.get(
  "/assignment/:assignmentId",
  authorize("teacher", "admin"),
  submissionController.findByAssignment,
);
router.patch(
  "/:id/score",
  authorize("teacher", "admin"),
  submissionController.updateScore,
);

module.exports = router;

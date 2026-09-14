const router = require("express").Router();
const submissionController = require("../controllers/submission.controller");

router.post("/", submissionController.create);
router.get("/assignment/:assignmentId", submissionController.findByAssignment);

module.exports = router;

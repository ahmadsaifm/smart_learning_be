const router = require("express").Router();
const questionController = require("../controllers/question.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get(
  "/:id/questions",
  authorize("teacher", "admin"),
  questionController.findAll,
);
router.post(
  "/:id/questions",
  authorize("teacher", "admin"),
  questionController.create,
);
router.put(
  "/:id/questions/:questionId",
  authorize("teacher", "admin"),
  questionController.update,
);
router.delete(
  "/:id/questions/:questionId",
  authorize("teacher", "admin"),
  questionController.remove,
);

module.exports = router;

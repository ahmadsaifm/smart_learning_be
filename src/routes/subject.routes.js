const router = require("express").Router();
const subjectController = require("../controllers/subject.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", subjectController.findAll);
router.post("/", authorize("admin"), subjectController.create);
router.put("/:id", authorize("admin"), subjectController.update);
router.delete("/:id", authorize("admin"), subjectController.remove);

module.exports = router;

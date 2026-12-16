const router = require("express").Router();
const subjectController = require("../controllers/subject.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", subjectController.findAll);
router.post("/", authorize("admin"), subjectController.create);

module.exports = router;

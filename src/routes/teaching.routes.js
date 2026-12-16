const router = require("express").Router();
const teachingController = require("../controllers/teaching.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", teachingController.findAll);
router.post("/", authorize("admin"), teachingController.create);

module.exports = router;

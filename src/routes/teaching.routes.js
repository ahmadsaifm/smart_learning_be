const router = require("express").Router();
const teachingController = require("../controllers/teaching.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", teachingController.findAll);
router.post("/", authorize("admin"), teachingController.create);
router.put("/:id", authorize("admin"), teachingController.update);
router.delete("/:id", authorize("admin"), teachingController.remove);

module.exports = router;

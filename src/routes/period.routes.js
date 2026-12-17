const router = require("express").Router();
const periodController = require("../controllers/period.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", periodController.findAll);
router.post("/", authorize("admin"), periodController.create);
router.put("/:id", authorize("admin"), periodController.update);
router.delete("/:id", authorize("admin"), periodController.remove);

module.exports = router;

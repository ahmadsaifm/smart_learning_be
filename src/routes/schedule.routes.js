const router = require("express").Router();
const scheduleController = require("../controllers/schedule.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");
const { requirePosition } = require("../middlewares/position.middleware");

router.use(
  authenticate,
  authorize("admin", "teacher"),
  requirePosition("kurikulum"),
);

router.get("/", scheduleController.findAll);
router.post("/", scheduleController.create);
router.put("/:id", scheduleController.update);
router.delete("/:id", scheduleController.remove);

module.exports = router;

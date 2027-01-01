const router = require("express").Router();
const supervisionController = require("../controllers/supervision.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", supervisionController.findAll);
router.post(
  "/",
  authorize("teacher", "admin", "kepala_sekolah"),
  supervisionController.create,
);
router.put(
  "/:id",
  authorize("teacher", "admin", "kepala_sekolah"),
  supervisionController.update,
);
router.delete(
  "/:id",
  authorize("teacher", "admin", "kepala_sekolah"),
  supervisionController.remove,
);

module.exports = router;

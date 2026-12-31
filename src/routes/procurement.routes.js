const router = require("express").Router();
const procurementController = require("../controllers/procurement.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", procurementController.findAll);
router.post("/", procurementController.create);
router.put("/:id", procurementController.update);

module.exports = router;

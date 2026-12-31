const router = require("express").Router();
const inventoryItemController = require("../controllers/inventoryItem.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", inventoryItemController.findAll);
router.post("/", inventoryItemController.create);
router.put("/:id", inventoryItemController.update);
router.delete("/:id", inventoryItemController.remove);

module.exports = router;

const router = require("express").Router();

const userController = require("../controllers/user.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/me", userController.me);

router.post("/", authorize("admin"), userController.create);
router.get("/", authorize("admin"), userController.findAll);
router.get("/:id", authorize("admin"), userController.findById);
router.put("/:id", authorize("admin"), userController.update);
router.delete("/:id", authorize("admin"), userController.remove);

module.exports = router;

const router = require("express").Router();
const classController = require("../controllers/class.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", classController.findAll);
router.post("/", authorize("admin"), classController.create);

module.exports = router;

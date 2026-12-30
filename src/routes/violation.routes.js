const router = require("express").Router();
const violationController = require("../controllers/violation.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", violationController.findAll);
router.post("/", violationController.create);
router.put("/:id", violationController.update);
router.delete("/:id", violationController.remove);

module.exports = router;

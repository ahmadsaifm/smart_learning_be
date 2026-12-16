const router = require("express").Router();
const journalController = require("../controllers/journal.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", journalController.findAll);
router.post("/", journalController.create);
router.delete("/:id", journalController.remove);

module.exports = router;

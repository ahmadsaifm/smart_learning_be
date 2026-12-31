const router = require("express").Router();
const teachingDocumentController = require("../controllers/teachingDocument.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate, authorize("teacher", "admin"));

router.get("/", teachingDocumentController.findAll);
router.post("/", teachingDocumentController.create);
router.put("/:id", teachingDocumentController.update);
router.delete("/:id", teachingDocumentController.remove);

module.exports = router;

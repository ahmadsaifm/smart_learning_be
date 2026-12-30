const router = require("express").Router();
const uploadController = require("../controllers/upload.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { upload } = require("../middlewares/upload.middleware");

router.use(authenticate);

router.post("/", upload.single("file"), uploadController.create);

module.exports = router;

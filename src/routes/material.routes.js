const router = require("express").Router();
const materialController = require("../controllers/material.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

router.use(authenticate);

router.get("/", materialController.findAll);
router.post(
  "/",
  authorize("teacher", "admin"),
  materialController.create,
);

module.exports = router;

const router = require('express').Router();
const assignmentController = require('../controllers/assignment.controller');

router.post('/', assignmentController.create);
router.get('/', assignmentController.findAll);
router.get("/:id", assignmentController.findById);

module.exports = router;
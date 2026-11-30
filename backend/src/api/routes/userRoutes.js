const express = require('express');
const userCtrl = require('../controllers/userCtrl');
const validateRequest = require('../../middleware/validateRequest');
const { createUserSchema, idParamSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/', validateRequest(createUserSchema, 'body'), userCtrl.createUser);
router.get('/', userCtrl.getAllUsers);
router.get('/:id', validateRequest(idParamSchema, 'params'), userCtrl.getUserById);

module.exports = router;
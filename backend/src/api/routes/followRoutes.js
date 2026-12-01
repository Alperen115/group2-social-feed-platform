const express = require('express');
const followCtrl = require('../controllers/followCtrl');
const validateRequest = require('../../middleware/validateRequest');
const { followSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/', validateRequest(followSchema, 'body'), followCtrl.createFollow);
router.delete('/', validateRequest(followSchema, 'body'), followCtrl.deleteFollow);

module.exports = router;
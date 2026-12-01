const express = require('express');
const feedCtrl = require('../controllers/feedCtrl');
const validateRequest = require('../../middleware/validateRequest');
const { userIdParamSchema, feedQuerySchema } = require('../validators/schemas');

const router = express.Router();

router.get(
  '/:userId',
  validateRequest(userIdParamSchema, 'params'),
  validateRequest(feedQuerySchema, 'query'),
  feedCtrl.getUserFeed
);

module.exports = router;
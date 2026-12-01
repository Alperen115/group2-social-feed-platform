const express = require('express');
const postCtrl = require('../controllers/postCtrl');
const validateRequest = require('../../middleware/validateRequest');
const { createPostSchema } = require('../validators/schemas');

const router = express.Router();

router.post('/', validateRequest(createPostSchema, 'body'), postCtrl.createPost);
router.get('/', postCtrl.getPosts);

module.exports = router;
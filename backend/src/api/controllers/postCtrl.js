const { getPostRepo, getProducer } = require('../services/layerGateway');

const createPost = async (req, res) => {
  const post = await getPostRepo().createPost(req.body);
  await getProducer().publishPostCreated(post);

  res.status(201).json({
    success: true,
    data: post,
    messaging: {
      topic: 'post-created',
      status: 'QUEUED_ASYNC',
    },
  });
};

const getPosts = async (req, res) => {
  const authorId = req.query.authorId ? Number(req.query.authorId) : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const posts = await getPostRepo().findPosts({ authorId, limit });

  res.status(200).json({
    success: true,
    count: posts.length,
    data: posts,
  });
};

module.exports = { createPost, getPosts };
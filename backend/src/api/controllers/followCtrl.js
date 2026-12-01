const { getFollowRepo, getFeedRepo, getProducer } = require('../services/layerGateway');

const createFollow = async (req, res) => {
  const { followerId, followingId } = req.body;
  const follow = await getFollowRepo().createFollow(followerId, followingId);
  await getProducer().publishUserFollowed({ followerId, followingId });

  res.status(201).json({
    success: true,
    data: follow,
    messaging: {
      topic: 'user-followed',
      status: 'QUEUED_ASYNC',
    },
  });
};

const deleteFollow = async (req, res) => {
  const { followerId, followingId } = req.body;
  const removed = await getFollowRepo().deleteFollow(followerId, followingId);

  if (!removed) {
    const err = new Error('Follow relationship not found.');
    err.statusCode = 404;
    err.code = 'FOLLOW_NOT_FOUND';
    throw err;
  }

  await getFeedRepo().removeAuthorFromFeed(followerId, followingId);

  res.status(200).json({
    success: true,
    message: `User ${followerId} unfollowed user ${followingId}.`,
  });
};

module.exports = { createFollow, deleteFollow };
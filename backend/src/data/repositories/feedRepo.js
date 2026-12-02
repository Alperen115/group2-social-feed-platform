const { FeedItem, Post, User } = require('../models');

const bulkInsertFeedItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  const rows = items.map((item) => ({
    userId: Number(item.userId),
    postId: Number(item.postId),
    authorId: Number(item.authorId),
    ...(item.createdAt ? { createdAt: item.createdAt } : {}),
  }));

  // Idempotent bulk insert: composite UNIQUE(userId, postId) prevents duplicates on Kafka retries
  const created = await FeedItem.bulkCreate(rows, {
    ignoreDuplicates: true,
  });

  return created.length;
};

const getUserFeed = async (userId, limit = 20, offset = 0) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const feedRows = await FeedItem.findAll({
    where: { userId: Number(userId) },
    include: [
      {
        model: Post,
        as: 'post',
        required: true,
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'username', 'displayName'],
          },
        ],
      },
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: safeLimit,
    offset: safeOffset,
  });

  return feedRows.map((row) => {
    const plain = row.get({ plain: true });
    return {
      feedItemId: plain.id,
      id: plain.post.id,
      authorId: plain.post.authorId,
      content: plain.post.content,
      createdAt: plain.post.createdAt,
      updatedAt: plain.post.updatedAt,
      author: plain.post.author || null,
    };
  });
};

const removeAuthorFromFeed = async (userId, authorId) => {
  return FeedItem.destroy({
    where: {
      userId: Number(userId),
      authorId: Number(authorId),
    },
  });
};

module.exports = {
  bulkInsertFeedItems,
  getUserFeed,
  removeAuthorFromFeed,
};

const { Post, User } = require('../models');

const AUTHOR_INCLUDE = {
  model: User,
  as: 'author',
  attributes: ['id', 'username', 'displayName'],
};

const createPost = async ({ authorId, content }) => {
  const post = await Post.create({
    authorId: Number(authorId),
    content: typeof content === 'string' ? content.trim() : content,
  });

  const postWithAuthor = await Post.findByPk(post.id, {
    include: [AUTHOR_INCLUDE],
  });

  return postWithAuthor.get({ plain: true });
};

const findPosts = async ({ authorId, limit = 20 } = {}) => {
  const where = {};
  if (authorId !== undefined && authorId !== null) {
    where.authorId = Number(authorId);
  }

  const posts = await Post.findAll({
    where,
    include: [AUTHOR_INCLUDE],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: Math.min(Math.max(Number(limit) || 20, 1), 100),
  });

  return posts.map((p) => p.get({ plain: true }));
};

const getRecentByAuthor = async (authorId, limit = 10) => {
  const posts = await Post.findAll({
    where: { authorId: Number(authorId) },
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: Math.min(Math.max(Number(limit) || 10, 1), 50),
  });

  return posts.map((p) => p.get({ plain: true }));
};

module.exports = {
  createPost,
  findPosts,
  getRecentByAuthor,
};

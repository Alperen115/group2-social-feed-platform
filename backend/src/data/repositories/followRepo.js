const { Follow } = require('../models');

const createFollow = async (followerId, followingId) => {
  const follow = await Follow.create({
    followerId: Number(followerId),
    followingId: Number(followingId),
  });
  return follow.get({ plain: true });
};

const deleteFollow = async (followerId, followingId) => {
  const deletedCount = await Follow.destroy({
    where: {
      followerId: Number(followerId),
      followingId: Number(followingId),
    },
  });
  return deletedCount > 0;
};

const getFollowerIds = async (userId) => {
  const rows = await Follow.findAll({
    where: { followingId: Number(userId) },
    attributes: ['followerId'],
  });
  return rows.map((row) => row.followerId);
};

module.exports = {
  createFollow,
  deleteFollow,
  getFollowerIds,
};

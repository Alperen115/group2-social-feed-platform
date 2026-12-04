const { User, Follow } = require('../models');

const createUser = async ({ username, displayName, bio = '' }) => {
  const user = await User.create({
    username: typeof username === 'string' ? username.trim() : username,
    displayName: typeof displayName === 'string' ? displayName.trim() : displayName,
    bio: typeof bio === 'string' ? bio.trim() : '',
  });
  return user.get({ plain: true });
};

const findAllUsers = async () => {
  const users = await User.findAll({
    order: [['id', 'ASC']],
  });
  return users.map((u) => u.get({ plain: true }));
};

const findUserById = async (id) => {
  const numericId = Number(id);
  const user = await User.findByPk(numericId);
  if (!user) return null;

  const [followerCount, followingCount] = await Promise.all([
    Follow.count({ where: { followingId: numericId } }),
    Follow.count({ where: { followerId: numericId } }),
  ]);

  return {
    ...user.get({ plain: true }),
    followerCount,
    followingCount,
  };
};

module.exports = {
  createUser,
  findAllUsers,
  findUserById,
};

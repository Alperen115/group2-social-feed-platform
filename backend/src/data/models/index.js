const { sequelize } = require('../sequelize');
const defineUser = require('./User');
const definePost = require('./Post');
const defineFollow = require('./Follow');
const defineFeedItem = require('./FeedItem');

const User = defineUser(sequelize);
const Post = definePost(sequelize);
const Follow = defineFollow(sequelize);
const FeedItem = defineFeedItem(sequelize);

// Users <-> Posts (1:N)
User.hasMany(Post, {
  foreignKey: 'authorId',
  as: 'posts',
  onDelete: 'CASCADE',
});
Post.belongsTo(User, {
  foreignKey: 'authorId',
  as: 'author',
  onDelete: 'CASCADE',
});

// Users <-> Users via Follows (Self M:N)
User.belongsToMany(User, {
  through: Follow,
  as: 'following',
  foreignKey: 'followerId',
  otherKey: 'followingId',
  onDelete: 'CASCADE',
});
User.belongsToMany(User, {
  through: Follow,
  as: 'followers',
  foreignKey: 'followingId',
  otherKey: 'followerId',
  onDelete: 'CASCADE',
});

// Users & Posts <-> FeedItems (Async Kafka Fan-Out target)
User.hasMany(FeedItem, {
  foreignKey: 'userId',
  as: 'feedItems',
  onDelete: 'CASCADE',
});
FeedItem.belongsTo(User, {
  foreignKey: 'userId',
  as: 'feedOwner',
  onDelete: 'CASCADE',
});
FeedItem.belongsTo(User, {
  foreignKey: 'authorId',
  as: 'author',
  onDelete: 'CASCADE',
});
Post.hasMany(FeedItem, {
  foreignKey: 'postId',
  as: 'feedItems',
  onDelete: 'CASCADE',
});
FeedItem.belongsTo(Post, {
  foreignKey: 'postId',
  as: 'post',
  onDelete: 'CASCADE',
});

const syncDatabase = async ({ force = false, alter = false } = {}) => {
  await sequelize.sync({ force, alter });
  console.log('[Data] Sequelize models synchronized with PostgreSQL.');
};

module.exports = {
  sequelize,
  User,
  Post,
  Follow,
  FeedItem,
  syncDatabase,
};

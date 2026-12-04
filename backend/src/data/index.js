const { sequelize, connectDatabase } = require('./sequelize');
const { User, Post, Follow, FeedItem, syncDatabase } = require('./models');
const userRepo = require('./repositories/userRepo');
const postRepo = require('./repositories/postRepo');
const followRepo = require('./repositories/followRepo');
const feedRepo = require('./repositories/feedRepo');

module.exports = {
  sequelize,
  connectDatabase,
  syncDatabase,
  models: {
    User,
    Post,
    Follow,
    FeedItem,
  },
  userRepo,
  postRepo,
  followRepo,
  feedRepo,
};

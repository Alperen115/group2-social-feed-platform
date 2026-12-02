const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const FeedItem = sequelize.define(
    'FeedItem',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      postId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Posts',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      authorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
    },
    {
      tableName: 'FeedItems',
      timestamps: true,
      updatedAt: false,
      indexes: [
        {
          unique: true,
          name: 'feed_items_user_post_unique',
          fields: ['userId', 'postId'],
        },
        {
          name: 'feed_items_user_created_idx',
          fields: ['userId', 'createdAt'],
        },
      ],
    }
  );

  return FeedItem;
};

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Post = sequelize.define(
    'Post',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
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
      content: {
        type: DataTypes.STRING(280),
        allowNull: false,
        validate: {
          notNull: { msg: 'content is required.' },
          notEmpty: { msg: 'content cannot be empty.' },
          len: {
            args: [1, 280],
            msg: 'content must be between 1 and 280 characters.',
          },
        },
      },
    },
    {
      tableName: 'Posts',
      timestamps: true,
      indexes: [
        {
          name: 'posts_author_created_idx',
          fields: ['authorId', 'createdAt'],
        },
      ],
    }
  );

  return Post;
};

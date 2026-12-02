const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Follow = sequelize.define(
    'Follow',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      followerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      followingId: {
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
      tableName: 'Follows',
      timestamps: true,
      updatedAt: false,
      indexes: [
        {
          unique: true,
          name: 'follows_follower_following_unique',
          fields: ['followerId', 'followingId'],
        },
      ],
      validate: {
        cannotFollowSelf() {
          if (Number(this.followerId) === Number(this.followingId)) {
            throw new Error('A user cannot follow themselves.');
          }
        },
      },
    }
  );

  return Follow;
};

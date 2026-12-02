const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      username: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: {
          name: 'users_username_unique',
          msg: 'Username is already taken.',
        },
        validate: {
          notNull: { msg: 'username is required.' },
          notEmpty: { msg: 'username cannot be empty.' },
          len: {
            args: [2, 30],
            msg: 'username must be between 2 and 30 characters.',
          },
        },
      },
      displayName: {
        type: DataTypes.STRING(60),
        allowNull: false,
        validate: {
          notNull: { msg: 'displayName is required.' },
          notEmpty: { msg: 'displayName cannot be empty.' },
          len: {
            args: [1, 60],
            msg: 'displayName must be between 1 and 60 characters.',
          },
        },
      },
      bio: {
        type: DataTypes.STRING(160),
        allowNull: false,
        defaultValue: '',
        validate: {
          len: {
            args: [0, 160],
            msg: 'bio cannot exceed 160 characters.',
          },
        },
      },
    },
    {
      tableName: 'Users',
      timestamps: true,
    }
  );

  return User;
};

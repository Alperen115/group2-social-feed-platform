const { Sequelize } = require('sequelize');

const databaseUrl = process.env.DATABASE_URL;
const useSsl =
  process.env.DB_SSL === 'true' ||
  Boolean(
    databaseUrl &&
      /sslmode=require|neon\.tech|supabase|aivencloud|render\.com/i.test(databaseUrl)
  );

const commonOptions = {
  dialect: 'postgres',
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
};

const sequelize = databaseUrl
  ? new Sequelize(databaseUrl, commonOptions)
  : new Sequelize(
      process.env.DB_NAME || 'social_feed',
      process.env.DB_USER || 'admin',
      process.env.DB_PASSWORD || 'secret',
      {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 5432),
        ...commonOptions,
      }
    );

const connectDatabase = async () => {
  await sequelize.authenticate();
  console.log('[Data] PostgreSQL connection established successfully.');
};

module.exports = {
  sequelize,
  connectDatabase,
};

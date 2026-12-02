require('dotenv').config();
const app = require('./app');
const { setDependencies } = require('./api/services/layerGateway');
const {
  sequelize,
  connectDatabase,
  syncDatabase,
  userRepo,
  postRepo,
  followRepo,
  feedRepo,
} = require('./data');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  const hasDbConfig = Boolean(process.env.DATABASE_URL || process.env.DB_HOST);

  if (hasDbConfig) {
    try {
      await connectDatabase();
      await syncDatabase();
      setDependencies({
        userRepo,
        postRepo,
        followRepo,
        feedRepo,
        isRealDb: true,
      });
      console.log('[Server] Sequelize Data Layer registered with API Gateway.');
    } catch (err) {
      console.error('[Server] Failed to initialize PostgreSQL/Sequelize:', err.message);
      process.exit(1);
    }
  } else {
    console.warn('[Server] DATABASE_URL not set — running with in-memory mock repositories.');
  }

  const server = app.listen(PORT, () => {
    console.log(`[API] Server is running on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      if (hasDbConfig) {
        await sequelize.close();
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();

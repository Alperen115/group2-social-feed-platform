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
const { startMessaging, stopMessaging, kafkaProducer } = require('./messaging');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  const hasDbConfig = Boolean(process.env.DATABASE_URL || process.env.DB_HOST);
  const hasKafkaConfig = Boolean(process.env.KAFKA_BROKERS);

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
    console.warn('[Server] DATABASE_URL not set - running with in-memory mock repositories.');
  }

  if (hasKafkaConfig) {
    try {
      await startMessaging();
      setDependencies({
        producer: kafkaProducer,
        isRealKafka: true,
      });
      console.log('[Server] Apache Kafka Messaging Layer registered with API Gateway.');
    } catch (err) {
      console.error('[Server] Failed to initialize Apache Kafka:', err.message);
      process.exit(1);
    }
  } else {
    console.warn('[Server] KAFKA_BROKERS not set - running with in-memory mock producer.');
  }

  const server = app.listen(PORT, () => {
    console.log(`[API] Server is running on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      if (hasKafkaConfig) {
        await stopMessaging();
      }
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

// server.js tek noktadan cagirir: await startMessaging(); ... await stopMessaging();
const { ensureTopics } = require('./topics');
const { connectProducer, disconnectProducer } = require('./producer');
const { startFeedConsumer, stopFeedConsumer } = require('./feedConsumer');

async function startMessaging() {
  await ensureTopics();
  await connectProducer();
  await startFeedConsumer();
}

async function stopMessaging() {
  await stopFeedConsumer();
  await disconnectProducer();
}

module.exports = { startMessaging, stopMessaging };

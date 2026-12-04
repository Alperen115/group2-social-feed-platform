// server.js tek noktadan cagirir: await startMessaging(); ... await stopMessaging();
const { ensureTopics } = require('./topics');
const {
  connectProducer,
  disconnectProducer,
  publishPostCreated,
  publishUserFollowed,
  publishToDLQ,
} = require('./producer');
const { startFeedConsumer, stopFeedConsumer } = require('./feedConsumer');
const { getRecentEvents } = require('./eventLog');

async function startMessaging() {
  await ensureTopics();
  await connectProducer();
  await startFeedConsumer();
}

async function stopMessaging() {
  await stopFeedConsumer();
  await disconnectProducer();
}

const kafkaProducer = {
  async publishPostCreated(payload) {
    return publishPostCreated({
      postId: payload.postId ?? payload.id,
      authorId: payload.authorId,
      content: payload.content,
    });
  },
  async publishUserFollowed({ followerId, followingId }) {
    return publishUserFollowed({ followerId, followingId });
  },
  async getRecentEvents(limit = 10) {
    return getRecentEvents(limit);
  },
};

module.exports = {
  startMessaging,
  stopMessaging,
  kafkaProducer,
  publishToDLQ,
};

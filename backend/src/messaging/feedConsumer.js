// Feed Fan-Out Worker: post-created ve user-followed olaylarini tuketir.
// Retry (3 deneme) + idempotent yazim + DLQ.
const kafka = require('./kafkaClient');
const { TOPICS } = require('./topics');
const { publishToDLQ } = require('./producer');
const { pushEvent } = require('./eventLog');

// Aybars'in DAL katmani (imzalar 30 Kasim sozlesmesine gore)
const followRepo = require('../data/repositories/followRepo');
const postRepo = require('../data/repositories/postRepo');
const feedRepo = require('../data/repositories/feedRepo');

const MAX_ATTEMPTS = 3;
const consumer = kafka.consumer({ groupId: 'feed-fanout-group' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// POST_CREATED: yazarin tum takipcilerine + yazarin kendisine FeedItem ekle
async function handlePostCreated({ postId, authorId }) {
  if (!postId || !authorId) throw new Error('POST_CREATED: postId/authorId eksik');
  const followerIds = await followRepo.getFollowerIds(authorId);
  const recipients = [...new Set([...followerIds, authorId])];
  const now = new Date();
  await feedRepo.bulkInsertFeedItems(
    recipients.map((userId) => ({ userId, postId, authorId, createdAt: now }))
  ); // UNIQUE(userId, postId) + ignoreDuplicates => ayni mesaj tekrar gelirse cift kayit olmaz
  return { fanoutCount: recipients.length };
}

// USER_FOLLOWED: takip edilen kisinin son 10 gonderisini yeni takipcinin feed'ine doldur
async function handleUserFollowed({ followerId, followingId }) {
  if (!followerId || !followingId) throw new Error('USER_FOLLOWED: followerId/followingId eksik');
  const posts = await postRepo.getRecentByAuthor(followingId, 10);
  if (posts.length === 0) return { fanoutCount: 0 };
  await feedRepo.bulkInsertFeedItems(
    posts.map((p) => ({
      userId: followerId,
      postId: p.id,
      authorId: followingId,
      createdAt: p.createdAt,
    }))
  );
  return { fanoutCount: posts.length };
}

const HANDLERS = {
  POST_CREATED: handlePostCreated,
  USER_FOLLOWED: handleUserFollowed,
};

// Tek mesaj: parse -> handler. Hata varsa 3 kez dener, olmazsa DLQ'ya yollar.
// ASLA throw etmez; boylece worker cokmez ve offset ilerler.
async function handleMessage(topic, rawValue) {
  let envelope;
  try {
    envelope = JSON.parse(rawValue);
  } catch (err) {
    // Bozuk JSON'u tekrar denemenin anlami yok, direkt DLQ
    await publishToDLQ({ originalTopic: topic, rawValue, reason: `JSON parse hatasi: ${err.message}` });
    return;
  }

  const handler = HANDLERS[envelope.eventType];
  if (!handler) {
    await publishToDLQ({ originalTopic: topic, rawValue, reason: `Bilinmeyen eventType: ${envelope.eventType}` });
    return;
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const result = await handler(envelope.data);
      pushEvent({
        type: envelope.eventType,
        eventId: envelope.eventId,
        topic,
        fanoutCount: result.fanoutCount,
      });
      console.log(`[consumer] ${envelope.eventType} ${envelope.eventId} -> ${result.fanoutCount} feed satiri`);
      return;
    } catch (err) {
      console.warn(`[consumer] deneme ${attempt}/${MAX_ATTEMPTS} basarisiz: ${err.message}`);
      if (attempt < MAX_ATTEMPTS) await sleep(500 * attempt); // basit backoff
      else await publishToDLQ({ originalTopic: topic, rawValue, reason: err.message });
    }
  }
}

async function startFeedConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topics: [TOPICS.POST_CREATED, TOPICS.USER_FOLLOWED], fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      await handleMessage(topic, message.value ? message.value.toString() : '');
    },
  });
  console.log('[consumer] feed-fanout-group basladi');
}

async function stopFeedConsumer() {
  await consumer.disconnect();
}

module.exports = { startFeedConsumer, stopFeedConsumer, handleMessage };

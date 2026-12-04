// KafkaJS Producer: standart JSON zarfi ile olay yayinlar.
const { randomUUID } = require('crypto');
const kafka = require('./kafkaClient');
const { TOPICS } = require('./topics');
const { pushEvent } = require('./eventLog');

const producer = kafka.producer({ allowAutoTopicCreation: false });
let connected = false;

async function connectProducer() {
  if (connected) return;
  await producer.connect();
  connected = true;
}

async function disconnectProducer() {
  if (!connected) return;
  await producer.disconnect();
  connected = false;
}

function buildEnvelope(eventType, data) {
  return {
    eventId: `evt_${randomUUID().slice(0, 13)}`,
    eventType,
    timestamp: new Date().toISOString(),
    data,
  };
}

async function send(topic, key, envelope) {
  await connectProducer();
  await producer.send({
    topic,
    messages: [{ key: String(key), value: JSON.stringify(envelope) }],
  });
  return { topic, status: 'QUEUED_ASYNC', eventId: envelope.eventId };
}

// postCtrl cagirir: DB'ye yazma bittikten sonra
async function publishPostCreated({ postId, authorId, content }) {
  const envelope = buildEnvelope('POST_CREATED', { postId, authorId, content });
  return send(TOPICS.POST_CREATED, authorId, envelope);
}

// followCtrl cagirir
async function publishUserFollowed({ followerId, followingId }) {
  const envelope = buildEnvelope('USER_FOLLOWED', { followerId, followingId });
  return send(TOPICS.USER_FOLLOWED, followerId, envelope);
}

// Consumer, 3 denemeden sonra basarisiz olan mesaji buraya gonderir
async function publishToDLQ({ originalTopic, rawValue, reason }) {
  const envelope = buildEnvelope('DEAD_LETTER', { originalTopic, rawValue, reason });
  await send(TOPICS.DLQ, envelope.eventId, envelope);
  pushEvent({ type: 'DLQ', topic: originalTopic, reason });
}

module.exports = {
  connectProducer,
  disconnectProducer,
  publishPostCreated,
  publishUserFollowed,
  publishToDLQ,
};

// Topic sabitleri + sunucu acilisinda topic'lerin varligini garanti eden yardimci.
const kafka = require('./kafkaClient');

const TOPICS = {
  POST_CREATED: 'post-created',
  USER_FOLLOWED: 'user-followed',
  DLQ: 'feed-events-dlq',
};

async function ensureTopics() {
  const admin = kafka.admin();
  await admin.connect();
  try {
    // Managed Kafka (Aiven free vb.) replication/partition limitleri olabilir; kucuk tutuyoruz.
    await admin.createTopics({
      waitForLeaders: true,
      topics: Object.values(TOPICS).map((topic) => ({
        topic,
        numPartitions: 1,
        replicationFactor: Number(process.env.KAFKA_REPLICATION_FACTOR || 1),
      })),
    }); // topic zaten varsa false doner, hata atmaz
  } finally {
    await admin.disconnect();
  }
}

module.exports = { TOPICS, ensureTopics };

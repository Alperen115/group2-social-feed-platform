// KafkaJS client: lokalde plaintext, bulutta (Aiven/Confluent) SSL + SASL.
// Tum ayarlar ortam degiskenlerinden okunur, koda sifre gomulmez.
const fs = require('fs');
const { Kafka, logLevel } = require('kafkajs');

const config = {
  clientId: process.env.KAFKA_CLIENT_ID || 'group2-social-feed',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(',').map((b) => b.trim()),
  logLevel: logLevel.WARN,
  retry: { initialRetryTime: 300, retries: 8 },
};

if (process.env.KAFKA_SSL === 'true') {
  const caPath = process.env.KAFKA_CA_CERT_PATH;
  config.ssl = caPath ? { ca: [fs.readFileSync(caPath, 'utf-8')] } : true;
}

if (process.env.KAFKA_USERNAME) {
  config.sasl = {
    mechanism: process.env.KAFKA_SASL_MECHANISM || 'scram-sha-256',
    username: process.env.KAFKA_USERNAME,
    password: process.env.KAFKA_PASSWORD,
  };
}

module.exports = new Kafka(config);

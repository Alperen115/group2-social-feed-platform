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

// CA sertifikasi iki sekilde verilebilir:
//  - KAFKA_CA_CERT      : PEM metninin kendisi (Render gibi dosya yuklenemeyen ortamlar)
//  - KAFKA_CA_CERT_PATH : lokaldeki dosya yolu
function loadCaCert() {
  if (process.env.KAFKA_CA_CERT) {
    // Ortam degiskenlerinde satir sonlari bazen "\n" olarak gelir
    return process.env.KAFKA_CA_CERT.replace(/\\n/g, '\n');
  }
  if (process.env.KAFKA_CA_CERT_PATH) {
    return fs.readFileSync(process.env.KAFKA_CA_CERT_PATH, 'utf-8');
  }
  return null;
}

if (process.env.KAFKA_SSL === 'true') {
  const ca = loadCaCert();
  config.ssl = ca ? { ca: [ca] } : true;
}

if (process.env.KAFKA_USERNAME) {
  config.sasl = {
    mechanism: process.env.KAFKA_SASL_MECHANISM || 'scram-sha-256',
    username: process.env.KAFKA_USERNAME,
    password: process.env.KAFKA_PASSWORD,
  };
}

module.exports = new Kafka(config);

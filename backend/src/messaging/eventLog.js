// Son 20 olayi bellekte tutan halkali tampon (ring buffer).
// GET /api/events/recent ve UI'daki canli Kafka seridi bunu kullanir.
const MAX = 20;
const buffer = [];

function pushEvent(entry) {
  buffer.unshift({ at: new Date().toISOString(), ...entry });
  if (buffer.length > MAX) buffer.pop();
}

function getRecentEvents(limit = 10) {
  return buffer.slice(0, Math.min(Number(limit) || 10, MAX));
}

module.exports = { pushEvent, getRecentEvents };

jest.mock('../src/messaging/producer', () => ({
  publishToDLQ: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/data/repositories/followRepo', () => ({
  getFollowerIds: jest.fn(),
}));

jest.mock('../src/data/repositories/postRepo', () => ({
  getRecentByAuthor: jest.fn(),
}));

jest.mock('../src/data/repositories/feedRepo', () => ({
  bulkInsertFeedItems: jest.fn().mockResolvedValue(2),
}));

const { handleMessage } = require('../src/messaging/feedConsumer');
const { publishToDLQ } = require('../src/messaging/producer');
const followRepo = require('../src/data/repositories/followRepo');
const feedRepo = require('../src/data/repositories/feedRepo');
const { getRecentEvents } = require('../src/messaging/eventLog');

describe('Layer II — Kafka Feed Consumer Fan-Out & Dead Letter Queue (DLQ)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('TC-09 (DLQ): malformed JSON is routed to feed-events-dlq without crashing consumer', async () => {
    await expect(handleMessage('post-created', '{not-valid-json')).resolves.toBeUndefined();

    expect(publishToDLQ).toHaveBeenCalledTimes(1);
    expect(publishToDLQ).toHaveBeenCalledWith(
      expect.objectContaining({
        originalTopic: 'post-created',
        rawValue: '{not-valid-json',
        reason: expect.stringContaining('JSON parse'),
      })
    );
  });

  test('TC-09 (DLQ): unknown eventType is safely routed to feed-events-dlq', async () => {
    const raw = JSON.stringify({ eventId: 'evt_unknown_1', eventType: 'UNKNOWN_TYPE', data: {} });

    await expect(handleMessage('post-created', raw)).resolves.toBeUndefined();

    expect(publishToDLQ).toHaveBeenCalledTimes(1);
    expect(publishToDLQ).toHaveBeenCalledWith(
      expect.objectContaining({
        originalTopic: 'post-created',
        reason: expect.stringContaining('UNKNOWN_TYPE'),
      })
    );
  });

  test('TC-07 (Fan-Out): valid POST_CREATED event inserts FeedItems for author and all followers', async () => {
    followRepo.getFollowerIds.mockResolvedValue([2, 3]);

    const raw = JSON.stringify({
      eventId: 'evt_test_fanout_1',
      eventType: 'POST_CREATED',
      timestamp: new Date().toISOString(),
      data: { postId: 99, authorId: 1, content: 'Kafka fan-out verification!' },
    });

    await handleMessage('post-created', raw);

    expect(followRepo.getFollowerIds).toHaveBeenCalledWith(1);
    expect(feedRepo.bulkInsertFeedItems).toHaveBeenCalledTimes(1);

    const insertedRows = feedRepo.bulkInsertFeedItems.mock.calls[0][0];
    expect(insertedRows.map((r) => r.userId).sort()).toEqual([1, 2, 3]);
    expect(publishToDLQ).not.toHaveBeenCalled();
    expect(getRecentEvents(5).some((e) => e.eventId === 'evt_test_fanout_1')).toBe(true);
  });
});

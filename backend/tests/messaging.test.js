require('dotenv').config();

const request = require('supertest');
const app = require('../src/app');
const { setDependencies } = require('../src/api/services/layerGateway');
const {
  sequelize,
  connectDatabase,
  syncDatabase,
  models: { User },
  userRepo,
  postRepo,
  followRepo,
  feedRepo,
} = require('../src/data');

const suffix = Date.now();
const createdUserIds = [];

describe('End-to-End Flow — Post Creation, Fan-Out & Personalized Feed', () => {
  let author;
  let follower;
  let createdPost;

  beforeAll(async () => {
    await connectDatabase();
    await syncDatabase();
    setDependencies({
      userRepo,
      postRepo,
      followRepo,
      feedRepo,
      isRealDb: true,
    });

    author = await userRepo.createUser({
      username: `e2e_author_${suffix}`,
      displayName: 'E2E Author',
    });
    follower = await userRepo.createUser({
      username: `e2e_follower_${suffix}`,
      displayName: 'E2E Follower',
    });
    createdUserIds.push(author.id, follower.id);
  }, 20000);

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await User.destroy({ where: { id: createdUserIds } });
    }
    await sequelize.close();
  }, 20000);

  test('TC-06 & TC-07: Following a user and publishing a post fans out into follower FeedItems', async () => {
    const followRes = await request(app).post('/api/follows').send({
      followerId: follower.id,
      followingId: author.id,
    });
    expect(followRes.status).toBe(201);
    expect(followRes.body.messaging.topic).toBe('user-followed');

    const postRes = await request(app).post('/api/posts').send({
      authorId: author.id,
      content: 'Hello from End-to-End Fan-Out test!',
    });
    expect(postRes.status).toBe(201);
    expect(postRes.body.messaging.topic).toBe('post-created');
    createdPost = postRes.body.data;

    const eventsRes = await request(app).get('/api/events/recent?limit=5');
    expect(eventsRes.status).toBe(200);
    expect(eventsRes.body.data.some((e) => e.postId === createdPost.id)).toBe(true);
  });

  test('TC-10 (E2E): Follower personalized feed displays persisted post and cleans up on unfollow', async () => {
    const feedRes = await request(app).get(`/api/feed/${follower.id}`);
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.data.some((item) => item.id === createdPost.id)).toBe(true);

    const unfollowRes = await request(app).delete('/api/follows').send({
      followerId: follower.id,
      followingId: author.id,
    });
    expect(unfollowRes.status).toBe(200);

    const feedAfterUnfollow = await request(app).get(`/api/feed/${follower.id}`);
    expect(feedAfterUnfollow.status).toBe(200);
    expect(feedAfterUnfollow.body.data.some((item) => item.id === createdPost.id)).toBe(false);
  });
});

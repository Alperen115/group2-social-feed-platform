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

describe('Layer I + III — REST API & Validation Integration Tests', () => {
  let userA;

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
  }, 20000);

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await User.destroy({ where: { id: createdUserIds } });
    }
    await sequelize.close();
  }, 20000);

  test('TC-01: GET /api/health returns 200 and reports connected DB', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.dependencies.db).toBe('connected');
  });

  test('TC-02: POST /api/users creates a new user (201 Created)', async () => {
    const res = await request(app).post('/api/users').send({
      username: `api_user_${suffix}`,
      displayName: 'API Test User',
      bio: 'Testing REST + Sequelize',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    userA = res.body.data;
    createdUserIds.push(userA.id);
  });

  test('TC-03: POST /api/users with existing username returns 409 Conflict', async () => {
    const res = await request(app).post('/api/users').send({
      username: `api_user_${suffix}`,
      displayName: 'Duplicate User',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  test('TC-04: POST /api/posts rejects empty or >280 character content (400 Bad Request)', async () => {
    const emptyRes = await request(app).post('/api/posts').send({
      authorId: userA.id,
      content: '',
    });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.success).toBe(false);

    const longRes = await request(app).post('/api/posts').send({
      authorId: userA.id,
      content: 'a'.repeat(281),
    });
    expect(longRes.status).toBe(400);
    expect(longRes.body.success).toBe(false);
  });

  test('TC-05: POST /api/follows rejects self-follow (400 Bad Request)', async () => {
    const res = await request(app).post('/api/follows').send({
      followerId: userA.id,
      followingId: userA.id,
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/users/:id returns 404 Not Found for non-existent user', async () => {
    const res = await request(app).get('/api/users/99999999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

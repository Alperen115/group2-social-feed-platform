require('dotenv').config();

const {
  sequelize,
  connectDatabase,
  syncDatabase,
  models: { User, FeedItem },
  userRepo,
  postRepo,
  followRepo,
  feedRepo,
} = require('../src/data');

const suffix = Date.now();
const createdUserIds = [];

describe('Layer III — Data Layer (Sequelize ORM & PostgreSQL)', () => {
  let author;
  let follower;
  let post;

  beforeAll(async () => {
    await connectDatabase();
    await syncDatabase();
  }, 20000);

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await User.destroy({ where: { id: createdUserIds } });
    }
    await sequelize.close();
  }, 20000);

  test('TC-02 (Data): createUser persists a user and findUserById returns follow counts', async () => {
    author = await userRepo.createUser({
      username: `data_author_${suffix}`,
      displayName: 'Data Test Author',
      bio: 'Sequelize unit test user',
    });
    createdUserIds.push(author.id);

    follower = await userRepo.createUser({
      username: `data_follower_${suffix}`,
      displayName: 'Data Test Follower',
      bio: '',
    });
    createdUserIds.push(follower.id);

    const fetched = await userRepo.findUserById(author.id);
    expect(fetched).not.toBeNull();
    expect(fetched.username).toBe(`data_author_${suffix}`);
    expect(fetched.followerCount).toBe(0);
    expect(fetched.followingCount).toBe(0);
  });

  test('TC-03 (Data): duplicate username violates unique constraint', async () => {
    await expect(
      userRepo.createUser({
        username: `data_author_${suffix}`,
        displayName: 'Duplicate User',
      })
    ).rejects.toMatchObject({ name: 'SequelizeUniqueConstraintError' });
  });

  test('TC-05 (Data): self-follow is rejected by Sequelize model validation', async () => {
    await expect(followRepo.createFollow(author.id, author.id)).rejects.toMatchObject({
      name: 'SequelizeValidationError',
    });
  });

  test('Follow relationship persists and getFollowerIds returns follower', async () => {
    const follow = await followRepo.createFollow(follower.id, author.id);
    expect(follow.followerId).toBe(follower.id);
    expect(follow.followingId).toBe(author.id);

    const followerIds = await followRepo.getFollowerIds(author.id);
    expect(followerIds).toContain(follower.id);

    const authorProfile = await userRepo.findUserById(author.id);
    expect(authorProfile.followerCount).toBe(1);
  });

  test('TC-08 (Data): bulkInsertFeedItems is idempotent for duplicate (userId, postId)', async () => {
    post = await postRepo.createPost({
      authorId: author.id,
      content: 'Testing idempotent bulkCreate with Sequelize!',
    });
    expect(post.author.username).toBe(`data_author_${suffix}`);

    const row = {
      userId: follower.id,
      postId: post.id,
      authorId: author.id,
      createdAt: post.createdAt,
    };

    // Insert the exact same feed item twice (simulating duplicate Kafka delivery)
    await feedRepo.bulkInsertFeedItems([row]);
    await feedRepo.bulkInsertFeedItems([row]);

    const count = await FeedItem.count({
      where: { userId: follower.id, postId: post.id },
    });
    expect(count).toBe(1);
  });

  test('getUserFeed returns joined post + author and removeAuthorFromFeed clears items', async () => {
    const feed = await feedRepo.getUserFeed(follower.id, 10, 0);
    expect(feed.length).toBe(1);
    expect(feed[0].id).toBe(post.id);
    expect(feed[0].author.username).toBe(`data_author_${suffix}`);

    await feedRepo.removeAuthorFromFeed(follower.id, author.id);
    const afterRemove = await feedRepo.getUserFeed(follower.id, 10, 0);
    expect(afterRemove.length).toBe(0);
  });
});

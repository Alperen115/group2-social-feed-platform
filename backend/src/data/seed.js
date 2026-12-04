require('dotenv').config();

const {
  sequelize,
  connectDatabase,
  syncDatabase,
  models: { User, Post, Follow },
  feedRepo,
} = require('./index');

const seed = async () => {
  try {
    await connectDatabase();
    await syncDatabase();

    // 1. Seed initial demo users (idempotent via findOrCreate)
    const demoUsers = [
      { username: 'alperen', displayName: 'Alperen', bio: 'Layer I — REST API Owner (Express)' },
      { username: 'ahmet', displayName: 'Ahmet', bio: 'Layer II — Messaging Owner (Apache Kafka)' },
      { username: 'aybars', displayName: 'Aybars', bio: 'Layer III — Data Layer Owner (Sequelize ORM)' },
    ];

    const usersByUsername = {};
    for (const u of demoUsers) {
      const [user] = await User.findOrCreate({
        where: { username: u.username },
        defaults: u,
      });
      usersByUsername[u.username] = user;
    }

    const alperen = usersByUsername.alperen;
    const ahmet = usersByUsername.ahmet;
    const aybars = usersByUsername.aybars;

    // 2. Seed initial follow relationships (idempotent)
    const demoFollows = [
      { followerId: ahmet.id, followingId: alperen.id },
      { followerId: aybars.id, followingId: alperen.id },
      { followerId: alperen.id, followingId: ahmet.id },
      { followerId: aybars.id, followingId: ahmet.id },
      { followerId: alperen.id, followingId: aybars.id },
    ];

    for (const f of demoFollows) {
      await Follow.findOrCreate({
        where: { followerId: f.followerId, followingId: f.followingId },
        defaults: f,
      });
    }

    // 3. Seed sample posts only if Posts table is currently empty
    const existingPostCount = await Post.count();
    if (existingPostCount === 0) {
      const createdPosts = await Post.bulkCreate([
        {
          authorId: alperen.id,
          content: 'REST API layer is live with Joi validation and unified error handling!',
        },
        {
          authorId: ahmet.id,
          content: 'Apache Kafka event-driven fan-out pipeline is ready for async feed updates.',
        },
        {
          authorId: aybars.id,
          content: 'PostgreSQL relational schema and Sequelize ORM repositories are online!',
        },
      ]);

      // Populate initial FeedItems for authors and their followers
      const feedItems = [];
      for (const post of createdPosts) {
        const followerRows = await Follow.findAll({
          where: { followingId: post.authorId },
          attributes: ['followerId'],
        });
        const recipients = new Set([
          post.authorId,
          ...followerRows.map((r) => r.followerId),
        ]);
        for (const userId of recipients) {
          feedItems.push({
            userId,
            postId: post.id,
            authorId: post.authorId,
            createdAt: post.createdAt,
          });
        }
      }

      await feedRepo.bulkInsertFeedItems(feedItems);
      console.log(`[Seed] Inserted ${createdPosts.length} sample posts and ${feedItems.length} feed items.`);
    } else {
      console.log(`[Seed] Posts table already has ${existingPostCount} rows; skipping sample post insert.`);
    }

    console.log('[Seed] Demo database seed completed successfully.');
  } catch (err) {
    console.error('[Seed] Failed to seed database:', err);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

seed();

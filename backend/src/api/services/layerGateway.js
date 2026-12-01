const store = {
  users: [
    { id: 1, username: 'alperen', displayName: 'Alperen', bio: 'API Layer Owner', createdAt: new Date().toISOString() },
    { id: 2, username: 'ahmet', displayName: 'Ahmet', bio: 'Kafka Messaging Owner', createdAt: new Date().toISOString() },
    { id: 3, username: 'aybars', displayName: 'Aybars', bio: 'Sequelize Data Owner', createdAt: new Date().toISOString() },
  ],
  posts: [],
  follows: [],
  feedItems: [],
  recentEvents: [],
  nextIds: { user: 4, post: 1, follow: 1, feedItem: 1 },
};

const attachAuthor = (post) => {
  const author = store.users.find((u) => u.id === post.authorId);
  return {
    ...post,
    author: author
      ? { id: author.id, username: author.username, displayName: author.displayName }
      : null,
  };
};

const mockUserRepo = {
  async createUser({ username, displayName, bio = '' }) {
    const exists = store.users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (exists) {
      const err = new Error(`Username '${username}' is already taken.`);
      err.name = 'SequelizeUniqueConstraintError';
      err.errors = [{ message: `username '${username}' must be unique` }];
      throw err;
    }
    const newUser = {
      id: store.nextIds.user++,
      username,
      displayName,
      bio,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    return newUser;
  },

  async findAllUsers() {
    return store.users;
  },

  async findUserById(id) {
    const user = store.users.find((u) => u.id === Number(id));
    if (!user) return null;
    const followerCount = store.follows.filter((f) => f.followingId === user.id).length;
    const followingCount = store.follows.filter((f) => f.followerId === user.id).length;
    return { ...user, followerCount, followingCount };
  },
};

const mockPostRepo = {
  async createPost({ authorId, content }) {
    const author = store.users.find((u) => u.id === Number(authorId));
    if (!author) {
      const err = new Error(`Author with id ${authorId} not found.`);
      err.name = 'SequelizeForeignKeyConstraintError';
      throw err;
    }
    const post = {
      id: store.nextIds.post++,
      authorId: Number(authorId),
      content,
      createdAt: new Date().toISOString(),
    };
    store.posts.push(post);
    return attachAuthor(post);
  },

  async findPosts({ authorId, limit = 20 } = {}) {
    let result = [...store.posts];
    if (authorId) {
      result = result.filter((p) => p.authorId === Number(authorId));
    }
    return result
      .sort((a, b) => b.id - a.id)
      .slice(0, Number(limit))
      .map(attachAuthor);
  },

  async getRecentByAuthor(authorId, limit = 10) {
    return store.posts
      .filter((p) => p.authorId === Number(authorId))
      .sort((a, b) => b.id - a.id)
      .slice(0, Number(limit));
  },
};

const mockFollowRepo = {
  async createFollow(followerId, followingId) {
    const f1 = store.users.find((u) => u.id === Number(followerId));
    const f2 = store.users.find((u) => u.id === Number(followingId));
    if (!f1 || !f2) {
      const err = new Error('Follower or target user not found.');
      err.name = 'SequelizeForeignKeyConstraintError';
      throw err;
    }
    const exists = store.follows.some(
      (f) => f.followerId === Number(followerId) && f.followingId === Number(followingId)
    );
    if (exists) {
      const err = new Error('Already following this user.');
      err.name = 'SequelizeUniqueConstraintError';
      err.errors = [{ message: 'Follow relationship already exists.' }];
      throw err;
    }
    const follow = {
      id: store.nextIds.follow++,
      followerId: Number(followerId),
      followingId: Number(followingId),
      createdAt: new Date().toISOString(),
    };
    store.follows.push(follow);
    return follow;
  },

  async deleteFollow(followerId, followingId) {
    const idx = store.follows.findIndex(
      (f) => f.followerId === Number(followerId) && f.followingId === Number(followingId)
    );
    if (idx === -1) return false;
    store.follows.splice(idx, 1);
    return true;
  },

  async getFollowerIds(userId) {
    return store.follows
      .filter((f) => f.followingId === Number(userId))
      .map((f) => f.followerId);
  },
};

const mockFeedRepo = {
  async bulkInsertFeedItems(items) {
    let inserted = 0;
    for (const item of items) {
      // Idempotency: aynı (userId, postId) çiftini tekrar ekleme
      const exists = store.feedItems.some(
        (fi) => fi.userId === item.userId && fi.postId === item.postId
      );
      if (!exists) {
        store.feedItems.push({
          id: store.nextIds.feedItem++,
          userId: item.userId,
          postId: item.postId,
          authorId: item.authorId,
          createdAt: item.createdAt || new Date().toISOString(),
        });
        inserted++;
      }
    }
    return inserted;
  },

  async getUserFeed(userId, limit = 20, offset = 0) {
    const items = store.feedItems
      .filter((fi) => fi.userId === Number(userId))
      .sort((a, b) => b.postId - a.postId)
      .slice(Number(offset), Number(offset) + Number(limit));

    return items
      .map((fi) => {
        const post = store.posts.find((p) => p.id === fi.postId);
        return post ? { feedItemId: fi.id, ...attachAuthor(post) } : null;
      })
      .filter(Boolean);
  },

  async removeAuthorFromFeed(userId, authorId) {
    store.feedItems = store.feedItems.filter(
      (fi) => !(fi.userId === Number(userId) && fi.authorId === Number(authorId))
    );
  },
};

const recordEvent = (event) => {
  store.recentEvents.unshift(event);
  if (store.recentEvents.length > 20) store.recentEvents.pop();
};

const mockProducer = {
  async publishPostCreated(post) {
    const followerIds = await deps.followRepo.getFollowerIds(post.authorId);
    const recipients = [...new Set([...followerIds, post.authorId])];
    const feedRows = recipients.map((uid) => ({
      userId: uid,
      postId: post.id,
      authorId: post.authorId,
      createdAt: post.createdAt,
    }));
    await deps.feedRepo.bulkInsertFeedItems(feedRows);
    recordEvent({
      eventId: `evt_post_${post.id}`,
      eventType: 'POST_CREATED',
      topic: 'post-created',
      authorId: post.authorId,
      postId: post.id,
      fanOutCount: recipients.length,
      timestamp: new Date().toISOString(),
    });
  },

  async publishUserFollowed({ followerId, followingId }) {
    const recentPosts = await deps.postRepo.getRecentByAuthor(followingId, 10);
    const feedRows = recentPosts.map((p) => ({
      userId: Number(followerId),
      postId: p.id,
      authorId: p.authorId,
      createdAt: p.createdAt,
    }));
    await deps.feedRepo.bulkInsertFeedItems(feedRows);
    recordEvent({
      eventId: `evt_follow_${followerId}_${followingId}_${Date.now()}`,
      eventType: 'USER_FOLLOWED',
      topic: 'user-followed',
      followerId: Number(followerId),
      followingId: Number(followingId),
      backfilledPosts: recentPosts.length,
      timestamp: new Date().toISOString(),
    });
  },

  async getRecentEvents(limit = 10) {
    return store.recentEvents.slice(0, Number(limit));
  },
};

const deps = {
  userRepo: mockUserRepo,
  postRepo: mockPostRepo,
  followRepo: mockFollowRepo,
  feedRepo: mockFeedRepo,
  producer: mockProducer,
  isRealDb: false,
  isRealKafka: false,
};

const setDependencies = (overrides) => {
  Object.assign(deps, overrides);
};

const getDependencyStatus = () => ({
  db: deps.isRealDb ? 'connected' : 'mock-in-memory',
  kafka: deps.isRealKafka ? 'connected' : 'mock-in-memory',
});

module.exports = {
  store,
  setDependencies,
  getDependencyStatus,
  getUserRepo: () => deps.userRepo,
  getPostRepo: () => deps.postRepo,
  getFollowRepo: () => deps.followRepo,
  getFeedRepo: () => deps.feedRepo,
  getProducer: () => deps.producer,
};
// Temporary in-memory data store (Aybars’s Sequelize DAL will be connected on Integration Day)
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

// Mock User Repository (Exactly the same as Aybars' userRepo.js contract)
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

// Active dependencies (mock modules initially, real modules during integration)
const deps = {
  userRepo: mockUserRepo,
};

const setDependencies = (overrides) => {
  Object.assign(deps, overrides);
};

module.exports = {
  store,
  setDependencies,
  getUserRepo: () => deps.userRepo,
};
window.SocialFeed = window.SocialFeed || {};

// Lokal geliştirme için localhost:3000; canlıya alınca Render/Koyeb URL'si yazılacak
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:3000';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const details = payload?.error?.details?.length
      ? ` (${payload.error.details.join(' · ')})`
      : '';
    const msg = `${res.status} ${payload?.error?.code || 'ERROR'}: ${
      payload?.error?.message || 'İstek başarısız oldu.'
    }${details}`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

window.SocialFeed.api = {
  baseUrl: API_BASE_URL,
  getHealth: () => request('/api/health'),
  getUsers: () => request('/api/users'),
  getUserById: (id) => request(`/api/users/${id}`),
  createUser: (data) => request('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  createPost: (data) => request('/api/posts', { method: 'POST', body: JSON.stringify(data) }),
  getPosts: (authorId) => request(authorId ? `/api/posts?authorId=${authorId}` : '/api/posts'),
  followUser: (followerId, followingId) =>
    request('/api/follows', { method: 'POST', body: JSON.stringify({ followerId, followingId }) }),
  unfollowUser: (followerId, followingId) =>
    request('/api/follows', { method: 'DELETE', body: JSON.stringify({ followerId, followingId }) }),
  getFeed: (userId) => request(`/api/feed/${userId}?limit=20&offset=0`),
  getRecentEvents: () => request('/api/events/recent?limit=10'),
};
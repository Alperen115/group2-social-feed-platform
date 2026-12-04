(function () {
  const { api, userPanel, postFollow } = window.SocialFeed;
  const state = {
    users: [],
    activeUserId: 1,
    followedMap: {},
  };

  async function refreshHealth() {
    const pill = document.getElementById('health-pill');
    try {
      const h = await api.getHealth();
      pill.textContent = `API OK · DB: ${h.dependencies.db} · Kafka: ${h.dependencies.kafka}`;
      pill.className = 'health-pill ok';
    } catch {
      pill.textContent = 'API Bağlantı Hatası (npm run dev açık mı?)';
      pill.className = 'health-pill err';
    }
  }

  // Ahmet kendi feedView.js modülünü ekleyene kadar çalışan temel önizleme kancası
  async function renderFeedAndEventsFallback() {
    const feedEl = document.getElementById('feed-container');
    const eventsEl = document.getElementById('events-container');

    try {
      const [feedRes, evRes] = await Promise.all([
        api.getFeed(state.activeUserId),
        api.getRecentEvents(),
      ]);

      feedEl.innerHTML = feedRes.data.length
        ? feedRes.data
            .map(
              (item) => `
              <article class="post-item">
                <div class="post-header">
                  <strong>${item.author?.displayName || 'Kullanıcı'} <span class="muted">@${item.author?.username || ''}</span></strong>
                  <span class="muted">${new Date(item.createdAt).toLocaleTimeString('tr-TR')}</span>
                </div>
                <p class="post-content">${item.content}</p>
              </article>`
            )
            .join('')
        : '<p class="muted">Bu kullanıcının akışında henüz gönderi yok. Birini takip edip gönderi paylaşmayı dene!</p>';

      eventsEl.innerHTML = evRes.data.length
        ? evRes.data
            .map(
              (ev) =>
                `<div class="event-item">[${ev.topic}] ${ev.eventType} · ${new Date(ev.timestamp).toLocaleTimeString('tr-TR')}</div>`
            )
            .join('')
        : '<p class="muted">Henüz işlenmiş olay yok.</p>';
    } catch (err) {
      feedEl.innerHTML = `<div class="feedback error">${err.message}</div>`;
    }
  }

  async function refreshAll() {
    await refreshHealth();
    const usersRes = await api.getUsers();
    state.users = usersRes.data;

    if (!state.users.some((u) => u.id === state.activeUserId) && state.users.length) {
      state.activeUserId = state.users[0].id;
    }

    userPanel.renderSelector(state.users, state.activeUserId);
    const profileRes = await api.getUserById(state.activeUserId);
    userPanel.renderProfile(profileRes.data);
    postFollow.renderUsersList(state.users, state.activeUserId, state.followedMap[state.activeUserId]);

    if (window.SocialFeed.feedView?.render) {
      await window.SocialFeed.feedView.render(state.activeUserId);
    } else {
      await renderFeedAndEventsFallback();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    userPanel.init({
      onUserChanged: async (newId) => {
        state.activeUserId = newId;
        await refreshAll();
      },
      onUserCreated: async (createdId) => {
        state.activeUserId = createdId;
        await refreshAll();
      },
    });

    postFollow.init({
      getActiveUserId: () => state.activeUserId,
      followedMap: state.followedMap,
      onActionComplete: refreshAll,
    });

    document.getElementById('refresh-feed-btn').addEventListener('click', refreshAll);
    refreshAll();
  });
})();
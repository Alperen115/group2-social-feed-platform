window.SocialFeed = window.SocialFeed || {};

window.SocialFeed.userPanel = {
  init({ onUserChanged, onUserCreated }) {
    const select = document.getElementById('active-user-select');
    const toggleBtn = document.getElementById('toggle-new-user-btn');
    const closeBtn = document.getElementById('close-new-user-btn');
    const panel = document.getElementById('new-user-panel');
    const form = document.getElementById('new-user-form');
    const feedback = document.getElementById('new-user-feedback');

    const showFeedback = (text, type) => {
      feedback.textContent = text;
      feedback.className = `feedback ${type}`;
    };

    toggleBtn.addEventListener('click', () => panel.classList.toggle('hidden'));
    closeBtn.addEventListener('click', () => panel.classList.add('hidden'));

    select.addEventListener('change', (e) => onUserChanged(Number(e.target.value)));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedback.classList.add('hidden');
      const username = document.getElementById('new-username').value.trim();
      const displayName = document.getElementById('new-displayname').value.trim();
      const bio = document.getElementById('new-bio').value.trim();

      try {
        const res = await window.SocialFeed.api.createUser({ username, displayName, bio });
        showFeedback(`@${res.data.username} başarıyla oluşturuldu!`, 'success');
        panel.classList.add('hidden');
        form.reset();
        await onUserCreated(res.data.id);
      } catch (err) {
        showFeedback(err.message, 'error');
      }
    });
  },

  renderSelector(users, activeUserId) {
    const select = document.getElementById('active-user-select');
    select.innerHTML = users
      .map(
        (u) =>
          `<option value="${u.id}" ${u.id === activeUserId ? 'selected' : ''}>@${u.username} (${u.displayName})</option>`
      )
      .join('');
  },

  renderProfile(user) {
    const details = document.getElementById('profile-details');
    const stats = document.getElementById('profile-stats');
    if (!user) {
      details.textContent = 'Kullanıcı bulunamadı.';
      stats.textContent = '';
      return;
    }
    stats.textContent = `${user.followerCount ?? 0} Takipçi · ${user.followingCount ?? 0} Takip`;
    details.innerHTML = `<strong>${user.displayName}</strong> <span class="muted">@${user.username}</span><br><span class="muted">${user.bio || 'Henüz bio eklenmedi.'}</span>`;
  },
};
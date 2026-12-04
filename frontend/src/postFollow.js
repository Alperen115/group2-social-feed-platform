window.SocialFeed = window.SocialFeed || {};

window.SocialFeed.postFollow = {
  init({ getActiveUserId, onActionComplete, followedMap }) {
    const form = document.getElementById('create-post-form');
    const textarea = document.getElementById('post-content');
    const counter = document.getElementById('char-counter');
    const postFeedback = document.getElementById('post-feedback');
    const followFeedback = document.getElementById('follow-feedback');
    const usersList = document.getElementById('users-list');

    const setBox = (el, text, type) => {
      el.textContent = text;
      el.className = `feedback ${type}`;
    };

    textarea.addEventListener('input', () => {
      const len = textarea.value.length;
      counter.textContent = `${len} / 280`;
      counter.classList.toggle('over', len > 280);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      postFeedback.classList.add('hidden');
      const authorId = getActiveUserId();
      const content = textarea.value;

      try {
        const res = await window.SocialFeed.api.createPost({ authorId, content });
        setBox(
          postFeedback,
          `Gönderi #${res.data.id} kaydedildi ve Kafka '${res.messaging.topic}' konusuna iletildi.`,
          'success'
        );
        textarea.value = '';
        counter.textContent = '0 / 280';
        counter.classList.remove('over');
        await onActionComplete();
      } catch (err) {
        setBox(postFeedback, err.message, 'error');
      }
    });

    usersList.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-target-id]');
      if (!btn) return;
      followFeedback.classList.add('hidden');

      const followerId = getActiveUserId();
      const followingId = Number(btn.dataset.targetId);
      const isFollowing = btn.dataset.following === 'true';

      try {
        if (isFollowing) {
          await window.SocialFeed.api.unfollowUser(followerId, followingId);
          followedMap[followerId]?.delete(followingId);
          setBox(followFeedback, `Kullanıcı #${followingId} takipten çıkıldı.`, 'success');
        } else {
          await window.SocialFeed.api.followUser(followerId, followingId);
          if (!followedMap[followerId]) followedMap[followerId] = new Set();
          followedMap[followerId].add(followingId);
          setBox(followFeedback, `Kullanıcı #${followingId} takip edildi (user-followed).`, 'success');
        }
        await onActionComplete();
      } catch (err) {
        // 409 Conflict gelirse zaten takip ediliyor demektir -> buton durumunu eşitle
        if (err.status === 409) {
          if (!followedMap[followerId]) followedMap[followerId] = new Set();
          followedMap[followerId].add(followingId);
        }
        setBox(followFeedback, err.message, 'error');
        await onActionComplete();
      }
    });
  },

  renderUsersList(users, activeUserId, followedSet) {
    const usersList = document.getElementById('users-list');
    const others = users.filter((u) => u.id !== activeUserId);
    if (!others.length) {
      usersList.innerHTML = '<li class="muted">Takip edilecek başka kullanıcı yok.</li>';
      return;
    }

    usersList.innerHTML = others
      .map((u) => {
        const following = followedSet?.has(u.id) || false;
        return `
          <li class="user-row">
            <div class="user-meta">
              <strong>${u.displayName}</strong>
              <small>@${u.username}</small>
            </div>
            <button
              class="btn ${following ? 'btn-danger-outline' : 'btn-secondary'}"
              data-target-id="${u.id}"
              data-following="${following}"
              type="button"
            >${following ? 'Takipten Çık' : 'Takip Et'}</button>
          </li>
        `;
      })
      .join('');
  },
};
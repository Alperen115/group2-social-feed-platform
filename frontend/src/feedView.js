// Ahmet: Kisisellestirilmis Feed + canli Kafka olay seridi.
// main.js, window.SocialFeed.feedView.render(userId) varsa bunu cagirir.
(function () {
  window.SocialFeed = window.SocialFeed || {};
  const { api } = window.SocialFeed;

  const AUTO_REFRESH_MS = 5000;
  let currentUserId = null;
  let seenFeedIds = new Set(); // yeni gelen gonderileri vurgulamak icin
  let firstRender = true;
  let timer = null;

  // Kullanici icerigi HTML'e gomulmeden once temizlenir (XSS onlemi)
  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const time = (iso) => new Date(iso).toLocaleTimeString('tr-TR');

  function injectStyles() {
    if (document.getElementById('feedview-styles')) return;
    const style = document.createElement('style');
    style.id = 'feedview-styles';
    style.textContent = `
      .fv-new { animation: fvFlash 2.5s ease-out; }
      @keyframes fvFlash { from { background: rgba(37,99,235,0.18); } to { background: transparent; } }
      .fv-badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:12px; font-weight:600; margin-right:8px; }
      .fv-badge.post   { background: rgba(37,99,235,0.14); color:#1d4ed8; }
      .fv-badge.follow { background: rgba(124,58,237,0.14); color:#6d28d9; }
      .fv-badge.dlq    { background: rgba(220,38,38,0.14); color:#b91c1c; }
      .fv-event { display:flex; flex-wrap:wrap; align-items:center; gap:4px; padding:8px 0; border-bottom:1px solid rgba(128,128,128,0.2); }
      .fv-event:last-child { border-bottom:none; }
      .fv-auto { display:inline-flex; align-items:center; gap:6px; margin-right:10px; font-size:13px; }
    `;
    document.head.appendChild(style);
  }

  function renderFeed(items) {
    const el = document.getElementById('feed-container');
    if (!items.length) {
      el.innerHTML =
        '<p class="muted">Bu kullanıcının akışında henüz gönderi yok. Birini takip edip gönderi paylaşmayı dene!</p>';
      return;
    }
    el.innerHTML = items
      .map((item) => {
        const isNew = !firstRender && !seenFeedIds.has(item.feedItemId);
        return `
          <article class="post-item ${isNew ? 'fv-new' : ''}">
            <div class="post-header">
              <strong>${esc(item.author?.displayName || 'Kullanıcı')}
                <span class="muted">@${esc(item.author?.username || '')}</span></strong>
              <span class="muted">${time(item.createdAt)}</span>
            </div>
            <p class="post-content">${esc(item.content)}</p>
          </article>`;
      })
      .join('');
    seenFeedIds = new Set(items.map((i) => i.feedItemId));
  }

  function describeEvent(ev) {
    if (ev.type === 'POST_CREATED') {
      return { cls: 'post', label: 'Yeni gönderi', text: `${ev.fanoutCount ?? 0} akışa dağıtıldı` };
    }
    if (ev.type === 'USER_FOLLOWED') {
      return { cls: 'follow', label: 'Yeni takip', text: `${ev.fanoutCount ?? 0} eski gönderi akışa eklendi` };
    }
    if (ev.type === 'DLQ') {
      return { cls: 'dlq', label: 'DLQ', text: ev.reason || 'İşlenemeyen olay kuyruğa alındı' };
    }
    return { cls: 'post', label: ev.type || 'Olay', text: '' };
  }

  function renderEvents(events) {
    const el = document.getElementById('events-container');
    if (!events.length) {
      el.innerHTML = '<p class="muted">Henüz işlenmiş olay yok.</p>';
      return;
    }
    el.innerHTML = events
      .map((ev) => {
        const d = describeEvent(ev);
        return `
          <div class="fv-event">
            <span class="fv-badge ${d.cls}">${esc(d.label)}</span>
            <span>${esc(d.text)}</span>
            <span class="muted">· ${esc(ev.topic || '')} · ${time(ev.at)}</span>
          </div>`;
      })
      .join('');
  }

  async function render(userId) {
    if (userId !== currentUserId) {
      // kullanici degisti: vurgulari sifirla
      currentUserId = userId;
      seenFeedIds = new Set();
      firstRender = true;
    }
    const feedEl = document.getElementById('feed-container');
    try {
      const [feedRes, evRes] = await Promise.all([api.getFeed(userId), api.getRecentEvents()]);
      renderFeed(feedRes.data || []);
      renderEvents(evRes.data || []);
      firstRender = false;
    } catch (err) {
      feedEl.innerHTML = `<div class="feedback error">${esc(err.message)}</div>`;
    }
  }

  // "Otomatik yenile (5 sn)" kutusunu mevcut butonun yanina ekler
  function initAutoRefresh() {
    const btn = document.getElementById('refresh-feed-btn');
    if (!btn || document.getElementById('fv-auto-toggle')) return;
    const label = document.createElement('label');
    label.className = 'fv-auto';
    label.innerHTML = '<input type="checkbox" id="fv-auto-toggle" /> Otomatik yenile (5 sn)';
    btn.parentNode.insertBefore(label, btn);

    label.querySelector('input').addEventListener('change', (e) => {
      clearInterval(timer);
      if (e.target.checked) {
        timer = setInterval(() => {
          if (!document.hidden && currentUserId) render(currentUserId);
        }, AUTO_REFRESH_MS);
      }
    });
  }

  injectStyles();
  initAutoRefresh();
  window.SocialFeed.feedView = { render };
})();

// Lokalde localhost, canlida Render backend'i kullanir
window.API_BASE_URL =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://group2-social-feed-api.onrender.com';

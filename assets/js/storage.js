/* Helper localStorage aman untuk mode incognito */
window.wifiAppStore = {
  get(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(key, val); } catch { }
  }
};

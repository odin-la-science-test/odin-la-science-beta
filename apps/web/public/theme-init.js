// AgDR-0038 — no-FOUT theme initialization. Runs render-blocking in <head>
// BEFORE React mounts, so the correct light/dark class is on <html> before the
// first paint (prevents the theme flash). External (not inline) because the
// strict CSP (script-src 'self', no 'unsafe-inline') would block an inline
// script. Mirrors applyTheme() + the first-time default in
// src/stores/theme-store.ts; React's initTheme() then applies the full preset
// colors + density on mount.
(function () {
  try {
    var theme = null;
    var raw = localStorage.getItem('theme-storage');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.state && typeof parsed.state.theme === 'string') {
        theme = parsed.state.theme;
      }
    }
    if (!theme) {
      // First-time user: match getSystemPreferredPreset() — light if the OS
      // prefers light, otherwise the default "dim" dark theme.
      var prefersLight =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: light)').matches;
      theme = prefersLight ? 'light' : 'dim';
    }
    var root = document.documentElement;
    root.classList.remove('dark', 'dim', 'light', 'onyx');
    root.classList.add(theme === 'light' ? 'light' : 'dark');
    if (theme === 'dim') root.classList.add('dim');
    if (theme === 'onyx') root.classList.add('onyx');
    root.style.colorScheme = theme === 'light' ? 'light' : 'dark';
  } catch (e) {
    // localStorage / JSON unavailable — leave defaults; React applies the
    // theme on mount.
  }
})();

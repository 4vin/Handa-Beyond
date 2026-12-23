(() => {
  const KEY = 'handa_theme';
  function readTheme() {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }
  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.title = dark ? 'Light mode' : 'Dark mode';
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#243140' : '#1f4e79');
    const logoSrc = (dark ? 'logo-dark.png' : 'logo.png') + '?v=handa-beyond-78';
    const landingLogo = document.getElementById('landing-brand-logo');
    if (landingLogo) {
      landingLogo.onerror = function () { this.onerror = null; this.src = 'logo.png'; };
      landingLogo.src = logoSrc;
    }
    const sidebarLogo = document.getElementById('sidebar-brand-logo');
    if (sidebarLogo) {
      sidebarLogo.onerror = function () { this.onerror = null; this.src = 'logo.png'; };
      sidebarLogo.src = logoSrc;
    }
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) favicon.href = 'logo-mark.png?v=handa-beyond-78';
  }
  window.toggleHubTheme = function () {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (e) {}
    applyTheme(next);
  };
  window.applyHubTheme = applyTheme;
  applyTheme(readTheme());
  document.addEventListener('DOMContentLoaded', () => applyTheme(readTheme()));
})();

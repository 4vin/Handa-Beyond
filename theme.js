(() => {
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.style.colorScheme = 'light';
    try { localStorage.removeItem('handa_theme'); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#1f4e79');
    const landingLogo = document.getElementById('landing-brand-logo');
    if (landingLogo) {
      landingLogo.onerror = function () { this.onerror = null; this.src = 'logo.png'; };
      landingLogo.src = 'logo.png?v=handa-beyond-83';
    }
    const sidebarLogo = document.getElementById('sidebar-brand-logo');
    if (sidebarLogo) {
      sidebarLogo.onerror = function () { this.onerror = null; this.src = 'logo.png'; };
      sidebarLogo.src = 'logo.png?v=handa-beyond-83';
    }
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon) favicon.href = 'logo-mark.png?v=handa-beyond-83';
  }
  window.toggleHubTheme = function () { applyTheme(); };
  window.applyHubTheme = applyTheme;
  applyTheme();
  document.addEventListener('DOMContentLoaded', applyTheme);
})();

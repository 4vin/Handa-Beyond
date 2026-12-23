(() => {
  let lastInfoOpener = null;
  let infoCloseTimer = null;
  window.openHubInfo = function (which) {
    if (which === 'guide' && typeof window.openHubPage === 'function') {
      if (typeof window.openHomeGuide === 'function') window.openHomeGuide();
      else window.openHubPage('guide');
      return;
    }
    if (which !== 'letter') return;
    clearTimeout(infoCloseTimer);
    const modal = document.getElementById('creator-letter');
    if (!modal) return;
    lastInfoOpener = document.activeElement;
    modal.classList.remove('info-closing');
    modal.hidden = false;
    const heading = modal.querySelector('h2');
    if (heading) heading.focus();
  };
  window.closeHubInfo = function (which) {
    if (which !== 'letter') return;
    const modal = document.getElementById('creator-letter');
    if (!modal || modal.hidden) return;
    const opener = lastInfoOpener;
    modal.classList.add('info-closing');
    infoCloseTimer = setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove('info-closing');
      if (opener && typeof opener.focus === 'function') opener.focus();
    }, 260);
  };
  window.toggleLandingFaq = function () {
    const button = document.getElementById('open-landing-faq');
    const menu = document.getElementById('landing-faq-menu');
    if (!button || !menu) return;
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      window.setTimeout(() => {
        const box = menu.getBoundingClientRect();
        if (box.top >= 72 && box.bottom <= window.innerHeight - 12) return;
        const screen = document.getElementById('landing-screen');
        const top = Math.max(0, box.top + (screen && screen.scrollHeight > screen.clientHeight + 4 ? screen.scrollTop : window.scrollY) - 84);
        if (screen && screen.scrollHeight > screen.clientHeight + 4) screen.scrollTo({ top, behavior: 'smooth' });
        else window.scrollTo({ top, behavior: 'smooth' });
      }, 480);
    }
  };
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const letter = document.getElementById('creator-letter');
    if (letter && !letter.hidden) {
      event.stopImmediatePropagation();
      closeHubInfo('letter');
      return;
    }
    const menu = document.getElementById('landing-faq-menu');
    const button = document.getElementById('open-landing-faq');
    if (menu && menu.classList.contains('is-open')) {
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      if (button) button.setAttribute('aria-expanded', 'false');
    }
  }, true);
})();

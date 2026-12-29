document.addEventListener('DOMContentLoaded', () => {

  // =========================================
  // FOOTER YEAR
  // =========================================

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // =========================================
  // LANGUAGE TOGGLE
  // =========================================

  function readPref(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function savePref(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Session-only preference */ }
  }
  const langToggle = document.getElementById('lang-toggle');
  const translatables = document.querySelectorAll('[data-en]');
  let currentLang = readPref('lang') === 'ta' ? 'ta' : 'en';

  const nav = document.querySelector('header nav');
  const dock = document.querySelector('.quick-links');

  function applyLanguage() {
    document.documentElement.lang = currentLang;
    nav.setAttribute('aria-label', currentLang === 'ta' ? 'முதன்மை மெனு' : 'Main menu');
    dock.setAttribute('aria-label', currentLang === 'ta' ? 'விரைவு இணைப்புகள்' : 'Quick links');
    document.getElementById('dark-mode-toggle').setAttribute('aria-label',
      currentLang === 'ta' ? 'இருண்ட தோற்றம்' : 'Dark mode');
    if (langToggle) {
      langToggle.setAttribute('aria-label', currentLang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்றவும்');
      langToggle.textContent = currentLang === 'en' ? 'தமிழ்' : 'English';
    }

    translatables.forEach((el) => {
      const text = el.dataset[currentLang];
      if (!text) return;
      // Update only leaf elements (no child elements)
      if (el.children.length === 0) {
        el.textContent = text;
      }
    });
  }

  applyLanguage();

  langToggle?.addEventListener('click', () => {
    currentLang = currentLang === 'en' ? 'ta' : 'en';
    savePref('lang', currentLang);
    applyLanguage();
  });

  // =========================================
  // DARK MODE TOGGLE
  // =========================================

  const darkToggle = document.getElementById('dark-mode-toggle');

  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let preference = readPref('theme');
  function applyTheme() {
    const dark = preference === 'dark' || (preference !== 'light' && systemTheme.matches);
    document.body.classList.toggle('dark-mode', dark);
    darkToggle.setAttribute('aria-pressed', String(dark));
  }
  applyTheme();
  systemTheme.addEventListener('change', applyTheme);
  darkToggle.addEventListener('click', () => {
    preference = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
    savePref('theme', preference);
    applyTheme();
  });

  // =========================================
  // HAMBURGER MENU
  // =========================================

  const hamburger = document.getElementById('hamburger');
  const navMenu   = document.getElementById('nav-menu');

  const header = document.querySelector('header');
  const mobile = matchMedia('(max-width: 1080px)');
  const compactTamil = matchMedia('(max-width: 1400px)');
  function setMenu(open) {
    navMenu.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', currentLang === 'ta'
      ? (open ? 'மெனுவை மூடு' : 'மெனுவைத் திற')
      : (open ? 'Close menu' : 'Open menu'));
    hamburger.textContent = open ? '✕' : '☰';
  }
  function measureNav() {
    document.documentElement.style.setProperty('--nav-height', header.offsetHeight + 'px');
    document.documentElement.style.setProperty('--dock-height', dock.offsetHeight + 'px');
  }
  setMenu(false);
  measureNav();
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(measureNav);
    observer.observe(header);
    observer.observe(dock);
  } else {
    window.addEventListener('resize', measureNav);
  }
  hamburger.addEventListener('click', () => setMenu(!navMenu.classList.contains('open')));
  langToggle.addEventListener('click', () => { setMenu(false); measureNav(); });
  mobile.addEventListener('change', () => setMenu(false));
  compactTamil.addEventListener('change', () => setMenu(false));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navMenu.classList.contains('open')) {
      setMenu(false);
      hamburger.focus();
    }
  });

  const fees = document.getElementById('pay-fees');
  function revealFees() {
    if (fees && location.hash === '#pay-fees') fees.open = true;
  }
  revealFees();
  window.addEventListener('hashchange', revealFees);
  document.querySelector('.fee-link')?.addEventListener('click', () => {
    if (fees) fees.open = true;
  });

  // Video embeds remain click-to-load.
  document.querySelectorAll('.load-embed').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const frame = link.nextElementSibling?.content?.querySelector('iframe');
      if (!frame) return;
      event.preventDefault();
      link.replaceWith(frame);
      frame.focus();
    });
  });
});

// This script is deferred, so both elements exist before install events arrive.
(() => {
  const panel = document.getElementById('install-panel');
  const button = document.getElementById('install-app');
  const standalone = matchMedia('(display-mode: standalone)');
  let pending;

  function clearInstall() {
    pending = null;
    panel.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', event => {
    if (standalone.matches || typeof event.prompt !== 'function') return;
    event.preventDefault();
    pending = event;
    panel.hidden = false;
  });
  button.addEventListener('click', async () => {
    if (!pending) return;
    const request = pending;
    clearInstall();
    try {
      await request.prompt();
    } catch {
      // A stale prompt cannot be retried. Browser menu installation stays available.
      console.warn('Install prompt unavailable. Use the browser menu to install.');
    }
  });
  window.addEventListener('appinstalled', clearInstall);
  standalone.addEventListener('change', () => {
    if (standalone.matches) clearInstall();
  });
})();

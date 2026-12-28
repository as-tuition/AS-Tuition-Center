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

  function applyLanguage() {
    document.documentElement.lang = currentLang;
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

  // Apply saved preference
  if (readPref('theme') === 'dark') {
    document.body.classList.add('dark-mode');
    darkToggle.setAttribute('aria-pressed', 'true');
  }

  darkToggle?.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    savePref('theme', isDark ? 'dark' : 'light');
    darkToggle.setAttribute('aria-pressed', String(isDark));
  });

  // =========================================
  // HAMBURGER MENU
  // =========================================

  const hamburger = document.getElementById('hamburger');
  const navMenu   = document.getElementById('nav-menu');

  const nav = document.querySelector('nav');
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
    document.documentElement.style.setProperty('--nav-height', nav.offsetHeight + 'px');
  }
  setMenu(false);
  measureNav();
  if (window.ResizeObserver) new ResizeObserver(measureNav).observe(nav);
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

  // Keep third-party frames inert until requested. Direct links work without JS.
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

/* =========================================================
   A.S Tuition Center — FINAL PRODUCTION JS
   Features:
   - Footer year (once, here only)
   - Language toggle with localStorage
   - Dark mode toggle with localStorage
   - Hamburger menu (mobile)
   - Smooth scroll (merged with hamburger close)
   - Button press effect
========================================================= */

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
    if (darkToggle) darkToggle.textContent = '☀️';
  }

  darkToggle?.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    savePref('theme', isDark ? 'dark' : 'light');
    darkToggle.textContent = isDark ? '☀️' : '🌙';
  });

  // =========================================
  // HAMBURGER MENU
  // =========================================

  const hamburger = document.getElementById('hamburger');
  const navMenu   = document.getElementById('nav-menu');

  const nav = document.querySelector('nav');
  const mobile = matchMedia('(max-width: 768px)');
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
  navMenu.addEventListener('click', () => setMenu(false));
  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navMenu.classList.contains('open')) {
      setMenu(false);
      hamburger.focus();
    }
  });
});

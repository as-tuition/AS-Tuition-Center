// Basic opt-in: do not contact Google Analytics before the visitor agrees.
(() => {
  const id = 'G-V02V5W10PQ';
  const key = 'as-tuition:analytics:v1';
  const panel = document.getElementById('analytics-choice');
  const settings = document.getElementById('analytics-settings');
  const allow = document.getElementById('analytics-allow');
  const decline = document.getElementById('analytics-decline');
  const cookiePath = new URL('./', location.href).pathname;
  let choice = null;
  let started = false;
  try { choice = localStorage.getItem(key); } catch { /* Keep the choice in memory. */ }

  function gtag() { window.dataLayer.push(arguments); }

  document.querySelectorAll('[data-review-action]').forEach(link => {
    link.addEventListener('click', () => {
      if (!started || choice !== 'allow' || !navigator.onLine) return;
      gtag('event', 'google_review_click', {review_action: link.dataset.reviewAction});
    });
  });

  function start() {
    if (started || choice !== 'allow' || !navigator.onLine) return;
    started = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      cookie_domain: 'none', cookie_path: cookiePath, cookie_prefix: 'astuition'
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }

  function choose(value) {
    choice = value;
    panel.hidden = true;
    if (choice === 'allow') return start();
    window['ga-disable-' + id] = true;
    let cookies = '';
    try { cookies = document.cookie; } catch { /* Cookies are disabled. */ }
    for (const entry of cookies.split(';')) {
      const name = entry.split('=')[0].trim();
      if (name.startsWith('astuition_')) {
        document.cookie = name + '=; Max-Age=0; Path=' + cookiePath;
      }
    }
    if (started) location.reload();
  }

  function save(value) {
    try { localStorage.setItem(key, value); } catch { /* Storage may be blocked. */ }
    choose(value);
  }

  settings.hidden = false;
  settings.addEventListener('click', () => {
    panel.hidden = false;
    (choice === 'allow' ? decline : allow).focus();
  });
  allow.addEventListener('click', () => save('allow'));
  decline.addEventListener('click', () => save('decline'));
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) choose(event.newValue);
  });
  window.addEventListener('online', start);
  if (choice === 'allow' || choice === 'decline') choose(choice);
  else panel.hidden = false;
})();

// The site remains usable when the browser disables service workers or storage.
(() => {
  const notice = document.getElementById('offline-notice');
  const status = document.getElementById('cache-status');
  const note = document.getElementById('payment-notice');
  const show = state => {
    for (const item of status.children) item.hidden = item.id !== state;
  };
  let worker;
  function connection() {
    const offline = !navigator.onLine;
    notice.hidden = note.hidden = !offline;
    if (offline || !worker) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = event => {
      show(event.data ? 'cache-updated' : 'cache-stale');
      channel.port1.close();
    };
    worker.postMessage('refresh-public-files', [channel.port2]);
  }
  connection();
  window.addEventListener('offline', connection);
  window.addEventListener('online', connection);

  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    show('cache-unavailable');
    return;
  }
  navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
    .then(async registration => {
      const installing = registration.installing;
      if (installing && !registration.active) {
        const check = () => {
          if (installing.state === 'redundant') show('cache-unavailable');
        };
        installing.addEventListener('statechange', check);
        check();
      }
      await navigator.serviceWorker.ready;
      worker = registration.active;
      show('cache-ready');
    })
    .catch(() => show('cache-unavailable'));
})();

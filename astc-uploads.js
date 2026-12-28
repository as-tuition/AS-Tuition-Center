// Pages may skip rebuilds for updates pushed by GITHUB_TOKEN.
(async () => {
  const list = document.getElementById('astc-uploads');
  if (!list) return;
  try {
    const response = await fetch('https://raw.githubusercontent.com/as-tuition/AS-Tuition-Center/main/astc-videos.json', {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache'
    });
    if (!response.ok) return;
    const videos = await response.json();
    const items = videos.slice(0, 8).map(([id, title]) => {
      if (!/^[a-zA-Z0-9_-]{11}$/.test(id) || typeof title !== 'string') throw Error();
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = 'https://www.youtube.com/watch?v=' + id;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = title + ' ↗';
      item.append(link);
      return item;
    });
    if (items.length) list.replaceChildren(...items);
  } catch {
    // Keep the initial links and the always-current YouTube playlist.
  }
})();

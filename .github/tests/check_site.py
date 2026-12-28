"""Run from the project root with Python 3. No network access required."""
import json
import struct
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = 'https://as-tuition.github.io/AS-Tuition-Center/'


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.targets = []
        self.links = {}
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, f"Duplicate id {a['id']}"
            self.ids.add(a['id'])
        if 'data-ta' in a or 'data-en' in a:
            assert a.get('data-ta') and a.get('data-en'), f'Incomplete translation at {self.getpos()}'
        if a.get('target') == '_blank':
            assert {'noopener', 'noreferrer'} <= set(a.get('rel', '').split()), self.getpos()
        if tag == 'link':
            self.links[a['rel']] = a['href']
        if tag == 'meta':
            self.meta[a.get('name') or a.get('property') or a.get('http-equiv')] = a.get('content')
        for key in ('href', 'src'):
            if a.get(key):
                self.targets.append(a[key])
        if 'srcset' in a:
            self.targets.extend(x.split()[0] for x in a['srcset'].split(','))


page = Page()
page.feed(Path('index.html').read_text(encoding='utf-8'))
page.close()
for target in page.targets:
    url = urlsplit(target)
    if url.scheme:
        assert url.scheme in ('https', 'tel', 'upi'), target
    elif target.startswith('#'):
        assert url.fragment in page.ids, f'Broken anchor {target}'
    else:
        assert Path(url.path).is_file(), f'Missing local file {target}'

assert page.links['canonical'] == page.meta['og:url'] == ROOT
assert page.meta['description'] and page.meta['google-site-verification']
assert 'worker-src' in page.meta['Content-Security-Policy']
assert ROOT in [e.text for e in ET.parse('sitemap.xml').iterfind('.//{*}loc')]
manifest = page.links['manifest']
app = json.loads(Path(manifest).read_text())
for key in ('start_url', 'scope', 'id'):
    assert urljoin(urljoin(ROOT, manifest), app[key]) == ROOT, key
assert app['name'] and app['display'] == 'standalone'
assert {'192x192', '512x512'} <= {i['sizes'] for i in app['icons'] if i.get('purpose','any') == 'any'}
for icon in app['icons']:
    data = (Path(manifest).parent / icon['src']).read_bytes()
    assert data.startswith(b'\x89PNG\r\n\x1a\n'), icon['src']
    assert '%dx%d' % struct.unpack('>II', data[16:24]) == icon['sizes'], icon['src']
print(f'Checked {len(page.targets)} references, {len(page.ids)} IDs and {len(app["icons"])} icons')

"""Run from repo root with Playwright and Chrome. Serve at the GitHub Pages subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copy2, copytree
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import expect, sync_playwright


def check(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.add_init_script("""(() => {
        window.metrics = {lcp: 0, layoutShiftTotal: 0};
        new PerformanceObserver(list => {
            for (const entry of list.getEntries()) metrics.lcp = entry.startTime;
        }).observe({type: 'largest-contentful-paint', buffered: true});
        new PerformanceObserver(list => {
            for (const entry of list.getEntries())
                if (!entry.hadRecentInput) metrics.layoutShiftTotal += entry.value;
        }).observe({type: 'layout-shift', buffered: true});
    })()""")
    page.goto(url)
    expect(page.locator('#cache-ready')).to_be_visible(timeout=20000)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    assert page.evaluate('navigator.serviceWorker.controller.scriptURL') == url + 'sw.js'
    session = page.context.new_cdp_session(page)
    manifest = session.send('Page.getAppManifest')
    assert manifest['url'] == url + 'manifest.webmanifest', manifest.get('errors')
    assert not any(e['critical'] for e in manifest['errors']), manifest['errors']

    size = sum(Path(f).stat().st_size for f in (
        'index.html','style.css','features.css','practice.js','features.js','script.js','analytics.js','offline.js'))
    print('Local Chrome performance (ms), source bytes:', page.evaluate(
        "({...metrics, load: performance.getEntriesByType('navigation')[0].loadEventEnd})"), size)
    assert size < 140 * 1024, 'Review growth of initial HTML, scripts and styles'
    for w, h in [(320, 568), (393, 852), (667, 375), (768, 1024), (1366, 768)]:
        page.set_viewport_size({'width': w, 'height': h})
        for lang in ['en', 'ta']:
            print('Testing', w, h, lang, flush=True)
            if page.locator('html').get_attribute('lang') != lang:
                page.locator('#lang-toggle').click()
            expect(page.locator('html')).to_have_attribute('lang', lang)
            expect(page.locator('.quick-links a').first).to_have_text('Home' if lang == 'en' else 'முகப்பு')
            if page.evaluate('document.documentElement.scrollWidth > innerWidth + 1'):
                offenders = page.evaluate('''() => Array.from(document.querySelectorAll("body *"))
                    .filter(el => el.getBoundingClientRect().right > innerWidth + 1)
                    .map(el => [el.tagName, el.id, el.className, el.getBoundingClientRect().right])
                    .slice(0, 10)''')
                raise AssertionError((w, lang, 'horizontal overflow', offenders))
            if w <= 800:
                expect(page.locator('.quick-links')).to_be_visible()
                page.locator('#hamburger').click()
                expect(page.locator('#nav-menu')).to_be_visible()
                page.keyboard.press('Escape')
                expect(page.locator('#nav-menu')).to_be_hidden()
                page.locator('.quick-links a[href="#courses"]').click()
                page.wait_for_function("location.hash === '#courses'")
                assert page.evaluate("""() => {
                    const rect = s => document.querySelector(s).getBoundingClientRect();
                    const title = rect('#courses h2');
                    return title.top >= rect('header').bottom - 1 &&
                           title.bottom <= rect('.quick-links').top + 1;
                }"""), (w, lang, 'hidden course heading')
                page.locator('.quick-links a[href="#home"]').click()
            else:
                expect(page.locator('.quick-links')).to_be_hidden()

    page.set_viewport_size({'width': 393, 'height': 852})
    page.locator('#dark-mode-toggle').click()
    expect(page.locator('#dark-mode-toggle')).to_have_attribute('aria-pressed', 'true')
    assert page.url == url + "#home"
    assert page.evaluate("async () => !!(await caches.match('./index.html'))")
    page.context.set_offline(True)
    response = page.reload(wait_until='domcontentloaded')
    assert response and response.from_service_worker and response.ok
    expect(page.locator('#offline-notice')).to_be_visible()
    expect(page.locator('html')).to_have_attribute('lang', 'ta')
    expect(page.locator('#dark-mode-toggle')).to_have_attribute('aria-pressed', 'true')
    page.locator('#contact summary').click()
    expect(page.locator('#payment-notice')).to_be_visible()
    page.locator('.qr-wrapper img').scroll_into_view_if_needed()
    page.wait_for_function("Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)")
    assert page.evaluate("""async () => {
        if (lessons.length !== 9) return false;
        for (const item of lessons) {
            if (item.questions.length !== 3 || item.questions.some(q => !q.options[q.answer])) return false;
            const response = await fetch(item.file);
            if (!response.ok || !(await response.text()).startsWith('%PDF')) return false;
        }
        return true;
    }""")
    page.locator('#level').select_option(index=1)
    page.locator('#subjects button').nth(1).click()
    expect(page.locator('#sheet')).to_have_attribute('href','study/science-9-10.pdf')
    page.locator('#start').click()
    for i in range(3):
        answer = page.evaluate(f'lessons[4].questions[{i}].answer')
        page.locator('#quiz button').nth(answer).click()
        expect(page.locator('#quiz p')).to_be_visible()
        page.locator('#quiz .btn').click()
    expect(page.locator('#quiz')).to_contain_text('3 / 3')
    page.locator('#timed').check()
    page.locator('#start').click()
    expect(page.locator('#clock')).not_to_be_empty()
    page.locator('#level').select_option(index=0)
    expect(page.locator('#clock')).to_be_empty()
    page.locator('.ask').last.click()
    page.locator('#parent').fill('TestParent')
    page.locator('#grade').select_option('9')
    page.locator('#notes').fill('A & B?')
    expect(page.locator('#preview')).to_contain_text('சங்கீதா')
    page.evaluate('window.open = link => { window.testLink = link; }')
    page.locator('#send').click()
    assert page.evaluate("""() => {
        const target = new URL(window.testLink);
        return target.origin + target.pathname === 'https://wa.me/919524863508'
          && target.searchParams.get('text') === document.getElementById('preview').textContent
          && !JSON.stringify(localStorage).includes('TestParent');
    }""")
    page.locator('#clear').click()
    expect(page.locator('#preview')).not_to_contain_text('TestParent')
    expect(page.locator('#drive-offline')).to_be_visible()
    page.locator('#resources summary').first.click()
    expect(page.locator('#resources iframe')).to_have_count(0)
    page.locator('#resources summary').first.click()
    page.context.set_offline(False)
    expect(page.locator('#offline-notice')).to_be_hidden()
    expect(page.locator('#cache-updated')).to_be_visible(timeout=15000)
    expect(page.locator('#drive-offline')).to_be_hidden()
    # Use a local fixture for the third-party view. Never hit a real Drive account.
    page.route('https://drive.google.com/**', lambda route: route.fulfill(
        status=200, content_type='text/html', body='<p>Folder loaded</p>'))
    panels = page.locator('#resources details')
    expect(panels).to_have_count(3)
    for i, folder in enumerate(['1wm9iASrxrYTCpHPCZ0CRNLnMghWo4n8C', '1f83Bqiiv6iGNNIgCcjWeyCTBDrVO26FG', '1ZSIdrpxmzQXd5GhGGr7rJRwDOxpMtCCY']):
        panel = panels.nth(i)
        expect(panel.locator('a')).to_have_attribute('href', 'https://drive.google.com/drive/folders/' + folder)
        for _ in range(2):
            panel.locator('summary').click()
            expect(panel.locator('iframe')).to_have_attribute('src',
                'https://drive.google.com/embeddedfolderview?id=' + folder + '#list')
            expect(panel.frame_locator('iframe').get_by_text('Folder loaded')).to_be_visible()
            panel.locator('summary').click()
            expect(panel.locator('iframe')).to_have_count(0)
    # Intercept the external script so CI never sends analytics data.
    # Exercise the buttons without navigating or publishing a review.
    page.evaluate("""() => {
        for (const a of document.querySelectorAll('[data-review-action]'))
            a.addEventListener('click', event => event.preventDefault());
    }""")
    page.locator('[data-review-action="read"]').click()
    assert page.evaluate("typeof window.dataLayer === 'undefined'")
    tags = []
    def intercept(route):
        tags.append(route.request.url)
        route.fulfill(status=200, content_type='application/javascript', body='/* test */')

    page.route('https://www.googletagmanager.com/**', intercept)
    tag = page.locator('script[src*="googletagmanager.com"]')
    expect(tag).to_have_count(0)
    page.locator('#analytics-decline').click()
    page.reload()
    expect(page.locator('#analytics-choice')).to_be_hidden()
    expect(tag).to_have_count(0)
    page.locator('#analytics-settings').click()
    with page.expect_response('https://www.googletagmanager.com/**'):
        page.locator('#analytics-allow').click()
    assert tags == ['https://www.googletagmanager.com/gtag/js?id=G-V02V5W10PQ']
    assert page.evaluate("dataLayer.some(x => x[0] === 'config' && x[1] === 'G-V02V5W10PQ')")
    page.evaluate("""() => {
        for (const a of document.querySelectorAll('[data-review-action]'))
            a.addEventListener('click', event => event.preventDefault());
    }""")
    for action in ('read', 'write'):
        page.locator(f'[data-review-action="{action}"]').click()
    assert page.evaluate("""dataLayer.filter(x => x[1] === 'google_review_click')
        .map(x => x[2].review_action)""") == ['read', 'write']
    page.locator('#analytics-settings').click()
    with page.expect_navigation():
        page.locator('#analytics-decline').click()
    expect(tag).to_have_count(0)
    assert len(tags) == 1
    assert not errors, errors
    print('PASS browser checks')


with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp, 'AS-Tuition-Center')
    root.mkdir()
    for path in ('index.html', 'features.js', 'features.css', 'practice.js', 'style.css', 'script.js', 'offline.js', 'analytics.js', 'sw.js', 'manifest.webmanifest'):
        copy2(path, root)
    for path in ('icons', 'images', 'public', 'study'):
        copytree(path, root / path)
    handler = partial(SimpleHTTPRequestHandler, directory=tmp)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        url = f'http://127.0.0.1:{server.server_port}/{root.name}/'
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel='chrome')
            check(browser.new_page(color_scheme='light', reduced_motion='reduce'))
            browser.close()
        finally:
            server.shutdown()

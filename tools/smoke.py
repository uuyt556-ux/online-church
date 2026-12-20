import sys, json, time, os
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/church_test'
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=[
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
        '--enable-webgl', '--disable-gpu-sandbox', '--no-sandbox'
    ])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    page = ctx.new_page()
    console = []
    page.on('console', lambda m: console.append((m.type, m.text)))
    page.on('pageerror', lambda e: console.append(('pageerror', str(e))))
    page.goto(URL, wait_until='load', timeout=60000)
    try:
        page.wait_for_function('window.__church && window.__church.ready === true', timeout=45000)
    except Exception as e:
        print('READY TIMEOUT', e)
    time.sleep(2.5)
    st = page.evaluate('window.__church ? window.__church.state() : null')
    print('STATE', json.dumps(st, ensure_ascii=False, indent=1))
    print('ERRORS_JS', page.evaluate('window.__church ? window.__church.errors : []'))
    for t, txt in console:
        if t in ('error', 'warning', 'pageerror'):
            print('CONSOLE', t, txt[:800])
    page.screenshot(path=os.path.join(OUT, '00_start.png'))
    browser.close()
print('done')

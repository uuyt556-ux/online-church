import time, json
from playwright.sync_api import sync_playwright
LAUNCH = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding']
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=LAUNCH)
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, locale='ko-KR')
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    page.goto('http://127.0.0.1:8091/index.html', wait_until='load', timeout=90000)
    page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
    time.sleep(1.5)
    page.evaluate("window.__church.teleport(0, 5.0, 0); window.__church.setCam(0, 0.3, 13)")
    time.sleep(0.8)
    print('prompt hidden?', page.evaluate("document.getElementById('prompt').hidden"))
    print('rect', page.evaluate("JSON.stringify(document.getElementById('prompt').getBoundingClientRect())"))
    print('at point elem', page.evaluate("(() => { const r = document.getElementById('prompt').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2); return e ? e.id + '|' + e.className : 'none'; })()"))
    print('anim', page.evaluate("getComputedStyle(document.getElementById('prompt')).animationName"))
    t0 = time.time()
    try:
        page.click('#prompt', timeout=6000)
        print('click ok in', round(time.time() - t0, 2))
    except Exception as e:
        print('click fail', round(time.time() - t0, 2), str(e)[:300])
        page.evaluate("document.getElementById('prompt').click()")
        print('js click done')
    time.sleep(0.6)
    print('state', json.dumps(page.evaluate('window.__church.state()'), ensure_ascii=False)[:400])
    b.close()

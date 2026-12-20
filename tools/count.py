import sys, json, time
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8091/index.html'
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-gpu-watchdog'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, locale='ko-KR')
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    page.goto(BASE, wait_until='load', timeout=90000)
    page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
    time.sleep(1.5)
    info = page.evaluate('''() => {
      const s = window.__church.scene;
      const rows = [];
      let totalMesh=0, totalSprite=0, totalPoints=0, totalInst=0, instCount=0;
      s.children.forEach((c, i) => {
        let m=0, sp=0, pt=0, im=0, ic=0;
        c.traverse((o) => { if (o.isInstancedMesh) { im++; ic += o.count; } else if (o.isMesh) m++; else if (o.isSprite) sp++; else if (o.isPoints) pt++; });
        rows.push({ i, type: c.type, name: c.name||'', m, sp, pt, im, ic });
        totalMesh += m; totalSprite += sp; totalPoints += pt; totalInst += im; instCount += ic;
      });
      return { rows, totalMesh, totalSprite, totalPoints, totalInst, instCount };
    }''')
    print("TOTALS", info["totalMesh"], info["totalSprite"], info["totalPoints"], info["totalInst"], info["instCount"]); [print(r["i"], r["type"], "m=%d"%r["m"], "sp=%d"%r["sp"], "pt=%d"%r["pt"], "im=%d"%r["im"], "ic=%d"%r["ic"]) for r in info["rows"] if r["m"]>3 or r["sp"]>0 or r["im"]>0]
    b.close()

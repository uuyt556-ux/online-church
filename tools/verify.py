import sys, json, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/church_final'
ONLY = [s.strip() for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s.strip()]
os.makedirs(OUT, exist_ok=True)

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist']

REPORT_PATH = os.path.join(OUT, '_report.json')
if os.path.exists(REPORT_PATH) and ONLY:
    try: report = json.load(open(REPORT_PATH, encoding='utf-8'))
    except Exception: report = {'checks': [], 'errors': [], 'console': [], 'shots': []}
else:
    report = {'checks': [], 'errors': [], 'console': [], 'shots': []}

def check(name, ok, detail=''):
    report['checks'] = [c for c in report['checks'] if c['name'] != name]
    report['checks'].append({'name': name, 'ok': bool(ok), 'detail': str(detail)})
    print(('PASS' if ok else 'FAIL'), name, '-', str(detail)[:160])

class H:
    def __init__(self, page, prefix='', ctx=None):
        self.page = page; self.prefix = prefix; self.ctx = ctx
    def js(self, code):
        return self.page.evaluate(code)
    def state(self):
        return self.page.evaluate('window.__church.state()')
    def wait(self, s):
        time.sleep(s)
    def tele(self, x, z, yaw=None, cam=None):
        y = 'undefined' if yaw is None else str(yaw)
        self.js(f"window.__church.teleport({x}, {z}, {y})")
        if cam is not None:
            self.js(f"window.__church.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.5)
    def wait_prompt(self, want='', timeout=5.0):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                st = self.state()
                if want and st['prompt'] == want: return st['prompt']
                if not want and st['prompt']: return st['prompt']
            except Exception: pass
            time.sleep(0.25)
        try: return self.state()['prompt']
        except Exception: return None
    def shot(self, name, wait=0.5):
        if os.environ.get('NOSHOT') == '1':
            time.sleep(min(wait, 0.25)); return
        time.sleep(wait)
        if not self.js('!!(window.__church && window.__church.ready)'):
            self.page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
            time.sleep(1.0)
        if self.js('window.__church.ctxLost()'):
            print('  !! CTX LOST before', name)
        self.js('window.__church.pause(true)')
        time.sleep(0.15)
        self.js('window.__church.renderOnce()')
        time.sleep(0.2)
        last = None
        for attempt in range(2):
            try:
                self.page.screenshot(path=os.path.join(OUT, self.prefix + name + '.png'), timeout=60000)
                last = None
                break
            except Exception as e:
                last = e
                time.sleep(0.8)
                try: self.js('window.__church.renderOnce()')
                except Exception: pass
        self.js('window.__church.pause(false)')
        if last is not None:
            raise last
        if (self.prefix + name) not in report['shots']: report['shots'].append(self.prefix + name)
    def click(self, sel):
        self.page.click(sel, timeout=10000)
    def fill(self, sel, val):
        self.page.fill(sel, val)
    def press(self, sel, key):
        self.page.press(sel, key)
    def text(self, sel):
        return self.page.inner_text(sel)
    def reload(self):
        self.page.reload(wait_until='load')
        self.page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
        time.sleep(1.3)

def open_page(ctx):
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    def on_console(m):
        if m.type in ('error', 'warning'):
            txt = m.text
            if 'AudioContext was not allowed' in txt: return
            if txt not in report['console']: report['console'].append(txt[:300])
    page.on('console', on_console)
    page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
    page.goto(BASE, wait_until='load', timeout=90000)
    page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
    time.sleep(1.4)
    return page

_pw = None
def save_report():
    try:
        with open(REPORT_PATH, 'w', encoding='utf-8') as f:
            json.dump(report, f, ensure_ascii=False, indent=1)
    except Exception:
        pass

def sec(name, fn, kind='desktop', retries=3):
    if ONLY and not any(o == name or o in name for o in ONLY):
        return
    print('==', name, flush=True)
    for attempt in range(retries + 1):
        browser = _pw.chromium.launch(headless=True, args=LAUNCH)
        if kind == 'mobile':
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ko-KR', user_agent=UA_MOB)
        else:
            ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1, locale='ko-KR', user_agent=UA_DESK)
        page = open_page(ctx)
        h = H(page)
        err = None
        try:
            fn(h)
        except Exception as e:
            err = str(e)
        finally:
            try: browser.close()
            except Exception: pass
        if err is None:
            break
        retriable = any(k in err for k in ('captureScreenshot', 'Target', 'closed', 'pause', 'ctxLost', 'Timeout 20000ms', 'Timeout 25000ms', 'Timeout 60000ms'))
        if retriable and attempt < retries:
            print('  retry', attempt + 1, name, '-', err[:90].replace('\n', ' '), flush=True)
            time.sleep(1.0)
            continue
        print('  SECTION ERROR', name, err[:180], flush=True)
        report['errors'].append(f'{name}: {err[:180]}')
        break
    save_report()

# ================= DESKTOP =================
def desktop_sections():
    def S01a_garden_day(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        check('brand_ko_name', '모두의메타교회' in h.text('.brand-text b'), h.text('.brand-text b'))
        check('page_title', '모두의메타교회' in h.page.title(), h.page.title())
        h.shot('01_garden_day_start', 0.7)
        h.tele(0, 34, 0, (0, 0.2, 11)); h.shot('02_garden_day_fountain', 0.5)
    sec('S01a_garden_day', S01a_garden_day, 'desktop')

    def S01b_statues(h):
        h.js("window.__church.setTime('day')"); h.wait(0.8)
        h.tele(25, 18.5, 0.95, (0.85, 0.16, 9)); h.shot('03_garden_angel_statue', 0.5)
        h.tele(-24.5, 19, -0.95, (-0.85, 0.16, 9)); h.shot('04_garden_dove_statue', 0.5)
    sec('S01b_statues', S01b_statues, 'desktop')

    def S02a_sunset(h):
        h.js("window.__church.setTime('sunset')"); h.wait(1.4)
        check('time_sunset', h.state()['time'] == 'sunset', h.state()['time'])
        h.tele(9.5, 36, 0.32, (0.24, 0.14, 11.5)); h.shot('05_garden_sunset', 0.8)
    sec('S02a_sunset', S02a_sunset, 'desktop')

    def S02b_night_church(h):
        h.js("window.__church.setTime('night')"); h.wait(1.5)
        check('time_night', h.state()['time'] == 'night', h.state()['time'])
        h.tele(0, 7.5, 0, (0, 0.16, 12.5)); h.shot('06_garden_night_church', 0.7)
    sec('S02b_night_church', S02b_night_church, 'desktop')

    def S02c_night_fountain(h):
        h.js("window.__church.setTime('night')"); h.wait(1.5)
        h.tele(13, 34, -0.35, (0.4, 0.14, 12)); h.shot('07_garden_night_fountain', 0.7)
        h.click('#timeToggle .seg-btn[data-time="day"]'); h.wait(0.3)
        check('time_button_day', h.state()['timePreset'] == 'day' and h.state()['time'] == 'day', h.state()['time'])
    sec('S02c_night_fountain', S02c_night_fountain, 'desktop')

    def S03a_tower_bell(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(0, 5.0, 0, (0, 0.3, 13)); h.wait_prompt('bell')
        check('prompt_bell', h.state()['prompt'] == 'bell', h.js('window.__church.hasPromptText()'))
        b0 = h.state()['blessing']
        h.js("document.getElementById('prompt').click()")
        h.wait(0.5); h.shot('08_tower_bell_ring', 0.05)
        st = h.state()
        check('bell_action', st['avatarState'] == 'ring' and st['blessing'] == b0 + 10, f"state={st['avatarState']} b={b0}->{st['blessing']}")
    sec('S03a_tower_bell', S03a_tower_bell, 'desktop')

    def S03b_walk(h):
        h.tele(0, 50, 0, (0, 0.24, 10))
        p0 = h.state()
        h.page.keyboard.down('ArrowUp'); h.wait(2.6); h.page.keyboard.up('ArrowUp')
        p1 = h.state()
        check('walk_forward', p1['z'] < p0['z'] - 0.8 and p1['avatarState'] in ('walk', 'idle'), f"{p0['z']} -> {p1['z']} state={p1['avatarState']}")
        h.tele(0, 2.2, 0, (0, 0.2, 9))
        h.page.keyboard.down('ArrowUp'); h.wait(4.2); h.page.keyboard.up('ArrowUp')
        p2 = h.state()
        check('walk_into_tower', p2['z'] < 1.4, f"z={p2['z']} x={p2['x']}")
        h.tele(0, -8.6, 0, (0, 0.2, 9))
        h.page.keyboard.down('ArrowUp'); h.wait(4.2); h.page.keyboard.up('ArrowUp')
        p3 = h.state()
        check('walk_into_nave', p3['z'] < -10.1, f"z={p3['z']}")
        h.shot('09_walked_into_nave', 0.3)
    sec('S03b_walk', S03b_walk, 'desktop')

    def S04a_nave(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(0, -30, 0, (0, 0.1, 9)); h.shot('10_nave_mid_day', 0.6)
        h.tele(0, -55, 0, (0, 0.06, 8)); h.shot('11_sanctuary_wide_day', 0.6)
    sec('S04a_nave', S04a_nave, 'desktop')

    def S04b_cross(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(0, -60.5, 0, (0, 0.02, 7.5)); h.shot('12_sanctuary_cross_beam', 0.6)
        h.tele(-4.2, -62.0, 0.25, (0.25, 0.1, 9)); h.shot('13_altar_flowers_candles', 0.5)
    sec('S04b_cross', S04b_cross, 'desktop')

    def S04c_night(h):
        h.js("window.__church.setTime('night')"); h.wait(1.5)
        h.tele(0, -60.5, 0, (0, 0.02, 7.5)); h.shot('14_sanctuary_night', 0.7)
    sec('S04c_night', S04c_night, 'desktop')

    def S05a_organ_piano(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(3.5, -71.5, -0.35, (-0.3, 0.1, 8)); h.shot('15_pipe_organ', 0.5)
        h.tele(-4.5, -68, 0.6, (0.6, 0.2, 8)); h.shot('16_grand_piano', 0.5)
    sec('S05a_organ_piano', S05a_organ_piano, 'desktop')

    def S05b_choir_candle(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(6.2, -72.8, -0.5, (-0.5, 0.16, 8)); h.shot('17_choir_stalls', 0.5)
        h.tele(-12.2, -57.2, -1.2, (-1.2, 0.18, 8)); h.wait_prompt('candle')
        check('prompt_candle_stand', h.state()['prompt'] == 'candle', h.js('window.__church.hasPromptText()'))
        h.shot('18_candle_stand', 0.4)
    sec('S05b_choir_candle', S05b_choir_candle, 'desktop')

    def S05c_offering_welcome(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.wait_prompt('offering')
        check('prompt_offering_box', h.state()['prompt'] == 'offering', h.js('window.__church.hasPromptText()'))
        h.shot('19_offering_box', 0.4)
        h.tele(-8, -11.2, -0.7, (-0.7, 0.2, 8)); h.shot('20_welcome_desk', 0.5)
    sec('S05c_offering_welcome', S05c_offering_welcome, 'desktop')

    def S06a_verse(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.tele(19.2, 33.6, -0.95, (-0.75, 0.2, 9)); h.wait_prompt('verse')
        check('prompt_verse', h.state()['prompt'] == 'verse', h.js('window.__church.hasPromptText()'))
        h.shot('21_verse_pavilion', 0.5)
        b0 = h.state()['blessing']
        h.click('#prompt')
        h.wait(1.0)
        h.shot('22_verse_card_modal', 0.05)
        st = h.state()
        check('verse_modal_open', st['modal'] == 'verseModal', st['modal'])
        check('verse_blessing', st['blessing'] == b0 + 10, f"{b0}->{st['blessing']}")
    sec('S06a_verse', S06a_verse, 'desktop')

    def S06b_verse_more(h):
        h.tele(19.2, 33.6, -0.95, (-0.75, 0.2, 9)); h.wait(0.4)
        h.click('#prompt'); h.wait(1.0)
        v1 = h.text('#verseText')
        h.click('#btnVerseAgain'); h.wait(0.9)
        v2 = h.text('#verseText')
        check('verse_again_changes', len(v2) > 4 and v2 != v1, v2[:24])
        h.click('#btnVerseClose'); h.wait(0.4)
        check('verse_modal_closed', h.state()['modal'] is None, h.state()['modal'])
    sec('S06b_verse_more', S06b_verse_more, 'desktop')

    def S07a_pray(h):
        h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.wait(0.3)
        b0 = h.state()['blessing']; p0 = h.state()['prayToday']
        h.click('#btnPray'); h.shot('23_pray_kneel', 1.0)
        st = h.state()
        check('pray_action', st['avatarState'] == 'pray' and st['blessing'] == b0 + 5 and st['prayToday'] == p0 + 1, f"state={st['avatarState']} b={b0}->{st['blessing']} pray={p0}->{st['prayToday']}")
        h.click('#btnPray'); h.wait(0.3)
        check('pray_toggle_off', h.state()['avatarState'] == 'idle', h.state()['avatarState'])
        h.tele(0, -33, 0, (0.0, 0.2, 7.5)); h.wait(0.3)
        h.click('#btnPray'); h.shot('26_pray_front', 0.9); h.click('#btnPray'); h.wait(0.3)
    sec('S07a_pray', S07a_pray, 'desktop')

    def S07b_praise_amen(h):
        h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.wait(0.3)
        b1 = h.state()['blessing']
        h.click('#btnPraise'); h.shot('24_praise_notes', 1.0)
        st = h.state()
        check('praise_action', st['avatarState'] == 'praise' and st['blessing'] == b1 + 5, f"state={st['avatarState']} b={b1}->{st['blessing']}")
        h.page.keyboard.down('ArrowDown'); h.wait(0.35); h.page.keyboard.up('ArrowDown')
        st = h.state()
        check('move_cancels_praise', st['avatarState'] in ('walk', 'idle'), st['avatarState'])
        h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.wait(0.3)
        b2 = h.state()['blessing']
        h.click('#btnAmen'); h.shot('25_amen_wave', 0.5)
        st = h.state()
        check('amen_action', st['avatarState'] == 'amen' and st['blessing'] == b2 + 2, f"state={st['avatarState']} b={b2}->{st['blessing']}")
    sec('S07b_praise_amen', S07b_praise_amen, 'desktop')

    def S07c_sit(h):
        h.tele(-4.55, -30, 0, (0, 0.2, 8)); h.wait_prompt('sit')
        check('prompt_sit', h.state()['prompt'] == 'sit', h.js('window.__church.hasPromptText()'))
        h.click('#prompt'); h.shot('27_sit_pew', 1.0)
        st = h.state()
        check('sit_action', st['avatarState'] == 'sit' and st['sitting'], f"state={st['avatarState']} sitting={st['sitting']}")
        h.page.keyboard.down('ArrowRight'); h.wait(0.4); h.page.keyboard.up('ArrowRight')
        st = h.state()
        check('move_stands_up', (not st['sitting']) and st['avatarState'] in ('walk', 'idle'), f"sitting={st['sitting']} state={st['avatarState']}")
        h.tele(6.1, 13.1, 0, (0, 0.22, 8)); h.wait_prompt('bench', 6.0)
        check('prompt_bench', h.state()['prompt'] == 'bench', h.js('window.__church.hasPromptText()'))
        h.click('#prompt'); h.shot('28_sit_bench', 1.0)
    sec('S07c_sit', S07c_sit, 'desktop')

    def S08a_candle_modal(h):
        h.tele(0, -33, 0, (0, 0.22, 8)); h.wait(0.2)
        h.click('#btnCandle'); h.wait(0.5)
        check('candle_modal_open', h.state()['modal'] == 'candleModal', h.state()['modal'])
        h.shot('29_candle_modal', 0.2)
        h.fill('#candleName', ''); h.js("document.getElementById('btnPayCandle').click()"); h.wait(0.4)
        check('candle_name_validation', h.state()['modal'] == 'candleModal' and '이름' in h.text('#toast'), h.text('#toast'))
        h.fill('#candleName', '이원철')
        h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요')
        h.shot('30_candle_modal_filled', 0.3)
    sec('S08a_candle_modal', S08a_candle_modal, 'desktop')

    def S08b_candle_pay(h):
        h.tele(0, -33, 0, (0, 0.22, 8)); h.wait(0.2)
        b0 = h.state()['blessing']
        h.click('#btnCandle'); h.wait(0.5)
        h.fill('#candleName', '이원철')
        h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요')
        h.click('#btnPayCandle'); h.wait(0.45)
        check('pay_modal_open', h.state()['modal'] == 'payModal', h.state()['modal'])
        h.shot('31_candle_pay_modal', 0.1)
        h.click('#btnPayConfirm'); h.wait(0.55)
        st = h.state()
        check('candle_paid', st['candles'] == 1 and st['blessing'] == b0 + 15 and st['avatarState'] == 'candle', f"candles={st['candles']} b={b0}->{st['blessing']} state={st['avatarState']}")
        h.shot('32_candle_lit_toast', 0.05)
        h.wait(1.3)
        h.tele(-12.0, -57.0, -1.2, (-1.2, 0.14, 6.2)); h.shot('33_candle_stand_lit', 0.8)
    sec('S08b_candle_pay', S08b_candle_pay, 'desktop')

    def S08c_persist(h):
        h.tele(0, -33, 0, (0, 0.22, 8)); h.wait(0.2)
        h.click('#btnCandle'); h.wait(0.5)
        h.fill('#candleName', '이원철'); h.fill('#candleWish', '건강과 평안을 빕니다')
        h.click('#btnPayCandle'); h.wait(0.45)
        h.click('#btnPayConfirm'); h.wait(0.7)
        st0 = h.state()
        h.wait(1.6)
        h.reload()
        st = h.state()
        check('persist_after_reload', st['candles'] >= 1 and st['blessing'] == st0['blessing'], f"candles={st0['candles']}->{st['candles']} b={st0['blessing']}->{st['blessing']}")
        h.tele(-12.0, -57.0, -1.2, (-1.2, 0.14, 6.2)); h.shot('33_candle_stand_lit', 0.7)
    sec('S08c_persist', S08c_persist, 'desktop')

    def S09a_offering_modal(h):
        h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.wait(0.2)
        h.click('#btnOffering'); h.wait(0.5)
        check('offering_modal_open', h.state()['modal'] == 'offeringModal', h.state()['modal'])
        h.shot('34_offering_modal', 0.2)
        h.click('.type-btn[data-type="mission"]')
        h.click('.amount-btn[data-amount="10000"]')
        h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다')
        h.shot('35_offering_filled', 0.3)
        h.fill('#offeringCustom', '500'); h.click('#btnPayOffering'); h.wait(0.35)
        check('offering_amount_validation', h.state()['modal'] == 'offeringModal' and '1,000' in h.text('#toast'), h.text('#toast'))
    sec('S09a_offering_modal', S09a_offering_modal, 'desktop')

    def S09b_offering_pay(h):
        h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.wait(0.2)
        b0 = h.state()['blessing']; o0 = h.state()['offerings']
        h.click('#btnOffering'); h.wait(0.5)
        h.click('.type-btn[data-type="mission"]')
        h.click('.amount-btn[data-amount="10000"]')
        h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다')
        h.click('#btnPayOffering'); h.wait(0.45)
        check('offering_pay_modal', h.state()['modal'] == 'payModal', h.state()['modal'])
        h.shot('36_offering_pay_modal', 0.1)
        h.click('#btnPayConfirm')
        h.wait(0.55); h.shot('37_offering_envelope_fly', 0.03)
        st = h.state()
        check('offering_paid', st['offerings'] == o0 + 1 and st['blessing'] == b0 + 20, f"offerings={o0}->{st['offerings']} b={b0}->{st['blessing']}")
        h.wait(1.4); h.shot('38_offering_done', 0.1)
    sec('S09b_offering_pay', S09b_offering_pay, 'desktop')

    def S10a_deco(h):
        h.js("window.__church.setTime('day')"); h.wait(0.8)
        h.tele(0, -33, 0, (0.75, 0.16, 6.0)); h.wait(0.3)
        h.click('#btnDeco'); h.wait(0.5)
        check('deco_modal', h.state()['modal'] == 'decoModal', h.state()['modal'])
        d = h.js('window.__church.decoState()')
        check('deco_tabs_options', d['tabs'] == 4 and d['options'] >= 4, json.dumps(d))
        h.shot('39_deco_modal', 0.2)
        h.click('#decoTabs .deco-tab:nth-child(1)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(2)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(4)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(3)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(4)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.shot('40_deco_changed', 0.3)
        h.click('#btnDecoDone'); h.wait(0.3)
        look = h.state()['look']
        check('deco_look_changed', look['hair'] == 'long' and look['accessory'] == 'glasses', json.dumps(look))
    sec('S10a_deco', S10a_deco, 'desktop')

    def S10b_settings_chat(h):
        h.tele(0, -33, 0, (0.8, 0.16, 5.2)); h.wait(0.2)
        h.click('#btnDeco'); h.wait(0.4)
        h.click('#decoTabs .deco-tab:nth-child(1)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(2)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(4)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(3)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.click('#decoTabs .deco-tab:nth-child(4)'); h.wait(0.2); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.2)
        h.click('#btnDecoDone'); h.wait(0.3)
        h.shot('41_avatar_new_look', 0.6)
        h.click('#btnProfile'); h.wait(0.5)
        h.shot('42_settings_modal', 0.2)
        check('settings_open', h.state()['modal'] == 'settingsModal', h.state()['modal'])
        h.click('#btnNameDice'); h.wait(0.1)
        h.fill('#settingsName', '은혜로운 순례자')
        h.click('#btnSettingsSave'); h.wait(0.4)
        check('settings_save', h.state()['modal'] is None, h.state()['modal'])
        h.click('#btnChat'); h.wait(0.5)
        c0 = h.js('window.__church.chatMessages()')
        h.fill('#chatInput', '평안하세요! 은혜 받고 갑니다')
        h.press('#chatInput', 'Enter')
        c1 = c0
        t0 = time.time()
        while time.time() - t0 < 8.0:
            time.sleep(0.4)
            c1 = h.js('window.__church.chatMessages()')
            if c1 >= c0 + 2: break
        check('chat_send_and_reply', c1 >= c0 + 2, f"{c0} -> {c1}")
        h.shot('43_chat_modal', 0.2)
    sec('S10b_settings_chat', S10b_settings_chat, 'desktop')

    def S11a_english(h):
        h.js("window.__church.setTime('day')"); h.wait(0.8)
        h.click('#btnLang'); h.wait(0.5)
        check('locale_en', h.state()['locale'] == 'en', h.state()['locale'])
        brand = h.text('.brand-text b')
        check('en_brand_text', brand == 'Everyone’s Meta Church', brand)
        h.tele(0, 34, 0, (0, 0.2, 11)); h.shot('44_english_garden', 0.7)
        h.click('#btnDeco'); h.wait(0.5); h.shot('45_english_deco_modal', 0.2); h.click('#decoModal .sheet-x'); h.wait(0.2)
    sec('S11a_english', S11a_english, 'desktop')

    def S11b_english_audio(h):
        h.js("document.getElementById('btnLang').click()"); h.wait(0.6)
        check('locale_en2', h.state()['locale'] == 'en', h.state()['locale'])
        h.click('#btnCandle'); h.wait(0.5); h.shot('46_english_candle_modal', 0.2); h.js("document.getElementById('candleModal').querySelector('.sheet-x').click()"); h.wait(0.3)
        h.js("document.getElementById('btnLang').click()"); h.wait(0.6)
        check('locale_back_ko', h.state()['locale'] == 'ko', h.state()['locale'])
        a = h.state()['audio']
        check('audio_running', a['state'] == 'running' and a['notesPlayed'] > 0, json.dumps(a))
        h.js("document.getElementById('btnSound').click()"); h.wait(0.4)
        a2 = h.state()['audio']
        check('sound_toggle', a2['enabled'] is False, json.dumps(a2))
    sec('S11b_english_audio', S11b_english_audio, 'desktop')

# ================= MOBILE =================
def mobile_sections():
    def S12a_mobile_start(h):
        h.js("window.__church.setTime('day')"); h.wait(0.9)
        h.shot('m01_mobile_garden_day', 0.7)
        m = h.js('''() => {
          const q = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
          const els = {};
          ['.brand', '.pill--blessing', '.pill--pray', '#btnSound', '#btnLang', '#timeToggle', '#btnDeco', '#btnChat', '#btnProfile', '#joystick', '#actions'].forEach((s) => { els[s] = q(s); });
          return els;
        }''')
        def overlap(a, b):
            if not a or not b: return False
            return not (a['r'] <= b['l'] or b['r'] <= a['l'] or a['b'] <= b['t'] or b['b'] <= a['t'])
        W = 390
        row1 = ['.brand', '.pill--blessing', '.pill--pray']
        row2 = ['#btnSound', '#btnLang', '#timeToggle', '#btnDeco', '#btnChat', '#btnProfile']
        probs = []
        for k, v in m.items():
            if v is None: continue
            if v['l'] < -0.5 or v['r'] > W + 0.5: probs.append(f'{k} out of viewport {v["l"]:.1f}..{v["r"]:.1f}')
        for i in range(len(row1)):
            for j in range(i + 1, len(row1)):
                if overlap(m[row1[i]], m[row1[j]]): probs.append(f'overlap {row1[i]}~{row1[j]}')
        for i in range(len(row2)):
            for j in range(i + 1, len(row2)):
                if overlap(m[row2[i]], m[row2[j]]): probs.append(f'overlap {row2[i]}~{row2[j]}')
        r1b = max(v['b'] for k, v in m.items() if k in row1 and v)
        r2t = min(v['t'] for k, v in m.items() if k in row2 and v)
        if r1b > r2t + 0.5: probs.append(f'row1 bottom {r1b:.1f} > row2 top {r2t:.1f}')
        if overlap(m['#joystick'], m['#actions']): probs.append('joystick overlaps actions')
        check('mobile_390_no_hud_overlap', len(probs) == 0, '; '.join(probs) or json.dumps({k: [round(v['l']), round(v['r'])] for k, v in m.items() if v}))
        h.click('#btnPray'); h.shot('m02_mobile_pray', 0.9)
        check('mobile_pray', h.state()['avatarState'] == 'pray', h.state()['avatarState'])
    sec('S12a_mobile_start', S12a_mobile_start, 'mobile')

    def S12b_mobile_night_nave(h):
        h.js("window.__church.setTime('night')"); h.wait(1.5)
        h.tele(0, 7.5, 0, (0, 0.16, 12.5)); h.shot('m03_mobile_night_church', 0.7)
        h.js("window.__church.setTime('day')"); h.wait(1.2)
        h.tele(0, -55, 0, (0, 0.06, 8)); h.wait(0.3)
        h.shot('m04_mobile_nave', 0.7)
    sec('S12b_mobile_night_nave', S12b_mobile_night_nave, 'mobile')

    def S12c_mobile_modals1(h):
        h.click('#btnCandle'); h.wait(0.6); h.shot('m05_mobile_candle_modal', 0.2); h.js("document.querySelector('#candleModal .sheet-x').click()"); h.wait(0.4)
        h.js("document.getElementById('btnDeco').click()"); h.wait(0.7); h.shot('m06_mobile_deco_modal', 0.2); h.js("document.querySelector('#decoModal .sheet-x').click()"); h.wait(0.4)
        check('mobile_modals_close', h.state()['modal'] is None, h.state()['modal'])
    sec('S12c_mobile_modals1', S12c_mobile_modals1, 'mobile')

    def S12d_mobile_modals2(h):
        h.click('#btnChat'); h.wait(0.6); h.shot('m07_mobile_chat_modal', 0.2); h.js("document.querySelector('#chatModal .sheet-x').click()"); h.wait(0.4)
        h.tele(18.6, 33.6, -0.9, (-0.8, 0.2, 9)); h.wait_prompt('verse')
        check('mobile_prompt_verse', h.state()['prompt'] == 'verse', h.js('window.__church.hasPromptText()'))
        h.js("document.getElementById('prompt').click()"); h.wait(1.1); h.shot('m08_mobile_verse_modal', 0.05)
        check('mobile_verse_modal', h.state()['modal'] == 'verseModal', h.state()['modal'])
        h.js("document.getElementById('btnVerseClose').click()"); h.wait(0.4)
    sec('S12d_mobile_modals2', S12d_mobile_modals2, 'mobile')

    def S12e_mobile_offering(h):
        h.click('#btnOffering'); h.wait(0.5)
        of = h.js('''() => { const s = document.querySelector('#offeringModal .sheet'); const r = s.getBoundingClientRect(); const body = s.querySelector('.sheet-body'); return { t: Math.round(r.top), b: Math.round(r.bottom), vh: innerHeight, canScroll: body.scrollHeight > body.clientHeight }; }''')
        check('mobile_offering_sheet_fits', of['b'] <= of['vh'] + 1 and of['t'] >= 0, json.dumps(of))
        h.shot('m09_mobile_offering_modal', 0.2)
    sec('S12e_mobile_offering', S12e_mobile_offering, 'mobile')

with sync_playwright() as p:
    _pw = p
    desktop_sections()
    mobile_sections()

with open(REPORT_PATH, 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=1)
fails = [c for c in report['checks'] if not c['ok']]
print('\n==== SUMMARY: checks', len(report['checks']), 'pass', len(report['checks']) - len(fails), 'fail', len(fails))
for c in fails: print('  FAIL:', c['name'], '-', c['detail'][:150])
print('errors', report['errors'][:10])
print('console', report['console'][:10])
print('shots', len(report['shots']))

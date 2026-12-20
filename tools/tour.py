import sys, json, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/church_test'
ONLY = [s.strip() for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s.strip()]
os.makedirs(OUT, exist_ok=True)
UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'

errors = []
console_err = []

def want(name):
    return (not ONLY) or any(name.startswith(o) or o in name for o in ONLY)

def run(page, prefix=''):
    def shot(name, wait=0.7):
        time.sleep(wait)
        try:
            ok = page.evaluate('!!(window.__church && window.__church.ready)')
            if not ok:
                print('PAGE RELOADED / NOT READY at', name, '- waiting')
                page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
                time.sleep(1.5)
            lost = page.evaluate('window.__church.ctxLost()')
            if lost:
                print('CTX LOST at', name)
            page.screenshot(path=os.path.join(OUT, prefix + name + '.png'), timeout=20000)
        except Exception as e:
            print('SHOT FAIL', name, str(e)[:140])
    def js(code):
        return page.evaluate(code)
    def tele(x, z, yaw=None, cam=None):
        js(f"window.__church.teleport({x}, {z}, {yaw if yaw is not None else 'undefined'})")
        if cam is not None:
            js(f"window.__church.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.55)
    def st():
        return js("window.__church.state()")

    # 01 start (auto -> day? set day)
    if want('01'):
        js("window.__church.setTime('day')"); time.sleep(1.2)
        shot('01_garden_day_start', 1.0)
    if want('02'):
        tele(0, 34, 0, (0, 0.2, 11))
        shot('02_garden_day_fountain', 1.0)
    if want('03'):
        js("window.__church.setTime('sunset')"); time.sleep(1.6)
        tele(9.5, 36, 0.32, (0.24, 0.14, 11.5))
        shot('03_garden_sunset', 1.2)
    if want('04'):
        js("window.__church.setTime('night')"); time.sleep(1.8)
        tele(0, 7.5, 0, (0, 0.16, 12.5))
        shot('04_garden_night_church', 1.2)
    if want('05'):
        tele(13, 33, -0.35, (0.4, 0.14, 12))
        shot('05_garden_night_fountain', 1.0)
    if want('06'):
        js("window.__church.setTime('day')"); time.sleep(1.6)
        tele(0, 5.2, 0, (0, 0.26, 15))
        shot('06_tower_front', 1.0)
    if want('07'):
        tele(0, -30, 0, (0, 0.1, 9))
        shot('07_nave_mid_day', 1.0)
    if want('08'):
        tele(0, -55, 0, (0, 0.06, 8))
        shot('08_sanctuary_wide', 1.0)
    if want('09'):
        tele(0, -60.5, 0, (0, 0.02, 7.5))
        shot('09_sanctuary_cross_beam', 1.0)
    if want('10'):
        tele(-4.5, -62.5, 0.25, (0.25, 0.1, 9))
        shot('10_altar_left_flowers', 1.0)
    if want('11'):
        js("window.__church.setTime('night')"); time.sleep(1.8)
        tele(0, -60.5, 0, (0, 0.02, 7.5))
        shot('11_sanctuary_night', 1.2)
    if want('12'):
        js("window.__church.setTime('day')"); time.sleep(1.6)
        tele(3.5, -71.5, -0.35, (-0.3, 0.1, 8))
        shot('12_organ_right', 1.0)
    if want('13'):
        tele(-4.5, -68, 0.6, (0.6, 0.2, 8))
        shot('13_piano', 1.0)
    if want('14'):
        tele(6.2, -73.2, -0.5, (-0.5, 0.16, 8))
        shot('14_choir_stalls', 1.0)
    if want('15'):
        tele(-12.2, -57.2, -1.2, (-1.2, 0.18, 8))
        shot('15_candle_stand_prompt', 1.0)
    if want('16'):
        tele(7.2, -14.5, -1.35, (-1.35, 0.2, 8))
        shot('16_offering_box', 1.0)
    if want('17'):
        tele(-8, -11.5, -0.7, (-0.7, 0.2, 8))
        shot('17_welcome_desk', 1.0)
    if want('18'):
        tele(18.5, 33.5, -0.85, (-0.8, 0.2, 9))
        js("window.__church.teleport(18.6, 33.2, -0.85)")
        shot('18_verse_pavilion', 1.0)
    if want('19'):
        tele(24, 20, 0.9, (0.8, 0.2, 10))
        shot('19_angel_statue', 1.0)
    if want('20'):
        tele(-8, 22, -0.9, (-0.85, 0.2, 10))
        shot('20_dove_statue', 1.0)
    # verse flow
    if want('21'):
        tele(20.2, 34.3, -1.0, (-0.9, 0.22, 8.5))
        js("window.__church.action('verse')")
        time.sleep(0.9)
        shot('21_verse_card_modal', 0.2)
        js("window.__church.closeModal('verseModal')")
    # pray / praise / amen
    if want('22'):
        tele(0, -33, 0.0, (0.75, 0.16, 6.5))
        js("window.__church.action('pray')")
        shot('22_pray_kneel', 1.2)
        js("window.__church.action('pray')")
    if want('23'):
        tele(0, -33, 0.0, (0.75, 0.16, 6.5))
        js("window.__church.action('praise')")
        shot('23_praise_notes', 1.1)
        js("window.__church.action('praise')")
    if want('24'):
        tele(0, -33, 0.0, (0.75, 0.16, 6.5))
        js("window.__church.action('amen')")
        shot('24_amen_wave', 0.55)
        time.sleep(1.8)
    if want('25'):
        tele(0, -33, 0.0, (0.0, 0.2, 7.5))
        js("window.__church.action('pray')")
        shot('25_pray_front', 1.0)
        js("window.__church.action('pray')")
    # sit on pew
    if want('26'):
        tele(-4.55, -30, 0, (0, 0.2, 8))
        time.sleep(0.4)
        print('PROMPT@pew:', js("window.__church.hasPromptText()"), js("window.__church.state().prompt"))
        js("document.getElementById('prompt').click()")
        shot('26_sit_pew', 1.2)
        # movement cancel test
        js("window.__church.action('stand')")
    # candle modal & payment
    if want('27'):
        js("window.__church.openModal('candleModal')") if False else None
        js("document.getElementById('btnCandle').click()")
        shot('27_candle_modal', 0.6)
        page.fill('#candleName', '이원철')
        page.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요')
        shot('28_candle_modal_filled', 0.4)
        page.click('#btnPayCandle')
        shot('29_candle_pay_modal', 0.5)
        page.click('#btnPayConfirm')
        time.sleep(0.5)
        shot('30_candle_paid_toast', 0.2)
        time.sleep(1.4)
        # view lit candle stand
        tele(-12.0, -57.0, -1.2, (-1.2, 0.16, 6.5))
        shot('31_candle_stand_lit', 1.0)
    if want('32'):
        js("document.getElementById('btnOffering').click()")
        shot('32_offering_modal', 0.6)
        page.click('.type-btn[data-type="mission"]')
        page.click('.amount-btn[data-amount="10000"]')
        page.fill('#offeringName', '이원철')
        page.fill('#offeringWish', '감사합니다')
        shot('33_offering_filled', 0.4)
        page.click('#btnPayOffering')
        shot('34_offering_pay_modal', 0.5)
        page.click('#btnPayConfirm')
        time.sleep(0.55)
        shot('35_offering_envelope_fly', 0.05)
        time.sleep(1.3)
        shot('36_offering_done', 0.2)
    if want('37'):
        js("document.getElementById('btnDeco').click()")
        shot('37_deco_modal', 0.6)
        js("document.querySelectorAll('#decoTabs .deco-tab')[0].click()")
        time.sleep(0.2)
        page.click('#decoGrid .deco-opt:nth-child(2)')
        js("document.querySelectorAll('#decoTabs .deco-tab')[1].click()")
        time.sleep(0.2)
        page.click('#decoGrid .deco-opt:nth-child(4)')
        js("document.querySelectorAll('#decoTabs .deco-tab')[2].click()")
        time.sleep(0.2)
        page.click('#decoGrid .deco-opt:nth-child(2)')
        js("document.querySelectorAll('#decoTabs .deco-tab')[3].click()")
        time.sleep(0.2)
        page.click('#decoGrid .deco-opt:nth-child(2)')
        shot('38_deco_changed', 0.5)
        page.click('#btnDecoDone')
        tele(0, -33, 0.0, (0.75, 0.16, 5.5))
        shot('39_avatar_new_look', 0.8)
    if want('40'):
        page.click('#btnChat')
        time.sleep(0.4)
        page.fill('#chatInput', '평안하세요! 은혜 받고 갑니다 🙏')
        page.press('#chatInput', 'Enter')
        shot('40_chat_modal', 1.8)
        page.click('#chatModal .sheet-x')
    if want('41'):
        page.click('#btnProfile')
        shot('41_settings_modal', 0.5)
        page.click('#settingsModal .sheet-x')
    if want('42'):
        page.click('#btnLang')
        time.sleep(0.5)
        tele(0, 19, 0, (0, 0.2, 11))
        shot('42_english_garden', 0.8)
        page.click('#btnDeco')
        shot('43_english_deco', 0.5)
        page.click('#decoModal .sheet-x')
        page.click('#btnLang')
        time.sleep(0.3)
    if want('44'):
        # bell flow at tower
        js("window.__church.setTime('day')"); time.sleep(1.2)
        tele(0, 5.0, 0, (0, 0.3, 13))
        time.sleep(0.4)
        print('PROMPT@bell:', js("window.__church.hasPromptText()"), js("window.__church.state().prompt"))
        b0 = st()['blessing']
        js("document.getElementById('prompt').click()")
        time.sleep(0.6)
        shot('44_bell_ring', 0.1)
        b1 = st()['blessing']
        print('BELL blessing', b0, '->', b1, 'state', st()['avatarState'])
        time.sleep(2.5)
    if want('45'):
        # walk test: keyboard movement
        tele(0, 50, 0, (0, 0.24, 10))
        p0 = st()
        page.keyboard.down('ArrowUp')
        time.sleep(1.2)
        page.keyboard.up('ArrowUp')
        p1 = st()
        print('WALK z', p0['z'], '->', p1['z'], 'state', p1['avatarState'])
        # entering church through door: teleport path check
        tele(0, 6, 0, (0, 0.2, 9))
        page.keyboard.down('ArrowUp'); time.sleep(2.2); page.keyboard.up('ArrowUp')
        p2 = st()
        print('WALK INTO CHURCH', p2['x'], p2['z'])
        tele(0, -3, 0, (0, 0.2, 9))
        page.keyboard.down('ArrowUp'); time.sleep(2.2); page.keyboard.up('ArrowUp')
        p3 = st()
        print('WALK INTO NAVE', p3['x'], p3['z'])
        shot('45_walked_in', 0.4)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox', '--disable-gpu-watchdog'])
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1, locale='ko-KR', user_agent=UA_DESK)
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    page.on('console', lambda m: console_err.append((m.type, m.text)) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE, wait_until='load', timeout=90000)
    page.wait_for_function('window.__church && window.__church.ready === true', timeout=60000)
    time.sleep(2.0)
    print('BOOT STATE', json.dumps(page.evaluate('window.__church.state()'), ensure_ascii=False))
    run(page, 'd_')
    print('JS ERRORS', page.evaluate('window.__church.errors'), errors)
    print('CONSOLE', [c for c in console_err if 'AudioContext' not in c[1]][:20])
    ctx.close()
    browser.close()
print('TOUR DONE')

"""모두의메타교회 — 최종 스크린샷 촬영 (샷당 새 브라우저 · 실패 시 자동 재시도)
usage: python3 tools/shots.py <BASE_URL> <OUT_DIR> <START> <END>
"""
import sys, time, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8091/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/church_shots'
START = int(sys.argv[3]) if len(sys.argv) > 3 else 0
END = int(sys.argv[4]) if len(sys.argv) > 4 else 999
os.makedirs(OUT, exist_ok=True)

UA_DESK = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
UA_MOB = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36'
LAUNCH = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist']

class H:
    def __init__(self, page):
        self.page = page
    def js(self, code):
        return self.page.evaluate(code)
    def wait(self, s):
        time.sleep(s)
    def time(self, t):
        self.js(f"window.__church.setTime('{t}')"); time.sleep(1.3)
    def tele(self, x, z, yaw=0, cam=(0, 0.2, 9)):
        self.js(f"window.__church.teleport({x}, {z}, {yaw}); window.__church.setCam({cam[0]}, {cam[1]}, {cam[2]})")
        time.sleep(0.7)
    def tele2(self, x, z, rotY, camYaw, pitch=0.15, dist=6.0):
        self.js(f"window.__church.teleport({x}, {z}, {rotY}); window.__church.setCam({camYaw}, {pitch}, {dist})")
        time.sleep(0.6)
    def click(self, sel):
        try:
            self.page.click(sel, timeout=6000)
        except Exception:
            self.js(f"document.querySelector('{sel}').click()")
        time.sleep(0.35)
    def fill(self, sel, val):
        self.page.fill(sel, val); time.sleep(0.15)
    def press(self, sel, key):
        self.page.press(sel, key); time.sleep(0.2)

def setup(h, body):
    exec(body, {'h': h, 'time': time})

# name, viewport(mode), body
SHOTS = [
 ('01_garden_day_start', 'desk', "h.time('day'); h.wait(0.6)"),
 ('02_garden_day_fountain', 'desk', "h.time('day'); h.tele(0, 34, 0, (0, 0.2, 11))"),
 ('03_garden_angel_statue', 'desk', "h.time('day'); h.tele(25, 18.5, 0.95, (0.85, 0.16, 9))"),
 ('04_garden_dove_statue', 'desk', "h.time('day'); h.tele(-24.5, 19, -0.95, (-0.85, 0.16, 9))"),
 ('05_garden_sunset', 'desk', "h.time('sunset'); h.tele(9.5, 36, 0.32, (0.24, 0.14, 11.5))"),
 ('06_garden_night_church', 'desk', "h.time('night'); h.tele(0, 7.5, 0, (0, 0.16, 12.5))"),
 ('07_garden_night_fountain', 'desk', "h.time('night'); h.tele(13, 34, -0.35, (0.4, 0.14, 12))"),
 ('08_tower_bell_ring', 'desk', "h.time('day'); h.tele(0, 5.0, 0, (0, 0.3, 13)); h.wait(0.8); h.js(\"document.getElementById('prompt').click()\"); h.wait(0.55)"),
 ('09_nave_entrance_view', 'desk', "h.time('day'); h.tele(0, -14.5, 0, (0, 0.12, 10))"),
 ('10_nave_mid_day', 'desk', "h.time('day'); h.tele(0, -30, 0, (0, 0.1, 9))"),
 ('11_sanctuary_wide_day', 'desk', "h.time('day'); h.tele(0, -55, 0, (0, 0.06, 8))"),
 ('12_sanctuary_cross_beam', 'desk', "h.time('day'); h.tele(0, -63.4, 0, (0, 0.03, 5.6))"),
 ('13_altar_flowers_candles', 'desk', "h.time('day'); h.tele(-3.4, -64.4, 0.25, (0.25, 0.08, 6.4))"),
 ('14_sanctuary_night', 'desk', "h.time('night'); h.tele(0, -63.4, 0, (0, 0.03, 5.6))"),
 ('15_pipe_organ', 'desk', "h.time('day'); h.tele(3.5, -71.5, -0.35, (-0.3, 0.1, 8))"),
 ('16_grand_piano', 'desk', "h.time('day'); h.tele(-4.5, -68, 0.6, (0.6, 0.2, 8))"),
 ('17_choir_stalls', 'desk', "h.time('day'); h.tele(6.2, -72.8, -0.5, (-0.5, 0.16, 8))"),
 ('18_candle_stand', 'desk', "h.time('day'); h.tele2(-12.6, -56.6, -1.87, 0.85, 0.12, 6.0); h.wait(1.0)"),
 ('19_offering_box', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.wait(1.0)"),
 ('20_welcome_desk', 'desk', "h.time('day'); h.tele(-8, -11.2, -0.7, (-0.7, 0.2, 8))"),
 ('21_verse_pavilion', 'desk', "h.time('day'); h.tele(19.2, 33.6, -0.95, (-0.75, 0.2, 9)); h.wait(1.0)"),
 ('22_verse_card_modal', 'desk', "h.time('day'); h.tele(19.2, 33.6, -0.95, (-0.75, 0.2, 9)); h.wait(0.8); h.js(\"document.getElementById('prompt').click()\"); h.wait(1.4)"),
 ('23_pray_kneel', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.click('#btnPray'); h.wait(1.0)"),
 ('24_praise_notes', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.click('#btnPraise'); h.wait(0.95)"),
 ('25_amen_wave', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.75, 0.16, 6.5)); h.click('#btnAmen'); h.wait(0.5)"),
 ('26_pray_front', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.0, 0.2, 7.5)); h.click('#btnPray'); h.wait(1.0)"),
 ('27_sit_pew', 'desk', "h.time('day'); h.tele(-4.55, -30, 0, (0, 0.2, 8)); h.wait(1.3); h.js(\"document.getElementById('prompt').click()\"); h.wait(1.1)"),
 ('28_sit_bench', 'desk', "h.time('day'); h.tele(6.1, 13.1, 0, (0, 0.22, 8)); h.wait(1.3); h.js(\"document.getElementById('prompt').click()\"); h.wait(1.1)"),
 ('29_candle_modal', 'desk', "h.time('day'); h.tele(0, -33, 0, (0, 0.22, 8)); h.click('#btnCandle'); h.wait(0.5)"),
 ('30_candle_modal_filled', 'desk', "h.time('day'); h.tele(0, -33, 0, (0, 0.22, 8)); h.click('#btnCandle'); h.wait(0.4); h.fill('#candleName', '이원철'); h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요'); h.wait(0.3)"),
 ('31_candle_pay_modal', 'desk', "h.time('day'); h.tele(0, -33, 0, (0, 0.22, 8)); h.click('#btnCandle'); h.wait(0.4); h.fill('#candleName', '이원철'); h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요'); h.click('#btnPayCandle'); h.wait(0.45)"),
 ('32_candle_lit_toast', 'desk', "h.time('day'); h.tele(-12.2, -57.2, -1.2, (-1.2, 0.14, 7.0)); h.wait(0.5); h.click('#btnCandle'); h.wait(0.4); h.fill('#candleName', '이원철'); h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요'); h.click('#btnPayCandle'); h.wait(0.4); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait(0.75)"),
 ('33_candle_stand_lit', 'desk', "h.time('day'); h.tele2(-12.6, -56.6, -1.87, 0.85, 0.12, 5.4); h.wait(0.5); h.click('#btnCandle'); h.wait(0.4); h.fill('#candleName', '이원철'); h.fill('#candleWish', '우리 가족 모두 건강하고 평안하게 해주세요'); h.click('#btnPayCandle'); h.wait(0.4); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait(2.2); h.tele2(-12.2, -57.5, -1.57, 1.57, 0.08, 4.6)"),
 ('34_offering_modal', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.click('#btnOffering'); h.wait(0.5)"),
 ('35_offering_filled', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.click('#btnOffering'); h.wait(0.4); h.click('.type-btn[data-type=\"mission\"]'); h.click('.amount-btn[data-amount=\"10000\"]'); h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다'); h.wait(0.3)"),
 ('36_offering_pay_modal', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.click('#btnOffering'); h.wait(0.4); h.click('.type-btn[data-type=\"mission\"]'); h.click('.amount-btn[data-amount=\"10000\"]'); h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다'); h.click('#btnPayOffering'); h.wait(0.45)"),
 ('37_offering_envelope_fly', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.click('#btnOffering'); h.wait(0.4); h.click('.type-btn[data-type=\"mission\"]'); h.click('.amount-btn[data-amount=\"10000\"]'); h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다'); h.click('#btnPayOffering'); h.wait(0.4); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait(0.62)"),
 ('38_offering_done', 'desk', "h.time('day'); h.tele(7.8, -14.5, -1.35, (-1.35, 0.2, 8)); h.click('#btnOffering'); h.wait(0.4); h.click('.type-btn[data-type=\"mission\"]'); h.click('.amount-btn[data-amount=\"10000\"]'); h.fill('#offeringName', '이원철'); h.fill('#offeringWish', '가족 모두 건강하게 해주셔서 감사합니다'); h.click('#btnPayOffering'); h.wait(0.4); h.js(\"document.getElementById('btnPayConfirm').click()\"); h.wait(2.2)"),
 ('39_deco_modal', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.75, 0.16, 6.0)); h.click('#btnDeco'); h.wait(0.5)"),
 ('40_deco_changed', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.75, 0.16, 6.0)); h.click('#btnDeco'); h.wait(0.4); h.click('#decoTabs .deco-tab:nth-child(1)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.click('#decoTabs .deco-tab:nth-child(2)'); h.click('#decoGrid .deco-opt:nth-child(4)'); h.click('#decoTabs .deco-tab:nth-child(3)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.click('#decoTabs .deco-tab:nth-child(4)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.wait(0.3)"),
 ('41_avatar_new_look', 'desk', "h.time('day'); h.tele(0, -33, 0, (0.8, 0.16, 5.2)); h.click('#btnDeco'); h.wait(0.4); h.click('#decoTabs .deco-tab:nth-child(1)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.click('#decoTabs .deco-tab:nth-child(2)'); h.click('#decoGrid .deco-opt:nth-child(4)'); h.click('#decoTabs .deco-tab:nth-child(3)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.click('#decoTabs .deco-tab:nth-child(4)'); h.click('#decoGrid .deco-opt:nth-child(2)'); h.click('#btnDecoDone'); h.wait(0.5)"),
 ('42_settings_modal', 'desk', "h.time('day'); h.click('#btnProfile'); h.wait(0.5)"),
 ('43_chat_modal', 'desk', "h.time('day'); h.click('#btnChat'); h.wait(0.5); h.fill('#chatInput', '평안하세요! 은혜 받고 갑니다'); h.press('#chatInput', 'Enter'); h.wait(2.0)"),
 ('44_english_garden', 'desk', "h.time('day'); h.click('#btnLang'); h.wait(0.6); h.tele(0, 34, 0, (0, 0.2, 11))"),
 ('45_english_deco_modal', 'desk', "h.time('day'); h.click('#btnLang'); h.wait(0.6); h.click('#btnDeco'); h.wait(0.5)"),
 ('46_english_candle_modal', 'desk', "h.time('day'); h.click('#btnLang'); h.wait(0.6); h.click('#btnCandle'); h.wait(0.5)"),
 ('m01_mobile_garden_day', 'mob', "h.time('day'); h.wait(0.6)"),
 ('m02_mobile_pray', 'mob', "h.time('day'); h.click('#btnPray'); h.wait(1.0)"),
 ('m03_mobile_night_church', 'mob', "h.time('night'); h.tele(0, 7.5, 0, (0, 0.16, 12.5))"),
 ('m04_mobile_nave', 'mob', "h.time('day'); h.tele(0, -55, 0, (0, 0.06, 8))"),
 ('m05_mobile_candle_modal', 'mob', "h.time('day'); h.click('#btnCandle'); h.wait(0.6)"),
 ('m06_mobile_deco_modal', 'mob', "h.time('day'); h.click('#btnDeco'); h.wait(0.6)"),
 ('m07_mobile_chat_modal', 'mob', "h.time('day'); h.click('#btnChat'); h.wait(0.6)"),
 ('m08_mobile_verse_modal', 'mob', "h.time('day'); h.tele(18.6, 33.6, -0.9, (-0.8, 0.2, 9)); h.wait(1.0); h.js(\"document.getElementById('prompt').click()\"); h.wait(1.4)"),
 ('m09_mobile_offering_modal', 'mob', "h.time('day'); h.click('#btnOffering'); h.wait(0.6)"),
 ('m10_mobile_sanctuary_night', 'mob', "h.time('night'); h.tele(0, -63.4, 0, (0, 0.03, 6.2))"),
]

def run_shot(pw, mode, name, body):
    browser = pw.chromium.launch(headless=True, args=LAUNCH)
    if mode == 'mob':
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ko-KR', user_agent=UA_MOB)
    else:
        ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1, locale='ko-KR', user_agent=UA_DESK)
    page = ctx.new_page()
    page.add_init_script('window.__holdQuality = true;')
    page.goto(BASE, wait_until='load', timeout=120000)
    page.wait_for_function('window.__church && window.__church.ready === true', timeout=90000)
    time.sleep(1.5)
    h = H(page)
    try:
        setup(h, body)
    except Exception as e:
        print('  setup warn', name, str(e)[:120])
    try:
        if 'toast' not in name and 'done' not in name:
            try:
                h.js("(() => { const t = document.getElementById('toast'); if (t) { t.classList.remove('is-show'); t.style.display = 'none'; } const f = document.getElementById('floaters'); if (f) f.innerHTML = ''; })()")
            except Exception: pass
        h.js('window.__church.pause(true)')
        time.sleep(0.2)
        h.js('window.__church.renderOnce()')
        time.sleep(0.25)
        page.screenshot(path=os.path.join(OUT, name + '.png'), timeout=60000)
        print('SHOT', name, 'OK', flush=True)
        return True
    except Exception as e:
        print('SHOT', name, 'FAIL', str(e)[:100].replace('\n', ' '), flush=True)
        return False
    finally:
        try: browser.close()
        except Exception: pass

with sync_playwright() as pw:
    todo = [(n, m, b) for i, (n, m, b) in enumerate(SHOTS) if START <= i < END]
    for name, mode, body in todo:
        ok = False
        for attempt in range(3):
            if run_shot(pw, mode, name, body):
                ok = True; break
            print('  retry', name, attempt + 1, flush=True)
            time.sleep(1.0)
        if not ok:
            print('GAVE UP', name, flush=True)
print('BATCH DONE', START, END)

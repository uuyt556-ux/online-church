/* ============================================================
   모두의메타교회 (Everyone’s Meta Church) v1.0.4 — 메인 게임 로직
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { buildWorld, LAYOUT } from './world.js?v=1.0.4';
import { buildAvatar, handWorldPos } from './avatar.js';
import { Sfx } from './audio.js';
import { t, applyI18n, detectLocale, setLocale, toggleLocale, onLocaleChange, getLocale } from './strings.js';
import {
  VERSES, SERMONS, NPCS, DECO, OFFERING_TYPES, OFFERING_PRESETS, CANDLE_PRICE,
  OFFERING_MIN, OFFERING_MAX, OFFERING_PLAY_MAX, NAME_SUGGESTIONS, STORAGE_KEYS
} from './data.js';
import { createChat } from './live.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const errors = [];
window.addEventListener('error', (e) => { errors.push(String(e.message || e.error || 'error')); });
window.addEventListener('unhandledrejection', (e) => { errors.push('rejection: ' + String(e.reason)); });

/* ─────────── 저장 상태 ─────────── */
function defaultSave() {
  return {
    name: '', blessing: 0, prayDay: '', prayCount: 0,
    candles: [], offerings: [], verseDay: '', verseRef: '',
    look: { hair: 'short', hairColor: 0x2b2118, outfit: 0x2e4a7d, accessory: 'none' },
    sound: true, volume: 0.6
  };
}
let save = defaultSave();
try {
  const raw = localStorage.getItem(STORAGE_KEYS.save);
  if (raw) { const o = JSON.parse(raw); save = { ...defaultSave(), ...o, look: { ...defaultSave().look, ...(o.look || {}) } }; }
} catch (e) {}
function persist() { try { localStorage.setItem(STORAGE_KEYS.save, JSON.stringify(save)); } catch (e) {} }
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dayNumber() { return Math.floor((Date.now() + 9 * 3600 * 1000) / 86400000); }
function money(n) {
  if (getLocale() === 'en') return '₩' + Number(n).toLocaleString('en-US');
  return Number(n).toLocaleString('ko-KR') + '원';
}
if (save.prayDay !== todayKey()) { save.prayDay = todayKey(); save.prayCount = 0; persist(); }

/* Play 앱(TWA) 인앱결제 지원 감지 — 웹 브라우저에서는 테스트 결제 모달 */
const PLAY = (() => { try { const q = new URLSearchParams(location.search); return q.get('source') === 'twa' || q.get('channel') === 'play'; } catch (e) { return false; } })();
const PlayBilling = {
  _svc: null, _svcErr: '',
  supported() { return !!(PLAY && window.getDigitalGoodsService && window.PaymentRequest); },
  service() {
    if (this._svc) return Promise.resolve(this._svc);
    if (!this.supported()) return Promise.reject(new Error('unsupported'));
    return window.getDigitalGoodsService('https://play.google.com/billing').then((svc) => { this._svc = svc; return svc; }, (e) => { this._svcErr = String(e && e.message || e); throw e; });
  },
  purchase(sku) {
    return this.service().then((svc) => svc.getDetails([sku])).then((details) => {
      if (!details || !details.length) throw new Error('no details ' + sku);
      const req = new PaymentRequest([{ supportedMethods: 'https://play.google.com/billing', data: { sku } }], { total: { label: sku, amount: { currency: 'KRW', value: String(details[0].price ? details[0].price.value : '0') } } });
      return req.show().then((resp) => resp.complete('success').then(() => this.service()).then((svc) => svc.consume(resp.details.token).catch(() => {})).then(() => true));
    });
  }
};

/* ─────────── 3D 초기화 ─────────── */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 900);
camera.position.set(0, 7, 70);

/* WebGL 컨텍스트 소실 보호 — 소실 중에는 렌더를 멈추고, 복구되면 자동 새로고침 */
let ctxLost = false;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLost = true; }, false);
canvas.addEventListener('webglcontextrestored', () => {
  ctxLost = false;
  try {
    const last = Number(sessionStorage.getItem('church.ctxReloadAt') || 0);
    if (Date.now() - last > 12000) { sessionStorage.setItem('church.ctxReloadAt', String(Date.now())); location.reload(); }
  } catch (e) { location.reload(); }
}, false);

const world = buildWorld(scene);

/* 플레이어 */
const avatar = buildAvatar(save.look);
scene.add(avatar.root);

const pos = new THREE.Vector3(LAYOUT.spawn.x, 0, LAYOUT.spawn.z);
let playerY = 0, rotY = Math.PI, targetRotY = Math.PI; /* 기본: 교회(-Z) 바라봄 */
let camYaw = Math.PI, camPitch = 0.3, camDist = 10.5;
/* yaw=π → 카메라가 캐릭터 뒤(-Z 쪽? ) : cam = target + (sin yaw, cos yaw)*dist → yaw=π → cam z = target.z - dist → 카메라가 북쪽(교회 쪽)에 서서 남쪽을 봄. 캐릭터가 -Z(북쪽)을 바라보려면 카메라가 +Z(남쪽)에 있어야 함 → yaw=0 */
camYaw = 0; camPitch = 0.28; camDist = 10.5;
const smoothTarget = new THREE.Vector3(pos.x, 1.55, pos.z);
const camPos = new THREE.Vector3(pos.x, 6, pos.z + 10);

/* ─────────── NPC ─────────── */
const npcs = [];
const npcLabelsEl = $('labels');
function addNPC(def) {
  const a = buildAvatar({ hair: def.hairStyle || 'short', hairColor: def.hair || 0x2b2118, outfit: def.outfit || 0x2e4a7d, accessory: def.accessory || 'none' }, { lowDetail: true, scale: def.sc || 1 });
  a.root.position.set(def.x, def.y || 0, def.z);
  a.root.rotation.y = def.ry || 0;
  scene.add(a.root);
  if (def.state === 'sit') a.setState('sit', true);
  else if (def.state === 'preach') a.setState('preach', true);
  let labelEl = null;
  if (def.label !== false) {
    labelEl = document.createElement('div');
    labelEl.className = 'npc-label';
    labelEl.textContent = def.nameKo || def.ko || '';
    npcLabelsEl.appendChild(labelEl);
  }
  const npc = { def, a, labelEl, seatDrop: def.state === 'sit' ? -0.33 : undefined };
  npcs.push(npc);
  return npc;
}
const P = LAYOUT.platform;
const pastorNPC = addNPC({
  ko: NPCS.pastor.ko, en: NPCS.pastor.en, x: 0, y: P.h, z: -70.95, ry: 0, outfit: NPCS.pastor.outfit, hair: NPCS.pastor.hair, hairStyle: NPCS.pastor.hairStyle,
  state: 'preach', sc: 1.06, accessory: 'cross'
});
/* 찬양 인도자 2 */
NPCS.platform.forEach((p) => addNPC({ ...p, y: P.h, state: 'idle' }));
/* 성가대 5 (단상 오른쪽 성가대석) */
const CHOIR = [
  { ko: '성가대 은총', en: 'Choir Eunchong', x: 6.6, z: -78.0, dy: 0.34, outfit: 0xf3ead6, hair: 0x2b2118, hairStyle: 'bun' },
  { ko: '성가대 다솜', en: 'Choir Dasom', x: 8.1, z: -78.0, dy: 0.34, outfit: 0xf3ead6, hair: 0x6b4423, hairStyle: 'long' },
  { ko: '성가대 한빛', en: 'Choir Hanbit', x: 9.6, z: -78.0, dy: 0.34, outfit: 0xf3ead6, hair: 0x2b2118, hairStyle: 'short' },
  { ko: '성가대 이레', en: 'Choir Ire', x: 8.8, z: -79.35, dy: 0.68, outfit: 0xf3ead6, hair: 0x4a3324, hairStyle: 'wave' }
];
CHOIR.forEach((c) => addNPC({ ko: c.ko, en: c.en, x: c.x, y: P.h + c.dy, z: c.z, ry: 0, outfit: c.outfit, hair: c.hair, hairStyle: c.hairStyle, state: 'idle', accessory: 'none', label: false }));
/* ─────────── 장의자에 앉은 성도 (v1.0.4 — 무작위 분산 배치) ─────────── */
/* 예전에는 8명이 모두 통로 끝 같은 x선(±4.76)에 줄줄이 앉아 있었다.
   이제 world.pewSeats(286자리) 중에서 블록별로 열·줄을 섞어 고르고,
   한 그룹 안에서는 같은 열(같은 x선)·같은 줄을 쓰지 않으며 한 줄에 전체 2명을 넘기지 않는다. */
const seatById = new Map(world.pewSeats.map((s) => [s.id, s]));
const npcSeatIds = new Set();
function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function assignSeatedSpots(n) {
  const groups = ['-1:0', '1:0', '-1:1', '1:1']; /* 좌 블록0 · 우 블록0 · 좌 블록1 · 우 블록1 */
  const order = shuffleInPlace(groups.slice());
  const base = Math.floor(n / groups.length), rem = n % groups.length;
  const rowCount = new Map(); /* 한 줄에 앉는 NPC 수(최대 2) */
  const chosen = [];
  order.forEach((k, gi) => {
    const quota = base + (gi < rem ? 1 : 0);
    if (quota <= 0) return;
    const pool = world.pewSeats.filter((s) => `${s.side}:${s.block}` === k);
    const cols = [...new Set(pool.map((s) => s.col))];
    const rows = [...new Set(pool.map((s) => s.row))];
    const pickCols = shuffleInPlace(cols.slice()).slice(0, Math.min(quota, cols.length));
    const pickRows = [];
    for (const r of shuffleInPlace(rows.slice())) {
      if (pickRows.length >= quota) break;
      if ((rowCount.get(r) || 0) >= 2) continue;
      pickRows.push(r); rowCount.set(r, (rowCount.get(r) || 0) + 1);
    }
    for (let i = 0; i < pickRows.length && i < pickCols.length; i++) {
      const seat = pool.find((s) => s.col === pickCols[i] && s.row === pickRows[i]);
      if (seat && !npcSeatIds.has(seat.id)) chosen.push(seat);
    }
  });
  return chosen;
}
const seatedSpots = assignSeatedSpots(NPCS.seated.length);
NPCS.seated.forEach((d, i) => {
  const seat = seatedSpots[i];
  if (!seat) return;
  npcSeatIds.add(seat.id);
  addNPC({ ko: d.ko, en: d.en, x: seat.x, y: 0, z: seat.z, ry: Math.PI, outfit: d.outfit, hair: d.hair, hairStyle: d.hairStyle, state: 'sit', seatId: seat.id });
});
if (seatedSpots.length !== NPCS.seated.length) console.warn('[church] seated NPC spots', seatedSpots.length, '/', NPCS.seated.length);
/* 정원 성도 4 */
NPCS.garden.forEach((d) => addNPC({ ko: d.ko, en: d.en, x: d.x, y: 0, z: d.z, ry: d.ry, outfit: d.outfit, hair: d.hair, hairStyle: d.hairStyle, state: 'idle' }));
/* 안내 집사 */
addNPC({ ko: '안내 집사', en: 'Welcome Deacon', x: -9.8, y: 0, z: -15.55, ry: 0, outfit: 0x2e4a7d, hair: 0x2b2118, hairStyle: 'short', state: 'idle', accessory: 'scarf' });

/* ─────────── 좌석 점유 (v1.0.4): NPC + 다른 탭·창에서 앉은 좌석 ─────────── */
/* 같은 기기의 다른 탭/창에서 앉은 좌석을 localStorage + BroadcastChannel 로 공유해
   서로 겹쳐 앉지 않는다(채팅 live.js 와 같은 방식). 45초마다 갱신, 닫히면 해제. */
const SEAT_CLAIM_KEY = 'onlineChurch.seatClaims.v1';
const seatClientId = 'c' + Math.random().toString(36).slice(2, 9);
const remoteSeats = new Map(); /* seatId → ownerId */
let seatChannel = null, myClaimSeatId = null, claimHeartbeat = null;
function readSeatClaims() {
  try {
    const raw = localStorage.getItem(SEAT_CLAIM_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === 'object' ? o : {};
  } catch (e) { return {}; }
}
function liveSeatClaims() {
  const now = Date.now(), o = readSeatClaims();
  for (const k of Object.keys(o)) {
    const c = o[k];
    if (!c || typeof c.ts !== 'number' || now - c.ts > 45000) delete o[k];
  }
  return o;
}
function refreshRemoteSeats() {
  remoteSeats.clear();
  const o = liveSeatClaims();
  for (const [owner, c] of Object.entries(o)) {
    if (owner !== seatClientId && c && c.seatId) remoteSeats.set(c.seatId, owner);
  }
}
function writeSeatClaim(seatId) {
  try {
    const o = liveSeatClaims();
    if (seatId) o[seatClientId] = { seatId, ts: Date.now() }; else delete o[seatClientId];
    localStorage.setItem(SEAT_CLAIM_KEY, JSON.stringify(o));
  } catch (e) {}
  if (seatChannel) { try { seatChannel.postMessage({ type: 'claim', owner: seatClientId, seatId: seatId || null }); } catch (e) {} }
  refreshRemoteSeats();
}
function claimSeat(seatId) {
  myClaimSeatId = seatId;
  writeSeatClaim(seatId);
  if (claimHeartbeat) clearInterval(claimHeartbeat);
  claimHeartbeat = setInterval(() => { if (myClaimSeatId) writeSeatClaim(myClaimSeatId); }, 15000);
}
function releaseSeatClaim() {
  if (claimHeartbeat) { clearInterval(claimHeartbeat); claimHeartbeat = null; }
  if (!myClaimSeatId) return;
  myClaimSeatId = null;
  writeSeatClaim(null);
}
try {
  if (typeof BroadcastChannel !== 'undefined') {
    seatChannel = new BroadcastChannel('online-church-seats-v1');
    seatChannel.onmessage = (ev) => {
      const d = ev.data;
      if (!d || d.type !== 'claim' || !d.owner || d.owner === seatClientId) return;
      for (const [sid, ow] of [...remoteSeats]) if (ow === d.owner) remoteSeats.delete(sid);
      if (d.seatId) remoteSeats.set(d.seatId, d.owner);
      promptScanT = 0;
    };
  }
} catch (e) { seatChannel = null; }
window.addEventListener('storage', (ev) => { if (ev.key === SEAT_CLAIM_KEY) { refreshRemoteSeats(); promptScanT = 0; } });
window.addEventListener('pagehide', () => { releaseSeatClaim(); });
refreshRemoteSeats();
function seatOccupied(seatId) { return !!seatId && (npcSeatIds.has(seatId) || remoteSeats.has(seatId)); }
function freeSeatInAnchor(anchor) {
  if (!anchor || !anchor.seatIds) return null;
  for (const id of anchor.seatIds) {
    if (seatOccupied(id)) continue;
    const seat = seatById.get(id);
    if (seat) return seat;
  }
  return null;
}

/* ─────────── 이펙트 ─────────── */
const fxList = [];
const noteTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.font = '48px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff3c4'; g.strokeStyle = '#e0a92e'; g.lineWidth = 3;
  g.strokeText('♪', 32, 34); g.fillText('♪', 32, 34);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
})();
function spawnSparkle(p, color = 0xffe07a, count = 20, spread = 1.2) {
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2;
    vel.push([Math.cos(a) * Math.cos(b) * spread * (0.5 + Math.random()), (0.8 + Math.random() * 1.2) * spread, Math.sin(a) * Math.cos(b) * spread * (0.5 + Math.random())]);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.22, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  fxList.push({
    t: 0, dur: 1.1,
    update(dt) {
      this.t += dt;
      const a = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        vel[i][1] -= 2.2 * dt;
        a[i * 3] += vel[i][0] * dt; a[i * 3 + 1] += vel[i][1] * dt; a[i * 3 + 2] += vel[i][2] * dt;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.max(0, 1 - this.t / this.dur);
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); }
  });
}
function spawnRing(p, color = 0xffd66b, r0 = 0.5, r1 = 3.4, dur = 1.0) {
  const geo = new THREE.RingGeometry(r0, r0 + 0.18, 40);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(p.x, (p.y || 0) + 0.12, p.z);
  scene.add(m);
  fxList.push({
    t: 0, dur,
    update(dt) {
      this.t += dt;
      const u = Math.min(1, this.t / this.dur);
      const s = 1 + (r1 / r0) * (1 - Math.pow(1 - u, 2));
      m.scale.set(s, s, s);
      mat.opacity = Math.max(0, 0.95 * (1 - u));
    },
    dispose() { scene.remove(m); geo.dispose(); mat.dispose(); }
  });
}
function spawnNotes(p, n = 4) {
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: noteTex, transparent: true, opacity: 1, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    const ox = (Math.random() - 0.5) * 1.6, oz = (Math.random() - 0.5) * 1.2;
    sp.position.set(p.x + ox, p.y + 2.4 + Math.random() * 0.5, p.z + oz);
    sp.scale.set(0.5, 0.5, 1);
    scene.add(sp);
    const vy = 1.1 + Math.random() * 0.7, ph = Math.random() * 6, sx = (Math.random() - 0.5) * 0.8;
    fxList.push({
      t: 0, dur: 1.9,
      update(dt) {
        this.t += dt;
        sp.position.y += vy * dt;
        sp.position.x += Math.sin(this.t * 3 + ph) * 0.5 * dt + sx * dt;
        sp.material.opacity = Math.max(0, 1 - Math.pow(this.t / this.dur, 2));
        const s = 0.42 + Math.sin(this.t * 4 + ph) * 0.06;
        sp.scale.set(s, s, 1);
      },
      dispose() { scene.remove(sp); mat.dispose(); }
    });
  }
}
function updateFx(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i];
    f.update(dt);
    if (f.t >= f.dur) { f.dispose(); fxList.splice(i, 1); }
  }
}
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
function playerChest() { return _v.set(pos.x, playerY, pos.z); }

/* ─────────── 상태 · 토스트 · 플로터 ─────────── */
let toastTimer = null;
function toast(msg, ms = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('is-show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), ms);
}
function floater(text) {
  const el = document.createElement('span');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = (48 + Math.random() * 24) + '%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1600);
}
function renderHUD() {
  $('blessingTotal').textContent = save.blessing;
  $('prayToday').textContent = save.prayCount;
}
function addBlessing(n, toastKey, vars = {}) {
  save.blessing += n;
  persist();
  renderHUD();
  floater(`+${n} ${t('hud.blessing')}`);
  if (toastKey) toast(t(toastKey, { n, ...vars }));
}

/* 모션 잠금 */
let motionUntil = 0;
let currentSit = null;
let promptType = null;
let bubbleUntil = 0;
let lastNoteAt = 0;
let lastBellAt = -10;

const PERSIST_STATES = new Set(['pray', 'praise', 'sit', 'idle', 'walk']);

function showPlayerBubble(text, ms = 2000) {
  $('playerBubbleText').textContent = text;
  $('playerBubble').hidden = false;
  bubbleUntil = performance.now() + ms;
}
function hidePlayerBubble() { $('playerBubble').hidden = true; }

function standIfSitting() {
  if (currentSit) {
    /* v1.0.3 — 일어설 때 장의자·벤치 충돌 박스 안에 남지 않도록 안전한 통로 좌표로 보정 */
    const safe = world.nearestFree(currentSit.standX, currentSit.standZ, 0.2);
    pos.x = safe.x; pos.z = safe.z;
    playerY = world.heightAt(pos.x, pos.z);
    targetRotY = rotY;
    currentSit = null;
    releaseSeatClaim(); /* v1.0.4: 앉았던 자리 점유 해제 */
    avatar.setState('idle', true);
    promptType = null; /* 일어나자마자 옛 "일어서기" 버튼이 남지 않게 다음 스캔에서 다시 판정 */
    refreshPromptUI();
    promptScanT = 0;
  }
}
function cancelMotion(silent = false) {
  if (currentSit) { standIfSitting(); if (!silent) toast(t('toast.stand')); return; }
  const st = avatar.getState();
  if (!PERSIST_STATES.has(st) || st === 'pray' || st === 'praise') {
    avatar.setState('idle', true);
    motionUntil = 0;
    hidePlayerBubble();
  }
}

/* ─────────── 입력: 키보드 · 조이스틱 · 카메라 드래그 ─────────── */
const keys = new Set();
window.addEventListener('keydown', (e) => {
  Sfx.unlock();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'escape') { closeTopModal(); }
});
window.addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
window.addEventListener('blur', () => { keys.clear(); });

/* 조이스틱 */
const joy = { x: 0, y: 0, active: false, id: null };
{
  const el = $('joystick'), knob = $('joyKnob');
  function setFrom(e) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.32;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max; joy.y = dy / max;
  }
  el.addEventListener('pointerdown', (e) => {
    Sfx.unlock();
    e.preventDefault(); e.stopPropagation();
    joy.active = true; joy.id = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    setFrom(e);
  });
  el.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) { e.preventDefault(); setFrom(e); } });
  const end = (e) => { if (e.pointerId === joy.id) { joy.active = false; joy.x = 0; joy.y = 0; knob.style.transform = 'translate(0px,0px)'; } };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/* 카메라 드래그 · 핀치 · 휠 */
{
  const pointers = new Map();
  let pinchD = 0;
  canvas.addEventListener('pointerdown', (e) => {
    Sfx.unlock();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (pointers.size === 2) { const p = [...pointers.values()]; pinchD = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const p = [...pointers.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (pinchD > 0) camDist = clamp(camDist * (pinchD / Math.max(1, d)), 5.5, 17);
      pinchD = d;
      return;
    }
    camYaw -= dx * 0.0052;
    camPitch = clamp(camPitch + dy * 0.0042, 0.05, 1.05);
    camUserDraggedAt = performance.now();
  });
  const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchD = 0; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); camDist = clamp(camDist + Math.sign(e.deltaY) * 0.8, 5.5, 17); }, { passive: false });
}
let camUserDraggedAt = -1e9;

/* ─────────── 카메라 ─────────── */
function insideNave(x, z) { return z < -10.0 && z > -84 && Math.abs(x) < 19.5; }
function insideTower(x, z) { return z >= -10.0 && z < 3.4 && Math.abs(x) < 6.2; }
function updateCamera(dt) {
  const sitting = !!currentSit;
  const tx = pos.x, ty = playerY + (sitting ? 1.25 : 1.6), tz = pos.z;
  smoothTarget.x += (tx - smoothTarget.x) * (1 - Math.exp(-dt * 12));
  smoothTarget.y += (ty - smoothTarget.y) * (1 - Math.exp(-dt * 8));
  smoothTarget.z += (tz - smoothTarget.z) * (1 - Math.exp(-dt * 12));
  const cp = Math.cos(camPitch);
  let cx = smoothTarget.x + Math.sin(camYaw) * cp * camDist;
  let cz = smoothTarget.z + Math.cos(camYaw) * cp * camDist;
  let cy = smoothTarget.y + Math.sin(camPitch) * camDist + 0.6;
  /* 실내/종탑에서는 벽 밖으로 나가지 않게 카메라를 가둠 */
  if (insideNave(pos.x, pos.z)) {
    cx = clamp(cx, -18.0, 18.0);
    cz = clamp(cz, -83.4, -10.45);
    cy = clamp(cy, 0.9, 28.6);
  } else if (insideTower(pos.x, pos.z)) {
    cx = clamp(cx, -5.55, 5.55);
    cz = clamp(cz, -10.6, 1.2);
    cy = clamp(cy, 0.9, 36.0);
  } else {
    cx = clamp(cx, -43.5, 43.5);
    cz = clamp(cz, 1.9, 65.4);
    cy = clamp(cy, 0.85, 60);
  }
  camPos.x += (cx - camPos.x) * (1 - Math.exp(-dt * 14));
  camPos.y += (cy - camPos.y) * (1 - Math.exp(-dt * 10));
  camPos.z += (cz - camPos.z) * (1 - Math.exp(-dt * 14));
  camera.position.copy(camPos);
  camera.lookAt(smoothTarget.x, smoothTarget.y + (insideNave(pos.x, pos.z) ? 1.0 : 0.45), smoothTarget.z);
}

/* ─────────── 상호작용 대상 탐색 ─────────── */
function findPrompt() {
  if (currentSit) return { type: 'stand', key: 'prompt.stand', d: 0 };
  const x = pos.x, z = pos.z;
  const cands = [];
  const dist = (px, pz) => Math.hypot(x - px, z - pz);
  const b = LAYOUT.bellPoint, c = LAYOUT.candlePoint, o = LAYOUT.offeringPoint, v = LAYOUT.versePoint;
  if (dist(b.x, b.z) < b.r) cands.push({ type: 'bell', key: 'prompt.bell', d: dist(b.x, b.z) });
  if (dist(c.x, c.z) < c.r) cands.push({ type: 'candle', key: 'prompt.candle', d: dist(c.x, c.z) });
  if (dist(o.x, o.z) < o.r) cands.push({ type: 'offering', key: 'prompt.offering', d: dist(o.x, o.z) });
  if (dist(v.x, v.z) < v.r) cands.push({ type: 'verse', key: 'prompt.verse', d: dist(v.x, v.z) });
  /* v1.0.4 — 통로 앵커마다 '빈자리'가 있을 때만 앉기 후보. 가장 가까운 빈자리를 함께 찾아 둔다 */
  let bestSit = null, bd = 1.75;
  for (const a of world.seatAnchors) {
    const d = Math.hypot(x - a.standX, z - a.standZ);
    if (d >= bd) continue;
    const seat = freeSeatInAnchor(a);
    if (!seat) continue;
    bd = d; bestSit = { anchor: a, seat };
  }
  if (bestSit) cands.push({ type: 'sit', key: 'prompt.sit', d: bd, spot: bestSit });
  let bestBench = null, bbd = 1.65;
  for (const s of world.benchSpots) {
    if (seatOccupied(s.id)) continue; /* v1.0.4: 다른 탭에서 앉은 벤치 제외 */
    const d = Math.hypot(x - s.standX, z - s.standZ);
    if (d < bbd) { bbd = d; bestBench = s; }
  }
  if (bestBench) cands.push({ type: 'bench', key: 'prompt.bench', d: bbd + 0.4, spot: bestBench });
  if (!cands.length) return null;
  cands.sort((a, c2) => a.d - c2.d);
  return cands[0];
}
function refreshPromptUI() {
  const el = $('prompt');
  if (!promptType) { el.hidden = true; return; }
  const map = { bell: 'prompt.bell', stand: 'prompt.stand', sit: 'prompt.sit', bench: 'prompt.bench', candle: 'prompt.candle', offering: 'prompt.offering', verse: 'prompt.verse' };
  el.textContent = t(map[promptType]);
  el.dataset.type = promptType;
  el.hidden = false;
}

/* ─────────── 상호작용 실행 ─────────── */
/* v1.0.4 — 통로 앵커(standX/standZ)와 그 통로의 '빈자리(seat)'를 받아 앉는다.
   벤치는 seat 자리에 bench 스팟 자체를 넘기고 isBench=true. */
function sitOn(anchor, seat, isBench) {
  standIfSitting();
  const bench = !!isBench;
  const seatId = bench ? anchor.id : seat.id;
  const seatX = bench ? anchor.x : seat.x;
  const seatZ = bench ? anchor.z : seat.z;
  currentSit = { seatId, standX: anchor.standX, standZ: anchor.standZ, seatX, seatZ, ry: anchor.ry, isBench: bench };
  pos.x = seatX; pos.z = seatZ;
  playerY = world.heightAt(pos.x, pos.z);
  rotY = targetRotY = anchor.ry;
  claimSeat(seatId);
  avatar.setState('sit', true);
  promptType = 'stand'; refreshPromptUI(); /* 앉자마자 바로 "일어서기"로 전환(빠른 두 번째 탭이 무시되지 않게) */
  if (performance.now() - camUserDraggedAt > 6000) camYaw = anchor.ry; /* 예배 방향으로 시선 */
  Sfx.play('click');
  toast(t('toast.sit'));
}
function execPrompt(type) {
  const now = performance.now() / 1000;
  if (type === 'stand') { standIfSitting(); toast(t('toast.stand')); Sfx.play('click'); return; }
  if (type === 'bell') {
    if (now - lastBellAt < 1.4) return;
    lastBellAt = now;
    standIfSitting(); cancelMotion(true);
    avatar.setState('ring', true);
    motionUntil = now + 2.9;
    world.ringBell(now);
    Sfx.play('bell');
    spawnRing({ x: 0, y: 0.1, z: LAYOUT.bellPoint.z }, 0xffd66b, 0.8, 8, 1.6);
    spawnSparkle({ x: 0, y: 6, z: LAYOUT.bellPoint.z }, 0xffe2a0, 26, 2.2);
    addBlessing(10, 'toast.bell');
    return;
  }
  if (type === 'sit' || type === 'bench') {
    /* 클릭 직전 상태를 다시 확인해 그때 비어 있는 자리로만 앉는다 */
    const p = findPrompt();
    if (!p || p.type !== type || !p.spot) return;
    if (type === 'bench') sitOn(p.spot, null, true);
    else sitOn(p.spot.anchor, p.spot.seat, false);
    return;
  }
  if (type === 'candle') { openCandleModal(); return; }
  if (type === 'offering') { openOfferingModal(); return; }
  if (type === 'verse') { drawVerse(true); return; }
}

/* ─────────── 우측 하단 액션 ─────────── */
function actPray() {
  const st = avatar.getState();
  if (st === 'pray') { cancelMotion(); return; }
  standIfSitting(); cancelMotion(true);
  avatar.setState('pray', true);
  motionUntil = 0;
  if (save.prayDay !== todayKey()) { save.prayDay = todayKey(); save.prayCount = 0; }
  save.prayCount += 1;
  addBlessing(5, 'toast.pray');
  Sfx.play('pray');
  spawnRing(playerChest(), 0xbfe3ff, 0.5, 2.6, 1.3);
  renderHUD();
  persist();
}
function actPraise() {
  const st = avatar.getState();
  if (st === 'praise') { cancelMotion(); return; }
  standIfSitting(); cancelMotion(true);
  avatar.setState('praise', true);
  motionUntil = 0;
  addBlessing(5, 'toast.praise');
  Sfx.play('swell');
  lastNoteAt = 0;
  spawnNotes(playerChest(), 5);
  spawnRing(playerChest(), 0xffe2a0, 0.6, 3.0, 1.4);
}
function actAmen() {
  standIfSitting(); cancelMotion(true);
  const now = performance.now() / 1000;
  avatar.setState('amen', true);
  motionUntil = now + 1.9;
  showPlayerBubble(t('actions.amen') + ' ✨', 1900);
  spawnRing(playerChest(), 0xffd66b, 0.5, 4.2, 1.2);
  spawnRing(playerChest(), 0xfff0b8, 0.3, 2.4, 0.9);
  const cc = playerChest();
  spawnSparkle({ x: cc.x, y: playerY + 1.8, z: cc.z }, 0xffe07a, 18, 1.4);
  Sfx.play('amen');
  addBlessing(2, 'toast.amen');
}

/* ─────────── 말씀 카드 ─────────── */
let currentVerse = null, verseBonusGiven = false;
function todayVerseIndex() { return dayNumber() % VERSES.length; }
function drawVerse(firstOfDay) {
  const now = performance.now() / 1000;
  standIfSitting(); cancelMotion(true);
  avatar.setState('verse', true);
  motionUntil = now + 1.6;
  let idx;
  if (firstOfDay && save.verseDay !== todayKey()) {
    idx = todayVerseIndex();
    save.verseDay = todayKey(); save.verseRef = String(idx); persist();
    verseBonusGiven = true;
  } else {
    verseBonusGiven = false;
    idx = firstOfDay ? todayVerseIndex() : Math.floor(Math.random() * VERSES.length);
    if (currentVerse && VERSES[idx].ref === currentVerse.ref) idx = (idx + 1 + Math.floor(Math.random() * (VERSES.length - 1))) % VERSES.length;
  }
  currentVerse = VERSES[idx];
  world.showVerseCard(currentVerse, getLocale(), new THREE.Vector3(20.4, 1.55, 35.2));
  Sfx.play('page');
  spawnSparkle({ x: 20.4, y: 1.9, z: 35.2 }, 0xffe6a8, 22, 1.3);
  setTimeout(() => { renderVerseModal(); openModal('verseModal'); }, 380);
  if (verseBonusGiven) addBlessing(10, 'toast.verseFirst');
  else if (firstOfDay) toast(t('toast.verseAgain'));
}
function renderVerseModal() {
  if (!currentVerse) return;
  const en = getLocale() === 'en';
  $('verseRef').textContent = en ? currentVerse.refEn : currentVerse.ref;
  $('verseText').textContent = en ? currentVerse.en : currentVerse.ko;
  $('verseText2').textContent = en ? currentVerse.ko : currentVerse.en;
  $('verseRef2').textContent = en ? currentVerse.ref : currentVerse.refEn;
}

/* ============================================================
   모달 시스템
   ============================================================ */
const modalStack = [];
function openModal(id) {
  const el = $(id);
  if (!el) return;
  el.hidden = false;
  el.classList.add('is-open');
  if (!modalStack.includes(id)) modalStack.push(id);
  el.querySelectorAll('input[type=text],textarea').forEach((inp) => inp.blur());
}
function closeModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('is-open');
  el.hidden = true;
  const i = modalStack.indexOf(id);
  if (i >= 0) modalStack.splice(i, 1);
}
function closeTopModal() {
  if (!modalStack.length) return;
  const id = modalStack[modalStack.length - 1];
  closeModal(id);
  if (id === 'verseModal') world.hideVerseCard();
  if (id === 'payModal') pendingPay = null;
}
document.querySelectorAll('[data-close]').forEach((el) => {
  el.addEventListener('click', () => {
    const id = el.getAttribute('data-close');
    closeModal(id);
    if (id === 'verseModal') world.hideVerseCard();
    if (id === 'payModal') pendingPay = null;
  });
});

/* ─────────── 결제 모달 (웹 테스트 / Google Play 인앱결제 호환) ─────────── */
let pendingPay = null;
function openPay({ itemName, price, sku, onConfirm }) {
  pendingPay = { sku, onConfirm };
  $('payItemName').textContent = itemName;
  $('payPriceVal').textContent = money(price);
  const playOk = PlayBilling.supported();
  $('payNote').textContent = playOk ? t('pay.playNote') : t('pay.testNote');
  $('btnPayConfirm').textContent = t('pay.pay', { price: money(price) });
  openModal('payModal');
}
$('btnPayConfirm').addEventListener('click', () => {
  if (!pendingPay) return;
  const p = pendingPay;
  const finish = () => {
    closeModal('payModal');
    pendingPay = null;
    toast(t('toast.payDone'));
    try { p.onConfirm && p.onConfirm(); } catch (e) { errors.push(String(e)); }
  };
  if (PlayBilling.supported() && p.sku) {
    $('btnPayConfirm').disabled = true;
    $('btnPayConfirm').textContent = t('pay.processing');
    PlayBilling.purchase(p.sku).then(() => { $('btnPayConfirm').disabled = false; finish(); })
      .catch((err) => {
        $('btnPayConfirm').disabled = false;
        console.warn('[play billing]', err && err.message || err);
        toast(t('toast.payCancelled'));
        closeModal('payModal'); pendingPay = null;
      });
  } else {
    Sfx.play('coin');
    finish();
  }
});
$('btnPayCancel').addEventListener('click', () => { pendingPay = null; closeModal('payModal'); Sfx.play('click'); });

/* ─────────── 아바타 꾸미기 ─────────── */
let decoTab = 'hair';
function renderDeco() {
  const tabs = $('decoTabs'), grid = $('decoGrid');
  tabs.innerHTML = '';
  DECO.tabs.forEach((tb) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'deco-tab' + (decoTab === tb.id ? ' is-on' : '');
    b.innerHTML = `<span>${tb.icon}</span><b>${t(tb.key)}</b>`;
    b.addEventListener('click', () => { decoTab = tb.id; Sfx.play('click'); renderDeco(); });
    tabs.appendChild(b);
  });
  grid.innerHTML = '';
  const opts = DECO[decoTab];
  opts.forEach((op) => {
    const curVal = save.look[decoTab];
    const on = decoTab === 'hairColor' || decoTab === 'outfit' ? curVal === op.id : curVal === op.id;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'deco-opt' + (on ? ' is-on' : '');
    if (decoTab === 'hairColor' || decoTab === 'outfit') {
      const hex = '#' + op.id.toString(16).padStart(6, '0');
      b.innerHTML = `<span class="swatch" style="background:${hex}"></span><b>${t(op.key)}</b>`;
    } else {
      b.innerHTML = `<span class="dc-ico">${op.ico || '✨'}</span><b>${t(op.key)}</b>`;
    }
    b.addEventListener('click', () => {
      save.look[decoTab] = op.id;
      avatar.setLook({ [decoTab]: op.id });
      persist();
      Sfx.play('click');
      renderDeco();
      spawnSparkle({ x: pos.x, y: playerY + 1.9, z: pos.z }, 0xffe6a8, 10, 0.8);
    });
    grid.appendChild(b);
  });
}

/* ─────────── 기도 촛불 ─────────── */
function restoreCandles() {
  const list = save.candles.slice(0, world.candleSlots.length).reverse(); /* 오래된 것부터 */
  list.forEach((c, i) => {
    const sl = world.candleSlots[i];
    if (!sl) return;
    sl.lit = true; sl.name = c.name; sl.wish = c.wish || ''; sl.order = c.ts || i;
    sl.flame.visible = true; sl.core.visible = true; sl.glow.visible = true; sl.plate.visible = true;
    world.drawCandlePlate(i, c.name);
  });
}
function renderCandleList() {
  const el = $('candleList');
  $('candleTotal').textContent = save.candles.length;
  if (!save.candles.length) { el.innerHTML = `<p class="empty-line">${t('candle.empty')}</p>`; return; }
  el.innerHTML = '';
  save.candles.slice(0, 12).forEach((c) => {
    const d = document.createElement('div');
    d.className = 'offering-item';
    const dt = new Date(c.ts);
    d.innerHTML = `<span class="oi-ico">🕯️</span><div class="oi-body"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.wish || '')}</small></div><span class="oi-meta">${dt.getMonth() + 1}/${dt.getDate()}</span>`;
    el.appendChild(d);
  });
}
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function updateCandlePreview() {
  const name = $('candleName').value.trim();
  const wish = $('candleWish').value.trim();
  $('candlePreviewName').textContent = name || t('candle.previewName');
  $('candlePreviewWish').textContent = wish || t('candle.previewWish');
  $('candleWishCount').textContent = $('candleWish').value.length;
}
function openCandleModal() {
  $('candleName').value = save.name || '';
  $('candleWish').value = '';
  $('btnPayCandle').textContent = PlayBilling.supported() ? t('candle.btnPlay') : t('candle.btn');
  updateCandlePreview();
  renderCandleList();
  openModal('candleModal');
  Sfx.play('click');
}
function submitCandle() {
  const name = $('candleName').value.trim().slice(0, 12);
  const wish = $('candleWish').value.trim().slice(0, 60);
  if (!name) { toast(t('toast.candleNeedName')); $('candleName').focus(); return; }
  openPay({
    itemName: t('candle.title').replace('🕯️ ', ''),
    price: CANDLE_PRICE,
    sku: 'church_candle_3000',
    onConfirm: () => {
      closeModal('candleModal');
      const now = performance.now() / 1000;
      standIfSitting(); cancelMotion(true);
      avatar.setState('candle', true);
      motionUntil = now + 1.6;
      const c = { name, wish, ts: Date.now() };
      save.candles.unshift(c);
      save.candles = save.candles.slice(0, 24);
      persist();
      /* 촛불대 점등: 빈 자리 → 없으면 가장 오래된 자리 재사용 */
      let slotIdx = world.candleSlots.findIndex((s) => !s.lit);
      if (slotIdx < 0) slotIdx = 0;
      const sl = world.candleSlots[slotIdx];
      sl.lit = true; sl.name = name; sl.wish = wish; sl.order = c.ts;
      sl.flame.visible = true; sl.core.visible = true; sl.glow.visible = true; sl.plate.visible = true;
      world.drawCandlePlate(slotIdx, name);
      c.slot = slotIdx;
      const wp = new THREE.Vector3();
      sl.sg.getWorldPosition(wp);
      spawnSparkle({ x: wp.x, y: wp.y + 0.5, z: wp.z }, 0xffd27a, 20, 1.2);
      const cc = playerChest();
      spawnSparkle({ x: cc.x, y: playerY + 1.6, z: cc.z }, 0xffe6a8, 14, 0.9);
      Sfx.play('spark');
      addBlessing(15, 'toast.candle', { name });
      renderCandleList();
    }
  });
  Sfx.play('click');
}

/* ─────────── 감사 · 선교 헌금 ─────────── */
const offeringState = { type: 'thanks', amount: 1000, custom: false };
function renderOfferingTypes() {
  const el = $('offeringTypes'); el.innerHTML = '';
  OFFERING_TYPES.forEach((tp) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'type-btn' + (offeringState.type === tp.id ? ' is-on' : '');
    b.dataset.type = tp.id;
    b.innerHTML = `<span>${tp.ico}</span><b>${t(tp.key)}</b>`;
    b.addEventListener('click', () => { offeringState.type = tp.id; Sfx.play('click'); renderOfferingTypes(); updateOfferingTotal(); });
    el.appendChild(b);
  });
}
function renderOfferingAmounts() {
  const grid = $('amountGrid'); grid.innerHTML = '';
  const playOnly = PlayBilling.supported();
  const presets = playOnly ? OFFERING_PRESETS.filter((n) => n <= OFFERING_PLAY_MAX) : OFFERING_PRESETS;
  presets.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'amount-btn' + (!offeringState.custom && offeringState.amount === n ? ' is-on' : '');
    b.dataset.amount = n;
    b.textContent = n >= 10000 ? (n / 10000) + (getLocale() === 'en' ? '0k' : '만') : Number(n).toLocaleString();
    if (getLocale() === 'ko') b.textContent = n.toLocaleString('ko-KR') + '원';
    b.addEventListener('click', () => { offeringState.custom = false; offeringState.amount = n; $('offeringCustom').value = ''; Sfx.play('click'); renderOfferingAmounts(); updateOfferingTotal(); });
    grid.appendChild(b);
  });
  $('offeringPlayHint').hidden = !playOnly;
  $('offeringCustom').parentElement.classList.toggle('is-hidden', playOnly);
  $('offeringCustom').disabled = playOnly;
}
function currentOfferingAmount() {
  if (offeringState.custom) {
    const v = parseInt($('offeringCustom').value.replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(v) ? v : 0;
  }
  return offeringState.amount;
}
function updateOfferingTotal() {
  const amt = currentOfferingAmount();
  $('offeringTotal').textContent = money(amt);
  const tp = OFFERING_TYPES.find((x) => x.id === offeringState.type) || OFFERING_TYPES[0];
  $('btnPayOffering').textContent = t('offering.btn', { type: t(tp.key), amount: money(amt) });
}
function renderOfferingList() {
  const el = $('offeringList');
  if (!save.offerings.length) { el.innerHTML = `<p class="empty-line">${t('offering.empty')}</p>`; return; }
  el.innerHTML = '';
  save.offerings.slice(0, 12).forEach((o) => {
    const tp = OFFERING_TYPES.find((x) => x.id === o.type) || OFFERING_TYPES[0];
    const d = document.createElement('div');
    d.className = 'offering-item';
    const dt = new Date(o.ts);
    d.innerHTML = `<span class="oi-ico">${tp.ico}</span><div class="oi-body"><b>${t(tp.key)} · ${money(o.amount)}</b><small>${escapeHtml(o.name)}${o.wish ? ' — ' + escapeHtml(o.wish) : ''}</small></div><span class="oi-meta">${dt.getMonth() + 1}/${dt.getDate()}</span>`;
    el.appendChild(d);
  });
}
function openOfferingModal() {
  $('offeringName').value = save.name || '';
  $('offeringWish').value = '';
  $('offeringCustom').value = '';
  offeringState.custom = false; offeringState.amount = 1000; offeringState.type = 'thanks';
  renderOfferingTypes(); renderOfferingAmounts(); updateOfferingTotal(); renderOfferingList();
  openModal('offeringModal');
  Sfx.play('click');
}
function submitOffering() {
  const amt = currentOfferingAmount();
  const playOnly = PlayBilling.supported();
  const max = playOnly ? OFFERING_PLAY_MAX : OFFERING_MAX;
  if (!Number.isInteger(amt) || amt < OFFERING_MIN || amt > max) { toast(t('toast.offeringBadAmount')); return; }
  const name = $('offeringName').value.trim().slice(0, 12);
  const wish = $('offeringWish').value.trim().slice(0, 40);
  if (!name) { toast(t('toast.offeringNeedName')); $('offeringName').focus(); return; }
  const tp = OFFERING_TYPES.find((x) => x.id === offeringState.type) || OFFERING_TYPES[0];
  const typeName = t(tp.key);
  openPay({
    itemName: `${typeName}`,
    price: amt,
    sku: `church_offering_${amt}`,
    onConfirm: () => {
      closeModal('offeringModal');
      const now = performance.now() / 1000;
      standIfSitting(); cancelMotion(true);
      avatar.setState('offer', true);
      motionUntil = now + 2.0;
      const o = { type: offeringState.type, amount: amt, name, wish, ts: Date.now() };
      save.offerings.unshift(o);
      save.offerings = save.offerings.slice(0, 40);
      persist();
      /* 손 위에서 봉투가 나타나 헌금함으로 날아감 */
      const startP = new THREE.Vector3(pos.x + Math.sin(rotY) * 0.7, playerY + 1.9, pos.z + Math.cos(rotY) * 0.7);
      const boxP = world.offeringBoxPos.clone();
      world.flyEnvelope(startP, boxP, () => {
        spawnSparkle(boxP, 0xffe07a, 26, 1.6);
        spawnRing({ x: boxP.x, y: 0, z: boxP.z }, 0xffd66b, 0.6, 3.6, 1.1);
        Sfx.play('coin');
      });
      Sfx.play('coin');
      addBlessing(20, 'toast.offering', { type: typeName, amount: money(amt) });
      renderOfferingList();
    }
  });
  Sfx.play('click');
}

/* ─────────── 채팅 ─────────── */
let chat = null;
let chatUnread = 0;
function renderChatList() {
  if (!chat) return;
  const el = $('chatList');
  const msgs = chat.messages;
  if (!msgs.length) { el.innerHTML = `<p class="empty-line">${t('chat.empty')}</p>`; return; }
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = '';
  const myName = save.name || '';
  msgs.forEach((m) => {
    const d = document.createElement('div');
    if (m.system) { d.className = 'chat-msg chat-msg--sys'; d.textContent = t('chat.systemWelcome'); }
    else {
      const mine = m.me && m.name === myName;
      d.className = 'chat-msg' + (m.me ? ' is-me' : '');
      const time = new Date(m.ts); const hh = String(time.getHours()).padStart(2, '0'), mm = String(time.getMinutes()).padStart(2, '0');
      d.innerHTML = `<div class="chat-head"><b>${escapeHtml(m.name || '')}</b><span>${hh}:${mm}</span></div><p>${escapeHtml(m.text)}</p>`;
    }
    el.appendChild(d);
  });
  el.scrollTop = el.scrollHeight;
}
function openChat() {
  chatUnread = 0; $('chatBadge').hidden = true;
  renderChatList();
  openModal('chatModal');
  setTimeout(() => { const el = $('chatList'); el.scrollTop = el.scrollHeight; }, 30);
  Sfx.play('click');
}
function sendChat() {
  const inp = $('chatInput');
  const txt = inp.value.trim();
  if (!txt || !chat) return;
  const nm = save.name || (getLocale() === 'ko' ? '은혜로운 순례자' : 'Graceful Pilgrim');
  if (chat.send(txt, nm)) { inp.value = ''; Sfx.play('click'); }
}

/* ─────────── 설정 ─────────── */
function renderSettings() {
  $('settingsName').value = save.name || '';
  $('settingsVolume').value = Math.round(save.volume * 100);
  $('settingsStats').textContent = t('settings.stats', { b: save.blessing, p: save.prayCount, c: save.candles.length, o: save.offerings.length });
}
function saveSettings() {
  save.name = $('settingsName').value.trim().slice(0, 14);
  save.volume = clamp(parseInt($('settingsVolume').value, 10) / 100, 0, 1);
  Sfx.setVolume(save.volume);
  persist();
  closeModal('settingsModal');
  toast(t('toast.saved'));
  renderHUD();
}

/* ─────────── HUD · 언어 · 시간대 · 사운드 ─────────── */
function refreshLocaleUI() {
  applyI18n();
  document.title = getLocale() === 'ko' ? '모두의메타교회 — 3D 온라인 예배당' : 'Everyone’s Meta Church — 3D Online Sanctuary';
  $('soundIcon').textContent = Sfx.isEnabled() ? '🔊' : '🔇';
  $('btnSound').setAttribute('aria-pressed', String(Sfx.isEnabled()));
  $('btnSound').setAttribute('title', t(Sfx.isEnabled() ? 'hud.soundOn' : 'hud.soundOff'));
  $('btnSound').setAttribute('aria-label', t(Sfx.isEnabled() ? 'hud.soundOn' : 'hud.soundOff'));
  refreshPromptUI();
  renderHUD();
  refreshNpcLabels();
  if (currentVerse && !$('verseModal').hidden) renderVerseModal();
  if (!$('decoModal').hidden) renderDeco();
  if (!$('candleModal').hidden) { renderCandleList(); updateCandlePreview(); }
  if (!$('offeringModal').hidden) { renderOfferingTypes(); renderOfferingAmounts(); renderOfferingList(); updateOfferingTotal(); }
  if (!$('chatModal').hidden) renderChatList();
  if (!$('settingsModal').hidden) renderSettings();
}
function refreshNpcLabels() {
  const en = getLocale() === 'en';
  npcs.forEach((n) => { if (n.labelEl) n.labelEl.textContent = en ? (n.def.en || n.def.ko) : (n.def.ko || ''); });
  $('pastorBubbleName').textContent = t('npc.pastor');
}
function setTimeMode(p) {
  world.setTimePreset(p);
  if (world.applyTimeInstant) world.applyTimeInstant();
  document.querySelectorAll('#timeToggle .seg-btn').forEach((b) => b.classList.toggle('is-on', b.dataset.time === p));
  try { localStorage.setItem(STORAGE_KEYS.time, p); } catch (e) {}
  Sfx.play('click');
  const cur = world.getResolvedTime();
  if (p !== 'auto') toast(t('time.toast.' + cur));
}
document.querySelectorAll('#timeToggle .seg-btn').forEach((b) => {
  b.addEventListener('click', () => setTimeMode(b.dataset.time));
});
$('btnSound').addEventListener('click', () => {
  Sfx.unlock();
  const on = Sfx.setEnabled(!Sfx.isEnabled());
  save.sound = on; persist();
  $('soundIcon').textContent = on ? '🔊' : '🔇';
  $('btnSound').setAttribute('aria-pressed', String(on));
  $('btnSound').setAttribute('title', t(on ? 'hud.soundOn' : 'hud.soundOff'));
  toast(t(on ? 'toast.soundOn' : 'toast.soundOff'), 1500);
});
$('btnLang').addEventListener('click', () => {
  Sfx.unlock();
  toggleLocale();
  Sfx.play('click');
  if (currentVerse) world.drawVerseCard(currentVerse, getLocale());
});
$('btnDeco').addEventListener('click', () => { Sfx.unlock(); renderDeco(); openModal('decoModal'); Sfx.play('click'); });
$('btnChat').addEventListener('click', () => { Sfx.unlock(); openChat(); });
$('btnProfile').addEventListener('click', () => { Sfx.unlock(); renderSettings(); openModal('settingsModal'); Sfx.play('click'); });
$('btnDecoDone').addEventListener('click', () => { closeModal('decoModal'); Sfx.play('click'); });

/* 버튼 바인딩 */
$('btnPray').addEventListener('click', () => { Sfx.unlock(); actPray(); });
$('btnPraise').addEventListener('click', () => { Sfx.unlock(); actPraise(); });
$('btnAmen').addEventListener('click', () => { Sfx.unlock(); actAmen(); });
$('btnCandle').addEventListener('click', () => { Sfx.unlock(); openCandleModal(); });
$('btnOffering').addEventListener('click', () => { Sfx.unlock(); openOfferingModal(); });
$('prompt').addEventListener('click', () => { Sfx.unlock(); if (promptType) execPrompt(promptType); });

$('btnPayCandle').addEventListener('click', submitCandle);
$('candleName').addEventListener('input', updateCandlePreview);
$('candleWish').addEventListener('input', updateCandlePreview);
$('btnPayOffering').addEventListener('click', submitOffering);
$('offeringCustom').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 7);
  offeringState.custom = true;
  document.querySelectorAll('.amount-btn').forEach((b) => b.classList.remove('is-on'));
  updateOfferingTotal();
});
$('verseModal').querySelector('.modal-backdrop').addEventListener('click', () => world.hideVerseCard());
$('btnVerseAgain').addEventListener('click', () => { closeModal('verseModal'); world.hideVerseCard(); Sfx.play('click'); drawVerse(false); });
$('btnVerseClose').addEventListener('click', () => { closeModal('verseModal'); world.hideVerseCard(); Sfx.play('click'); });
$('btnChatSend').addEventListener('click', sendChat);
$('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } });
$('btnSettingsSave').addEventListener('click', saveSettings);
$('btnNameDice').addEventListener('click', () => {
  const list = NAME_SUGGESTIONS;
  const cur = $('settingsName').value;
  let pick = list[Math.floor(Math.random() * list.length)];
  if (pick === cur) pick = list[(list.indexOf(pick) + 1) % list.length];
  $('settingsName').value = pick;
  Sfx.play('click');
});
$('btnSettingsDeco').addEventListener('click', () => { closeModal('settingsModal'); renderDeco(); openModal('decoModal'); });
$('settingsVolume').addEventListener('input', (e) => { save.volume = clamp(parseInt(e.target.value, 10) / 100, 0, 1); Sfx.setVolume(save.volume); });
$('btnSettingsReset').addEventListener('click', () => {
  if (!window.confirm(t('settings.resetConfirm'))) return;
  try { localStorage.removeItem(STORAGE_KEYS.save); try { localStorage.removeItem('onlineChurch.chat.v1'); } catch (e2) {} } catch (e) {}
  location.reload();
});

/* ─────────── 채팅 초기화 ─────────── */
chat = createChat({
  t,
  onMessages: () => {
    if ($('chatModal').hidden && chat && chat.messages.length) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && !last.me && !last.system) {
        chatUnread++;
        $('chatBadge').hidden = false;
        $('chatBadge').textContent = chatUnread > 9 ? '9+' : String(chatUnread);
        $('btnChat').classList.remove('is-ping');
        void $('btnChat').offsetWidth;
        $('btnChat').classList.add('is-ping');
      }
    }
    if (!$('chatModal').hidden) renderChatList();
  }
});
chat.startAmbient();

/* ─────────── 메인 루프 ─────────── */
let lastT = performance.now();
let elapsed = 0;
let paused = false;
let promptScanT = 0;
let fpsAvg = 60;
let started = false;
let lastPastorIdx = -1;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < 600 ? 62 : 56;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function loop(nowMs) {
  requestAnimationFrame(loop);
  if (ctxLost || paused) { lastT = nowMs; return; }
  const dt = Math.min(0.05, (nowMs - lastT) / 1000) || 0.016;
  if (ctxLost) { lastT = nowMs; return; }
  lastT = nowMs;
  elapsed += dt;
  const tSec = elapsed;
  if (dt > 0) fpsAvg += (1 / dt - fpsAvg) * 0.05;

  /* ── 입력 → 이동 ── */
  let ix = 0, iz = 0;
  if (keys.has('arrowup') || keys.has('w')) iz += 1;
  if (keys.has('arrowdown') || keys.has('s')) iz -= 1;
  if (keys.has('arrowleft') || keys.has('a')) ix -= 1;
  if (keys.has('arrowright') || keys.has('d')) ix += 1;
  if (joy.active) { ix += joy.x; iz += -joy.y; }
  const ilen = Math.hypot(ix, iz);
  const moving = ilen > 0.12 && !modalStack.length;

  if (moving) {
    const mag = Math.min(1, ilen);
    const nxI = ix / (ilen || 1), nyI = iz / (ilen || 1);
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const mx = nxI * rx + nyI * fx, mz = nxI * rz + nyI * fz;
    /* 이동 시작 → 진행 중인 모션·앉기 즉시 해제 */
    if (currentSit) standIfSitting();
    const stNow = avatar.getState();
    if (stNow !== 'walk' && stNow !== 'idle') { avatar.setState('idle', true); motionUntil = 0; hidePlayerBubble(); }
    const speed = 5.4 * mag;
    const nx = pos.x + mx * speed * dt, nz = pos.z + mz * speed * dt;
    const res = world.resolveMove(pos.x, pos.z, nx, nz);
    pos.x = res.x; pos.z = res.z;
    targetRotY = Math.atan2(mx, mz);
    avatar.setState('walk');
    avatar.update(dt, tSec, speed);
  } else {
    /* 모션 종료 */
    if (motionUntil && nowMs / 1000 > motionUntil) {
      motionUntil = 0;
      if (!currentSit) avatar.setState('idle', false);
    }
    if (currentSit) avatar.update(dt, tSec, 0, { seatDrop: currentSit.isBench ? -0.32 : -0.33 });
    else avatar.update(dt, tSec, 0);
  }

  /* 실내/계단 높이 */
  const gh = world.heightAt(pos.x, pos.z);
  if (currentSit) playerY = gh;
  else playerY += (gh - playerY) * Math.min(1, dt * 14);

  /* 회전 보간 */
  let dr = targetRotY - rotY;
  while (dr > Math.PI) dr -= Math.PI * 2;
  while (dr < -Math.PI) dr += Math.PI * 2;
  rotY += dr * Math.min(1, dt * 12);
  avatar.root.position.set(pos.x, playerY, pos.z);
  avatar.root.rotation.y = rotY;

  /* 찬양 중 음표 파티클 */
  if (avatar.getState() === 'praise' && tSec - lastNoteAt > 0.42) { lastNoteAt = tSec; spawnNotes({ x: pos.x, y: playerY + 0.2, z: pos.z }, 2); }

  /* 상호작용 프롬프트 스캔 */
  promptScanT -= dt;
  if (promptScanT <= 0) {
    promptScanT = 0.12;
    const p = findPrompt();
    const newType = p ? p.type : null;
    if (newType !== promptType) { promptType = newType; refreshPromptUI(); }
  }

  /* NPC 업데이트 */
  for (const n of npcs) {
    if (n.def.state === 'sit') n.a.update(dt, tSec, 0, { seatDrop: -0.33 });
    else n.a.update(dt, tSec, 0);
  }
  /* 목사님 말풍선 (설교 순환) */
  {
    const idx = Math.floor(tSec / 7.5) % SERMONS.length;
    if (idx !== lastPastorIdx) {
      lastPastorIdx = idx;
      const line = SERMONS[idx];
      $('pastorBubbleText').textContent = getLocale() === 'en' ? line.en : line.ko;
    }
    const pb = $('pastorBubble');
    const near = pos.z < -9 && pos.z > -84 && Math.abs(pos.x) < 20;
    pb.hidden = !near;
    if (near) {
      _v2.set(0, P.h + 2.85 + Math.sin(tSec * 1.4) * 0.03, -70.95);
      projectBubble(pb, _v2, 46);
    }
  }
  /* 내 말풍선 / 이름표 */
  {
    const pb = $('playerBubble');
    if (performance.now() > bubbleUntil) pb.hidden = true; else pb.hidden = false;
    if (!pb.hidden) {
      _v2.set(pos.x, playerY + 2.62, pos.z);
      projectBubble(pb, _v2, 40);
    }
  }
  /* NPC 이름표 */
  for (const n of npcs) {
    if (!n.labelEl) continue;
    const nx = n.a.root.position.x, ny = n.a.root.position.y + (n.def.state === 'sit' ? 2.0 : 2.45) * (n.def.sc || 1), nz = n.a.root.position.z;
    const d2 = (nx - pos.x) ** 2 + (nz - pos.z) ** 2;
    if (d2 > 26 * 26) { n.labelEl.classList.add('is-hidden'); continue; }
    _v2.set(nx, ny, nz).project(camera);
    if (_v2.z > 1 || _v2.z < -1) { n.labelEl.classList.add('is-hidden'); continue; }
    const x = (_v2.x * 0.5 + 0.5) * window.innerWidth, y = (-_v2.y * 0.5 + 0.5) * window.innerHeight;
    n.labelEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    n.labelEl.classList.remove('is-hidden');
    n.labelEl.style.opacity = String(clamp(1.15 - Math.sqrt(d2) / 26, 0.25, 1));
  }

  world.update(dt, tSec);
  updateFx(dt);
  updateCamera(dt);

  renderer.render(scene, camera);

  /* 저사양 자동 화질 조정 (6초 뒤 평균 fps < 18 → 해상도·그림자 낮춤) */
  if (!window.__holdQuality && !tuned && elapsed > 6) {
    if (fpsAvg < 18) {
      renderer.setPixelRatio(1); resize();
      renderer.shadowMap.enabled = false;
      scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
      if (window.__church) window.__church.lowQuality = true;
    }
    tuned = true;
  }
}
let tuned = false;
function projectBubble(el, worldPos, maxDist) {
  const d2 = (worldPos.x - pos.x) ** 2 + (worldPos.z - pos.z) ** 2;
  if (d2 > maxDist * maxDist) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; return; }
  _v2.copy(worldPos).project(camera);
  if (_v2.z > 1 || _v2.z < -1) { el.style.opacity = '0'; return; }
  const x = (_v2.x * 0.5 + 0.5) * window.innerWidth, y = (-_v2.y * 0.5 + 0.5) * window.innerHeight;
  el.style.opacity = '1';
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

/* ─────────── 부트 ─────────── */
function boot() {
  detectLocale();
  document.documentElement.lang = getLocale();
  /* 저장된 설정 복원 */
  Sfx.setVolume(save.volume);
  Sfx.setEnabled(true);
  if (!Sfx.isEnabled()) Sfx.setEnabled(true);
  const unlockOnce = () => { Sfx.unlock(); };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  try { const tm = localStorage.getItem(STORAGE_KEYS.time); if (tm) world.setTimePreset(tm); } catch (e) {}
  document.querySelectorAll('#timeToggle .seg-btn').forEach((b) => b.classList.toggle('is-on', b.dataset.time === world.getTimePreset()));
  if (world.applyTimeInstant) world.applyTimeInstant();

  restoreCandles();
  renderHUD();
  refreshLocaleUI();
  onLocaleChange(() => refreshLocaleUI());

  /* 시작 위치·방향 */
  pos.x = LAYOUT.spawn.x; pos.z = LAYOUT.spawn.z;
  playerY = world.heightAt(pos.x, pos.z);
  rotY = targetRotY = Math.PI; /* 교회(-Z) 바라봄 */
  camYaw = 0; camPitch = 0.24; camDist = 10;
  smoothTarget.set(pos.x, 1.6, pos.z);
  camPos.set(0, 5.0, pos.z + 9.2);
  avatar.root.position.set(pos.x, 0, pos.z);
  avatar.root.rotation.y = rotY;

  requestAnimationFrame((ms) => { lastT = ms; requestAnimationFrame(loop); });

  /* 스플래시 숨기고 시작 */
  setTimeout(() => {
    const sp = $('splash');
    sp.classList.add('is-hide');
    $('hud').hidden = false;
    setTimeout(() => { sp.hidden = true; }, 700);
    started = true;
    toast(t('toast.welcome'), 3000);
    setTimeout(() => { if (!modalStack.length) toast(t('toast.firstHint'), 3600); }, 3600);
  }, 550);
}

function teleportSnap() {
  const cp = Math.cos(camPitch);
  let cx = pos.x + Math.sin(camYaw) * cp * camDist;
  let cz = pos.z + Math.cos(camYaw) * cp * camDist;
  let cy = (playerY + (currentSit ? 1.25 : 1.6)) + Math.sin(camPitch) * camDist + 0.6;
  if (insideNave(pos.x, pos.z)) {
    cx = clamp(cx, -18.0, 18.0); cz = clamp(cz, -83.4, -10.45); cy = clamp(cy, 0.9, 28.6);
  } else if (insideTower(pos.x, pos.z)) {
    cx = clamp(cx, -5.55, 5.55); cz = clamp(cz, -10.6, 1.2); cy = clamp(cy, 0.9, 36.0);
  } else {
    cx = clamp(cx, -43.5, 43.5); cz = clamp(cz, 1.9, 65.4); cy = clamp(cy, 0.85, 60);
  }
  smoothTarget.set(pos.x, playerY + (currentSit ? 1.25 : 1.6), pos.z);
  camPos.set(cx, cy, cz);
  camera.position.copy(camPos);
  camera.lookAt(smoothTarget.x, smoothTarget.y + (insideNave(pos.x, pos.z) ? 1.0 : 0.45), smoothTarget.z);
}

boot();

/* ─────────── 검증 · 테스트 훅 ─────────── */
window.__church = {
  get ready() { return started; },
  lowQuality: false,
  ctxLost() { try { return renderer.getContext().isContextLost(); } catch (e) { return true; } },
  scene, camera, renderer, world, avatar,
  errors,
  state() {
    return {
      x: +pos.x.toFixed(2), y: +playerY.toFixed(2), z: +pos.z.toFixed(2), rotY: +rotY.toFixed(2),
      avatarState: avatar.getState(), time: world.getResolvedTime(), timePreset: world.getTimePreset(),
      blessing: save.blessing, prayToday: save.prayCount, sitting: !!currentSit, prompt: promptType,
      seat: currentSit ? { id: currentSit.seatId, isBench: currentSit.isBench } : null,
      locale: getLocale(), candles: save.candles.length, offerings: save.offerings.length,
      look: { ...save.look }, audio: Sfx.debug(), fps: Math.round(fpsAvg),
      cam: { yaw: +camYaw.toFixed(2), pitch: +camPitch.toFixed(2), dist: +camDist.toFixed(1), x: +camera.position.x.toFixed(1), y: +camera.position.y.toFixed(1), z: +camera.position.z.toFixed(1) },
      modal: modalStack[modalStack.length - 1] || null,
      meshes: (() => { let n = 0; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) n++; }); return n; })()
    };
  },
  teleport(x, z, yaw) {
    if (currentSit) standIfSitting();
    pos.x = x; pos.z = z; playerY = world.heightAt(x, z);
    if (yaw !== undefined) { rotY = targetRotY = yaw; camYaw = yaw; }
    smoothTarget.set(x, playerY + 1.6, z);
    avatar.root.position.set(x, playerY, z);
    promptScanT = 0;
    teleportSnap();
  },
  setCam(yaw, pitch, dist) {
    if (yaw !== undefined) camYaw = yaw;
    if (pitch !== undefined) camPitch = pitch;
    if (dist !== undefined) camDist = dist;
    camUserDraggedAt = performance.now();
    teleportSnap();
  },
  setTime(p) { setTimeMode(p); },
  pause(flag) { paused = !!flag; },
  renderOnce() { try { world.update(0.016, elapsed); updateCamera(0.016); renderer.render(scene, camera); } catch (e) {} },
  action(name) {
    if (name === 'pray') actPray();
    else if (name === 'praise') actPraise();
    else if (name === 'amen') actAmen();
    else if (name === 'candle') openCandleModal();
    else if (name === 'offering') openOfferingModal();
    else if (name === 'verse') drawVerse(true);
    else if (name === 'bell') { promptType = 'bell'; execPrompt('bell'); }
    else if (name === 'stand') { standIfSitting(); }
  },
  closeModal(id) { closeModal(id); if (id === 'verseModal') world.hideVerseCard(); },
  openModal(id) { openModal(id); },
  setLocale(l) { setLocale(l); },
  toggleLocale() { toggleLocale(); },
  hasPromptText() { return $('prompt').hidden ? '' : $('prompt').textContent; },
  seats() {
    const seated = npcs.filter((n) => n.def.state === 'sit' && n.def.seatId).map((n) => ({ id: n.def.seatId, name: n.def.ko, x: +n.a.root.position.x.toFixed(2), z: +n.a.root.position.z.toFixed(2) }));
    const ids = seated.map((s) => s.id);
    return {
      grid: world.pewSeats.length, anchors: world.seatAnchors.length, standFixes: (world.standFixes || []).length,
      npc: seated, npcUniqueId: new Set(ids).size === ids.length,
      npcUniqueX: new Set(seated.map((s) => s.x)).size === seated.length,
      npcRowMax: Math.max(...[...new Set(seated.map((s) => s.z))].map((z) => seated.filter((s) => s.z === z).length)),
      occupiedIds: [...npcSeatIds, ...remoteSeats.keys()],
      player: currentSit ? { id: currentSit.seatId, x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), isBench: currentSit.isBench } : null
    };
  },
  chatSend(text) { if (chat) chat.send(text, save.name || 'Tester'); },
  chatMessages() { return chat ? chat.messages.length : 0; },
  decoState() { return { tab: decoTab, options: document.querySelectorAll('#decoGrid .deco-opt').length, tabs: document.querySelectorAll('#decoTabs .deco-tab').length }; }
};

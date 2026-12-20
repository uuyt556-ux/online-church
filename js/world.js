/* ============================================================
   모두의메타교회 (Everyone’s Meta Church) v1.0.4 — 3D 월드
   대성전급 교회(첨탑 약 65m · 본당 38m×74m · 천장 31m)와 정원,
   중앙 십자가 성소(백대리석 단상 · 금빛 십자가 · 빛기둥 · 후광 ·
   스테인드글라스 · 파이프 오르간 · 샹들리에 · 성가대 · 그랜드피아노)
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';
import { ANGEL_PTS, ANGEL_TRIS, ANGEL_EDGE } from './angel-shape.js?v=1.0.4';

export const LAYOUT = {
  garden: { xMin: -40, xMax: 40, zMin: 3.0, zMax: 64.6 },
  passage: { xMin: -2.2, xMax: 2.2, zMin: -10.4, zMax: 3.2 },
  nave: { xMin: -17.5, xMax: 17.5, zMin: -82.4, zMax: -10.2 },
  platform: { xMin: -12.2, xMax: 12.2, zFront: -62.5, stepD: 1.15, stepH: 0.28, h: 1.12, topZ: -65.95 },
  spawn: { x: 0, z: 55 },
  bellPoint: { x: 0, z: 4.4, r: 4.8 },
  candlePoint: { x: -15.0, z: -57.5, r: 3.4 },
  offeringPoint: { x: 10.8, z: -14.5, r: 3.4 },
  versePoint: { x: 20.6, z: 35.4, r: 3.1 },
  fountain: { x: 0, z: 26, r: 5.3 },
  bounds: { x: 40, zMin: 3.0, zMax: 64.6 }
};

const TOWER = { x0: -6, x1: 6, z0: -10, z1: 1.5, h: 38 };
const NAVE = { x0: -18.8, x1: 18.8, z0: -84, z1: -10, wallH: 17, ridgeH: 31, floorX: 18.4 };
const PEW_ROWS = 13, PEW_Z0 = -20, PEW_DZ = 2.5;
const PEW_BLOCKS = [
  { cx: -6.8, w: 5.4, side: -1, block: 0 },
  { cx: 6.8, w: 5.4, side: 1, block: 0 },
  { cx: -13.6, w: 4.4, side: -1, block: 1 },
  { cx: 13.6, w: 4.4, side: 1, block: 1 }
];
/* v1.0.4 — 자리별 좌석 그리드: 블록0(5.4m) 6자리 · 블록1(4.4m) 5자리, 간격 0.8m → 한 줄 22자리 × 13줄 = 286자리 */
const PEW_PITCH = 0.8, PEW_COLS = [6, 5];
/* 일어서기 좌표(통로 한가운데): 중앙 레드카펫 · 블록 사이 · 측면 통로 — v1.0.3에서 안전(충돌 박스 밖) 검증됨 */
const AISLE_X = [3.05, 10.45, 16.8];
const CANDLE_SLOTS = 15;

/* ── 작은 유틸 ── */
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  return tex;
}
function stdMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, ...extra });
}
function mesh(geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast !== undefined ? opts.cast : false;
  m.receiveShadow = opts.recv !== undefined ? opts.recv : true;
  if (opts.parent) opts.parent.add(m);
  return m;
}
function Box(w, h, d, mat, x, y, z, opts = {}) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, opts);
}
function Cyl(rt, rb, h, seg, mat, x, y, z, opts = {}) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, opts);
}

/* ── 텍스처 생성 ── */
function makeTextures() {
  const T = {};

  T.grass = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6da34d'; g.fillRect(0, 0, w, h);
    const r = mulberry(7);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h;
      const shade = Math.floor(86 + r() * 66);
      g.strokeStyle = `rgba(${Math.floor(shade * 0.55)}, ${shade + 52}, ${Math.floor(shade * 0.42)}, ${0.25 + r() * 0.35})`;
      g.lineWidth = 1 + r() * 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 5); g.stroke();
    }
  }, [42, 42]);

  T.path = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cfc4ae'; g.fillRect(0, 0, w, h);
    const r = mulberry(11);
    const rows = 4, cols = 4;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const x = (j + (i % 2 ? 0.5 : 0)) * (w / cols) % w, y = i * (h / rows);
      const cw = w / cols, chh = h / rows;
      const tone = Math.floor(196 + r() * 30);
      g.fillStyle = `rgb(${tone}, ${tone - 8}, ${tone - 26})`;
      g.fillRect(x + 3, y + 3, cw - 6, chh - 6);
      if (x + cw > w) g.fillRect(x - w + 3, y + 3, cw - 6, chh - 6);
      g.fillStyle = 'rgba(120,104,84,0.55)';
      g.fillRect(x, y, 3, chh);
    }
  }, [2, 22]);

  T.plaza = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9d0bd'; g.fillRect(0, 0, w, h);
    const r = mulberry(23);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const cw = w / 6, chh = h / 6;
      const t = Math.floor(190 + r() * 36);
      g.fillStyle = `rgb(${t}, ${t - 10}, ${t - 26})`;
      g.fillRect(j * cw + 2, i * chh + 2, cw - 4, chh - 4);
    }
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 3;
    g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, w * 0.16, 0, Math.PI * 2); g.stroke();
  }, [5, 5]);

  T.marble = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, w, h);
    const r = mulberry(31);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(160,168,178,${0.1 + r() * 0.22})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      let x = r() * w, y = r() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (r() - 0.4) * 70; y += (r() - 0.3) * 50; g.lineTo(x, y); }
      g.stroke();
    }
  }, [2, 2]);

  T.marbleFloor = T.marble.clone(); T.marbleFloor.needsUpdate = true;
  T.marbleFloor.wrapS = T.marbleFloor.wrapT = THREE.RepeatWrapping; T.marbleFloor.repeat.set(6, 10);

  T.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c8935e'; g.fillRect(0, 0, w, h);
    const r = mulberry(41);
    for (let i = 0; i < 16; i++) {
      const y = i * (h / 16);
      const t = 172 + Math.floor(r() * 44);
      g.fillStyle = `rgb(${t}, ${Math.floor(t * 0.72)}, ${Math.floor(t * 0.45)})`;
      g.fillRect(0, y + 1, w, h / 16 - 2);
      g.fillStyle = 'rgba(90,56,28,0.4)';
      g.fillRect(0, y, w, 2);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = 'rgba(110,74,40,0.28)';
        g.fillRect((k * 97 + i * 31) % w, y + 4, 70, 1.5);
      }
    }
  }, [1, 1]);

  T.woodFloor = T.wood.clone(); T.woodFloor.needsUpdate = true;
  T.woodFloor.wrapS = T.woodFloor.wrapT = THREE.RepeatWrapping; T.woodFloor.repeat.set(7, 26);

  T.ceilingWood = T.wood.clone(); T.ceilingWood.needsUpdate = true;
  T.ceilingWood.wrapS = T.ceilingWood.wrapT = THREE.RepeatWrapping; T.ceilingWood.repeat.set(4, 14);
  T.ceilingWood.colorSpace = THREE.SRGBColorSpace;

  T.carpet = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#8f1c22'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6f1218'; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h);
    g.fillStyle = '#e0b84f'; g.fillRect(10, 0, 4, h); g.fillRect(w - 14, 0, 4, h);
    g.strokeStyle = 'rgba(224,184,79,0.35)'; g.lineWidth = 2;
    for (let y = 20; y < h; y += 44) {
      g.beginPath(); g.moveTo(w / 2, y - 12); g.lineTo(w / 2 + 18, y); g.lineTo(w / 2, y + 12); g.lineTo(w / 2 - 18, y); g.closePath(); g.stroke();
    }
  }, [1, 16]);

  T.glow = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,244,210,1)');
    gr.addColorStop(0.35, 'rgba(255,220,140,0.55)');
    gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  T.drop = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(240,250,255,1)');
    gr.addColorStop(0.45, 'rgba(190,230,255,0.85)');
    gr.addColorStop(1, 'rgba(160,215,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  T.halo = canvasTex(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    gr.addColorStop(0, 'rgba(255,246,214,0.98)');
    gr.addColorStop(0.28, 'rgba(255,224,140,0.78)');
    gr.addColorStop(0.6, 'rgba(255,196,90,0.32)');
    gr.addColorStop(1, 'rgba(255,180,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    /* 후광 광선 */
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 24; i++) {
      g.rotate(Math.PI / 12);
      const lg = g.createLinearGradient(0, 0, w * 0.48, 0);
      lg.addColorStop(0, 'rgba(255,240,190,0.5)');
      lg.addColorStop(1, 'rgba(255,220,120,0)');
      g.fillStyle = lg;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.48, -w * 0.035); g.lineTo(w * 0.48, w * 0.035); g.closePath(); g.fill();
    }
    g.restore();
    /* 밝은 중심 원 */
    const g2 = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.3);
    g2.addColorStop(0, 'rgba(255,252,236,0.95)'); g2.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = g2; g.beginPath(); g.arc(cx, cy, w * 0.3, 0, Math.PI * 2); g.fill();
  });

  T.shaft = canvasTex(128, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    /* uv.y=0(아래)=창문 쪽 밝게 → uv.y=1(위)=멀어질수록 0 */
    gr.addColorStop(0, 'rgba(255,246,220,0)');
    gr.addColorStop(0.72, 'rgba(255,240,200,0.34)');
    gr.addColorStop(0.94, 'rgba(255,244,214,0.6)');
    gr.addColorStop(1, 'rgba(255,248,230,0.66)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    /* 가로 방향 부드러운 가장자리 */
    const gh = g.createLinearGradient(0, 0, w, 0);
    gh.addColorStop(0, 'rgba(0,0,0,1)');
    gh.addColorStop(0.25, 'rgba(0,0,0,0)');
    gh.addColorStop(0.75, 'rgba(0,0,0,0)');
    gh.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = gh; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    /* 희미한 빛줄기 결 */
    for (let i = 0; i < 5; i++) {
      g.fillStyle = 'rgba(255,248,226,0.10)';
      g.fillRect(w * (0.2 + i * 0.14), 0, 4, h);
    }
  });

  /* 스테인드글라스 — 창마다 색 팔레트를 달리해 다채롭게 */
  function lancet(seed, palette, w = 320, h = 720) {
    return canvasTex(w, h, (g) => {
      g.clearRect(0, 0, w, h);
      const R = w / 2;
      function path() {
        g.beginPath();
        g.moveTo(0, h); g.lineTo(0, R); g.arc(R, R, R, Math.PI, 0); g.lineTo(w, h); g.closePath();
      }
      g.save(); path(); g.clip();
      const rnd = mulberry(seed);
      /* 바탕 */
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, palette[0]); bg.addColorStop(0.45, palette[1]); bg.addColorStop(1, palette[2]);
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      /* 다이아몬드 모자이크 */
      const cw = w / 4, chh = h / 14;
      g.lineWidth = 2.4; g.strokeStyle = 'rgba(26,20,16,0.82)';
      for (let r = 0; r < 15; r++) for (let c = 0; c < 5; c++) {
        const x = c * cw - cw / 2, y = r * chh;
        const col = palette[3 + Math.floor(rnd() * (palette.length - 3))];
        g.fillStyle = col; g.globalAlpha = 0.72 + rnd() * 0.22;
        g.beginPath(); g.moveTo(x + cw / 2, y + 1); g.lineTo(x + cw - 1, y + chh / 2); g.lineTo(x + cw / 2, y + chh - 1); g.lineTo(x + 1, y + chh / 2); g.closePath(); g.fill(); g.stroke();
      }
      g.globalAlpha = 1;
      /* 중앙 황금 십자가 */
      const cx = w / 2, cyT = h * 0.42;
      g.shadowColor = 'rgba(255,230,150,0.9)'; g.shadowBlur = 26;
      g.fillStyle = '#ffe9a6';
      g.fillRect(cx - w * 0.045, cyT - h * 0.16, w * 0.09, h * 0.32);
      g.fillRect(cx - w * 0.14, cyT - h * 0.09, w * 0.28, h * 0.085);
      g.shadowBlur = 0;
      /* 상단 원형 메달리온 */
      g.fillStyle = 'rgba(255,248,220,0.85)';
      g.beginPath(); g.arc(cx, R * 0.92, R * 0.36, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(26,20,16,0.8)'; g.lineWidth = 3; g.stroke();
      /* 세로 기둥 창살 */
      g.fillStyle = 'rgba(24,18,14,0.85)';
      g.fillRect(cx - 3, 0, 6, h);
      g.restore();
      /* 바깥 테두리 */
      g.lineWidth = w * 0.055; g.strokeStyle = '#33261d'; path(); g.stroke();
      g.lineWidth = w * 0.018; g.strokeStyle = '#d9b25a'; path(); g.stroke();
    });
  }

  const palA = ['#1e3a8a', '#2563eb', '#7c3aed', '#f59e0b', '#ef4444', '#22c55e', '#e0f2fe', '#fde68a', '#fb7185', '#60a5fa'];
  const palB = ['#0e7490', '#0369a1', '#6d28d9', '#f97316', '#dc2626', '#16a34a', '#fef3c7', '#fbbf24', '#f472b6', '#38bdf8'];
  const palC = ['#4c1d95', '#7e22ce', '#be185d', '#f59e0b', '#e11d48', '#059669', '#fff7ed', '#fcd34d', '#a78bfa', '#67e8f9'];
  const palD = ['#1e40af', '#0284c7', '#0f766e', '#ca8a04', '#b91c1c', '#15803d', '#fef9c3', '#fdba74', '#e879f9', '#7dd3fc'];
  T.glass = [
    lancet(101, palA), lancet(202, palB), lancet(303, palC), lancet(404, palD),
    lancet(505, palB), lancet(606, palA), lancet(707, palC), lancet(808, palD)
  ];
  T.glassGrand = [
    canvasTex(512, 1024, (g, w, h) => {
      const R = w / 2;
      function path() { g.beginPath(); g.moveTo(0, h); g.lineTo(0, R); g.arc(R, R, R, Math.PI, 0); g.lineTo(w, h); g.closePath(); }
      const pal = palC, pal2 = palA;
      g.save(); path(); g.clip();
      const rnd = mulberry(909);
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#5b21b6'); bg.addColorStop(0.45, '#1d4ed8'); bg.addColorStop(1, '#0e7490');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const cw = w / 6, chh = h / 18;
      g.lineWidth = 2.6; g.strokeStyle = 'rgba(24,18,14,0.85)';
      for (let r = 0; r < 19; r++) for (let c = 0; c < 7; c++) {
        const x = c * cw - cw / 2, y = r * chh;
        const col = (r + c) % 3 === 0 ? pal[3 + Math.floor(rnd() * 6)] : pal2[3 + Math.floor(rnd() * 6)];
        g.fillStyle = col; g.globalAlpha = 0.74 + rnd() * 0.2;
        g.beginPath(); g.moveTo(x + cw / 2, y + 1); g.lineTo(x + cw - 1, y + chh / 2); g.lineTo(x + cw / 2, y + chh - 1); g.lineTo(x + 1, y + chh / 2); g.closePath(); g.fill(); g.stroke();
      }
      g.globalAlpha = 1;
      /* 큰 십자가 + 빛 동심원 */
      const cx = w / 2, cyT = h * 0.44;
      g.strokeStyle = 'rgba(255,236,170,0.55)'; g.lineWidth = 5;
      for (const rr of [0.3, 0.4, 0.5]) { g.beginPath(); g.arc(cx, cyT, w * rr, 0, Math.PI * 2); g.stroke(); }
      g.shadowColor = 'rgba(255,232,160,0.95)'; g.shadowBlur = 34;
      g.fillStyle = '#fff0b8';
      g.fillRect(cx - w * 0.045, cyT - h * 0.2, w * 0.09, h * 0.4);
      g.fillRect(cx - w * 0.16, cyT - h * 0.11, w * 0.32, h * 0.08);
      g.shadowBlur = 0;
      /* 상단 원형 */
      g.fillStyle = 'rgba(255,248,220,0.9)'; g.beginPath(); g.arc(cx, R * 0.9, R * 0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#201812'; g.lineWidth = 4; g.stroke();
      /* 창살 */
      g.fillStyle = 'rgba(24,18,14,0.85)';
      g.fillRect(cx - 4, 0, 8, h);
      g.fillRect(cx - w * 0.25 - 3, R * 0.5, 6, h); g.fillRect(cx + w * 0.25 - 3, R * 0.5, 6, h);
      g.restore();
      g.lineWidth = w * 0.045; g.strokeStyle = '#33261d'; path(); g.stroke();
      g.lineWidth = w * 0.014; g.strokeStyle = '#e0b84f'; path(); g.stroke();
    }),
    canvasTex(512, 1024, (g, w, h) => {
      const R = w / 2;
      function path() { g.beginPath(); g.moveTo(0, h); g.lineTo(0, R); g.arc(R, R, R, Math.PI, 0); g.lineTo(w, h); g.closePath(); }
      const pal = palD;
      g.save(); path(); g.clip();
      const rnd = mulberry(1212);
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#b91c1c'); bg.addColorStop(0.45, '#7e22ce'); bg.addColorStop(1, '#1e40af');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const cw = w / 6, chh = h / 18;
      g.lineWidth = 2.6; g.strokeStyle = 'rgba(24,18,14,0.85)';
      for (let r = 0; r < 19; r++) for (let c = 0; c < 7; c++) {
        const x = c * cw - cw / 2, y = r * chh;
        const col = pal[3 + Math.floor(rnd() * (pal.length - 3))];
        g.fillStyle = col; g.globalAlpha = 0.74 + rnd() * 0.2;
        g.beginPath(); g.moveTo(x + cw / 2, y + 1); g.lineTo(x + cw - 1, y + chh / 2); g.lineTo(x + cw / 2, y + chh - 1); g.lineTo(x + 1, y + chh / 2); g.closePath(); g.fill(); g.stroke();
      }
      g.globalAlpha = 1;
      const cx = w / 2, cyT = h * 0.44;
      /* 비둘기 + 광선 */
      g.shadowColor = 'rgba(255,240,190,0.95)'; g.shadowBlur = 30;
      g.fillStyle = '#fff6da';
      g.beginPath(); g.ellipse(cx, cyT, w * 0.16, h * 0.09, -0.25, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(cx - w * 0.02, cyT); g.quadraticCurveTo(cx - w * 0.28, cyT - h * 0.16, cx - w * 0.3, cyT - h * 0.02); g.quadraticCurveTo(cx - w * 0.14, cyT - h * 0.05, cx, cyT + h * 0.02); g.fill();
      g.beginPath(); g.moveTo(cx + w * 0.02, cyT); g.quadraticCurveTo(cx + w * 0.2, cyT - h * 0.18, cx + w * 0.3, cyT - h * 0.08); g.quadraticCurveTo(cx + w * 0.16, cyT - h * 0.06, cx, cyT + h * 0.02); g.fill();
      g.beginPath(); g.arc(cx + w * 0.14, cyT - h * 0.06, w * 0.045, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      for (let i = 0; i < 12; i++) {
        g.save(); g.translate(cx, cyT); g.rotate((i / 12) * Math.PI * 2 + 0.2);
        g.fillStyle = 'rgba(255,240,190,0.35)';
        g.beginPath(); g.moveTo(w * 0.12, 0); g.lineTo(w * 0.52, -w * 0.03); g.lineTo(w * 0.52, w * 0.03); g.closePath(); g.fill();
        g.restore();
      }
      g.fillStyle = 'rgba(255,248,220,0.9)'; g.beginPath(); g.arc(cx, R * 0.9, R * 0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#201812'; g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(24,18,14,0.85)';
      g.fillRect(cx - 4, 0, 8, h);
      g.restore();
      g.lineWidth = w * 0.045; g.strokeStyle = '#33261d'; path(); g.stroke();
      g.lineWidth = w * 0.014; g.strokeStyle = '#e0b84f'; path(); g.stroke();
    })
  ];

  T.rose = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = w * 0.5;
    g.save(); g.beginPath(); g.arc(cx, cy, R - 2, 0, Math.PI * 2); g.clip();
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, '#fff3c4'); bg.addColorStop(0.25, '#f59e0b'); bg.addColorStop(0.55, '#7e22ce'); bg.addColorStop(1, '#1e3a8a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(24,18,14,0.85)'; g.lineWidth = 5;
    for (let ring = 1; ring <= 3; ring++) {
      const rr = R * (ring / 3.4);
      g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke();
      const petals = 12 + ring * 4;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + ring * 0.2;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        const cols = ['#fde68a', '#ef4444', '#38bdf8', '#fb7185', '#a7f3d0', '#fbbf24', '#c084fc'];
        g.fillStyle = cols[(i + ring) % cols.length];
        g.globalAlpha = 0.82;
        g.beginPath(); g.arc(x, y, R * 0.085, 0, Math.PI * 2); g.fill();
        g.stroke();
        g.lineWidth = 3;
      }
      g.lineWidth = 5;
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(24,18,14,0.85)'; g.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
    }
    g.fillStyle = '#fff7d6'; g.shadowColor = '#ffe9a6'; g.shadowBlur = 22;
    g.beginPath(); g.arc(cx, cy, R * 0.16, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#f59e0b';
    g.fillRect(cx - R * 0.03, cy - R * 0.11, R * 0.06, R * 0.22);
    g.fillRect(cx - R * 0.085, cy - R * 0.05, R * 0.17, R * 0.05);
    g.restore();
    g.lineWidth = R * 0.09; g.strokeStyle = '#33261d'; g.beginPath(); g.arc(cx, cy, R - R * 0.04, 0, Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.02; g.strokeStyle = '#e0b84f'; g.beginPath(); g.arc(cx, cy, R - R * 0.07, 0, Math.PI * 2); g.stroke();
  });

  /* 본당 입구 뒷벽 대형 장미창 (로즈 윈도우) — 12꽃잎 고딕 스테인드글라스 (v1.0.1) */
  T.roseNave = canvasTex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = w * 0.5 - 6;
    const rnd = mulberry(3141);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    /* 바탕: 중심 황금빛 → 자보 보라 → 코발트 블루 */
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, '#fff3c4'); bg.addColorStop(0.22, '#fbbf24'); bg.addColorStop(0.46, '#7c3aed'); bg.addColorStop(0.74, '#2563eb'); bg.addColorStop(1, '#1e3a8a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const jewel = ['#ef4444', '#f97316', '#fbbf24', '#fde28a', '#34d399', '#2dd4bf', '#38bdf8', '#6366f1', '#a855f7', '#ec4899', '#fb7185', '#f8fafc'];
    const pick = () => jewel[Math.floor(rnd() * jewel.length)];
    /* 12꽃잎 — 중간 고리 (r 0.30R ~ 0.72R) */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.save(); g.translate(cx, cy); g.rotate(a);
      g.beginPath();
      g.moveTo(R * 0.30, 0);
      g.quadraticCurveTo(R * 0.52, -R * 0.2, R * 0.72, -R * 0.09);
      g.quadraticCurveTo(R * 0.8, 0, R * 0.72, R * 0.09);
      g.quadraticCurveTo(R * 0.52, R * 0.2, R * 0.30, 0);
      g.closePath();
      const pg = g.createLinearGradient(R * 0.3, 0, R * 0.78, 0);
      pg.addColorStop(0, pick()); pg.addColorStop(0.55, pick()); pg.addColorStop(1, pick());
      g.fillStyle = pg; g.fill();
      g.lineWidth = 9; g.strokeStyle = 'rgba(22,16,12,0.88)'; g.stroke();
      /* 꽃잎 안쪽 작은 다이아몬드 */
      g.beginPath(); g.moveTo(R * 0.40, 0); g.lineTo(R * 0.54, -R * 0.062); g.lineTo(R * 0.66, 0); g.lineTo(R * 0.54, R * 0.062); g.closePath();
      g.fillStyle = pick(); g.globalAlpha = 0.9; g.fill(); g.stroke(); g.globalAlpha = 1;
      g.restore();
    }
    /* 바깥 고리 — 24개 둥근 메달리온 */
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * Math.PI * 2;
      const rr = R * 0.855;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      g.beginPath(); g.arc(x, y, R * 0.085, 0, Math.PI * 2);
      g.fillStyle = pick(); g.fill();
      g.lineWidth = 7; g.strokeStyle = 'rgba(22,16,12,0.88)'; g.stroke();
      g.beginPath(); g.arc(x, y, R * 0.04, 0, Math.PI * 2); g.fillStyle = 'rgba(255,248,220,0.85)'; g.fill();
    }
    /* 고리 테두리 (트레이서리) */
    g.strokeStyle = 'rgba(22,16,12,0.9)'; g.lineWidth = 14;
    for (const rr of [0.30, 0.745, 0.955]) { g.beginPath(); g.arc(cx, cy, R * rr, 0, Math.PI * 2); g.stroke(); }
    /* 12 방사형 창살 */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.10, cy + Math.sin(a) * R * 0.10); g.lineTo(cx + Math.cos(a) * R * 0.955, cy + Math.sin(a) * R * 0.955);
      g.lineWidth = 12; g.strokeStyle = 'rgba(22,16,12,0.9)'; g.stroke();
    }
    /* 중심 태양 광선 + 금빛 십자가 */
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      g.rotate(Math.PI / 8);
      g.fillStyle = 'rgba(255,246,200,0.55)';
      g.beginPath(); g.moveTo(R * 0.10, -R * 0.028); g.lineTo(R * 0.29, 0); g.lineTo(R * 0.10, R * 0.028); g.closePath(); g.fill();
    }
    g.restore();
    g.beginPath(); g.arc(cx, cy, R * 0.105, 0, Math.PI * 2); g.fillStyle = '#fff7d6'; g.shadowColor = '#ffe9a6'; g.shadowBlur = 46; g.fill(); g.shadowBlur = 0;
    g.lineWidth = 10; g.strokeStyle = '#1a120e'; g.stroke();
    g.fillStyle = '#b45309';
    g.fillRect(cx - R * 0.018, cy - R * 0.08, R * 0.036, R * 0.16);
    g.fillRect(cx - R * 0.058, cy - R * 0.036, R * 0.116, R * 0.036);
    g.restore();
    /* 바깥 테두리 */
    g.lineWidth = R * 0.07; g.strokeStyle = '#2a1d15'; g.beginPath(); g.arc(cx, cy, R - R * 0.02, 0, Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.016; g.strokeStyle = '#e6bd5a'; g.beginPath(); g.arc(cx, cy, R - R * 0.058, 0, Math.PI * 2); g.stroke();
  });

  /* 벽면 성화·말씀 액자 */
  function frameTexture(kind, title, body, seed) {
    return canvasTex(512, 320, (g, w, h) => {
      /* 금빛 액자 */
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#e8c169'); gr.addColorStop(0.5, '#a9761f'); gr.addColorStop(1, '#f0d488');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = kind === 'verse' ? '#fbf3df' : '#dbe9f5';
      g.fillRect(18, 18, w - 36, h - 36);
      g.strokeStyle = 'rgba(120,86,24,0.6)'; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52);
      if (kind === 'verse') {
        g.fillStyle = '#7a1f24';
        g.font = '700 30px "Noto Serif KR", serif';
        g.textAlign = 'center';
        g.fillText(title, w / 2, 78);
        g.fillStyle = '#3a2a1a';
        g.font = '600 30px "Noto Serif KR", "Malgun Gothic", sans-serif';
        const lines = body.split('\n');
        lines.forEach((ln, i) => g.fillText(ln, w / 2, 140 + i * 44));
        /* 작은 십자가 */
        g.fillStyle = '#c9962e'; g.fillRect(w / 2 - 4, h - 70, 8, 34); g.fillRect(w / 2 - 13, h - 60, 26, 8);
      } else {
        /* 성화풍 그림 — 해돋이 언덕과 십자가 */
        const sky = g.createLinearGradient(0, 20, 0, h - 20);
        sky.addColorStop(0, kind === 'dawn' ? '#3b4b8c' : '#6fb7ee');
        sky.addColorStop(0.5, kind === 'dawn' ? '#f59e0b' : '#cde8fb');
        sky.addColorStop(1, '#fde8b8');
        g.fillStyle = sky; g.fillRect(20, 20, w - 40, h - 40);
        const rnd = mulberry(seed);
        /* 빛줄기 */
        g.save(); g.translate(w * 0.62, h * 0.46);
        for (let i = 0; i < 12; i++) {
          g.rotate(Math.PI / 6);
          g.fillStyle = 'rgba(255,240,190,0.28)';
          g.beginPath(); g.moveTo(0, 0); g.lineTo(260, -16); g.lineTo(260, 16); g.closePath(); g.fill();
        }
        g.restore();
        g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(w * 0.62, h * 0.46, 34, 0, Math.PI * 2); g.fill();
        /* 언덕 */
        g.fillStyle = '#5c8a4a'; g.beginPath(); g.moveTo(20, h - 20); g.quadraticCurveTo(w * 0.35, h * 0.58, w - 20, h * 0.72); g.lineTo(w - 20, h - 20); g.closePath(); g.fill();
        g.fillStyle = '#46703a'; g.beginPath(); g.moveTo(20, h - 20); g.quadraticCurveTo(w * 0.28, h * 0.74, w * 0.72, h - 20); g.closePath(); g.fill();
        /* 십자가 실루엣 */
        g.fillStyle = '#3a2a1c';
        g.fillRect(w * 0.36 - 7, h * 0.36, 14, h * 0.36);
        g.fillRect(w * 0.36 - 42, h * 0.45, 84, 14);
        /* 작은 양들 */
        for (let i = 0; i < 7; i++) {
          const x = 80 + rnd() * (w - 160), y = h - 70 - rnd() * 40;
          g.fillStyle = 'rgba(255,252,240,0.9)';
          g.beginPath(); g.ellipse(x, y, 13, 9, 0, 0, Math.PI * 2); g.fill();
        }
      }
    });
  }
  T.frames = [
    frameTexture('verse', '시편 23:1', '여호와는 나의 목자시니\n내게 부족함이 없으리로다', 1),
    frameTexture('paint', '', '', 2),
    frameTexture('verse', '요한복음 8:12', '나는 세상의 빛이니\n나를 따르는 자는\n어둠에 다니지 아니하리라', 3),
    frameTexture('dawn', '', '', 4),
    frameTexture('verse', '시편 119:105', '주의 말씀은 내 발에 등이요\n내 길에 빛이니이다', 5),
    frameTexture('paint', '', '', 6)
  ];

  /* 표지판 텍스처 */
  function signTex(lines, opt = {}) {
    const w = opt.w || 512, h = opt.h || 160;
    return canvasTex(w, h, (g) => {
      const bg = opt.bg || '#3b2a1c';
      const gold = opt.gold || '#e8c169';
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = gold; g.lineWidth = opt.border || 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = opt.ink || '#f8e7bb';
      const n = lines.length;
      lines.forEach((ln, i) => {
        const size = ln.size || Math.floor(h / (n + 0.6) * 0.72);
        g.font = `${ln.weight || 700} ${size}px "Noto Serif KR", "Malgun Gothic", sans-serif`;
        g.fillStyle = ln.color || opt.ink || '#f8e7bb';
        g.fillText(ln.t, w / 2, h * ((i + 0.55) / (n + 0.1)));
      });
    });
  }
  T.signArch = signTex([{ t: '✝ 모두의메타교회 ✝', size: 56 }, { t: 'EVERYONE’S META CHURCH', size: 34, color: '#ffe9a6' }], { w: 1024, h: 200, bg: '#2e1f14' });
  T.signWelcome = signTex([{ t: 'WELCOME · 안내 데스크', size: 50 }], { w: 768, h: 150, bg: '#f6ecd6', ink: '#5b3a1a', gold: '#b98a2e' });
  T.signOffering = signTex([{ t: '감사헌금 · 선교헌금', size: 52 }, { t: 'THANKSGIVING · MISSION', size: 24, weight: 600 }], { w: 640, h: 190 });
  T.signCandle = signTex([{ t: '기도 촛불대', size: 60 }, { t: 'PRAYER CANDLES', size: 28, weight: 600 }], { w: 640, h: 200, bg: '#4a1f1a' });
  T.signVerse = signTex([{ t: '말씀 쉼터', size: 64 }, { t: 'VERSE PAVILION', size: 28, weight: 600 }], { w: 640, h: 200, bg: '#1e4a3a' });
  T.signPulpit = signTex([{ t: '✝', size: 90, color: '#ffe9a6' }], { w: 256, h: 256, bg: '#f6ecd6', gold: '#b98a2e', border: 10 });
  T.signInfo = canvasTex(640, 420, (g, w, h) => {
    g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b98a2e'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#6b3f1a'; g.textAlign = 'center';
    g.font = '700 44px "Noto Serif KR", serif'; g.fillText('모두의메타교회', w / 2, 68);
    g.font = '600 22px sans-serif'; g.fillStyle = '#9a6a2a'; g.fillText('EVERYONE’S META CHURCH · WELCOME', w / 2, 102);
    g.fillStyle = '#3a2a1a'; g.font = '600 25px "Noto Serif KR", sans-serif';
    const lines = ['주일 예배 · 매일 온라인 예배', '오늘의 말씀 · 말씀 쉼터', '기도 촛불 · 감사헌금 · 선교헌금', '성가대 · 파이프 오르간 찬양', '⛪ 모든 이를 환영합니다'];
    lines.forEach((ln, i) => g.fillText(ln, w / 2, 165 + i * 48));
  });
  T.signBoard = canvasTex(768, 512, (g, w, h) => {
    g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a5a20'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#7a1f24'; g.textAlign = 'center';
    g.font = '700 50px "Noto Serif KR", serif'; g.fillText('전도 게시판', w / 2, 82);
    g.font = '600 24px sans-serif'; g.fillStyle = '#8a5a20'; g.fillText('EVANGELISM BOARD · 모두의메타교회', w / 2, 120);
    g.strokeStyle = '#c9a45a'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 140); g.lineTo(w - 60, 140); g.stroke();
    const items = [
      ['📖 오늘의 말씀', '시편 119:105 — 주의 말씀은 내 발에 등이요'],
      ['🙏 기도 촛불', '예배당 기도 촛불대에서 마음을 밝혀 보세요'],
      ['🎵 찬양', '파이프 오르간과 함께하는 성가대 찬양'],
      ['🤍 환영합니다', '누구든지 목마른 자는 값없이 와서 생명수를 받으라']
    ];
    g.textAlign = 'left';
    items.forEach((it, i) => {
      const y = 196 + i * 74;
      g.fillStyle = '#7a1f24'; g.font = '700 27px "Noto Serif KR", sans-serif'; g.fillText(it[0], 66, y);
      g.fillStyle = '#3a2a1a'; g.font = '500 21px "Noto Serif KR", sans-serif'; g.fillText(it[1], 66, y + 30);
    });
    g.fillStyle = '#8a5a20'; g.font = '600 20px sans-serif'; g.textAlign = 'center';
    g.fillText('정원 동쪽 · 말씀 쉼터로 오세요', w / 2, h - 26);
  });
  T.signSteps = signTex([{ t: '예배 안내 →', size: 46 }, { t: '예배당 입구 · 포토 스팟', size: 24, weight: 600 }], { w: 520, h: 170, bg: '#20452f' });

  /* 정문 현판 — 아치 위쪽 전용 (금빛 이중 테두리 · 큰 한글 제목) (v1.0.1) */
  T.signPlaque = canvasTex(1024, 228, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#3a2616'); bg.addColorStop(0.5, '#2a1a10'); bg.addColorStop(1, '#3a2616');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    /* 금빛 이중 테두리 */
    g.strokeStyle = '#e8c169'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.strokeStyle = 'rgba(255,236,170,0.55)'; g.lineWidth = 3; g.strokeRect(22, 22, w - 44, h - 44);
    for (const [x, y] of [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]]) {
      g.fillStyle = '#e8c169'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    /* 본문 — 은은한 발광 */
    g.shadowColor = 'rgba(255,220,130,0.85)'; g.shadowBlur = 18;
    g.fillStyle = '#fff3cf'; g.font = '700 106px "Noto Serif KR", "Nanum Myeongjo", serif';
    g.fillText('모두의메타교회', w / 2, 98);
    g.shadowBlur = 8;
    g.fillStyle = '#ffe9a6'; g.font = '600 40px "Noto Serif KR", sans-serif';
    g.fillText('EVERYONE’S META CHURCH', w / 2, 184);
    g.shadowBlur = 0;
    /* 좌우 십자가 장식 */
    for (const sx of [64, w - 64]) {
      g.fillStyle = '#ffd66b'; g.fillRect(sx - 5, 74, 10, 70); g.fillRect(sx - 24, 96, 48, 10);
    }
  });

  T.envelope = canvasTex(256, 168, (g, w, h) => {
    g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9b25a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.strokeStyle = '#c9a45a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.58); g.lineTo(w, 0); g.stroke();
    g.fillStyle = '#b02a3a'; g.fillRect(w / 2 - 8, h * 0.42, 16, 54); g.fillRect(w / 2 - 25, h * 0.52, 50, 14);
    g.fillStyle = '#8a5a20'; g.font = '700 26px "Noto Serif KR", serif'; g.textAlign = 'center';
    g.fillText('감사 · 선교', w / 2, h - 26);
  });

  T.water = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#3f9fd0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = i * 22 + Math.sin(x * 0.14 + i) * 4;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }, [3, 3]);

  return T;
}

/* ============================================================ */
export function buildWorld(scene) {
  const T = makeTextures();
  const updaters = [];        /* (dt, t) => void */
  const glassMats = [];
  const lampMats = [];
  const lampGlows = [];
  const roseGlows = [];        /* v1.0.1 입구 뒷벽 로즈 윈도우 후광 (시간대별 색·밝기) */
  const lampDrivenGlows = [];  /* v1.0.1 현판·벽부 촛대 후광 (밤에 더 밝게) */
  const roseRayMats = [];      /* v1.0.1 로즈 윈도우 빛줄기 매터리얼 */
  const wallFlames = [];       /* v1.0.1 벽부 촛대 불꽃 일렁임 */
  const bellRings = [];
  const colliders = { circles: [], rects: [] };
  const seatSpots = [];   /* v1.0.4: 통로 앵커(줄마다 좌우 3곳 = 78곳). 예전에는 통로 끝자리 78석 그 자체였다 */
  const seatAnchors = seatSpots;
  const pewSeats = [];    /* v1.0.4: 장의자 모든 자리(286석) — NPC·플레이어 착석 좌표 */
  const benchSpots = [];

  /* ─────────── 기본 매터리얼 ─────────── */
  const M = {
    grass: stdMat(0xffffff, { map: T.grass, roughness: 1 }),
    path: stdMat(0xffffff, { map: T.path, roughness: 0.95 }),
    plaza: stdMat(0xffffff, { map: T.plaza, roughness: 0.92 }),
    marble: stdMat(0xffffff, { map: T.marble, roughness: 0.42, metalness: 0.05 }),
    marbleFloor: stdMat(0xffffff, { map: T.marbleFloor, roughness: 0.35, metalness: 0.05 }),
    ivory: stdMat(0xf3ead8, { roughness: 0.88 }),
    ivoryDark: stdMat(0xd9cdb6, { roughness: 0.9 }),
    stone: stdMat(0xb9b2a4, { roughness: 0.95 }),
    stoneDark: stdMat(0x8b8478, { roughness: 0.95 }),
    slate: stdMat(0x3d4658, { roughness: 0.82 }),
    slateDark: stdMat(0x2c3444, { roughness: 0.85 }),
    wood: stdMat(0xffffff, { map: T.wood, roughness: 0.72 }),
    woodDark: stdMat(0xb98d68, { map: T.wood, roughness: 0.75 }),
    woodLight: stdMat(0xfff0d6, { map: T.wood, roughness: 0.7 }),
    woodFloor: stdMat(0xffffff, { map: T.woodFloor, roughness: 0.62 }),
    ceilingWood: stdMat(0xf0e2cc, { map: T.ceilingWood, roughness: 0.8 }),
    carpet: stdMat(0xffffff, { map: T.carpet, roughness: 0.96 }),
    carpetPlain: stdMat(0x8f1c22, { roughness: 0.96 }),
    gold: stdMat(0xe0b04a, { metalness: 0.85, roughness: 0.28, emissive: 0x4a3208, emissiveIntensity: 0.35 }),
    goldBright: stdMat(0xffd66b, { metalness: 0.7, roughness: 0.22, emissive: 0xffc44a, emissiveIntensity: 0.9 }),
    brass: stdMat(0xb98a3c, { metalness: 0.8, roughness: 0.35 }),
    iron: stdMat(0x23262c, { metalness: 0.6, roughness: 0.5 }),
    glassFlame: new THREE.MeshBasicMaterial({ color: 0xffc861 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    flameCore: new THREE.MeshBasicMaterial({ color: 0xfff6d8 }),
    wax: stdMat(0xf7efdd, { roughness: 0.6 }),
    water: stdMat(0xffffff, { map: T.water, transparent: true, opacity: 0.86, roughness: 0.12, metalness: 0.25, color: 0x8fd3f4 }),
    leaf: stdMat(0x4f8a3d, { roughness: 0.95 }),
    leafDark: stdMat(0x3c6e30, { roughness: 0.95 }),
    leafLight: stdMat(0x6aa84f, { roughness: 0.95 }),
    blossom: stdMat(0xf4a7c0, { roughness: 0.92 }),
    autumn: stdMat(0xd98a3a, { roughness: 0.92 }),
    trunk: stdMat(0x6b4a2e, { roughness: 0.95 }),
    soil: stdMat(0x4a3524, { roughness: 1 }),
    skin: stdMat(0xf7d0b4, { roughness: 0.65 })
  };

  /* 천장·성소 금빛 발광 매터리얼 (시간대에 따라 밝기 조절) */
  const crossMat = new THREE.MeshStandardMaterial({
    color: 0xffd268, metalness: 0.82, roughness: 0.22,
    emissive: 0xffc247, emissiveIntensity: 1.1
  });
  const crossCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe6b0 });
  const limeGlassMats = [];

  /* ─────────── 하늘 · 별 · 해 · 달 ─────────── */
  const skyUniforms = {
    uTop: { value: new THREE.Color(0x3f86dd) },
    uHorizon: { value: new THREE.Color(0xcfe9ff) },
    uSunColor: { value: new THREE.Color(0xfff2d8) },
    uSunDir: { value: new THREE.Vector3(0.42, 0.78, 0.46).normalize() },
    uSun: { value: 1.0 },
    uNight: { value: 0.0 }
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform float uSun; uniform float uNight;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
        if (h < 0.0) col = mix(uHorizon, uHorizon * 0.5, clamp(-h * 5.0, 0.0, 1.0));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * (pow(s, 700.0) * 1.3 + pow(s, 26.0) * 0.22 + pow(s, 6.0) * 0.06) * uSun;
        float cl = noise(d.xz * 4.0 + d.y * 2.0) * noise(d.xz * 9.0 + 3.0);
        col = mix(col, vec3(1.0), smoothstep(0.3, 0.56, cl) * 0.2 * (1.0 - uNight * 0.9) * smoothstep(0.02, 0.25, d.y));
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 16), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  /* 별 */
  const starGeo = new THREE.BufferGeometry();
  {
    const r = mulberry(77);
    const N = 1100;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = r() * Math.PI * 2;
      const v = Math.acos(0.02 + r() * 0.98);
      const R = 410;
      pos[i * 3] = Math.sin(v) * Math.cos(u) * R;
      pos[i * 3 + 1] = Math.cos(v) * R * 0.98 + 8;
      pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * R;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const starMat = new THREE.PointsMaterial({ color: 0xf4f7ff, size: 2.0, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* 해 · 달 스프라이트 */
  function discSprite(inner, outer) {
    const tex = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, inner); gr.addColorStop(0.25, inner); gr.addColorStop(0.55, outer); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    return new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  }
  const sunSprite = new THREE.Sprite(discSprite('rgba(255,252,236,1)', 'rgba(255,214,130,0.45)'));
  sunSprite.scale.set(130, 130, 1);
  scene.add(sunSprite);
  const moonSprite = new THREE.Sprite(discSprite('rgba(233,240,255,1)', 'rgba(150,170,230,0.35)'));
  moonSprite.scale.set(70, 70, 1);
  scene.add(moonSprite);

  /* 조명 */
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x86a862, 0.85);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xfff3e0, 0.45);
  scene.add(ambient);
  const sunLight = new THREE.DirectionalLight(0xfff2d8, 2.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -75; sunLight.shadow.camera.right = 75;
  sunLight.shadow.camera.top = 90; sunLight.shadow.camera.bottom = -90;
  sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 340;
  sunLight.shadow.bias = -0.0006;
  sunLight.target.position.set(0, 0, 10);
  scene.add(sunLight, sunLight.target);

  /* 내부 조명 (샹들리에 · 성소) */
  const intLights = [];
  const intLightDefs = [
    { x: 0, y: 14.5, z: -24, color: 0xffe2b0, i: 210, d: 62 },
    { x: 0, y: 14.5, z: -46, color: 0xffe2b0, i: 240, d: 62 },
    { x: 0, y: 15.5, z: -68, color: 0xffe6b8, i: 240, d: 62 },
    { x: 0, y: 10.0, z: -77, color: 0xffd98a, i: 100, d: 40 }
  ];
  for (const d of intLightDefs) {
    const l = new THREE.PointLight(d.color, d.i, d.d, 2);
    l.position.set(d.x, d.y, d.z);
    scene.add(l);
    intLights.push({ light: l, base: d.i });
  }
  const lampLights = [];
  for (const d of [{ x: -12.5, y: 5.4, z: 26.5 }, { x: 12.5, y: 5.4, z: 26.5 }, { x: 0, y: 5.6, z: 50 }]) {
    const l = new THREE.PointLight(0xffc878, 0, 26, 2);
    l.position.set(d.x, d.y, d.z);
    scene.add(l);
    lampLights.push({ light: l, base: 160 });
  }

  scene.fog = new THREE.Fog(0xd5ecff, 95, 300);

  /* ============================================================
     1. 정원 (야외)
     ============================================================ */
  const garden = new THREE.Group();
  scene.add(garden);

  /* 잔디 바닥 */
  const ground = mesh(new THREE.PlaneGeometry(360, 360), M.grass, 0, 0, 0, { rx: -Math.PI / 2, recv: true, parent: garden });
  ground.receiveShadow = true;

  /* 돌길 (입구 → 분수 광장 → 교회 입구) */
  function pathStrip(x1, z1, x2, z2, width) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const g = new THREE.PlaneGeometry(width, len);
    const tex = T.path.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, width / 2.6), Math.max(1, len / 2.6));
    const m = new THREE.Mesh(g, stdMat(0xffffff, { map: tex, roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(dx, dz);
    m.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
    m.receiveShadow = true;
    garden.add(m);
    return m;
  }
  pathStrip(0, 67, 0, 35.4, 5.4);        /* 입구 아치 → 분수 광장 */
  pathStrip(0, 16.6, 0, 3.6, 5.4);       /* 분수 광장 → 교회 입구 */
  pathStrip(9.4, 26.5, 21.5, 34, 3.0);   /* 광장 → 말씀 쉼터 */
  pathStrip(-9.4, 26.5, -17, 33.5, 3.0); /* 광장 → 서쪽 정원 */

  /* 분수 광장 */
  const plaza = mesh(new THREE.CircleGeometry(9.6, 48), M.plaza, 0, 0.05, LAYOUT.fountain.z, { rx: -Math.PI / 2, parent: garden });
  plaza.receiveShadow = true;
  /* 광장 테두리 돌 */
  const plazaRim = mesh(new THREE.TorusGeometry(9.7, 0.22, 8, 56), M.stone, 0, 0.08, LAYOUT.fountain.z, { rx: Math.PI / 2, parent: garden });
  plazaRim.receiveShadow = true;

  /* 교회 앞 광장 */
  const apron = mesh(new THREE.PlaneGeometry(15, 8.6), M.plaza, 0, 0.018, 7.2, { rx: -Math.PI / 2, parent: garden });
  apron.receiveShadow = true;

  /* ── 중앙 대리석 분수대 ── */
  const fountain = new THREE.Group();
  fountain.position.set(LAYOUT.fountain.x, 0, LAYOUT.fountain.z);
  garden.add(fountain);
  const fR = LAYOUT.fountain.r;
  Cyl(fR, fR + 0.35, 0.92, 40, M.marble, 0, 0.46, 0, { parent: fountain, cast: true });
  Cyl(fR - 0.45, fR - 0.45, 0.1, 36, M.marble, 0, 0.97, 0, { parent: fountain });
  mesh(new THREE.TorusGeometry(fR + 0.05, 0.22, 10, 44), M.marble, 0, 0.95, 0, { rx: Math.PI / 2, parent: fountain, cast: true });
  const water = mesh(new THREE.CircleGeometry(fR - 0.42, 40), M.water, 0, 0.9, 0, { rx: -Math.PI / 2, parent: fountain });
  /* 2단 받침 + 꼭대기 물그릇 */
  Cyl(1.5, 1.9, 1.5, 20, M.marble, 0, 1.75, 0, { parent: fountain, cast: true });
  Cyl(2.15, 1.55, 0.42, 24, M.marble, 0, 2.7, 0, { parent: fountain, cast: true });
  Cyl(1.85, 1.85, 0.07, 22, M.water, 0, 2.93, 0, { parent: fountain });
  Cyl(0.5, 0.72, 1.15, 16, M.marble, 0, 3.5, 0, { parent: fountain, cast: true });
  Cyl(1.15, 0.7, 0.32, 20, M.marble, 0, 4.2, 0, { parent: fountain, cast: true });
  Cyl(0.95, 0.95, 0.05, 18, M.water, 0, 4.38, 0, { parent: fountain });
  Cyl(0.22, 0.34, 0.8, 12, M.marble, 0, 4.75, 0, { parent: fountain });
  mesh(new THREE.SphereGeometry(0.3, 14, 12), M.marble, 0, 5.3, 0, { parent: fountain, cast: true });
  mesh(new THREE.SphereGeometry(0.2, 12, 10), M.gold, 0, 5.62, 0, { parent: fountain });
  /* 기둥 4면 작은 천사 조각상 */


  /* 물줄기 파티클 */
  const jetCount = 220;
  const jetGeo = new THREE.BufferGeometry();
  const jetPos = new Float32Array(jetCount * 3);
  const jetVel = new Float32Array(jetCount * 3);
  const jetLife = new Float32Array(jetCount);
  function resetJet(i, initial) {
    const top = i < jetCount * 0.45;
    if (top) {
      jetPos[i * 3] = 0; jetPos[i * 3 + 1] = 5.35; jetPos[i * 3 + 2] = 0;
      const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 0.7;
      jetVel[i * 3] = Math.cos(a) * sp * 0.55; jetVel[i * 3 + 1] = 2.4 + Math.random() * 1.3; jetVel[i * 3 + 2] = Math.sin(a) * sp * 0.55;
    } else {
      const a = Math.floor(Math.random() * 8) * (Math.PI / 4);
      jetPos[i * 3] = Math.cos(a) * 1.9; jetPos[i * 3 + 1] = 2.92; jetPos[i * 3 + 2] = Math.sin(a) * 1.9;
      jetVel[i * 3] = Math.cos(a) * (0.4 + Math.random() * 0.3); jetVel[i * 3 + 1] = 0.9 + Math.random() * 0.5; jetVel[i * 3 + 2] = Math.sin(a) * (0.4 + Math.random() * 0.3);
    }
    jetLife[i] = initial ? Math.random() * 1.6 : 0;
  }
  for (let i = 0; i < jetCount; i++) resetJet(i, true);
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  const jetMat = new THREE.PointsMaterial({ color: 0xffffff, map: T.drop, alphaTest: 0.02, size: 0.2, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  const jets = new THREE.Points(jetGeo, jetMat);
  jets.position.set(LAYOUT.fountain.x, 0, LAYOUT.fountain.z);
  garden.add(jets);
  updaters.push((dt) => {
    for (let i = 0; i < jetCount; i++) {
      jetLife[i] += dt;
      jetVel[i * 3 + 1] -= 3.6 * dt;
      jetPos[i * 3] += jetVel[i * 3] * dt;
      jetPos[i * 3 + 1] += jetVel[i * 3 + 1] * dt;
      jetPos[i * 3 + 2] += jetVel[i * 3 + 2] * dt;
      if (jetPos[i * 3 + 1] < 0.9 || jetLife[i] > 2.4) resetJet(i, false);
    }
    jetGeo.attributes.position.needsUpdate = true;
  });
  colliders.circles.push({ x: LAYOUT.fountain.x, z: LAYOUT.fountain.z, r: fR + 0.7 });

  /* ── 철제 가로등 (InstancedMesh) ── */
  const lampGlassMat = stdMat(0xfff0c8, { emissive: 0xffca6a, emissiveIntensity: 0.25, roughness: 0.4 });
  lampMats.push(lampGlassMat);
  {
    const lampPositions = [
      [-3.7, 9.5], [3.7, 9.5], [-3.7, 20.5], [3.7, 20.5],
      [-3.7, 43], [3.7, 43], [-3.7, 56], [3.7, 56],
      [-12.2, 26.5], [12.2, 26.5], [-8.6, 35.5], [8.6, 35.5], [-7.6, 5.2], [7.6, 5.2]
    ];
    const H = 5.4;
    const parts = [
      { geo: new THREE.CylinderGeometry(0.34, 0.46, 0.5, 10), mat: M.iron, y: 0.25, cast: true },
      { geo: new THREE.CylinderGeometry(0.17, 0.24, 0.4, 10), mat: M.iron, y: 0.7 },
      { geo: new THREE.CylinderGeometry(0.085, 0.12, H - 1.2, 10), mat: M.iron, y: 0.9 + (H - 1.2) / 2, cast: true },
      { geo: new THREE.TorusGeometry(0.22, 0.035, 6, 14), mat: M.iron, y: H * 0.55 },
      { geo: new THREE.CylinderGeometry(0.28, 0.2, 0.14, 8), mat: M.iron, y: H - 0.2 },
      { geo: new THREE.CylinderGeometry(0.19, 0.25, 0.56, 8), mat: lampGlassMat, y: H + 0.1 },
      { geo: new THREE.CylinderGeometry(0.26, 0.19, 0.24, 8), mat: M.iron, y: H + 0.5 },
      { geo: new THREE.ConeGeometry(0.12, 0.3, 8), mat: M.iron, y: H + 0.8 },
      { geo: new THREE.SphereGeometry(0.07, 8, 6), mat: M.gold, y: H + 1.0 }
    ];
    const dummy = new THREE.Object3D();
    for (const pt of parts) {
      const im = new THREE.InstancedMesh(pt.geo, pt.mat, lampPositions.length);
      im.castShadow = !!pt.cast; im.receiveShadow = true;
      lampPositions.forEach(([x, z], i) => { dummy.position.set(x, pt.y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.instanceMatrix.needsUpdate = true;
      garden.add(im);
    }
    lampPositions.forEach(([x, z]) => {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd28a }));
      glow.scale.set(3.4, 3.4, 1); glow.position.set(x, H + 0.1, z);
      garden.add(glow);
      lampGlows.push(glow);
      colliders.circles.push({ x, z, r: 0.55 });
    });
  }

  /* ── 정원 벤치 (앉을 수 있음) ── */
  function makeBench(x, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = ry;
    const woodM = M.woodLight;
    for (let i = 0; i < 3; i++) Box(2.3, 0.07, 0.19, woodM, 0, 0.5, -0.22 + i * 0.22, { parent: g, cast: true });
    for (let i = 0; i < 2; i++) Box(2.3, 0.17, 0.06, woodM, 0, 0.78 + i * 0.24, -0.36, { parent: g, cast: true });
    for (const s of [-1, 1]) {
      Box(0.09, 0.56, 0.56, M.iron, s * 1.02, 0.28, 0, { parent: g, cast: true });
      Box(0.08, 1.02, 0.09, M.iron, s * 1.02, 0.62, -0.37, { parent: g, cast: true });
      Box(0.09, 0.07, 0.6, M.iron, s * 1.02, 0.7, 0.02, { parent: g });
    }
    garden.add(g);
    colliders.circles.push({ x, z, r: 1.05 });
    /* 앉는 자리: 벤치 앞쪽(+Z 로컬) */
    const fx = Math.sin(ry), fz = Math.cos(ry);
    /* v1.0.3: 벤치 충돌 반경(1.05) + 플레이어 여유(0.21) = 1.26 → 일어설 자리는 1.55 앞으로 (여유 0.29) */
    benchSpots.push({ id: 'bench:' + benchSpots.length, x: x + fx * 0.05, z: z + fz * 0.05, ry, lookX: x + fx * 4, lookZ: z + fz * 4, standX: x + fx * 1.55, standZ: z + fz * 1.55 });
    return g;
  }
  makeBench(-7.4, 13, Math.PI / 2); makeBench(7.4, 13, -Math.PI / 2);
  makeBench(-7.4, 46, Math.PI / 2); makeBench(7.4, 46, -Math.PI / 2);
  makeBench(-8.9, 31.5, Math.PI / 2); makeBench(8.9, 31.5, -Math.PI / 2);

  /* ── 꽃밭 & 화분 (InstancedMesh 꽃) ── */
  const bedDefs = [
    { x: -4.6, z: 52, w: 2.2, d: 10 }, { x: 4.6, z: 52, w: 2.2, d: 10 },
    { x: -4.6, z: 35, w: 2.0, d: 5.5 }, { x: 4.6, z: 35, w: 2.0, d: 5.5 },
    { x: -14.5, z: 18.6, w: 5.2, d: 2.4 }, { x: 14.5, z: 18.6, w: 5.2, d: 2.4 },
    { x: -15.0, z: 40.0, w: 5.0, d: 3.0 }, { x: 15.0, z: 41.5, w: 5.0, d: 3.0 },
    { x: -24, z: 33, w: 6.5, d: 3.2 }, { x: 27, z: 44, w: 5.2, d: 4.2 },
    { x: -27, z: 50, w: 5.2, d: 4.2 }, { x: 23, z: 12, w: 4.5, d: 3.2 }
  ];
  for (const b of bedDefs) colliders.rects.push({ x0: b.x - b.w / 2 - 0.15, x1: b.x + b.w / 2 + 0.15, z0: b.z - b.d / 2 - 0.15, z1: b.z + b.d / 2 + 0.15 });
  const flowerColors = [0xff7fa8, 0xffe066, 0xffffff, 0xff6b6b, 0xc084fc, 0xfb923c, 0xf9a8d4, 0x93c5fd];
  for (const b of bedDefs) {
    Box(b.w + 0.3, 0.3, b.d + 0.3, M.stone, b.x, 0.15, b.z, { parent: garden, cast: true });
    Box(b.w, 0.25, b.d, M.soil, b.x, 0.24, b.z, { parent: garden });
  }
  {
    const flowerGeo = new THREE.SphereGeometry(0.11, 6, 5);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, emissive: 0x221111, emissiveIntensity: 0.18 });
    let total = 0;
    const per = bedDefs.map((b) => Math.min(130, Math.floor(b.w * b.d * 2.2)));
    per.forEach((n) => { total += n; });
    const inst = new THREE.InstancedMesh(flowerGeo, flowerMat, total);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let k = 0;
    const rnd = mulberry(5150);
    bedDefs.forEach((b, bi) => {
      for (let i = 0; i < per[bi]; i++) {
        dummy.position.set(b.x + (rnd() - 0.5) * b.w * 0.94, 0.42 + rnd() * 0.22, b.z + (rnd() - 0.5) * b.d * 0.94);
        const sc = 0.7 + rnd() * 0.9;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        inst.setMatrixAt(k, dummy.matrix);
        col.setHex(flowerColors[Math.floor(rnd() * flowerColors.length)]);
        inst.setColorAt(k, col);
        k++;
      }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    garden.add(inst);
  }
  /* 붉은 화분 (교회 입구 · 정원 입구) — InstancedMesh */
  const potPositions = [[-4.6, 3.4], [4.6, 3.4], [-4.4, 21.5], [4.4, 21.5], [-4.4, 30.5], [4.4, 30.5], [-6.5, 58], [6.5, 58]];
  {
    const potMat = stdMat(0xa9583a, { roughness: 0.9 });
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const potI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.58, 0.42, 0.72, 12), potMat, potPositions.length);
    potI.castShadow = true; potI.receiveShadow = true;
    const soilI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 12), M.soil, potPositions.length);
    const leafI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 8), M.leaf, potPositions.length);
    const FL = 9;
    const flI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), potPositions.length * FL);
    let fk = 0;
    potPositions.forEach(([px, pz], i) => {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(px, 0.36, pz); dummy.updateMatrix(); potI.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.72, pz); dummy.updateMatrix(); soilI.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.8, pz); dummy.scale.set(1.25, 0.72, 1.25); dummy.updateMatrix(); leafI.setMatrixAt(i, dummy.matrix);
      const rnd = mulberry(Math.floor(px * 31 + pz * 7) + 900);
      for (let k = 0; k < FL; k++) {
        const a = rnd() * Math.PI * 2, rr = rnd() * 0.36;
        const sc = 0.1 + rnd() * 0.05;
        dummy.position.set(px + Math.cos(a) * rr, 0.86 + rnd() * 0.22, pz + Math.sin(a) * rr);
        dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        flI.setMatrixAt(fk, dummy.matrix);
        col.setHex(flowerColors[Math.floor(rnd() * flowerColors.length)]);
        flI.setColorAt(fk, col); fk++;
      }
      colliders.circles.push({ x: px, z: pz, r: 0.75 });
    });
    [potI, soilI, leafI, flI].forEach((im) => { im.instanceMatrix.needsUpdate = true; garden.add(im); });
    if (flI.instanceColor) flI.instanceColor.needsUpdate = true;
  }

  /* ── 나무 · 관목 (InstancedMesh) ── */
  {
    const treeList = [
      [-36, 10, 'green', 1.15], [-37, 22, 'conifer', 1.5], [-36, 34, 'blossom', 1.1], [-37, 46, 'green', 1.25], [-35, 58, 'autumn', 1.1],
      [36, 12, 'green', 1.2], [37, 24, 'blossom', 1.1], [36, 36, 'conifer', 1.5], [37, 48, 'green', 1.2], [35, 59, 'autumn', 1.05],
      [-28, 8, 'conifer', 1.35], [-22, 12, 'blossom', 1.0], [-18, 40, 'green', 1.15], [-29, 40, 'blossom', 1.15], [-24, 55, 'green', 1.1],
      [28, 8, 'conifer', 1.35], [22, 13, 'green', 1.1], [30, 30, 'autumn', 1.05], [31, 52, 'green', 1.2], [15, 57, 'blossom', 1.05],
      [-15, 58, 'green', 1.1], [-11, 8.5, 'conifer', 1.3], [11, 8.5, 'conifer', 1.3], [-31, 16, 'autumn', 1.0], [32, 16, 'green', 1.05],
      [26, 60, 'conifer', 1.4], [-26, 61, 'conifer', 1.35], [12, 33, 'blossom', 1.0], [-12, 36, 'green', 1.0]
    ];
    const shrubList = [
      [-34, 6, 1.3], [34, 6, 1.3], [-20, 6.5, 1.0], [20, 6.5, 1.0], [-9, 60, 1.1], [9, 60, 1.1],
      [-20, 22, 1.1], [20, 22, 1.0], [-33, 28, 1.3], [33, 41, 1.2], [-28, 44, 1.1], [28, 37, 1.2],
      [-33, 62, 1.2], [33, 62, 1.2], [-10, 26.5, 0.9], [10, 26.5, 0.9], [-18, 49, 1.0], [18, 49, 1.0],
      [-15, 15, 0.95], [15, 15, 0.95], [-39, 60, 1.4], [39, 60, 1.4], [-16, 63, 1.1], [16, 63, 1.1]
    ];
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.4, 2.8, 9), M.trunk, treeList.length);
    trunkI.castShadow = true; trunkI.receiveShadow = true;
    const conifers = treeList.filter((t) => t[2] === 'conifer');
    const coneI = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), M.leafDark, conifers.length * 4);
    coneI.castShadow = true;
    let ck = 0;
    const matKeys = {
      leaf: M.leaf, leafLight: M.leafLight, leafDark: M.leafDark,
      blossom: M.blossom, blossomLight: stdMat(0xfbcfe0, { roughness: 0.9 }),
      autumn: M.autumn, autumnLight: stdMat(0xe8a94c, { roughness: 0.9 })
    };
    const blobBuckets = {}; Object.keys(matKeys).forEach((k) => { blobBuckets[k] = []; });
    const kindsMap = {
      green: ['leaf', 'leafLight', 'leafDark', 'leaf'],
      blossom: ['blossom', 'blossomLight', 'blossom', 'blossomLight'],
      autumn: ['autumn', 'autumnLight', 'autumn', 'autumnLight']
    };
    const blobs = [[0, 4.1, 0, 1.9], [1.05, 3.6, 0.35, 1.35], [-1.0, 3.7, -0.35, 1.4], [0.1, 5.0, -0.2, 1.2]];
    treeList.forEach(([x, z, kind, sc], i) => {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, sc, sc); dummy.position.set(x, 1.4 * sc, z); dummy.updateMatrix(); trunkI.setMatrixAt(i, dummy.matrix);
      if (kind === 'conifer') {
        for (let k = 0; k < 4; k++) {
          const rr = 2.1 - k * 0.42, hh = 2.3;
          dummy.position.set(x, (2.8 + k * 1.15) * sc, z); dummy.scale.set(rr * sc, hh * sc, rr * sc); dummy.updateMatrix(); coneI.setMatrixAt(ck++, dummy.matrix);
        }
      } else {
        const keys = kindsMap[kind] || kindsMap.green;
        blobs.forEach((b, bi) => {
          dummy.position.set(x + b[0] * sc, b[1] * sc, z + b[2] * sc); dummy.scale.setScalar(b[3] * sc); dummy.updateMatrix();
          blobBuckets[keys[bi % keys.length]].push(dummy.matrix.clone());
        });
      }
      colliders.circles.push({ x, z, r: 0.85 * sc });
    });
    trunkI.instanceMatrix.needsUpdate = true; garden.add(trunkI);
    coneI.instanceMatrix.needsUpdate = true; garden.add(coneI);
    Object.keys(blobBuckets).forEach((k) => {
      const arr = blobBuckets[k]; if (!arr.length) return;
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), matKeys[k], arr.length);
      arr.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
      garden.add(im);
    });
    const shrubI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), shrubList.length);
    shrubI.castShadow = true; shrubI.receiveShadow = true;
    shrubList.forEach(([x, z, sc], i) => {
      dummy.position.set(x, sc * 0.78, z); dummy.scale.set(sc * 1.25, sc * 0.92, sc * 1.25); dummy.rotation.set(0, i * 0.7, 0); dummy.updateMatrix(); shrubI.setMatrixAt(i, dummy.matrix);
      col.setHex(i % 2 ? 0x3c6e30 : 0x4f8a3d); shrubI.setColorAt(i, col);
    });
    shrubI.instanceMatrix.needsUpdate = true; if (shrubI.instanceColor) shrubI.instanceColor.needsUpdate = true;
    garden.add(shrubI);
  }

  /* ── 정원 둘레 돌담 ── */
  for (const sx of [-1, 1]) {
    Box(1.1, 1.5, 64, M.stone, sx * 41.5, 0.75, 33.5, { parent: garden, cast: true });
    for (let z = 6; z <= 64; z += 9.7) Box(1.7, 2.2, 1.7, M.stoneDark, sx * 41.5, 1.1, z, { parent: garden, cast: true });
  }
  Box(84, 1.5, 1.1, M.stone, 0, 0.75, 66.2, { parent: garden, cast: true });
  for (let x = -40; x <= 40; x += 8) { if (Math.abs(x) > 4.5) Box(1.7, 2.2, 1.7, M.stoneDark, x, 1.1, 66.2, { parent: garden, cast: true }); }
  /* 교회 양옆 담장 (정원 min z) */
  Box(19, 1.6, 1.1, M.stone, -29.5, 0.8, 3.6, { parent: garden, cast: true });
  Box(19, 1.6, 1.1, M.stone, 29.5, 0.8, 3.6, { parent: garden, cast: true });

  /* ── 입구 아치 (십자가 대문) ── */
  {
    const g = new THREE.Group(); g.position.set(0, 0, 65.3); garden.add(g);
    for (const s of [-1, 1]) {
      Box(2.0, 6.4, 2.0, M.stone, s * 4.4, 3.2, 0, { parent: g, cast: true });
      Box(2.4, 0.5, 2.4, M.stoneDark, s * 4.4, 0.25, 0, { parent: g });
      Box(2.4, 0.5, 2.4, M.stoneDark, s * 4.4, 6.5, 0, { parent: g });
      Cyl(0.75, 0.75, 0.4, 12, M.stone, s * 4.4, 7.0, 0, { parent: g });
    }
    Box(11.6, 1.5, 1.2, M.woodDark, 0, 6.75, 0, { parent: g, cast: true });
    const sign = mesh(new THREE.PlaneGeometry(9.6, 1.4), new THREE.MeshBasicMaterial({ map: T.signArch, fog: true }), 0, 6.75, 0.63, { parent: g });
    mesh(new THREE.PlaneGeometry(9.6, 1.4), new THREE.MeshBasicMaterial({ map: T.signArch, fog: true }), 0, 6.75, -0.63, { parent: g, ry: Math.PI });
    /* 꼭대기 십자가 */
    Box(0.34, 2.8, 0.34, crossMat, 0, 8.9, 0, { parent: g, cast: true });
    Box(1.4, 0.34, 0.34, crossMat, 0, 9.55, 0, { parent: g, cast: true });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd890 }));
    glow.scale.set(4.5, 4.5, 1); glow.position.set(0, 9.3, 0); g.add(glow);
    lampGlows.push(glow);
    /* 열린 철제 대문 */
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group(); leaf.position.set(s * 3.3, 0, 0); leaf.rotation.y = s * -1.15; g.add(leaf);
      Box(2.8, 0.1, 0.08, M.iron, -s * 1.4, 0.5, 0, { parent: leaf });
      Box(2.8, 0.1, 0.08, M.iron, -s * 1.4, 2.8, 0, { parent: leaf });
      for (let i = 0; i < 6; i++) Box(0.07, 2.5, 0.07, M.iron, -s * (0.2 + i * 0.5), 1.6, 0, { parent: leaf });
    }
  }

  /* ── 평화의 천사 석상 · 평화의 비둘기 ── */
  function makePedestal(x, z, w = 1.8, h = 1.5, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; garden.add(g);
    Box(w + 0.4, 0.36, w + 0.4, M.marble, 0, 0.18, 0, { parent: g, cast: true });
    Box(w, h, w, M.marble, 0, 0.36 + h / 2, 0, { parent: g, cast: true });
    Box(w + 0.3, 0.26, w + 0.3, M.marble, 0, 0.36 + h + 0.13, 0, { parent: g, cast: true });
    const plaque = mesh(new THREE.PlaneGeometry(w * 0.8, w * 0.3), new THREE.MeshBasicMaterial({
      map: canvasTex(256, 96, (c, cw, ch) => {
        c.fillStyle = '#d9b25a'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#3a2a14';
        c.font = '700 42px "Noto Serif KR", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('평화 · PEACE', cw / 2, ch / 2 + 2);
      })
    }), 0, 0.36 + h * 0.72, w / 2 + 0.02, { parent: g });
    colliders.circles.push({ x, z, r: w * 0.95 });
    return g;
  }
  /* 천사 (v1.0.4 — 대리석 천사상 누끼 텍스처 + 3D 쿠션 릴리프 입체 조각) */
  {
    const ped = makePedestal(10.2, 15.5, 1.9, 1.5, -0.35);
    const PED_TOP = 0.36 + 1.5 + 0.26;      /* 좌대 윗면 = 2.12m */
    const g = new THREE.Group(); g.position.y = PED_TOP; ped.add(g);

    /* v1.0.4 — 3D 쿠션 릴리프 메쉬
       알파 실루엣 외곽선(452점) + 안쪽 그리드(3,500여 점)를 삼각분할하고,
       경계는 얇게(약 9cm) · 몸통 가운데로 갈수록 두껍게(약 51cm) 앞뒤로 부풀린 진짜 입체 조각.
       앞면·뒷면 모두 같은 누끼 텍스처로 UV 를 맞춰(뒤에서 보면 좌우 반전된 조각 뒷면) 어느 각도에서도 형태가 이어진다. */
    const ANG_TEX_W = 912, ANG_TEX_H = 1152;
    const ANG_H = 4.25;                      /* 천사상 본체 높이(좌대 위) → 좌대 포함 총 6.37m */
    const ANG_ASPECT = ANG_TEX_W / ANG_TEX_H;
    const assetUrl = (p) => new URL(p, import.meta.url).href;
    const angelTex = new THREE.TextureLoader().load(assetUrl('../assets/angel-statue.webp'));
    angelTex.colorSpace = THREE.SRGBColorSpace; angelTex.anisotropy = 8;
    const angelNormal = new THREE.TextureLoader().load(assetUrl('../assets/angel-statue-normal.webp'));
    angelNormal.anisotropy = 4;

    const nP = ANGEL_PTS.length;
    const posArr = new Float32Array(nP * 6);
    const uvArr = new Float32Array(nP * 4);
    for (let i = 0; i < nP; i++) {
      const [px, py, pz] = ANGEL_PTS[i];
      const X = px * ANG_H, Y = py * ANG_H, Z = pz * ANG_H;
      posArr[i * 3] = X; posArr[i * 3 + 1] = Y; posArr[i * 3 + 2] = Z;          /* 앞면 (+Z) */
      posArr[(nP + i) * 3] = X; posArr[(nP + i) * 3 + 1] = Y; posArr[(nP + i) * 3 + 2] = -Z; /* 뒷면 (-Z) */
      const u = px / ANG_ASPECT + 0.5, v = py;
      uvArr[i * 2] = u; uvArr[i * 2 + 1] = v;
      uvArr[(nP + i) * 2] = u; uvArr[(nP + i) * 2 + 1] = v;
    }
    const capIdx = [], sideIdx = [];
    for (let t = 0; t < ANGEL_TRIS.length; t += 3) {
      const a = ANGEL_TRIS[t], b = ANGEL_TRIS[t + 1], c = ANGEL_TRIS[t + 2];
      capIdx.push(a, b, c);                       /* 앞면 CCW */
      capIdx.push(nP + a, nP + c, nP + b);        /* 뒷면 CCW(뒤에서 볼 때) */
    }
    for (const [a, b] of ANGEL_EDGE) {            /* 실루엣 경계 a→b(내부 왼쪽)마다 바깥을 향하는 측면 두께 벽 */
      sideIdx.push(a, nP + a, nP + b, a, nP + b, b);
    }
    const angGeo = new THREE.BufferGeometry();
    angGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    angGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    angGeo.setIndex(capIdx.concat(sideIdx));
    angGeo.addGroup(0, capIdx.length, 0);
    angGeo.addGroup(capIdx.length, sideIdx.length, 1);
    angGeo.computeVertexNormals();

    /* 면 재질: 대리석 텍스처 + 노멀맵(빛 방향에 따라 주름·깃이 입체적으로 명암짐) · 측면 재질: 대리석 단색 */
    const angFaceMat = new THREE.MeshStandardMaterial({
      map: angelTex, normalMap: angelNormal, normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.56, metalness: 0.02
    });
    const angSideMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d3, roughness: 0.66, metalness: 0.02 });
    const angBody = new THREE.Mesh(angGeo, [angFaceMat, angSideMat]);
    angBody.castShadow = true; angBody.receiveShadow = true;
    g.add(angBody);
    /* 받침 슬래브 아래를 받쳐 주는 대리석 3D 플린스(좌대 윗면과의 이음새를 정리) */
    Box(1.62, 0.12, 0.6, M.marble, 0, -0.06, 0, { parent: g, cast: true });
    Box(1.5, 0.1, 0.52, stdMat(0xece7da, { roughness: 0.58 }), 0, 0.02, 0, { parent: g, cast: true });

    /* 은은한 금빛 후광 — 머리 뒤, 낮에도 옅게 / 노을·밤에 더 밝게 */
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe4b0 }));
    halo.scale.set(3.2, 3.2, 1); halo.position.set(0, ANG_H * 0.80, -0.34); g.add(halo);
    lampDrivenGlows.push({ mat: halo.material, base: 0.5, minK: 0.4, lampK: 0.8 });

    /* 스포트라이트 — 앞쪽 위에서 천사상·좌대를 은은하게 비춤(노을·밤에 켜짐) */
    const spot = new THREE.SpotLight(0xffe9c6, 0, 18, Math.PI / 5.0, 0.7, 1.5);
    spot.position.set(0.9, 6.4, 4.4);
    spot.target.position.set(0, 1.5, 0);
    g.add(spot); g.add(spot.target);
    lampLights.push({ light: spot, base: 85 });
  }
  /* 비둘기 (평화의 상) */
  {
    const ped = makePedestal(-10.2, 15.5, 1.9, 1.5, 0.35);
    const g = new THREE.Group(); g.position.y = 1.5 + 0.62; ped.add(g);
    const dm = stdMat(0xfbfaf6, { roughness: 0.6 });
    const body = mesh(new THREE.SphereGeometry(0.62, 16, 12), dm, 0, 1.0, 0, { parent: g, cast: true });
    body.scale.set(1.25, 0.8, 0.82);
    mesh(new THREE.SphereGeometry(0.31, 14, 10), dm, 0.66, 1.42, 0, { parent: g, cast: true });
    mesh(new THREE.ConeGeometry(0.11, 0.36, 8), M.gold, 0.99, 1.4, 0, { parent: g, rz: -Math.PI / 2 });
    mesh(new THREE.SphereGeometry(0.045, 8, 6), M.iron, 0.77, 1.5, 0.2, { parent: g });
    mesh(new THREE.SphereGeometry(0.045, 8, 6), M.iron, 0.77, 1.5, -0.2, { parent: g });
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.SphereGeometry(0.7, 12, 10), dm, -0.1, 1.72, s * 0.72, { parent: g, cast: true });
      wing.scale.set(1.35, 0.2, 0.72); wing.rotation.x = s * 0.72; wing.rotation.z = -0.2;
    }
    mesh(new THREE.ConeGeometry(0.36, 1.3, 8), dm, -0.86, 1.08, 0, { parent: g, rz: Math.PI / 2.35 });
    /* 올리브 가지 */
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), M.leafDark, 0.95, 1.2, 0.12, { parent: g, rz: 1.0 });
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.09, 7, 6), M.leaf, 0.78 + i * 0.13, 1.08 + i * 0.05, 0.12 + (i % 2 ? 0.08 : -0.08), { parent: g }).scale.set(1.5, 0.5, 1);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0c8 }));
    halo.scale.set(2.6, 2.6, 1); halo.position.set(0, 1.5, 0); g.add(halo);
  }

  /* ── 말씀 쉼터 (야외 기도 정자) + 전도 게시판 ── */
  const VERSE = { x: 22, z: 36 };
  {
    const g = new THREE.Group(); g.position.set(VERSE.x, 0, VERSE.z); garden.add(g);
    /* 바닥 */
    Box(7.2, 0.3, 7.2, M.woodLight, 0, 0.15, 0, { parent: g, cast: true });
    Box(7.6, 0.16, 7.6, M.stone, 0, 0.06, 0, { parent: g });
    /* 기둥 4개 */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * 3.0, pz = sz * 3.0;
      Box(0.38, 4.4, 0.38, M.woodDark, px, 2.5, pz, { parent: g, cast: true });
      Box(0.62, 0.3, 0.62, M.stone, px, 0.45, pz, { parent: g });
      Box(0.55, 0.26, 0.55, M.woodDark, px, 4.65, pz, { parent: g });
      colliders.circles.push({ x: VERSE.x + px, z: VERSE.z + pz, r: 0.5 });
    }
    /* 지붕 (4각 피라미드) */
    const roof = mesh(new THREE.ConeGeometry(5.6, 2.9, 4), stdMat(0x7a3a2c, { roughness: 0.85 }), 0, 6.2, 0, { parent: g, ry: Math.PI / 4, cast: true });
    Box(7.4, 0.32, 7.4, M.woodDark, 0, 4.85, 0, { parent: g, cast: true });
    Cyl(0.1, 0.1, 1.1, 8, M.gold, 0, 8.0, 0, { parent: g });
    Box(0.2, 1.0, 0.2, crossMat, 0, 8.4, 0, { parent: g });
    Box(0.8, 0.2, 0.2, crossMat, 0, 8.55, 0, { parent: g });
    /* 안쪽 벤치 (뒤쪽) */
    Box(4.6, 0.12, 0.6, M.woodLight, 0, 0.85, 2.75, { parent: g, cast: true });
    Box(4.6, 0.75, 0.12, M.woodLight, 0, 1.3, 3.05, { parent: g, cast: true });
    for (const s of [-1, 1]) Box(0.14, 0.6, 0.6, M.woodDark, s * 2.1, 0.58, 2.75, { parent: g });
    /* 말씀 뽑기 함 (강대상 모양 원목 함) */
    const boxG = new THREE.Group(); boxG.position.set(-1.4, 0, -0.5); boxG.rotation.y = -1.15; g.add(boxG);
    Box(1.1, 0.95, 0.8, M.wood, 0, 0.78, 0, { parent: boxG, cast: true });
    Box(1.25, 0.1, 0.95, M.gold, 0, 1.3, 0, { parent: boxG });
    const bx = mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), stdMat(0x2a1c10), 0, 1.36, 0, { parent: boxG });
    Box(0.12, 0.95, 0.12, M.woodDark, -0.45, 0.35, 0.3, { parent: boxG });
    Box(0.12, 0.95, 0.12, M.woodDark, 0.45, 0.35, 0.3, { parent: boxG });
    Box(0.12, 0.95, 0.12, M.woodDark, -0.45, 0.35, -0.3, { parent: boxG });
    Box(0.12, 0.95, 0.12, M.woodDark, 0.45, 0.35, -0.3, { parent: boxG });
    Box(0.07, 0.5, 0.07, crossMat, 0, 0.9, 0.42, { parent: boxG });
    Box(0.26, 0.07, 0.07, crossMat, 0, 1.01, 0.42, { parent: boxG });
    const sign = mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshBasicMaterial({ map: T.signVerse, fog: true }), 0, 1.58, 0.03, { parent: boxG });
    /* 현수막 표지 (정자 앞 동쪽) */
    const signBoard = mesh(new THREE.PlaneGeometry(3.0, 0.95), new THREE.MeshBasicMaterial({ map: T.signVerse, fog: true }), 0, 4.1, 3.42, { parent: g, ry: -Math.PI / 2 });
    /* 전도 게시판 (쉼터 북쪽) */
    const bd = new THREE.Group(); bd.position.set(VERSE.x - 0.8, 0, VERSE.z - 6.4); garden.add(bd);
    for (const s of [-1, 1]) Box(0.2, 3.6, 0.2, M.woodDark, s * 1.9, 1.8, 0, { parent: bd, cast: true });
    Box(4.6, 3.2, 0.2, M.woodDark, 0, 2.6, 0, { parent: bd, cast: true });
    mesh(new THREE.PlaneGeometry(4.2, 2.8), new THREE.MeshBasicMaterial({ map: T.signBoard, fog: true }), 0, 2.6, 0.12, { parent: bd });
    const roofB = mesh(new THREE.BoxGeometry(5.0, 0.16, 0.8), stdMat(0x7a3a2c), 0, 4.36, 0, { parent: bd, cast: true });
    roofB.rotation.x = 0.12;
    colliders.circles.push({ x: VERSE.x - 0.8, z: VERSE.z - 6.4, r: 2.4 });
    colliders.circles.push({ x: 20.6, z: 35.5, r: 0.95 });
  }

  /* ============================================================
     2. 교회 건물 외관 (대성전)
     ============================================================ */
  const church = new THREE.Group();
  scene.add(church);

  /* 본당 벽 (좌우) */
  for (const s of [-1, 1]) {
    Box(0.8, NAVE.wallH, 74, M.ivory, s * NAVE.floorX + s * 0.4, NAVE.wallH / 2, -47, { parent: church, cast: true, recv: true });
    /* 벽 하단 돌 기단 */
    Box(1.2, 1.6, 75, M.stoneDark, s * (NAVE.floorX + 0.3), 0.8, -47, { parent: church, cast: true });
    /* 외벽 버트레스 (부축벽) */
    for (let z = -14; z >= -82; z -= 9.7) {
      Box(1.8, NAVE.wallH - 1, 1.5, M.ivoryDark, s * (NAVE.floorX + 1.1), (NAVE.wallH - 1) / 2, z, { parent: church, cast: true });
      Box(1.4, 2.4, 1.3, M.stoneDark, s * (NAVE.floorX + 1.3), NAVE.wallH - 0.3, z, { parent: church });
    }
  }

  /* 앞면 게이블 벽 (z=-10) — 중앙 통로 문 개구부 */
  function gableShape(w, wallH, ridgeH, holes = []) {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, wallH); sh.lineTo(0, ridgeH); sh.lineTo(-w / 2, wallH); sh.closePath();
    for (const h of holes) {
      const p = new THREE.Path();
      p.moveTo(h.x0, h.y0); p.lineTo(h.x0, h.y1); p.lineTo(h.x1, h.y1); p.lineTo(h.x1, h.y0); p.closePath();
      sh.holes.push(p);
    }
    return sh;
  }
  {
    const geo = new THREE.ExtrudeGeometry(gableShape(NAVE.floorX * 2 + 1.2, NAVE.wallH, NAVE.ridgeH, [{ x0: -2.4, y0: 0, x1: 2.4, y1: 8.5 }]), { depth: 0.8, bevelEnabled: false, curveSegments: 8 });
    const m = new THREE.Mesh(geo, M.ivory);
    m.position.set(0, 0, -10.8);
    m.castShadow = true; m.receiveShadow = true;
    church.add(m);
  }
  /* 뒷면 게이블 벽 (z=-84) */
  {
    const geo = new THREE.ExtrudeGeometry(gableShape(NAVE.floorX * 2 + 1.2, NAVE.wallH, NAVE.ridgeH), { depth: 0.8, bevelEnabled: false });
    const m = new THREE.Mesh(geo, M.ivory);
    m.position.set(0, 0, -84.8);
    m.castShadow = true; m.receiveShadow = true;
    church.add(m);
  }

  /* 지붕 (양쪽 경사 슬레이트) */
  {
    const slope = Math.atan2(NAVE.ridgeH - NAVE.wallH, NAVE.floorX + 0.4);
    const len = Math.hypot(NAVE.ridgeH - NAVE.wallH, NAVE.floorX + 0.4) + 0.9;
    for (const s of [-1, 1]) {
      const slab = Box(len, 0.5, 76.5, M.slate, 0, 0, 0, { parent: church, cast: true });
      slab.rotation.z = -s * slope;
      slab.position.set(s * (NAVE.floorX + 0.4) / 2, (NAVE.wallH + NAVE.ridgeH) / 2 + 0.25, -47);
      /* 실내 천장 목재 */
      const inner = Box(len - 0.7, 0.12, 74, M.ceilingWood, 0, 0, 0, { parent: church, recv: false });
      inner.rotation.z = -s * slope;
      inner.position.set(s * ((NAVE.floorX + 0.4) / 2 - 0.16), (NAVE.wallH + NAVE.ridgeH) / 2 - 0.28, -47);
    }
    /* 용마루 */
    Cyl(0.28, 0.28, 76.5, 8, M.slateDark, 0, NAVE.ridgeH + 0.55, -47, { parent: church, cast: true, rx: Math.PI / 2 });
    Cyl(0.3, 0.3, 74, 8, M.woodDark, 0, NAVE.ridgeH - 0.42, -47, { parent: church, rx: Math.PI / 2 });
  }

  /* ── 정면 종탑 (첨탑) ── */
  {
    const tw = TOWER.x1 - TOWER.x0; /* 12 */
    const depth = TOWER.z1 - TOWER.z0; /* 11.5 */
    /* 앞면 벽: 입구 아치 + 종루 개구부 */
    {
      const sh = new THREE.Shape();
      sh.moveTo(-tw / 2, 0); sh.lineTo(tw / 2, 0); sh.lineTo(tw / 2, TOWER.h); sh.lineTo(-tw / 2, TOWER.h); sh.closePath();
      const h1 = new THREE.Path(); h1.moveTo(-2.4, 0); h1.lineTo(-2.4, 8.5); h1.lineTo(2.4, 8.5); h1.lineTo(2.4, 0); h1.closePath();
      const h2 = new THREE.Path(); h2.moveTo(-1.7, 27.5); h2.lineTo(-1.7, 34.5); h2.lineTo(1.7, 34.5); h2.lineTo(1.7, 27.5); h2.closePath();
      sh.holes.push(h1, h2);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false });
      const m = new THREE.Mesh(geo, M.ivory);
      m.position.set(0, 0, TOWER.z1 - 0.7);
      m.castShadow = true; m.receiveShadow = true;
      church.add(m);
    }
    /* 좌우 옆벽: 종루 개구부 (z = -4.2 중심) */
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(depth, 0); sh.lineTo(depth, TOWER.h); sh.lineTo(0, TOWER.h); sh.closePath();
      const h = new THREE.Path(); h.moveTo(4.05, 27.5); h.lineTo(4.05, 34.5); h.lineTo(7.45, 34.5); h.lineTo(7.45, 27.5); h.closePath();
      sh.holes.push(h);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false });
      const m = new THREE.Mesh(geo, M.ivory);
      m.castShadow = true; m.receiveShadow = true;
      if (s < 0) { m.rotation.y = -Math.PI / 2; m.position.set(TOWER.x0, 0, TOWER.z0); }
      else { m.rotation.y = Math.PI / 2; m.position.set(TOWER.x1, 0, TOWER.z1); }
      church.add(m);
    }
    /* 모서리 버트레스 */
    for (const sx of [-1, 1]) for (const zz of [TOWER.z0 + 0.6, TOWER.z1 - 0.6]) {
      Box(1.5, TOWER.h, 1.5, M.ivoryDark, sx * (tw / 2 - 0.4), TOWER.h / 2, zz, { parent: church, cast: true });
      Box(1.9, 1.2, 1.9, M.stoneDark, sx * (tw / 2 - 0.4), TOWER.h - 0.6, zz, { parent: church, cast: true });
    }
    /* cornice 띠 */
    for (const y of [8.8, 26.4, 36.6]) {
      Box(tw + 0.9, 0.7, depth + 0.9, M.ivoryDark, 0, y, (TOWER.z0 + TOWER.z1) / 2, { parent: church, cast: true });
    }
    Box(tw + 1.6, 1.1, depth + 1.6, M.ivoryDark, 0, TOWER.h + 0.2, (TOWER.z0 + TOWER.z1) / 2, { parent: church, cast: true });
    /* 첨탑 */
    const spire = mesh(new THREE.ConeGeometry(tw * 0.74, 21, 4), M.slate, 0, TOWER.h + 0.7 + 10.5, (TOWER.z0 + TOWER.z1) / 2, { parent: church, cast: true, ry: Math.PI / 4 });
    /* 첨탑 작은 창 4개 */
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const w = mesh(new THREE.PlaneGeometry(1.1, 2.0), new THREE.MeshBasicMaterial({ color: 0x1a2238, fog: false }), 0, 0, 0, { parent: church });
      w.position.set(Math.sin(a) * 3.3, TOWER.h + 6.4, (TOWER.z0 + TOWER.z1) / 2 + Math.cos(a) * 3.3);
      w.rotation.y = a;
      w.rotation.x = -0.42; /* 경사면에 붙임 */
    }
    /* 꼭대기 금구 + 십자가 */
    mesh(new THREE.SphereGeometry(0.85, 16, 12), M.gold, 0, TOWER.h + 21.8, (TOWER.z0 + TOWER.z1) / 2, { parent: church, cast: true });
    const cg = new THREE.Group(); cg.position.set(0, TOWER.h + 22.6, (TOWER.z0 + TOWER.z1) / 2); church.add(cg);
    Box(0.62, 6.4, 0.62, crossMat, 0, 3.2, 0, { parent: cg, cast: true });
    Box(3.4, 0.62, 0.62, crossMat, 0, 4.35, 0, { parent: cg, cast: true });
    Box(0.2, 5.6, 0.2, crossCoreMat, 0, 3.2, 0.33, { parent: cg });
    Box(2.8, 0.2, 0.2, crossCoreMat, 0, 4.35, 0.33, { parent: cg });
    const cglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffdc94 }));
    cglow.scale.set(16, 16, 1); cglow.position.set(0, 4.2, 0); cg.add(cglow);
    lampGlows.push(cglow);

    /* 입구 문 아치 장식 (앞뒤) */
    for (const zz of [TOWER.z1 + 0.03, TOWER.z0 - 0.03]) {
      const sgn = zz > -5 ? 1 : -1;
      mesh(new THREE.TorusGeometry(2.4, 0.34, 10, 24, Math.PI), M.stoneDark, 0, 8.5, zz, { parent: church });
      for (const s of [-1, 1]) Box(0.68, 8.5, 0.5, M.stoneDark, s * 2.74, 4.25, zz, { parent: church, cast: true });
      /* 아치 안쪽 상인방(rect top 위 반원 모양 가리개) — 반원 벽 */
      const half = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24, 0, Math.PI), M.ivoryDark);
      half.position.set(0, 8.5, zz - sgn * 0.05);
      if (sgn < 0) half.rotation.y = Math.PI;
      church.add(half);
    }
    /* 문패 (v1.0.1) — 입구 아치 장식에 가리지 않도록 아치보다 바깥쪽(Z)으로 앞세워 재배치.
       금빛 테두리 현판 + 은은한 발광 + 미니 스포트 조명으로 낮·노을·밤 모두 선명하게 보인다. */
    const signY = 10.08;
    const signZ = TOWER.z1;                 /* 1.5 — 종탑 앞면 벽면 (아치 튜브 앞면 1.87) */
    Box(9.3, 1.9, 0.26, M.woodDark, 0, signY, signZ + 0.58, { parent: church, cast: true });
    for (const s of [-1, 1]) {
      /* 금빛 테두리 프레임 */
      Box(0.18, 2.14, 0.36, M.gold, s * 4.73, signY, signZ + 0.62, { parent: church });
      Box(9.64, 0.18, 0.36, M.gold, 0, signY + s * 1.01, signZ + 0.62, { parent: church });
      /* 모서리 금구 */
      mesh(new THREE.SphereGeometry(0.15, 10, 8), M.goldBright, s * 4.73, signY + 1.01, signZ + 0.78, { parent: church });
      mesh(new THREE.SphereGeometry(0.15, 10, 8), M.goldBright, s * 4.73, signY - 1.01, signZ + 0.78, { parent: church });
      /* 받침 꺾쇠 (벽면 → 현판) */
      Box(0.18, 0.5, 0.62, M.gold, s * 3.7, signY - 1.2, signZ + 0.32, { parent: church });
      /* 현판 위 미니 조명 2개 */
      Box(0.13, 0.13, 0.46, M.gold, s * 2.9, signY + 1.27, signZ + 0.68, { parent: church });
      const head = Cyl(0.14, 0.065, 0.3, 10, M.brass, s * 2.9, signY + 1.18, signZ + 0.92, { parent: church });
      head.rotation.x = 0.5;
      const lg = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe0a0 }));
      lg.scale.set(1.5, 1.5, 1); lg.position.set(s * 2.9, signY + 1.05, signZ + 1.04); church.add(lg);
      lampDrivenGlows.push({ mat: lg.material, base: 0.55, minK: 0.4, lampK: 1.0 });
    }
    /* 현판 글씨 — MeshBasic(무광 발광)으로 어떤 시간대에도 또렷하게 */
    mesh(new THREE.PlaneGeometry(8.9, 1.86), new THREE.MeshBasicMaterial({ map: T.signPlaque, fog: true, toneMapped: false }), 0, signY, signZ + 0.72, { parent: church });
    /* 꼭대기 십자가 장식 */
    Box(0.14, 0.62, 0.14, M.gold, 0, signY + 1.44, signZ + 0.6, { parent: church });
    Box(0.46, 0.14, 0.14, M.gold, 0, signY + 1.58, signZ + 0.6, { parent: church });
    /* 현판 뒤 은은한 금빛 후광 (밤에 더 밝게) */
    const sglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd98a }));
    sglow.scale.set(14, 4.2, 1); sglow.position.set(0, signY, signZ + 0.46); church.add(sglow);
    lampDrivenGlows.push({ mat: sglow.material, base: 0.4, minK: 0.35, lampK: 1.25 });

    /* 종 (종루 안) */
    const bellG = new THREE.Group();
    bellG.position.set(0, 35.0, (TOWER.z0 + TOWER.z1) / 2);
    church.add(bellG);
    /* 종 받침 당목 */
    Box(4.2, 0.4, 0.5, M.woodDark, 0, 0.25, 0, { parent: church });
    /* 종 프로파일 */
    const pts = [];
    const prof = [[0.0, 0.0], [0.42, 0.0], [0.62, -0.18], [0.78, -0.6], [0.92, -1.2], [1.08, -1.95], [1.3, -2.55], [1.55, -2.95], [1.62, -3.1], [1.38, -3.12], [1.1, -2.6], [0.82, -1.5], [0.55, -0.45], [0.0, -0.32]];
    for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
    const bellBody = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), stdMat(0xb98a3c, { metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide }));
    bellBody.castShadow = true;
    bellG.add(bellBody);
    Box(2.4, 0.32, 0.4, M.woodDark, 0, 0.1, 0, { parent: bellG });
    const clapper = Cyl(0.09, 0.09, 1.9, 8, M.iron, 0, -2.4, 0, { parent: bellG });
    mesh(new THREE.SphereGeometry(0.26, 12, 10), M.iron, 0, -3.35, 0, { parent: bellG });
    const bellLight = new THREE.PointLight(0xffd9a0, 60, 24, 2);
    bellLight.position.set(0, 31.5, -4.2);
    church.add(bellLight);
    bellRings.push({ group: bellG, start: -10, light: bellLight });

    /* 종탑 내부 통로 천장 · 바닥 */
    Box(12, 0.4, 11.5, M.stone, 0, 36.8, -4.25, { parent: church });
    Box(12, 0.1, 11.5, M.marbleFloor, 0, 0.02, -4.25, { parent: church, recv: true });
    /* 종탑 통로 벽면 성화 */
    for (const s of [-1, 1]) {
      mesh(new THREE.PlaneGeometry(2.9, 1.8), new THREE.MeshBasicMaterial({ map: T.frames[s < 0 ? 3 : 1], fog: true }), s * 5.62, 4.4, -4.3, { parent: church, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
    /* 열린 원목 대문 */
    for (const s of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(s * 2.42, 0, TOWER.z1 - 0.2); hinge.rotation.y = s * 2.25; church.add(hinge);
      const panel = Box(2.35, 8.4, 0.2, M.woodDark, -s * 1.2, 4.2, 0, { parent: hinge, cast: true });
      for (let i = 0; i < 3; i++) Box(2.2, 0.16, 0.24, M.iron, -s * 1.2, 1.2 + i * 2.8, 0, { parent: hinge });
      Box(2.2, 0.2, 0.26, M.gold, -s * 1.2, 4.4, 0, { parent: hinge });
    }
  }

  /* 정면 좌우 첨탑 (트윈 스파이어) */
  for (const s of [-1, 1]) {
    const tx = s * 20.9, tz = -11.2;
    Box(4.6, 26, 4.6, M.ivory, tx, 13, tz, { parent: church, cast: true });
    Box(5.3, 0.8, 5.3, M.ivoryDark, tx, 26.2, tz, { parent: church, cast: true });
    Box(5.0, 1.0, 5.0, M.stoneDark, tx, 1.0, tz, { parent: church, cast: true });
    mesh(new THREE.ConeGeometry(3.6, 11.5, 4), M.slate, tx, 26.7 + 5.75, tz, { parent: church, cast: true, ry: Math.PI / 4 });
    Box(0.36, 3.4, 0.36, crossMat, tx, 40.6, tz, { parent: church, cast: true });
    Box(1.7, 0.36, 0.36, crossMat, tx, 41.4, tz, { parent: church, cast: true });
    const og = mesh(new THREE.TorusGeometry(0.6, 0.1, 8, 16), M.gold, tx, 23.6, tz + 2.34, { parent: church });
    /* 창 */
    const win = mesh(new THREE.PlaneGeometry(1.6, 3.0), new THREE.MeshBasicMaterial({ color: 0x25304a, fog: true }), tx, 17, tz + 2.32, { parent: church });
  }

  /* 정면 파사드 대형 창 (좌우) */
  for (const s of [-1, 1]) {
    const gx = s * 13.2;
    glassMats.push(new THREE.MeshStandardMaterial({ map: T.glassGrand[s < 0 ? 1 : 0], emissiveMap: T.glassGrand[s < 0 ? 1 : 0], emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35, alphaTest: 0.4 }));
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 12.0), glassMats[glassMats.length - 1]);
    wm.position.set(gx, 9.8, -9.95); church.add(wm);
    /* 창 테두리 */
    for (const side of [-1, 1]) Box(0.36, 12.6, 0.3, M.stoneDark, gx + side * 3.05, 9.8, -9.98, { parent: church });
    Box(6.6, 0.4, 0.3, M.stoneDark, gx, 3.8, -9.98, { parent: church });
    mesh(new THREE.TorusGeometry(3.0, 0.24, 8, 22, Math.PI), M.stoneDark, gx, 15.8, -9.96, { parent: church });
  }

  /* 교회 옆 외벽 창 (야외에서 보이는 스테인드글라스) */
  const sideWindows = [
    { z: -19, w: 4.6, h: 10, y: 9.2, grand: false, ti: 0 },
    { z: -31, w: 4.6, h: 10, y: 9.2, grand: false, ti: 1 },
    { z: -43, w: 4.6, h: 10, y: 9.2, grand: false, ti: 2 },
    { z: -53.5, w: 4.6, h: 10, y: 9.2, grand: false, ti: 3 },
    { z: -67, w: 6.2, h: 13.5, y: 9.4, grand: true, ti: 0 },
    { z: -78.5, w: 6.2, h: 13.5, y: 9.4, grand: true, ti: 1 }
  ];
  const sideGlassMats = [];
  sideWindows.forEach((sw, i) => {
    const tex = sw.grand ? T.glassGrand[sw.ti] : T.glass[sw.ti];
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35, alphaTest: 0.4 });
    sideGlassMats.push(mat);
    glassMats.push(mat);
    for (const s of [-1, 1]) {
      /* 실내면 */
      const winIn = new THREE.Mesh(new THREE.PlaneGeometry(sw.w, sw.h), mat);
      winIn.position.set(s * (NAVE.floorX - 0.06), sw.y, sw.z);
      winIn.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      church.add(winIn);
      /* 실외면 */
      const winOut = new THREE.Mesh(new THREE.PlaneGeometry(sw.w, sw.h), mat);
      winOut.position.set(s * (NAVE.floorX + 0.86), sw.y, sw.z);
      winOut.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2;
      church.add(winOut);
      /* 창 살 테두리 (실내) */
      const fx = s * (NAVE.floorX - 0.09);
      for (const side of [-1, 1]) Box(0.3, sw.h + 0.5, 0.34, M.stoneDark, fx, sw.y, sw.z + side * (sw.w / 2 + 0.16), { parent: church });
      Box(0.34, 0.4, sw.w + 0.7, M.stoneDark, fx, sw.y - sw.h / 2 - 0.2, sw.z, { parent: church });
      mesh(new THREE.TorusGeometry(sw.w / 2, 0.22, 8, 20, Math.PI), M.stoneDark, fx, sw.y + sw.h / 2 - sw.w / 2, sw.z, { parent: church, ry: Math.PI / 2 });
    }
  });

  /* ============================================================
     3. 예배당 내부
     ============================================================ */
  const interior = new THREE.Group();
  scene.add(interior);

  /* 바닥: 원목 마루 */
  const floorIn = mesh(new THREE.PlaneGeometry(37, 74.2), M.woodFloor, 0, 0.01, -46.9, { rx: -Math.PI / 2, parent: interior });
  floorIn.receiveShadow = true;

  /* 붉은 카펫 중앙 통로 (본당 입구 → 제단) */
  const carpetMain = mesh(new THREE.PlaneGeometry(5.6, 52.6), M.carpet, 0, 0.035, -36.5, { rx: -Math.PI / 2, parent: interior });
  carpetMain.receiveShadow = true;
  /* 계단 카펫 & 단상 카펫 */
  const P = LAYOUT.platform;
  const carpetSteps = [[-63.075, 0.28], [-64.225, 0.56], [-65.375, 0.84]];
  for (const [cz, ch] of carpetSteps) {
    Box(4.6, 0.04, 1.15, M.carpetPlain, 0, ch + 0.03, cz, { parent: interior });
  }
  const carpetTop = mesh(new THREE.PlaneGeometry(4.6, 7.4), M.carpet, 0, P.h + 0.025, -69.75, { rx: -Math.PI / 2, parent: interior });
  const carpetAltar = mesh(new THREE.PlaneGeometry(6.2, 2.2), M.carpetPlain, 0, P.h + 0.026, -74.6, { rx: -Math.PI / 2, parent: interior });
  /* 카펫 금테 */
  for (const s of [-1, 1]) {
    Box(0.14, 0.03, 52.6, M.gold, s * 2.86, 0.045, -36.5, { parent: interior });
    Box(0.14, 0.03, 7.4, M.gold, s * 2.36, P.h + 0.035, -69.75, { parent: interior });
  }

  /* ── 대리석 제단 단상 (3단 계단 + 단상) ── */
  {
    const W = P.xMax - P.xMin; /* 24.4 */
    Box(W, 0.28, P.stepD, M.marble, 0, 0.14, -62.5 - P.stepD / 2, { parent: interior, cast: true });
    Box(W, 0.56, P.stepD, M.marble, 0, 0.28, -62.5 - P.stepD * 1.5, { parent: interior, cast: true });
    Box(W, 0.84, P.stepD, M.marble, 0, 0.42, -62.5 - P.stepD * 2.5, { parent: interior, cast: true });
    const depthTop = 84 - 65.95;
    Box(W, P.h, depthTop, M.marble, 0, P.h / 2, -(65.95 + 84) / 2, { parent: interior, cast: true });
    /* 단상 앞 테두리 금띠 */
    Box(W + 0.2, 0.14, 0.18, M.gold, 0, P.h - 0.08, -65.93, { parent: interior });
    /* 단상 난간 (백대리석 난간동자) — 계단 양옆 */
    for (const s of [-1, 1]) {
      const rx = s * 9.2;
      for (let i = 0; i < 7; i++) {
        const bz = -65.95 - 0.5;
        Cyl(0.08, 0.1, 0.78, 8, M.marble, rx, P.h + 0.4, bz - i * 0.01, { parent: interior });
      }
      Box(0.24, 0.16, 12, M.marble, rx, P.h + 0.86, -70, { parent: interior, cast: true });
      for (let i = 0; i < 8; i++) Cyl(0.085, 0.11, 0.78, 8, M.marble, rx, P.h + 0.4, -66.2 - i * 1.6, { parent: interior });
    }
  }

  /* ── 성소 중앙: 금빛 대형 십자가 + 후광 + 빛기둥 + 제단 ── */
  const sanctuary = new THREE.Group();
  interior.add(sanctuary);
  /* v1.0.1 — 메인 십자가 누끼 텍스처 (비동기 로드, 앞면 패널에 적용) */
  let crossFaceMat = null;
  let crossFaceMesh = null;
  let crossGoldMat = null;
  const crossTex = new THREE.TextureLoader().load(new URL('../assets/cross-main.webp', import.meta.url).href, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    if (crossFaceMat) {
      crossFaceMat.map = t; crossFaceMat.color.set(0xffffff); crossFaceMat.needsUpdate = true;
      if (crossFaceMesh) crossFaceMesh.visible = true;
    }
  });
  crossTex.colorSpace = THREE.SRGBColorSpace;
  crossTex.anisotropy = 8;
  /* 대형 십자가 (v1.0.1 — 고화질 누끼 십자가 텍스처 + 금빛 입체 두께 패널, 뒷벽 중앙) */
  {
    const g = new THREE.Group(); g.position.set(0, 0, -83.1); sanctuary.add(g);
    /* 성소 후벽 장식판 (짙은 로얄블루 + 금테 — 금빛 십자가와 후광이 빛나 보이도록) */
    const reredosMat = stdMat(0x1c2c5e, { roughness: 0.62, metalness: 0.1, emissive: 0x0a1438, emissiveIntensity: 0.5 });
    Box(13.6, 13.8, 0.26, reredosMat, 0, 12.6, -0.34, { parent: g });
    for (const s of [-1, 1]) {
      Box(0.44, 14.4, 0.4, M.gold, s * 7.0, 12.6, -0.3, { parent: g });
      Box(14.4, 0.44, 0.4, M.gold, 0, 5.6, -0.3, { parent: g });
    }
    Box(14.4, 0.34, 0.4, M.gold, 0, 19.7, -0.3, { parent: g });
    /* 별빛 점 장식 */
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, rr = 4.4 + (i % 4) * 0.5;
      mesh(new THREE.SphereGeometry(0.12, 6, 5), M.gold, Math.cos(a) * rr, 12.6 + Math.sin(a) * rr * 0.82, -0.16, { parent: g });
    }
    /* 금빛 후광 (뒤) — 낮·노을·밤 밝기 연동 */
    const haloMat = new THREE.MeshBasicMaterial({ map: T.halo, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0xffe2a0 });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), haloMat);
    halo.position.set(0, 13.0, -0.17);
    g.add(halo);
    sanctuary.userData.haloMat = haloMat;

    /* ── 누끼 십자가 3D 패널 (앞면 텍스처 + 실루엣 따라 압출한 금빛 두께·베벨) ── */
    const CW = 11.42, CH = 13.9, CY = 12.38;   /* 패널 폭·높이·중심 높이 (누끼 1165×1418 비율) */
    const outline = {"outer":[[0.4901,0.0197],[0.4592,0.0423],[0.4378,0.0705],[0.412,0.0762],[0.3991,0.0818],[0.3794,0.0966],[0.37,0.1086],[0.3751,0.1291],[0.4,0.1559],[0.4103,0.1791],[0.4155,0.2186],[0.4155,0.2419],[0.3803,0.2553],[0.3588,0.268],[0.3536,0.268],[0.3107,0.2228],[0.303,0.2207],[0.3142,0.2426],[0.2824,0.2151],[0.2352,0.1975],[0.2069,0.1784],[0.2318,0.2017],[0.2567,0.2433],[0.2755,0.256],[0.2738,0.2511],[0.2773,0.2511],[0.2944,0.263],[0.2901,0.2652],[0.2815,0.2595],[0.2893,0.2701],[0.2592,0.2581],[0.2609,0.2638],[0.3167,0.3011],[0.2918,0.3406],[0.2876,0.3441],[0.194,0.3413],[0.1639,0.3329],[0.1185,0.3047],[0.1047,0.3117],[0.0833,0.3329],[0.0755,0.347],[0.073,0.3611],[0.0343,0.3822],[0.0215,0.3942],[0.0112,0.4097],[0.0421,0.4422],[0.0721,0.4591],[0.0781,0.4788],[0.0936,0.4986],[0.1279,0.5183],[0.133,0.5183],[0.1622,0.4958],[0.1906,0.4859],[0.1991,0.4859],[0.1966,0.4901],[0.1991,0.4937],[0.1966,0.512],[0.2103,0.5099],[0.2172,0.5049],[0.2232,0.5106],[0.2318,0.5],[0.2283,0.488],[0.2361,0.4873],[0.2472,0.4929],[0.2592,0.4944],[0.2609,0.4972],[0.2558,0.5056],[0.2584,0.5085],[0.2695,0.5035],[0.2721,0.5],[0.2695,0.4972],[0.2893,0.4873],[0.3176,0.5275],[0.2635,0.5621],[0.2592,0.5705],[0.279,0.5635],[0.2824,0.5663],[0.2532,0.5882],[0.2266,0.6312],[0.2043,0.6509],[0.2335,0.6312],[0.279,0.6128],[0.3176,0.5804],[0.3262,0.5769],[0.3253,0.574],[0.3382,0.5642],[0.3459,0.5536],[0.3236,0.5698],[0.2798,0.6093],[0.2678,0.6135],[0.2627,0.6128],[0.285,0.5924],[0.2996,0.586],[0.3082,0.579],[0.309,0.5726],[0.2815,0.5924],[0.2798,0.591],[0.2884,0.5832],[0.2876,0.5811],[0.2515,0.6086],[0.2532,0.5924],[0.2601,0.591],[0.2712,0.5832],[0.2704,0.5797],[0.2781,0.5719],[0.2841,0.574],[0.3056,0.5628],[0.3047,0.5536],[0.3279,0.5367],[0.3476,0.5529],[0.4034,0.5818],[0.3957,0.5966],[0.3828,0.5896],[0.3751,0.5896],[0.3768,0.6001],[0.382,0.6044],[0.3794,0.6107],[0.3863,0.6142],[0.394,0.6142],[0.3983,0.6107],[0.4043,0.6185],[0.3923,0.622],[0.3863,0.6368],[0.4009,0.6368],[0.4043,0.6389],[0.412,0.6326],[0.4146,0.6347],[0.4146,0.6834],[0.406,0.7066],[0.4103,0.725],[0.4,0.7348],[0.3966,0.7165],[0.3897,0.7109],[0.3863,0.7355],[0.3906,0.7496],[0.3751,0.7764],[0.3657,0.7518],[0.3597,0.7447],[0.3571,0.7461],[0.3588,0.7764],[0.3717,0.7934],[0.3717,0.8018],[0.3622,0.8011],[0.3571,0.8096],[0.3622,0.8159],[0.3734,0.8181],[0.3811,0.8413],[0.3657,0.835],[0.3416,0.83],[0.3597,0.8498],[0.3717,0.8547],[0.3854,0.8554],[0.3966,0.8639],[0.3931,0.8653],[0.3803,0.8611],[0.3588,0.8632],[0.3631,0.8695],[0.3785,0.8766],[0.4,0.8766],[0.4026,0.8787],[0.3983,0.8858],[0.3854,0.8907],[0.376,0.8999],[0.3948,0.9013],[0.382,0.9267],[0.3674,0.9422],[0.3742,0.9633],[0.3768,0.9908],[0.6112,0.9908],[0.6112,0.9788],[0.6206,0.9408],[0.6026,0.9203],[0.594,0.902],[0.6077,0.89],[0.6086,0.8858],[0.6052,0.8829],[0.618,0.8667],[0.618,0.8611],[0.6103,0.8604],[0.618,0.8441],[0.6163,0.8293],[0.6094,0.8272],[0.6077,0.8082],[0.6034,0.7997],[0.5991,0.7983],[0.5931,0.823],[0.582,0.8392],[0.5803,0.8371],[0.5751,0.7186],[0.5803,0.713],[0.5906,0.7221],[0.5854,0.7278],[0.5854,0.7348],[0.5897,0.7384],[0.5957,0.7384],[0.5974,0.7334],[0.5923,0.7362],[0.5888,0.7313],[0.6,0.7214],[0.6009,0.7158],[0.5974,0.7123],[0.5871,0.7151],[0.5871,0.7052],[0.5966,0.6932],[0.6,0.6989],[0.6206,0.7073],[0.6249,0.6904],[0.6206,0.6805],[0.6335,0.6777],[0.6343,0.6749],[0.6249,0.665],[0.6163,0.6615],[0.6155,0.6573],[0.6043,0.6587],[0.5948,0.6664],[0.5871,0.6446],[0.6017,0.6439],[0.6137,0.6396],[0.6086,0.6312],[0.6206,0.6121],[0.5931,0.615],[0.5863,0.6086],[0.576,0.622],[0.5742,0.586],[0.6206,0.5649],[0.6584,0.5381],[0.6824,0.5127],[0.7021,0.4817],[0.7914,0.4845],[0.8292,0.4972],[0.8575,0.5183],[0.8687,0.5155],[0.8876,0.5042],[0.9039,0.4894],[0.9142,0.4718],[0.9167,0.4598],[0.9425,0.445],[0.9605,0.4302],[0.9785,0.409],[0.9631,0.39],[0.9485,0.378],[0.9176,0.3618],[0.9064,0.3329],[0.8936,0.3188],[0.8738,0.3054],[0.8687,0.3054],[0.8438,0.3237],[0.8258,0.3329],[0.8086,0.3385],[0.7974,0.3392],[0.7845,0.3336],[0.7863,0.3159],[0.7597,0.3195],[0.7502,0.3329],[0.7339,0.3265],[0.7322,0.3223],[0.7373,0.323],[0.7356,0.3188],[0.7227,0.3159],[0.7193,0.3209],[0.7099,0.3223],[0.7116,0.3265],[0.715,0.3237],[0.7185,0.3265],[0.6996,0.3399],[0.685,0.3173],[0.6721,0.3039],[0.6721,0.3004],[0.6429,0.2772],[0.6464,0.2694],[0.6403,0.275],[0.6086,0.2539],[0.576,0.2426],[0.5742,0.2362],[0.5803,0.232],[0.5837,0.2391],[0.5923,0.2454],[0.5974,0.2433],[0.6009,0.2334],[0.6009,0.2158],[0.6197,0.201],[0.6009,0.2003],[0.594,0.2045],[0.5906,0.1961],[0.6,0.1953],[0.6077,0.1897],[0.6052,0.1862],[0.6069,0.1735],[0.5906,0.1763],[0.5803,0.1812],[0.588,0.1594],[0.6129,0.1319],[0.6189,0.1093],[0.6,0.0874],[0.5811,0.0776],[0.5528,0.0719],[0.5408,0.0543],[0.5202,0.0339],[0.4987,0.0197]],"holes":[[[0.4094,0.5846],[0.4129,0.5846],[0.4155,0.5874],[0.4155,0.6171],[0.4137,0.6192],[0.4077,0.6135],[0.4026,0.6044],[0.4043,0.591]],[[0.3219,0.5331],[0.2944,0.5522],[0.2867,0.555],[0.2841,0.5578],[0.2815,0.5571],[0.279,0.5599],[0.2764,0.5585],[0.2893,0.5472],[0.3073,0.536],[0.3107,0.536],[0.3133,0.5324],[0.3202,0.5317]],[[0.3708,0.524],[0.4026,0.5106],[0.4112,0.5141],[0.4146,0.5169],[0.4146,0.548],[0.4103,0.5487],[0.3948,0.5416],[0.3717,0.5275]],[[0.6189,0.524],[0.6189,0.5261],[0.5888,0.5444],[0.5768,0.5494],[0.5742,0.5487],[0.5742,0.5162],[0.5863,0.5099]],[[0.6575,0.4817],[0.6584,0.4845],[0.6489,0.4979],[0.6326,0.5141],[0.6155,0.4908],[0.6163,0.4852],[0.6206,0.4817]],[[0.3322,0.481],[0.3691,0.4817],[0.3742,0.4866],[0.3742,0.4908],[0.3571,0.5141],[0.3373,0.4937],[0.3305,0.4838]],[[0.6953,0.3604],[0.6987,0.3583],[0.7365,0.359],[0.7339,0.3625],[0.7459,0.3632],[0.7476,0.3618],[0.7494,0.3688],[0.7425,0.3709],[0.7339,0.3709],[0.7133,0.3667],[0.7064,0.3674],[0.7013,0.3639],[0.697,0.3639]],[[0.6309,0.3568],[0.6335,0.3554],[0.6421,0.3575],[0.6884,0.359],[0.6901,0.3604],[0.6884,0.3625],[0.6781,0.3646],[0.6815,0.366],[0.691,0.3653],[0.6961,0.3681],[0.6541,0.3709],[0.6421,0.3702],[0.6369,0.3681]],[[0.7502,0.3413],[0.7451,0.3449],[0.7116,0.3456],[0.7064,0.3477],[0.7004,0.3463],[0.7133,0.3378],[0.7288,0.335],[0.7451,0.3378]],[[0.63,0.3124],[0.6326,0.3124],[0.6412,0.3202],[0.6584,0.3427],[0.6644,0.3463],[0.6627,0.3477],[0.6541,0.3456],[0.6249,0.3456],[0.618,0.3406],[0.6155,0.335]],[[0.3588,0.3124],[0.3734,0.335],[0.37,0.342],[0.3657,0.3449],[0.3288,0.3463],[0.3408,0.3279],[0.3554,0.3131]],[[0.4155,0.2793],[0.4155,0.3039],[0.4077,0.3103],[0.3983,0.3131],[0.3725,0.3011],[0.3777,0.2955],[0.4094,0.2786],[0.4137,0.2779]],[[0.5742,0.2779],[0.5768,0.2772],[0.5991,0.2877],[0.6172,0.2997],[0.6172,0.3018],[0.5906,0.3131],[0.5871,0.3131],[0.5742,0.3047]],[[0.3099,0.225],[0.3511,0.2673],[0.3536,0.268],[0.3528,0.2708],[0.3485,0.2722],[0.3296,0.2546],[0.321,0.2405],[0.309,0.2278]],[[0.2352,0.2003],[0.2395,0.1996],[0.2412,0.2017],[0.2532,0.2059],[0.2541,0.2087],[0.2781,0.232],[0.2781,0.2341],[0.2755,0.2348],[0.2618,0.2257],[0.2369,0.2045]],[[0.5785,0.1876],[0.5854,0.1975],[0.5854,0.2094],[0.5828,0.2172],[0.5751,0.2236],[0.576,0.1883]],[[0.4386,0.1114],[0.4403,0.1128],[0.4386,0.1206],[0.4412,0.1185],[0.4472,0.1192],[0.4541,0.1234],[0.4438,0.1241],[0.4352,0.1298],[0.4343,0.134],[0.4421,0.1389],[0.4309,0.1439],[0.4266,0.1509],[0.424,0.1488],[0.4223,0.1544],[0.4155,0.1375],[0.4112,0.1326],[0.4112,0.1283],[0.4034,0.1206],[0.4043,0.1164],[0.4017,0.1142],[0.4043,0.1135],[0.4086,0.1171],[0.4077,0.1199],[0.4103,0.1192],[0.4189,0.1269],[0.4266,0.1276],[0.4335,0.122],[0.4335,0.1185],[0.43,0.1157]],[[0.5476,0.0889],[0.5691,0.091],[0.5888,0.1008],[0.5957,0.1086],[0.5957,0.1121],[0.5828,0.1255],[0.5708,0.1453],[0.5657,0.1474],[0.5579,0.1417],[0.5605,0.1333],[0.5579,0.1312],[0.5562,0.1319],[0.5545,0.1283],[0.5571,0.1248],[0.5622,0.1276],[0.5708,0.1262],[0.5768,0.1206],[0.5777,0.1164],[0.5871,0.1121],[0.5871,0.1079],[0.5845,0.1044],[0.5631,0.0931],[0.5554,0.091],[0.5476,0.0917],[0.5459,0.0903]],[[0.4609,0.0769],[0.4704,0.0606],[0.4876,0.0458],[0.4936,0.048],[0.4996,0.0458],[0.5004,0.0494],[0.5073,0.0522],[0.521,0.0656],[0.5279,0.0769],[0.5279,0.0811],[0.5236,0.0818],[0.5116,0.0783],[0.5073,0.0677],[0.4953,0.0536],[0.4901,0.0564],[0.4833,0.0649],[0.4755,0.0797],[0.473,0.079],[0.4627,0.0825]]]};
    const toXY = ([u, v]) => [(u - 0.5) * CW, (0.5 - v) * CH];
    const cShape = new THREE.Shape();
    outline.outer.forEach((p, i) => { const [x, y] = toXY(p); if (i === 0) cShape.moveTo(x, y); else cShape.lineTo(x, y); });
    cShape.closePath();
    for (const hp of outline.holes) {
      const path = new THREE.Path();
      hp.forEach((p, i) => { const [x, y] = toXY(p); if (i === 0) path.moveTo(x, y); else path.lineTo(x, y); });
      path.closePath();
      cShape.holes.push(path);
    }
    crossGoldMat = new THREE.MeshStandardMaterial({ color: 0xd9a53c, metalness: 0.88, roughness: 0.26, emissive: 0x7a4f0c, emissiveIntensity: 0.5 });
    const crossGeo = new THREE.ExtrudeGeometry(cShape, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 2, curveSegments: 1 });
    const crossBody = new THREE.Mesh(crossGeo, crossGoldMat);
    crossBody.position.set(0, CY, -0.14);
    crossBody.castShadow = true; crossBody.receiveShadow = true;
    g.add(crossBody);
    /* 앞면 — 고화질 누끼 텍스처 (빛살·후광 반투명 포함) */
    crossFaceMat = new THREE.MeshBasicMaterial({ map: null, color: 0xffffff, transparent: true, alphaTest: 0.012, depthWrite: false, toneMapped: false, fog: true, side: THREE.DoubleSide });
    crossFaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), crossFaceMat);
    crossFaceMesh.position.set(0, CY, 0.35);
    crossFaceMesh.renderOrder = 2;
    crossFaceMesh.visible = false;          /* 텍스처 로드 완료 후 표시 */
    g.add(crossFaceMesh);
    /* 십자가 앞 광채 스프라이트 */
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe29a }));
    core.scale.set(9, 12, 1); core.position.set(0, 13.4, 1.0); g.add(core);
    sanctuary.userData.crossGlow = core;
    /* 십자가 발치 촛대 장식 */
    for (const s of [-1, 1]) {
      Box(0.4, 2.2, 0.4, M.gold, s * 5.4, P.h + 1.1, -82.6, { parent: sanctuary });
      for (const k of [-1, 0, 1]) {
        Cyl(0.09, 0.09, 0.5, 8, M.wax, s * 5.4 + k * 0.45, P.h + 2.4, -82.6, { parent: sanctuary });
        const fl = mesh(new THREE.SphereGeometry(0.11, 8, 6), M.flame, s * 5.4 + k * 0.45, P.h + 2.76, -82.6, { parent: sanctuary });
        fl.scale.set(0.7, 1.4, 0.7);
      }
    }
  }

  /* 후광(로즈) 창문 — 십자가 위 */
  {
    const roseMat = new THREE.MeshStandardMaterial({ map: T.rose, emissiveMap: T.rose, emissive: 0xffffff, emissiveIntensity: 0.7, transparent: true, alphaTest: 0.3, roughness: 0.4 });
    glassMats.push(roseMat);
    const rose = mesh(new THREE.CircleGeometry(4.4, 48), roseMat, 0, 25.4, -83.32, { parent: sanctuary });
  }

  /* 천장에서 내려오는 성스러운 빛기둥 (광선 콘) */
  const beamMats = [];
  {
    const mkBeam = (rTop, rBot, h, opacity) => {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, 40, 1, true);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(0xffe9b8) }, uOpacity: { value: opacity }, uTime: { value: 0 }, uBase: { value: 1.1 }, uTop: { value: 1.1 + h } },
        vertexShader: `varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uBase; uniform float uTop; varying vec3 vW; varying vec2 vUv;
          void main(){
            float t = clamp((vW.y - uBase) / (uTop - uBase), 0.0, 1.0);
            float streak = 0.78 + 0.22 * sin(vUv.x * 90.0 + uTime * 0.7) * sin(vUv.x * 37.0 - uTime * 0.4);
            float edge = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
            float a = uOpacity * (0.34 + 0.66 * pow(t, 1.3)) * streak * edge;
            gl_FragColor = vec4(uColor, a);
          }`
      });
      const m = new THREE.Mesh(geo, mat);
      return m;
    };
    const beamOuter = mkBeam(2.2, 9.5, 29.2, 0.17);
    beamOuter.position.set(0, 1.1 + 29.2 / 2, -75.2);
    sanctuary.add(beamOuter);
    beamMats.push(beamOuter.material);
    const beamInner = mkBeam(1.0, 4.4, 29.2, 0.13);
    beamInner.position.set(0, 1.1 + 29.2 / 2, -75.2);
    sanctuary.add(beamInner);
    beamMats.push(beamInner.material);
    /* 단상 위 빛 원형 웅덩이 */
    const poolMat = new THREE.MeshBasicMaterial({ map: T.glow, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe4a8 });
    const pool = mesh(new THREE.CircleGeometry(8, 40), poolMat, 0, P.h + 0.06, -75.2, { rx: -Math.PI / 2, parent: sanctuary });
    sanctuary.userData.poolMat = poolMat;
    /* 빛기둥 속 먼지·빛 입자 */
    const N = 150;
    const pos = new Float32Array(N * 3);
    const rnd = mulberry(4242);
    for (let i = 0; i < N; i++) {
      const yy = 2 + rnd() * 26;
      const rr = (0.6 + (yy / 28) * 6.2) * Math.sqrt(rnd());
      const a = rnd() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = yy; pos[i * 3 + 2] = -75.2 + Math.sin(a) * rr;
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: 0xfff0c8, size: 0.26, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const motes = new THREE.Points(pg, pm);
    sanctuary.add(motes);
    updaters.push((dt, t) => {
      const arr = pg.attributes.position.array;
      for (let i = 0; i < N; i++) {
        arr[i * 3 + 1] += dt * (0.25 + (i % 5) * 0.06);
        arr[i * 3] += Math.sin(t * 0.4 + i) * dt * 0.12;
        if (arr[i * 3 + 1] > 28.5) arr[i * 3 + 1] = 1.6;
      }
      pg.attributes.position.needsUpdate = true;
    });
  }

  /* 제단 상 (백대리석 + 금장식 + 꽃·촛불·성경) */
  const altarPos = { x: 0, z: -77.2 };
  {
    const g = new THREE.Group(); g.position.set(0, P.h, -77.2); sanctuary.add(g);
    Box(6.4, 1.1, 1.9, M.marble, 0, 0.55, 0, { parent: g, cast: true });
    Box(6.9, 0.16, 2.3, M.marble, 0, 1.16, 0, { parent: g, cast: true });
    Box(6.6, 0.1, 2.1, M.gold, 0, 1.06, 0, { parent: g });
    /* 제단 앞 금빛 십자가 문양 */
    Box(0.16, 0.72, 0.06, M.gold, 0, 0.58, 0.97, { parent: g });
    Box(0.5, 0.16, 0.06, M.gold, 0, 0.74, 0.97, { parent: g });
    /* 흰 제단보 */
    Box(6.5, 0.78, 0.1, stdMat(0xfbf6ea, { roughness: 0.9 }), 0, 0.66, 1.02, { parent: g });
    for (let i = -2; i <= 2; i++) Box(0.1, 0.8, 0.12, M.gold, i * 1.5, 0.62, 1.03, { parent: g });
    /* 제단 위 성경 + 촛대 + 꽃 */
    const bible = new THREE.Group(); bible.position.set(0, 1.24, 0.1); g.add(bible);
    Box(1.05, 0.14, 0.76, stdMat(0x6f1d22, { roughness: 0.7 }), 0, 0.08, 0, { parent: bible });
    Box(0.98, 0.1, 0.7, stdMat(0xfff8e8, { roughness: 0.9 }), 0, 0.1, 0.01, { parent: bible });
    Box(0.16, 0.03, 0.4, M.gold, 0, 0.16, 0, { parent: bible });
    Box(0.42, 0.03, 0.13, M.gold, 0, 0.16, 0.02, { parent: bible });
    /* 제단 촛대 2 + 촛불 6 */
    for (const s of [-1, 1]) {
      Cyl(0.06, 0.14, 1.15, 10, M.gold, s * 2.5, 1.75, 0, { parent: g });
      Cyl(0.34, 0.1, 0.1, 10, M.gold, s * 2.5, 1.31, 0, { parent: g });
      for (const k of [-1, 0, 1]) {
        const cx = s * 2.5 + k * 0.3;
        Cyl(0.045, 0.05, 0.42, 8, M.wax, cx, 2.48, 0, { parent: g });
        const fl = mesh(new THREE.SphereGeometry(0.075, 8, 6), M.flame, cx, 2.78, 0, { parent: g });
        fl.scale.set(0.7, 1.55, 0.7);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
        gl.scale.set(0.9, 0.9, 1); gl.position.set(cx, 2.8, 0); g.add(gl);
      }
    }
    /* 제단 꽃 화분 (백합 · 장미) — 꽃·잎은 InstancedMesh */
    function bouquet(bx, bz, by, s = 1, parentG = g) {
      const bg = new THREE.Group(); bg.position.set(bx, by, bz); parentG.add(bg);
      Cyl(0.26 * s, 0.2 * s, 0.42 * s, 12, stdMat(0xf1ede4, { roughness: 0.5 }), 0, 0.21 * s, 0, { parent: bg, cast: true });
      const rnd = mulberry(Math.floor(bx * 100 + bz * 13 + 7) + 300);
      const palette = [0xffffff, 0xffd1dc, 0xff8fa8, 0xfff3c4, 0xffe066, 0xf7b2d0];
      const N = 16, LF = 8;
      const fI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), N);
      const lI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), M.leaf, LF);
      const d = new THREE.Object3D(); const col = new THREE.Color();
      for (let i = 0; i < N; i++) {
        const a = rnd() * Math.PI * 2, rr = rnd() * 0.42 * s;
        const fy = 0.5 * s + rnd() * 0.55 * s; const sc = (0.1 + rnd() * 0.07) * s;
        d.position.set(Math.cos(a) * rr, fy, Math.sin(a) * rr); d.rotation.set(0, 0, 0); d.scale.setScalar(sc); d.updateMatrix(); fI.setMatrixAt(i, d.matrix);
        col.setHex(palette[Math.floor(rnd() * palette.length)]); fI.setColorAt(i, col);
      }
      for (let i = 0; i < LF; i++) {
        const a = rnd() * Math.PI * 2, rr = rnd() * 0.4 * s;
        d.position.set(Math.cos(a) * rr, 0.46 * s + rnd() * 0.2 * s, Math.sin(a) * rr);
        d.rotation.set(0, a, 0); d.scale.set(0.176 * s, 0.055 * s, 0.11 * s); d.updateMatrix(); lI.setMatrixAt(i, d.matrix);
      }
      fI.instanceMatrix.needsUpdate = true; if (fI.instanceColor) fI.instanceColor.needsUpdate = true;
      lI.instanceMatrix.needsUpdate = true;
      bg.add(fI, lI);
      return bg;
    }
    sanctuary.userData.bouquet = bouquet;
    bouquet(-1.5, 0.25, 1.24, 1.0); bouquet(1.5, 0.25, 1.24, 1.0);
    /* 단상 위 대형 꽃 화분 (제단 양옆) */
    for (const s of [-1, 1]) {
      bouquet(s * 4.4, -75.4, P.h, 2.1, sanctuary);
      bouquet(s * 4.4 - 0.9 * s, -74.6, P.h, 1.6, sanctuary);
      colliders.circles.push({ x: s * 4.4, z: -75.0, r: 1.5 });
    }
    colliders.rects.push({ x0: -3.7, x1: 3.7, z0: -78.5, z1: -75.9 });    colliders.rects.push({ x0: -3.7, x1: 3.7, z0: -78.5, z1: -75.9 });
  }

  /* 대형 촛대 (제단 양옆 바닥 촛대 2기 — 5촛불) */
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 9.6, P.h, -68.4); interior.add(g);
    Cyl(0.55, 0.7, 0.22, 12, M.gold, 0, 0.11, 0, { parent: g, cast: true });
    Cyl(0.09, 0.14, 2.5, 10, M.gold, 0, 1.45, 0, { parent: g, cast: true });
    Box(1.8, 0.1, 0.12, M.gold, 0, 2.68, 0, { parent: g });
    for (const k of [-2, -1, 0, 1, 2]) {
      const cx = k * 0.42;
      Cyl(0.09, 0.11, 0.14, 8, M.gold, cx, 2.8, 0, { parent: g });
      Cyl(0.05, 0.055, 0.62, 8, M.wax, cx, 3.16, 0, { parent: g });
      const fl = mesh(new THREE.SphereGeometry(0.085, 8, 6), M.flame, cx, 3.54, 0, { parent: g });
      fl.scale.set(0.7, 1.55, 0.7);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
      gl.scale.set(1.0, 1.0, 1); gl.position.set(cx, 3.56, 0); g.add(gl);
    }
    colliders.circles.push({ x: s * 9.6, z: -68.4, r: 1.0 });
  }

  /* ── 강대상(설교단) + 목사님 자리 ── */
  {
    const g = new THREE.Group(); g.position.set(0, P.h, -69.5); interior.add(g);
    Box(2.9, 0.35, 1.7, M.marble, 0, 0.175, 0, { parent: g, cast: true });
    Box(2.4, 1.15, 1.3, M.woodDark, 0, 0.95, 0, { parent: g, cast: true });
    Box(2.7, 0.14, 1.55, M.marble, 0, 1.58, 0, { parent: g, cast: true });
    /* 경사 책상면 + 성경 */
    const slope = Box(1.4, 0.08, 0.92, M.wood, 0, 1.72, 0.1, { parent: g });
    slope.rotation.x = 0.35;
    Box(0.9, 0.1, 0.62, stdMat(0xfff8e8), 0, 1.79, 0.12, { parent: g, rx: 0.35 });
    Box(0.44, 0.03, 0.1, M.gold, 0, 1.84, 0.1, { parent: g });
    Box(0.1, 0.03, 0.3, M.gold, 0, 1.84, 0.1, { parent: g });
    /* 앞면 금빛 십자가 + 천 */
    Box(0.14, 0.62, 0.05, M.gold, 0, 0.95, 0.68, { parent: g });
    Box(0.42, 0.14, 0.05, M.gold, 0, 1.08, 0.68, { parent: g });
    Box(1.5, 0.42, 0.06, stdMat(0xfbf6ea, { roughness: 0.9 }), 0, 1.28, 0.67, { parent: g });
    /* 마이크 */
    Cyl(0.02, 0.02, 0.5, 6, M.iron, 0.55, 1.9, 0.18, { parent: g, rz: 0.25 });
    mesh(new THREE.SphereGeometry(0.045, 8, 6), M.iron, 0.6, 2.14, 0.2, { parent: g });
    colliders.rects.push({ x0: -1.85, x1: 1.85, z0: -70.6, z1: -68.4 });
  }

  /* ── 대형 파이프 오르간 (뒷벽 십자가 좌우) ── */
  {
    function makeOrgan(side) {
      const g = new THREE.Group();
      const x0 = side < 0 ? -17.8 : 7.2; /* 폭 10.6 */
      g.position.set(side < 0 ? -12.5 : 12.5, 0, -83.05);
      interior.add(g);
      const ow = 10.4;
      /* 나무 케이스 */
      Box(ow + 0.6, 13.2, 0.8, M.woodDark, 0, 9.4, -0.3, { parent: g, cast: true });
      Box(ow + 0.9, 0.6, 1.1, M.woodDark, 0, 3.0, -0.1, { parent: g, cast: true });
      Box(ow + 0.9, 0.5, 1.0, M.gold, 0, 15.8, -0.1, { parent: g });
      /* 파이프 인스턴스 (금빛 다발 33개) */
      const N = 33;
      const pipeGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
      const pipeMat = new THREE.MeshStandardMaterial({ color: 0xffd46b, metalness: 0.88, roughness: 0.22, emissive: 0xffbf3e, emissiveIntensity: 0.32 });
      limeGlassMats.push(pipeMat);
      const inst = new THREE.InstancedMesh(pipeGeo, pipeMat, N);
      inst.castShadow = false;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        /* 3개 탑 형태: 가운데 탑이 가장 높음 */
        const tower = Math.abs(u - 0.5);
        const hBase = 12.0 - tower * 6.0; /* 양끝 6m, 중앙 12m */
        const arch = 1.2 * Math.sin(u * Math.PI * 6) * 0.5;
        const h = hBase + arch + ((i * 37) % 7) * 0.16;
        const rad = 0.17 + (i % 3 === 0 ? 0.05 : 0);
        dummy.position.set(-ow / 2 + 0.55 + u * (ow - 1.1), 3.35 + h / 2, 0.06);
        dummy.scale.set(rad, h, rad);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      g.add(inst);
      /* 파이프 입 (어둠) */
      for (let k = 0; k < 3; k++) {
        Box(0.9, 0.5, 0.2, stdMat(0x1a120c), -3.3 + k * 3.3, 4.4, 0.5, { parent: g });
      }
      /* 오르간 건반대 */
      Box(2.8, 0.28, 0.7, M.wood, 0, 3.6, 0.5, { parent: g });
      Box(2.5, 0.06, 0.3, stdMat(0xfff8e8), 0, 3.78, 0.55, { parent: g });
    }
    makeOrgan(-1);
    makeOrgan(1);
  }

  /* ── 고딕 아치 기둥 & 천장 리브 (기둥은 InstancedMesh) ── */
  {
    const colZ = [-14.5, -25, -36, -47, -58, -69, -79];
    const colMat = stdMat(0xf1ece0, { roughness: 0.75 });
    const n = colZ.length * 2;
    const shaftI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.46, 0.54, NAVE.wallH - 0.6, 14), colMat, n);
    const baseI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.78, 0.5, 14), colMat, n);
    const capI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.6, 0.22, 12), colMat, n);
    const capGoldI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.76, 0.5, 0.55, 14), M.gold, n);
    const archI = new THREE.InstancedMesh(new THREE.TorusGeometry(0.8, 0.16, 6, 14, Math.PI), M.gold, n);
    shaftI.castShadow = true;
    const d = new THREE.Object3D(); let ci = 0;
    for (const z of colZ) {
      for (const s of [-1, 1]) {
        const x = s * (NAVE.floorX - 0.32);
        d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
        d.position.set(x, (NAVE.wallH - 0.6) / 2 + 0.3, z); d.updateMatrix(); shaftI.setMatrixAt(ci, d.matrix);
        d.position.set(x, 0.25, z); d.updateMatrix(); baseI.setMatrixAt(ci, d.matrix);
        d.position.set(x, NAVE.wallH - 0.75, z); d.updateMatrix(); capI.setMatrixAt(ci, d.matrix);
        d.position.set(x, NAVE.wallH - 0.35, z); d.updateMatrix(); capGoldI.setMatrixAt(ci, d.matrix);
        d.position.set(s * (NAVE.floorX - 0.4), NAVE.wallH - 1.2, z); d.rotation.set(0, Math.PI / 2, 0); d.updateMatrix(); archI.setMatrixAt(ci, d.matrix);
        ci++;
      }
      /* 천장 가로 리브 */
      const pts = [];
      for (let k = -6; k <= 6; k++) {
        const xx = (k / 6) * (NAVE.floorX - 0.3);
        const yy = NAVE.ridgeH - (Math.abs(xx) / NAVE.floorX) * (NAVE.ridgeH - NAVE.wallH) - 0.55;
        pts.push(new THREE.Vector3(xx, yy, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.28, 6, false), stdMat(0xe8dfcc, { roughness: 0.8 }));
      interior.add(rib);
    }
    [shaftI, baseI, capI, capGoldI, archI].forEach((im) => { im.instanceMatrix.needsUpdate = true; interior.add(im); });
  }

  /* ── 대형 금빛 샹들리에 5기 (InstancedMesh 일괄) ── */
  const chandelierGroups = [];
  const chandGlows = [];
  {
    const defs = [[-20, 15.5, 0.85], [-33, 15.5, 1.0], [-46, 15.5, 1.0], [-59, 15.0, 1.05], [-71.5, 16.5, 1.3]];
    const d2 = new THREE.Object3D();
    const put2 = (arr, x, y, z, sx = 1, sy = 1, sz = 1) => { d2.position.set(x, y, z); d2.scale.set(sx, sy, sz); d2.rotation.set(0, 0, 0); d2.updateMatrix(); arr.push(d2.matrix.clone()); };
    defs.forEach(([z, y, scale]) => {
      const g = new THREE.Group(); g.position.set(0, y, z); interior.add(g); chandelierGroups.push(g);
      /* 사슬 · 캐노피 · 중심 기둥 · 황금 구슬 */
      Cyl(0.05, 0.05, NAVE.ridgeH - y - 1.2, 6, M.brass, 0, (NAVE.ridgeH - y - 1.2) / 2 + 0.6, 0, { parent: g });
      Cyl(0.5, 0.22, 0.4, 10, M.gold, 0, NAVE.ridgeH - y - 0.3, 0, { parent: g });
      Cyl(0.12, 0.16, 2.6 * scale, 10, M.gold, 0, 0, 0, { parent: g });
      mesh(new THREE.SphereGeometry(0.42 * scale, 14, 10), M.gold, 0, -1.25 * scale, 0, { parent: g });
      mesh(new THREE.SphereGeometry(0.3 * scale, 12, 8), M.gold, 0, 1.05 * scale, 0, { parent: g });
      const cup = [], wax = [], bulb = [], drop = [];
      for (const [rr, yy, cnt] of [[2.7 * scale, -0.2, 12], [1.65 * scale, 0.55 * scale, 8]]) {
        mesh(new THREE.TorusGeometry(rr, 0.11, 8, 36), M.gold, 0, yy, 0, { parent: g, rx: Math.PI / 2 });
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2;
          Box(rr, 0.06, 0.06, M.gold, Math.cos(a) * rr / 2, yy, Math.sin(a) * rr / 2, { parent: g, ry: -a });
        }
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr;
          put2(cup, cx, yy + 0.17, cz);
          put2(wax, cx, yy + 0.42, cz);
          put2(bulb, cx, yy + 0.66, cz, 0.75, 1.5, 0.75);
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        put2(drop, Math.cos(a) * 0.9 * scale, -0.55 * scale, Math.sin(a) * 0.9 * scale);
      }
      const addI = (geo, mat, arr) => {
        const im = new THREE.InstancedMesh(geo, mat, arr.length);
        arr.forEach((m, i) => im.setMatrixAt(i, m));
        im.instanceMatrix.needsUpdate = true;
        g.add(im);
      };
      addI(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 8), M.gold, cup);
      addI(new THREE.CylinderGeometry(0.035, 0.04, 0.3, 8), M.wax, wax);
      addI(new THREE.SphereGeometry(0.075, 8, 6), M.glassFlame, bulb);
      addI(new THREE.SphereGeometry(0.1, 8, 6), M.gold, drop);
      /* 샹들리에당 은은한 금빛 후광 1개 */
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd28a }));
      gl.scale.set(7.5 * scale, 7.5 * scale, 1); gl.position.set(0, 0.2, 0); g.add(gl);
      chandGlows.push(gl);
    });
  }

  /* ── 성가대석 + 그랜드 피아노 ── */
  {
    /* 성가대석 (단상 오른쪽) */
    const g = new THREE.Group(); g.position.set(8.6, P.h, -76.6); interior.add(g);
    Box(5.2, 0.34, 1.6, M.woodDark, 0, 0.17, -1.4, { parent: g, cast: true });
    Box(5.2, 0.34, 1.6, M.wood, 0, 0.54, -2.75, { parent: g, cast: true });
    for (let i = 0; i < 2; i++) Box(5.2, 1.15, 0.14, M.woodDark, 0, 0.845 + i * 0.37, -3.5, { parent: g, cast: true });
    for (const s of [-1, 1]) Box(0.16, 1.2, 3.3, M.woodDark, s * 2.6, 0.6, -1.9, { parent: g, cast: true });
    /* 찬양집 */
    const bookCols = [0x8f1c22, 0x1e4a8a, 0x2f6a4f, 0xb07a24, 0x6a4b9a];
    for (let i = 0; i < 10; i++) {
      const bx = -2.1 + i * 0.46;
      const bb = Box(0.26, 0.36, 0.06, stdMat(bookCols[i % bookCols.length], { roughness: 0.8 }), bx, 0.86 + (i % 2) * 0.04, -2.5, { parent: g });
      bb.rotation.x = -0.35;
    }
    colliders.rects.push({ x0: 5.9, x1: 11.4, z0: -80.6, z1: -74.9 });

    /* 그랜드 피아노 (단상 왼쪽) */
    const pg = new THREE.Group(); pg.position.set(-8.3, P.h, -72.6); pg.rotation.y = 0.62; interior.add(pg);
    const blackLacquer = new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.45, roughness: 0.16 });
    Box(3.0, 0.5, 1.65, blackLacquer, 0, 1.05, 0, { parent: pg, cast: true });
    /* 뚜껑 (열림) */
    const lid = new THREE.Group(); lid.position.set(0, 1.32, -0.82); lid.rotation.x = -0.62; pg.add(lid);
    Box(3.0, 0.07, 1.7, blackLacquer, 0, 0.0, 0.85, { parent: lid });
    Cyl(0.035, 0.035, 0.95, 6, M.gold, 1.15, 0.45, 0.7, { parent: lid });
    /* 건반 */
    Box(1.9, 0.1, 0.3, stdMat(0xfffbf0), 0, 1.06, 0.94, { parent: pg });
    Box(1.86, 0.06, 0.14, stdMat(0x16161a), 0, 1.13, 0.86, { parent: pg });
    /* 악보대 */
    const stand = Box(1.2, 0.6, 0.05, blackLacquer, 0, 1.5, 0.62, { parent: pg });
    stand.rotation.x = -0.25;
    Box(0.6, 0.42, 0.03, stdMat(0xfff8e8), 0, 1.52, 0.66, { parent: pg, rx: -0.25 });
    /* 다리 3개 */
    for (const [lx, lz] of [[-1.2, 0.55], [1.2, 0.55], [0, -0.6]]) {
      Cyl(0.06, 0.09, 0.82, 8, blackLacquer, lx, 0.4, lz, { parent: pg, cast: true });
      Cyl(0.13, 0.16, 0.08, 8, M.gold, lx, 0.04, lz, { parent: pg });
    }
    /* 페달 */
    Box(0.7, 0.05, 0.3, M.gold, 0, 0.14, 0.4, { parent: pg });
    /* 피아노 의자 */
    Box(1.1, 0.12, 0.38, blackLacquer, 0, 0.6, 1.55, { parent: pg });
    for (const s of [-1, 1]) Box(0.08, 0.56, 0.34, blackLacquer, s * 0.45, 0.3, 1.55, { parent: pg });
    colliders.circles.push({ x: -8.3, z: -72.4, r: 2.0 });
  }

  /* ── 장의자 (InstancedMesh 52개) ── */
  {
    const rows = PEW_ROWS;
    const count = rows * PEW_BLOCKS.length;
    const seatG = new THREE.BoxGeometry(1, 0.1, 0.64);
    const backG = new THREE.BoxGeometry(1, 0.82, 0.1);
    const kneeG = new THREE.BoxGeometry(1, 0.08, 0.16);
    const endG = new THREE.BoxGeometry(0.13, 1.08, 0.74);
    const seatI = new THREE.InstancedMesh(seatG, M.wood, count);
    const backI = new THREE.InstancedMesh(backG, M.wood, count);
    const kneeI = new THREE.InstancedMesh(kneeG, M.woodDark, count);
    const endI = new THREE.InstancedMesh(endG, M.woodDark, count * 2);
    [seatI, backI, kneeI, endI].forEach((im) => { im.castShadow = true; im.receiveShadow = true; });
    const dummy = new THREE.Object3D();
    let k = 0, ek = 0;
    for (let r = 0; r < rows; r++) {
      const z = PEW_Z0 - r * PEW_DZ;
      for (const b of PEW_BLOCKS) {
        /* 좌석 */
        dummy.position.set(b.cx, 0.52, z); dummy.scale.set(b.w, 1, 1); dummy.updateMatrix(); seatI.setMatrixAt(k, dummy.matrix);
        /* 등받이 (뒤쪽 +Z) */
        dummy.position.set(b.cx, 0.93, z + 0.31); dummy.scale.set(b.w, 1, 1); dummy.updateMatrix(); backI.setMatrixAt(k, dummy.matrix);
        /* 발받침 */
        dummy.position.set(b.cx, 0.16, z - 0.42); dummy.scale.set(b.w - 0.1, 1, 1); dummy.updateMatrix(); kneeI.setMatrixAt(k, dummy.matrix);
        /* 옆 판 */
        for (const s of [-1, 1]) {
          dummy.position.set(b.cx + s * (b.w / 2 + 0.03), 0.54, z + 0.04); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); endI.setMatrixAt(ek++, dummy.matrix);
        }
        /* 좌석 앞면 장식 금띠 */
        k++;
      }
    }

    /* ── v1.0.4 — 장의자 좌석 그리드(286석)와 통로 앵커(78곳) ──
       기존에는 통로 끝자리 6곳(78석)만 앉을 수 있고 NPC들도 같은 x선에 일렬로 앉아 겹쳤다.
       이제 블록의 모든 자리를 좌석으로 정의하고, 통로 한가운데(standX/standZ)에서
       그 통로에 가장 가까운 빈자리로 안내한다. 일어설 때는 통로 좌표 그대로 안전하다. */
    for (let r = 0; r < rows; r++) {
      const z = PEW_Z0 - r * PEW_DZ;
      for (const side of [-1, 1]) {
        for (const b of PEW_BLOCKS) {
          if (b.side !== side) continue;
          const cols = PEW_COLS[b.block];
          for (let i = 0; i < cols; i++) {
            const x = +(b.cx + b.side * (i - (cols - 1) / 2) * PEW_PITCH).toFixed(2);
            /* 이 자리를 쓰는 통로: 블록0은 중앙(3.05)·블록 사이(10.45), 블록1은 블록 사이(10.45)·측면(16.8) 중 가까운 쪽 */
            const cand = b.block === 0 ? [AISLE_X[0], AISLE_X[1]] : [AISLE_X[1], AISLE_X[2]];
            const ax = Math.abs(Math.abs(x) - cand[0]) <= Math.abs(Math.abs(x) - cand[1]) ? cand[0] : cand[1];
            pewSeats.push({
              id: `pew:${r}:${side > 0 ? 'R' : 'L'}:${b.block}:${i}`,
              x, z, row: r, side, block: b.block, col: i,
              aisleX: side * ax, ry: Math.PI
            });
          }
        }
      }
      /* 통로 앵커 6곳(한 줄에 좌우 3곳) — 좌석은 통로에 가까운 순으로 정렬 */
      for (const side of [-1, 1]) {
        for (const ax of AISLE_X) {
          const standX = side * ax;
          const seats = pewSeats
            .filter((s) => s.row === r && s.aisleX === standX)
            .sort((a, b2) => Math.abs(a.x - standX) - Math.abs(b2.x - standX) || a.x - b2.x);
          seatSpots.push({
            id: `aisle:${r}:${side > 0 ? 'R' : 'L'}:${ax}`,
            standX, standZ: z, ry: Math.PI,
            seatX: seats[0] ? seats[0].x : standX, seatZ: z,
            seatIds: seats.map((s) => s.id)
          });
        }
      }
    }
    [seatI, backI, kneeI, endI].forEach((im) => { im.instanceMatrix.needsUpdate = true; interior.add(im); });
    /* 장의자 충돌 박스 */
    for (let r = 0; r < rows; r++) {
      const z = PEW_Z0 - r * PEW_DZ;
      for (const b of PEW_BLOCKS) {
        colliders.rects.push({ x0: b.cx - b.w / 2 - 0.15, x1: b.cx + b.w / 2 + 0.15, z0: z - 0.5, z1: z + 0.52 });
      }
    }
  }

  /* ── 벽면 성화 · 말씀 액자 ── */
  {
    const frameZ = [-25, -37, -48.5, -59.5, -14.5];
    let fi = 0;
    for (const z of frameZ) {
      for (const s of [-1, 1]) {
        const tex = T.frames[(fi + (s > 0 ? 1 : 0)) % T.frames.length];
        const x = s * (NAVE.floorX - 0.09);
        const w = 4.0, h = 2.5;
        mesh(new THREE.PlaneGeometry(w + 0.3, h + 0.3), M.gold, x, 5.9, z, { parent: interior, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
        mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: true }), x + s * 0.02, 5.9, z, { parent: interior, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
      fi++;
    }
  }

  /* ── 본당 입구 뒷벽(정문 위쪽 벽면) 장식 (v1.0.1) ──
     대형 로즈 윈도우 · 고딕 석재 몰딩 · 2층 성가대 발코니 · 성화/말씀 액자 · 금빛 벽부 촛대 */
  {
    const WZ = -10.8;                        /* 입구 게이블 벽 실내면 (본당은 –Z 쪽) */
    const RY = Math.PI;                      /* –Z(본당 안)을 바라보도록 */
    const RCX = 0, RCY = 21.6, RR = 4.6;     /* 로즈 윈도우 중심 · 반지름 */

    /* (1) 좌우 하단 석재 기단 띠 · 상단 코니스 띠 */
    for (const s of [-1, 1]) {
      Box(16.2, 1.4, 0.3, M.stoneDark, s * 10.7, 0.7, WZ - 0.15, { parent: interior });
      Box(16.2, 0.12, 0.34, M.gold, s * 10.7, 1.46, WZ - 0.17, { parent: interior });
    }
    Box(38.6, 0.5, 0.34, M.ivoryDark, 0, 16.25, WZ - 0.17, { parent: interior });
    Box(38.6, 0.1, 0.38, M.gold, 0, 16.55, WZ - 0.18, { parent: interior });

    /* (2) 좌우 대형 고딕 스테인드글라스 창 (창마다 다른 팔레트) */
    for (const s of [-1, 1]) {
      const cx = s * 14.3, cy = 8.6, ww = 4.6, wh = 11.8;
      const tex = T.glass[s < 0 ? 0 : 1];
      const gm = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35, alphaTest: 0.4 });
      glassMats.push(gm);
      mesh(new THREE.PlaneGeometry(ww, wh), gm, cx, cy, WZ - 0.07, { parent: interior, ry: RY });
      for (const sd of [-1, 1]) Box(0.34, wh, 0.36, M.stoneDark, cx + sd * (ww / 2 + 0.15), cy, WZ - 0.14, { parent: interior });
      Box(ww + 0.9, 0.42, 0.46, M.stoneDark, cx, cy - wh / 2 - 0.18, WZ - 0.2, { parent: interior });
      mesh(new THREE.TorusGeometry(ww / 2 + 0.15, 0.24, 8, 24, Math.PI), M.stoneDark, cx, cy + wh / 2 - ww / 2, WZ - 0.14, { parent: interior, ry: RY });
      mesh(new THREE.TorusGeometry(ww / 2 - 0.08, 0.07, 6, 24, Math.PI), M.gold, cx, cy + wh / 2 - ww / 2, WZ - 0.24, { parent: interior, ry: RY });
    }

    /* (3) 정문 좌우 성화 · 말씀 액자 (금빛 액자 + 고딕 아치 몰딩) */
    for (const s of [-1, 1]) {
      const fx = s * 5.6, fy = 5.3, fw = 2.9, fh = 1.82;
      mesh(new THREE.PlaneGeometry(fw + 0.34, fh + 0.34), M.gold, fx, fy, WZ - 0.1, { parent: interior, ry: RY });
      const ftex = T.frames[s < 0 ? 2 : 3];
      mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: ftex, fog: true }), fx, fy, WZ - 0.14, { parent: interior, ry: RY });
      const archY = fy + fh / 2 + 0.12;
      mesh(new THREE.TorusGeometry(1.62, 0.17, 8, 20, Math.PI), M.stoneDark, fx, archY, WZ - 0.16, { parent: interior, ry: RY });
      mesh(new THREE.TorusGeometry(1.45, 0.05, 6, 20, Math.PI), M.gold, fx, archY, WZ - 0.28, { parent: interior, ry: RY });
      for (const sd of [-1, 1]) {
        const cTop = archY + 0.04;
        Cyl(0.09, 0.11, cTop - 1.5, 8, M.stoneDark, fx + sd * 1.78, (cTop + 1.5) / 2, WZ - 0.16, { parent: interior });
        Box(0.3, 0.16, 0.3, M.gold, fx + sd * 1.78, cTop - 0.06, WZ - 0.16, { parent: interior });
      }
    }

    /* (4) 금빛 벽부 촛대 (좌우) — 은은한 불빛 */
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 9.6, 6.2, WZ - 0.02); interior.add(g);
      /* 벽면 백플레이트 */
      Box(0.62, 1.05, 0.14, M.gold, 0, 0, -0.07, { parent: g });
      Box(0.42, 0.85, 0.1, M.woodDark, 0, 0, -0.16, { parent: g });
      mesh(new THREE.SphereGeometry(0.15, 10, 8), M.goldBright, 0, 0.38, -0.22, { parent: g });
      /* 벽에서 뻗어 나오는 금빛 팔 */
      Box(0.12, 0.12, 0.72, M.gold, 0, -0.12, -0.46, { parent: g });
      Box(0.72, 0.1, 0.1, M.gold, 0, -0.12, -0.82, { parent: g });
      /* 촛대 3개 + 촛불 */
      for (const [dx, dy] of [[0, 0.18], [-0.34, -0.02], [0.34, -0.02]]) {
        Cyl(0.115, 0.085, 0.09, 8, M.gold, dx, dy - 0.14, -0.94, { parent: g });
        Cyl(0.055, 0.06, 0.44, 8, M.wax, dx, dy + 0.12, -0.94, { parent: g });
        const fl = mesh(new THREE.SphereGeometry(0.085, 8, 6), M.flame, dx, dy + 0.42, -0.94, { parent: g });
        fl.scale.set(0.7, 1.55, 0.7);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
        gl.scale.set(1.2, 1.2, 1); gl.position.set(dx, dy + 0.44, -0.94); g.add(gl);
        wallFlames.push({ flame: fl, glow: gl, base: 0.85, ph: wallFlames.length * 1.7 });
      }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc97a }));
      halo.scale.set(3.6, 3.6, 1); halo.position.set(0, 0.25, -0.6); g.add(halo);
      lampDrivenGlows.push({ mat: halo.material, base: 0.42, minK: 0.5, lampK: 0.6 });
    }

    /* (5) 2층 성가대 발코니 (원목 + 금빛 기둥) */
    {
      const BY = 12.15, BZ = WZ - 1.95;      /* 데크 윗면 높이 · 앞쪽 끝 z */
      /* 원목 데크 */
      Box(18.6, 0.32, 1.95, M.woodDark, 0, BY - 0.16, WZ - 0.975, { parent: interior, cast: true });
      /* 앞쪽 페시아 + 금띠 + 장식 구슬 */
      Box(18.7, 0.52, 0.18, M.woodDark, 0, BY - 0.42, BZ + 0.02, { parent: interior });
      Box(18.9, 0.13, 0.22, M.gold, 0, BY - 0.14, BZ - 0.01, { parent: interior });
      for (let i = -6; i <= 6; i++) mesh(new THREE.SphereGeometry(0.12, 8, 6), M.goldBright, i * 1.4, BY - 0.44, BZ - 0.08, { parent: interior });
      /* 석재 받침 꺽쇠 (코벨) 5개 + 금장 */
      for (const bx of [-8.2, -4.1, 0, 4.1, 8.2]) {
        Box(0.6, 0.72, 1.55, M.stoneDark, bx, BY - 0.68, WZ - 0.78, { parent: interior, cast: true });
        Box(0.4, 0.34, 0.95, M.gold, bx, BY - 0.4, WZ - 0.62, { parent: interior });
      }
      /* 앞쪽 난간 */
      const RZ = BZ + 0.16;
      Box(18.6, 0.14, 0.2, M.woodDark, 0, BY + 0.16, RZ, { parent: interior });
      Box(18.8, 0.2, 0.34, M.woodDark, 0, BY + 1.18, RZ, { parent: interior });
      Box(18.86, 0.07, 0.38, M.gold, 0, BY + 1.31, RZ, { parent: interior });
      /* 금빛 난간동자 (발루스터) */
      for (let i = 0; i <= 30; i++) {
        const x = -8.7 + i * 0.58;
        if (Math.abs(x) < 0.2 || Math.abs(Math.abs(x) - 4.4) < 0.2 || Math.abs(Math.abs(x) - 8.8) < 0.2) continue;
        Cyl(0.055, 0.065, 0.9, 8, M.gold, x, BY + 0.68, RZ, { parent: interior });
      }
      /* 원목 기둥 + 금빛 주두 */
      for (const px of [-8.9, -4.45, 0, 4.45, 8.9]) {
        Box(0.28, 1.34, 0.36, M.woodDark, px, BY + 0.67, RZ, { parent: interior });
        Box(0.34, 0.12, 0.4, M.gold, px, BY + 1.38, RZ, { parent: interior });
        mesh(new THREE.SphereGeometry(0.14, 10, 8), M.goldBright, px, BY + 1.52, RZ, { parent: interior });
      }
      /* 좌우 옆 난간 (벽까지) */
      for (const s of [-1, 1]) {
        Box(0.2, 0.2, 1.95, M.woodDark, s * 9.24, BY + 1.18, WZ - 0.975, { parent: interior });
        Box(0.2, 0.14, 1.95, M.woodDark, s * 9.24, BY + 0.16, WZ - 0.975, { parent: interior });
        for (let k = 0; k < 4; k++) Cyl(0.055, 0.06, 0.9, 8, M.gold, s * 9.24, BY + 0.68, WZ - 0.4 - k * 0.5, { parent: interior });
        Box(0.26, 1.46, 0.26, M.woodDark, s * 9.24, BY + 0.73, RZ, { parent: interior });
      }
      /* 발코니 중앙 금빛 십자가 문장 */
      Box(0.12, 0.66, 0.08, M.goldBright, 0, BY + 0.64, BZ - 0.08, { parent: interior });
      Box(0.42, 0.12, 0.08, M.goldBright, 0, BY + 0.76, BZ - 0.08, { parent: interior });
      /* 성가대 보면대 · 찬양집 */
      const bookCols = [0x8f1c22, 0x1e4a8a, 0x2f6a4f, 0xb07a24, 0x6a4b9a];
      for (let i = 0; i < 7; i++) {
        const bx = -6.3 + i * 2.1;
        Box(0.76, 0.06, 0.46, M.wood, bx, BY + 0.72, BZ + 0.62, { parent: interior });
        Box(0.1, 0.74, 0.1, M.woodDark, bx, BY + 0.36, BZ + 0.68, { parent: interior });
        const bk = Box(0.5, 0.36, 0.07, stdMat(bookCols[i % bookCols.length], { roughness: 0.8 }), bx, BY + 0.95, BZ + 0.64, { parent: interior });
        bk.rotation.x = -0.42;
      }
    }

    /* (6) 정문 입구 고딕 포털 몰딩 (석재 문틀 + 아치 + 팀파눔) */
    {
      for (const s of [-1, 1]) {
        Box(0.62, 8.5, 0.46, M.stoneDark, s * 2.82, 4.25, WZ - 0.23, { parent: interior, cast: true });
        Box(0.72, 0.24, 0.54, M.gold, s * 2.82, 8.42, WZ - 0.25, { parent: interior });
        Box(0.78, 0.42, 0.58, M.stoneDark, s * 2.82, 0.21, WZ - 0.25, { parent: interior });
      }
      mesh(new THREE.TorusGeometry(2.86, 0.28, 10, 28, Math.PI), M.stoneDark, 0, 8.5, WZ - 0.23, { parent: interior, ry: RY });
      mesh(new THREE.TorusGeometry(2.5, 0.08, 8, 28, Math.PI), M.gold, 0, 8.5, WZ - 0.36, { parent: interior, ry: RY });
      mesh(new THREE.CircleGeometry(2.4, 28, 0, Math.PI), M.ivoryDark, 0, 8.5, WZ - 0.08, { parent: interior, ry: RY });
      Box(0.2, 1.15, 0.14, M.gold, 0, 9.72, WZ - 0.2, { parent: interior });
      Box(0.72, 0.2, 0.14, M.gold, 0, 9.98, WZ - 0.2, { parent: interior });
    }

    /* (7) 대형 스테인드글라스 장미창 (로즈 윈도우) + 고딕 석재 트레이서리 */
    {
      const roseMat = new THREE.MeshStandardMaterial({ map: T.roseNave, emissiveMap: T.roseNave, emissive: 0xffffff, emissiveIntensity: 0.7, transparent: true, alphaTest: 0.25, roughness: 0.4 });
      glassMats.push(roseMat);
      mesh(new THREE.CircleGeometry(RR, 64), roseMat, RCX, RCY, WZ - 0.1, { parent: interior, ry: RY });
      /* 석재·금빛 고리 몰딩 */
      mesh(new THREE.TorusGeometry(RR + 0.28, 0.36, 12, 64), M.stoneDark, RCX, RCY, WZ - 0.16, { parent: interior });
      mesh(new THREE.TorusGeometry(RR + 0.62, 0.12, 8, 64), M.gold, RCX, RCY, WZ - 0.24, { parent: interior });
      mesh(new THREE.TorusGeometry(RR - 0.04, 0.1, 8, 64), M.gold, RCX, RCY, WZ - 0.24, { parent: interior });
      /* 방사형 트레이서리 창살 12개 + 안쪽·중간 고리 */
      mesh(new THREE.TorusGeometry(1.05, 0.13, 8, 28), M.stoneDark, RCX, RCY, WZ - 0.24, { parent: interior });
      mesh(new THREE.TorusGeometry(3.5, 0.08, 6, 48), M.stoneDark, RCX, RCY, WZ - 0.24, { parent: interior });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const bar = Box(0.16, 2.4, 0.16, M.stoneDark, RCX + Math.sin(a) * 2.28, RCY + Math.cos(a) * 2.28, WZ - 0.24, { parent: interior });
        bar.rotation.z = -a;
      }
      /* 좌우 작은 장미 문양 원창 */
      for (const s of [-1, 1]) {
        const sx = s * 7.9, sy = 21.8, sr = 1.12;
        const sm = new THREE.MeshStandardMaterial({ map: T.rose, emissiveMap: T.rose, emissive: 0xffffff, emissiveIntensity: 0.7, transparent: true, alphaTest: 0.25, roughness: 0.4 });
        glassMats.push(sm);
        mesh(new THREE.CircleGeometry(sr, 32), sm, sx, sy, WZ - 0.12, { parent: interior, ry: RY });
        mesh(new THREE.TorusGeometry(sr + 0.12, 0.15, 8, 32), M.stoneDark, sx, sy, WZ - 0.18, { parent: interior });
        mesh(new THREE.TorusGeometry(sr + 0.3, 0.06, 6, 32), M.gold, sx, sy, WZ - 0.26, { parent: interior });
      }
      /* 고딕 첨두 아치 석재 리브 (로즈 윈도우를 감싸는 대형 아치) + 금빛 안쪽 선 */
      for (const s of [-1, 1]) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(s * 9.9, 15.5, WZ - 0.16), new THREE.Vector3(s * 6.7, 25.6, WZ - 0.16), new THREE.Vector3(0, 30.0, WZ - 0.16)
        );
        mesh(new THREE.TubeGeometry(curve, 28, 0.27, 8, false), M.stoneDark, 0, 0, 0, { parent: interior });
        const curve2 = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(s * 9.55, 15.7, WZ - 0.3), new THREE.Vector3(s * 6.35, 25.35, WZ - 0.3), new THREE.Vector3(0, 29.5, WZ - 0.3)
        );
        mesh(new THREE.TubeGeometry(curve2, 28, 0.075, 6, false), M.gold, 0, 0, 0, { parent: interior });
        /* 아치 시작부 주두 */
        Box(0.9, 0.56, 0.56, M.stoneDark, s * 9.9, 15.42, WZ - 0.2, { parent: interior });
        Box(0.98, 0.14, 0.62, M.gold, s * 9.9, 15.76, WZ - 0.21, { parent: interior });
      }
      /* 꼭대기 키스톤 금장 */
      Box(0.5, 0.7, 0.34, M.gold, 0, 29.95, WZ - 0.26, { parent: interior });
      mesh(new THREE.SphereGeometry(0.18, 10, 8), M.goldBright, 0, 30.35, WZ - 0.2, { parent: interior });

      /* 장미창 은은한 후광 (낮·노을·밤에 색·밝기 변화) */
      const rg = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff1cc }));
      rg.scale.set(15, 15, 1); rg.position.set(RCX, RCY, WZ - 0.9); interior.add(rg);
      roseGlows.push({ sprite: rg, base: 0.4 });
      const rg2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe4a8 }));
      rg2.scale.set(7.5, 7.5, 1); rg2.position.set(RCX, RCY, WZ - 0.55); interior.add(rg2);
      roseGlows.push({ sprite: rg2, base: 0.6 });

      /* 장미창에서 흘러나오는 빛줄기 3개 */
      const rayMat = new THREE.MeshBasicMaterial({ map: T.shaft, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0xffe9c0, fog: false });
      roseRayMats.push(rayMat);
      for (const [ox, dirx] of [[-2.4, -0.16], [0, 0], [2.4, 0.16]]) {
        const dir = new THREE.Vector3(dirx, -0.64, -0.76).normalize();
        const sideV = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        const nrm = new THREE.Vector3().crossVectors(sideV, dir).normalize();
        const L = 16;
        const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.0, L), rayMat);
        const m4 = new THREE.Matrix4().makeBasis(sideV, dir, nrm);
        bm.quaternion.setFromRotationMatrix(m4);
        bm.position.set(ox, RCY - 1.2, WZ - 0.5).addScaledVector(dir, L / 2);
        interior.add(bm);
      }
    }
  }

  /* ── 입구 웰컴 데스크 · 안내 팻말 ── */
  {
    const g = new THREE.Group(); g.position.set(-9.8, 0, -14.2); interior.add(g);
    /* 곡선 느낌의 데스크 (본체 + 상판 + 전면 배너) */
    Box(4.2, 1.05, 0.9, M.woodDark, 0, 0.525, 0, { parent: g, cast: true });
    Box(4.5, 0.1, 1.15, M.marble, 0, 1.1, 0, { parent: g, cast: true });
    Box(1.2, 0.5, 0.9, M.woodDark, -2.65, 0.525, 0.15, { parent: g, ry: 0.5, cast: true });
    Box(1.2, 0.5, 0.9, M.woodDark, 2.65, 0.525, 0.15, { parent: g, ry: -0.5, cast: true });
    mesh(new THREE.PlaneGeometry(3.6, 0.62), new THREE.MeshBasicMaterial({ map: T.signWelcome, fog: true }), 0, 0.62, 0.46, { parent: g });
    /* 안내 책자 더미 + 화병 + 작은 십자가 */
    for (let i = 0; i < 3; i++) Box(0.42, 0.05, 0.3, stdMat(i % 2 ? 0x2f6a4f : 0xfbf3df), -1.3, 1.18 + i * 0.055, 0.1, { parent: g, ry: 0.2 * i });
    Cyl(0.1, 0.14, 0.36, 10, stdMat(0x6fa3d8, { roughness: 0.3 }), 1.45, 1.32, 0.05, { parent: g });
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.09, 7, 6), stdMat([0xf4a7c0, 0xffe066, 0xffffff][i % 3], { roughness: 0.7 }), 1.45 + Math.cos(i * 1.1) * 0.13, 1.6 + (i % 3) * 0.09, 0.05 + Math.sin(i * 1.1) * 0.13, { parent: g });
    Box(0.09, 0.46, 0.09, M.gold, 0.2, 1.4, 0.1, { parent: g });
    Box(0.28, 0.09, 0.09, M.gold, 0.2, 1.5, 0.1, { parent: g });
    colliders.rects.push({ x0: -13.2, x1: -6.6, z0: -15.2, z1: -13.4 });
    /* 안내 팻말 (이젤) */
    const eg = new THREE.Group(); eg.position.set(-4.9, 0, -13.2); eg.rotation.y = 0.35; interior.add(eg);
    for (const [lx, lz, rx, rz] of [[-0.62, 0.12, 0.18, 0.12], [0.62, 0.12, 0.18, -0.12], [0, -0.35, -0.2, 0]]) {
      Box(0.07, 1.9, 0.07, M.woodDark, lx, 0.92, lz, { parent: eg, rx, rz });
    }
    const board = Box(1.5, 1.05, 0.07, M.woodDark, 0, 1.42, 0.1, { parent: eg });
    board.rotation.x = -0.16;
    mesh(new THREE.PlaneGeometry(1.32, 0.9), new THREE.MeshBasicMaterial({ map: T.signSteps, fog: true }), 0, 1.43, 0.145, { parent: eg, rx: -0.16 });
    colliders.circles.push({ x: -4.9, z: -13.2, r: 0.8 });
  }

  /* ── 기도 촛불대 (왼쪽, 15칸) — 받침·밀랍은 InstancedMesh ── */
  const candleSlots = [];
  {
    const g = new THREE.Group(); g.position.set(-15.5, 0, -57.5); g.rotation.y = Math.PI / 2; interior.add(g);
    /* 받침대 + 3단 촛대 선반 */
    Box(3.8, 0.5, 0.9, M.woodDark, 0, 0.25, 0, { parent: g, cast: true });
    Box(4.0, 0.12, 1.05, M.marble, 0, 0.56, 0, { parent: g, cast: true });
    Box(0.16, 2.6, 0.16, M.woodDark, -1.75, 1.85, -0.28, { parent: g, cast: true });
    Box(0.16, 2.6, 0.16, M.woodDark, 1.75, 1.85, -0.28, { parent: g, cast: true });
    const tierY = [1.18, 1.72, 2.26];
    tierY.forEach((ty) => Box(3.6, 0.1, 0.62, M.wood, 0, ty, -0.05, { parent: g, cast: true }));
    Box(3.9, 0.5, 0.18, M.woodDark, 0, 2.82, -0.42, { parent: g, cast: true });
    /* 기둥 장식 */
    for (const s of [-1, 1]) Cyl(0.09, 0.12, 2.5, 8, M.brass, s * 1.86, 1.85, 0.12, { parent: g });
    mesh(new THREE.TorusGeometry(1.95, 0.07, 8, 24, Math.PI), M.brass, 0, 2.86, 0.12, { parent: g });
    /* 상단 표지 */
    mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: T.signCandle, fog: true }), 0, 3.42, -0.3, { parent: g });
    Box(2.8, 0.9, 0.1, M.woodDark, 0, 3.42, -0.38, { parent: g });
    Box(0.1, 0.55, 0.1, crossMat, 0, 4.1, -0.34, { parent: g });
    Box(0.36, 0.1, 0.1, crossMat, 0, 4.22, -0.34, { parent: g });

    const cupI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10), M.brass, 15);
    const waxI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 8), M.wax, 15);
    const wickI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 5), M.iron, 15);
    const dum = new THREE.Object3D();
    let idx = 0;
    for (let ti = 0; ti < 3; ti++) {
      for (let ci = 0; ci < 5; ci++) {
        const sx = -1.44 + ci * 0.72;
        const sy = tierY[ti] + 0.05;
        dum.position.set(sx, sy + 0.025, 0.02); dum.updateMatrix(); cupI.setMatrixAt(idx, dum.matrix);
        dum.position.set(sx, sy + 0.22, 0.02); dum.updateMatrix(); waxI.setMatrixAt(idx, dum.matrix);
        dum.position.set(sx, sy + 0.42, 0.02); dum.updateMatrix(); wickI.setMatrixAt(idx, dum.matrix);
        const sg = new THREE.Group(); sg.position.set(sx, sy, 0.02); g.add(sg);
        /* 불꽃 (켜기 전 숨김) */
        const flame = mesh(new THREE.SphereGeometry(0.07, 8, 6), M.flame, 0, 0.5, 0, { parent: sg });
        flame.scale.set(0.72, 1.5, 0.72);
        flame.visible = false;
        const core = mesh(new THREE.SphereGeometry(0.035, 6, 5), M.flameCore, 0, 0.47, 0, { parent: sg });
        core.visible = false;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
        glow.scale.set(0.95, 0.95, 1); glow.position.set(0, 0.52, 0.02); glow.visible = false; sg.add(glow);
        /* 이름 명패 (캔버스 텍스처) */
        const cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 64;
        const ctx2 = cvs.getContext('2d');
        const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
        const plate = mesh(new THREE.PlaneGeometry(0.56, 0.14), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true }), 0, -0.02, 0.2, { parent: sg });
        plate.visible = false;
        candleSlots.push({ sg, flame, core, glow, plate, tex, ctx2, lit: false, name: '', wish: '', order: 0 });
        idx++;
      }
    }
    [cupI, waxI, wickI].forEach((im) => { im.instanceMatrix.needsUpdate = true; g.add(im); });
    colliders.circles.push({ x: -15.5, z: -57.5, r: 1.9 });
  }
  /* 오른쪽 장식 촛대 (15개 상시 점등 · InstancedMesh) */
  {
    const g = new THREE.Group(); g.position.set(15.5, 0, -57.5); g.rotation.y = -Math.PI / 2; interior.add(g);
    Box(3.8, 0.5, 0.9, M.woodDark, 0, 0.25, 0, { parent: g, cast: true });
    Box(4.0, 0.12, 1.05, M.marble, 0, 0.56, 0, { parent: g, cast: true });
    Box(0.16, 2.6, 0.16, M.woodDark, -1.75, 1.85, -0.28, { parent: g, cast: true });
    Box(0.16, 2.6, 0.16, M.woodDark, 1.75, 1.85, -0.28, { parent: g, cast: true });
    const tierY = [1.18, 1.72, 2.26];
    tierY.forEach((ty) => Box(3.6, 0.1, 0.62, M.wood, 0, ty, -0.05, { parent: g, cast: true }));
    Box(3.9, 0.5, 0.18, M.woodDark, 0, 2.82, -0.42, { parent: g, cast: true });
    mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: T.signCandle, fog: true }), 0, 3.42, -0.3, { parent: g });
    Box(2.8, 0.9, 0.1, M.woodDark, 0, 3.42, -0.38, { parent: g });
    const cupI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10), M.brass, 15);
    const waxI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 8), M.wax, 15);
    const flameI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), M.flame, 15);
    const dum = new THREE.Object3D();
    let k = 0;
    for (let ti = 0; ti < 3; ti++) {
      for (let ci = 0; ci < 5; ci++) {
        const sx = -1.44 + ci * 0.72, sy = tierY[ti] + 0.05;
        dum.position.set(sx, sy + 0.025, 0.02); dum.scale.set(1, 1, 1); dum.updateMatrix(); cupI.setMatrixAt(k, dum.matrix);
        dum.position.set(sx, sy + 0.22, 0.02); dum.updateMatrix(); waxI.setMatrixAt(k, dum.matrix);
        dum.position.set(sx, sy + 0.5, 0.02); dum.scale.set(0.72, 1.5, 0.72); dum.updateMatrix(); flameI.setMatrixAt(k, dum.matrix);
        k++;
      }
    }
    [cupI, waxI, flameI].forEach((im) => { im.instanceMatrix.needsUpdate = true; g.add(im); });
    /* 단별 은은한 불빛 후광 3개 */
    for (const ty of tierY) {
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
      gl.scale.set(4.2, 1.8, 1); gl.position.set(0, ty + 0.55, 0.06); g.add(gl);
    }
    colliders.circles.push({ x: 15.5, z: -57.5, r: 1.9 });
  }

  /* ── 헌금함 (오른쪽 입구 근처) ── */
  const offeringBoxPos = new THREE.Vector3(10.8, 2.35, -14.5);
  {
    const g = new THREE.Group(); g.position.set(10.8, 0, -14.5); g.rotation.y = -Math.PI / 2; interior.add(g);
    /* 대리석 좌대 */
    Box(1.9, 0.9, 1.5, M.marble, 0, 0.45, 0, { parent: g, cast: true });
    Box(2.2, 0.14, 1.8, M.marble, 0, 0.96, 0, { parent: g, cast: true });
    /* 원목 헌금함 */
    Box(1.8, 1.1, 1.35, M.woodDark, 0, 1.6, 0, { parent: g, cast: true });
    Box(1.9, 0.12, 1.45, M.gold, 0, 2.19, 0, { parent: g });
    Box(1.86, 0.12, 1.4, M.gold, 0, 1.06, 0, { parent: g });
    for (const s of [-1, 1]) Box(0.12, 1.1, 1.4, M.gold, s * 0.88, 1.6, 0, { parent: g });
    /* 투입구 */
    Box(0.95, 0.05, 0.16, stdMat(0x140e0a), 0, 2.26, 0.1, { parent: g });
    /* 앞면 표지 + 금 십자가 */
    mesh(new THREE.PlaneGeometry(1.45, 0.5), new THREE.MeshBasicMaterial({ map: T.signOffering, fog: true }), 0, 1.72, 0.69, { parent: g });
    Box(0.09, 0.45, 0.05, M.gold, 0, 1.2, 0.69, { parent: g });
    Box(0.28, 0.09, 0.05, M.gold, 0, 1.31, 0.69, { parent: g });
    /* 위쪽 머리 위 표지판 (기둥 2개) */
    for (const s of [-1, 1]) Cyl(0.055, 0.055, 1.7, 8, M.brass, s * 0.82, 3.1, -0.4, { parent: g });
    Box(2.1, 0.76, 0.1, M.woodDark, 0, 3.95, -0.4, { parent: g });
    mesh(new THREE.PlaneGeometry(1.95, 0.64), new THREE.MeshBasicMaterial({ map: T.signOffering, fog: true }), 0, 3.95, -0.34, { parent: g });
    /* 옆 촛대 2 */
    for (const s of [-1, 1]) {
      Cyl(0.12, 0.16, 0.08, 10, M.brass, s * 1.35, 1.07, 0.5, { parent: g });
      Cyl(0.04, 0.045, 0.5, 8, M.wax, s * 1.35, 1.36, 0.5, { parent: g });
      const fl = mesh(new THREE.SphereGeometry(0.06, 8, 6), M.flame, s * 1.35, 1.68, 0.5, { parent: g });
      fl.scale.set(0.7, 1.5, 0.7);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffcf7a }));
      gl.scale.set(0.8, 0.8, 1); gl.position.set(s * 1.35, 1.7, 0.52); g.add(gl);
    }
    colliders.circles.push({ x: 10.8, z: -14.5, r: 1.6 });
  }

  /* ============================================================
     4. 스테인드글라스 빛줄기 (야외 창 → 실내)
     ============================================================ */
  const shaftMat = new THREE.MeshBasicMaterial({
    map: T.shaft, transparent: true, opacity: 0.5, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0xfff1d0, fog: false
  });
  {
    const L = 17;
    for (const sw of sideWindows) {
      for (const s of [-1, 1]) {
        /* 창 상단에서 통로 쪽으로 비스듬히 내려오는 빛줄기 */
        const origin = new THREE.Vector3(s * (NAVE.floorX - 0.2), sw.y + sw.h * 0.32, sw.z);
        const dir = new THREE.Vector3(-s * 0.78, -0.6, 0.16).normalize();
        const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        const normal = new THREE.Vector3().crossVectors(side, dir).normalize();
        const plane = new THREE.PlaneGeometry(sw.w * 0.92, L);
        const beam = new THREE.Mesh(plane, shaftMat);
        beam.matrixAutoUpdate = false;
        beam.matrix.makeBasis(side, dir, normal);
        beam.position.copy(origin).addScaledVector(dir, L / 2);
        interior.add(beam);
      }
    }
  }

  /* ─────────────────────────────────────────────
     시간대 제어
     ───────────────────────────────────────────── */
  const PRESETS = {
    day: { top: 0x3f86dd, horizon: 0xcfe9ff, fog: 0xd5ecff, sunColor: 0xfff2d8, sunInt: 2.7, hemiSky: 0xcfe8ff, hemiGround: 0x9ab87a, hemiInt: 0.82, amb: 0.45, sunDir: [0.42, 0.78, 0.46], stars: 0, winE: 0.42, shaft: 0.4, lamp: 0.0, cross: 0.55, halo: 0.34, beam: 0.55, sunGlow: 1.0, intMul: 1.0, exposure: 1.0 },
    sunset: { top: 0x2f3f86, horizon: 0xffa468, fog: 0xf6c4a0, sunColor: 0xffa050, sunInt: 2.4, hemiSky: 0xffd2ac, hemiGround: 0x7e6b58, hemiInt: 0.58, amb: 0.4, sunDir: [0.86, 0.22, 0.36], stars: 0.2, winE: 0.8, shaft: 0.72, lamp: 0.7, cross: 0.8, halo: 0.5, beam: 0.75, sunGlow: 1.1, intMul: 1.12, exposure: 1.0 },
    night: { top: 0x040a1e, horizon: 0x18295a, fog: 0x121e44, sunColor: 0xa8beff, sunInt: 0.7, hemiSky: 0x3a4c86, hemiGround: 0x222b42, hemiInt: 0.28, amb: 0.36, sunDir: [-0.38, 0.72, 0.42], stars: 1.0, winE: 1.35, shaft: 0.34, lamp: 1.0, cross: 1.15, halo: 0.72, beam: 0.85, sunGlow: 0.9, intMul: 1.5, exposure: 1.0 }
  };
  const cur = {
    top: new THREE.Color(PRESETS.day.top), horizon: new THREE.Color(PRESETS.day.horizon), fog: new THREE.Color(PRESETS.day.fog),
    sunColor: new THREE.Color(PRESETS.day.sunColor), hemiSky: new THREE.Color(PRESETS.day.hemiSky), hemiGround: new THREE.Color(PRESETS.day.hemiGround),
    sunInt: PRESETS.day.sunInt, hemiInt: PRESETS.day.hemiInt, amb: PRESETS.day.amb, sunDir: new THREE.Vector3(...PRESETS.day.sunDir).normalize(),
    stars: 0, winE: 0.42, shaft: 0.4, lamp: 0, cross: 0.55, halo: 0.34, beam: 0.55, sunGlow: 1, intMul: 1.0
  };
  let timePreset = 'auto';
  let resolved = 'day';
  let lastApplied = '';
  const _tmpCol = new THREE.Color();

  function resolveAuto() {
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    if (h >= 6 && h < 17) return 'day';
    if (h >= 17 && h < 19.6) return 'sunset';
    return 'night';
  }
  function setTimePreset(p) {
    timePreset = (p === 'day' || p === 'sunset' || p === 'night') ? p : 'auto';
    resolved = timePreset === 'auto' ? resolveAuto() : timePreset;
  }
  function applyTime(dt, instant = false) {
    if (timePreset === 'auto') resolved = resolveAuto();
    const target = timePreset === 'auto' ? resolved : timePreset;
    const P = PRESETS[target];
    const k = instant ? 1 : 1 - Math.exp(-dt * 1.6);
    cur.top.lerp(new THREE.Color(P.top), k);
    cur.horizon.lerp(new THREE.Color(P.horizon), k);
    cur.fog.lerp(new THREE.Color(P.fog), k);
    cur.sunColor.lerp(new THREE.Color(P.sunColor), k);
    cur.hemiSky.lerp(new THREE.Color(P.hemiSky), k);
    cur.hemiGround.lerp(new THREE.Color(P.hemiGround), k);
    cur.sunInt += (P.sunInt - cur.sunInt) * k;
    cur.hemiInt += (P.hemiInt - cur.hemiInt) * k;
    cur.amb += (P.amb - cur.amb) * k;
    cur.stars += (P.stars - cur.stars) * k;
    cur.winE += (P.winE - cur.winE) * k;
    cur.shaft += (P.shaft - cur.shaft) * k;
    cur.lamp += (P.lamp - cur.lamp) * k;
    cur.cross += (P.cross - cur.cross) * k;
    cur.halo += (P.halo - cur.halo) * k;
    cur.beam += (P.beam - cur.beam) * k;
    cur.sunGlow += (P.sunGlow - cur.sunGlow) * k;
    cur.intMul += (P.intMul - cur.intMul) * k;
    cur.sunDir.lerp(new THREE.Vector3(...P.sunDir).normalize(), k).normalize();

    /* 적용 */
    skyUniforms.uTop.value.copy(cur.top);
    skyUniforms.uHorizon.value.copy(cur.horizon);
    skyUniforms.uSunColor.value.copy(cur.sunColor);
    skyUniforms.uSunDir.value.copy(cur.sunDir);
    skyUniforms.uNight.value = cur.stars;
    skyUniforms.uSun.value = cur.sunGlow;
    scene.fog.color.copy(cur.fog);
    hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiInt;
    ambient.intensity = cur.amb;
    sunLight.color.copy(cur.sunColor); sunLight.intensity = cur.sunInt;
    sunLight.position.set(cur.sunDir.x * 150, Math.max(12, cur.sunDir.y * 150), 10 + cur.sunDir.z * 150);
    starMat.opacity = cur.stars;
    stars.visible = cur.stars > 0.02;
    sunSprite.position.copy(cur.sunDir).multiplyScalar(390);
    sunSprite.material.opacity = Math.min(1, cur.sunGlow) * (target === 'night' ? 0 : 1);
    moonSprite.position.set(-cur.sunDir.x * 390, Math.max(0.25, cur.sunDir.y) * 390, -cur.sunDir.z * 390);
    moonSprite.material.opacity = cur.stars;
    moonSprite.visible = cur.stars > 0.03;

    glassMats.forEach((m) => { m.emissiveIntensity = cur.winE; });
    shaftMat.opacity = cur.shaft;
    lampGlassMat.emissiveIntensity = 0.25 + cur.lamp * 2.2;
    lampGlows.forEach((g) => {
      g.material.opacity = 0.12 + cur.lamp * 0.72;
    });
    /* v1.0.1 — 입구 뒷벽 로즈 윈도우 후광 · 현판/벽부 촛대 발광 · 빛줄기 */
    const roseK = target === 'night' ? 1.0 : target === 'sunset' ? 0.7 : 0.42;
    const roseCol = target === 'night' ? 0xa9c4ff : target === 'sunset' ? 0xffb266 : 0xfff1cc;
    roseGlows.forEach((r) => {
      r.sprite.material.opacity += (r.base * roseK - r.sprite.material.opacity) * k;
      r.sprite.material.color.lerp(_tmpCol.setHex(roseCol), k);
    });
    lampDrivenGlows.forEach((o) => { o.mat.opacity = o.base * (o.minK + cur.lamp * o.lampK); });
    roseRayMats.forEach((m) => { m.opacity = 0.10 + cur.shaft * 0.28; });
    lampLights.forEach((l) => { l.light.intensity = cur.lamp * l.base; });
    crossMat.emissiveIntensity = cur.cross;
    limeGlassMats.forEach((m) => { m.emissiveIntensity = 0.3 + cur.cross * 0.35; });
    if (sanctuary.userData.haloMat) sanctuary.userData.haloMat.opacity = cur.halo;
    if (sanctuary.userData.poolMat) sanctuary.userData.poolMat.opacity = 0.16 + cur.beam * 0.26;
    if (sanctuary.userData.crossGlow) sanctuary.userData.crossGlow.material.opacity = 0.2 + cur.halo * 0.45;
    if (crossGoldMat) crossGoldMat.emissiveIntensity = 0.22 + cur.cross * 0.42;
    beamMats.forEach((m, i) => { m.uniforms.uOpacity.value = (i === 0 ? 0.13 : 0.09) * (0.55 + cur.beam * 0.7); });
    intLights.forEach((l) => { l.light.intensity = l.base * cur.intMul; });
    lastApplied = target;
  }
  setTimePreset('auto');
  applyTime(0, true);

  /* ─────────────────────────────────────────────
     움직이는 디테일: 비둘기 · 종 · 촛불 일렁임
     ───────────────────────────────────────────── */
  /* 하늘을 나는 비둘기 떼 5마리 */
  const birds = [];
  {
    const bm = stdMat(0xffffff, { roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const body = mesh(new THREE.SphereGeometry(0.16, 8, 6), bm, 0, 0, 0, { parent: g });
      body.scale.set(1.5, 0.7, 0.7);
      const wl = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.28), bm, -0.3, 0.05, 0, { parent: g });
      const wr = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.28), bm, 0.3, 0.05, 0, { parent: g });
      scene.add(g);
      birds.push({ g, wl, wr, r: 16 + i * 3.5, sp: 0.16 + i * 0.025, ph: i * 1.3, y: 20 + i * 1.6, cx: (i % 2 ? 6 : -6), cz: 26 + (i % 3) * 3 });
    }
    updaters.push((dt, t) => {
      for (const b of birds) {
        const a = t * b.sp + b.ph;
        b.g.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(a * 2) * 1.2, b.cz + Math.sin(a) * b.r);
        b.g.rotation.y = -a;
        const flap = Math.sin(t * 7 + b.ph) * 0.55;
        b.wl.rotation.z = flap; b.wr.rotation.z = -flap;
      }
    });
  }

  /* 촛불 일렁임 */
  updaters.push((dt, t) => {
    for (const sl of candleSlots) {
      if (!sl.lit) continue;
      const s = 0.72 + Math.sin(t * 9 + sl.order * 1.7) * 0.08;
      sl.flame.scale.set(s, 1.5 + Math.sin(t * 7 + sl.order) * 0.12, s);
      sl.glow.material.opacity = 0.78 + Math.sin(t * 5 + sl.order) * 0.1;
    }
  });

  /* 벽부 촛대 불꽃 일렁임 (v1.0.1) */
  updaters.push((dt, t) => {
    for (const f of wallFlames) {
      f.flame.scale.set(0.7 + Math.sin(t * 9 + f.ph) * 0.06, 1.5 + Math.sin(t * 7.3 + f.ph * 1.4) * 0.12, 0.7);
      f.glow.material.opacity = f.base * (0.86 + Math.sin(t * 6.1 + f.ph) * 0.1 + Math.sin(t * 13.3 + f.ph * 2) * 0.04);
    }
  });

  /* ─────────────────────────────────────────────
     종 울리기
     ───────────────────────────────────────────── */
  let bellStart = -100;
  function ringBell(now) {
    bellStart = now;
    for (const b of bellRings) b.start = now;
  }

  /* ─────────────────────────────────────────────
     헌금 봉투 · 말씀 카드 3D 연출
     ───────────────────────────────────────────── */
  /* 봉투 */
  const envGroup = new THREE.Group();
  const envMesh = mesh(new THREE.BoxGeometry(0.62, 0.42, 0.03), stdMat(0xffffff, { map: T.envelope, roughness: 0.7, emissive: 0x332a12, emissiveIntensity: 0.3 }), 0, 0, 0, { parent: envGroup });
  envGroup.visible = false;
  scene.add(envGroup);
  let envAnim = null;
  function flyEnvelope(from, to, onDone) {
    envGroup.visible = true;
    envAnim = { t: 0, dur: 1.35, from: from.clone(), to: to.clone(), onDone };
  }
  /* 말씀 카드 */
  const cardCanvas = document.createElement('canvas'); cardCanvas.width = 512; cardCanvas.height = 680;
  const cardTex = new THREE.CanvasTexture(cardCanvas); cardTex.colorSpace = THREE.SRGBColorSpace;
  const cardGroup = new THREE.Group();
  const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.26), new THREE.MeshBasicMaterial({ map: cardTex, side: THREE.DoubleSide, transparent: true }));
  cardMesh.position.y = 1.13;
  cardGroup.add(cardMesh);
  const cardGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe4a0 }));
  cardGlow.scale.set(3.2, 3.2, 1); cardGlow.position.y = 1.15; cardGroup.add(cardGlow);
  cardGroup.visible = false;
  scene.add(cardGroup);
  let cardAnim = null;
  const cardHome = new THREE.Vector3(20.4, 1.5, 35.2);

  function drawVerseCard(verse, lang) {
    const g = cardCanvas.getContext('2d');
    const w = 512, h = 680;
    g.clearRect(0, 0, w, h);
    /* 카드 배경 (둥근 모서리) */
    const r = 34;
    g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.quadraticCurveTo(w, 0, w, r); g.lineTo(w, h - r); g.quadraticCurveTo(w, h, w - r, h); g.lineTo(r, h); g.quadraticCurveTo(0, h, 0, h - r); g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0); g.closePath();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fffaf0'); bg.addColorStop(1, '#f6e7c8');
    g.fillStyle = bg; g.fill();
    g.strokeStyle = '#c9a45a'; g.lineWidth = 10; g.stroke();
    g.strokeStyle = 'rgba(201,164,90,0.55)'; g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44);
    /* 상단 장식 */
    g.fillStyle = '#b98a2e'; g.textAlign = 'center';
    g.font = '700 26px "Noto Serif KR", serif';
    g.fillText(lang === 'en' ? 'TODAY’S VERSE' : '오늘의 말씀', w / 2, 78);
    g.fillStyle = '#c9962e';
    g.fillRect(w / 2 - 5, 98, 10, 44); g.fillRect(w / 2 - 20, 112, 40, 10);
    /* 말씀 본문 (자동 줄바꿈) */
    const text = lang === 'en' ? verse.en : verse.ko;
    g.fillStyle = '#3a2a1a';
    const size = lang === 'en' ? 30 : 34;
    g.font = `600 ${size}px "Noto Serif KR", "Malgun Gothic", serif`;
    const maxW = w - 96;
    const words = lang === 'en' ? text.split(' ') : text.split('');
    const lines = [];
    let line = '';
    for (const wd of words) {
      const test = lang === 'en' ? (line ? line + ' ' + wd : wd) : line + wd;
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = lang === 'en' ? wd : wd; }
      else line = test;
    }
    if (line) lines.push(line);
    const lh = size * 1.55;
    const startY = 330 - (lines.length - 1) * lh / 2;
    lines.forEach((ln, i) => g.fillText(ln, w / 2, startY + i * lh));
    /* 참조 */
    g.fillStyle = '#8a5a20'; g.font = '700 28px "Noto Serif KR", sans-serif';
    g.fillText(lang === 'en' ? verse.refEn : verse.ref, w / 2, h - 110);
    g.fillStyle = '#b98a2e'; g.font = '600 22px "Noto Serif KR", sans-serif';
    g.fillText('✝ 모두의메타교회', w / 2, h - 58);
    cardTex.needsUpdate = true;
  }

  function showVerseCard(verse, lang, atPos) {
    drawVerseCard(verse, lang);
    if (atPos) cardHome.copy(atPos);
    cardGroup.visible = true;
    cardGroup.position.copy(cardHome);
    cardGroup.rotation.set(0, 0, 0);
    cardAnim = { t: 0, dur: 1.0 };
  }
  function hideVerseCard() { cardAnim = null; cardGroup.visible = false; }

  /* ─────────────────────────────────────────────
     업데이트 루프
     ───────────────────────────────────────────── */
  function update(dt, t) {
    applyTime(dt, false);
    for (const bm of beamMats) bm.uniforms.uTime.value = t;
    for (const u of updaters) u(dt, t);
    /* 종 흔들림 */
    for (const b of bellRings) {
      const el = t - b.start;
      if (el >= 0 && el < 5.5) {
        const ang = Math.sin(el * 6.6) * 0.5 * Math.exp(-el * 0.42);
        b.group.rotation.z = ang;
        b.light.intensity = 60 + 160 * Math.exp(-el * 1.4);
      } else {
        b.group.rotation.z *= Math.max(0, 1 - dt * 6);
        b.light.intensity += (0 - b.light.intensity) * Math.min(1, dt * 4);
      }
    }
    /* 샹들리에 미세 흔들림 */
    chandelierGroups.forEach((g, i) => {
      g.rotation.z = Math.sin(t * 0.5 + i) * 0.008;
      g.rotation.x = Math.cos(t * 0.43 + i) * 0.006;
    });
    /* 봉투 비행 */
    if (envAnim) {
      envAnim.t += dt;
      const u = Math.min(1, envAnim.t / envAnim.dur);
      const e = u * u * (3 - 2 * u);
      const from = envAnim.from, to = envAnim.to;
      envGroup.position.lerpVectors(from, to, e);
      envGroup.position.y += Math.sin(u * Math.PI) * 2.0;
      envGroup.rotation.set(Math.sin(u * Math.PI) * 1.4, u * Math.PI * 4, Math.sin(u * Math.PI * 2) * 0.4);
      const sc = 1 - e * 0.55;
      envGroup.scale.setScalar(sc);
      if (u >= 1) {
        envGroup.visible = false;
        const cb = envAnim.onDone; envAnim = null;
        if (cb) cb();
      }
    }
    /* 말씀 카드 상승 */
    if (cardAnim) {
      cardAnim.t += dt;
      const u = Math.min(1, cardAnim.t / cardAnim.dur);
      const e = 1 - Math.pow(1 - u, 3);
      cardGroup.position.set(cardHome.x, cardHome.y + e * 0.55 + Math.sin(t * 1.8) * 0.04, cardHome.z);
      cardGroup.rotation.y = (1 - e) * Math.PI * 2 + Math.sin(t * 0.9) * 0.12;
      cardGroup.scale.setScalar(0.5 + e * 0.5);
    }
  }

  /* ─────────────────────────────────────────────
     정적 지오메트리 병합 — 드로우콜 절감 (모바일 성능)
     ───────────────────────────────────────────── */
  function mergeStatic(root, skip) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (Array.isArray(o.material)) return;
      for (const sk of skip) {
        if (!sk) continue;
        let p = o;
        while (p) { if (p === sk) return; p = p.parent; }
      }
      const m = o.material;
      if (!m || m.isShaderMaterial || m.isSpriteMaterial) return;
      if (m.transparent || (m.alphaTest && m.alphaTest > 0)) return;
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      let b = buckets.get(m); if (!b) { b = []; buckets.set(m, b); }
      b.push(o);
    });
    let mergedCount = 0, removed = 0;
    for (const [mat, list] of buckets) {
      if (list.length < 3) continue;
      const geos = [];
      let total = 0;
      for (const o of list) {
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        total += g.attributes.position.count;
        geos.push(g);
      }
      const out = new THREE.BufferGeometry();
      for (const nm of ['position', 'normal', 'uv']) {
        const size = nm === 'uv' ? 2 : 3;
        const arr = new Float32Array(total * size);
        let off = 0;
        for (const g of geos) {
          const a = g.attributes[nm];
          const cnt = g.attributes.position.count;
          if (a && a.array && a.array.length === cnt * size) arr.set(a.array, off * size);
          off += cnt;
        }
        out.setAttribute(nm, new THREE.BufferAttribute(arr, size));
      }
      out.computeBoundingSphere();
      const mm = new THREE.Mesh(out, mat);
      mm.castShadow = list.some((o) => o.castShadow);
      mm.receiveShadow = true;
      mm.matrixAutoUpdate = false;
      scene.add(mm);
      mergedCount++;
      for (const o of list) { if (o.parent) { o.parent.remove(o); removed++; } }
      for (const g of geos) g.dispose();
    }
    return { mergedCount, removed };
  }
  {
    const skips = [...chandelierGroups, ...candleSlots.map((sl) => sl.sg), ...bellRings.map((b) => b.group)];
    const r1 = mergeStatic(garden, skips);
    const r2 = mergeStatic(church, skips);
    const r3 = mergeStatic(interior, skips);
    void r1; void r2; void r3;
  }

  /* ─────────────────────────────────────────────
     이동 · 충돌 · 높이
     ───────────────────────────────────────────── */
  function regionOK(x, z) {
    const g = LAYOUT.garden, p = LAYOUT.passage, n = LAYOUT.nave, P2 = LAYOUT.platform;
    if (x >= g.xMin && x <= g.xMax && z >= g.zMin && z <= g.zMax) return true;
    if (x >= p.xMin && x <= p.xMax && z >= p.zMin && z <= p.zMax) return true;
    if (x >= n.xMin && x <= n.xMax && z >= n.zMin && z <= n.zMax) {
      /* 제단 단상 바깥(옆)으로는 못 지나감 */
      if (z < P2.zFront && !(x >= P2.xMin && x <= P2.xMax && z >= n.zMin)) return false;
      return true;
    }
    return false;
  }

  function heightAt(x, z) {
    if (z > 1.6) return 0;
    if (z > -10.2) return 0;
    const P2 = LAYOUT.platform;
    if (Math.abs(x) <= P2.xMax && z <= P2.zFront && z >= -84) {
      if (z <= P2.topZ) return P2.h;
      const d = P2.zFront - z; /* 0..3.45 */
      const step = Math.min(3, Math.floor(d / P2.stepD) + 1);
      return step * P2.stepH;
    }
    return 0;
  }

  const PR = 0.42; /* 플레이어 반지름 */
  function collides(x, z) {
    for (const c of colliders.circles) {
      const dx = x - c.x, dz = z - c.z;
      const rr = c.r + PR * 0.5;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    for (const r of colliders.rects) {
      if (x > r.x0 - PR * 0.5 && x < r.x1 + PR * 0.5 && z > r.z0 - PR * 0.5 && z < r.z1 + PR * 0.5) return true;
    }
    return false;
  }

  function resolveMove(fromX, fromZ, toX, toZ) {
    let nx = toX, nz = toZ;
    if (!regionOK(nx, nz)) {
      if (regionOK(nx, fromZ)) { nz = fromZ; }
      else if (regionOK(fromX, nz)) { nx = fromX; }
      else { nx = fromX; nz = fromZ; }
    }
    if (collides(nx, nz)) {
      if (!collides(nx, fromZ) && regionOK(nx, fromZ)) { nz = fromZ; }
      else if (!collides(fromX, nz) && regionOK(fromX, nz)) { nx = fromX; }
      else { nx = fromX; nz = fromZ; }
    }
    return { x: nx, z: nz };
  }

  /* ───── v1.0.3 — 앉기 자리 안전 좌표 보정 ─────
     장의자·벤치에 앉았다 일어설 때, 일어서는 좌표가 충돌 박스 안이면
     resolveMove 가 매 프레임 제자리를 반환해 영영 걸어 나올 수 없다.
     (1) 모든 앉기 자리의 일어서기 좌표를 충돌 박스 밖 + 최소 여유(clearance)로 보정하고
     (2) 혹시 다른 경로로 박스 안에 서게 되더라도 가장 가까운 안전한 통로 좌표를 찾아 준다. */
  function isFree(x, z) { return regionOK(x, z) && !collides(x, z); }
  function hasClearance(x, z, c) {
    if (c <= 0) return isFree(x, z);
    if (!isFree(x, z)) return false;
    return isFree(x + c, z) && isFree(x - c, z) && isFree(x, z + c) && isFree(x, z - c);
  }
  function nearestFree(x, z, clearance = 0.3) {
    if (hasClearance(x, z, clearance)) return { x, z, moved: 0 };
    const step = 0.25, maxR = 10;
    for (let r = step; r <= maxR + 1e-6; r += step) {
      const n = Math.max(8, Math.round(r * 8));
      let best = null, bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r * 0.37;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!hasClearance(px, pz, clearance)) continue;
        const d = (px - x) * (px - x) + (pz - z) * (pz - z);
        if (d < bestD) { bestD = d; best = { x: px, z: pz, moved: r }; }
      }
      if (best) return best;
    }
    return { x, z, moved: Infinity };
  }
  /* 빌드 직후 모든 앉기 자리의 일어서기 좌표를 검증·보정 */
  const standFixes = [];
  for (const s of [...seatSpots, ...benchSpots]) {
    /* 여유 0.2m: 벤치 앞처럼 한쪽이 가구인 자리도 정면 그대로 통과(양쪽 통로 0.52m 이상 확보) */
    const safe = nearestFree(s.standX, s.standZ, 0.2);
    if (safe.moved > 0) {
      standFixes.push({ kind: s.seatX !== undefined ? 'pew' : 'bench', from: [+s.standX.toFixed(2), +s.standZ.toFixed(2)], to: [+safe.x.toFixed(2), +safe.z.toFixed(2)] });
      s.standX = +safe.x.toFixed(2); s.standZ = +safe.z.toFixed(2);
    }
  }
  if (standFixes.length && typeof console !== 'undefined') console.warn('[church] stand spot fixed', standFixes.length);

  return {
    LAYOUT, T, M,
    update, setTimePreset,
    applyTimeInstant: () => applyTime(0, true),
    getTimePreset: () => timePreset,
    getResolvedTime: () => lastApplied,
    heightAt, regionOK, resolveMove, isFree, nearestFree, standFixes,
    ringBell,
    candleSlots,
    activateCandle(slotIdx, name, wish) { /* 실제 점등은 main 에서 이름 그리기 포함 */ },
    drawCandlePlate(slot, name) {
      const sl = candleSlots[slot];
      if (!sl) return;
      const g = sl.ctx2, w = 256, h = 64;
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e8c169'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = '#ffe9a6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 34px "Noto Serif KR", "Malgun Gothic", sans-serif';
      let txt = name || '기도';
      if (g.measureText(txt).width > w - 26) txt = txt.slice(0, Math.max(2, txt.length - 1)) + '…';
      g.fillText(txt, w / 2, h / 2 + 2);
      sl.tex.needsUpdate = true;
    },
    showVerseCard, hideVerseCard, drawVerseCard,
    flyEnvelope,
    offeringBoxPos,
    cardGroup,
    seatSpots, seatAnchors, benchSpots, pewSeats,
    sanctuary,
    crossMat, beamMats, glassMats
  };
}

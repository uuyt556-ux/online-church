/* ============================================================
   모두의메타교회 — 사운드 (v1.0.2)
   · 배경음악(BGM): assets/bgm.m4a — 제미나이(Gemini)로 제작한 음악을 반복 재생
   · 효과음: Web Audio API 합성 — 교회 종 · 아멘 차임 · 촛불 · 헌금 · 말씀 카드 · 찬양 스웰
   ============================================================ */

export const Sfx = (() => {
  let ctx = null, master = null, fxBus = null, analyser = null;
  let enabled = true;
  let volume = 0.6;
  let lastFx = '';
  let lastFxAt = 0;
  let unlocked = false;

  /* ── 배경음악 (assets/bgm.m4a · HTMLAudioElement loop 재생) ── */
  const BGM_SRC = new URL('../assets/bgm.m4a', import.meta.url).href;
  /* 설정 슬라이더가 60%(기본값)일 때 BGM 볼륨 ≈ 0.30 — 은은하게 깔리는 수준 (v1.0.1의 0.28 계열).
     슬라이더 0~100% → BGM 볼륨 0~0.5 로 비례 조절된다. */
  const BGM_TRIM = 0.5;
  let bgm = null;
  const bgmState = { blocked: false, error: '' };

  function ensureBgm() {
    if (bgm) return bgm;
    try {
      bgm = new Audio();
      bgm.preload = 'auto';
      bgm.loop = true;
      bgm.setAttribute('playsinline', '');
      bgm.addEventListener('error', () => {
        const e = bgm && bgm.error;
        bgmState.error = e ? ('MediaError ' + e.code + (e.message ? ': ' + e.message : '')) : 'load error';
      });
      bgm.addEventListener('playing', () => { bgmState.blocked = false; bgmState.error = ''; });
      bgm.src = BGM_SRC;
    } catch (e) { bgm = null; bgmState.error = String(e); }
    return bgm;
  }

  function applyBgmVolume() {
    if (!bgm) return;
    bgm.volume = enabled ? Math.max(0, Math.min(1, volume * BGM_TRIM)) : 0;
    bgm.muted = !enabled;
  }

  function startBgm() {
    init();
    /* 사용자 제스처(unlock) 전에는 재생을 시도하지 않는다 — 모바일 자동재생 차단을 피하고
       첫 터치/클릭(unlock)에서 바로 재생을 시작한다 (기존 규칙과 동일). */
    if (!unlocked || !enabled) return false;
    const a = ensureBgm();
    if (!a) return false;
    applyBgmVolume();
    if (a.paused) {
      try {
        const pr = a.play();
        if (pr && typeof pr.then === 'function') {
          pr.then(() => { bgmState.blocked = false; }).catch((err) => {
            /* 사용자 제스처 전 자동재생 차단(NotAllowedError) 등 — 다음 unlock(제스처)에서 다시 재생 */
            bgmState.blocked = true;
            bgmState.error = (err && err.name) ? err.name : String(err);
          });
        }
      } catch (e) { bgmState.error = String(e); }
    }
    return true;
  }

  function stopBgm() {
    if (!bgm) return;
    applyBgmVolume();
    try { bgm.pause(); } catch (e) {}
  }

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    master = ctx.createGain();
    master.gain.value = 0;
    try {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      master.connect(analyser);
      analyser.connect(ctx.destination);
    } catch (e) { master.connect(ctx.destination); }
    fxBus = ctx.createGain();
    fxBus.gain.value = 1.0;
    fxBus.connect(master);
    return ctx;
  }

  function unlock() {
    init();
    unlocked = true;
    if (ctx && ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
    if (ctx) setMasterGain();
    if (enabled) startBgm();
  }

  function setMasterGain() {
    if (!ctx || !master) return;
    const target = enabled ? 0.9 * volume : 0.0001;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, 0.25);
  }

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) {
      init();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      setMasterGain();
      startBgm();
    } else {
      stopBgm();
      setMasterGain();
    }
    return enabled;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    setMasterGain();
    applyBgmVolume();
  }

  /* ── 효과음 ── */
  function tone(freq, when, dur, type = 'sine', gain = 0.2, dest = null) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(dest || fxBus);
    o.start(when); o.stop(when + dur + 0.05);
  }

  function bellStrike(base = 196, when = null, gain = 0.34, dur = 4.6) {
    if (!ctx) return;
    const t0 = when ?? ctx.currentTime;
    const partials = [[1, 1, 1], [2.02, 0.55, 0.85], [2.41, 0.4, 0.7], [3.0, 0.28, 0.6], [4.18, 0.2, 0.45], [5.4, 0.12, 0.32], [6.8, 0.08, 0.24]];
    for (const [m, amp, d] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * m, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * amp, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * d);
      o.connect(g); g.connect(fxBus);
      o.start(t0); o.stop(t0 + dur + 0.1);
    }
    /* 타격 노이즈 */
    try {
      const len = Math.floor(ctx.sampleRate * 0.08);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.5;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = 0.12;
      src.connect(g); g.connect(fxBus);
      src.start(t0);
    } catch (e) {}
  }

  function play(name) {
    init();
    if (!ctx || !enabled) { lastFx = name; lastFxAt = Date.now(); return; }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    lastFx = name; lastFxAt = Date.now();
    if (name === 'bell') {
      bellStrike(174.6, now, 0.36, 5.2);
      bellStrike(174.6, now + 1.5, 0.3, 4.6);
      bellStrike(174.6, now + 3.0, 0.24, 4.2);
    } else if (name === 'chime' || name === 'amen') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.08, 1.1, 'sine', 0.14));
    } else if (name === 'spark') {
      tone(1318.5, now, 0.35, 'sine', 0.12);
      tone(1760, now + 0.06, 0.45, 'sine', 0.1);
      tone(2093, now + 0.12, 0.5, 'sine', 0.07);
    } else if (name === 'coin') {
      tone(987.77, now, 0.18, 'triangle', 0.16);
      tone(1318.5, now + 0.09, 0.3, 'triangle', 0.16);
      tone(1568, now + 0.18, 0.4, 'sine', 0.1);
    } else if (name === 'page') {
      tone(783.99, now, 0.5, 'sine', 0.1);
      tone(1046.5, now + 0.12, 0.6, 'sine', 0.08);
      tone(1318.5, now + 0.24, 0.7, 'sine', 0.06);
    } else if (name === 'swell') {
      [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, now + i * 0.1, 1.4, 'sine', 0.05));
    } else if (name === 'click') {
      tone(880, now, 0.06, 'sine', 0.06);
    } else if (name === 'pray') {
      tone(392, now, 0.8, 'sine', 0.06);
      tone(523.25, now + 0.15, 0.9, 'sine', 0.05);
    } else if (name === 'step') {
      tone(160 + Math.random() * 40, now, 0.05, 'triangle', 0.03);
    }
  }

  function debug() {
    let level = 0;
    if (analyser) {
      try {
        const arr = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(arr);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; sum += v * v; }
        level = Math.sqrt(sum / arr.length);
      } catch (e) {}
    }
    const bgmInfo = bgm ? {
      src: BGM_SRC, loop: bgm.loop, paused: bgm.paused, muted: bgm.muted,
      volume: Math.round(bgm.volume * 1000) / 1000,
      currentTime: Math.round(bgm.currentTime * 100) / 100,
      duration: isFinite(bgm.duration) ? Math.round(bgm.duration * 10) / 10 : 0,
      readyState: bgm.readyState, networkState: bgm.networkState,
      blocked: bgmState.blocked, error: bgmState.error || (bgm.error ? ('MediaError ' + bgm.error.code) : '')
    } : null;
    return {
      hasCtx: !!ctx, state: ctx ? ctx.state : 'none', enabled, unlocked, volume,
      bgmGain: bgm ? Math.round(bgm.volume * 1000) / 1000 : 0,
      bgmRunning: !!(bgm && !bgm.paused), notesPlayed: 0, level: Math.round(level * 1000) / 1000,
      lastFx, lastFxAt, bgm: bgmInfo
    };
  }

  return { init, unlock, setEnabled, setVolume, play, startBgm, stopBgm, debug,
    isEnabled: () => enabled, isUnlocked: () => unlocked, getVolume: () => volume };
})();

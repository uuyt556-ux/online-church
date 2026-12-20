/* ============================================================
   모두의메타교회 — 사운드 (Web Audio API 100% 코드 합성)
   · 평화로운 피아노/오르간 아르페지오 찬송가풍 BGM (자체 작곡 · 저작권 걱정 없음)
   · 교회 종 · 아멘 차임 · 촛불 · 헌금 · 말씀 카드 · 찬양 스웰
   ============================================================ */

export const Sfx = (() => {
  let ctx = null, master = null, bgmBus = null, fxBus = null, analyser = null;
  let enabled = true;
  let volume = 0.6;
  let bgmTimer = null;
  let nextNoteTime = 0;
  let step = 0;
  let notesPlayed = 0;
  let lastFx = '';
  let lastFxAt = 0;
  let unlocked = false;

  /* F장조 계열의 평화로운 8마디 순환 (자체 작곡) */
  const CHORDS = [
    { root: 174.61, notes: [261.63, 329.63, 392.00, 523.25] },  /* F  */
    { root: 196.00, notes: [293.66, 349.23, 440.00, 587.33] },  /* G  */
    { root: 220.00, notes: [261.63, 349.23, 440.00, 523.25] },  /* Am */
    { root: 174.61, notes: [220.00, 261.63, 349.23, 440.00] },  /* F  */
    { root: 130.81, notes: [261.63, 329.63, 392.00, 523.25] },  /* C  */
    { root: 146.83, notes: [293.66, 349.23, 440.00, 587.33] },  /* Dm */
    { root: 196.00, notes: [293.66, 392.00, 493.88, 587.33] },  /* G  */
    { root: 130.81, notes: [261.63, 329.63, 392.00, 523.25] }   /* C  */
  ];
  /* 아르페지오 패턴 (8분음표 8칸) — 코드 톤 인덱스 */
  const PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];
  const STEP_DUR = 0.46;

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
    bgmBus = ctx.createGain();
    /* v1.0.1 — 배경음악(BGM)이 너무 커서 부담 없도록 기존(0.85)의 약 33%(0.28)로 낮춤.
       효과음(fxBus)은 그대로 두어 종·차임 소리는 선명하게 들린다. */
    bgmBus.gain.value = 0.28;
    bgmBus.connect(master);
    fxBus = ctx.createGain();
    fxBus.gain.value = 1.0;
    fxBus.connect(master);
    return ctx;
  }

  function unlock() {
    init();
    if (!ctx) return;
    unlocked = true;
    if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
    if (enabled) startBgm();
  }

  function setMasterGain() {
    if (!ctx || !master) return;
    const target = enabled ? 0.9 * volume : 0.0001;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, 0.25);
  }

  /* ── 악기: 부드러운 오르간 패드 ── */
  function organNote(freq, when, dur, gain = 0.11) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.12);
    g.gain.setValueAtTime(gain * 0.82, when + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    g.connect(bgmBus);
    const partials = [[1, 1], [2, 0.35], [3, 0.12], [4, 0.06]];
    for (const [mult, amp] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * mult;
      const pg = ctx.createGain();
      pg.gain.value = amp;
      o.connect(pg); pg.connect(g);
      o.start(when); o.stop(when + dur + 0.05);
    }
  }

  /* ── 악기: 맑은 피아노 플럭 ── */
  function pianoNote(freq, when, gain = 0.2) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.5);
    g.connect(bgmBus);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2.003;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.exponentialRampToValueAtTime(gain * 0.4, when + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + 0.7);
    o.connect(g); o2.connect(g2); g2.connect(bgmBus);
    o.start(when); o.stop(when + 1.6);
    o2.start(when); o2.stop(when + 0.8);
  }

  function scheduleStep(idx, when) {
    const bar = Math.floor(idx / 8) % CHORDS.length;
    const beat = idx % 8;
    const ch = CHORDS[bar];
    /* 부드러운 베이스 (마디 첫 박) */
    if (beat === 0) organNote(ch.root, when, STEP_DUR * 8 * 0.98, 0.075);
    /* 아르페지오 */
    const n = ch.notes[PATTERN[beat]];
    pianoNote(n * 2, when, beat % 4 === 0 ? 0.15 : 0.1);
    if (beat === 4 || beat === 0) organNote(n, when, STEP_DUR * 4 * 1.6, 0.045);
    /* 잔잔한 멜로디 — 4·6번째 박에 코드 최상단 한 옥타브 위 */
    if (beat === 3 || beat === 6) pianoNote(ch.notes[3] * 2, when, 0.07);
    notesPlayed++;
  }

  function scheduler() {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextNoteTime < now) nextNoteTime = now + 0.08;
    while (nextNoteTime < now + 0.9) {
      scheduleStep(step, nextNoteTime);
      step++;
      nextNoteTime += STEP_DUR;
    }
  }

  function startBgm() {
    init();
    if (!ctx) return;
    if (bgmTimer) clearInterval(bgmTimer);
    nextNoteTime = ctx.currentTime + 0.15;
    scheduler();
    bgmTimer = setInterval(scheduler, 220);
    setMasterGain();
  }

  function stopBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    setMasterGain();
  }

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) { init(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); startBgm(); }
    else { setMasterGain(); }
    return enabled;
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    setMasterGain();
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
    return {
      hasCtx: !!ctx, state: ctx ? ctx.state : 'none', enabled, unlocked, volume,
      bgmGain: bgmBus ? Math.round(bgmBus.gain.value * 1000) / 1000 : 0,
      bgmRunning: !!bgmTimer, notesPlayed, level: Math.round(level * 1000) / 1000, lastFx, lastFxAt
    };
  }

  return { init, unlock, setEnabled, setVolume, play, startBgm, stopBgm, debug,
    isEnabled: () => enabled, isUnlocked: () => unlocked, getVolume: () => volume };
})();

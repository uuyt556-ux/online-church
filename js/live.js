/* ============================================================
   모두의메타교회 — 실시간 채팅 (로컬 폴백)
   · 같은 기기의 다른 탭·창과 BroadcastChannel + localStorage 로 실시간 공유
   · 혼자일 때도 성도들의 다정한 인사를 살짝 들려줌
   ============================================================ */

const KEY = 'onlineChurch.chat.v1';
const CH = 'online-church-chat-v1';
const MAX = 60;

export function createChat({ onMessages, t }) {
  let messages = [];
  let bc = null;
  let botTimer = null;
  let replyTimer = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) messages = arr.slice(-MAX);
      }
    } catch (e) {}
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(messages.slice(-MAX))); } catch (e) {}
  }
  function emit() { onMessages && onMessages(messages.slice()); }

  function push(msg, broadcast) {
    messages.push(msg);
    if (messages.length > MAX) messages = messages.slice(-MAX);
    persist();
    emit();
    if (broadcast && bc) {
      try { bc.postMessage({ type: 'msg', msg }); } catch (e) {}
    }
  }

  load();
  if (!messages.length) {
    push({ id: 'sys1', system: true, text: '⛪ 모두의메타교회에 오신 것을 환영합니다', ts: Date.now() }, false);
    push({ id: 'bot-seed-1', name: '김은혜', text: '평안하세요 🤍 오늘도 은혜 가득한 하루 되세요', ts: Date.now() - 60000 }, false);
    push({ id: 'bot-seed-2', name: '박소망', text: '예배당 십자가 앞이 정말 성스러워요 ✨', ts: Date.now() - 30000 }, false);
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CH);
      bc.onmessage = (ev) => {
        const d = ev.data;
        if (d && d.type === 'msg' && d.msg && d.msg.id) {
          if (!messages.some((m) => m.id === d.msg.id)) {
            messages.push(d.msg);
            if (messages.length > MAX) messages = messages.slice(-MAX);
            emit();
          }
        }
      };
    }
  } catch (e) { bc = null; }

  window.addEventListener('storage', (ev) => {
    if (ev.key === KEY && ev.newValue) {
      try {
        const arr = JSON.parse(ev.newValue);
        if (Array.isArray(arr) && arr.length !== messages.length) { messages = arr.slice(-MAX); emit(); }
      } catch (e) {}
    }
  });

  function send(text, name) {
    const txt = String(text || '').trim().slice(0, 80);
    if (!txt) return false;
    const msg = { id: 'm' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: name || '순례자', text: txt, ts: Date.now(), me: true };
    push(msg, true);
    /* 다른 성도의 다정한 응답 (로컬 폴백) */
    if (replyTimer) clearTimeout(replyTimer);
    replyTimer = setTimeout(() => {
      const bots = [
        { name: '김은혜', key: 'chat.bot4' },
        { name: '박소망', key: 'chat.bot1' },
        { name: '이믿음', key: 'chat.bot3' }
      ];
      const b = bots[Math.floor(Math.random() * bots.length)];
      push({ id: 'bot' + Date.now(), name: b.name, text: t(b.key), ts: Date.now(), bot: true }, true);
    }, 1400 + Math.random() * 1600);
    return true;
  }

  /* 잔잔한 성도 인사 (가끔) */
  function startAmbient() {
    if (botTimer) return;
    botTimer = setInterval(() => {
      if (document.hidden) return;
      const last = messages[messages.length - 1];
      if (last && Date.now() - last.ts < 45000) return;
      const pool = [
        { name: '최사랑', key: 'chat.bot2' },
        { name: '정평안', key: 'chat.bot5' },
        { name: '한기쁨', key: 'chat.bot3' }
      ];
      const b = pool[Math.floor(Math.random() * pool.length)];
      push({ id: 'bot' + Date.now(), name: b.name, text: t(b.key), ts: Date.now(), bot: true }, true);
    }, 38000);
  }

  function clear() {
    messages = [];
    persist();
    emit();
  }

  return { get messages() { return messages; }, send, clear, startAmbient };
}

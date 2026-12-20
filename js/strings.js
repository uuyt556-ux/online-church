/* ============================================================
   모두의메타교회 (Everyone’s Meta Church) v1.0.0 — 한국어(KO) · English(EN)
   t(key, vars) · setLocale · toggleLocale · applyI18n
   ============================================================ */

export const STR = {
  ko: {
    'brand.name': '모두의메타교회',
    'brand.sub': 'EVERYONE’S META CHURCH',
    'brand.tagline': '빛으로 초대하는 온라인 예배당',
    'splash.sub': '예배당을 여는 중',
    'splash.tip': '잠시만 기다려 주세요 — 성스러운 빛이 당신을 맞이합니다',
    'splash.maker': '원철프로그램연구소',
    'splash.makerSub': 'WONCHEOL PROGRAM LAB',
    'splash.makerAria': '제작 원철프로그램연구소',

    'hud.blessing': '은혜',
    'hud.todayPray': '오늘 기도',
    'hud.blessingTitle': '누적 은혜 포인트',
    'hud.todayPrayTitle': '오늘 기도한 횟수',
    'hud.soundOn': 'BGM 끄기',
    'hud.soundOff': 'BGM 켜기',
    'hud.deco': '아바타 꾸미기',
    'hud.chat': '채팅',
    'hud.profile': '내 정보 · 설정',
    'time.auto': '자동',
    'time.day': '낮',
    'time.sunset': '노을',
    'time.night': '밤',
    'time.label': '시간대: 자동 · 낮 · 노을 · 밤',
    'time.toast.day': '☀️ 낮이 밝게 비칩니다',
    'time.toast.sunset': '🌇 노을이 예배당을 물들입니다',
    'time.toast.night': '🌙 별빛과 스테인드글라스가 빛납니다',

    'actions.label': '캐릭터 행동',
    'actions.pray': '기도하기',
    'actions.praise': '찬양하기',
    'actions.amen': '아멘!',
    'actions.candle': '기도촛불 3,000원',
    'actions.candleShort': '기도촛불',
    'actions.offering': '감사헌금',
    'actions.exitMotion': '모션 취소',

    'prompt.bell': '🔔 종 울리기',
    'prompt.bellShort': '종 울리기',
    'prompt.sit': '🪑 앉아서 예배하기',
    'prompt.stand': '🚶 일어서기',
    'prompt.bench': '🪑 벤치에 앉기',
    'prompt.candle': '🕯️ 기도 촛불 켜기 · 3,000원',
    'prompt.offering': '💰 헌금함 열기',
    'prompt.verse': '📖 오늘의 말씀 뽑기',
    'prompt.event': '✨ 은혜의 자리',

    'toast.bell': '🔔 종소리가 온 정원에 울려 퍼집니다 · 은혜 +{n}',
    'toast.pray': '🙏 기도로 마음을 모읍니다 · 은혜 +{n}',
    'toast.prayToday': '오늘 기도 {n}회',
    'toast.praise': '🎵 찬양이 하늘로 올라갑니다 · 은혜 +{n}',
    'toast.amen': '✨ 아멘! 마음에 평안이 가득합니다',
    'toast.sit': '🪑 앉아서 예배합니다 — 이동하면 일어납니다',
    'toast.stand': '일어났습니다',
    'toast.verseFirst': '📖 오늘의 말씀을 뽑았습니다 · 은혜 +{n}',
    'toast.verseAgain': '📖 말씀 카드를 다시 뽑았습니다',
    'toast.verseRead': '📖 말씀을 마음에 새겼습니다 · 은혜 +{n}',
    'toast.candle': '🕯️ {name}님의 기도 촛불이 켜졌습니다 · 은혜 +{n}',
    'toast.offering': '💰 {type} {amount}을 올렸습니다 · 은혜 +{n}',
    'toast.saved': '저장되었습니다',
    'toast.reset': '내 기록을 초기화했습니다',
    'toast.motionCancel': '모션을 멈췄습니다',
    'toast.bellNear': '🔔 종탑 아래에서 종을 울려 보세요 — 은혜 +10',
    'toast.welcome': '⛪ 모두의메타교회에 오신 것을 환영합니다',
    'toast.firstHint': '정원을 지나 예배당으로 들어가 보세요 · 가까이 가면 안내가 나타납니다',
    'toast.candleNeedName': '촛불에 새길 이름을 적어 주세요',
    'toast.offeringBadAmount': '1,000원 이상 1,000,000원 이하로 입력해 주세요',
    'toast.offeringNeedName': '헌금자 이름을 적어 주세요',
    'toast.payDone': '결제가 완료되었습니다',
    'toast.payCancelled': '결제를 취소했습니다',
    'toast.chatSent': '메시지를 보냈습니다',
    'toast.soundOn': '🔊 BGM을 켰습니다',
    'toast.soundOff': '🔇 BGM을 껐습니다',
    'toast.playOnly': '앱(Google Play) 버전에서 인앱결제로 이용할 수 있습니다',

    'pay.title': '결제 확인',
    'pay.item': '상품',
    'pay.price': '결제 금액',
    'pay.testNote': '테스트 버전에서는 실제 결제가 이루어지지 않습니다. 결제 버튼을 누르면 체험용으로 완료됩니다.',
    'pay.pay': '{price} 결제하기',
    'pay.cancel': '취소',
    'pay.processing': '결제 처리 중...',
    'pay.playNote': 'Google Play 인앱결제로 진행됩니다.',

    'deco.title': '🎨 아바타 꾸미기',
    'deco.lead': '머리 · 머리색 · 의상 · 액세서리를 골라 나만의 예배자로 꾸며 보세요. 변경 사항은 바로 캐릭터에 반영됩니다.',
    'deco.done': '꾸미기 완료',
    'deco.tabHair': '머리',
    'deco.tabHairColor': '머리색',
    'deco.tabOutfit': '의상',
    'deco.tabAccessory': '액세서리',
    'deco.hair.short': '단정한 숏컷',
    'deco.hair.long': '고운 긴머리',
    'deco.hair.bun': '단아한 쪽머리',
    'deco.hair.wave': '부드러운 웨이브',
    'deco.hc.black': '흑발',
    'deco.hc.brown': '밤갈색',
    'deco.hc.auburn': '적갈색',
    'deco.hc.blonde': '금발',
    'deco.hc.silver': '은발',
    'deco.of.navy': '네이비',
    'deco.of.burgundy': '버건디',
    'deco.of.forest': '숲초록',
    'deco.of.sky': '하늘빛',
    'deco.of.cream': '크림',
    'deco.of.purple': '보라',
    'deco.acc.none': '없음',
    'deco.acc.glasses': '안경',
    'deco.acc.beret': '베레모',
    'deco.acc.scarf': '목도리',
    'deco.acc.cross': '십자가 목걸이',
    'deco.acc.flower': '머리꽃',

    'candle.title': '🕯️ 기도 촛불 켜기',
    'candle.lead': '정성껏 이름과 기도 제목을 적어 주세요. 켜진 촛불은 예배당 기도 촛불대에 금빛 명패와 함께 켜집니다.',
    'candle.previewLabel': '기도 촛불대에 놓일 촛불 미리보기',
    'candle.previewName': '이름을 적어 주세요',
    'candle.previewWish': '기도 제목이 명패 옆에 새겨집니다',
    'candle.name': '이름',
    'candle.namePh': '예) 이원철',
    'candle.wish': '기도 제목',
    'candle.wishPh': '예) 우리 가족 모두 건강하고 평안하게 해주세요',
    'candle.btn': '기도 촛불 켜기 · 3,000원',
    'candle.btnPlay': '기도 촛불 켜기 · 3,000원 (Google Play 결제)',
    'candle.listTitle': '내가 켠 기도 촛불',
    'candle.empty': '아직 켠 촛불이 없습니다. 첫 촛불을 밝혀 보세요.',
    'candle.note': '🕯️ 촛불은 기도 촛불대에 켜지며 은혜 +15 · 웹에서는 테스트로 체험할 수 있어요',

    'offering.title': '💰 감사헌금 · 선교헌금',
    'offering.lead': '감사의 마음, 선교의 마음을 헌금함에 정성껏 담아 올려 보세요. 올리신 봉투가 헌금함으로 날아갑니다.',
    'offering.typeThanks': '감사헌금',
    'offering.typeMission': '선교헌금',
    'offering.typeLabel': '헌금 종류',
    'offering.amountLabel': '헌금 금액',
    'offering.customPh': '직접 입력 (1,000 ~ 1,000,000원)',
    'offering.name': '헌금자 이름',
    'offering.namePh': '예) 이원철',
    'offering.wish': '감사 · 기도 메시지',
    'offering.wishPh': '예) 가족 모두 건강하게 해주셔서 감사합니다',
    'offering.total': '올릴 헌금',
    'offering.btn': '{type} 올리기 · {amount}',
    'offering.listTitle': '내가 올린 헌금',
    'offering.empty': '아직 올린 헌금이 없습니다.',
    'offering.note': '💰 헌금 은혜 +20 · 웹에서는 실제 결제 없이 테스트로 체험할 수 있어요',
    'offering.playHint': 'Google Play 앱에서는 아래 금액 버튼(1,000원~700,000원) 중에서 선택해 주세요.',
    'offering.playOnly': 'Google Play 앱에서는 아래 버튼 금액 중에서 선택해 주세요.',

    'verse.title': '오늘의 말씀',
    'verse.eyebrow': '말씀 카드 · 오늘의 성경 구절',
    'verse.again': '다른 말씀 뽑기',
    'verse.close': '마음에 새기기',
    'verse.already': '오늘의 말씀은 이미 뽑았어요. 다른 말씀도 뽑아 볼 수 있습니다.',
    'verse.refCopied': '말씀을 마음에 새겼습니다',

    'chat.title': '실시간 채팅',
    'chat.lead': '지금 이 예배당에 함께한 성도들과 은혜를 나눠 보세요.',
    'chat.placeholder': '은혜 나누기... (최대 80자)',
    'chat.send': '보내기',
    'chat.empty': '아직 나눈 이야기가 없습니다. 먼저 인사를 건네 보세요 👋',
    'chat.me': '나',
    'chat.systemWelcome': '⛪ 모두의메타교회에 오신 것을 환영합니다',
    'chat.note': '이 기기의 다른 탭·창과도 실시간으로 연결됩니다',
    'chat.bot1': '평안하세요 🤍 오늘도 은혜 가득한 하루 되세요',
    'chat.bot2': '예배당 십자가 앞이 정말 성스러워요 ✨',
    'chat.bot3': '오늘 말씀 카드 뽑아 보셨어요? 마음이 따뜻해집니다',
    'chat.bot4': '함께 기도해 주셔서 감사해요 🙏',
    'chat.bot5': '노을 질 때 스테인드글라스가 정말 아름다워요 🌇',

    'settings.title': '내 정보 · 설정',
    'settings.lead': '예배당에서 부를 이름과 아바타를 정할 수 있습니다.',
    'settings.name': '이름',
    'settings.namePh': '예) 은혜로운 순례자',
    'settings.dice': '이름 추천',
    'settings.decoBtn': '🎨 아바타 꾸미기',
    'settings.stats': '은혜 {b} · 오늘 기도 {p}회 · 켠 촛불 {c}개 · 올린 헌금 {o}건',
    'settings.volume': 'BGM 음량',
    'settings.save': '저장하고 닫기',
    'settings.reset': '내 기록 초기화',
    'settings.resetConfirm': '은혜 · 촛불 · 헌금 · 채팅 기록을 모두 지울까요?',
    'settings.note': '모두의메타교회(Modu Meta Church · Everyone’s Meta Church)는 원철프로그램연구소가 만든 3D 온라인 예배당입니다. 모든 기록은 이 기기에 저장됩니다.',

    'npc.pastor': '김 목사님',
    'label.me': '나',
    'common.close': '닫기',
    'common.won': '원'
  },

  en: {
    'brand.name': 'Everyone’s Meta Church',
    'brand.sub': '모두의메타교회',
    'brand.tagline': 'An online sanctuary of light',
    'splash.sub': 'Opening the sanctuary',
    'splash.tip': 'One moment — a holy light is welcoming you',
    'splash.maker': 'Woncheol Program Lab',
    'splash.makerSub': '원철프로그램연구소',
    'splash.makerAria': 'Made by Woncheol Program Lab',

    'hud.blessing': 'Blessing',
    'hud.todayPray': 'Prayed today',
    'hud.blessingTitle': 'Total blessing points',
    'hud.todayPrayTitle': 'Prayers today',
    'hud.soundOn': 'BGM off',
    'hud.soundOff': 'BGM on',
    'hud.deco': 'Customize avatar',
    'hud.chat': 'Chat',
    'hud.profile': 'Profile · Settings',
    'time.auto': 'Auto',
    'time.day': 'Day',
    'time.sunset': 'Dusk',
    'time.night': 'Night',
    'time.label': 'Time of day: Auto · Day · Dusk · Night',
    'time.toast.day': '☀️ Daylight fills the sanctuary',
    'time.toast.sunset': '🌇 Dusk paints the church in gold',
    'time.toast.night': '🌙 Stars and stained glass shine',

    'actions.label': 'Character actions',
    'actions.pray': 'Pray',
    'actions.praise': 'Praise',
    'actions.amen': 'Amen!',
    'actions.candle': 'Prayer Candle ₩3,000',
    'actions.candleShort': 'Candle',
    'actions.offering': 'Offering',
    'actions.exitMotion': 'Cancel motion',

    'prompt.bell': '🔔 Ring the bell',
    'prompt.bellShort': 'Ring bell',
    'prompt.sit': '🪑 Sit and worship',
    'prompt.stand': '🚶 Stand up',
    'prompt.bench': '🪑 Sit on the bench',
    'prompt.candle': '🕯️ Light a prayer candle · ₩3,000',
    'prompt.offering': '💰 Open offering box',
    'prompt.verse': "📖 Draw today's verse",
    'prompt.event': '✨ Place of grace',

    'toast.bell': '🔔 The bell tolls across the garden · Blessing +{n}',
    'toast.pray': '🙏 You gather your heart in prayer · Blessing +{n}',
    'toast.prayToday': '{n} prayers today',
    'toast.praise': '🎵 Praise rises to heaven · Blessing +{n}',
    'toast.amen': '✨ Amen! Peace fills your heart',
    'toast.sit': '🪑 Seated for worship — move to stand up',
    'toast.stand': 'You stood up',
    'toast.verseFirst': "📖 You drew today's verse · Blessing +{n}",
    'toast.verseAgain': '📖 You drew another verse card',
    'toast.verseRead': '📖 Verse kept in your heart · Blessing +{n}',
    'toast.candle': '🕯️ {name}’s prayer candle is lit · Blessing +{n}',
    'toast.offering': '💰 {type} {amount} offered · Blessing +{n}',
    'toast.saved': 'Saved',
    'toast.reset': 'Your records were reset',
    'toast.motionCancel': 'Motion cancelled',
    'toast.bellNear': '🔔 Try ringing the bell beneath the tower — Blessing +10',
    'toast.welcome': '⛪ Welcome to Everyone’s Meta Church',
    'toast.firstHint': 'Walk through the garden into the sanctuary · prompts appear when you are close',
    'toast.candleNeedName': 'Please write a name for the candle',
    'toast.offeringBadAmount': 'Please enter between ₩1,000 and ₩1,000,000',
    'toast.offeringNeedName': 'Please write the giver’s name',
    'toast.payDone': 'Payment complete',
    'toast.payCancelled': 'Payment cancelled',
    'toast.chatSent': 'Message sent',
    'toast.soundOn': '🔊 BGM on',
    'toast.soundOff': '🔇 BGM off',
    'toast.playOnly': 'Available via in-app purchase in the Google Play app',

    'pay.title': 'Confirm payment',
    'pay.item': 'Item',
    'pay.price': 'Amount',
    'pay.testNote': 'This is a test version — no real payment is made. Pressing Pay completes it as a demo.',
    'pay.pay': 'Pay {price}',
    'pay.cancel': 'Cancel',
    'pay.processing': 'Processing payment...',
    'pay.playNote': 'This will be processed by Google Play in-app billing.',

    'deco.title': '🎨 Customize Avatar',
    'deco.lead': 'Choose hair, hair color, outfit and accessory to make your own worshipper. Changes apply to your character right away.',
    'deco.done': 'Done',
    'deco.tabHair': 'Hair',
    'deco.tabHairColor': 'Hair color',
    'deco.tabOutfit': 'Outfit',
    'deco.tabAccessory': 'Accessory',
    'deco.hair.short': 'Neat short cut',
    'deco.hair.long': 'Graceful long hair',
    'deco.hair.bun': 'Elegant bun',
    'deco.hair.wave': 'Soft waves',
    'deco.hc.black': 'Black',
    'deco.hc.brown': 'Chestnut',
    'deco.hc.auburn': 'Auburn',
    'deco.hc.blonde': 'Blonde',
    'deco.hc.silver': 'Silver',
    'deco.of.navy': 'Navy',
    'deco.of.burgundy': 'Burgundy',
    'deco.of.forest': 'Forest',
    'deco.of.sky': 'Sky',
    'deco.of.cream': 'Cream',
    'deco.of.purple': 'Purple',
    'deco.acc.none': 'None',
    'deco.acc.glasses': 'Glasses',
    'deco.acc.beret': 'Beret',
    'deco.acc.scarf': 'Scarf',
    'deco.acc.cross': 'Cross necklace',
    'deco.acc.flower': 'Hair flower',

    'candle.title': '🕯️ Light a Prayer Candle',
    'candle.lead': 'Write a name and prayer request with care. Your candle will be lit on the sanctuary candle stand with a golden name plate.',
    'candle.previewLabel': 'Preview of the candle on the prayer stand',
    'candle.previewName': 'Write a name',
    'candle.previewWish': 'Your prayer will be engraved beside the plate',
    'candle.name': 'Name',
    'candle.namePh': 'e.g. Woncheol Lee',
    'candle.wish': 'Prayer request',
    'candle.wishPh': 'e.g. Please keep our whole family healthy and at peace',
    'candle.btn': 'Light a prayer candle · ₩3,000',
    'candle.btnPlay': 'Light a prayer candle · ₩3,000 (Google Play)',
    'candle.listTitle': 'My prayer candles',
    'candle.empty': 'No candles yet. Light your first candle.',
    'candle.note': '🕯️ The candle is lit on the prayer stand · Blessing +15 · Web is a test experience',

    'offering.title': '💰 Thanksgiving · Mission Offering',
    'offering.lead': 'Place your heart of thanks and mission into the offering box. Your envelope will fly into the box.',
    'offering.typeThanks': 'Thanksgiving',
    'offering.typeMission': 'Mission',
    'offering.typeLabel': 'Offering type',
    'offering.amountLabel': 'Amount',
    'offering.customPh': 'Enter amount (₩1,000 ~ ₩1,000,000)',
    'offering.name': 'Giver’s name',
    'offering.namePh': 'e.g. Woncheol Lee',
    'offering.wish': 'Thanks · prayer message',
    'offering.wishPh': 'e.g. Thank you for keeping our family healthy',
    'offering.total': 'Offering to give',
    'offering.btn': 'Offer {type} · {amount}',
    'offering.listTitle': 'My offerings',
    'offering.empty': 'No offerings yet.',
    'offering.note': '💰 Offering gives Blessing +20 · Web is a test experience without real payment',
    'offering.playHint': 'In the Google Play app, choose one of the amount buttons below (₩1,000~₩700,000).',
    'offering.playOnly': 'In the Google Play app, please choose one of the amount buttons below.',

    'verse.title': "Today's Verse",
    'verse.eyebrow': 'Verse Card · Today’s Scripture',
    'verse.again': 'Draw another verse',
    'verse.close': 'Keep in my heart',
    'verse.already': "You already drew today's verse. You can draw another one too.",
    'verse.refCopied': 'Verse kept in your heart',

    'chat.title': 'Live Chat',
    'chat.lead': 'Share grace with the worshippers in this sanctuary right now.',
    'chat.placeholder': 'Share grace... (max 80 chars)',
    'chat.send': 'Send',
    'chat.empty': 'No messages yet. Say hello first 👋',
    'chat.me': 'Me',
    'chat.systemWelcome': '⛪ Welcome to Everyone’s Meta Church',
    'chat.note': 'Also connects live with other tabs and windows on this device',
    'chat.bot1': 'Peace be with you 🤍 Have a grace-filled day',
    'chat.bot2': 'The cross in the sanctuary is so holy ✨',
    'chat.bot3': "Did you draw today's verse card? It warms the heart",
    'chat.bot4': 'Thank you for praying with me 🙏',
    'chat.bot5': 'The stained glass is stunning at dusk 🌇',

    'settings.title': 'Profile · Settings',
    'settings.lead': 'Set the name and avatar to use in the sanctuary.',
    'settings.name': 'Name',
    'settings.namePh': 'e.g. Graceful Pilgrim',
    'settings.dice': 'Suggest name',
    'settings.decoBtn': '🎨 Customize avatar',
    'settings.stats': 'Blessing {b} · Prayers today {p} · Candles {c} · Offerings {o}',
    'settings.volume': 'BGM volume',
    'settings.save': 'Save and close',
    'settings.reset': 'Reset my records',
    'settings.resetConfirm': 'Delete all blessings, candles, offerings and chat records?',
    'settings.note': 'Everyone’s Meta Church (Modu Meta Church) is a 3D online sanctuary by Woncheol Program Lab. All records are stored on this device.',

    'npc.pastor': 'Pastor Kim',
    'label.me': 'Me',
    'common.close': 'Close',
    'common.won': 'KRW'
  }
};

let locale = 'ko';
const listeners = new Set();

export function getLocale() { return locale; }

export function detectLocale() {
  try {
    const saved = localStorage.getItem('onlineChurch.lang');
    if (saved === 'ko' || saved === 'en') { locale = saved; return locale; }
  } catch (e) {}
  const nav = (navigator.language || 'ko').toLowerCase();
  locale = nav.startsWith('ko') ? 'ko' : 'en';
  return locale;
}

export function setLocale(l) {
  locale = l === 'en' ? 'en' : 'ko';
  try { localStorage.setItem('onlineChurch.lang', locale); } catch (e) {}
  document.documentElement.lang = locale;
  applyI18n();
  listeners.forEach((fn) => { try { fn(locale); } catch (e) {} });
}

export function toggleLocale() { setLocale(locale === 'ko' ? 'en' : 'ko'); return locale; }

export function onLocaleChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function t(key, vars) {
  let s = (STR[locale] && STR[locale][key]) ?? STR.ko[key] ?? key;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  }
  return s;
}

export function applyI18n(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    const v = t(k);
    if (v !== k) el.textContent = v;
  });
  scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const k = el.getAttribute('data-i18n-html');
    const v = t(k);
    if (v !== k) el.innerHTML = v;
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const k = el.getAttribute('data-i18n-ph');
    const v = t(k);
    if (v !== k) el.setAttribute('placeholder', v);
  });
  scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const k = el.getAttribute('data-i18n-aria');
    const v = t(k);
    if (v !== k) el.setAttribute('aria-label', v);
  });
  scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const k = el.getAttribute('data-i18n-title');
    const v = t(k);
    if (v !== k) el.setAttribute('title', v);
  });
  /* 언어 토글 버튼의 KO/EN 강조 */
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
    btn.querySelectorAll('.lang-opt').forEach((opt, i) => {
      const on = (i === 0 && locale === 'ko') || (i === 1 && locale === 'en');
      opt.classList.toggle('is-on', on);
    });
    btn.setAttribute('aria-label', locale === 'ko' ? 'Switch to English' : '한국어로 전환');
  });
}

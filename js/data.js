/* ============================================================
   모두의메타교회 (Everyone’s Meta Church) v1.0.0 — 정적 데이터
   말씀 · 설교 · 성도 NPC · 아바타 꾸미기 · 헌금 종류
   ============================================================ */

/* 오늘의 말씀 카드 24선 (개역한글 · KJV/WEB 공용 도메인 발췌) */
export const VERSES = [
  { ref: '시편 23:1', refEn: 'Psalm 23:1',
    ko: '여호와는 나의 목자시니 내게 부족함이 없으리로다',
    en: 'The LORD is my shepherd; I shall not want.' },
  { ref: '요한복음 3:16', refEn: 'John 3:16',
    ko: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라',
    en: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
  { ref: '빌립보서 4:13', refEn: 'Philippians 4:13',
    ko: '내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라',
    en: 'I can do all things through Christ which strengtheneth me.' },
  { ref: '시편 46:1', refEn: 'Psalm 46:1',
    ko: '하나님은 우리의 피난처시요 힘이시니 환난 중에 만날 큰 도움이시라',
    en: 'God is our refuge and strength, a very present help in trouble.' },
  { ref: '이사야 41:10', refEn: 'Isaiah 41:10',
    ko: '두려워하지 말라 내가 너와 함께 함이라 놀라지 말라 나는 네 하나님이 됨이라',
    en: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God.' },
  { ref: '마태복음 11:28', refEn: 'Matthew 11:28',
    ko: '수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라',
    en: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
  { ref: '시편 119:105', refEn: 'Psalm 119:105',
    ko: '주의 말씀은 내 발에 등이요 내 길에 빛이니이다',
    en: 'Thy word is a lamp unto my feet, and a light unto my path.' },
  { ref: '잠언 3:5', refEn: 'Proverbs 3:5',
    ko: '너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라',
    en: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
  { ref: '로마서 8:28', refEn: 'Romans 8:28',
    ko: '하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라',
    en: 'And we know that all things work together for good to them that love God.' },
  { ref: '여호수아 1:9', refEn: 'Joshua 1:9',
    ko: '강하고 담대하라 두려워하지 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라',
    en: 'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
  { ref: '시편 121:1-2', refEn: 'Psalm 121:1-2',
    ko: '내가 산을 향하여 눈을 들리라 나의 도움이 어디서 올까 나의 도움은 천지를 지으신 여호와에게서로다',
    en: 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth.' },
  { ref: '고린도후서 12:9', refEn: '2 Corinthians 12:9',
    ko: '내 은혜가 네게 족하도다 이는 내 능력이 약한 데서 온전하여짐이라',
    en: 'My grace is sufficient for thee: for my strength is made perfect in weakness.' },
  { ref: '예레미야 29:11', refEn: 'Jeremiah 29:11',
    ko: '너희를 향한 나의 생각을 내가 아나니 평안이요 재앙이 아니니라 너희에게 미래와 희망을 주는 것이니라',
    en: 'For I know the thoughts that I think toward you, thoughts of peace, and not of evil, to give you an expected end.' },
  { ref: '시편 27:1', refEn: 'Psalm 27:1',
    ko: '여호와는 나의 빛이요 나의 구원이시니 내가 누구를 두려워하리요',
    en: 'The LORD is my light and my salvation; whom shall I fear?' },
  { ref: '데살로니가전서 5:16-18', refEn: '1 Thessalonians 5:16-18',
    ko: '항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라',
    en: 'Rejoice evermore. Pray without ceasing. In every thing give thanks.' },
  { ref: '마태복음 5:16', refEn: 'Matthew 5:16',
    ko: '이같이 너희 빛이 사람 앞에 비치게 하여 그들로 너희 착한 행실을 보고 하늘에 계신 너희 아버지께 영광을 돌리게 하라',
    en: 'Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.' },
  { ref: '시편 37:4', refEn: 'Psalm 37:4',
    ko: '또 여호와를 기뻐하라 그가 네 마음의 소원을 네게 이루어 주시리로다',
    en: 'Delight thyself also in the LORD; and he shall give thee the desires of thine heart.' },
  { ref: '이사야 40:31', refEn: 'Isaiah 40:31',
    ko: '오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리가 날개치며 올라감 같을 것이요',
    en: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.' },
  { ref: '갈라디아서 5:22', refEn: 'Galatians 5:22',
    ko: '오직 성령의 열매는 사랑과 희락과 화평과 오래 참음과 자비와 양선과 충성과',
    en: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.' },
  { ref: '요한복음 14:27', refEn: 'John 14:27',
    ko: '평안을 너희에게 끼치노니 곧 나의 평안을 너희에게 주노라',
    en: 'Peace I leave with you, my peace I give unto you.' },
  { ref: '시편 91:1', refEn: 'Psalm 91:1',
    ko: '지존자의 은밀한 곳에 거주하며 전능자의 그늘 아래에 사는 자여',
    en: 'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.' },
  { ref: '베드로전서 5:7', refEn: '1 Peter 5:7',
    ko: '너희 염려를 다 주께 맡겨 버리라 이는 그가 너희를 돌보심이라',
    en: 'Casting all your care upon him; for he careth for you.' },
  { ref: '시편 34:18', refEn: 'Psalm 34:18',
    ko: '여호와께서 마음이 상한 자를 가까이 하시고 충심으로 통회하는 자를 구원하시는도다',
    en: 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.' },
  { ref: '디모데후서 1:7', refEn: '2 Timothy 1:7',
    ko: '하나님이 우리에게 주신 것은 두려워하는 마음이 아니요 오직 능력과 사랑과 절제하는 마음이니',
    en: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' }
];

/* 목사님 설교 멘트 (말풍선에 순환) */
export const SERMONS = [
  { ko: '오늘도 주의 은혜가 여러분과 함께하시길 축복합니다.', en: 'May the grace of the Lord be with you today.' },
  { ko: '두려움의 문 앞에서 믿음의 노래를 부릅시다 — 시편 27:1', en: 'At the door of fear, let us sing a song of faith — Psalm 27:1' },
  { ko: '수고하고 무거운 짐 진 자는 다 주께로 나아오세요 — 마태복음 11:28', en: 'Come to Him, all who are weary and burdened — Matthew 11:28' },
  { ko: '작은 촛불 하나가 어둠을 밝힙니다. 여러분의 마음도 오늘 빛나기를 바랍니다.', en: 'One small candle lights the dark. May your heart shine today.' },
  { ko: '주의 말씀은 내 발에 등이요 내 길에 빛이니이다 — 시편 119:105', en: 'Your word is a lamp to my feet and a light to my path — Psalm 119:105' },
  { ko: '염려를 다 주께 맡기세요. 그가 여러분을 돌보십니다 — 베드로전서 5:7', en: 'Cast all your anxiety on Him, for He cares for you — 1 Peter 5:7' },
  { ko: '항상 기뻐하고, 쉬지 말고 기도하고, 범사에 감사하세요 — 살전 5:16-18', en: 'Rejoice always, pray continually, give thanks in all things — 1 Thess 5:16-18' },
  { ko: '여호와를 앙망하는 자는 새 힘을 얻으리니 — 이사야 40:31', en: 'Those who hope in the Lord will renew their strength — Isaiah 40:31' }
];

/* 성도 NPC (자리 · 이름 · 의상 색) */
export const NPCS = {
  pastor: { ko: '김 목사님', en: 'Pastor Kim', outfit: 0xf4efe4, hair: 0x2a211b, hairStyle: 'short' },
  platform: [
    { ko: '찬양 인도자 은혜', en: 'Worship Leader Eunhye', x: -5.0, z: -73.4, ry: 0, outfit: 0x7d2e3a, hair: 0x2b2118, hairStyle: 'long' },
    { ko: '찬양 인도자 소망', en: 'Worship Leader Somang', x: 4.9, z: -73.2, ry: 0, outfit: 0x2e4a7d, hair: 0x4a3324, hairStyle: 'short' }
  ],
  /* 장의자에 앉은 성도들 (row: 0..12 → z = -20 - row*2.5) */
  seated: [
    { ko: '김은혜', en: 'Eunhye', side: -1, block: 0, x: -4.55, row: 1, outfit: 0x6a4b9a, hair: 0x2b2118, hairStyle: 'long' },
    { ko: '박소망', en: 'Somang', side: 1, block: 0, x: 4.55, row: 1, outfit: 0x2f6a4f, hair: 0x6b4423, hairStyle: 'short' },
    { ko: '이믿음', en: 'Mideum', side: -1, block: 0, x: -4.6, row: 3, outfit: 0x2e4a7d, hair: 0xd9a94e, hairStyle: 'bun' },
    { ko: '최사랑', en: 'Sarang', side: 1, block: 0, x: 4.6, row: 3, outfit: 0x7d2e3a, hair: 0x2b2118, hairStyle: 'wave' },
    { ko: '정평안', en: 'Pyeongan', side: -1, block: 0, x: -4.55, row: 5, outfit: 0xe8dcc8, hair: 0xcfd3da, hairStyle: 'short' },
    { ko: '한기쁨', en: 'Gippeum', side: 1, block: 0, x: 4.55, row: 5, outfit: 0x6fa3d8, hair: 0x6b4423, hairStyle: 'long' },
    { ko: '윤감사', en: 'Gamsa', side: -1, block: 0, x: -4.6, row: 7, outfit: 0x2f6a4f, hair: 0x2b2118, hairStyle: 'short' },
    { ko: '강빛나', en: 'Bitna', side: 1, block: 0, x: 4.6, row: 7, outfit: 0x6a4b9a, hair: 0x8a3a2a, hairStyle: 'bun' },
    { ko: '조다윗', en: 'David', side: -1, block: 0, x: -4.55, row: 9, outfit: 0x2e4a7d, hair: 0x2b2118, hairStyle: 'short' },
    { ko: '송새힘', en: 'Saehim', side: 1, block: 0, x: 4.55, row: 9, outfit: 0xe8dcc8, hair: 0xd9a94e, hairStyle: 'long' },
    { ko: '임요한', en: 'John', side: -1, block: 1, x: -10.3, row: 2, outfit: 0x7d2e3a, hair: 0x4a3324, hairStyle: 'short' },
    { ko: '배하늘', en: 'Haneul', side: 1, block: 1, x: 10.3, row: 4, outfit: 0x6fa3d8, hair: 0x2b2118, hairStyle: 'wave' },
    { ko: '서은총', en: 'Eunchong', side: -1, block: 1, x: -10.35, row: 6, outfit: 0x2f6a4f, hair: 0xcfd3da, hairStyle: 'bun' },
    { ko: '노찬송', en: 'Chansong', side: 1, block: 1, x: 10.35, row: 8, outfit: 0x6a4b9a, hair: 0x6b4423, hairStyle: 'long' }
  ],
  /* 정원 산책 성도 */
  garden: [
    { ko: '유평화', en: 'Pyeonghwa', x: 5.2, z: 24.5, ry: -1.9, outfit: 0x7d2e3a, hair: 0x2b2118, hairStyle: 'long' },
    { ko: '안은혜', en: 'Eunhye A.', x: -6.4, z: 31.0, ry: 1.6, outfit: 0x2e4a7d, hair: 0x6b4423, hairStyle: 'short' },
    { ko: '고요셉', en: 'Joseph', x: -16.5, z: 38.0, ry: 0.8, outfit: 0x2f6a4f, hair: 0x2b2118, hairStyle: 'short' },
    { ko: '문하람', en: 'Haram', x: 24.5, z: 31.5, ry: -2.4, outfit: 0x6a4b9a, hair: 0x8a3a2a, hairStyle: 'bun' }
  ]
};

/* 아바타 꾸미기 */
export const DECO = {
  tabs: [
    { id: 'hair', key: 'deco.tabHair', icon: '💇' },
    { id: 'hairColor', key: 'deco.tabHairColor', icon: '🎨' },
    { id: 'outfit', key: 'deco.tabOutfit', icon: '👕' },
    { id: 'accessory', key: 'deco.tabAccessory', icon: '✨' }
  ],
  hair: [
    { id: 'short', key: 'deco.hair.short', ico: '💇' },
    { id: 'long', key: 'deco.hair.long', ico: '👧' },
    { id: 'bun', key: 'deco.hair.bun', ico: '🍡' },
    { id: 'wave', key: 'deco.hair.wave', ico: '🌀' }
  ],
  hairColor: [
    { id: 0x2b2118, key: 'deco.hc.black' },
    { id: 0x6b4423, key: 'deco.hc.brown' },
    { id: 0x8a3a2a, key: 'deco.hc.auburn' },
    { id: 0xd9a94e, key: 'deco.hc.blonde' },
    { id: 0xcfd3da, key: 'deco.hc.silver' }
  ],
  outfit: [
    { id: 0x2e4a7d, key: 'deco.of.navy' },
    { id: 0x7d2e3a, key: 'deco.of.burgundy' },
    { id: 0x2f6a4f, key: 'deco.of.forest' },
    { id: 0x6fa3d8, key: 'deco.of.sky' },
    { id: 0xe8dcc8, key: 'deco.of.cream' },
    { id: 0x6a4b9a, key: 'deco.of.purple' }
  ],
  accessory: [
    { id: 'none', key: 'deco.acc.none', ico: '🚫' },
    { id: 'glasses', key: 'deco.acc.glasses', ico: '👓' },
    { id: 'beret', key: 'deco.acc.beret', ico: '🎩' },
    { id: 'scarf', key: 'deco.acc.scarf', ico: '🧣' },
    { id: 'cross', key: 'deco.acc.cross', ico: '✝️' },
    { id: 'flower', key: 'deco.acc.flower', ico: '🌸' }
  ]
};

/* 헌금 종류 */
export const OFFERING_TYPES = [
  { id: 'thanks', key: 'offering.typeThanks', ico: '🙏' },
  { id: 'mission', key: 'offering.typeMission', ico: '🌍' }
];
export const OFFERING_PRESETS = [1000, 5000, 10000, 50000, 100000, 500000];

/* 촛불 가격 · 플레이 인앱결제 SKU (Play Console 미등록 시에도 웹은 테스트 모달) */
export const CANDLE_PRICE = 3000;
export const OFFERING_MIN = 1000;
export const OFFERING_MAX = 1000000;
export const OFFERING_PLAY_MAX = 700000;

/* 이름 추천 */
export const NAME_SUGGESTIONS = [
  '은혜로운 빛', '평안한 마음', '소망의 노래', '사랑의 순례자', '기쁨의 샘', '빛의 자녀', '감사의 사람', '새힘을 얻은 자'
];

export const STORAGE_KEYS = {
  save: 'onlineChurch.save.v1',
  look: 'onlineChurch.look.v1',
  lang: 'onlineChurch.lang',
  time: 'onlineChurch.time'
};

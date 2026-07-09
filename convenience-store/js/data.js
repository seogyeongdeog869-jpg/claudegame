/* ============================================================
   클로드마트 24 — 데이터 정의 (상품/업그레이드/직원/퀘스트/업적/밸런스)
   ============================================================ */
'use strict';

/* ---------- 공용 유틸 ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp  = (a, b, t) => a + (b - a) * t;
const rand  = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick  = arr => arr[Math.floor(Math.random() * arr.length)];
const pad2  = n => (n < 10 ? '0' : '') + n;

function fmtMoney(v){
  v = Math.floor(v);
  const neg = v < 0; if (neg) v = -v;
  let s;
  if (v >= 1e12)      s = (v / 1e12).toFixed(v < 1e13 ? 2 : 1) + '조';
  else if (v >= 1e8)  s = (v / 1e8).toFixed(v < 1e9 ? 2 : 1) + '억';
  else if (v >= 1e5)  s = (v / 1e4).toFixed(v < 1e6 ? 1 : 0) + '만';
  else                s = v.toLocaleString('ko-KR');
  return (neg ? '-' : '') + s + '원';
}
function fmtNum(v){
  v = Math.floor(v);
  if (v >= 1e8) return (v / 1e8).toFixed(1) + '억';
  if (v >= 1e5) return (v / 1e4).toFixed(v < 1e6 ? 1 : 0) + '만';
  return v.toLocaleString('ko-KR');
}
function fmtDur(sec){
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m > 0 ? `${m}분 ${pad2(s)}초` : `${s}초`;
}

/* ---------- 상품 ---------- */
const PRODUCTS = [
  { id:'gimbap',      name:'삼각김밥',   emoji:'🍙', cost:400,   price:750,   unlock:1,  color:'#f2ead8' },
  { id:'ramen',       name:'컵라면',     emoji:'🍜', cost:600,   price:1150,  unlock:2,  color:'#e2543e' },
  { id:'cola',        name:'콜라',       emoji:'🥤', cost:500,   price:950,   unlock:3,  color:'#e0392f' },
  { id:'snack',       name:'과자',       emoji:'🍿', cost:700,   price:1350,  unlock:4,  color:'#f4a83c' },
  { id:'bungeoppang', name:'붕어빵',     emoji:'🐟', cost:500,   price:1050,  unlock:5,  color:'#d8a15a' },
  { id:'sandwich',    name:'샌드위치',   emoji:'🥪', cost:1100,  price:2100,  unlock:6,  color:'#cfe3a8' },
  { id:'hotbar',      name:'핫바',       emoji:'🌭', cost:800,   price:1650,  unlock:7,  color:'#c9663a' },
  { id:'coffee',      name:'원두커피',   emoji:'☕', cost:1000,  price:1950,  unlock:8,  color:'#8d5a3b' },
  { id:'icecream',    name:'아이스크림', emoji:'🍦', cost:1300,  price:2550,  unlock:10, color:'#f8c8dc' },
  { id:'mask',        name:'마스크팩',   emoji:'🧖', cost:1500,  price:3100,  unlock:11, color:'#bfe3f0' },
  { id:'dosirak',     name:'프리미엄 도시락', emoji:'🍱', cost:2300, price:4500, unlock:13, color:'#e7cf9f' },
  { id:'chicken',     name:'통다리 치킨', emoji:'🍗', cost:3600,  price:7200,  unlock:16, color:'#e8a34c' },
  { id:'cake',        name:'조각 케이크', emoji:'🍰', cost:5500,  price:11000, unlock:20, color:'#f3b8d9' },
  { id:'wine',        name:'하우스 와인', emoji:'🍷', cost:9500,  price:19500, unlock:24, color:'#7b2b4e' },
  { id:'redginseng',  name:'홍삼정 세트', emoji:'🫙', cost:12000, price:25500, unlock:26, color:'#8a2f2f' },
  { id:'gift',        name:'명절 선물세트', emoji:'🎁', cost:16000, price:34000, unlock:28, color:'#e05666' },
];
const prodById = id => PRODUCTS.find(p => p.id === id);

/* ---------- 업그레이드 ---------- */
const UPGRADES = [
  { id:'pos',       icon:'🖥️', name:'포스기 성능',     unlock:2, base:8000,   mult:1.6,  max:20, per:'판매가 +5%',              info:l=>`판매가 +${5*l}%` },
  { id:'scanner',   icon:'📟', name:'스캐너 강화',     unlock:3, base:9000,   mult:1.6,  max:12, per:'수동 계산 +8% · 콤보 유지↑', info:l=>`수동 계산 +${8*l}%` },
  { id:'shelfCap',  icon:'🗄️', name:'진열대 확장',     unlock:2, base:5000,   mult:1.5,  max:15, per:'진열 용량 +6칸',           info:l=>`진열대 용량 ${12+6*l}칸` },
  { id:'warehouse', icon:'🏬', name:'창고 확장',       unlock:3, base:6000,   mult:1.5,  max:25, per:'창고 용량 +100',          info:l=>`창고 용량 ${100+100*l}` },
  { id:'delivery',  icon:'🛻', name:'배송 계약',       unlock:4, base:10000,  mult:1.6,  max:10, per:'배송 시간 -6%',           info:l=>`배송 시간 -${6*l}%` },
  { id:'marketing', icon:'📣', name:'마케팅',          unlock:5, base:12000,  mult:1.6,  max:15, per:'손님 +8%',               info:l=>`손님 유입 +${8*l}%` },
  { id:'bulk',      icon:'🏷️', name:'대량구매 할인',   unlock:7, base:15000,  mult:1.65, max:10, per:'발주 원가 -3%',           info:l=>`발주 원가 -${3*l}%` },
  { id:'interior',  icon:'🪴', name:'인테리어',        unlock:6, base:20000,  mult:1.7,  max:10, per:'인내심 +10% · 평판 획득↑', info:l=>`손님 인내심 +${10*l}%` },
  { id:'basket',    icon:'🧺', name:'장바구니 프로모션', unlock:8, base:18000,  mult:1.65, max:10, per:'1인 구매량 +6%',          info:l=>`구매량 +${6*l}%` },
  { id:'orderSlot', icon:'📑', name:'발주 라인 증설',   unlock:5, base:30000,  mult:6,    max:3,  per:'동시 발주 +1건',          info:l=>`동시 발주 ${1+l}건` },
  { id:'register',  icon:'🛎️', name:'계산대 추가',     unlock:9, base:120000, mult:8,    max:2,  per:'계산대 +1대',            info:l=>`계산대 ${1+l}대` },
  { id:'showcase',  icon:'❄️', name:'냉장 쇼케이스',   unlock:9, base:16000,  mult:1.62, max:12, per:'판매가 +3%',              info:l=>`판매가 +${3*l}%` },
  { id:'membership',icon:'🎟️', name:'멤버십 적립',     unlock:10,base:22000,  mult:1.6,  max:12, per:'단골 재방문 +4%',         info:l=>`손님 유입 +${4*l}%` },
  { id:'security',  icon:'📹', name:'CCTV 보안',       unlock:14,base:40000,  mult:1.65, max:8,  per:'평판 획득 +6% · 콤보 팁 +5%', info:l=>`평판 +${6*l}% · 팁 +${5*l}%` },
];
const upById = id => UPGRADES.find(u => u.id === id);
const upCost = (u, lvl) => Math.floor(u.base * Math.pow(u.mult, lvl));

/* ---------- 직원 (자동화) ---------- */
const STAFF_DEFS = {
  cashier: {
    key:'cashier', name:'캐셔 알바', emoji:'🧑‍💼', unlock:5,
    hire:40000, hireMult:3,           // n번째 고용 비용 = hire * 3^n
    upBase:25000, upMult:1.55, maxLv:15,
    wage: l => 3000 + 1500 * l,
    interval: l => 1.5 * Math.pow(0.93, l - 1),
    desc:'계산대에 서서 자동으로 바코드를 찍어줍니다. 계산대 수만큼 고용할 수 있어요.',
    effTxt: l => `${(1.5*Math.pow(0.93,l-1)).toFixed(2)}초당 1개 계산`,
  },
  stocker: {
    key:'stocker', name:'진열 알바', emoji:'🧑‍🔧', unlock:8,
    hire:60000, hireMult:1,
    upBase:35000, upMult:1.55, maxLv:15,
    wage: l => 4000 + 2000 * l,
    interval: l => 6 * Math.pow(0.94, l - 1),
    desc:'창고의 상품을 부족한 진열대로 자동으로 옮겨 채워줍니다.',
    effTxt: l => `${(6*Math.pow(0.94,l-1)).toFixed(1)}초마다 진열대 1개 보충`,
  },
  manager: {
    key:'manager', name:'발주 매니저', emoji:'👨‍💼', unlock:12,
    hire:120000, hireMult:1,
    upBase:60000, upMult:1.6, maxLv:12,
    wage: l => 6000 + 3000 * l,
    interval: l => Math.max(3, 8 - 0.4 * (l - 1)),
    batch: l => 40 + 10 * l,
    desc:'진열 중인 상품의 창고 재고가 떨어지면 자동으로 발주를 넣습니다.',
    effTxt: l => `재고 부족 시 ${40+10*l}개씩 자동 발주`,
  },
  promoter: {
    key:'promoter', name:'홍보 알바', emoji:'🙋', unlock:15,
    hire:200000, hireMult:1,
    upBase:80000, upMult:1.62, maxLv:12,
    wage: l => 8000 + 4000 * l,
    interval: l => Math.max(10, 26 - 1.4 * (l - 1)),
    rush: l => 2 + Math.floor(l / 3),
    desc:'매장 앞에서 전단지를 돌려 손님을 끌어옵니다. 상시 손님 증가 + 주기적으로 미니 러시!',
    effTxt: l => `상시 손님 +${5*(l+1)}% · ${Math.max(10,26-1.4*(l-1)).toFixed(0)}초마다 손님 몰이`,
  },
};

/* ---------- 진열대 해금 레벨 (i번째 진열대) ---------- */
const SHELF_UNLOCK = [1, 1, 3, 5, 7, 9, 12, 15, 18, 22, 26, 30];

/* ---------- 가게 등급 (돈으로 승급하는 매장 렙업) ---------- */
const STORE_GRADES = [
  '무허가 노점', '동네 구멍가게', '골목 편의점', '역세권 편의점', '프랜차이즈 가맹점',
  '플래그십 스토어', '메가 편의점', '24시 백화점', '랜드마크 상점', '편의점 제국',
];
function storeGradeName(lv){ return STORE_GRADES[Math.min(Math.max(0, lv - 1), STORE_GRADES.length - 1)]; }

/* ---------- 랜덤 이벤트 ---------- */
const EVENTS = [
  { id:'rush',       name:'🔥 러시아워!',      desc:'손님이 몰려옵니다',          dur:35, spawn:2.6 },
  { id:'tv',         name:'📺 방송 출연!',     desc:'판매가 1.5배',              dur:45, price:1.5 },
  { id:'rain',       name:'🌧️ 소나기',        desc:'손님은 적지만 왕창 사가요',   dur:40, spawn:0.5, basket:2.2 },
  { id:'sale',       name:'🎉 타임세일',       desc:'손님 1.8배!',               dur:30, spawn:1.8, price:0.9 },
  { id:'influencer', name:'🤳 인플루언서 방문', desc:'손님 2배 · 판매가 1.3배',    dur:40, spawn:2.0, price:1.3 },
  { id:'payday',     name:'💳 월급날',         desc:'다들 지갑이 두둑해요!',       dur:38, spawn:1.5, basket:1.7 },
  { id:'festival',   name:'🎪 지역 축제',      desc:'인파가 몰려듭니다',          dur:50, spawn:2.3 },
];

/* ---------- 퀘스트 (순차 진행) ---------- */
const QUESTS = [
  { icon:'🚚', name:'첫 발주 넣기',          reward:3000,    hint:'🚚 오른쪽 [발주] 탭에서 삼각김밥을 주문해 보세요!', p:s=>[s.stats.ordersPlaced,1] },
  { icon:'📦', name:'진열대 채우기',          reward:2500,    hint:'📦 배송이 도착하면 매장의 빈 진열대를 클릭!', p:s=>[s.stats.restocks,1] },
  { icon:'🧾', name:'손님 5명 계산하기',      reward:4000,    hint:'🧾 손님이 오면 계산대 탭 · 🧾계산 버튼 · 스페이스바로 계산!', p:s=>[s.stats.customersServed,5] },
  { icon:'⚡', name:'콤보 5 달성',           reward:3500,    hint:'⚡ 빠르게 연속 계산하면 콤보! 팁이 커져요', p:s=>[s.stats.bestCombo,5] },
  { icon:'🆙', name:'레벨 3 달성',           reward:5000,    p:s=>[s.level,3] },
  { icon:'🍙', name:'삼각김밥 40개 판매',     reward:6000,    p:s=>[s.stats.per.gimbap||0,40] },
  { icon:'⬆️', name:'업그레이드 1회 구매',    reward:5000,    hint:'⬆️ [강화] 탭에서 마음에 드는 업그레이드를 구매!', p:s=>[s.stats.upgradesBought,1] },
  { icon:'🛒', name:'누적 100개 판매',        reward:8000,    p:s=>[s.stats.itemsSold,100] },
  { icon:'🆙', name:'레벨 5 달성',           reward:10000,   p:s=>[s.level,5] },
  { icon:'🧑‍💼', name:'캐셔 알바 고용하기',    reward:12000,   hint:'👥 [직원] 탭에서 고용하면 자동으로 계산해줘요!', p:s=>[s.staff.cashier.n,1] },
  { icon:'🏬', name:'가게 등급 2 승급',       reward:12000,   hint:'🏬 [강화] 탭 맨 위에서 돈으로 가게를 승급하세요!', p:s=>[s.storeLv,2] },
  { icon:'⚡', name:'콤보 15 달성',          reward:10000,   p:s=>[s.stats.bestCombo,15] },
  { icon:'💰', name:'보유금 10만원 모으기',   reward:15000,   p:s=>[Math.floor(s.money),100000] },
  { icon:'🆙', name:'레벨 8 달성',           reward:18000,   p:s=>[s.level,8] },
  { icon:'🧑‍🔧', name:'진열 알바 고용하기',    reward:20000,   hint:'👥 창고→진열대 자동 진열!', p:s=>[s.staff.stocker.n,1] },
  { icon:'🏬', name:'창고 확장 3회',         reward:15000,   p:s=>[s.up.warehouse||0,3] },
  { icon:'🌙', name:'3일차 도달하기',         reward:20000,   hint:'🌙 하루는 현실 시간 6분이에요', p:s=>[s.day,3] },
  { icon:'🛒', name:'누적 800개 판매',        reward:30000,   p:s=>[s.stats.itemsSold,800] },
  { icon:'🆙', name:'레벨 12 달성',          reward:35000,   p:s=>[s.level,12] },
  { icon:'👨‍💼', name:'발주 매니저 고용하기',  reward:40000,   hint:'👥 재고가 떨어지면 자동으로 발주!', p:s=>[s.staff.manager.n,1] },
  { icon:'⭐', name:'평판 70 달성',          reward:30000,   hint:'⭐ 손님을 오래 기다리게 하지 마세요!', p:s=>[Math.floor(s.rep),70] },
  { icon:'🙋', name:'홍보 알바 고용하기',     reward:50000,   hint:'👥 손님을 적극적으로 끌어오는 홍보 알바!', p:s=>[s.staff.promoter?s.staff.promoter.n:0,1] },
  { icon:'🏬', name:'가게 등급 5 승급',       reward:60000,   p:s=>[s.storeLv,5] },
  { icon:'⚡', name:'콤보 30 달성',          reward:40000,   p:s=>[s.stats.bestCombo,30] },
  { icon:'🛎️', name:'계산대 2대 만들기',      reward:60000,   hint:'⬆️ [강화] 탭 → 계산대 추가', p:s=>[1+(s.up.register||0),2] },
  { icon:'🆙', name:'레벨 16 달성',          reward:80000,   p:s=>[s.level,16] },
  { icon:'🛒', name:'누적 3,000개 판매',     reward:100000,  p:s=>[s.stats.itemsSold,3000] },
  { icon:'💰', name:'보유금 100만원 달성',    reward:120000,  p:s=>[Math.floor(s.money),1000000] },
  { icon:'🆙', name:'레벨 20 달성',          reward:150000,  p:s=>[s.level,20] },
  { icon:'🍱', name:'상품 8종 동시 진열',     reward:150000,  p:s=>[new Set(s.shelves.filter(sh=>sh.pid&&sh.stock>0).map(sh=>sh.pid)).size,8] },
  { icon:'🧑‍💼', name:'캐셔 레벨 10 만들기',  reward:250000,  p:s=>[s.staff.cashier.n?s.staff.cashier.lv:0,10] },
  { icon:'🆙', name:'레벨 25 달성',          reward:400000,  hint:'👑 레벨 25부터 프랜차이즈 확장 가능!', p:s=>[s.level,25] },
  { icon:'🏬', name:'가게 등급 12 승급',      reward:500000,  p:s=>[s.storeLv,12] },
  { icon:'🛒', name:'누적 10,000개 판매',    reward:600000,  p:s=>[s.stats.itemsSold,10000] },
  { icon:'💰', name:'보유금 1,000만원 달성', reward:800000,  p:s=>[Math.floor(s.money),10000000] },
  { icon:'🆙', name:'레벨 30 달성',          reward:1500000, p:s=>[s.level,30] },
  { icon:'🛒', name:'누적 30,000개 판매',    reward:3000000, p:s=>[s.stats.itemsSold,30000] },
  { icon:'🆙', name:'레벨 40 달성',          reward:6000000, p:s=>[s.level,40] },
  { icon:'👑', name:'레벨 50 — 편의점의 전설', reward:20000000, p:s=>[s.level,50] },
];

/* ---------- 업적 (누적 티어) ---------- */
const ACHIEVEMENTS = [
  { id:'sell',  name:'판매의 달인', icon:'🛒', stat:s=>s.stats.itemsSold,       tiers:[[100,5000],[1000,40000],[10000,400000],[50000,4000000]] },
  { id:'earn',  name:'매출 신화',   icon:'💰', stat:s=>s.stats.earned,          tiers:[[100000,5000],[1000000,50000],[10000000,500000],[100000000,5000000],[1000000000,50000000]] },
  { id:'combo', name:'스캔 마스터', icon:'⚡', stat:s=>s.stats.bestCombo,       tiers:[[10,3000],[25,20000],[50,100000],[100,1000000]] },
  { id:'serve', name:'단골 만들기', icon:'🤝', stat:s=>s.stats.customersServed, tiers:[[100,10000],[1000,100000],[10000,1000000]] },
  { id:'day',   name:'개근 점주',   icon:'🌙', stat:s=>s.day,                   tiers:[[5,20000],[15,200000],[40,2000000]] },
  { id:'order', name:'물류 큰손',   icon:'🚚', stat:s=>s.stats.ordersPlaced,    tiers:[[10,8000],[50,80000],[300,800000]] },
  { id:'level', name:'초고속 승진', icon:'🆙', stat:s=>s.level,                 tiers:[[5,5000],[10,30000],[20,200000],[30,1000000],[50,10000000]] },
  { id:'gold',  name:'골든 손님',   icon:'✨', stat:s=>s.stats.goldenServed,    tiers:[[5,20000],[25,200000],[100,2000000]] },
  { id:'store', name:'점포 확장왕', icon:'🏬', stat:s=>s.storeLv,               tiers:[[3,20000],[8,150000],[15,800000],[25,5000000]] },
];
const TIER_MARK = ['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'];

/* ---------- 밸런스 상수 ---------- */
const BAL = {
  startMoney: 15000,
  dayRealSec: 360,           // 현실 6분 = 게임 하루
  shelfBaseCap: 12,
  whBase: 100,
  spawnBase: 6.5,            // 기본 손님 간격(초)
  patienceBase: 26,          // 줄 기다리는 인내심(초)
  maxLevel: 60,
  maxCustomers: 26,
  comboWindow: 1.1,          // 콤보 유지 시간(초)
  feverAt: 25,               // 이 콤보에서 피버 발동
  feverDur: 8,
  prestigeLevel: 25,
  maxStore: 40,              // 가게 등급 상한
  storeUpCost: lv => Math.floor(35000 * Math.pow(1.9, lv - 1)),   // 등급 lv→lv+1 비용
  storeSaleBonus: 0.07,      // 등급당 판매가 +7%
  storeSpawnBonus: 0.04,     // 등급당 손님 +4%
  xpNeed: l => Math.floor(30 * Math.pow(l, 2.3) + 40 * l),
  rent:   l => Math.floor(800 * Math.pow(l, 1.5)),
  deliverySec: (p, qty) => 22 + p.unlock * 4 + qty * 0.06,
  levelBonus: l => 500 * l * l,
  // 시간대별 손님 배율 (0~23시)
  hourMult: [0.35,0.3,0.3,0.3,0.35,0.5,1.15,1.3,1.25,1.0,0.95,1.55,1.7,1.5,1.0,0.95,1.05,1.5,1.65,1.5,1.0,0.8,0.6,0.45],
};

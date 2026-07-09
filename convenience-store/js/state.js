/* ============================================================
   클로드마트 24 — 게임 상태 / 저장 / 파생 수치
   ============================================================ */
'use strict';

const SAVE_KEY = 'claudemart24_v1';
let S = null;

function defaultState(){
  return {
    v: 1,
    money: BAL.startMoney,
    level: 1, xp: 0,
    storeLv: 1,                     // 가게 등급 (돈으로 승급)
    rep: 50,
    day: 1, time: 9 * 60,          // 게임 분 (09:00 시작)
    shelves: [],                    // {pid:null|string, stock:number}
    wh: {},                         // 창고: pid -> 수량
    orders: [],                     // {pid, qty, t(남은 초), total(전체 초)}
    up: {},                         // 업그레이드: id -> 레벨
    staff: {
      cashier:  { n: 0, lv: 1 },
      stocker:  { n: 0, lv: 1 },
      manager:  { n: 0, lv: 1 },
      promoter: { n: 0, lv: 1 },
    },
    questIdx: 0, questReached: false,
    ach: {},                        // 업적: id -> 달성 티어 수
    prestige: { stars: 0, runs: 0 },
    stats: {
      earned: 0, earnedRun: 0,
      itemsSold: 0, customersServed: 0, customersLost: 0,
      ordersPlaced: 0, restocks: 0, upgradesBought: 0,
      bestCombo: 0, questsDone: 0, goldenServed: 0, bonusClicked: 0,
      storeUps: 0, promoRush: 0,
      per: {},                      // pid -> 판매 수량
    },
    dayRevenue: 0, dayExpense: 0,
    rateEMA: 0,                     // 초당 수익 이동평균 (오프라인 보상용)
    sound: true,
    lastSeen: Date.now(),
  };
}

/* ---------- 저장 / 불러오기 ---------- */
function saveGame(){
  if (!S) return;
  S.lastSeen = Date.now();
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){}
}
function loadGame(){
  let saved = null;
  try{ saved = JSON.parse(localStorage.getItem(SAVE_KEY)); }catch(e){}
  const def = defaultState();
  if (!saved || saved.v !== def.v){ S = def; return false; }
  // 얕은 병합 + 중요 객체는 개별 병합 (버전 간 호환)
  S = Object.assign(def, saved);
  S.storeLv = saved.storeLv || 1;
  S.staff   = Object.assign(def.staff, saved.staff || {});
  ['cashier','stocker','manager','promoter'].forEach(k=>{
    S.staff[k] = Object.assign({ n:0, lv:1 }, S.staff[k] || {});
  });
  S.stats    = Object.assign(defaultState().stats, saved.stats || {});
  S.stats.per = saved.stats && saved.stats.per || {};
  S.prestige = Object.assign({ stars:0, runs:0 }, saved.prestige || {});
  S.up  = saved.up  || {};
  S.wh  = saved.wh  || {};
  S.orders  = Array.isArray(saved.orders) ? saved.orders : [];
  S.shelves = Array.isArray(saved.shelves) ? saved.shelves : [];
  return true;
}
function hardReset(){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
  location.reload();
}

/* ---------- 파생 수치 ---------- */
function upLv(id){ return S.up[id] || 0; }
function maxShelves(){ return SHELF_UNLOCK.filter(l => S.level >= l).length; }
function ensureShelves(){
  const n = maxShelves();
  while (S.shelves.length < n) S.shelves.push({ pid: null, stock: 0 });
}
function shelfCap(){ return BAL.shelfBaseCap + 6 * upLv('shelfCap'); }
function whCap(){ return BAL.whBase + 100 * upLv('warehouse'); }
function whUsed(){ return Object.values(S.wh).reduce((a, b) => a + b, 0); }
function whIncoming(){ return S.orders.reduce((a, o) => a + o.qty, 0); }
function whFree(){ return Math.max(0, whCap() - whUsed() - whIncoming()); }
function regCount(){ return 1 + upLv('register'); }
function orderSlots(){ return 1 + upLv('orderSlot'); }
function priceMult(){ return 1 + 0.05 * upLv('pos') + 0.03 * upLv('showcase'); }
function scannerBonus(){ return 1 + 0.08 * upLv('scanner'); }
function comboWindow(){ return BAL.comboWindow + 0.06 * upLv('scanner'); }
function orderCostMult(){ return 1 - 0.03 * upLv('bulk'); }
function deliveryMult(){ return Math.max(0.35, 1 - 0.06 * upLv('delivery')); }
function patienceMult(){ return 1 + 0.10 * upLv('interior'); }
function repGainMult(){ return 1 + 0.10 * upLv('interior') + 0.06 * upLv('security'); }
function tipMult(){ return 1 + 0.05 * upLv('security'); }
function basketMult(){ return 1 + 0.06 * upLv('basket'); }
function prestigeMult(){ return 1 + 0.02 * S.prestige.stars; }
/* 가게 등급 판매 배율 */
function storeMult(){ return 1 + BAL.storeSaleBonus * (S.storeLv - 1); }
function storeUpCost(){ return BAL.storeUpCost(S.storeLv); }
/* 홍보 알바 상시 손님 배율 */
function promoterMult(){
  const st = S.staff.promoter;
  return (st && st.n > 0) ? 1 + 0.05 * (st.lv + 1) : 1;
}
function spawnMult(){
  return (1 + 0.08 * upLv('marketing'))
       * (1 + 0.04 * upLv('membership'))
       * (1 + 0.03 * (S.level - 1))
       * (1 + BAL.storeSpawnBonus * (S.storeLv - 1))
       * (1 + 0.01 * S.prestige.stars)
       * promoterMult();
}
function unlockedProducts(){ return PRODUCTS.filter(p => S.level >= p.unlock); }

/* ---------- 돈 / 경험치 / 평판 ---------- */
let _earnedThisSec = 0;

function addMoney(v, fxX, fxY){
  S.money += v;
  if (v > 0){
    S.stats.earned += v;
    S.stats.earnedRun += v;
    S.dayRevenue += v;
    _earnedThisSec += v;
    if (typeof UI !== 'undefined') UI.moneyPulse();
  }
  if (fxX !== undefined && typeof FX !== 'undefined'){
    FX.coin(fxX, fxY);
    FX.text(fxX, fxY - 26, '+' + fmtMoney(v), '#ffd54a');
  }
}
function trySpend(v){
  if (S.money < v){ SND.error(); if (typeof UI !== 'undefined') UI.toast('💸 돈이 부족해요!', 'red'); return false; }
  S.money -= v;
  return true;
}
function tickRateEMA(){
  S.rateEMA = S.rateEMA * 0.97 + _earnedThisSec * 0.03;
  _earnedThisSec = 0;
}

function addXP(v){
  if (S.level >= BAL.maxLevel) return;
  S.xp += v;
  while (S.level < BAL.maxLevel && S.xp >= BAL.xpNeed(S.level)){
    S.xp -= BAL.xpNeed(S.level);
    S.level++;
    onLevelUp(S.level);
  }
}
function onLevelUp(lv){
  ensureShelves();
  const notes = [];
  PRODUCTS.filter(p => p.unlock === lv).forEach(p => notes.push(`${p.emoji} ${p.name} 발주 가능!`));
  UPGRADES.filter(u => u.unlock === lv).forEach(u => notes.push(`${u.icon} 강화 [${u.name}] 해금!`));
  Object.values(STAFF_DEFS).filter(st => st.unlock === lv).forEach(st => notes.push(`${st.emoji} 직원 [${st.name}] 해금!`));
  const shelfGain = SHELF_UNLOCK.filter(l => l === lv).length;
  if (shelfGain > 0) notes.push(`🗄️ 진열대 +${shelfGain}!`);
  if (lv === BAL.prestigeLevel) notes.push('👑 프랜차이즈 확장 해금!');
  const bonus = BAL.levelBonus(lv);
  S.money += bonus;
  notes.push(`💰 축하금 +${fmtMoney(bonus)}`);
  SND.level();
  if (typeof UI !== 'undefined'){ UI.levelUpPopup(lv, notes); UI.markDirty(); }
  if (typeof FX !== 'undefined') FX.confetti(640, 250, 70);
}

function addRep(d){
  if (d > 0) d *= repGainMult();
  S.rep = clamp(S.rep + d, 0, 100);
}

/* ---------- 통계 ---------- */
function bump(key, n = 1){ S.stats[key] = (S.stats[key] || 0) + n; }
function bumpPer(pid, n = 1){ S.stats.per[pid] = (S.stats.per[pid] || 0) + n; }

/* ---------- 오프라인 진행 ---------- */
function applyOffline(){
  const dtSec = (Date.now() - (S.lastSeen || Date.now())) / 1000;
  if (dtSec < 60) return null;
  // 발주는 자리 비운 동안에도 도착
  let arrived = 0;
  S.orders = S.orders.filter(o => {
    o.t -= dtSec;
    if (o.t <= 0){
      const space = Math.max(0, whCap() - whUsed());
      const add = Math.min(o.qty, space);
      S.wh[o.pid] = (S.wh[o.pid] || 0) + add;
      if (add < o.qty){ // 넘친 물량은 원가 70% 환불
        S.money += Math.floor(prodById(o.pid).cost * (o.qty - add) * 0.7);
      }
      arrived++;
      return false;
    }
    return true;
  });
  // 자동화(캐셔) 고용 시 오프라인 수익
  let gain = 0;
  const cover = S.staff.cashier.n > 0 ? Math.min(1, S.staff.cashier.n / regCount()) : 0;
  if (cover > 0 && S.rateEMA > 0){
    const capped = Math.min(dtSec, 8 * 3600); // 최대 8시간
    gain = Math.floor(S.rateEMA * capped * 0.35 * cover);
    if (gain > 0){ S.money += gain; S.stats.earned += gain; S.stats.earnedRun += gain; }
  }
  if (gain <= 0 && arrived <= 0) return null;
  return { sec: dtSec, gain, arrived };
}

/* ---------- 프랜차이즈 (프레스티지) ---------- */
function prestigeStarsGain(){
  if (S.level < BAL.prestigeLevel) return 0;
  return Math.floor((S.level - 20) * 1.2 + Math.sqrt(S.stats.earnedRun / 1e6));
}
function doPrestigeReset(){
  const gained = prestigeStarsGain();
  if (gained <= 0) return false;
  const keep = {
    prestige: { stars: S.prestige.stars + gained, runs: S.prestige.runs + 1 },
    ach: S.ach,
    sound: S.sound,
    stats: S.stats,
  };
  const def = defaultState();
  def.prestige = keep.prestige;
  def.ach = keep.ach;
  def.sound = keep.sound;
  def.stats = keep.stats;
  def.stats.earnedRun = 0;
  def.money = BAL.startMoney + keep.prestige.stars * 5000; // 별당 시작금 보너스
  S = def;
  ensureShelves();
  saveGame();
  return gained;
}

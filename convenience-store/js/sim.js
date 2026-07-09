/* ============================================================
   클로드마트 24 — 시뮬레이션 (손님 AI / 발주 / 직원 / 이벤트 / 하루)
   ============================================================ */
'use strict';

const SIM = {
  customers: [],
  regs: [],              // {queue:[], current:null, botT:0}
  regFlash: [0, 0, 0],
  truck: null,           // {x, phase, t}
  doorOpen: 0,
  stocker: { active: false, x: 300, y: 600, tx: 300, ty: 600, ph: 0, moving: false, t: 0 },
  managerT: 0,
  promoterT: 8,          // 홍보 알바 미니 러시 타이머
  promoter: { ph: 0, emote: 0 },
  event: null,           // {def, t}
  eventT: rand(150, 260),
  combo: 0, comboT: 0,
  fever: 0,
  spawnT: 3,
  custSeq: 1,
  emergencyT: 0,
  achT: 0,
};

/* ---------- 이벤트 배율 ---------- */
function evSpawnMult(){ return SIM.event && SIM.event.def.spawn ? SIM.event.def.spawn : 1; }
function evPriceMult(){ return SIM.event && SIM.event.def.price ? SIM.event.def.price : 1; }
function evBasketMult(){ return SIM.event && SIM.event.def.basket ? SIM.event.def.basket : 1; }

/* ---------- 손님 생성 ---------- */
const SKINS = ['#ffd9b3', '#f2c29b', '#e0a97e', '#c98d63'];
const HAIRS = ['#26232a', '#4a3626', '#6e4a2f', '#8a6b45', '#b58a4e', '#3d3d55', '#754a4a', '#909090'];
const SHIRTS = ['#e2543e', '#5aa7ff', '#3ddc97', '#f4a83c', '#b58cff', '#ff7ad9', '#7fd4d4', '#c9c2b2', '#607d99'];
const PANTS = ['#39445f', '#26232a', '#5d6478', '#7a5540', '#4a6070'];

function stockedShelves(){
  const out = [];
  const n = maxShelves();
  for (let i = 0; i < n; i++){
    const sh = S.shelves[i];
    if (sh && sh.pid && sh.stock > 0) out.push(i);
  }
  return out;
}

function spawnCustomer(){
  if (SIM.customers.length >= BAL.maxCustomers) return;
  const golden = Math.random() < 0.025;
  const c = {
    id: SIM.custSeq++,
    x: DOOR.x + DOOR.w / 2, y: WALL_BOTTOM + 40,
    tx: 0, ty: 0,
    state: 'plan',
    speed: rand(85, 130) * (golden ? 1.15 : 1),
    ph: rand(0, 10), moving: false,
    items: [], plan: [], planIdx: 0,
    shopT: 0, waitT: 0,
    patience: BAL.patienceBase * patienceMult() * rand(0.85, 1.25),
    golden,
    reg: -1, hasItems: false, itemColor: null,
    emote: null, dead: false,
    look: {
      skin: pick(SKINS), hair: pick(HAIRS),
      hairStyle: Math.random() < 0.12 ? 3 : randi(0, 2),
      shirt: pick(SHIRTS), pants: pick(PANTS),
    },
  };
  // 쇼핑 계획: 진열된 선반 중 1~3곳
  const avail = stockedShelves();
  if (avail.length === 0){
    c.plan = [];
  } else {
    const nStop = Math.min(avail.length, randi(1, 3));
    const shuffled = avail.slice().sort(() => Math.random() - 0.5);
    c.plan = shuffled.slice(0, nStop);
  }
  SIM.customers.push(c);
  SND.door();
  if (golden){
    SND.golden();
    FX.text(c.x, c.y - 70, '✨ 골든 손님!', '#ffd54a', 20);
    UI.toast('✨ 골든 손님 등장! 3배로 지불해요!', 'gold');
  }
  return c;
}

function setEmote(c, icon, dur = 1.6){ c.emote = { icon, t: dur }; }

function walkTo(c, x, y){ c.tx = x; c.ty = y; }

function moveCustomer(c, dt){
  const dx = c.tx - c.x, dy = c.ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d < 4){ c.moving = false; return true; }
  const step = Math.min(d, c.speed * dt);
  c.x += dx / d * step;
  c.y += dy / d * step;
  c.moving = true;
  c.ph += dt;
  return false;
}

/* ---------- 손님 상태 머신 ---------- */
function tickCustomer(c, dt){
  if (c.emote && c.emote.t > 0) c.emote.t -= dt;

  switch (c.state){
    case 'plan': {
      if (c.plan.length === 0){
        // 살 게 없음 → 화나서 퇴장
        setEmote(c, '💢', 2.5);
        addRep(-0.5); bump('customersLost');
        c.state = 'angryLeave';
        walkTo(c, DOOR.x + DOOR.w / 2, WALL_BOTTOM + 36);
      } else {
        c.state = 'toShelf';
        const i = c.plan[c.planIdx];
        const P = SHELF_POS[i];
        walkTo(c, P.x + P.w / 2 + rand(-24, 24), P.standY + rand(0, 8));
        const sh = S.shelves[i];
        if (sh && sh.pid) setEmote(c, prodById(sh.pid).emoji, 1.8);
      }
      break;
    }
    case 'toShelf': {
      if (moveCustomer(c, dt)){
        c.state = 'shop';
        c.shopT = rand(0.6, 1.4);
      }
      break;
    }
    case 'shop': {
      c.shopT -= dt;
      if (c.shopT <= 0){
        const i = c.plan[c.planIdx];
        const sh = S.shelves[i];
        if (sh && sh.pid && sh.stock > 0){
          let want = Math.max(1, Math.round(randi(1, 3) * basketMult() * evBasketMult() * (c.golden ? 2 : 1)));
          const take = Math.min(want, sh.stock);
          sh.stock -= take;
          const ex = c.items.find(it => it.pid === sh.pid);
          if (ex) ex.qty += take;
          else c.items.push({ pid: sh.pid, qty: take, scanned: 0 });
          c.hasItems = true;
          c.itemColor = prodById(sh.pid).color;
          FX.emoji(c.x, c.y - 60, prodById(sh.pid).emoji, 19);
          SND.pop();
        }
        c.planIdx++;
        if (c.planIdx < c.plan.length){
          c.state = 'toShelf';
          const ni = c.plan[c.planIdx];
          const P = SHELF_POS[ni];
          walkTo(c, P.x + P.w / 2 + rand(-24, 24), P.standY + rand(0, 8));
        } else if (c.items.length > 0){
          // 계산대로: 가장 짧은 줄
          let best = 0, bestLen = 1e9;
          for (let r = 0; r < regCount(); r++){
            const len = SIM.regs[r].queue.length + (SIM.regs[r].current ? 1 : 0);
            if (len < bestLen){ bestLen = len; best = r; }
          }
          c.reg = best;
          SIM.regs[best].queue.push(c);
          c.state = 'toQueue';
        } else {
          // 아무것도 못 삼
          setEmote(c, '💢', 2.5);
          addRep(-0.5); bump('customersLost');
          c.state = 'angryLeave';
          walkTo(c, DOOR.x + DOOR.w / 2, WALL_BOTTOM + 36);
        }
      }
      break;
    }
    case 'toQueue':
    case 'queue': {
      const reg = SIM.regs[c.reg];
      const qi = reg.queue.indexOf(c);
      if (qi === -1){ break; } // 계산 시작됨
      walkTo(c, REG_X - 45 - qi * 52, REG_Y[c.reg]);
      const arrived = moveCustomer(c, dt);
      if (arrived) c.state = 'queue';
      // 맨 앞 + 계산대 비어있으면 계산 시작
      if (qi === 0 && !reg.current && arrived){
        reg.queue.shift();
        reg.current = c;
        c.state = 'pay';
        walkTo(c, REG_X - 28, REG_Y[c.reg]);
      }
      // 인내심
      c.waitT += dt;
      if (c.waitT > c.patience){
        reg.queue.splice(reg.queue.indexOf(c), 1);
        setEmote(c, '💢', 2.5);
        addRep(-1); bump('customersLost');
        SND.error();
        FX.text(c.x, c.y - 70, '손님이 떠났어요!', '#ff5b6a', 15);
        c.state = 'angryLeave';
        walkTo(c, DOOR.x + DOOR.w / 2, WALL_BOTTOM + 36);
      }
      break;
    }
    case 'pay': {
      moveCustomer(c, dt);
      break; // 스캔은 manualScan / 캐셔 봇이 처리
    }
    case 'leave':
    case 'angryLeave': {
      if (moveCustomer(c, dt)) c.dead = true;
      break;
    }
  }
}

/* ---------- 스캔 (핵심 도파민 루프) ---------- */
function scanOne(regIdx, manual){
  const reg = SIM.regs[regIdx];
  if (!reg || !reg.current) return false;
  const c = reg.current;
  const it = c.items.find(i => i.scanned < i.qty);
  if (!it) return false;

  const P = prodById(it.pid);
  let mult = priceMult() * prestigeMult() * evPriceMult() * storeMult();
  if (c.golden) mult *= 3;
  let val = P.price * mult;
  let tip = 0;

  if (manual){
    val *= scannerBonus();
    SIM.combo++;
    SIM.comboT = comboWindow();
    if (SIM.combo > S.stats.bestCombo) S.stats.bestCombo = SIM.combo;
    tip = P.price * mult * Math.min(SIM.combo, 60) * 0.01 * tipMult() * (SIM.fever > 0 ? 2 : 1);
    if (SIM.combo === BAL.feverAt && SIM.fever <= 0) startFever();
    UI.comboPop(SIM.combo);
    if (SIM.combo % 10 === 0) addShake(3);
  }

  it.scanned++;
  const px = REG_X + 40, py = REG_Y[regIdx] - 100;
  val = Math.floor(val + tip);
  addMoney(val, px, py);
  addXP(1 + Math.floor(P.price / 400));
  bump('itemsSold'); bumpPer(it.pid);
  SIM.regFlash[regIdx] = 0.12;
  SND.scan(manual ? SIM.combo : 0);
  if (tip > 0 && SIM.combo >= 5 && SIM.combo % 5 === 0){
    FX.text(px, py - 22, `콤보 팁 +${fmtMoney(Math.floor(tip))}`, '#ff9d5c', 14);
  }

  // 다 찍었으면 계산 완료
  if (!c.items.some(i => i.scanned < i.qty)) completeSale(regIdx);
  return true;
}

function completeSale(regIdx){
  const reg = SIM.regs[regIdx];
  const c = reg.current;
  if (!c) return;
  reg.current = null;
  c.state = 'leave';
  setEmote(c, c.golden ? '🤩' : '❤️', 2);
  walkTo(c, DOOR.x + DOOR.w / 2, WALL_BOTTOM + 36);
  addRep(0.22);
  bump('customersServed');
  SND.cash();
  const px = REG_X + 50, py = REG_Y[regIdx] - 105;
  if (c.golden){
    bump('goldenServed');
    addRep(1);
    FX.confetti(px, py, 30);
    FX.text(px, py - 30, '✨ 골든 결제!', '#ffd54a', 20);
    addShake(5);
  } else {
    FX.burst(px, py, '#3ddc97', 8);
  }
}

/* 수동 스캔: 특정 계산대 or 대기 중인 아무 곳 */
function manualScan(regIdx = -1){
  SND.ensure();
  if (regIdx >= 0 && regIdx < regCount()){
    if (scanOne(regIdx, true)) return true;
  }
  for (let r = 0; r < regCount(); r++){
    if (SIM.regs[r].current && scanOne(r, true)) return true;
  }
  return false;
}

/* ---------- 피버 ---------- */
function startFever(){
  SIM.fever = BAL.feverDur;
  SND.fever();
  UI.setFever(true);
  UI.toast('🔥 피버 타임! 8초간 콤보 팁 2배 & 손님 몰림!', 'gold');
  FX.confetti(W / 2, 200, 50);
  addShake(6);
}

/* ---------- 발주 ---------- */
function orderCostOf(pid, qty){
  return Math.floor(prodById(pid).cost * qty * orderCostMult());
}
function maxOrderQty(pid){
  const P = prodById(pid);
  const cost = P.cost * orderCostMult();
  return Math.max(0, Math.min(Math.floor(S.money / cost), whFree()));
}
function placeOrder(pid, qty, byManager = false){
  const P = prodById(pid);
  if (!P || S.level < P.unlock) return false;
  if (S.orders.length >= orderSlots()){
    if (!byManager){ SND.error(); UI.toast('📑 발주 라인이 가득 찼어요! (강화에서 증설)', 'red'); }
    return false;
  }
  qty = Math.min(qty, whFree());
  if (qty <= 0){
    if (!byManager){ SND.error(); UI.toast('🏬 창고 공간이 부족해요!', 'red'); }
    return false;
  }
  const cost = orderCostOf(pid, qty);
  if (byManager){
    if (S.money < cost) return false;
    S.money -= cost;
  } else if (!trySpend(cost)) return false;

  const total = BAL.deliverySec(P, qty) * deliveryMult();
  S.orders.push({ pid, qty, t: total, total });
  bump('ordersPlaced');
  S.dayExpense += cost;
  if (!byManager){
    SND.click();
    UI.toast(`🚚 ${P.emoji} ${P.name} ${qty}개 발주! (${fmtDur(total)} 후 도착)`, 'blue');
  } else {
    UI.toast(`👨‍💼 매니저가 ${P.emoji} ${P.name} ${qty}개 자동 발주`, 'purple');
  }
  UI.markDirty();
  return true;
}

function tickOrders(dt){
  for (let i = S.orders.length - 1; i >= 0; i--){
    const o = S.orders[i];
    o.t -= dt;
    if (o.t <= 0){
      S.orders.splice(i, 1);
      const space = Math.max(0, whCap() - whUsed());
      const add = Math.min(o.qty, space);
      S.wh[o.pid] = (S.wh[o.pid] || 0) + add;
      if (add < o.qty) S.money += Math.floor(prodById(o.pid).cost * (o.qty - add) * 0.7);
      const P = prodById(o.pid);
      SND.truck();
      UI.toast(`📦 ${P.emoji} ${P.name} ${add}개 도착!`, 'blue');
      UI.markDirty();
      // 트럭 연출 + 박스 플라이
      SIM.truck = { x: -260, phase: 'in', t: 0 };
      for (let b = 0; b < 4; b++){
        setTimeout(() => FX.box(DOOR.x + 60, WALL_BOTTOM + 20, WH_DOOR.x + 90, WALL_BOTTOM - 30), 900 + b * 220);
      }
      setTimeout(() => SND.thud(), 1400);
    }
  }
}

function tickTruck(dt){
  const tr = SIM.truck;
  if (!tr) return;
  tr.t += dt;
  if (tr.phase === 'in'){
    tr.x = lerp(-260, 150, Math.min(1, tr.t / 1.2));
    if (tr.t >= 1.2){ tr.phase = 'stay'; tr.t = 0; }
  } else if (tr.phase === 'stay'){
    if (tr.t >= 2.6){ tr.phase = 'out'; tr.t = 0; }
  } else {
    tr.x = lerp(150, -280, Math.min(1, tr.t / 1.4));
    if (tr.t >= 1.4) SIM.truck = null;
  }
}

/* ---------- 진열 ---------- */
function assignShelf(i, pid){
  ensureShelves();
  const sh = S.shelves[i];
  if (!sh) return false;
  sh.pid = pid;
  restockShelf(i, true);
  UI.markDirty();
  return true;
}
function restockShelf(i, silent = false){
  const sh = S.shelves[i];
  if (!sh || !sh.pid) return 0;
  const have = S.wh[sh.pid] || 0;
  const need = shelfCap() - sh.stock;
  const move = Math.min(have, need);
  if (move <= 0) return 0;
  S.wh[sh.pid] -= move;
  if (S.wh[sh.pid] <= 0) delete S.wh[sh.pid];
  sh.stock += move;
  bump('restocks');
  if (!silent){
    SND.thud();
    const P = SHELF_POS[i];
    FX.text(P.x + P.w / 2, P.baseY - P.h - 12, `+${move} 진열!`, '#3ddc97', 15);
    FX.burst(P.x + P.w / 2, P.baseY - P.h / 2, '#5aa7ff', 6);
  }
  UI.markDirty();
  return move;
}
function restockProduct(pid){
  let moved = 0;
  const n = maxShelves();
  for (let i = 0; i < n; i++){
    if (S.shelves[i] && S.shelves[i].pid === pid) moved += restockShelf(i, true);
  }
  if (moved > 0) SND.thud();
  return moved;
}
function restockAll(){
  let moved = 0;
  const n = maxShelves();
  for (let i = 0; i < n; i++) moved += restockShelf(i, true);
  if (moved > 0){ SND.thud(); UI.toast(`📦 총 ${moved}개 진열 완료!`, 'blue'); }
  else UI.toast('진열할 재고가 없어요', 'red');
  return moved;
}

/* ---------- 직원 ---------- */
function staffHireCost(k){
  const d = STAFF_DEFS[k];
  return Math.floor(d.hire * Math.pow(d.hireMult, S.staff[k].n));
}
function hireStaff(k){
  const d = STAFF_DEFS[k];
  const st = S.staff[k];
  if (S.level < d.unlock) return false;
  const maxN = k === 'cashier' ? regCount() : 1;
  if (st.n >= maxN){ UI.toast('더 고용할 수 없어요', 'red'); return false; }
  const cost = staffHireCost(k);
  if (!trySpend(cost)) return false;
  st.n++;
  SND.hire();
  UI.toast(`${d.emoji} ${d.name} 고용! 자동화 시작!`, 'gold');
  FX.confetti(W / 2, 300, 30);
  UI.markDirty();
  return true;
}
function staffUpCost(k){
  const d = STAFF_DEFS[k];
  return Math.floor(d.upBase * Math.pow(d.upMult, S.staff[k].lv - 1));
}
function upStaff(k){
  const d = STAFF_DEFS[k];
  const st = S.staff[k];
  if (st.n <= 0 || st.lv >= d.maxLv) return false;
  const cost = staffUpCost(k);
  if (!trySpend(cost)) return false;
  st.lv++;
  SND.quest();
  UI.toast(`${d.emoji} ${d.name} Lv.${st.lv}!`, 'gold');
  UI.markDirty();
  return true;
}

function tickStaff(dt){
  // 캐셔 봇
  const cashN = S.staff.cashier.n;
  const cashInt = STAFF_DEFS.cashier.interval(S.staff.cashier.lv);
  for (let r = 0; r < Math.min(cashN, regCount()); r++){
    const reg = SIM.regs[r];
    if (reg.current && reg.current.items.some(i => i.scanned < i.qty)){
      reg.botT -= dt;
      if (reg.botT <= 0){
        scanOne(r, false);
        reg.botT = cashInt;
      }
    } else {
      reg.botT = Math.min(reg.botT, cashInt * 0.5);
    }
  }

  // 진열 알바
  const stk = SIM.stocker;
  if (S.staff.stocker.n > 0){
    stk.active = true;
    stk.t -= dt;
    if (stk.moving){
      const dx = stk.tx - stk.x, dy = stk.ty - stk.y;
      const d = Math.hypot(dx, dy);
      if (d < 5){
        stk.moving = false;
        if (stk.targetShelf >= 0){
          restockShelf(stk.targetShelf);
          stk.targetShelf = -1;
        }
      } else {
        const sp = 150 * dt;
        stk.x += dx / d * Math.min(d, sp);
        stk.y += dy / d * Math.min(d, sp);
        stk.ph += dt;
      }
    } else if (stk.t <= 0){
      // 가장 부족한 선반 찾기
      let best = -1, bestRatio = 0.8;
      const n = maxShelves();
      for (let i = 0; i < n; i++){
        const sh = S.shelves[i];
        if (!sh || !sh.pid || !(S.wh[sh.pid] > 0)) continue;
        const ratio = sh.stock / shelfCap();
        if (ratio < bestRatio){ bestRatio = ratio; best = i; }
      }
      if (best >= 0){
        const P = SHELF_POS[best];
        stk.tx = P.x + P.w / 2 - 40;
        stk.ty = P.standY + 4;
        stk.moving = true;
        stk.targetShelf = best;
      }
      stk.t = STAFF_DEFS.stocker.interval(S.staff.stocker.lv);
    }
  } else stk.active = false;

  // 발주 매니저
  if (S.staff.manager.n > 0){
    SIM.managerT -= dt;
    if (SIM.managerT <= 0){
      SIM.managerT = STAFF_DEFS.manager.interval(S.staff.manager.lv);
      const pids = new Set(S.shelves.filter(sh => sh && sh.pid).map(sh => sh.pid));
      for (const pid of pids){
        const whQty = S.wh[pid] || 0;
        const incoming = S.orders.some(o => o.pid === pid);
        if (whQty < 25 && !incoming && S.orders.length < orderSlots()){
          const batch = Math.min(STAFF_DEFS.manager.batch(S.staff.manager.lv), whFree());
          if (batch >= 10 && S.money >= orderCostOf(pid, batch) * 1.5){
            placeOrder(pid, batch, true);
            break;
          }
        }
      }
    }
  }

  // 홍보 알바 — 주기적 미니 러시 (전단지)
  const promo = S.staff.promoter;
  if (promo && promo.n > 0){
    SIM.promoter.ph += dt;
    if (SIM.promoter.emote > 0) SIM.promoter.emote -= dt;
    SIM.promoterT -= dt;
    if (SIM.promoterT <= 0){
      SIM.promoterT = STAFF_DEFS.promoter.interval(promo.lv);
      const n = STAFF_DEFS.promoter.rush(promo.lv);
      let spawned = 0;
      for (let i = 0; i < n; i++){
        if (SIM.customers.length < BAL.maxCustomers){ spawnCustomer(); spawned++; }
      }
      if (spawned > 0){
        SIM.promoter.emote = 2.2;
        bump('promoRush');
        FX.text(180, 470, '📣 손님 몰이!', '#5aa7ff', 15);
      }
    }
  }
}

/* ---------- 랜덤 이벤트 ---------- */
function tickEvents(dt){
  if (SIM.event){
    SIM.event.t -= dt;
    UI.updateEventBanner();
    if (SIM.event.t <= 0){
      SIM.event = null;
      UI.hideEventBanner();
      UI.toast('이벤트 종료!', 'blue');
    }
  } else if (S.level >= 4){
    SIM.eventT -= dt;
    if (SIM.eventT <= 0){
      SIM.eventT = rand(170, 290);
      const def = pick(EVENTS);
      SIM.event = { def, t: def.dur };
      SND.quest();
      UI.showEventBanner(def);
      addShake(3);
    }
  }
}

/* ---------- 하루 사이클 ---------- */
function tickDay(dt){
  S.time += dt * (1440 / BAL.dayRealSec);
  if (S.time >= 1440){
    S.time -= 1440;
    endOfDay();
  }
}
function endOfDay(){
  const revenue = S.dayRevenue;
  const rent = BAL.rent(S.level);
  let wages = 0;
  for (const k of Object.keys(STAFF_DEFS)){
    const st = S.staff[k];
    if (st.n > 0) wages += STAFF_DEFS[k].wage(st.lv) * st.n;
  }
  let unpaid = false;
  const expense = rent + wages;
  if (S.money >= expense) S.money -= expense;
  else { S.money = 0; unpaid = true; addRep(-5); }
  // 일일 보너스
  const bonus = Math.max(2000, Math.floor(S.rateEMA * 30));
  S.money += bonus;
  S.day++;
  UI.daySummary({ day: S.day - 1, revenue, rent, wages, bonus, unpaid });
  S.dayRevenue = 0; S.dayExpense = 0;
  saveGame();
}

/* ---------- 퀘스트 ---------- */
function questProg(){
  const q = QUESTS[S.questIdx];
  if (!q) return null;
  const [cur, goal] = q.p(S);
  if (cur >= goal) S.questReached = true;
  return { q, cur: Math.min(cur, goal), goal, done: S.questReached };
}
function claimQuest(){
  const q = QUESTS[S.questIdx];
  if (!q || !S.questReached) return false;
  addMoney(q.reward);
  bump('questsDone');
  S.questIdx++;
  S.questReached = false;
  SND.quest();
  FX.confetti(W / 2, 160, 40);
  UI.toast(`📋 퀘스트 완료! +${fmtMoney(q.reward)}`, 'gold');
  addShake(4);
  UI.markDirty();
  if (S.questIdx >= QUESTS.length) UI.toast('👑 모든 퀘스트 클리어! 당신은 편의점의 전설!', 'gold');
  return true;
}

/* ---------- 업적 ---------- */
function checkAchievements(){
  for (const a of ACHIEVEMENTS){
    const reached = S.ach[a.id] || 0;
    if (reached >= a.tiers.length) continue;
    const val = a.stat(S);
    const [goal, reward] = a.tiers[reached];
    if (val >= goal){
      S.ach[a.id] = reached + 1;
      addMoney(reward);
      SND.quest();
      UI.toast(`🏆 업적 달성! [${a.name} ${TIER_MARK[reached]}] +${fmtMoney(reward)}`, 'purple');
      FX.confetti(W / 2, 200, 26);
    }
  }
}

/* ---------- 업그레이드 구매 ---------- */
function buyUpgrade(id){
  const u = upById(id);
  if (!u || S.level < u.unlock) return false;
  const lvl = upLv(id);
  if (lvl >= u.max){ UI.toast('최대 레벨이에요!', 'red'); return false; }
  const cost = upCost(u, lvl);
  if (!trySpend(cost)) return false;
  S.up[id] = lvl + 1;
  bump('upgradesBought');
  ensureShelves();
  SND.hire();
  UI.toast(`${u.icon} [${u.name}] Lv.${lvl + 1} 구매!`, 'gold');
  FX.burst(W / 2, 300, '#ffd54a', 16);
  UI.markDirty();
  return true;
}

/* ---------- 가게 등급 승급 (돈으로 매장 렙업) ---------- */
function buyStoreGrade(){
  if (S.storeLv >= BAL.maxStore){ SND.error(); UI.toast('🏆 이미 최고 등급이에요!', 'gold'); return false; }
  const cost = storeUpCost();
  if (!trySpend(cost)) return false;
  S.storeLv++;
  bump('storeUps');
  ensureShelves();
  const nm = storeGradeName(S.storeLv);
  SND.level();
  addXP(15 + S.storeLv * 6);                 // 승급 시 경험치도 약간
  UI.storeUpPopup(S.storeLv, nm);
  UI.toast(`🏬 가게 승급! [${nm}] 등급 ${S.storeLv} — 판매가·손님 상승!`, 'gold');
  FX.confetti(W / 2, 250, 80);
  addShake(6);
  UI.markDirty();
  return true;
}

/* ---------- 프랜차이즈 ---------- */
function doPrestige(){
  const gained = doPrestigeReset();
  if (gained === false) return;
  SIM.customers = [];
  for (const r of SIM.regs){ r.queue = []; r.current = null; }
  SND.level();
  FX.confetti(W / 2, 250, 90);
  UI.toast(`👑 프랜차이즈 확장! ⭐+${gained} (총 ${S.prestige.stars}개, 수익 +${S.prestige.stars * 2}%)`, 'gold');
  UI.markDirty();
}

/* ---------- 긴급 지원금 (소프트락 방지) ---------- */
function tickEmergency(dt){
  SIM.emergencyT -= dt;
  if (SIM.emergencyT > 0) return;
  SIM.emergencyT = 5;
  const anyStock = Object.keys(S.wh).length > 0
    || S.shelves.some(sh => sh && sh.stock > 0)
    || S.orders.length > 0;
  const cheapest = Math.min(...unlockedProducts().map(p => p.cost * 10 * orderCostMult()));
  if (!anyStock && S.money < cheapest){
    const grant = Math.ceil(cheapest / 1000) * 1000 + 2000;
    addMoney(grant);
    UI.toast(`🏦 본사 긴급 지원금 +${fmtMoney(grant)}! 다시 발주해 보세요`, 'gold');
  }
}

/* ---------- 메인 시뮬 틱 ---------- */
let _secAcc = 0;

function simTick(dt){
  ensureShelves();
  // 계산대 배열 동기화
  while (SIM.regs.length < regCount()) SIM.regs.push({ queue: [], current: null, botT: 0 });

  // 문 애니메이션: 문 근처 손님 있으면 열림
  let nearDoor = false;
  for (const c of SIM.customers){
    if (Math.abs(c.x - (DOOR.x + DOOR.w / 2)) < 90 && c.y < WALL_BOTTOM + 90){ nearDoor = true; break; }
  }
  SIM.doorOpen = clamp(SIM.doorOpen + (nearDoor ? 4 : -3) * dt, 0, 1);

  // 손님 스폰
  const hour = Math.floor(S.time / 60) % 24;
  const interval = BAL.spawnBase /
    (spawnMult() * BAL.hourMult[hour] * evSpawnMult() * (0.5 + S.rep / 100) * (SIM.fever > 0 ? 1.6 : 1));
  SIM.spawnT -= dt;
  if (SIM.spawnT <= 0){
    SIM.spawnT = interval * rand(0.6, 1.5);
    spawnCustomer();
  }

  // 손님 업데이트
  for (const c of SIM.customers) tickCustomer(c, dt);
  SIM.customers = SIM.customers.filter(c => !c.dead);

  // 콤보 타이머
  if (SIM.comboT > 0){
    SIM.comboT -= dt;
    if (SIM.comboT <= 0){
      SIM.combo = 0;
      UI.comboEnd();
    }
  }
  if (SIM.fever > 0){
    SIM.fever -= dt;
    if (SIM.fever <= 0) UI.setFever(false);
  }
  for (let r = 0; r < 3; r++) if (SIM.regFlash[r] > 0) SIM.regFlash[r] -= dt;

  tickOrders(dt);
  tickTruck(dt);
  tickStaff(dt);
  tickEvents(dt);
  tickDay(dt);
  tickEmergency(dt);

  // 1초 주기 작업
  _secAcc += dt;
  if (_secAcc >= 1){
    _secAcc -= 1;
    tickRateEMA();
    checkAchievements();
    questProg();
  }
}

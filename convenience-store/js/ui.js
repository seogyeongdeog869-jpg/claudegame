/* ============================================================
   클로드마트 24 — DOM UI (탭 / HUD / 토스트 / 모달)
   ============================================================ */
'use strict';

const UI = (() => {
  const $ = id => document.getElementById(id);
  let activeTab = 'order';
  let dirty = true;
  let orderQty = 30;          // 발주 수량 선택 (10/30/50/100/MAX)
  let pulseT = 0;
  let lastMoneyStr = '';

  /* ================= 초기화 ================= */
  function init(){
    // 탭 전환
    document.querySelectorAll('#tabs button').forEach(b => {
      b.addEventListener('click', () => {
        SND.ensure(); SND.click();
        document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        activeTab = b.dataset.tab;
        dirty = true;
      });
    });

    // 탭 내용 버튼 위임
    $('tabContent').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      SND.ensure();
      const act = b.dataset.act;
      if (act === 'qty'){ orderQty = b.dataset.v === 'max' ? 'max' : +b.dataset.v; dirty = true; }
      else if (act === 'order'){
        const pid = b.dataset.pid;
        const q = orderQty === 'max' ? maxOrderQty(pid) : Math.min(orderQty, maxOrderQty(pid));
        if (q <= 0){ SND.error(); toast('💸 돈이나 창고 공간이 부족해요!', 'red'); }
        else placeOrder(pid, q);
        dirty = true;
      }
      else if (act === 'restockAll') restockAll();
      else if (act === 'restockProduct'){
        const moved = restockProduct(b.dataset.pid);
        toast(moved > 0 ? `📦 ${moved}개 진열!` : '진열할 곳이 없어요 (선반 배정 필요)', moved > 0 ? 'blue' : 'red');
        dirty = true;
      }
      else if (act === 'fill') restockShelf(+b.dataset.i);
      else if (act === 'change') chooseProduct(+b.dataset.i);
      else if (act === 'hire') hireStaff(b.dataset.k);
      else if (act === 'upstaff') upStaff(b.dataset.k);
      else if (act === 'buyup') buyUpgrade(b.dataset.id);
      else if (act === 'buystore') buyStoreGrade();
      else if (act === 'prestige') prestigeConfirm();
      else if (act === 'saveNow'){ saveGame(); toast('💾 저장 완료!', 'blue'); }
      else if (act === 'reset') resetConfirm();
    });

    // 퀘스트 보상
    $('questClaim').addEventListener('click', () => { SND.ensure(); claimQuest(); });

    // 음소거
    $('muteBtn').addEventListener('click', () => {
      SND.ensure();
      S.sound = !S.sound;
      $('muteBtn').textContent = S.sound ? '🔊' : '🔇';
      if (S.sound) SND.click();
    });
    $('muteBtn').textContent = S.sound ? '🔊' : '🔇';

    // 모달 위임
    $('modalRoot').addEventListener('click', e => {
      if (e.target.id === 'modalRoot' && e.target.dataset.dismiss !== 'no') closeModal();
      const b = e.target.closest('[data-mact]');
      if (!b) return;
      SND.ensure();
      const act = b.dataset.mact;
      if (act === 'close') closeModal();
      else if (act === 'pick'){ assignShelf(+b.dataset.i, b.dataset.pid); SND.thud(); closeModal(); }
      else if (act === 'doPrestige'){ closeModal(); doPrestige(); }
      else if (act === 'doReset'){ hardReset(); }
    });

    dirty = true;
  }

  function markDirty(){ dirty = true; }

  /* ================= HUD / 라이트 틱 ================= */
  function lightTick(){
    // 돈
    const ms = fmtMoney(S.money);
    if (ms !== lastMoneyStr){ $('money').textContent = ms; lastMoneyStr = ms; }
    // 레벨/XP
    $('level').textContent = S.level;
    const need = BAL.xpNeed(S.level);
    $('xpfill').style.width = clamp(S.xp / need * 100, 0, 100) + '%';
    $('xptxt').textContent = S.level >= BAL.maxLevel ? 'MAX' : `${fmtNum(S.xp)} / ${fmtNum(need)}`;
    // 시계
    const hh = Math.floor(S.time / 60) % 24, mm = Math.floor(S.time % 60);
    $('dayLabel').textContent = `${S.day}일차`;
    $('timeLabel').textContent = `${pad2(hh)}:${pad2(mm)}`;
    $('clockIco').textContent = (hh >= 6 && hh < 17) ? '☀️' : (hh < 20 && hh >= 17) ? '🌆' : '🌙';
    // 평판
    $('repLabel').textContent = (S.rep / 20).toFixed(1);

    // 퀘스트 바
    const qp = questProg();
    if (qp){
      $('questIcon').textContent = qp.q.icon;
      $('questText').innerHTML = `${qp.q.name} <small>보상 ${fmtMoney(qp.q.reward)}</small>`;
      $('questFill').style.width = clamp(qp.cur / qp.goal * 100, 0, 100) + '%';
      $('questCnt').textContent = `${fmtNum(qp.cur)} / ${fmtNum(qp.goal)}`;
      $('questClaim').classList.toggle('hidden', !qp.done);
    } else {
      $('questIcon').textContent = '👑';
      $('questText').innerHTML = `모든 퀘스트 완료! 편의점의 전설이 되었습니다`;
      $('questFill').style.width = '100%';
      $('questCnt').textContent = '';
      $('questClaim').classList.add('hidden');
    }

    // 튜토리얼 힌트
    const hint = $('hint');
    if (qp && !qp.done && qp.q.hint){
      hint.textContent = qp.q.hint;
      hint.classList.remove('hidden');
    } else if (qp && qp.done){
      hint.textContent = '✨ 퀘스트 완료! 위의 [보상 받기]를 누르세요!';
      hint.classList.remove('hidden');
    } else hint.classList.add('hidden');

    // 발주 뱃지
    const badge = $('badgeOrder');
    if (S.orders.length > 0){
      badge.textContent = S.orders.length;
      badge.classList.remove('hidden');
    } else badge.classList.add('hidden');

    // 계산 버튼: 대기 손님 있으면 강조
    const sb = $('scanBtn');
    if (sb){
      let waiting = false;
      if (typeof SIM !== 'undefined'){
        for (const r of SIM.regs){
          if (r.current && r.current.items.some(i => i.scanned < i.qty)){ waiting = true; break; }
        }
      }
      sb.classList.toggle('hot', waiting);
    }

    // 탭 다시 그리기 or 부분 업데이트
    if (dirty){ renderTab(); dirty = false; }
    else liveUpdate();
  }

  function moneyPulse(){
    const now = performance.now();
    if (now - pulseT < 350) return;
    pulseT = now;
    const el = $('hudMoney');
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  /* 라이브 수치만 갱신 (재구성 없이) */
  function liveUpdate(){
    const tc = $('tabContent');
    // 돈 조건 버튼
    tc.querySelectorAll('[data-need]').forEach(b => {
      b.disabled = S.money < +b.dataset.need;
    });
    // 발주 타이머
    tc.querySelectorAll('[data-otimer]').forEach(el => {
      const o = S.orders[+el.dataset.otimer];
      if (!o) return;
      el.querySelector('.otime').textContent = fmtDur(o.t);
      el.querySelector('.obar').style.width = clamp((1 - o.t / o.total) * 100, 0, 100) + '%';
    });
    // 선반 게이지
    tc.querySelectorAll('[data-sbar]').forEach(el => {
      const sh = S.shelves[+el.dataset.sbar];
      if (!sh) return;
      const r = clamp(sh.stock / shelfCap(), 0, 1);
      const bar = el.querySelector('i');
      bar.style.width = r * 100 + '%';
      bar.style.background = r <= 0 ? '#ff5b6a' : r < 0.34 ? 'linear-gradient(90deg,#ff9d5c,#ffd54a)' : 'linear-gradient(90deg,#22b87a,#3ddc97)';
    });
    tc.querySelectorAll('[data-scnt]').forEach(el => {
      const sh = S.shelves[+el.dataset.scnt];
      if (sh) el.textContent = `${sh.stock}/${shelfCap()}`;
    });
    // 창고 수량
    tc.querySelectorAll('[data-whq]').forEach(el => {
      el.textContent = fmtNum(S.wh[el.dataset.whq] || 0) + '개';
    });
    // 창고 용량 바
    const cb = tc.querySelector('#whCapBar');
    if (cb){
      cb.querySelector('i').style.width = clamp(whUsed() / whCap() * 100, 0, 100) + '%';
      cb.querySelector('em').textContent = `창고 ${fmtNum(whUsed())} / ${fmtNum(whCap())}`;
    }
  }

  /* ================= 탭 렌더링 ================= */
  function renderTab(){
    const tc = $('tabContent');
    if (activeTab === 'order') tc.innerHTML = renderOrder();
    else if (activeTab === 'stock') tc.innerHTML = renderStock();
    else if (activeTab === 'staff') tc.innerHTML = renderStaff();
    else if (activeTab === 'upgrade') tc.innerHTML = renderUpgrade();
    else tc.innerHTML = renderStats();
    liveUpdate();
  }

  /* ---------- 발주 탭 ---------- */
  function renderOrder(){
    let h = `<div class="sectionTitle">🚚 진행 중인 발주 (${S.orders.length}/${orderSlots()})</div><div class="orderSlots">`;
    for (let i = 0; i < orderSlots(); i++){
      const o = S.orders[i];
      if (o){
        const P = prodById(o.pid);
        h += `<div class="oslot" data-otimer="${i}">
          <div class="obar"></div>
          <span class="oemoji">${P.emoji}</span>
          <span class="otxt">${P.name} × ${o.qty}개</span>
          <span class="otime">${fmtDur(o.t)}</span>
        </div>`;
      } else {
        h += `<div class="oslot empty">비어있는 발주 라인</div>`;
      }
    }
    h += `</div>`;

    h += `<div class="sectionTitle">📦 발주 수량 선택</div><div class="qtyChips">`;
    for (const v of [10, 30, 50, 100, 'max']){
      h += `<button data-act="qty" data-v="${v}" class="${orderQty === v || (v === 'max' && orderQty === 'max') ? 'on' : ''}">${v === 'max' ? 'MAX' : v + '개'}</button>`;
    }
    h += `</div>`;

    h += `<div class="sectionTitle">🛒 상품 목록 <span style="margin-left:auto;font-weight:600">창고 여유 ${fmtNum(whFree())}칸</span></div>`;
    for (const P of PRODUCTS){
      const unlocked = S.level >= P.unlock;
      if (!unlocked){
        h += `<div class="prodRow locked">
          <span class="pemoji">🔒</span>
          <div class="pinfo"><div class="pname">${P.name}</div>
          <div class="pmeta">판매가 ${fmtMoney(P.price)}</div></div>
          <span class="lockTxt">Lv.${P.unlock} 해금</span>
        </div>`;
        continue;
      }
      const q = orderQty === 'max' ? maxOrderQty(P.id) : Math.min(orderQty, maxOrderQty(P.id));
      const showQ = orderQty === 'max' ? q : orderQty;
      const cost = orderCostOf(P.id, Math.max(1, showQ));
      const sellAt = Math.floor(P.price * priceMult() * prestigeMult());
      h += `<div class="prodRow">
        <span class="pemoji">${P.emoji}</span>
        <div class="pinfo">
          <div class="pname">${P.name}</div>
          <div class="pmeta">원가 ${fmtMoney(Math.floor(P.cost * orderCostMult()))} → 판매 <b>${fmtMoney(sellAt)}</b> · 창고 <span data-whq="${P.id}">${fmtNum(S.wh[P.id] || 0)}개</span></div>
        </div>
        <button class="btn small" data-act="order" data-pid="${P.id}" data-need="${cost}">
          ${showQ}개<br><span class="sub">${fmtMoney(cost)}</span>
        </button>
      </div>`;
    }
    h += `<div class="desc" style="font-size:11.5px;color:var(--dim);padding:4px 2px">💡 발주하면 배송 트럭이 시간에 맞춰 도착해요. [배송 계약] 강화로 더 빨라집니다.</div>`;
    return h;
  }

  /* ---------- 창고 탭 ---------- */
  function renderStock(){
    let h = `<div class="capBar" id="whCapBar"><i></i><em></em></div>`;
    h += `<button class="btn wide gold" data-act="restockAll" style="margin-bottom:12px">📦 전체 진열하기</button>`;

    h += `<div class="sectionTitle">🏬 창고 재고</div>`;
    const keys = Object.keys(S.wh).filter(pid => S.wh[pid] > 0);
    if (keys.length === 0) h += `<div class="desc" style="padding:8px 4px">창고가 비어있어요. [발주] 탭에서 상품을 주문하세요!</div>`;
    for (const pid of keys){
      const P = prodById(pid);
      h += `<div class="prodRow">
        <span class="pemoji">${P.emoji}</span>
        <div class="pinfo"><div class="pname">${P.name}</div>
        <div class="pmeta">보유 <span data-whq="${pid}">${fmtNum(S.wh[pid])}개</span></div></div>
        <button class="btn small blue" data-act="restockProduct" data-pid="${pid}">진열</button>
      </div>`;
    }

    h += `<div class="sectionTitle">🗄️ 진열대 관리 (${maxShelves()}개 보유)</div>`;
    const n = maxShelves();
    for (let i = 0; i < n; i++){
      const sh = S.shelves[i];
      const P = sh && sh.pid ? prodById(sh.pid) : null;
      h += `<div class="shelfRow">
        <span class="semoji">${P ? P.emoji : '➕'}</span>
        <div class="sinfo">
          <div class="sname">${P ? P.name : '비어있는 진열대'} <small data-scnt="${i}">${sh ? sh.stock : 0}/${shelfCap()}</small></div>
          <div class="sbar" data-sbar="${i}"><i></i></div>
        </div>
        ${P ? `<button class="btn small" data-act="fill" data-i="${i}">채우기</button>` : ''}
        <button class="btn small ghost" data-act="change" data-i="${i}">${P ? '변경' : '배정'}</button>
      </div>`;
    }
    if (SHELF_UNLOCK.length > n){
      h += `<div class="desc" style="padding:6px 4px">🔒 다음 진열대는 <b style="color:var(--mint)">Lv.${SHELF_UNLOCK[n]}</b>에 해금!</div>`;
    }
    return h;
  }

  /* ---------- 직원 탭 ---------- */
  function renderStaff(){
    let h = `<div class="desc" style="padding:2px 4px 10px">직원을 고용하면 <b style="color:var(--blue)">자동화</b>가 시작돼요. 매일 자정에 급여가 나갑니다.</div>`;
    for (const k of Object.keys(STAFF_DEFS)){
      const d = STAFF_DEFS[k];
      const st = S.staff[k];
      const locked = S.level < d.unlock;
      const maxN = k === 'cashier' ? regCount() : 1;
      h += `<div class="card staffCard ${locked ? 'locked' : ''}">
        <h4>${d.emoji} ${d.name}
          <span class="lvtag">${locked ? `Lv.${d.unlock} 해금` : st.n > 0 ? `${st.n}명 · Lv.${st.lv}` : '미고용'}</span></h4>`;
      if (st.n > 0) h += `<div class="autoTag">🤖 자동화 가동 중 — ${d.effTxt(st.lv)}</div>`;
      h += `<div class="desc">${d.desc}</div>`;
      if (!locked){
        h += `<div class="rowBtns">`;
        if (st.n < maxN){
          const hc = staffHireCost(k);
          h += `<button class="btn" data-act="hire" data-k="${k}" data-need="${hc}">${st.n > 0 ? '추가 고용' : '고용하기'}<br><span class="sub">${fmtMoney(hc)}</span></button>`;
        }
        if (st.n > 0 && st.lv < d.maxLv){
          const uc = staffUpCost(k);
          h += `<button class="btn blue" data-act="upstaff" data-k="${k}" data-need="${uc}">Lv.${st.lv + 1} 승급<br><span class="sub">${fmtMoney(uc)}</span></button>`;
        }
        if (st.n > 0 && st.lv >= d.maxLv) h += `<button class="btn" disabled>최대 레벨</button>`;
        h += `</div>`;
        if (st.n > 0) h += `<div class="wage">급여: 하루 ${fmtMoney(d.wage(st.lv) * st.n)}</div>`;
        if (k === 'cashier') h += `<div class="wage">계산대 수(${regCount()}대)만큼 고용 가능</div>`;
      }
      h += `</div>`;
    }
    return h;
  }

  /* ---------- 강화 탭 ---------- */
  function renderUpgrade(){
    // ★ 가게 등급 (돈으로 승급) — 최상단 강조 카드
    const gLv = S.storeLv, gName = storeGradeName(gLv);
    const maxed = gLv >= BAL.maxStore;
    const saleP = Math.round(BAL.storeSaleBonus * (gLv - 1) * 100);
    const spawnP = Math.round(BAL.storeSpawnBonus * (gLv - 1) * 100);
    let h = `<div class="card storeCard">
      <h4>🏬 가게 등급 <span class="lvtag">${gName} · Lv.${gLv}${maxed ? '' : '/' + BAL.maxStore}</span></h4>
      <div class="eff">현재 효과: 판매가 +${saleP}% · 손님 +${spawnP}%</div>
      <div class="desc">레벨과 별개로 <b style="color:var(--gold)">돈을 써서</b> 매장을 승급합니다. 등급마다 판매가 +${Math.round(BAL.storeSaleBonus*100)}%, 손님 +${Math.round(BAL.storeSpawnBonus*100)}%!</div>
      ${maxed
        ? `<button class="btn wide" disabled>🏆 최고 등급 달성!</button>`
        : `<button class="btn wide gold" data-act="buystore" data-need="${storeUpCost()}">⬆️ ${storeGradeName(gLv + 1)}(으)로 승급 — ${fmtMoney(storeUpCost())}</button>`}
    </div>
    <div class="sectionTitle">⚙️ 설비 강화</div>`;
    const sorted = UPGRADES.slice().sort((a, b) => (S.level >= a.unlock ? 0 : 1) - (S.level >= b.unlock ? 0 : 1));
    for (const u of sorted){
      const locked = S.level < u.unlock;
      const lvl = upLv(u.id);
      const maxed = lvl >= u.max;
      h += `<div class="card ${locked ? 'locked' : ''}">
        <h4>${u.icon} ${u.name} <span class="lvtag">${locked ? `Lv.${u.unlock} 해금` : `Lv.${lvl}/${u.max}`}</span></h4>
        <div class="eff">${lvl > 0 ? '현재: ' + u.info(lvl) : '레벨당 ' + u.per}</div>
        <div class="desc">레벨당 ${u.per}</div>`;
      if (!locked){
        if (maxed) h += `<button class="btn wide" disabled>✅ 최대 레벨</button>`;
        else {
          const cost = upCost(u, lvl);
          h += `<button class="btn wide gold" data-act="buyup" data-id="${u.id}" data-need="${cost}">Lv.${lvl + 1}로 강화 — ${fmtMoney(cost)}</button>`;
        }
      }
      h += `</div>`;
    }
    return h;
  }

  /* ---------- 정보/통계 탭 ---------- */
  function renderStats(){
    const st = S.stats;
    let h = `<div class="sectionTitle">👑 프랜차이즈</div>`;
    const stars = prestigeStarsGain();
    h += `<div class="card prestigeCard">
      <h4>👑 프랜차이즈 확장</h4>
      <div class="starCount">보유 ⭐ ${S.prestige.stars}개 — 수익 +${S.prestige.stars * 2}% · 손님 +${S.prestige.stars}% (${S.prestige.runs}호점)</div>
      <div class="desc">레벨 ${BAL.prestigeLevel} 이상에서 새 지점을 열 수 있어요. 진행은 초기화되지만 <b style="color:var(--gold)">별</b>을 얻어 영구히 강해집니다.</div>
      ${S.level >= BAL.prestigeLevel
        ? `<button class="btn wide gold" data-act="prestige">지금 확장하면 ⭐ +${stars}</button>`
        : `<button class="btn wide" disabled>Lv.${BAL.prestigeLevel} 필요 (현재 Lv.${S.level})</button>`}
    </div>`;

    h += `<div class="sectionTitle">📊 통계</div><div class="statGrid">`;
    const rows = [
      ['총 수익', fmtMoney(st.earned)], ['누적 판매', fmtNum(st.itemsSold) + '개'],
      ['계산한 손님', fmtNum(st.customersServed) + '명'], ['놓친 손님', fmtNum(st.customersLost) + '명'],
      ['최고 콤보', '×' + st.bestCombo], ['발주 횟수', fmtNum(st.ordersPlaced) + '회'],
      ['골든 손님', fmtNum(st.goldenServed) + '명'], ['평판', (S.rep / 20).toFixed(1) + ' / 5.0'],
      ['영업일', S.day + '일차'], ['초당 수익', fmtMoney(S.rateEMA) + '/초'],
      ['가게 등급', storeGradeName(S.storeLv) + ' (Lv.' + S.storeLv + ')'], ['판매가 배율', '×' + storeMult().toFixed(2)],
    ];
    for (const [k, v] of rows) h += `<div class="statBox"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    h += `</div>`;

    h += `<div class="sectionTitle">🏆 업적</div><div class="achGrid">`;
    for (const a of ACHIEVEMENTS){
      const tier = S.ach[a.id] || 0;
      const done = tier >= a.tiers.length;
      const val = a.stat(S);
      const goal = done ? a.tiers[a.tiers.length - 1][0] : a.tiers[tier][0];
      h += `<div class="achBox ${tier > 0 ? 'done' : ''}">
        <div class="aicon">${a.icon}</div>
        <div class="aname">${a.name}</div>
        <div class="atier">${'★'.repeat(tier)}${'☆'.repeat(a.tiers.length - tier)}</div>
        <div class="aprog">${done ? '완료!' : fmtNum(Math.min(val, goal)) + '/' + fmtNum(goal)}</div>
      </div>`;
    }
    h += `</div>`;

    h += `<div class="sectionTitle">⚙️ 시스템</div>
      <div style="display:flex;gap:8px">
        <button class="btn blue" data-act="saveNow" style="flex:1">💾 저장</button>
        <button class="btn red" data-act="reset" style="flex:1">🗑️ 초기화</button>
      </div>
      <div class="desc" style="padding:10px 4px 20px">8초마다 자동 저장돼요. 자리를 비워도 캐셔가 있으면 오프라인 수익이 쌓입니다 (최대 8시간).</div>`;
    return h;
  }

  /* ================= 토스트 ================= */
  const toastQ = [];
  function toast(msg, cls = ''){
    const box = $('toasts');
    if (box.children.length > 5) box.firstChild.remove();
    const d = document.createElement('div');
    d.className = 'toast ' + cls;
    d.textContent = msg;
    box.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 320); }, 3200);
  }

  /* ================= 콤보 팝 ================= */
  let comboHideT = null;
  function comboPop(n){
    if (n < 2) return;
    const el = $('comboPop');
    el.innerHTML = `×${n}<small>COMBO${SIM.fever > 0 ? ' 🔥FEVER' : ''}</small>`;
    el.classList.toggle('mega', n >= BAL.feverAt);
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if (comboHideT) clearTimeout(comboHideT);
  }
  function comboEnd(){
    const el = $('comboPop');
    comboHideT = setTimeout(() => { el.classList.remove('show', 'mega'); }, 250);
  }

  function setFever(on){
    document.getElementById('stageWrap').classList.toggle('fever', on);
  }

  /* ================= 이벤트 배너 ================= */
  function showEventBanner(def){
    const el = $('eventBanner');
    el.innerHTML = `${def.name} — ${def.desc} <em>${Math.ceil(def.dur)}초</em>`;
    el.classList.remove('hidden');
  }
  function updateEventBanner(){
    if (!SIM.event) return;
    const em = $('eventBanner').querySelector('em');
    if (em) em.textContent = Math.ceil(SIM.event.t) + '초';
  }
  function hideEventBanner(){ $('eventBanner').classList.add('hidden'); }

  /* ================= 모달 ================= */
  function showModal(html, dismissible = true){
    const root = $('modalRoot');
    root.dataset.dismiss = dismissible ? 'yes' : 'no';
    root.innerHTML = `<div class="modal">${html}</div>`;
    root.classList.remove('hidden');
  }
  function closeModal(){ $('modalRoot').classList.add('hidden'); $('modalRoot').innerHTML = ''; }

  /* 진열대 상품 선택 */
  function chooseProduct(i){
    const prods = unlockedProducts();
    let h = `<h3>🗄️ ${i + 1}번 진열대 상품 선택</h3>
      <div class="msub">창고에 재고가 있는 상품을 고르면 바로 진열까지 해드려요.</div>
      <div class="pickGrid">`;
    for (const P of prods){
      const q = S.wh[P.id] || 0;
      h += `<button data-mact="pick" data-i="${i}" data-pid="${P.id}" ${q <= 0 && S.shelves[i] && S.shelves[i].pid !== P.id ? '' : ''}>
        <span class="pe">${P.emoji}</span>
        <span><span class="pn">${P.name}</span><br><span class="pq">창고 ${fmtNum(q)}개</span></span>
      </button>`;
    }
    h += `</div><div class="mbtns"><button class="btn ghost" data-mact="close">닫기</button></div>`;
    showModal(h);
  }

  /* 하루 결산 */
  function daySummary(d){
    const net = d.revenue + d.bonus - d.rent - d.wages;
    showModal(`
      <h3>🌙 ${d.day}일차 영업 마감!</h3>
      <div class="msub">${d.day + 1}일차 새벽이 밝았어요.</div>
      <div class="mrow"><span>💰 오늘 매출</span><b style="color:var(--mint)">+${fmtMoney(d.revenue)}</b></div>
      <div class="mrow"><span>🎁 일일 보너스</span><b style="color:var(--gold)">+${fmtMoney(d.bonus)}</b></div>
      <div class="mrow"><span>🏠 임대료</span><b style="color:var(--red)">-${fmtMoney(d.rent)}</b></div>
      <div class="mrow"><span>👥 직원 급여</span><b style="color:var(--red)">-${fmtMoney(d.wages)}</b></div>
      ${d.unpaid ? `<div class="mrow"><span>⚠️ 지출을 못 냈어요</span><b style="color:var(--red)">평판 -5</b></div>` : ''}
      <div class="mrow total"><span>순이익</span><b style="color:${net >= 0 ? 'var(--mint)' : 'var(--red)'}">${net >= 0 ? '+' : ''}${fmtMoney(net)}</b></div>
      <div class="mbtns"><button class="btn wide" data-mact="close">영업 계속! 🏪</button></div>
    `);
    setTimeout(() => { if (!$('modalRoot').classList.contains('hidden')) closeModal(); }, 8000);
  }

  /* 복귀 보상 */
  function welcomeBack(o){
    showModal(`
      <h3>🏪 어서오세요, 점주님!</h3>
      <div class="msub">${fmtDur(o.sec)} 동안 자리를 비우셨어요.</div>
      ${o.arrived > 0 ? `<div class="mrow"><span>📦 도착한 발주</span><b>${o.arrived}건</b></div>` : ''}
      ${o.gain > 0 ? `<div class="mrow"><span>🤖 자동화 수익</span><b style="color:var(--gold)">+${fmtMoney(o.gain)}</b></div>` : ''}
      <div class="mbtns"><button class="btn wide gold" data-mact="close">좋아요! 영업 시작 🎉</button></div>
    `);
  }

  /* 레벨업 오버레이 */
  function levelUpPopup(lv, notes){
    const d = document.createElement('div');
    d.className = 'lvup';
    d.innerHTML = `<div class="big">LEVEL UP! Lv.${lv}</div>
      <div class="unlocks">${notes.map(n => `<span>${n}</span>`).join('<br>')}</div>`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2900);
  }

  /* 가게 승급 오버레이 */
  function storeUpPopup(lv, name){
    const d = document.createElement('div');
    d.className = 'lvup store';
    d.innerHTML = `<div class="big">🏬 가게 승급! 등급 ${lv}</div>
      <div class="unlocks"><span>${name}</span><br>
      <span>판매가 +${Math.round(BAL.storeSaleBonus*(lv-1)*100)}% · 손님 +${Math.round(BAL.storeSpawnBonus*(lv-1)*100)}%</span></div>`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }

  /* 확인 모달들 */
  function prestigeConfirm(){
    const stars = prestigeStarsGain();
    showModal(`
      <h3>👑 프랜차이즈 확장</h3>
      <div class="msub">새 지점을 열면 레벨/돈/강화/직원이 초기화되지만,<br>
      <b style="color:var(--gold)">⭐ ${stars}개</b>를 얻어 <b>영구적으로</b> 수익 +${stars * 2}%, 손님 +${stars}% 보너스!<br><br>
      업적과 통계는 유지돼요.</div>
      <div class="mbtns">
        <button class="btn ghost" data-mact="close">아직이요</button>
        <button class="btn gold" data-mact="doPrestige">확장한다! ⭐+${stars}</button>
      </div>
    `);
  }
  function resetConfirm(){
    showModal(`
      <h3>🗑️ 게임 초기화</h3>
      <div class="msub">모든 진행(프랜차이즈 별 포함)이 삭제돼요. 정말인가요?</div>
      <div class="mbtns">
        <button class="btn ghost" data-mact="close">취소</button>
        <button class="btn red" data-mact="doReset">전부 삭제</button>
      </div>
    `);
  }

  return {
    init, markDirty, lightTick, toast, moneyPulse,
    comboPop, comboEnd, setFever,
    showEventBanner, updateEventBanner, hideEventBanner,
    chooseProduct, daySummary, welcomeBack, levelUpPopup, storeUpPopup,
    showModal, closeModal,
  };
})();

// ================= UI: DOM windows, hotbar, tooltips, menus =================
'use strict';
const UI = {
  open: null,        // 'inv' | 'mach' | 'tech' | null
  openEnt: null,
  hoverUI: false,
  slotRegistry: [],
  refreshT: 0,
};

function iconImg(id, cls) {
  return `<img class="${cls || ''}" src="${window.ASSETS['i_' + id]}" draggable="false" alt="">`;
}
function slotHTML(stack, regIdx, extra) {
  const inner = stack ? iconImg(stack.id) + `<span class="cnt">${stack.n > 1 ? fmt(stack.n) : ''}</span>` : '';
  const tip = stack ? ` data-tip="${ITEMS[stack.id].name} ×${stack.n}"` : '';
  return `<div class="slot ${extra || ''}" data-slot="${regIdx}"${tip}>${inner}</div>`;
}
function regSlot(get, set, accept) {
  UI.slotRegistry.push({ get, set, accept });
  return UI.slotRegistry.length - 1;
}
function invSlotRef(i) {
  return regSlot(() => G.player.inv[i], v => { G.player.inv[i] = v; refreshHotbar(); }, null);
}

// ---------------- hotbar ----------------
function refreshHotbar() {
  const hb = document.getElementById('hotbar');
  if (!hb || !G.player) return;
  let html = '';
  for (let i = 0; i < 10; i++) {
    const s = G.player.inv[i];
    const sel = G.hotbarSel === i ? ' hbsel' : '';
    const inner = s ? iconImg(s.id) + `<span class="cnt">${s.n > 1 ? fmt(s.n) : ''}</span>` : '';
    const tip = s ? ` data-tip="${ITEMS[s.id].name} ×${s.n}${ITEMS[s.id].place ? ' (클릭/숫자키로 설치 선택)' : ''}"` : '';
    html += `<div class="slot hb${sel}" data-hb="${i}"${tip}><span class="hbnum">${(i + 1) % 10}</span>${inner}</div>`;
  }
  hb.innerHTML = html;
}

// ---------------- generic slot interaction ----------------
function slotClick(ref, rightClick, shift) {
  const cur = G.cursor;
  const s = ref.get();
  if (shift) { quickTransfer(ref); return; }
  if (!rightClick) {
    if (!cur && s) { ref.set(null); G.cursor = s; Sound.sfx('pick'); }
    else if (cur && !s) {
      if (ref.accept && !ref.accept(cur.id)) { Sound.sfx('error'); return; }
      ref.set(cur); G.cursor = null; Sound.sfx('click');
    } else if (cur && s) {
      if (cur.id === s.id) {
        const st = ITEMS[s.id].stack;
        const add = Math.min(cur.n, st - s.n);
        s.n += add; cur.n -= add;
        ref.set(s);
        if (cur.n <= 0) G.cursor = null;
      } else {
        if (ref.accept && !ref.accept(cur.id)) { Sound.sfx('error'); return; }
        ref.set(cur); G.cursor = s;
      }
      Sound.sfx('click');
    }
  } else {
    if (!cur && s) {
      const half = Math.ceil(s.n / 2);
      const rest = s.n - half;
      ref.set(rest > 0 ? { id: s.id, n: rest } : null);
      G.cursor = { id: s.id, n: half };
      Sound.sfx('pick');
    } else if (cur) {
      if (ref.accept && !ref.accept(cur.id)) { Sound.sfx('error'); return; }
      if (!s) { ref.set({ id: cur.id, n: 1 }); cur.n--; }
      else if (s.id === cur.id && s.n < ITEMS[s.id].stack) { s.n++; ref.set(s); cur.n--; }
      if (cur.n <= 0) G.cursor = null;
      Sound.sfx('click');
    }
  }
  updateCursorEl();
  refreshOpenUI(); refreshHotbar();
}
function quickTransfer(ref) {
  const s = ref.get();
  if (!s) return;
  if (ref.isPlayerInv && UI.open === 'mach' && UI.openEnt) {
    // player -> machine
    const e = UI.openEnt;
    let moved = 0;
    while (s.n > 0 && entCanAccept(e, s.id) && entGive(e, s.id)) { s.n--; moved++; }
    ref.set(s.n > 0 ? s : null);
    if (moved) Sound.sfx('click');
  } else {
    // anything -> player inventory
    const left = chestAdd(G.player.inv, s.id, s.n);
    ref.set(left > 0 ? { id: s.id, n: left } : null);
    if (left < s.n) Sound.sfx('click');
  }
  refreshOpenUI(); refreshHotbar();
}

// ---------------- windows ----------------
function closeWindow() {
  UI.open = null; UI.openEnt = null;
  document.getElementById('invWin').style.display = 'none';
  document.getElementById('machWin').style.display = 'none';
  document.getElementById('techWin').style.display = 'none';
}
function toggleInv() {
  if (UI.open === 'inv') { closeWindow(); return; }
  closeWindow(); UI.open = 'inv';
  document.getElementById('invWin').style.display = 'block';
  Sound.sfx('open');
  refreshOpenUI();
}
function toggleTech() {
  if (UI.open === 'tech') { closeWindow(); return; }
  closeWindow(); UI.open = 'tech';
  document.getElementById('techWin').style.display = 'block';
  Sound.sfx('open');
  refreshOpenUI();
}
function openMachine(e) {
  closeWindow(); UI.open = 'mach'; UI.openEnt = e;
  document.getElementById('machWin').style.display = 'block';
  Sound.sfx('open');
  refreshOpenUI();
}

function refreshOpenUI() {
  UI.slotRegistry = [];
  if (UI.open === 'inv') renderInvWin();
  else if (UI.open === 'mach') renderMachWin();
  else if (UI.open === 'tech') renderTechWin();
}

function playerInvGridHTML(cols) {
  let html = '<div class="grid">';
  for (let i = 0; i < INV_SIZE; i++) {
    const idx = invSlotRef(i);
    UI.slotRegistry[idx].isPlayerInv = true;
    html += slotHTML(G.player.inv[i], idx, i < 10 ? 'hbmark' : '');
  }
  return html + '</div>';
}

function renderInvWin() {
  const w = document.getElementById('invWin');
  const p = G.player;
  let html = `<div class="winhead">인벤토리 <span class="winkey">[E]</span><span class="x" data-act="close">✕</span></div>`;
  html += `<div class="cols"><div>`;
  html += `<div class="sect">소지품</div>` + playerInvGridHTML();
  // crafting queue
  if (p.queue.length) {
    html += `<div class="sect">제작 대기열</div><div class="queue">`;
    for (let qi = 0; qi < p.queue.length; qi++) {
      const q = p.queue[qi];
      const r = RECIPE_BY_ID[q.rid];
      const pr = qi === 0 ? Math.floor(q.progress * 100) : 0;
      html += `<div class="qitem" data-cancelq="${qi}" data-tip="클릭: 취소">${iconImg(r.out)}<span class="cnt">${q.left}</span><div class="qbar" style="width:${pr}%"></div></div>`;
    }
    html += `</div>`;
  }
  html += `</div><div>`;
  html += `<div class="sect">제작 <span class="hint">(클릭: 1개 · Shift+클릭: 5개)</span></div><div class="recipes">`;
  for (const r of RECIPES) {
    const unlocked = recipeUnlocked(r);
    const ok = unlocked && canCraft(r, 1);
    let ing = r.ing.map(([id, n]) => `${ITEMS[id].name} ×${n}${invCount(id) < n ? '⚠' : ''}`).join(', ');
    if (!unlocked) ing = '🔒 연구 필요: ' + TECH_BY_ID[r.need].name;
    html += `<div class="recipe ${ok ? 'ok' : 'no'}" data-craft="${r.id}" data-tip="${ITEMS[r.out].name} ×${r.n} ← ${ing}">` +
      iconImg(r.out) + `<span class="rname">${ITEMS[r.out].name}</span><span class="rn">×${r.n}</span></div>`;
  }
  html += `</div></div></div>`;
  w.innerHTML = html;
}

function renderMachWin() {
  const e = UI.openEnt;
  const w = document.getElementById('machWin');
  if (!e || G.ents.indexOf(e) < 0) { closeWindow(); return; }
  const B = BUILDINGS[e.type];
  let html = `<div class="winhead">${B.name}<span class="x" data-act="close">✕</span></div>`;
  html += `<div class="hpline">내구도 ${Math.ceil(e.hp)}/${e.maxhp}</div>`;
  const mkSlot = (label, get, set, accept, cls) => {
    const idx = regSlot(get, set, accept);
    return `<div class="slotbox"><label>${label}</label>${slotHTML(get(), idx, cls)}</div>`;
  };
  switch (e.type) {
    case 'furnace': {
      html += `<div class="machrow">`;
      html += mkSlot('원료', () => e.inSlot, v => e.inSlot = v, id => !!SMELT[id]);
      html += mkSlot('연료', () => e.fuelSlot, v => e.fuelSlot = v, id => !!ITEMS[id].fuel, 'fuel');
      html += `<div class="arrow">▶<div class="pbar"><div style="width:${Math.floor(e.progress * 100)}%"></div></div></div>`;
      html += mkSlot('결과', () => e.outSlot, v => e.outSlot = v, () => false);
      html += `</div>`;
      html += `<div class="fuelbar" data-tip="연료"><div style="width:${Math.floor(clamp(e.fuel / (e.fuelMax || 1), 0, 1) * 100)}%"></div></div>`;
      break;
    }
    case 'drill': {
      html += `<div class="machrow">`;
      html += mkSlot('연료', () => e.fuelSlot, v => e.fuelSlot = v, id => !!ITEMS[id].fuel, 'fuel');
      html += `<div class="arrow">▶<div class="pbar"><div style="width:${Math.floor(e.progress * 100)}%"></div></div></div>`;
      html += mkSlot('출력', () => e.outBuf, v => e.outBuf = v, () => false);
      html += `</div>`;
      let ores = 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) ores += oreAmtAt(e.x + dx, e.y + dy);
      html += `<div class="hint">${ores > 0 ? '매장량: ' + fmt(ores) : '⚠ 아래에 광석이 없습니다'}${e.fuel <= 0 && !e.fuelSlot ? ' · ⚠ 연료 없음' : ''}</div>`;
      html += `<div class="hint">출력 방향: ${DIRNAME[e.dir]}쪽 (앞의 벨트/상자/용광로로 배출)</div>`;
      break;
    }
    case 'chest': {
      html += '<div class="grid">';
      for (let i = 0; i < e.slots.length; i++) {
        const idx = regSlot(() => e.slots[i], v => e.slots[i] = v, null);
        html += slotHTML(e.slots[i], idx);
      }
      html += '</div>';
      break;
    }
    case 'asm': {
      html += `<div class="sect">레시피 선택</div><div class="recipes asmrec">`;
      for (const r of RECIPES) {
        if (!recipeUnlocked(r)) continue;
        const sel = e.recipe === r.id ? ' selrec' : '';
        html += `<div class="recipe ok${sel}" data-setrec="${r.id}" data-tip="${ITEMS[r.out].name} ← ${r.ing.map(([id, n]) => ITEMS[id].name + '×' + n).join(', ')}">${iconImg(r.out)}</div>`;
      }
      html += `</div>`;
      if (e.recipe) {
        const r = RECIPE_BY_ID[e.recipe];
        html += `<div class="machrow">`;
        for (const [id, n] of r.ing) {
          const idx = regSlot(
            () => (e.inBuf[id] ? { id, n: e.inBuf[id] } : null),
            v => { e.inBuf[id] = v ? v.n : 0; },
            iid => iid === id);
          html += `<div class="slotbox"><label>${ITEMS[id].name}<br>필요 ×${n}</label>${slotHTML(e.inBuf[id] ? { id, n: e.inBuf[id] } : null, idx)}</div>`;
        }
        html += `<div class="arrow">▶<div class="pbar"><div style="width:${Math.floor(e.progress * 100)}%"></div></div></div>`;
        html += mkSlot('결과', () => e.outSlot, v => e.outSlot = v, () => false);
        html += `</div>`;
      } else html += `<div class="hint">레시피를 선택하면 삽입기로 재료를 넣어 자동 생산할 수 있습니다.</div>`;
      break;
    }
    case 'lab': {
      html += `<div class="machrow">`;
      html += mkSlot('과학팩', () => e.packSlot, v => e.packSlot = v, id => id === 'science');
      html += `<div class="arrow">▶<div class="pbar"><div style="width:${Math.floor(e.progress * 100)}%"></div></div></div>`;
      html += `</div>`;
      const R = G.research;
      html += R.current
        ? `<div class="hint">연구 중: ${TECH_BY_ID[R.current].name} (${R.progress}/${TECH_BY_ID[R.current].cost})</div>`
        : `<div class="hint">⚠ 연구가 선택되지 않았습니다. [T] 연구 창에서 선택하세요.</div>`;
      break;
    }
    case 'turret': {
      html += `<div class="machrow">` + mkSlot('탄약', () => e.ammoSlot, v => e.ammoSlot = v, id => id === 'ammo') + `</div>`;
      html += `<div class="hint">사거리 8.5타일 · 바이터 자동 공격</div>`;
      break;
    }
    default:
      html += `<div class="hint">상호작용 요소가 없습니다.</div>`;
  }
  html += `<div class="sect">내 인벤토리 <span class="hint">(Shift+클릭: 빠른 이동)</span></div>` + playerInvGridHTML();
  w.innerHTML = html;
}

function renderTechWin() {
  const w = document.getElementById('techWin');
  const R = G.research;
  let html = `<div class="winhead">연구 <span class="winkey">[T]</span><span class="x" data-act="close">✕</span></div>`;
  if (R.current) {
    const t = TECH_BY_ID[R.current];
    html += `<div class="techcur">연구 중: <b>${t.name}</b> — ${R.progress}/${t.cost} <span class="hint">(연구소에 과학팩 공급 필요)</span>
      <div class="pbar big"><div style="width:${Math.floor(R.progress / t.cost * 100)}%"></div></div></div>`;
  } else html += `<div class="techcur hint">연구를 선택하세요. 연구소를 짓고 자동화 과학팩을 넣으면 진행됩니다.</div>`;
  html += `<div class="techs">`;
  for (const t of TECHS) {
    const done = R.done[t.id];
    const avail = t.pre.every(p => R.done[p]);
    const cur = R.current === t.id;
    const cls = done ? 'done' : cur ? 'cur' : avail ? 'avail' : 'locked';
    html += `<div class="tech ${cls}" data-tech="${t.id}">
      <div class="tname">${done ? '✓ ' : ''}${t.name} <span class="tcost">${iconImg('science')}×${t.cost}</span></div>
      <div class="tdesc">${t.desc}${t.pre.length && !avail ? '<br>🔒 선행: ' + t.pre.map(p => TECH_BY_ID[p].name).join(', ') : ''}</div>
    </div>`;
  }
  html += `</div>`;
  w.innerHTML = html;
}

// ---------------- cursor stack element ----------------
function updateCursorEl() {
  const c = document.getElementById('cursorItem');
  if (G.cursor) {
    c.style.display = 'block';
    c.innerHTML = iconImg(G.cursor.id) + `<span class="cnt">${G.cursor.n > 1 ? G.cursor.n : ''}</span>`;
  } else c.style.display = 'none';
}

// ---------------- event wiring (delegation) ----------------
function initUIEvents() {
  const winsRoot = document.getElementById('uiRoot');
  winsRoot.addEventListener('mousedown', ev => {
    const t = ev.target.closest('[data-slot],[data-craft],[data-act],[data-hb],[data-tech],[data-setrec],[data-cancelq]');
    if (!t) return;
    ev.preventDefault(); ev.stopPropagation();
    if (t.dataset.slot !== undefined) {
      slotClick(UI.slotRegistry[+t.dataset.slot], ev.button === 2, ev.shiftKey);
    } else if (t.dataset.craft) {
      startCraft(t.dataset.craft, ev.shiftKey ? 5 : 1);
    } else if (t.dataset.act === 'close') {
      closeWindow(); Sound.sfx('click');
    } else if (t.dataset.hb !== undefined) {
      selectHotbar(+t.dataset.hb);
    } else if (t.dataset.tech) {
      const tech = TECH_BY_ID[t.dataset.tech];
      if (G.research.done[tech.id]) return;
      if (!tech.pre.every(p => G.research.done[p])) { Sound.sfx('error'); return; }
      if (G.research.current !== tech.id) { G.research.current = tech.id; G.research.progress = 0; }
      Sound.sfx('click');
      refreshOpenUI();
    } else if (t.dataset.setrec) {
      const e = UI.openEnt;
      if (e && e.type === 'asm') {
        if (e.recipe !== t.dataset.setrec) {
          // return buffered items to player
          for (const id in e.inBuf) if (e.inBuf[id] > 0) { invAdd(id, e.inBuf[id]); e.inBuf[id] = 0; }
          e.recipe = t.dataset.setrec; e.progress = 0; e.crafting = false;
        }
        Sound.sfx('click');
        refreshOpenUI();
      }
    } else if (t.dataset.cancelq !== undefined) {
      const qi = +t.dataset.cancelq;
      const q = G.player.queue[qi];
      if (q) {
        const r = RECIPE_BY_ID[q.rid];
        for (const [id, n] of r.ing) invAdd(id, n * q.left);
        G.player.queue.splice(qi, 1);
        Sound.sfx('click');
        refreshOpenUI();
      }
    }
  });
  winsRoot.addEventListener('contextmenu', ev => ev.preventDefault());
  winsRoot.addEventListener('mouseover', ev => {
    UI.hoverUI = !!ev.target.closest('.win,#hotbar,#topbar,#minimapBox');
    const tipEl = ev.target.closest('[data-tip]');
    const tip = document.getElementById('tooltip');
    if (tipEl) {
      tip.style.display = 'block';
      tip.textContent = tipEl.dataset.tip;
    } else tip.style.display = 'none';
  });
  winsRoot.addEventListener('mouseleave', () => { UI.hoverUI = false; });
  document.addEventListener('mousemove', ev => {
    const c = document.getElementById('cursorItem');
    c.style.left = (ev.clientX + 8) + 'px';
    c.style.top = (ev.clientY + 8) + 'px';
    const tip = document.getElementById('tooltip');
    tip.style.left = Math.min(window.innerWidth - 260, ev.clientX + 14) + 'px';
    tip.style.top = (ev.clientY + 18) + 'px';
  });
}

function selectHotbar(i) {
  G.hotbarSel = G.hotbarSel === i ? -1 : i;
  Sound.sfx('click');
  refreshHotbar();
}

// ---------------- overlays ----------------
function showWin() {
  document.getElementById('winOverlay').style.display = 'flex';
  document.getElementById('winStats').innerHTML =
    `플레이 시간 ${Math.floor(G.time / 60)}분 · 채굴 ${fmt(G.stats.mined)} · 제작 ${fmt(G.stats.crafted)} · 처치 ${G.stats.kills}`;
  Sound.sfx('research');
}
function updateHUD() {
  const p = G.player;
  if (!p) return;
  const hpBar = document.getElementById('hpFill');
  hpBar.style.width = (p.hp / G.mods.maxhp * 100) + '%';
  hpBar.className = p.hp < G.mods.maxhp * 0.3 ? 'low' : '';
  document.getElementById('hpText').textContent = Math.ceil(p.hp) + '/' + G.mods.maxhp;
  const R = G.research;
  const rp = document.getElementById('resProg');
  if (R.current) {
    const t = TECH_BY_ID[R.current];
    rp.innerHTML = `🔬 ${t.name} ${R.progress}/${t.cost}`;
  } else rp.innerHTML = allResearchDone() ? '🔬 모든 연구 완료!' : '🔬 연구 없음 [T]';
  const mins = Math.floor(G.time / 60), secs = Math.floor(G.time % 60);
  document.getElementById('clock').textContent =
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}` +
    (G.enemies ? ` · 습격까지 ${Math.max(0, Math.ceil(G.waveTimer))}s` : ' · 평화 모드');
  document.getElementById('killCount').textContent = '💀 ' + G.stats.kills;
}

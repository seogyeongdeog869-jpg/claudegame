'use strict';
/* =========================================================
   ui: 메인 루프 / 입력 / HUD / 패널 / 메뉴 / 멀티플레이 화면
   ========================================================= */
let buildMode = false, buildSel = 'wood', demolish = false, panelOpen = null, chestOpen = null, mapOpen = false;
let hudT = 0, mmT = 0, saveT = 30, spawnT = 2, flowT = 0, wasNight = false, lastT = performance.now(), touchMode = false;
const keys = {}, mouse = {x: 0, y: 0, down: false};
const touch = {move: null, aim: null};
let setup = {name: '', job: 'survivor', jacket: 0};
try { const c = loadChar(); if (c){ setup.name = c.name || ''; setup.job = c.job || 'survivor'; setup.jacket = c.jacket || 0; } } catch (e){}
if (!setup.name) setup.name = '생존자' + Math.floor(Math.random() * 900 + 100);

// ---------- 로그 / 배너 ----------
let logEls = [], bannerT = 0;
function log(msg, col){
  const box = $('log'), d = document.createElement('div'); d.textContent = msg; d.style.color = col || '#e8e2cf';
  box.appendChild(d); logEls.push({d, t: G.time}); while (logEls.length > 5) logEls.shift().d.remove();
}
function banner(txt, col){ const b = $('banner'); b.textContent = txt; b.style.color = col; b.style.opacity = 1; bannerT = 2.5; }

// ---------- 메인 업데이트 ----------
function update(dt){
  G.time += dt;
  const p = G.me;
  G.tod += dt / DAY_LEN; if (G.tod >= 1){ G.tod -= 1; onNewDay(); }
  const night = isNight(); if (night && !wasNight) onNightStart(); wasNight = night;

  if (p.dead){ p.deadT -= dt; if (p.deadT <= 0) respawn(); }
  else {
    let ix = 0, iy = 0;
    if (!chatOpen()){
      if (keys.a || keys.arrowleft) ix -= 1; if (keys.d || keys.arrowright) ix += 1;
      if (keys.w || keys.arrowup) iy -= 1; if (keys.s || keys.arrowdown) iy += 1;
    }
    let sprint = !!keys.shift;
    if (touch.move){ const v = stickVec(touch.move); ix = v.x; iy = v.y; sprint = v.m > 0.92; }
    const im = Math.hypot(ix, iy); if (im > 1){ ix /= im; iy /= im; }
    p.moving = im > 0.1;
    if (p.stam <= 0) p.exhausted = true; if (p.stam > 25) p.exhausted = false;
    const canSprint = sprint && p.moving && !p.exhausted;
    let spd = (canSprint ? 112 : 70) * speedMul(p);
    if (p.hunger <= 0 || p.thirst <= 0) spd *= 0.8;
    if (p.search) spd *= 0.4;
    moveEnt(p, ix * spd * dt, iy * spd * dt, false);
    if (p.moving) p.step += dt * spd * 0.2;
    p.stam = clamp(p.stam + (canSprint ? -24 : (p.moving ? 10 : 18) * (p.warm ? 1.8 : 1)) * dt, 0, maxStam(p));
    // 조준
    if (touch.aim){ const v = stickVec(touch.aim); if (v.m > 0.15) p.ang = Math.atan2(v.y, v.x); }
    else if (touchMode){
      let best = null, bd = 120; for (const z of G.zombies){ const d = dist(z.x, z.y, p.x, p.y); if (d < bd){ bd = d; best = z; } }
      if (best) p.ang = Math.atan2(best.y - p.y, best.x - p.x); else if (p.moving) p.ang = Math.atan2(iy, ix);
    } else p.ang = Math.atan2(mouse.y / SCALE + cam.y - p.y, mouse.x / SCALE + cam.x - p.x);
    // 무기
    p.fireT -= dt; p.swing -= dt; p.invT -= dt; p.useT -= dt;
    if (p.reloadT > 0){ p.reloadT -= dt; if (p.reloadT <= 0){ p.reloadT = 0; finishReload(); } }
    const firing = !buildMode && !panelOpen && (mouse.down || (keys[' '] && !chatOpen()) || (touch.aim && stickVec(touch.aim).m > 0.45));
    if (firing && !p.search) tryAttack();
    // 생존 수치
    const drain = (canSprint ? 1.6 : 1) * drainMul(p);
    p.hunger = Math.max(0, p.hunger - dt * 0.25 * drain);
    p.thirst = Math.max(0, p.thirst - dt * 0.33 * drain);
    const mh = maxHp(p);
    if (p.hunger <= 0 || p.thirst <= 0){ p.hp -= dt * (p.hunger <= 0 && p.thirst <= 0 ? 2 : 1); if (p.hp <= 0) playerDie(); }
    else if (p.hunger > 60 && p.thirst > 60 && p.hp < mh) p.hp = Math.min(mh, p.hp + dt * (0.25 + 0.1 * p.sk.surv));
    p.warm = false;
    for (const s of G.structs.values()) if (s.k === 'fire' && dist(s.x * TS + 8, s.y * TS + 8, p.x, p.y) < 48){ p.warm = true; break; }
    if (p.warm && p.hunger > 15 && p.thirst > 15) p.hp = Math.min(mh, p.hp + dt * 0.9);
    // 수색
    if (p.search){
      const s = p.search;
      if (G.opened.has(s.id) || dist(s.x, s.y, p.x, p.y) > 26) p.search = null;
      else { s.t += dt; if (s.t >= s.need){ hostDo('open', {id: s.id, b: lootBonus(p)}); p.search = null; } }
    }
    pickupItems();
  }
  // 원격 플레이어 / 게스트 좀비 보간
  const lf = Math.min(1, dt * 12);
  for (const q of G.players.values()) if (q !== p && q.tx != null){ q.x += (q.tx - q.x) * lf; q.y += (q.ty - q.y) * lf; q.moving = Math.abs(q.tx - q.x) + Math.abs(q.ty - q.y) > 0.5; if (q.moving) q.step = (q.step || 0) + dt * 14; }
  if (!auth()) for (const z of G.zombies){ if (z.tx == null) continue; const mv = Math.abs(z.tx - z.x) + Math.abs(z.ty - z.y); z.x += (z.tx - z.x) * lf; z.y += (z.ty - z.y) * lf; if (mv > 0.3) z.step += dt * 6; z.flash -= dt; }
  // 월드 시뮬레이션 (권한 측)
  if (auth()){
    flowT -= dt; if (flowT <= 0){ flowT = 0.3; computeFlow(); }
    updateZombies(dt);
    updateStructs(dt);
    spawnT -= dt;
    if (spawnT <= 0){
      spawnT = night ? 0.7 : 1.4;
      const ps = alivePlayers();
      for (const q of ps){
        const b = biomeAt(Math.floor(q.x / TS), Math.floor(q.y / TS)), bm = [1.3, 0.7, 0.85, 1.0, 1.1][b];
        const target = Math.min(70, Math.round((night ? 16 + G.day * 4 : 7 + G.day * 2) * bm));
        let near = 0; for (const z of G.zombies) if (dist(z.x, z.y, q.x, q.y) < 650) near++;
        if (near < target && G.zombies.length < 160) spawnNear(q, 240, 380, night && Math.random() < 0.4);
      }
      G.zombies = G.zombies.filter(z => z.alert > 0 || ps.some(q => dist(z.x, z.y, q.x, q.y) < 1100));
    }
  }
  updateBullets(dt);
  updateParts(dt);
  for (const f of flashes) f.t -= dt; for (let i = flashes.length - 1; i >= 0; i--) if (flashes[i].t <= 0) flashes.splice(i, 1);
  // 카메라
  const lead = touchMode || buildMode ? 0 : 0.18;
  const tx = p.x - VW / 2 + (mouse.x / SCALE - VW / 2) * lead, ty = p.y - VH / 2 + (mouse.y / SCALE - VH / 2) * lead;
  cam.x += (tx - cam.x) * Math.min(1, dt * 10); cam.y += (ty - cam.y) * Math.min(1, dt * 10);
  shakeAmt *= Math.exp(-12 * dt); shakeX = rand(-1, 1) * shakeAmt; shakeY = rand(-1, 1) * shakeAmt;
  hurtFlash -= dt; muzzleT -= dt;
  NET.tick(dt);
  revealAround(p.x, p.y, 12);
  hudT -= dt; if (hudT <= 0){ hudT = 0.1; updateHUD(); }
  mmT -= dt; if (mmT <= 0){ mmT = 0.4; drawMinimap(); if (mapOpen) drawBigMap(); }
  saveT -= dt; if (saveT <= 0){ saveT = 30; saveGame(); }
}

// ---------- HUD ----------
const setBar = (id, rowId, v, max) => { $(id).style.width = clamp(v / max * 100, 0, 100) + '%'; if (rowId) $(rowId).classList.toggle('low', v / max < 0.25); };
let lastHot = '';
function updateHotbar(force){
  const p = G.me; if (!p) return;
  const s = W.map((w, i) => [p.wh[i], i === p.weapon, p.wm[i], w.ammo ? p.inv[w.ammo] : '', p.wl[i]].join('|')).join(',');
  if (!force && s === lastHot) return; lastHot = s;
  $('hotbar').innerHTML = W.map((w, i) => `<div class="slot panel ${i === p.weapon ? 'sel' : ''} ${p.wh[i] ? '' : 'lock'}" data-w="${i}"><div class="n">${i + 1}.${p.wh[i] ? w.name : '???'}</div><div class="a">${w.melee ? '근접' : (p.wh[i] ? p.wm[i] + '/' + p.inv[w.ammo] : '-')}</div>${p.wl[i] ? `<div class="u">+${p.wl[i]}</div>` : ''}</div>`).join('');
}
function updateHUD(){
  const p = G.me, inv = p.inv, mh = maxHp(p);
  setBar('bHp', 'rHp', p.hp, mh); $('tHp').textContent = Math.ceil(p.hp) + '/' + mh;
  setBar('bFood', 'rFood', p.hunger, 100); setBar('bWater', 'rWater', p.thirst, 100); setBar('bStam', 'rStam', p.stam, maxStam(p));
  setBar('bXp', null, p.xp, xpNeed(p.lvl));
  $('lvTxt').textContent = 'Lv ' + p.lvl; $('jobTxt').textContent = (JOBS[p.job] || {}).name || ''; $('spTag').textContent = p.sp ? '★포인트 ' + p.sp + ' [K]' : '';
  $('dayTxt').textContent = 'DAY ' + G.day;
  $('clock').textContent = clockStr() + (isNight() ? ' ☾ 밤' : ' ☀ 낮') + (p.warm ? ' 🔥' : '') + ' · 처치 ' + p.kills;
  const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
  $('where').textContent = BIOME_NAME[biomeAt(tx, ty)] + ' · 위험도 ' + zLevelAt(p.x, p.y) + ' · (' + tx + ', ' + ty + ')';
  $('iFood').textContent = inv.food; $('iWater').textContent = inv.water; $('iBandage').textContent = inv.bandage; $('iMedkit').textContent = inv.medkit;
  $('iAmmo').textContent = inv.bullet + '/' + inv.shell + '/' + inv.rifle; $('iFuel').textContent = inv.fuel;
  $('iWood').textContent = inv.wood + '/' + inv.stone; $('iScrap').textContent = inv.scrap + '/' + inv.parts; $('iCloth').textContent = inv.cloth + '/' + inv.seed;
  $('iArmor').textContent = ARMOR_NAME[p.armor];
  updateHotbar();
  $('netTag').textContent = G.role === 'solo' ? '' : (G.role === 'host' ? '호스트 · ' : '참가 중 · ') + G.players.size + '명' + (NET.code ? ' · 방 ' + NET.code : '');
  let pr = '';
  if (p.dead) pr = '부활 대기 중… ' + Math.ceil(p.deadT);
  else if (p.search) pr = '수색 중…';
  else if (buildMode) pr = demolish ? '철거 모드: 구조물 클릭 (나무로 50% 회수)' : '';
  else { const it = findInteract(); if (it) pr = (touchMode ? '[행동] ' : '[E] ') + interactLabel(it); else if (p.hunger < 20) pr = '배가 고프다… [F]'; else if (p.thirst < 20) pr = '목이 마르다… [G]'; }
  $('prompt').textContent = pr;
  for (const l of logEls) l.d.style.opacity = G.time - l.t > 5 ? 0 : 1;
  if (bannerT > 0){ bannerT -= 0.1; if (bannerT <= 0) $('banner').style.opacity = 0; }
  if (buildMode) renderBuildBar();
  if (panelOpen === 'craft' || panelOpen === 'char') refreshPanelSoft();
}

// ---------- 건설 모드 ----------
function toggleBuild(on){
  buildMode = on == null ? !buildMode : on; demolish = false;
  $('buildBar').style.display = buildMode ? 'block' : 'none';
  if (buildMode){ closePanel(); renderBuildBar(true); log('건설 모드: 클릭 설치 · 우클릭 철거 · 숫자키 선택 · B 종료', '#c9a46a'); }
}
let lastBB = '';
function renderBuildBar(force){
  const p = G.me;
  const sig = BUILD_ORDER.map(k => [hasCost(p, buildCost(p, ST[k].cost)), p.lvl >= buildLv(p, k)].join()).join() + buildSel + demolish;
  if (!force && sig === lastBB) return; lastBB = sig;
  $('buildRow').innerHTML = BUILD_ORDER.map((k, i) => { const d = ST[k], lv = buildLv(p, k), c = buildCost(p, d.cost), ok = hasCost(p, c) && p.lvl >= lv;
    return `<div class="bi ${k === buildSel && !demolish ? 'sel' : ''} ${ok ? '' : 'no'}" data-k="${k}"><b>${i < 10 ? (i + 1) % 10 + '.' : ''}${d.n}</b>${p.lvl < lv ? 'Lv' + lv + ' 필요' : costTxt(c)}</div>`; }).join('')
    + `<div class="bi ${demolish ? 'sel' : ''}" data-k="_demo"><b>철거</b>우클릭/X</div>`;
  const d = ST[buildSel];
  $('buildInfo').textContent = demolish ? '철거할 구조물을 누르세요' : d.n + ' — 체력 ' + Math.round(d.hp * structHpMul(p)) + (d.d ? ' · ' + d.d : '');
}
let lastTap = null;
function buildTarget(){
  const p = G.me;
  if (touchMode){ if (lastTap) return lastTap; return [Math.floor((p.x + Math.cos(p.ang) * 16) / TS), Math.floor((p.y + Math.sin(p.ang) * 16) / TS)]; }
  return [Math.floor((mouse.x / SCALE + cam.x) / TS), Math.floor((mouse.y / SCALE + cam.y) / TS)];
}
function buildClick(){ const [x, y] = buildTarget(); if (demolish) tryDemolish(x, y); else tryBuild(buildSel, x, y); renderBuildBar(true); }

// ---------- 패널 ----------
function openPanel(kind){
  if (kind === 'build'){ toggleBuild(); return; }
  if (kind === 'map'){ toggleMap(); return; }
  if (kind === 'menu'){ pauseMenu(); return; }
  if (panelOpen === kind){ closePanel(); return; }
  toggleBuild(false); panelOpen = kind; chestOpen = null; $('panel').style.display = 'block'; updatePanels();
}
function closePanel(){ panelOpen = null; chestOpen = null; $('panel').style.display = 'none'; }
let lastPanelSig = '';
function refreshPanelSoft(){ const p = G.me; const sig = JSON.stringify([p.inv, p.lvl, p.sp, p.wh, p.wl, p.armor, benchNear(p)]); if (sig !== lastPanelSig) updatePanels(); }
function updatePanels(){
  if (!panelOpen) return; const p = G.me; lastPanelSig = JSON.stringify([p.inv, p.lvl, p.sp, p.wh, p.wl, p.armor, benchNear(p)]);
  const el = $('panel'), close = '<button class="x" data-close>닫기 ✕</button>';
  if (panelOpen === 'char'){
    const J = JOBS[p.job];
    el.innerHTML = close + `<h2>${esc(p.name)} — ${J.name} Lv ${p.lvl}</h2><div class="muted">${J.desc}</div>
      <p>경험치 ${p.xp} / ${xpNeed(p.lvl)} · 스킬 포인트 <b style="color:#ffd860">${p.sp}</b> · 처치 ${p.kills} · 방어구 ${ARMOR_NAME[p.armor]} (피해 -${Math.round(ARMOR[p.armor] * 100)}%)</p>
      <table>${SKILLS.map(([k, n, d]) => `<tr><td><b>${n}</b> <span class="muted">${d}</span></td><td style="white-space:nowrap;color:#7ad0ff">${'■'.repeat(p.sk[k])}${'□'.repeat(5 - p.sk[k])}</td><td><button class="pbtn ${p.sp > 0 && p.sk[k] < 5 ? '' : 'dis'}" data-skill="${k}">+1</button></td></tr>`).join('')}</table>
      <p class="muted">최대 체력 ${maxHp(p)} · 최대 기력 ${maxStam(p)} · 총기 피해 ×${gunMul(p).toFixed(2)} · 근접 피해 ×${meleeMul(p).toFixed(2)} · 수색 ×${searchMul(p).toFixed(2)}</p>
      <p class="muted">레벨이 오르면 새 구조물·제작법이 해금됩니다. 좀비 처치·상자 수색·건설·제작·하루 생존으로 경험치를 얻습니다. 멀리 갈수록 좀비가 강해지고 전리품도 좋아집니다.</p>`;
  } else if (panelOpen === 'craft'){
    const bench = benchNear(p);
    el.innerHTML = close + `<h2>제작 ${bench ? '<span style="color:#7ad04a">· 제작대 사용 중</span>' : '<span class="muted">· 제작대 없음 (기본 제작만 가능)</span>'}</h2>
      <table>${RECIPES.map((r, i) => { const lock = r.lv && p.lvl < r.lv, nb = r.bench && !bench, have = r.weapon != null && p.wh[r.weapon], ok = !lock && !nb && !have && hasCost(p, r.cost) && !(r.armor != null && p.armor >= r.armor);
        return `<tr><td><b>${r.n}</b>${r.bench ? ' <span class="muted">[제작대]</span>' : ''}<br><span class="muted">${costTxt(r.cost)}${lock ? ' · Lv ' + r.lv + ' 필요' : ''}</span></td><td><button class="pbtn ${ok ? '' : 'dis'}" data-craft="${i}">${have ? '보유' : '제작'}</button></td></tr>`; }).join('')}</table>
      <h2 style="margin-top:10px">무기 강화 <span class="muted">(제작대, 단계마다 피해 +15%, 탄창 +15%)</span></h2>
      <table>${W.map((w, i) => { if (!p.wh[i]) return ''; const l = p.wl[i], c = upCost(l), ok = bench && l < 5 && hasCost(p, c);
        return `<tr><td><b>${w.name} +${l}</b><br><span class="muted">${l >= 5 ? '최대 강화' : costTxt(c)}</span></td><td><button class="pbtn ${ok ? '' : 'dis'}" data-up="${i}">강화</button></td></tr>`; }).join('')}</table>`;
  } else if (panelOpen === 'chest') renderChest();
}
function openChest(s){ toggleBuild(false); panelOpen = 'chest'; chestOpen = s.key; $('panel').style.display = 'block'; renderChest(); }
function renderChest(){
  const s = G.structs.get(chestOpen); if (!s){ closePanel(); return; }
  const p = G.me, ci = s.data.inv || {};
  $('panel').innerHTML = '<button class="x" data-close>닫기 ✕</button><h2>보관함</h2><p><button class="pbtn" data-putall>자원 모두 넣기</button> <span class="muted">(나무·돌·고철·천·부품·씨앗)</span></p><table>'
    + INV_KEYS.map(k => `<tr><td>${INAME[k]}</td><td>내 가방 <b>${p.inv[k]}</b></td><td><button class="pbtn ${p.inv[k] ? '' : 'dis'}" data-put="${k}">넣기 →</button></td><td>보관 <b>${ci[k] || 0}</b></td><td><button class="pbtn ${ci[k] ? '' : 'dis'}" data-take="${k}">← 빼기</button></td></tr>`).join('') + '</table>';
}
function chestPut(items){
  const s = G.structs.get(chestOpen); if (!s) return; const p = G.me, real = {};
  for (const k in items){ const n = Math.min(items[k], p.inv[k]); if (n > 0){ p.inv[k] -= n; real[k] = n; } }
  if (!Object.keys(real).length) return;
  if (auth()){ applySAct(p.id, s.key, 'put', {items: real}); renderChest(); }
  else { for (const k in real) s.data.inv[k] = (s.data.inv[k] || 0) + real[k]; renderChest(); NET.toHost({t:'sact', key: s.key, op: 'put', items: real}); }
  sfx('pickup');
}
$('panel').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; e.stopPropagation();
  if (t.dataset.close != null) closePanel();
  else if (t.dataset.skill) addSkill(t.dataset.skill);
  else if (t.dataset.craft) craft(+t.dataset.craft);
  else if (t.dataset.up) upgradeWeapon(+t.dataset.up);
  else if (t.dataset.put){ const k = t.dataset.put; chestPut({[k]: G.me.inv[k]}); }
  else if (t.dataset.putall != null){ const o = {}; for (const k of ['wood', 'stone', 'scrap', 'cloth', 'parts', 'seed']) o[k] = G.me.inv[k]; chestPut(o); }
  else if (t.dataset.take){ const s = G.structs.get(chestOpen); if (s){ const k = t.dataset.take, n = s.data.inv[k] || 0; if (n > 0){ if (!auth()) s.data.inv[k] = 0; hostDo('sact', {key: s.key, op: 'take', item: k, n}); setTimeout(renderChest, 50); } } }
});
function toggleMap(){ mapOpen = !mapOpen; $('mapWrap').style.display = mapOpen ? 'flex' : 'none'; if (mapOpen) drawBigMap(); }
$('mapWrap').addEventListener('click', toggleMap);
$('mmWrap').addEventListener('click', toggleMap);

// ---------- 채팅 ----------
const chatOpen = () => $('chat').style.display === 'block';
function openChat(){ if (G.role === 'solo') return; $('chat').style.display = 'block'; $('chatIn').value = ''; setTimeout(() => $('chatIn').focus(), 0); }
$('chatIn').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter'){ const s = $('chatIn').value.trim(); if (s){ if (G.role === 'host'){ const msg = G.me.name + ': ' + s; log(msg, '#fff'); NET.broadcast({t:'msg', s: msg, c: '#fff'}); } else NET.toHost({t:'chat', s}); } $('chat').style.display = 'none'; $('chatIn').blur(); }
  if (e.key === 'Escape'){ $('chat').style.display = 'none'; $('chatIn').blur(); }
});

// ---------- 입력 ----------
const CODEMAP = {KeyE:'e', KeyR:'r', KeyQ:'q', KeyF:'f', KeyG:'g', KeyH:'h', KeyB:'b', KeyI:'i', KeyK:'k', KeyM:'m', KeyN:'n', KeyP:'p', KeyT:'t', KeyX:'x', KeyW:'w', KeyA:'a', KeyS:'s', KeyD:'d'};
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  let k = e.key.toLowerCase(); if (CODEMAP[e.code]) k = CODEMAP[e.code];
  if (e.code === 'Tab') k = 'k';
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k) || e.code === 'Tab') e.preventDefault();
  if (!keys[k]) onPress(k);
  keys[k] = true;
});
addEventListener('keyup', e => { let k = e.key.toLowerCase(); if (CODEMAP[e.code]) k = CODEMAP[e.code]; keys[k] = false; if (e.key === 'Shift') keys.shift = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('mousedown', e => {
  initAudio(); if (G.mode !== 'play') return;
  if (panelOpen){ closePanel(); return; }
  if (buildMode){ if (e.button === 2){ const [x, y] = buildTarget(); tryDemolish(x, y); } else buildClick(); return; }
  if (e.button === 0) mouse.down = true;
});
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  if (G.mode !== 'play') return; e.preventDefault();
  if (buildMode){ const i = BUILD_ORDER.indexOf(buildSel); buildSel = BUILD_ORDER[(i + (e.deltaY > 0 ? 1 : -1) + BUILD_ORDER.length) % BUILD_ORDER.length]; demolish = false; renderBuildBar(true); }
  else cycleWeapon(e.deltaY > 0 ? 1 : -1);
}, {passive: false});
function onPress(k){
  initAudio();
  if (G.mode === 'pause'){ if (k === 'p' || k === 'escape') resume(); return; }
  if (G.mode !== 'play') return;
  if (k === 'escape'){ if (panelOpen) closePanel(); else if (buildMode) toggleBuild(false); else if (mapOpen) toggleMap(); else pauseMenu(); return; }
  if (G.me.dead && !'pm'.includes(k)) return;
  if (buildMode && k >= '0' && k <= '9'){ const i = k === '0' ? 9 : +k - 1; if (BUILD_ORDER[i]){ buildSel = BUILD_ORDER[i]; demolish = false; renderBuildBar(true); } return; }
  if (k >= '1' && k <= '7') selectWeapon(+k - 1);
  else if (k === 'q') cycleWeapon(1);
  else if (k === 'r') startReload();
  else if (k === 'e') interact();
  else if (k === 'f') useItem('eat');
  else if (k === 'g') useItem('drink');
  else if (k === 'h') useItem('heal');
  else if (k === 'b') toggleBuild();
  else if (k === 'x' && buildMode){ demolish = !demolish; renderBuildBar(true); }
  else if (k === 'i') openPanel('craft');
  else if (k === 'k') openPanel('char');
  else if (k === 'm') toggleMap();
  else if (k === 't' || k === 'enter') openChat();
  else if (k === 'p') pauseMenu();
  else if (k === 'n'){ muted = !muted; log(muted ? '소리 끔' : '소리 켬', '#aaa'); }
}
document.querySelectorAll('#inv button[data-a]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); useItem(b.dataset.a); }));
document.querySelectorAll('#inv button[data-p]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openPanel(b.dataset.p); }));
$('hotbar').addEventListener('click', e => { const s = e.target.closest('.slot'); if (s && G.mode === 'play') selectWeapon(+s.dataset.w); });
$('buildRow').addEventListener('click', e => { const b = e.target.closest('.bi'); if (!b) return; if (b.dataset.k === '_demo') demolish = !demolish; else { buildSel = b.dataset.k; demolish = false; } renderBuildBar(true); });
$('invToggle').addEventListener('click', () => $('inv').classList.toggle('open'));

// 터치 (트윈 스틱)
function stickVec(t){ const dx = t.x - t.ox, dy = t.y - t.oy, m = Math.hypot(dx, dy), k = Math.min(1, m / 40); return {x: m ? dx / m * k : 0, y: m ? dy / m * k : 0, m: k}; }
function showStick(el, t){ el.style.display = t ? 'block' : 'none'; if (!t) return; el.style.left = t.ox + 'px'; el.style.top = t.oy + 'px'; const v = stickVec(t); el.firstChild.style.transform = `translate(${v.x * 30}px,${v.y * 30}px)`; }
function enableTouch(){ if (touchMode) return; touchMode = true; $('touch').style.display = 'block'; cv.style.cursor = 'default'; }
cv.addEventListener('touchstart', e => {
  e.preventDefault(); initAudio(); enableTouch();
  if (panelOpen){ closePanel(); return; }
  for (const t of e.changedTouches){
    const o = {id: t.identifier, ox: t.clientX, oy: t.clientY, x: t.clientX, y: t.clientY};
    if (t.clientX < innerWidth / 2){ if (!touch.move) touch.move = o; }
    else if (buildMode && G.mode === 'play'){ lastTap = [Math.floor((t.clientX / SCALE + cam.x) / TS), Math.floor((t.clientY / SCALE + cam.y) / TS)]; buildClick(); }
    else if (!touch.aim) touch.aim = o;
  }
  showStick($('stickL'), touch.move); showStick($('stickR'), touch.aim);
}, {passive: false});
cv.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) for (const s of [touch.move, touch.aim]) if (s && s.id === t.identifier){ s.x = t.clientX; s.y = t.clientY; }
  showStick($('stickL'), touch.move); showStick($('stickR'), touch.aim);
}, {passive: false});
const endTouch = e => { for (const t of e.changedTouches){ if (touch.move && touch.move.id === t.identifier) touch.move = null; if (touch.aim && touch.aim.id === t.identifier) touch.aim = null; } showStick($('stickL'), touch.move); showStick($('stickR'), touch.aim); };
cv.addEventListener('touchend', endTouch); cv.addEventListener('touchcancel', endTouch);
document.querySelectorAll('#touch .tb').forEach(b => b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); onPress(b.dataset.k); }, {passive: false}));

// ---------- 오버레이 화면 ----------
function overlay(html){ $('overlay').style.display = 'flex'; $('ovBox').innerHTML = html; }
function hideOverlay(){ $('overlay').style.display = 'none'; }
function showMessage(title, body){
  G.mode = 'menu';
  overlay(`<h1 style="font-size:28px">${title}</h1><div class="sub">${body}</div><button class="btn" id="okBtn">타이틀로</button>`);
  $('okBtn').onclick = titleScreen;
}
function titleScreen(){
  G.mode = 'menu'; closePanel(); toggleBuild(false);
  const save = loadSave();
  overlay(`<h1>LAST DAYS</h1><div class="sub">끝없는 폐허의 세계. 직업을 골라 성장하고, 기지를 세우고, 친구와 함께 살아남아라.</div>
    ${save ? `<button class="btn" id="contBtn">이어하기 · DAY ${save.day} · Lv ${save.me ? save.me.lvl : 1}</button><br>` : ''}
    <button class="btn ${save ? 'alt' : ''}" id="newBtn">새 세계 만들기</button>
    <button class="btn alt" id="joinBtn">친구 방에 참가</button>
    <table>
     <tr><td>WASD · Shift</td><td>이동 · 달리기</td></tr><tr><td>마우스</td><td>조준 · 클릭 공격</td></tr>
     <tr><td>1~7 · Q · R</td><td>무기 · 교체 · 재장전</td></tr><tr><td>E</td><td>상자·차량 뒤지기, 시설 사용</td></tr>
     <tr><td>B · I · K · M</td><td>건설 · 제작 · 캐릭터 · 지도</td></tr><tr><td>F · G · H</td><td>먹기 · 마시기 · 치료</td></tr>
     <tr><td>T · P · N</td><td>채팅 · 메뉴(멀티 초대) · 소리</td></tr>
    </table>`);
  if (save) $('contBtn').onclick = () => startSolo(save);
  $('newBtn').onclick = () => setupScreen(save ? '⚠ 새 세계를 만들면 기존 세계 저장이 덮어써집니다' : '', () => startSolo(null));
  $('joinBtn').onclick = () => joinScreen('');
}
function setupScreen(warn, onGo, goLabel){
  overlay(`<h1 style="font-size:28px">생존자 만들기</h1>${warn ? `<div class="sub" style="color:#ff9a6a">${warn}</div>` : ''}
    <div>이름 <input type="text" id="nameIn" maxlength="12" value="${esc(setup.name)}"></div>
    <div class="colors" id="colors">${JACKETS.map((c, i) => `<span style="background:${c}" data-c="${i}" class="${i === setup.jacket ? 'sel' : ''}"></span>`).join('')}</div>
    <div class="jobs" id="jobs">${Object.entries(JOBS).map(([k, j]) => `<div class="job ${k === setup.job ? 'sel' : ''}" data-j="${k}"><b>${j.name}</b>${j.desc}</div>`).join('')}</div>
    <button class="btn" id="goBtn">${goLabel || '생존 시작'}</button> <button class="btn alt" id="backBtn">뒤로</button>`);
  $('jobs').onclick = e => { const j = e.target.closest('.job'); if (!j) return; setup.job = j.dataset.j; document.querySelectorAll('.job').forEach(x => x.classList.toggle('sel', x === j)); };
  $('colors').onclick = e => { const c = e.target.closest('span'); if (!c) return; setup.jacket = +c.dataset.c; document.querySelectorAll('#colors span').forEach(x => x.classList.toggle('sel', x === c)); };
  $('goBtn').onclick = () => { setup.name = ($('nameIn').value.trim() || setup.name).slice(0, 12); initAudio(); onGo(); };
  $('backBtn').onclick = titleScreen;
}
function startSolo(save){
  NET.leave(); G.role = 'solo';
  G.zombies = []; G.items = []; G.bullets = []; G.parts = []; G.flames = []; G.players = new Map();
  if (save){
    applyWorldData(save);
    G.me = loadPlayer('me', save.me || {});
    for (const [x0, y0, type, n, inv] of save.items || []){ const [x, y] = freeSpot(x0, y0); G.items.push({id: newId(), x, y, type, n, inv: inv || undefined, bob: Math.random() * 6}); }
  } else {
    resetWorld((Math.random() * 2147483647) | 0); G.day = 1; G.tod = 0.06; G.nextId = 1;
    G.me = newPlayer('me', setup.name, setup.job, setup.jacket);
  }
  G.players.set(G.me.id, G.me);
  if (solidAt(Math.floor(G.me.x / TS), Math.floor(G.me.y / TS), false)){ G.me.x = SPAWN_PX.x; G.me.y = SPAWN_PX.y; }
  for (let k = 0; k < 20; k++) spawnNear(G.me, 320, 900, false);
  beginPlay(save ? '세계를 불러왔다. DAY ' + G.day : '은신처 주변 상자부터 뒤져보자 [E]. 레벨업하면 건설·제작이 해금된다');
  saveGame();
}
function beginPlay(msg){
  G.mode = 'play'; wasNight = isNight(); hideOverlay(); $('log').innerHTML = ''; logEls = [];
  cam.x = G.me.x - VW / 2; cam.y = G.me.y - VH / 2; flowT = 0; spawnT = 2; lastT = performance.now();
  updateHotbar(true); updateHUD(); drawMinimap();
  banner('DAY ' + G.day, '#f0d890'); if (msg) log(msg, '#f0d890');
}
function pauseMenu(){
  if (G.mode !== 'play') return; G.mode = G.role === 'solo' ? 'pause' : 'play'; mouse.down = false; saveGame();
  overlay(`<h1 style="font-size:30px">메뉴</h1><div class="sub">DAY ${G.day} · ${clockStr()} · Lv ${G.me.lvl} · 처치 ${G.me.kills}${G.role !== 'solo' ? '<br>멀티플레이 중에는 게임이 멈추지 않습니다' : ''}</div>
    <button class="btn" id="resBtn">계속하기</button><br>
    ${G.role === 'solo' ? '<button class="btn alt" id="hostBtn">친구 초대하기 (멀티플레이)</button><br>' : ''}
    ${G.role === 'host' ? '<button class="btn alt" id="hostBtn">초대 링크 · QR 다시 보기</button><br>' : ''}
    <button class="btn alt" id="saveBtn">${G.role === 'guest' ? '캐릭터 저장' : '저장하기'}</button>
    <button class="btn alt" id="titleBtn">${G.role === 'solo' ? '타이틀로' : '나가기'}</button>`);
  $('resBtn').onclick = resume;
  if ($('hostBtn')) $('hostBtn').onclick = hostScreen;
  $('saveBtn').onclick = () => { saveGame(); $('saveBtn').textContent = '저장됨 ✓'; };
  $('titleBtn').onclick = () => { saveGame(); NET.leave(); G.role = 'solo'; titleScreen(); };
}
function resume(){ if (G.mode === 'pause' || G.mode === 'play'){ G.mode = 'play'; hideOverlay(); lastT = performance.now(); } }

// ---------- 멀티플레이: 호스트 ----------
let hostTab = 'room';
async function hostScreen(){
  overlay(`<h1 style="font-size:28px">친구 초대</h1>
    <div class="tabs"><button id="tRoom" class="${hostTab === 'room' ? 'on' : ''}">링크 · QR (추천)</button><button id="tRtc" class="${hostTab === 'rtc' ? 'on' : ''}">직접 P2P 코드</button></div>
    <div id="hostBody"><div class="sub">준비 중…</div></div><button class="btn" id="resBtn">게임으로</button>`);
  $('resBtn').onclick = resume;
  $('tRoom').onclick = () => { hostTab = 'room'; hostScreen(); };
  $('tRtc').onclick = () => { hostTab = 'rtc'; hostScreen(); };
  const body = $('hostBody');
  if (hostTab === 'room'){
    if (NET.mode === 'rtc' && NET.kind !== 'peer'){ body.innerHTML = '<div class="sub">이미 P2P 코드 방식으로 호스팅 중입니다. 같은 방식으로 더 초대하세요.</div>'; return; }
    if (NET.mode !== 'room' && NET.kind !== 'peer'){
      body.innerHTML = '<div class="sub">방을 여는 중…</div>';
      const room = await NET.getRoom();
      try {
        if (room){ await NET.hostRoom(); }
        else { if (NET.mode === 'rtc') throw new Error('이미 코드 방식으로 호스팅 중입니다'); await NET.hostPeer(); }
        G.mode = 'play'; log('방을 열었다: ' + NET.code, '#8f8');
      } catch (e){ body.innerHTML = `<div class="sub">방을 열지 못했습니다: ${esc(e.message || e.type || e)}<br>인터넷 연결을 확인하거나 <b>직접 P2P 코드</b> 탭을 쓰세요.</div>`; return; }
    }
    const link = inviteLink();
    body.innerHTML = `<div class="sub">친구가 이 링크를 열거나 QR을 찍으면 <b>자동으로 이 세계에 들어옵니다.</b></div>
      <div class="code">${esc(NET.code)}</div><canvas class="qr" id="qrC"></canvas>
      <input type="text" id="linkIn" readonly value="${esc(link)}" style="width:100%;font-size:12px"><br>
      <button class="btn" id="copyBtn">링크 복사</button>
      <div class="sub" style="font-size:11px">${NET.mode === 'room' ? '※ 친구는 Claude에 로그인하고, 이 아티팩트에 <b>참여자(Contributor) 이상</b>으로 초대되어 있어야 합니다.' : '※ 이 창(호스트)을 켜 둔 동안만 접속할 수 있습니다. 로그인·설치 필요 없음.'}</div>`;
    drawQR($('qrC'), link);
    $('copyBtn').onclick = () => copyText(link, $('copyBtn'));
  } else {
    if (NET.mode === 'room' || NET.kind === 'peer'){ body.innerHTML = '<div class="sub">이미 링크 방식으로 호스팅 중입니다.</div>'; return; }
    body.innerHTML = `<div class="sub">① 초대 코드를 만들어 친구에게 보내고 ② 친구가 보내준 응답 코드를 붙여넣으면 연결됩니다. 친구 한 명마다 반복하세요.<br><span style="font-size:11px">서버 없이 브라우저끼리 직접 연결합니다. 이 게임 파일을 직접 열었을 때 동작하며, 일부 회사·학교망에선 막힐 수 있습니다.</span></div>
      <button class="btn" id="mkInv">① 초대 코드 만들기</button><div id="invOut"></div>
      <textarea id="ansIn" placeholder="② 친구의 응답 코드를 여기에 붙여넣기"></textarea><button class="btn alt" id="ansBtn">연결</button><div id="rtcMsg" class="sub"></div>`;
    $('mkInv').onclick = async () => {
      $('invOut').innerHTML = '<div class="sub">코드 생성 중…</div>';
      try {
        const code = await NET.createInvite();
        const link = /^https?:/.test(location.protocol) ? location.href.split('#')[0] + '#rtc-' + code : null;
        $('invOut').innerHTML = `<textarea readonly id="invTa">${esc(code)}</textarea><button class="btn" id="cpInv">코드 복사</button>${link ? `<button class="btn alt" id="cpLink">초대 링크 복사</button><canvas class="qr" id="qrR"></canvas>` : ''}`;
        $('cpInv').onclick = () => copyText(code, $('cpInv'));
        if (link){ $('cpLink').onclick = () => copyText(link, $('cpLink')); if (!drawQR($('qrR'), link)) $('qrR').remove(); }
      } catch (e){ $('invOut').innerHTML = `<div class="sub" style="color:#ff9a6a">P2P를 쓸 수 없습니다: ${esc(e.message || e)}<br>Claude 아티팩트 안에서는 WebRTC가 막혀 있습니다 — <b>링크 · QR</b> 탭을 쓰세요.</div>`; }
    };
    $('ansBtn').onclick = async () => {
      try { await NET.acceptAnswer($('ansIn').value); G.mode = 'play'; $('rtcMsg').textContent = '연결 중… 잠시 후 친구가 들어옵니다. 다음 친구를 초대하려면 ①부터 반복하세요.'; }
      catch (e){ $('rtcMsg').textContent = '실패: ' + (e.message || e); }
    };
  }
}
async function copyText(text, btn){
  try { await navigator.clipboard.writeText(text); btn.textContent = '복사됨 ✓'; }
  catch (e){ const el = document.querySelector('#linkIn, #invTa'); if (el){ el.select(); } btn.textContent = '길게 눌러 직접 복사하세요'; }
}

// ---------- 멀티플레이: 참가 ----------
function makeGuestPlayer(){
  const c = loadChar();
  const p = c ? loadPlayer('guest', c) : newPlayer('guest', setup.name, setup.job, setup.jacket);
  if (!c){ p.name = setup.name; } p.dead = false; if (p.hp <= 0) p.hp = maxHp(p) * 0.6;
  return p;
}
function joinScreen(code){
  overlay(`<h1 style="font-size:28px">친구 방에 참가</h1>
    <div class="tabs"><button id="jRoom" class="on">방 코드 / 링크</button><button id="jRtc">P2P 초대 코드</button></div>
    <div id="joinBody"></div><button class="btn alt" id="backBtn">뒤로</button>`);
  $('backBtn').onclick = titleScreen;
  const room = () => {
    $('jRoom').className = 'on'; $('jRtc').className = '';
    $('joinBody').innerHTML = `<div class="sub">친구가 보낸 링크를 열면 자동으로 들어갑니다. 또는 방 코드를 입력하세요.</div>
      <input type="text" id="codeIn" maxlength="8" placeholder="방 코드" value="${esc(code)}" style="text-transform:lowercase;width:160px;text-align:center"><br>
      <button class="btn" id="goJoin">참가</button><div class="sub" style="font-size:11px">${loadChar() ? '저장된 캐릭터로 참가합니다.' : ''} <a href="#" id="chg" style="color:#7ad0ff">캐릭터 설정</a></div>`;
    $('goJoin').onclick = () => { const c = $('codeIn').value.trim().toLowerCase(); if (/^[a-z0-9]{4,8}$/.test(c)) joinRoomFlow(c); else $('codeIn').style.borderColor = '#e05040'; };
    $('chg').onclick = e => { e.preventDefault(); setupScreen('', () => { saveCharSetup(); joinScreen(code); }, '저장'); };
  };
  const rtc = () => {
    $('jRtc').className = 'on'; $('jRoom').className = '';
    $('joinBody').innerHTML = `<div class="sub">① 친구의 초대 코드를 붙여넣고 ② 나오는 응답 코드를 친구에게 보내세요.</div>
      <textarea id="offIn" placeholder="초대 코드 붙여넣기"></textarea><button class="btn" id="mkAns">응답 코드 만들기</button><div id="ansOut"></div>`;
    $('mkAns').onclick = () => rtcAnswerFlow($('offIn').value);
  };
  $('jRoom').onclick = room; $('jRtc').onclick = rtc; room();
}
function saveCharSetup(){
  const c = loadChar();
  try { if (c){ c.name = setup.name; c.jacket = setup.jacket; localStorage.setItem(CHAR_KEY, JSON.stringify(c)); } else localStorage.setItem(CHAR_KEY, JSON.stringify(serPlayer(newPlayer('x', setup.name, setup.job, setup.jacket)))); } catch (e){}
}
async function joinRoomFlow(code, viaPeer){
  overlay(`<h1 style="font-size:28px">접속 중…</h1><div class="sub">방 <b>${esc(code)}</b> 에 연결하고 있습니다.</div><button class="btn alt" id="cancel">취소</button>`);
  $('cancel').onclick = () => { NET.leave(); G.role = 'solo'; titleScreen(); };
  G.me = makeGuestPlayer(); G.players = new Map([[G.me.id, G.me]]); G.zombies = []; G.items = []; G.bullets = []; G.parts = []; G.flames = [];
  try { if (viaPeer || !(await NET.getRoom())) await NET.guestPeer(code); else await NET.guestRoom(code); }
  catch (e){ NET.leave(); G.role = 'solo'; showMessage('참가 실패', esc(e.message || e.type || e) + '<br>호스트가 게임을 켜 두었는지, 링크가 맞는지 확인하세요.'); return; }
  G.mode = 'joining';
  setTimeout(() => { if (G.mode === 'joining'){ NET.leave(); G.role = 'solo'; showMessage('참가 실패', '방 <b>' + esc(code) + '</b> 의 호스트가 응답하지 않습니다.<br>호스트가 게임을 켜 두었는지, 방 코드가 맞는지 확인하세요.'); } }, 20000);
}
async function rtcAnswerFlow(offer){
  const out = $('ansOut'); if (out) out.innerHTML = '<div class="sub">생성 중…</div>';
  G.me = makeGuestPlayer(); G.players = new Map([[G.me.id, G.me]]); G.zombies = []; G.items = []; G.bullets = []; G.parts = []; G.flames = [];
  try {
    const ans = await NET.answerInvite(offer);
    G.mode = 'joining';
    const html = `<div class="sub">이 응답 코드를 친구(호스트)에게 보내세요. 호스트가 붙여넣으면 자동으로 들어갑니다.</div><textarea readonly id="invTa">${esc(ans)}</textarea><button class="btn" id="cpAns">응답 코드 복사</button>`;
    if ($('ansOut')) $('ansOut').innerHTML = html; else overlay('<h1 style="font-size:26px">P2P 참가</h1>' + html + '<button class="btn alt" id="backBtn">취소</button>');
    $('cpAns').onclick = () => copyText(ans, $('cpAns'));
    if ($('backBtn')) $('backBtn').onclick = () => { NET.leave(); G.role = 'solo'; titleScreen(); };
  } catch (e){ const msg = '<div class="sub" style="color:#ff9a6a">실패: ' + esc(e.message || e) + '</div>'; if ($('ansOut')) $('ansOut').innerHTML = msg; else showMessage('P2P 참가 실패', esc(e.message || e)); }
}

// ---------- 루프 ----------
function frame(now){
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now; dt = Math.min(dt, 0.05);
  try {
    if (G.mode === 'play') update(dt);
    else if (G.mode === 'joining') NET.tick(dt);
    else if (G.mode === 'pause'){ if (G.role !== 'solo'){ G.mode = 'play'; } }
    if (G.me && (G.mode === 'play' || G.mode === 'pause')) render();
    else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b0c0a'; ctx.fillRect(0, 0, VW, VH); }
  } catch (err){ console.error('frame error', err); }
}
addEventListener('beforeunload', () => { saveGame(); if (G.role === 'host') NET.leave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });

// ---------- 시작 ----------
buildSprites();
(function boot(){
  const h = location.hash || '';
  const mp = h.match(/^#p-([a-z0-9]{4,8})$/i);
  if (mp){
    const code = mp[1].toLowerCase();
    if (loadChar()) joinRoomFlow(code, true);
    else setupScreen('친구의 세계(방 ' + esc(code) + ')에 참가합니다. 직업을 고르세요!', () => { saveCharSetup(); joinRoomFlow(code, true); }, '바로 참가');
    return;
  }
  const mj = h.match(/^#join-([a-z0-9]{4,8})$/i), mr = h.match(/^#rtc-(LD[zp][A-Za-z0-9_-]+)$/);
  if (mj){
    // 초대 링크로 들어옴 → 저장된 캐릭터가 있으면 바로 참가, 없으면 직업만 고르고 참가
    const code = mj[1].toLowerCase();
    if (loadChar()) joinRoomFlow(code);
    else setupScreen('친구의 세계(방 ' + esc(code) + ')에 참가합니다. 직업을 고르세요!', () => { saveCharSetup(); joinRoomFlow(code); }, '바로 참가');
  } else if (mr){
    if (loadChar()) rtcAnswerFlow(mr[1]);
    else setupScreen('친구의 P2P 초대로 참가합니다. 직업을 고르세요!', () => { saveCharSetup(); rtcAnswerFlow(mr[1]); }, '응답 코드 만들기');
  } else titleScreen();
})();
requestAnimationFrame(frame);

// ================= MAIN: input, loop, title & menus =================
'use strict';
G.placeDir = 0;
const input = {
  up: false, down: false, left: false, right: false,
  lmb: false, rmb: false, shoot: false,
  sx: 0, sy: 0, wx: 0, wy: 0,
  lastPlaceTile: -1,
};

function ghostSprite(type, dir) {
  switch (type) {
    case 'belt': return SPR[`belt_${dir}_0`];
    case 'inserter': return SPR.ins_base;
    case 'drill': return SPR[`drill_${dir}_0`];
    case 'furnace': return SPR.furnace_off;
    case 'chest': return SPR.chest;
    case 'asm': return SPR.asm_0;
    case 'lab': return SPR.lab_0;
    case 'turret': return SPR.turret_base;
    case 'wall': return SPR.wall_0;
  }
  return null;
}

// ---------------- placement ----------------
function tryPlace() {
  const p = G.player;
  if (G.hotbarSel < 0) return;
  const s = p.inv[G.hotbarSel];
  if (!s || !ITEMS[s.id].place) return;
  const type = ITEMS[s.id].place;
  const B = BUILDINGS[type];
  const tx = Math.floor(input.wx), ty = Math.floor(input.wy);
  const tileId = tkey(tx, ty);
  if (input.lastPlaceTile === tileId) return; // drag: once per tile
  if (!canPlaceRect(tx, ty, B.w, B.h)) return;
  if (dist2(p.x, p.y, tx + B.w / 2, ty + B.h / 2) > (REACH + 1) * (REACH + 1)) return;
  input.lastPlaceTile = tileId;
  const e = makeBuilding(type, tx, ty, G.placeDir);
  addEntity(e);
  G.buildingsBuilt++;
  s.n--;
  if (s.n <= 0) { p.inv[G.hotbarSel] = null; }
  Sound.sfx('place');
  spawnPuff(tx + B.w / 2, ty + B.h / 2);
  refreshHotbar();
}

function handleCanvasClick(ev) {
  if (G.screen !== 'play' || UI.hoverUI) return;
  const p = G.player;
  const tx = Math.floor(input.wx), ty = Math.floor(input.wy);
  const sel = G.hotbarSel >= 0 ? p.inv[G.hotbarSel] : null;
  if (sel && ITEMS[sel.id].place) { tryPlace(); return; }
  // click biter in range -> shoot
  for (const b of G.biters) {
    if (dist2(b.x, b.y, input.wx, input.wy) < 0.6) { tryShoot(p); return; }
  }
  // open machine
  const e = entAt(tx, ty);
  if (e && BUILDINGS[e.type] && e.type !== 'wall' && e.type !== 'belt') {
    if (dist2(p.x, p.y, tx + 0.5, ty + 0.5) <= (REACH + 2) * (REACH + 2)) openMachine(e);
    else toast('너무 멉니다', true);
  } else if (UI.open) closeWindow();
}

// ---------------- keyboard ----------------
const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
function initInput() {
  document.addEventListener('keydown', ev => {
    if (ev.repeat) return;
    const mv = KEYMAP[ev.code];
    if (mv) { input[mv] = true; return; }
    if (G.screen === 'title') return;
    switch (ev.code) {
      case 'KeyE': toggleInv(); break;
      case 'KeyT': toggleTech(); break;
      case 'KeyR': G.placeDir = (G.placeDir + 1) % 4; break;
      case 'KeyQ':
        if (G.cursor) { invAdd(G.cursor.id, G.cursor.n); G.cursor = null; updateCursorEl(); }
        else { G.hotbarSel = -1; refreshHotbar(); }
        break;
      case 'Space': input.shoot = true; ev.preventDefault(); break;
      case 'Escape':
        if (UI.open) closeWindow();
        else toggleMenu();
        break;
      case 'F5': ev.preventDefault(); saveGame(); break;
      default:
        if (ev.code.startsWith('Digit')) {
          const n = +ev.code.slice(5);
          selectHotbar((n + 9) % 10);
        }
    }
  });
  document.addEventListener('keyup', ev => {
    const mv = KEYMAP[ev.code];
    if (mv) input[mv] = false;
    if (ev.code === 'Space') input.shoot = false;
  });
  cv.addEventListener('mousemove', ev => {
    input.sx = ev.clientX; input.sy = ev.clientY;
  });
  cv.addEventListener('mousedown', ev => {
    Sound.ac();
    if (ev.button === 0) { input.lmb = true; input.lastPlaceTile = -1; handleCanvasClick(ev); }
    if (ev.button === 2) input.rmb = true;
  });
  document.addEventListener('mouseup', ev => {
    if (ev.button === 0) { input.lmb = false; input.lastPlaceTile = -1; }
    if (ev.button === 2) input.rmb = false;
  });
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  cv.addEventListener('wheel', ev => {
    ev.preventDefault();
    const f = ev.deltaY > 0 ? 0.87 : 1.15;
    G.cam.zoom = clamp(G.cam.zoom * f, 22, 100);
  }, { passive: false });
  window.addEventListener('blur', () => { input.up = input.down = input.left = input.right = input.lmb = input.rmb = input.shoot = false; });
}

// ---------------- menus ----------------
let menuOpen = false;
function toggleMenu() {
  menuOpen = !menuOpen;
  document.getElementById('menuOverlay').style.display = menuOpen ? 'flex' : 'none';
  if (menuOpen) syncSettingsUI();
}
function syncSettingsUI() {
  document.getElementById('optEnemies').checked = G.enemies;
  document.getElementById('optSound').checked = Sound.enabled;
  const t = document.getElementById('titleEnemies');
  if (t) t.checked = titleEnemiesOn;
}
let titleEnemiesOn = true;

function initMenus() {
  document.getElementById('btnNew').onclick = () => {
    titleEnemiesOn = document.getElementById('titleEnemies').checked;
    startNewGame(titleEnemiesOn);
  };
  document.getElementById('btnContinue').onclick = () => {
    Sound.ac();
    if (loadGame()) {
      G.screen = 'play';
      document.getElementById('titleOverlay').style.display = 'none';
      refreshHotbar(); updateCursorEl();
      toast('저장된 게임을 불러왔습니다');
    } else toast('저장 파일이 없습니다', true);
  };
  document.getElementById('btnHelp').onclick = () => {
    document.getElementById('helpOverlay').style.display = 'flex';
  };
  document.getElementById('btnHelpClose').onclick = () => {
    document.getElementById('helpOverlay').style.display = 'none';
  };
  document.getElementById('btnResume').onclick = toggleMenu;
  document.getElementById('btnSave').onclick = () => { saveGame(); };
  document.getElementById('btnMenuHelp').onclick = () => {
    document.getElementById('helpOverlay').style.display = 'flex';
  };
  document.getElementById('btnTitle').onclick = () => {
    saveGame(true);
    location.reload();
  };
  document.getElementById('optEnemies').onchange = ev => setEnemiesEnabled(ev.target.checked);
  document.getElementById('optSound').onchange = ev => { Sound.enabled = ev.target.checked; };
  document.getElementById('btnRespawn').onclick = respawn;
  document.getElementById('btnWinClose').onclick = () => {
    document.getElementById('winOverlay').style.display = 'none';
  };
  if (!hasSave()) document.getElementById('btnContinue').classList.add('disabled');
}

function startNewGame(enemiesOn) {
  Sound.ac();
  deleteSave();
  G.enemies = enemiesOn;
  G.time = 0; G.won = false;
  G.evolution = 0; G.waveTimer = 300; G.waveNum = 0; G.buildingsBuilt = 0;
  G.stats = { mined: 0, crafted: 0, kills: 0, deaths: 0 };
  G.research = { done: {}, current: null, progress: 0 };
  applyTechEffects();
  genWorld((Math.random() * 0xffffffff) >>> 0);
  if (!enemiesOn) {
    for (let i = G.ents.length - 1; i >= 0; i--)
      if (G.ents[i].type === 'nest') removeEntity(G.ents[i]);
  }
  G.player = newPlayer();
  giveStarterItems(G.player);
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  G.screen = 'play';
  document.getElementById('titleOverlay').style.display = 'none';
  buildMinimapBase();
  refreshHotbar(); updateCursorEl();
  toast(enemiesOn ? '공장을 건설하세요. 밤이 오기 전에 방어를 준비하세요!' : '평화 모드: 마음껏 공장을 지으세요!');
}

// ---------------- fixed-step update ----------------
function update(dt) {
  if (G.screen !== 'play') return;
  G.time += dt;
  G.tick++;
  G.shake = Math.max(0, G.shake - dt);
  const p = G.player;

  updatePlayer(p, dt, input);
  updateMining(p, dt, input);
  if (input.shoot) tryShoot(p);

  // camera follows player
  G.cam.x = lerp(G.cam.x, p.x, Math.min(1, dt * 8));
  G.cam.y = lerp(G.cam.y, p.y, Math.min(1, dt * 8));

  // mouse world coords
  input.wx = s2wX(input.sx); input.wy = s2wY(input.sy);

  // drag placement
  if (input.lmb && !UI.hoverUI) {
    const sel = G.hotbarSel >= 0 ? p.inv[G.hotbarSel] : null;
    if (sel && ITEMS[sel.id].place) tryPlace();
  }

  // machines
  for (const e of G.ents) {
    switch (e.type) {
      case 'drill': updateDrill(e, dt); break;
      case 'furnace': updateFurnace(e, dt); break;
      case 'asm': updateAsm(e, dt); break;
      case 'lab': updateLab(e, dt); break;
      case 'turret': updateTurret(e, dt); break;
      case 'nest': updateNest(e, dt); break;
    }
  }
  for (const e of G.ents) if (e.type === 'belt') updateBelt(e, dt);
  for (const e of G.ents) if (e.type === 'inserter') updateInserter(e, dt);

  // enemies
  if (G.enemies) {
    updateWaves(dt);
    for (const b of G.biters) updateBiter(b, dt);
  }
  updateParticles(dt);

  // alerts decay
  for (let i = G.alerts.length - 1; i >= 0; i--) {
    G.alerts[i].t -= dt;
    if (G.alerts[i].t <= 0) G.alerts.splice(i, 1);
  }

  // periodic UI refresh
  UI.refreshT -= dt;
  if (UI.refreshT <= 0) {
    UI.refreshT = 0.25;
    if (UI.open && !G.cursor) refreshOpenUI();
    updateHUD();
    updateAlertsDOM();
  }
  // autosave
  if (G.tick % 3600 === 3599) saveGame(true);
}
function updateAlertsDOM() {
  const box = document.getElementById('alertsBox');
  box.innerHTML = G.alerts.map(a => `<div class="alert">${a.text}</div>`).join('');
}

// ---------------- boot ----------------
async function boot() {
  initRender();
  await loadSprites();
  initInput();
  initUIEvents();
  initMenus();
  document.getElementById('loading').style.display = 'none';
  document.getElementById('titleOverlay').style.display = 'flex';
  // title background: generate a world to pan over
  genWorld(12345);
  buildMinimapBase();
  G.cam.x = SPAWN.x; G.cam.y = SPAWN.y;

  let last = performance.now(), acc = 0;
  function frame(now) {
    let dtms = Math.min(100, now - last);
    last = now;
    acc += dtms;
    const step = 1000 / 60;
    while (acc >= step) { update(step / 1000); acc -= step; }
    if (G.screen === 'title') {
      G.cam.x = SPAWN.x + Math.sin(now / 9000) * 30;
      G.cam.y = SPAWN.y + Math.cos(now / 13000) * 20;
      G.time = 60; // keep daylight
    }
    input.wx = s2wX(input.sx); input.wy = s2wY(input.sy);
    render(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', () => saveGame(true));
}
boot();

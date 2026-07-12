'use strict';
(() => {
  const params = new URLSearchParams(location.search);
  const TEST = params.has('test'); // 자동화 테스트: 메뉴/포인터락 생략
  const SAVE_KEY = 'craftworld.save.v2';

  const game = {
    world: null, player: null,
    mode: 'survival',  // survival | creative
    time: 0.3,         // 하루 시각 (0~1)
    tGlobal: 0,        // 누적 시간(초) — 물/구름 애니메이션
    state: 'menu',     // menu | loading | playing
    paused: false,
    uiOpen: false,
    target: null,      // 조준 중인 블록
    heldId: 0,
    swing: 0, swingTimer: 0, bobPhase: 0,
    eyeInWater: false, eyeInLava: false,
    locked: false,
    showDebug: false,
    // 서바이벌 상태
    drops: [],
    blockEnts: new Map(),
    saplings: [],
    cursorItem: null,
    craft2: new Array(4).fill(null),
    craft3: new Array(9).fill(null),
    craftResult: null,
    mining: null,
    breakHeld: false,
    deathShown: false,
  };
  let placeTimer = null, creativeBreakTimer = null;
  let genOffsets = [], genRadius = -1;
  let saveTimer = 0, fps = 0, fpsAcc = 0, fpsN = 0;
  let hurtFlash = 0;

  const canvas = document.getElementById('game');
  const $ = UI.$;

  // ===== 월드 시작/저장 =====
  function newWorld(seed, mode){
    game.world = new World(seed === undefined ? (Math.random() * 0x7fffffff) | 0 : seed);
    game.player = new Player(game.world);
    game.player.spawn();
    game.mode = mode || 'survival';
    game.time = 0.3;
    game.drops = [];
    game.blockEnts = new Map();
    game.saplings = [];
    game.cursorItem = null;
    game.mining = null;
    game.deathShown = false;
    if (game.mode === 'creative'){
      PALETTE.slice(0, 9).forEach((id, i) => { game.player.inv[i] = { id, count: 1 }; });
    }
    game.state = 'loading';
    UI.show('overlay-start', false);
    UI.show('overlay-pause', false);
    UI.show('overlay-death', false);
    UI.show('loading', true);
  }
  function saveGame(){
    if (!game.world || game.state !== 'playing') return;
    try {
      const p = game.player;
      const edits = [];
      for (const [ck, em] of game.world.edits) edits.push([ck, [...em]]);
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 2, seed: game.world.seed, time: game.time, mode: game.mode,
        pos: [p.pos.x, p.pos.y, p.pos.z], yaw: p.yaw, pitch: p.pitch, flying: p.flying,
        health: p.health, hunger: p.hunger, air: p.air, spawn: p.spawnPoint,
        inv: p.inv, sel: p.sel, edits,
        ents: [...game.blockEnts],
        saplings: game.saplings,
      }));
    } catch (e) { /* 저장 공간 부족 등은 무시 */ }
  }
  function loadGame(){
    let s;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return false; }
    if (!s || s.v !== 2 || typeof s.seed !== 'number') return false;
    newWorld(s.seed, s.mode);
    const p = game.player;
    game.time = s.time ?? 0.3;
    p.pos.x = s.pos[0]; p.pos.y = s.pos[1]; p.pos.z = s.pos[2];
    p.yaw = s.yaw; p.pitch = s.pitch; p.flying = !!s.flying;
    p.health = s.health ?? 20; p.hunger = s.hunger ?? 20; p.air = s.air ?? 10;
    if (s.spawn) p.spawnPoint = s.spawn;
    if (Array.isArray(s.inv) && s.inv.length === 36) p.inv = s.inv;
    p.sel = s.sel | 0;
    for (const [ck, arr] of s.edits || []) game.world.edits.set(ck, new Map(arr));
    for (const [k, e] of s.ents || []) game.blockEnts.set(k, e);
    game.saplings = s.saplings || [];
    return true;
  }

  // ===== 청크 스트리밍 =====
  function updateChunks(budgetMs){
    const w = game.world, p = game.player;
    const R = CFG.renderDist;
    if (genRadius !== R){ // 가까운 순서의 오프셋 목록
      genRadius = R;
      genOffsets = [];
      for (let dx = -R - 1; dx <= R + 1; dx++)
        for (let dz = -R - 1; dz <= R + 1; dz++) genOffsets.push([dx, dz]);
      genOffsets.sort((a, b) => (a[0]*a[0] + a[1]*a[1]) - (b[0]*b[0] + b[1]*b[1]));
    }
    const t0 = performance.now();
    const pcx = Math.floor(p.pos.x / CHUNK), pcz = Math.floor(p.pos.z / CHUNK);
    let allDone = true;
    for (const [dx, dz] of genOffsets){
      if (performance.now() - t0 > budgetMs){ allDone = false; break; }
      const cx = pcx + dx, cz = pcz + dz;
      const k = w.key(cx, cz);
      let ch = w.chunks.get(k);
      if (!ch){
        w.ensureChunk(cx, cz);
        allDone = false;
        continue;
      }
      const inRange = Math.abs(dx) <= R && Math.abs(dz) <= R;
      if (inRange && ch.dirty && w.neighborsReady(cx, cz)){
        Renderer.uploadChunkMesh(ch, buildChunkMesh(w, ch));
        ch.dirty = false;
        allDone = false;
      }
    }
    // 멀어진 청크 정리
    for (const [k, ch] of w.chunks){
      if (Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz)) > R + 2){
        Renderer.deleteChunkMesh(ch);
        w.chunks.delete(k);
      }
    }
    return allDone;
  }

  // ===== 블록 상호작용 =====
  function rayTarget(){
    const p = game.player, e = p.eyePos(), d = p.lookDir();
    return raycast(game.world, e.x, e.y, e.z, d.x, d.y, d.z, 5);
  }
  function creativeBreak(){
    const t = game.target;
    if (!t || game.state !== 'playing') return;
    destroyBlock(game, t.x, t.y, t.z, false);
    game.swing = 1;
  }
  function placeBlock(){
    const t = game.target, p = game.player;
    if (!t || game.state !== 'playing' || p.dead) return;
    const held = p.inv[p.sel];
    if (!held || held.id >= 100) return; // 블록만 설치 가능
    const id = held.id, def = BLOCKS[id];
    // 대상 자체가 교체 가능(풀 등)하면 그 자리에, 아니면 조준한 면 옆에
    let x = t.x, y = t.y, z = t.z;
    if (!BLOCKS[t.id].replaceable){ x += t.nx; y += t.ny; z += t.nz; }
    const cur = game.world.getBlock(x, y, z);
    if (!BLOCKS[cur].replaceable) return;
    if (y < 0 || y >= WORLD_H) return;
    const below = game.world.getBlock(x, y - 1, z);
    // 꽃/풀/묘목은 흙 위, 횃불은 단단한 블록 위
    if (def.cross && below !== B.GRASS && below !== B.DIRT && below !== B.SNOWY_GRASS) return;
    if (def.torchModel && !BLOCKS[below].solid) return;
    // 단단한 블록은 몸과 겹치면 설치 불가
    if (def.solid){
      const hf = p.half;
      if (x + 1 > p.pos.x - hf && x < p.pos.x + hf &&
          y + 1 > p.pos.y && y < p.pos.y + p.height &&
          z + 1 > p.pos.z - hf && z < p.pos.z + hf) return;
    }
    game.world.setBlock(x, y, z, id);
    if (id === B.SAPLING) game.saplings.push({ x, y, z, t: 30 + Math.random() * 30 });
    if (game.mode === 'survival') p.consumeHeld(1);
    Sound.place(def.mat);
    game.swing = 1;
    UI.refreshHotbar();
  }
  function interact(){ // 우클릭
    const t = game.target, p = game.player;
    if (!t || p.dead) return;
    const def = BLOCKS[t.id];
    if (def.interactive && !p.sneaking){
      if (t.id === B.CRAFTING_TABLE) UI.openPanel('table');
      else if (t.id === B.FURNACE || t.id === B.FURNACE_LIT)
        UI.openPanel('furnace', getBlockEnt(game, t.x, t.y, t.z, 'furnace'));
      else if (t.id === B.CHEST)
        UI.openPanel('chest', getBlockEnt(game, t.x, t.y, t.z, 'chest'));
      return;
    }
    if (tryEat(game)) return;
    placeBlock();
  }
  function pickBlock(){
    const t = game.target, p = game.player;
    if (!t) return;
    const id = t.id === B.SNOWY_GRASS ? B.GRASS : t.id === B.FURNACE_LIT ? B.FURNACE : t.id;
    if (game.mode === 'creative'){
      p.inv[p.sel] = { id, count: 1 };
    } else {
      const idx = p.inv.findIndex(s => s && s.id === id);
      if (idx < 0) return;
      if (idx < 9) p.sel = idx;
      else { const tmp = p.inv[idx]; p.inv[idx] = p.inv[p.sel]; p.inv[p.sel] = tmp; }
    }
    UI.refreshHotbar();
  }

  // ===== 메뉴/포인터락 =====
  function lockPointer(){ if (!TEST) canvas.requestPointerLock(); }
  function openPause(){
    game.paused = true;
    UI.show('overlay-pause', true);
    saveGame();
  }
  function closePause(){
    game.paused = false;
    UI.show('overlay-pause', false);
    lockPointer();
  }
  function closeUI(){
    UI.closePanel(false);
    lockPointer();
  }

  document.addEventListener('pointerlockchange', () => {
    game.locked = document.pointerLockElement === canvas;
    if (!game.locked){
      game.breakHeld = false;
      clearInterval(placeTimer); clearInterval(creativeBreakTimer);
      if (game.state === 'playing' && !game.uiOpen && !game.player.dead && !TEST) openPause();
    }
  });

  // ===== 입력 =====
  document.addEventListener('keydown', e => {
    if (game.state !== 'playing') return;
    const p = game.player;
    if (e.code === 'F3'){ e.preventDefault(); game.showDebug = !game.showDebug; UI.show('debug', game.showDebug); return; }
    if (game.uiOpen){
      if (e.code === 'KeyE' || e.code === 'Escape'){ e.preventDefault(); closeUI(); }
      return;
    }
    if (game.paused || p.dead) return;
    p.keys[e.code] = true;
    if (e.code === 'Space'){ e.preventDefault(); p.pressSpace(game.tGlobal, game.mode); }
    if (e.code === 'KeyW') p.pressW(game.tGlobal);
    if (e.code === 'KeyF' && game.mode === 'creative'){ p.flying = !p.flying; p.vel.y = 0; }
    if (e.code === 'KeyE'){ e.preventDefault(); UI.openPanel('inv'); }
    if (e.code === 'KeyQ') tossHeld(game);
    if (/^Digit[1-9]$/.test(e.code)){
      p.sel = +e.code[5] - 1;
      UI.refreshHotbar();
    }
  });
  document.addEventListener('keyup', e => {
    if (game.player) game.player.keys[e.code] = false;
  });
  window.addEventListener('blur', () => { if (game.player) game.player.keys = {}; });

  document.addEventListener('mousemove', e => {
    if (!game.locked || game.paused || game.uiOpen) return;
    const p = game.player;
    p.yaw += e.movementX * CFG.mouseSens;
    p.pitch = clamp(p.pitch - e.movementY * CFG.mouseSens, -1.55, 1.55);
  });
  canvas.addEventListener('mousedown', e => {
    if (game.state !== 'playing' || game.paused || game.uiOpen || game.player.dead) return;
    if (!game.locked && !TEST){ lockPointer(); return; }
    e.preventDefault();
    if (e.button === 0){
      if (game.mode === 'creative'){
        creativeBreak();
        clearInterval(creativeBreakTimer);
        creativeBreakTimer = setInterval(creativeBreak, 250);
      } else {
        game.breakHeld = true;
        game.swing = 1;
      }
    } else if (e.button === 1){
      pickBlock();
    } else if (e.button === 2){
      interact();
      clearInterval(placeTimer);
      placeTimer = setInterval(placeBlock, 250);
    }
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 0){
      game.breakHeld = false;
      clearInterval(creativeBreakTimer); creativeBreakTimer = null;
    }
    if (e.button === 2){ clearInterval(placeTimer); placeTimer = null; }
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('wheel', e => {
    if (game.state !== 'playing' || game.paused || game.uiOpen) return;
    const p = game.player;
    p.sel = (p.sel + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
    UI.refreshHotbar();
  }, { passive: true });

  // ===== 메뉴 버튼 =====
  function bindMenu(){
    $('btn-new').addEventListener('click', () => {
      $('new-options').classList.toggle('hidden');
    });
    $('btn-create').addEventListener('click', () => {
      Sound.unlock();
      localStorage.removeItem(SAVE_KEY);
      const mode = document.querySelector('input[name="mode"]:checked').value;
      const seedStr = $('seed-input').value.trim();
      let seed;
      if (seedStr !== ''){
        seed = 0;
        for (let i = 0; i < seedStr.length; i++) seed = (Math.imul(seed, 31) + seedStr.charCodeAt(i)) | 0;
        if (/^-?\d+$/.test(seedStr)) seed = parseInt(seedStr, 10) | 0;
      }
      newWorld(seed, mode);
    });
    $('btn-continue').addEventListener('click', () => { Sound.unlock(); if (!loadGame()) newWorld(); });
    $('btn-resume').addEventListener('click', closePause);
    $('btn-spawn').addEventListener('click', () => {
      const p = game.player, s = p.spawnPoint;
      if (s){ p.pos = { x: s.x, y: s.y, z: s.z }; p.vel = { x: 0, y: 0, z: 0 }; p.fallDist = 0; }
      closePause();
    });
    $('btn-mode').addEventListener('click', () => {
      game.mode = game.mode === 'survival' ? 'creative' : 'survival';
      if (game.mode === 'survival') game.player.flying = false;
      $('btn-mode').textContent = '모드 전환 (현재: ' + (game.mode === 'survival' ? '서바이벌' : '크리에이티브') + ')';
      UI.refreshHotbar();
    });
    $('btn-reset').addEventListener('click', () => {
      if (confirm('현재 월드를 버리고 타이틀로 돌아갈까요?')){
        localStorage.removeItem(SAVE_KEY);
        location.reload();
      }
    });
    $('btn-respawn').addEventListener('click', () => {
      game.player.respawn();
      game.deathShown = false;
      UI.show('overlay-death', false);
      lockPointer();
    });
    $('opt-dist').addEventListener('change', e => { CFG.renderDist = +e.target.value; });
    $('opt-sound').addEventListener('change', e => { CFG.sound = e.target.checked; });
    $('opt-sens').addEventListener('input', e => { CFG.mouseSens = 0.0024 * (+e.target.value / 100); });
    if (!localStorage.getItem(SAVE_KEY)) $('btn-continue').classList.add('hidden');
  }

  // ===== 메인 루프 =====
  let last = performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    fpsAcc += dt; fpsN++;
    if (fpsAcc >= 0.5){ fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }

    if (game.state === 'menu') return;

    if (game.state === 'loading'){
      const done = updateChunks(24);
      const pcx = Math.floor(game.player.pos.x / CHUNK), pcz = Math.floor(game.player.pos.z / CHUNK);
      const ready = game.world.chunks.has(game.world.key(pcx, pcz)) &&
        !game.world.chunks.get(game.world.key(pcx, pcz)).dirty;
      if (done || ready){
        game.player.snapToGround();
        if (!game.player.spawnPoint)
          game.player.spawnPoint = { x: game.player.pos.x, y: game.player.pos.y, z: game.player.pos.z };
        game.state = 'playing';
        UI.show('loading', false);
        UI.refreshHotbar();
        lockPointer();
      }
      return;
    }

    // 플레이 중
    const p = game.player;
    const active = !game.paused && !game.uiOpen && !p.dead;
    const prevHealth = p.health;
    if (active){
      game.tGlobal += dt;
      game.time = (game.time + dt / DAY_LEN) % 1;
      // 물리 서브스텝 (프레임 드랍 시 안정성)
      let rem = dt;
      while (rem > 0){
        const step = Math.min(rem, 1 / 60);
        p.tick(step, game.tGlobal, game.mode);
        rem -= step;
      }
      game.swing = Math.max(0, game.swing - dt * 3.5);
      game.target = rayTarget();
      updateMining(game, dt);
      Renderer.updateParticles(dt, game.world);
    }
    // 시간이 흐르는 시스템 (UI가 열려 있어도 진행)
    if (!game.paused && !p.dead){
      updateDrops(game, dt);
      tickBlockEnts(game, dt);
      tickSaplings(game, dt);
    }
    if (p.health < prevHealth) hurtFlash = 0.35;
    hurtFlash = Math.max(0, hurtFlash - dt);
    $('hurt').style.opacity = hurtFlash > 0 ? (hurtFlash * 1.4).toFixed(2) : 0;

    // 사망 처리
    if (p.dead && !game.deathShown){
      game.deathShown = true;
      game.breakHeld = false;
      dropAllInventory(game);
      UI.closePanel(false);
      UI.show('overlay-death', true);
      if (document.pointerLockElement) document.exitPointerLock();
      saveGame();
    }

    const held = p.inv[p.sel];
    game.heldId = held ? held.id : 0;
    game.bobPhase = p.bobPhase;
    game.eyeInWater = p.eyeInWater;
    game.eyeInLava = p.eyeInLava;
    $('underwater').classList.toggle('hidden', !p.eyeInWater);
    $('inlava').classList.toggle('hidden', !p.eyeInLava);

    updateChunks(active ? 6 : 10);
    Renderer.render(game);
    UI.updateHUD();
    if (game.uiOpen) UI.refreshPanels();

    if (game.showDebug){
      const pos = p.pos;
      const dirs = ['남(+Z)', '서(-X)', '북(-Z)', '동(+X)'];
      const dir = dirs[Math.round(((p.yaw % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 2)) % 4];
      UI.setDebug(
        `FPS ${fps} | 시드 ${game.world.seed} | ${game.mode}\n` +
        `XYZ ${pos.x.toFixed(1)} / ${pos.y.toFixed(1)} / ${pos.z.toFixed(1)} | ${dir}\n` +
        `청크 ${Renderer.stats.chunks}/${game.world.chunks.size} | 정점 ${(Renderer.stats.verts / 1000).toFixed(0)}k | 드롭 ${game.drops.length}\n` +
        `시각 ${(game.time * 24).toFixed(1)}시 | ${p.flying ? '비행' : p.onGround ? '지상' : '공중'}`
      );
    }

    saveTimer += dt;
    if (saveTimer > 20){ saveTimer = 0; saveGame(); }
  }

  // ===== 부팅 =====
  buildAtlas();
  Renderer.init(canvas);
  UI.init(game);
  bindMenu();
  window.addEventListener('beforeunload', saveGame);
  if (TEST){
    const mode = params.get('mode') || 'creative';
    newWorld(params.get('seed') ? +params.get('seed') : 12345, mode);
    window.__game = game;
    window.__api = {
      placeBlock, interact, rayTarget, updateChunks, creativeBreak,
      destroyBlock: (x, y, z) => destroyBlock(game, x, y, z, true),
      give: (id, n) => { game.player.addItem(id, n || 1); UI.refreshHotbar(); },
      openPanel: UI.openPanel, saveGame, loadGame,
    };
  }
  requestAnimationFrame(frame);
})();

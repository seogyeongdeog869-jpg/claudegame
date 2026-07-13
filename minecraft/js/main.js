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
    chatOpen: false,
    target: null,      // 조준 중인 블록
    heldId: 0,
    swing: 0, swingTimer: 0, bobPhase: 0,
    eyeInWater: false, eyeInLava: false,
    locked: false,
    showDebug: false,
    // 서바이벌/월드 상태
    drops: [], tnts: [], crops: [], saplings: [], mobs: [],
    dims: null, baseSeed: 0, dragonDefeated: false, spawnDragon: false,
    blockEnts: new Map(),
    remotePlayers: new Map(),
    cursorItem: null,
    craft2: new Array(4).fill(null),
    craft3: new Array(9).fill(null),
    craftResult: null,
    mining: null,
    breakHeld: false,
    deathShown: false,
    suppressNet: false,
    openEntKey: null,
  };
  let placeTimer = null, creativeBreakTimer = null;
  let genOffsets = [], genRadius = -1;
  let saveTimer = 0, fps = 0, fpsAcc = 0, fpsN = 0;
  let hurtFlash = 0;

  const canvas = document.getElementById('game');
  const $ = UI.$;

  // ===== 월드 시작/저장 =====
  function newWorld(seed, mode){
    game.baseSeed = seed === undefined ? (Math.random() * 0x7fffffff) | 0 : seed;
    game.world = new World(game.baseSeed);
    game.dims = { 0: game.world };
    game.dimReturn = {};
    game.dragonDefeated = false;
    game.world.onBlockChange = (x, y, z, id) => { if (!game.suppressNet) Net.queueBlock(x, y, z, id, 0); };
    game.mobs = [];
    game.player = new Player(game.world);
    game.player.spawn();
    game.mode = mode || 'survival';
    game.time = 0.3;
    game.drops = []; game.tnts = []; game.crops = []; game.saplings = [];
    game.blockEnts = new Map();
    game.remotePlayers.clear();
    game.cursorItem = null;
    game.mining = null;
    game.deathShown = false;
    LIQ.clear();
    if (game.mode === 'creative'){
      PALETTE.slice(0, 9).forEach((id, i) => { game.player.inv[i] = { id, count: 1 }; });
    }
    game.state = 'loading';
    UI.show('overlay-start', false);
    UI.show('overlay-pause', false);
    UI.show('overlay-death', false);
    UI.show('loading', true);
  }
  // 멀티플레이 게스트: 호스트가 보낸 월드로 시작
  game.applyInit = m => {
    newWorld(m.seed, m.mode);
    game.time = m.time;
    for (const [ck, arr] of m.edits || []) game.world.edits.set(ck, new Map(arr));
    for (const d of [1, 2]) if (m.dimEdits && m.dimEdits[d]){
      const w = getDimWorld(game, d);
      for (const [ck, arr] of m.dimEdits[d]) w.edits.set(ck, new Map(arr));
    }
    for (const [k, e] of m.ents || []) game.blockEnts.set(k, e);
    UI.show('overlay-mp', false);
  };
  function saveGame(){
    if (!game.world || game.state !== 'playing' || Net.isGuest()) return;
    try {
      const p = game.player;
      const edits = [];
      for (const [ck, em] of game.dims[0].edits) edits.push([ck, [...em]]); // 항상 오버월드
      const dimEdits = {};
      for (const d of [1, 2]) if (game.dims[d]){
        const arr = [];
        for (const [ck, em] of game.dims[d].edits) arr.push([ck, [...em]]);
        dimEdits[d] = arr;
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 2, seed: game.baseSeed, time: game.time, mode: game.mode,
        dim: game.world.dim, dimEdits, dragon: game.dragonDefeated,
        pos: [p.pos.x, p.pos.y, p.pos.z], yaw: p.yaw, pitch: p.pitch, flying: p.flying,
        health: p.health, hunger: p.hunger, air: p.air, spawn: p.spawnPoint,
        inv: p.inv, sel: p.sel, edits,
        ents: [...game.blockEnts],
        saplings: game.saplings, crops: game.crops,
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
    game.crops = s.crops || [];
    game.dragonDefeated = !!s.dragon;
    for (const d of [1, 2]) if (s.dimEdits && s.dimEdits[d]){
      const w = getDimWorld(game, d);
      for (const [ck, arr] of s.dimEdits[d]) w.edits.set(ck, new Map(arr));
    }
    if (s.dim){ // 저장 당시 차원으로 복귀
      game.world = getDimWorld(game, s.dim);
      p.world = game.world;
    }
    return true;
  }

  // ===== 청크 스트리밍 =====
  function updateChunks(budgetMs){
    const w = game.world, p = game.player;
    const R = CFG.renderDist;
    if (genRadius !== R){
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
      let ch = w.chunks.get(w.key(cx, cz));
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
    if (!held || held.id >= 100) return;
    const id = held.id, def = BLOCKS[id];
    let x = t.x, y = t.y, z = t.z;
    if (!BLOCKS[t.id].replaceable){ x += t.nx; y += t.ny; z += t.nz; }
    const cur = game.world.getBlock(x, y, z);
    if (!BLOCKS[cur].replaceable) return;
    if (y < 0 || y >= WORLD_H) return;
    const below = game.world.getBlock(x, y - 1, z);
    if (def.cross && !BLOCKS[below].solid) return;       // 풀/꽃/묘목은 블록 위에만
    if (def.torchModel && !BLOCKS[below].solid) return;   // 횃불도 받침 필요
    if (def.ladder){ // 사다리는 옆에 벽이 있어야 함
      let ok = false;
      for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]])
        if (BLOCKS[game.world.getBlock(x + dx, y, z + dz)].solid) ok = true;
      if (!ok) return;
    }
    if (def.solid){
      const hf = p.half;
      if (x + 1 > p.pos.x - hf && x < p.pos.x + hf &&
          y + def.boxH > p.pos.y && y < p.pos.y + p.height &&
          z + 1 > p.pos.z - hf && z < p.pos.z + hf) return;
    }
    game.world.setBlock(x, y, z, id);
    if (id === B.SAPLING) game.saplings.push({ x, y, z, t: 30 + Math.random() * 30, dim: game.world.dim });
    if (id === B.END_FRAME) checkEndPortalRing(game, x, y, z);
    if (id === B.SPAWNER) game.blockEnts.set(x + ',' + y + ',' + z, { type: 'spawner', mob: 'zombie', dim: game.world.dim, cd: 0 });
    if (game.mode === 'survival') p.consumeHeld(1);
    Sound.place(def.mat);
    game.swing = 1;
    UI.refreshHotbar();
  }
  function interact(){ // 우클릭 / 모바일 탭
    const t = game.target, p = game.player;
    if (p.dead) return;
    const held = p.inv[p.sel];
    const toolOf = it => it && it.id >= 100 ? ITEMS[it.id].tool : null;
    // 양털 깎기
    if (tryShearMob(game)) return;
    // 양동이
    if (held && (held.id === IT.BUCKET || held.id === IT.WATER_BUCKET || held.id === IT.LAVA_BUCKET)){
      if (useBucket(game)) return;
    }
    // 점화기 → 지옥 포털
    if (held && held.id === IT.IGNITER && t && t.id === B.OBSIDIAN){
      if (tryIgnitePortal(game, t.x + t.nx, t.y + t.ny, t.z + t.nz)) return;
    }
    if (!t){ tryEat(game); return; }
    if (!p.sneaking){
      if (BLOCKS[t.id].interactive){
        const key = t.x + ',' + t.y + ',' + t.z;
        game.openEntKey = null;
        if (t.id === B.CRAFTING_TABLE) UI.openPanel('table');
        else if (t.id === B.FURNACE || t.id === B.FURNACE_LIT){
          game.openEntKey = key;
          UI.openPanel('furnace', getBlockEnt(game, t.x, t.y, t.z, 'furnace'));
        } else if (t.id === B.CHEST){
          game.openEntKey = key;
          UI.openPanel('chest', getBlockEnt(game, t.x, t.y, t.z, 'chest'));
        } else if (t.id === B.SPAWNER){ // 우클릭으로 소환 몹 변경
          const kk = t.x + ',' + t.y + ',' + t.z;
          let e = game.blockEnts.get(kk);
          if (!e){ e = { type: 'spawner', mob: 'zombie', dim: game.world.dim, cd: 0 }; game.blockEnts.set(kk, e); }
          else e.mob = SPAWNER_MOBS[(SPAWNER_MOBS.indexOf(e.mob) + 1) % SPAWNER_MOBS.length];
          UI.toast('스포너: ' + MOBS[e.mob].name);
        }
        return;
      }
      if (t.id === B.TNT){
        igniteTNT(game, t.x, t.y, t.z);
        Net.send({ t: 'tnt', x: t.x, y: t.y, z: t.z });
        return;
      }
      if (t.id === B.BED){ trySleep(game, t.x, t.y, t.z); return; }
    }
    // 괭이질 → 경작지
    const tool = toolOf(held);
    if (tool && tool.cls === 'hoe' && (t.id === B.GRASS || t.id === B.DIRT) &&
        game.world.getBlock(t.x, t.y + 1, t.z) === B.AIR){
      game.world.setBlock(t.x, t.y, t.z, B.FARMLAND);
      Sound.dig('dirt');
      if (game.mode === 'survival') damageTool(game);
      return;
    }
    // 씨앗 심기
    if (held && held.id === IT.SEEDS && t.id === B.FARMLAND &&
        game.world.getBlock(t.x, t.y + 1, t.z) === B.AIR){
      game.world.setBlock(t.x, t.y + 1, t.z, B.WHEAT0);
      game.crops.push({ x: t.x, y: t.y + 1, z: t.z, t: 40 + Math.random() * 40, dim: game.world.dim });
      if (game.mode === 'survival') p.consumeHeld(1);
      UI.refreshHotbar();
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
  function lockPointer(){ if (!TEST && !Mobile.IS_TOUCH) canvas.requestPointerLock(); }
  function openPause(){
    game.paused = true;
    UI.show('overlay-pause', true);
    saveGame();
  }
  function closePause(){
    game.paused = false;
    UI.show('overlay-pause', false);
    UI.show('overlay-mp', false);
    lockPointer();
  }
  function closeUI(){
    // 열려 있던 화로/상자 내용 동기화
    if (game.openEntKey && Net.connected()){
      const ent = game.blockEnts.get(game.openEntKey);
      if (ent) Net.send({ t: 'ent', key: game.openEntKey, ent });
    }
    game.openEntKey = null;
    UI.closePanel(false);
    lockPointer();
  }
  game.closeUI = closeUI;
  game.openPause = openPause;
  game.tapInteract = interact;
  // 모바일: 조준선에 몹이 있으면 공격 (성공 시 true)
  game.tapAttack = () => {
    if (game.player.dead) return false;
    const e = game.player.eyePos(), d = game.player.lookDir();
    const pv = raycastPlayer(game, e.x, e.y, e.z, d.x, d.y, d.z, 3.5);
    if (pv){ attackPlayer(game, pv); return true; }
    const mob = raycastMob(game, e.x, e.y, e.z, d.x, d.y, d.z, 3.5);
    if (!mob) return false;
    attackMob(game, mob);
    return true;
  };
  // 전체화면 전환 (모바일 버튼 + 일시정지 메뉴)
  game.toggleFullscreen = () => {
    const doc = document, el = doc.documentElement;
    if (doc.fullscreenElement || doc.webkitFullscreenElement){
      (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    } else {
      const rq = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!rq){ UI.toast('이 브라우저는 전체화면을 지원하지 않아요'); return; }
      Promise.resolve(rq.call(el)).then(() => {
        if (screen.orientation && screen.orientation.lock && Mobile.IS_TOUCH)
          screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => UI.toast('전체화면 전환에 실패했어요'));
    }
  };
  game.tapBreak = () => {
    creativeBreak();
    clearInterval(creativeBreakTimer);
    creativeBreakTimer = setInterval(creativeBreak, 280);
    setTimeout(() => clearInterval(creativeBreakTimer), 3000);
  };

  document.addEventListener('pointerlockchange', () => {
    game.locked = document.pointerLockElement === canvas;
    if (!game.locked){
      game.breakHeld = false;
      clearInterval(placeTimer); clearInterval(creativeBreakTimer);
      if (game.state === 'playing' && !game.uiOpen && !game.chatOpen && !game.player.dead && !TEST && !Mobile.IS_TOUCH) openPause();
    }
  });

  // ===== 입력 =====
  document.addEventListener('keydown', e => {
    if (game.state !== 'playing') return;
    const p = game.player;
    if (game.chatOpen){
      if (e.code === 'Enter'){
        const inp = $('chat-input');
        if (inp.value.trim()) Net.sendChat(inp.value.trim());
        inp.value = '';
        game.chatOpen = false;
        UI.show('chat-input', false);
        lockPointer();
      } else if (e.code === 'Escape'){
        game.chatOpen = false;
        UI.show('chat-input', false);
        lockPointer();
      }
      return;
    }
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
    if (e.code === 'KeyT' && Net.connected()){
      e.preventDefault();
      game.chatOpen = true;
      UI.show('chat-input', true);
      $('chat-input').focus();
      if (document.pointerLockElement) document.exitPointerLock();
    }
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
    if (Mobile.IS_TOUCH) return;
    if (game.state !== 'playing' || game.paused || game.uiOpen || game.player.dead) return;
    if (!game.locked && !TEST){ lockPointer(); return; }
    e.preventDefault();
    if (e.button === 0){
      const eP = game.player.eyePos(), dP = game.player.lookDir();
      const pv = raycastPlayer(game, eP.x, eP.y, eP.z, dP.x, dP.y, dP.z, 3.5);
      if (pv){ attackPlayer(game, pv); return; }
      const mob = raycastMob(game, eP.x, eP.y, eP.z, dP.x, dP.y, dP.z, 3.5);
      if (mob){ attackMob(game, mob); return; }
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
    $('btn-new').addEventListener('click', () => $('new-options').classList.toggle('hidden'));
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
    $('btn-full').addEventListener('click', () => game.toggleFullscreen());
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

    // ── 멀티플레이 ──
    const setName = () => Net.setName($('mp-name').value.trim() || '플레이어');
    const mpStatus = t => { $('mp-status').textContent = t; };
    $('btn-mp-pause').addEventListener('click', () => UI.show('overlay-mp', true));
    $('btn-mp-join').addEventListener('click', () => UI.show('overlay-mp', true));
    $('btn-mp-close').addEventListener('click', () => UI.show('overlay-mp', false));
    // 방 코드 방식 (기본)
    $('btn-mp-host').addEventListener('click', async () => {
      setName();
      if (game.state === 'menu'){ UI.toast('먼저 월드에 들어간 뒤 일시정지 메뉴에서 여세요'); return; }
      if (Net.roomCode()){ UI.show('mp-room', true); return; } // 이미 방이 열려 있음
      mpStatus('방을 만드는 중…');
      try {
        const code = await Net.hostRoom();
        $('mp-code').textContent = code;
        UI.show('mp-room', true);
      } catch (e) {
        mpStatus('방 만들기 실패 (' + e.message + ') — 아래 "고급: 수동 연결"을 사용해 보세요.');
      }
    });
    $('btn-mp-join2').addEventListener('click', async () => {
      setName();
      mpStatus('연결 중…');
      try {
        await Net.joinRoom($('mp-join-code').value);
      } catch (e) {
        mpStatus('참가 실패 (' + e.message + ') — 코드를 확인하거나 수동 연결을 사용해 보세요.');
      }
    });
    $('mp-join-code').addEventListener('keydown', e => {
      e.stopPropagation(); // 게임 키 입력과 분리
      if (e.key === 'Enter') $('btn-mp-join2').click();
    });
    // 수동 방식 (백업)
    $('btn-mp-manual-host').addEventListener('click', async () => {
      setName();
      if (game.state === 'menu'){ UI.toast('먼저 월드에 들어간 뒤 일시정지 메뉴에서 여세요'); return; }
      $('mp-code-out').value = '생성 중…';
      $('mp-code-out').value = await Net.hostCreateOffer();
      mpStatus('① 위 초대 코드를 친구에게 보내고, ② 친구의 응답 코드를 아래에 붙여넣으세요.');
    });
    $('btn-mp-accept').addEventListener('click', async () => {
      try {
        await Net.hostAcceptAnswer($('mp-code-in').value);
        mpStatus('연결 중…');
      } catch (e) { mpStatus('코드가 올바르지 않아요: ' + e.message); }
    });
    $('btn-mp-guest').addEventListener('click', async () => {
      setName();
      try {
        $('mp-code-out').value = await Net.guestJoin($('mp-code-in').value);
        mpStatus('응답 코드를 호스트에게 보내세요. 호스트가 수락하면 자동으로 시작됩니다.');
      } catch (e) { mpStatus('코드가 올바르지 않아요: ' + e.message); }
    });
    $('btn-mp-copy').addEventListener('click', () => {
      $('mp-code-out').select();
      document.execCommand('copy');
      UI.toast('복사했습니다');
    });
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
      const total = Math.pow(CFG.renderDist * 2 + 3, 2);
      $('loading').textContent = `월드 생성 중… ${Math.min(99, Math.round(game.world.chunks.size / total * 100))}%`;
      const pcx = Math.floor(game.player.pos.x / CHUNK), pcz = Math.floor(game.player.pos.z / CHUNK);
      const ready = game.world.chunks.has(game.world.key(pcx, pcz)) &&
        !game.world.chunks.get(game.world.key(pcx, pcz)).dirty;
      if (done || ready){
        game.player.snapToGround();
        if (!game.player.spawnPoint)
          game.player.spawnPoint = { x: game.player.pos.x, y: game.player.pos.y, z: game.player.pos.z };
        if (game.arrivePortal !== undefined || game.world.dim) settleArrival(game);
        if (game.spawnDragon){ game.spawnDragon = false; spawnDragon(game); }
        game.state = 'playing';
        UI.show('loading', false);
        UI.refreshHotbar();
        lockPointer();
      }
      return;
    }

    const p = game.player;
    const active = !game.paused && !game.uiOpen && !game.chatOpen && !p.dead;
    const prevHealth = p.health;
    if (active){
      game.tGlobal += dt;
      game.time = (game.time + dt / DAY_LEN) % 1;
      let rem = dt;
      while (rem > 0){
        const step = Math.min(rem, 1 / 60);
        p.tick(step, game.tGlobal, game.mode);
        rem -= step;
      }
      game.swing = Math.max(0, game.swing - dt * 3.5);
      game.target = rayTarget();
      Mobile.tick();
      updateMining(game, dt);
      Renderer.updateParticles(dt, game.world);
    }
    // 시간이 흐르는 시스템 (UI가 열려 있어도 진행)
    if (!game.paused && !p.dead){
      updateDrops(game, dt);
      updateTNTs(game, dt);
      tickBlockEnts(game, dt);
      tickSaplings(game, dt);
      tickCrops(game, dt);
      tickMobs(game, dt);
      mobSpawnTick(game, dt);
      tickPortals(game, dt);
      if (!Net.isGuest()) LIQ.tick(game, game.tGlobal); // 액체는 호스트/솔로만
      Net.tick(dt);
    }
    if (p.health < prevHealth) hurtFlash = 0.35;
    hurtFlash = Math.max(0, hurtFlash - dt);
    $('hurt').style.opacity = hurtFlash > 0 ? (hurtFlash * 1.4).toFixed(2) : 0;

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
    if (game.uiOpen) UI.tickPanel(); // 전체 슬롯 갱신은 클릭 시에만 (렉 방지)

    if (game.showDebug){
      const pos = p.pos;
      const dirs = ['남(+Z)', '서(-X)', '북(-Z)', '동(+X)'];
      const dir = dirs[Math.round(((p.yaw % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 2)) % 4];
      UI.setDebug(
        `FPS ${fps} | 시드 ${game.world.seed} | ${game.mode}${Net.connected() ? ' | 멀티(' + (Net.isHost() ? '호스트' : '게스트') + ')' : ''}\n` +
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
  Net.init(game);
  Mobile.init(game);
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
      openPanel: UI.openPanel, saveGame, loadGame, explode: (x, y, z) => explode(game, x, y, z, 4.2),
      spawnMob: (t, x, y, z) => spawnMob(game, t, x, y, z),
      switchDim: (d, x, y, z) => switchDim(game, d, x, y, z),
      ignite: (x, y, z) => tryIgnitePortal(game, x, y, z),
    };
  }
  requestAnimationFrame(frame);
})();

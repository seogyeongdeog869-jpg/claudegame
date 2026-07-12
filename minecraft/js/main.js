'use strict';
(() => {
  const params = new URLSearchParams(location.search);
  const TEST = params.has('test'); // 자동화 테스트: 메뉴/포인터락 생략
  const SAVE_KEY = 'craftworld.save.v1';

  const game = {
    world: null, player: null,
    time: 0.3,        // 하루 시각 (0~1)
    tGlobal: 0,       // 누적 시간(초) — 물/구름 애니메이션
    state: 'menu',    // menu | loading | playing
    paused: false,
    invOpen: false,
    target: null,     // 조준 중인 블록
    heldId: B.GRASS,
    swing: 0, bobPhase: 0, eyeInWater: false,
    locked: false,
    showDebug: false,
  };
  let breakTimer = null, placeTimer = null;
  let genOffsets = [], genRadius = -1;
  let saveTimer = 0, fps = 0, fpsAcc = 0, fpsN = 0;

  const canvas = document.getElementById('game');

  // ===== 월드 시작/저장 =====
  function newWorld(seed){
    game.world = new World(seed === undefined ? (Math.random() * 0x7fffffff) | 0 : seed);
    game.player = new Player(game.world);
    game.player.spawn();
    game.time = 0.3;
    game.state = 'loading';
    UI.show('overlay-start', false);
    UI.show('overlay-pause', false);
    UI.show('loading', true);
  }
  function saveGame(){
    if (!game.world || game.state !== 'playing') return;
    try {
      const p = game.player;
      const edits = [];
      for (const [ck, em] of game.world.edits) edits.push([ck, [...em]]);
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        seed: game.world.seed, time: game.time,
        pos: [p.pos.x, p.pos.y, p.pos.z], yaw: p.yaw, pitch: p.pitch, flying: p.flying,
        hotbar: p.hotbar, sel: p.sel, edits,
      }));
    } catch (e) { /* 저장 공간 부족 등은 무시 */ }
  }
  function loadGame(){
    let s;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return false; }
    if (!s || typeof s.seed !== 'number') return false;
    newWorld(s.seed);
    const p = game.player;
    game.time = s.time ?? 0.3;
    p.pos.x = s.pos[0]; p.pos.y = s.pos[1]; p.pos.z = s.pos[2];
    p.yaw = s.yaw; p.pitch = s.pitch; p.flying = !!s.flying;
    if (Array.isArray(s.hotbar) && s.hotbar.length === 9) p.hotbar = s.hotbar;
    p.sel = s.sel | 0;
    for (const [ck, arr] of s.edits || []) game.world.edits.set(ck, new Map(arr));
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
  function breakBlock(){
    const t = game.target;
    if (!t || game.state !== 'playing') return;
    const def = BLOCKS[t.id];
    game.world.setBlock(t.x, t.y, t.z, B.AIR);
    // 위에 있던 풀/꽃도 함께 제거
    const above = game.world.getBlock(t.x, t.y + 1, t.z);
    if (BLOCKS[above].cross) game.world.setBlock(t.x, t.y + 1, t.z, B.AIR);
    Renderer.spawnBurst(t.x, t.y, t.z, def.tileIdx[1]);
    Sound.dig(def.mat);
    game.swing = 1;
  }
  function placeBlock(){
    const t = game.target, p = game.player;
    if (!t || game.state !== 'playing') return;
    const id = p.heldBlock();
    const def = BLOCKS[id];
    // 대상 자체가 교체 가능(풀 등)하면 그 자리에, 아니면 조준한 면 옆에
    let x = t.x, y = t.y, z = t.z;
    if (!BLOCKS[t.id].replaceable){ x += t.nx; y += t.ny; z += t.nz; }
    if (!BLOCKS[game.world.getBlock(x, y, z)].replaceable) return;
    if (y < 0 || y >= WORLD_H) return;
    // 꽃/풀은 흙 위에만
    if (def.cross){
      const below = game.world.getBlock(x, y - 1, z);
      if (below !== B.GRASS && below !== B.DIRT && below !== B.SNOWY_GRASS) return;
    }
    // 단단한 블록은 몸과 겹치면 설치 불가
    if (def.solid){
      const hf = p.half;
      if (x + 1 > p.pos.x - hf && x < p.pos.x + hf &&
          y + 1 > p.pos.y && y < p.pos.y + p.height &&
          z + 1 > p.pos.z - hf && z < p.pos.z + hf) return;
    }
    game.world.setBlock(x, y, z, id);
    Sound.place(def.mat);
    game.swing = 1;
  }
  function pickBlock(){
    const t = game.target;
    if (!t) return;
    const id = t.id === B.SNOWY_GRASS ? B.GRASS : t.id;
    game.player.hotbar[game.player.sel] = id;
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
  game.closeInventory = () => {
    game.invOpen = false;
    UI.show('overlay-inv', false);
    lockPointer();
  };
  function openInventory(){
    game.invOpen = true;
    UI.show('overlay-inv', true);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  document.addEventListener('pointerlockchange', () => {
    game.locked = document.pointerLockElement === canvas;
    if (!game.locked && game.state === 'playing' && !game.invOpen && !TEST) openPause();
  });

  // ===== 입력 =====
  document.addEventListener('keydown', e => {
    if (game.state !== 'playing') return;
    const p = game.player;
    if (e.code === 'F3'){ e.preventDefault(); game.showDebug = !game.showDebug; UI.show('debug', game.showDebug); return; }
    if (game.invOpen){
      if (e.code === 'KeyE' || e.code === 'Escape'){ e.preventDefault(); game.closeInventory(); }
      return;
    }
    if (game.paused) return;
    p.keys[e.code] = true;
    if (e.code === 'Space'){ e.preventDefault(); p.pressSpace(game.tGlobal); }
    if (e.code === 'KeyW') p.pressW(game.tGlobal);
    if (e.code === 'KeyF') { p.flying = !p.flying; p.vel.y = 0; }
    if (e.code === 'KeyE'){ e.preventDefault(); openInventory(); }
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
    if (!game.locked || game.paused || game.invOpen) return;
    const p = game.player;
    p.yaw += e.movementX * CFG.mouseSens;
    p.pitch = clamp(p.pitch - e.movementY * CFG.mouseSens, -1.55, 1.55);
  });
  canvas.addEventListener('mousedown', e => {
    if (game.state !== 'playing' || game.paused || game.invOpen) return;
    if (!game.locked && !TEST){ lockPointer(); return; }
    e.preventDefault();
    if (e.button === 0){
      breakBlock();
      clearInterval(breakTimer);
      breakTimer = setInterval(breakBlock, 250);
    } else if (e.button === 1){
      pickBlock();
    } else if (e.button === 2){
      placeBlock();
      clearInterval(placeTimer);
      placeTimer = setInterval(placeBlock, 250);
    }
  });
  document.addEventListener('mouseup', e => {
    if (e.button === 0){ clearInterval(breakTimer); breakTimer = null; }
    if (e.button === 2){ clearInterval(placeTimer); placeTimer = null; }
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('wheel', e => {
    if (game.state !== 'playing' || game.paused || game.invOpen) return;
    const p = game.player;
    p.sel = (p.sel + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
    UI.refreshHotbar();
  }, { passive: true });

  // ===== 메뉴 버튼 =====
  const $ = UI.$;
  function bindMenu(){
    $('btn-new').addEventListener('click', () => { Sound.unlock(); localStorage.removeItem(SAVE_KEY); newWorld(); });
    $('btn-continue').addEventListener('click', () => { Sound.unlock(); if (!loadGame()) newWorld(); });
    $('btn-resume').addEventListener('click', closePause);
    $('btn-reset').addEventListener('click', () => {
      if (confirm('현재 월드를 버리고 새 월드를 만들까요?')){
        localStorage.removeItem(SAVE_KEY);
        newWorld();
      }
    });
    $('opt-dist').addEventListener('change', e => { CFG.renderDist = +e.target.value; });
    $('opt-sound').addEventListener('change', e => { CFG.sound = e.target.checked; });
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
        game.state = 'playing';
        UI.show('loading', false);
        UI.refreshHotbar();
        lockPointer();
      }
      return;
    }

    // 플레이 중
    const active = !game.paused && !game.invOpen;
    if (active){
      game.tGlobal += dt;
      game.time = (game.time + dt / DAY_LEN) % 1;
      // 물리 서브스텝 (프레임 드랍 시 안정성)
      let rem = dt;
      while (rem > 0){
        const step = Math.min(rem, 1 / 60);
        game.player.tick(step, game.tGlobal);
        rem -= step;
      }
      game.swing = Math.max(0, game.swing - dt * 3.5);
      game.target = rayTarget();
      Renderer.updateParticles(dt, game.world);
    }
    game.heldId = game.player.heldBlock();
    game.bobPhase = game.player.bobPhase;
    game.eyeInWater = game.player.eyeInWater;
    document.getElementById('underwater').classList.toggle('hidden', !game.eyeInWater);

    updateChunks(active ? 6 : 10);
    Renderer.render(game);

    if (game.showDebug){
      const p = game.player.pos;
      const dirs = ['남(+Z)', '서(-X)', '북(-Z)', '동(+X)'];
      const dir = dirs[Math.round(((game.player.yaw % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 2)) % 4];
      UI.setDebug(
        `FPS ${fps} | 시드 ${game.world.seed}\n` +
        `XYZ ${p.x.toFixed(1)} / ${p.y.toFixed(1)} / ${p.z.toFixed(1)} | ${dir}\n` +
        `청크 ${Renderer.stats.chunks}/${game.world.chunks.size} | 정점 ${(Renderer.stats.verts / 1000).toFixed(0)}k\n` +
        `시각 ${(game.time * 24).toFixed(1)}시 | ${game.player.flying ? '비행' : game.player.onGround ? '지상' : '공중'}`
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
    newWorld(params.get('seed') ? +params.get('seed') : 12345);
    window.__game = game;
    window.__api = { breakBlock, placeBlock, rayTarget, updateChunks };
  }
  requestAnimationFrame(frame);
})();

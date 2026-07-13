'use strict';
const UI = (() => {
  const $ = id => document.getElementById(id);
  let game = null, toastTimer = 0;
  let hudLast = '';

  // ── 슬롯 렌더링 ──
  function drawSlot(canvas, item, infinite){
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!item) return;
    drawBlockIcon(canvas, item.id);
    const s = canvas.width;
    if (!infinite && item.count > 1){
      ctx.font = `bold ${s * 0.34}px monospace`;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#000';
      ctx.fillText(item.count, s - 2, s - 3);
      ctx.fillStyle = '#fff';
      ctx.fillText(item.count, s - 3, s - 4);
    }
    if (item.dur !== undefined && item.id >= 100 && ITEMS[item.id].tool && item.dur < ITEMS[item.id].tool.dur){
      const f = item.dur / ITEMS[item.id].tool.dur;
      ctx.fillStyle = '#000a';
      ctx.fillRect(s * 0.1, s - 6, s * 0.8, 4);
      ctx.fillStyle = `hsl(${f * 120}, 90%, 50%)`;
      ctx.fillRect(s * 0.1, s - 6, s * 0.8 * f, 4);
    }
  }

  // ── 핫바 ──
  function initHotbar(){
    const hb = $('hotbar');
    for (let i = 0; i < 9; i++){
      const slot = document.createElement('div');
      slot.className = 'slot';
      const cv = document.createElement('canvas');
      cv.width = cv.height = 48;
      slot.appendChild(cv);
      const num = document.createElement('span');
      num.textContent = i + 1;
      slot.appendChild(num);
      slot.addEventListener('click', () => { game.player.sel = i; refreshHotbar(); });
      hb.appendChild(slot);
    }
  }
  function refreshHotbar(){
    if (!game.player) return;
    const slots = $('hotbar').children;
    for (let i = 0; i < 9; i++){
      slots[i].classList.toggle('selected', i === game.player.sel);
      drawSlot(slots[i].querySelector('canvas'), game.player.inv[i], game.mode === 'creative');
    }
    const held = game.player.inv[game.player.sel];
    if (held) toast(defOf(held.id).name);
  }

  function toast(text){
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1400);
  }

  // ── HUD (체력/허기/산소) — 픽셀 아이콘 ──
  const ICONS = {
    heart: ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
    food: ['..BBB..', '.BMMMB.', 'BMMMMMB', 'BMMMMB.', '.BMMB..', 'W.BB...', 'WW.....'],
    bubble: ['.CCC.', 'CWCCC', 'CCCCC', 'CCCCC', '.CCC.'],
  };
  const ICON_COL = { R: '#e02020', r: '#3a0808', M: '#b06a30', B: '#7a4a20', W: '#e8e8f0', C: '#3f76e4' };
  function drawIconRow(canvas, icon, full, max, rtl){
    const ctx = canvas.getContext('2d');
    const cell = 20, px = 2;
    canvas.width = cell * max; canvas.height = 18;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rows = ICONS[icon];
    for (let i = 0; i < max; i++){
      const amount = clamp(full - i * 2, 0, 2); // 2=가득, 1=절반
      if (amount === 0 && icon === 'bubble') continue;
      const ox = rtl ? canvas.width - (i + 1) * cell : i * cell;
      for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++){
        const ch = rows[y][x];
        if (ch === '.') continue;
        let col = ICON_COL[ch];
        if (amount === 0) col = '#333';
        else if (amount === 1 && x >= rows[y].length / 2 && (ch === 'R' || ch === 'M')) col = '#333';
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * px + 2, y * px + 2, px, px);
      }
    }
  }
  function updateHUD(){
    const p = game.player;
    const on = game.mode === 'survival' && game.state === 'playing';
    $('hud-stats').classList.toggle('hidden', !on);
    if (!on || !p) return;
    const key = [p.health, p.hunger | 0, Math.ceil(p.air)].join(',');
    if (key === hudLast) return;
    hudLast = key;
    drawIconRow($('hud-hearts'), 'heart', p.health, 10, false);
    drawIconRow($('hud-hunger'), 'food', p.hunger | 0, 10, true);
    const air = Math.ceil(p.air);
    $('hud-air').classList.toggle('hidden', air >= 10);
    drawIconRow($('hud-air'), 'bubble', air * 2, 10, true);
  }

  // ── 커서 아이템 ──
  const cursorCv = document.createElement('canvas');
  function initCursor(){
    cursorCv.width = cursorCv.height = 44;
    cursorCv.id = 'cursor-item';
    document.body.appendChild(cursorCv);
    document.addEventListener('pointermove', e => {
      cursorCv.style.left = e.clientX - 22 + 'px';
      cursorCv.style.top = e.clientY - 22 + 'px';
    });
    document.addEventListener('pointerdown', e => { // 터치는 이동 없이 바로 탭되므로 위치 갱신
      cursorCv.style.left = e.clientX - 22 + 'px';
      cursorCv.style.top = e.clientY - 22 + 'px';
    }, true);
  }
  function refreshCursor(){
    drawSlot(cursorCv, game.cursorItem, false);
    cursorCv.style.display = game.cursorItem ? 'block' : 'none';
  }

  // ── 패널 시스템 ──
  let panelSlots = []; // {acc, canvas, output, filter, group}
  let openKind = null, openEnt = null;

  function slotEl(acc, opt){
    const div = document.createElement('div');
    div.className = 'slot' + (opt && opt.small ? ' small' : '');
    const cv = document.createElement('canvas');
    cv.width = cv.height = 44;
    div.appendChild(cv);
    const rec = Object.assign({ acc, canvas: cv }, opt || {});
    panelSlots.push(rec);
    div.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      slotClick(rec, e.button === 2, e.shiftKey);
    });
    div.addEventListener('contextmenu', e => e.preventDefault());
    return div;
  }
  const invAcc = i => ({ get: () => game.player.inv[i], set: v => { game.player.inv[i] = v; } });
  const arrAcc = (arr, i) => ({ get: () => arr[i], set: v => { arr[i] = v; } });
  const entAcc = f => ({ get: () => openEnt[f], set: v => { openEnt[f] = v; } });

  function canMerge(a, b){ return a && b && a.id === b.id && a.dur === undefined && b.dur === undefined; }

  function slotClick(rec, right, shiftKey){
    Sound.click();
    const cur = game.cursorItem;
    const it = rec.acc.get();
    if (rec.output){ // 결과 슬롯: 집기만 가능
      if (it && (!cur || canMerge(cur, it))){
        const times = shiftKey ? 64 : 1;
        for (let i = 0; i < times; i++){
          const now = rec.acc.get();
          if (!now) break;
          const c = game.cursorItem;
          if (c && (!canMerge(c, now) || c.count + now.count > stackOf(now.id))) break;
          if (c) c.count += now.count;
          else game.cursorItem = Object.assign({}, now);
          rec.take(); // 재료 소모 + 결과 재계산
        }
      }
      refreshPanels();
      return;
    }
    if (shiftKey && it && rec.shiftTo){ rec.shiftTo(it, rec); refreshPanels(); return; }
    if (right){
      if (!cur && it){ // 절반 집기
        const half = Math.ceil(it.count / 2);
        game.cursorItem = Object.assign({}, it, { count: half });
        rec.acc.set(it.count - half > 0 ? Object.assign({}, it, { count: it.count - half }) : null);
      } else if (cur && (!rec.filter || rec.filter(cur))){ // 하나 놓기
        if (!it){
          rec.acc.set(Object.assign({}, cur, { count: 1 }));
          cur.count -= 1;
        } else if (canMerge(cur, it) && it.count < stackOf(it.id)){
          it.count += 1; rec.acc.set(it);
          cur.count -= 1;
        }
        if (cur.count <= 0) game.cursorItem = null;
      }
    } else {
      if (cur && it && canMerge(cur, it) && it.count < stackOf(it.id)){
        const add = Math.min(cur.count, stackOf(it.id) - it.count);
        it.count += add; rec.acc.set(it);
        cur.count -= add;
        if (cur.count <= 0) game.cursorItem = null;
      } else if (!cur || !rec.filter || rec.filter(cur)){
        rec.acc.set(cur);
        game.cursorItem = it;
      }
    }
    refreshPanels();
  }

  function refreshPanels(){
    for (const rec of panelSlots) drawSlot(rec.canvas, rec.acc.get(), rec.infinite);
    refreshCursor();
    refreshHotbar();
    // 제작 결과 갱신
    if (game.craftResult) game.craftResult.update();
    tickPanel();
  }
  // 매 프레임 호출되는 가벼운 갱신 — 화로 게이지/출력 슬롯만 (전체 슬롯 다시 그리면 렉)
  let _lastFurnace = '';
  function tickPanel(){
    if (openKind !== 'furnace' || !openEnt) return;
    $('furnace-burn').style.height = (openEnt.burnMax ? clamp(openEnt.burn / openEnt.burnMax, 0, 1) * 100 : 0) + '%';
    $('furnace-prog').style.width = clamp(openEnt.prog / SMELT_TIME, 0, 1) * 100 + '%';
    // 제련 결과가 바뀔 때만 입/출력 슬롯 다시 그림
    const key = JSON.stringify([openEnt.input, openEnt.fuel, openEnt.output]);
    if (key !== _lastFurnace){
      _lastFurnace = key;
      for (const rec of panelSlots) drawSlot(rec.canvas, rec.acc.get(), rec.infinite);
    }
  }

  // 인벤토리(27+9) 영역 생성
  function invGrids(container, shiftTo){
    const main = document.createElement('div');
    main.className = 'grid9';
    for (let i = 9; i < 36; i++) main.appendChild(slotEl(invAcc(i), { shiftTo, group: 'inv' }));
    const hot = document.createElement('div');
    hot.className = 'grid9 hotrow';
    for (let i = 0; i < 9; i++) hot.appendChild(slotEl(invAcc(i), { shiftTo, group: 'inv' }));
    container.appendChild(main);
    container.appendChild(hot);
  }
  // 인벤토리 → 다른 곳 (컨테이너 열림 여부에 따라)
  function shiftFromInv(item, rec){
    let moved = false;
    if (openKind === 'chest' && openEnt){
      for (let pass = 0; pass < 2 && item.count > 0; pass++)
        for (let i = 0; i < 27 && item.count > 0; i++){
          const s = openEnt.slots[i];
          if (pass === 0 && canMerge(s, item) && s.count < stackOf(s.id)){
            const add = Math.min(item.count, stackOf(s.id) - s.count);
            s.count += add; item.count -= add; moved = true;
          } else if (pass === 1 && !s){
            openEnt.slots[i] = Object.assign({}, item);
            item.count = 0; moved = true;
          }
        }
    } else if (openKind === 'furnace' && openEnt){
      const dst = SMELT.has(item.id) ? 'input' : FUEL.has(item.id) ? 'fuel' : null;
      if (dst){
        const s = openEnt[dst];
        if (!s){ openEnt[dst] = Object.assign({}, item); item.count = 0; moved = true; }
        else if (canMerge(s, item)){
          const add = Math.min(item.count, stackOf(s.id) - s.count);
          s.count += add; item.count -= add; moved = add > 0;
        }
      }
    } else { // 핫바 ↔ 메인 이동
      const idx = game.player.inv.indexOf(item);
      const [from, to] = idx < 9 ? [idx, 9] : [idx, 0];
      const left = addToRange(game.player.inv, item, to, to + (to === 0 ? 9 : 27));
      if (left === 0){ game.player.inv[from] = null; return; }
      item.count = left;
      return;
    }
    if (moved && item.count <= 0) rec.acc.set(null);
    else if (moved) rec.acc.set(item);
  }
  function addToRange(arr, item, a, b){
    let count = item.count;
    for (let pass = 0; pass < 2 && count > 0; pass++)
      for (let i = a; i < b && count > 0; i++){
        const s = arr[i];
        if (pass === 0 && canMerge(s, item) && s.count < stackOf(s.id)){
          const add = Math.min(count, stackOf(s.id) - s.count);
          s.count += add; count -= add;
        } else if (pass === 1 && !s){
          arr[i] = Object.assign({}, item, { count: Math.min(count, stackOf(item.id)) });
          count -= arr[i].count;
        }
      }
    return count;
  }
  const shiftToInv = (item, rec) => {
    const left = game.player.addItem(item.id, item.count);
    if (item.dur !== undefined && left === 0){ // 도구는 내구도 유지 필요 → 직접 배치
    }
    if (left === 0) rec.acc.set(null);
    else { item.count = left; rec.acc.set(item); }
  };

  // 제작 그리드 + 결과
  function craftArea(container, grid, w){
    const wrap = document.createElement('div');
    wrap.className = 'craft-wrap';
    const g = document.createElement('div');
    g.className = 'grid' + w;
    for (let i = 0; i < grid.length; i++) g.appendChild(slotEl(arrAcc(grid, i), { shiftTo: shiftToInv, group: 'craft' }));
    const arrow = document.createElement('div');
    arrow.className = 'arrow';
    arrow.textContent = '→';
    const resultHolder = { value: null };
    const rec = {
      acc: { get: () => resultHolder.value, set: () => {} },
      output: true,
      take(){
        for (let i = 0; i < grid.length; i++){
          if (grid[i]){
            grid[i].count -= 1;
            if (grid[i].count <= 0) grid[i] = null;
          }
        }
        game.craftResult.update();
      },
    };
    game.craftResult = {
      update(){
        const m = matchRecipes(grid, w);
        resultHolder.value = m ? itemFrom(m.id, m.count) : null;
        drawSlot(rec.canvas, resultHolder.value, false);
      },
    };
    const out = document.createElement('div');
    out.className = 'slot result';
    const cv = document.createElement('canvas');
    cv.width = cv.height = 44;
    out.appendChild(cv);
    rec.canvas = cv;
    panelSlots.push(rec);
    out.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); slotClick(rec, false, e.shiftKey); });
    wrap.appendChild(g); wrap.appendChild(arrow); wrap.appendChild(out);
    container.appendChild(wrap);
  }
  function itemFrom(id, count){
    const it = { id, count };
    if (id >= 100 && ITEMS[id].tool) it.dur = ITEMS[id].tool.dur;
    return it;
  }

  // ── 패널 열기/닫기 ──
  function openPanel(kind, ent){
    closePanel(true);
    openKind = kind; openEnt = ent || null;
    game.uiOpen = true;
    panelSlots = [];
    const panel = $('panel-body');
    panel.innerHTML = '';
    const title = document.createElement('h2');
    panel.appendChild(title);
    if (kind === 'inv'){
      title.textContent = game.mode === 'creative' ? '블록 선택' : '인벤토리 & 제작 2×2';
      if (game.mode === 'creative'){
        const makePalette = ids => {
          const pal = document.createElement('div');
          pal.className = 'palette';
          for (const id of ids){
            const div = document.createElement('div');
            div.className = 'slot';
            div.title = defOf(id).name;
            const cv = document.createElement('canvas');
            cv.width = cv.height = 44;
            div.appendChild(cv);
            panelSlots.push({ acc: { get: () => ({ id, count: 1 }), set: () => {} }, canvas: cv, infinite: true });
            div.addEventListener('pointerdown', e => {
              e.preventDefault(); e.stopPropagation();
              Sound.click();
              if (game.cursorItem && game.cursorItem.id === id) game.cursorItem = null; // 다시 클릭 = 내려놓기
              else game.cursorItem = itemFrom(id, Math.min(stackOf(id), e.shiftKey ? 64 : 1));
              refreshPanels();
            });
            div.addEventListener('contextmenu', e => e.preventDefault());
            pal.appendChild(div);
          }
          panel.appendChild(pal);
        };
        makePalette(PALETTE); // 블록
        // 도구/아이템 (도구 먼저 정렬)
        const itemIds = [];
        for (let id = 100; id < ITEMS.length; id++) if (ITEMS[id]) itemIds.push(id);
        itemIds.sort((a, b) => (ITEMS[a].tool ? 0 : 1) - (ITEMS[b].tool ? 0 : 1) || a - b);
        makePalette(itemIds);
        const trash = document.createElement('div');
        trash.className = 'trash';
        trash.textContent = '🗑 커서 아이템 버리기';
        trash.onpointerdown = e => { e.preventDefault(); game.cursorItem = null; refreshPanels(); };
        panel.appendChild(trash);
      } else {
        craftArea(panel, game.craft2, 2);
      }
      invGrids(panel, shiftFromInv);
      if (game.mode === 'survival'){
        const btn = document.createElement('button');
        btn.className = 'linkish';
        btn.textContent = '📖 제작법 보기';
        btn.onclick = () => openPanel('recipes');
        panel.appendChild(btn);
      }
    } else if (kind === 'table'){
      title.textContent = '제작대';
      craftArea(panel, game.craft3, 3);
      invGrids(panel, shiftFromInv);
    } else if (kind === 'furnace'){
      title.textContent = '화로';
      const fw = document.createElement('div');
      fw.className = 'furnace-wrap';
      const colL = document.createElement('div');
      colL.className = 'furnace-col';
      colL.appendChild(slotEl(entAcc('input'), { shiftTo: shiftToInv }));
      const burn = document.createElement('div');
      burn.className = 'burnbar';
      burn.innerHTML = '<div id="furnace-burn"></div>';
      colL.appendChild(burn);
      colL.appendChild(slotEl(entAcc('fuel'), { filter: it => FUEL.has(it.id), shiftTo: shiftToInv }));
      const prog = document.createElement('div');
      prog.className = 'progbar';
      prog.innerHTML = '<div id="furnace-prog"></div>';
      const outRec = {
        acc: entAcc('output'), output: true,
        take(){}, // 결과는 그냥 집는다 (take 시 이미 비워짐)
      };
      const outDiv = document.createElement('div');
      outDiv.className = 'slot result';
      const cv = document.createElement('canvas');
      cv.width = cv.height = 44;
      outDiv.appendChild(cv);
      outRec.canvas = cv;
      outRec.take = () => { openEnt.output = null; };
      panelSlots.push(outRec);
      outDiv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); slotClick(outRec, false, e.shiftKey); });
      fw.appendChild(colL); fw.appendChild(prog); fw.appendChild(outDiv);
      panel.appendChild(fw);
      invGrids(panel, shiftFromInv);
    } else if (kind === 'chest'){
      title.textContent = '상자';
      const g = document.createElement('div');
      g.className = 'grid9';
      for (let i = 0; i < 27; i++) g.appendChild(slotEl(arrAcc(openEnt.slots, i), { shiftTo: shiftToInv }));
      panel.appendChild(g);
      invGrids(panel, shiftFromInv);
    } else if (kind === 'recipes'){
      title.textContent = '제작법 (제작대가 필요한 3×3 조합 포함)';
      const list = document.createElement('div');
      list.className = 'recipe-list';
      for (const r of RECIPES){
        const row = document.createElement('div');
        row.className = 'recipe';
        const g = document.createElement('div');
        g.className = 'grid3 mini';
        const cells = [];
        if (r.shape){
          for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++){
            const ch = r.shape[y] && r.shape[y][x];
            cells.push(ch && ch !== ' ' ? r.key[ch][0] : null);
          }
        } else {
          for (let i = 0; i < 9; i++) cells.push(r.ing[i] !== undefined ? r.ing[i] : null);
        }
        for (const c of cells){
          const d = document.createElement('div');
          d.className = 'slot tiny';
          const cv = document.createElement('canvas');
          cv.width = cv.height = 28;
          if (c !== null) drawSlot(cv, { id: c, count: 1 }, true);
          d.appendChild(cv);
          g.appendChild(d);
        }
        const arrow = document.createElement('span');
        arrow.textContent = '→';
        const res = document.createElement('div');
        res.className = 'slot tiny';
        const rcv = document.createElement('canvas');
        rcv.width = rcv.height = 28;
        drawSlot(rcv, { id: r.out, count: r.count }, false);
        res.appendChild(rcv);
        const name = document.createElement('span');
        name.className = 'rname';
        name.textContent = defOf(r.out).name + (r.count > 1 ? ' ×' + r.count : '');
        row.appendChild(g); row.appendChild(arrow); row.appendChild(res); row.appendChild(name);
        list.appendChild(row);
      }
      panel.appendChild(list);
      const back = document.createElement('button');
      back.className = 'linkish';
      back.textContent = '← 인벤토리로';
      back.onclick = () => openPanel('inv');
      panel.appendChild(back);
    }
    show('overlay-panel', true);
    if (game.craftResult) game.craftResult.update();
    refreshPanels();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function closePanel(reopening){
    if (!openKind) return;
    // 제작 그리드/커서의 아이템 반환
    const back = it => {
      if (!it) return;
      const left = game.player.addItem(it.id, it.count);
      if (left > 0) spawnDrop(game, Math.floor(game.player.pos.x), Math.floor(game.player.pos.y + 1), Math.floor(game.player.pos.z), it.id, left);
    };
    if (!reopening || openKind !== 'recipes'){
      for (let i = 0; i < 4; i++){ back(game.craft2[i]); game.craft2[i] = null; }
      for (let i = 0; i < 9; i++){ back(game.craft3[i]); game.craft3[i] = null; }
    }
    if (!reopening){
      back(game.cursorItem);
      game.cursorItem = null;
      openKind = null; openEnt = null;
      game.uiOpen = false;
      game.craftResult = null;
      show('overlay-panel', false);
      refreshCursor();
      refreshHotbar();
    }
  }

  function setDebug(text){ $('debug').textContent = text; }
  const show = (id, on) => $(id).classList.toggle('hidden', !on);

  function init(g){
    game = g;
    initHotbar();
    initCursor();
    $('panel-close').addEventListener('click', () => closePanel(false));
    // 배경(흙 타일) — 시작/메뉴 화면
    const dirtTile = document.createElement('canvas');
    dirtTile.width = dirtTile.height = TILE_PX;
    const dctx = dirtTile.getContext('2d');
    const t = TILE.dirt;
    dctx.drawImage(atlasCanvas, (t & 15) * TILE_PX, (t >> 4) * TILE_PX, TILE_PX, TILE_PX, 0, 0, TILE_PX, TILE_PX);
    const url = `url(${dirtTile.toDataURL()})`;
    for (const el of document.querySelectorAll('.dirt-bg')) el.style.backgroundImage = url;
  }

  return {
    init, refreshHotbar, toast, setDebug, show, $,
    openPanel, closePanel, refreshPanels, tickPanel, updateHUD,
    isOpen: () => !!openKind,
  };
})();

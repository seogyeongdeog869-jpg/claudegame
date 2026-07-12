'use strict';
const UI = (() => {
  const $ = id => document.getElementById(id);
  let game = null, toastTimer = 0;

  function init(g){
    game = g;
    // 핫바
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
      slot.addEventListener('click', () => { g.player.sel = i; refreshHotbar(); });
      hb.appendChild(slot);
    }
    // 인벤토리
    const grid = $('inv-grid');
    for (const id of PALETTE){
      const cell = document.createElement('div');
      cell.className = 'inv-cell';
      cell.title = BLOCKS[id].name;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 48;
      drawBlockIcon(cv, id);
      cell.appendChild(cv);
      const label = document.createElement('span');
      label.textContent = BLOCKS[id].name;
      cell.appendChild(label);
      cell.addEventListener('click', () => {
        g.player.hotbar[g.player.sel] = id;
        refreshHotbar();
        g.closeInventory();
      });
      grid.appendChild(cell);
    }
    // 배경(흙 타일) — 시작/메뉴 화면
    const dirtTile = document.createElement('canvas');
    dirtTile.width = dirtTile.height = TILE_PX;
    const dctx = dirtTile.getContext('2d');
    const t = TILE.dirt;
    dctx.drawImage(atlasCanvas, (t & 15) * TILE_PX, (t >> 4) * TILE_PX, TILE_PX, TILE_PX, 0, 0, TILE_PX, TILE_PX);
    const url = `url(${dirtTile.toDataURL()})`;
    for (const el of document.querySelectorAll('.dirt-bg')) el.style.backgroundImage = url;

    refreshHotbar();
  }

  function refreshHotbar(){
    if (!game.player) return; // 아직 메뉴 화면
    const slots = $('hotbar').children;
    for (let i = 0; i < 9; i++){
      slots[i].classList.toggle('selected', i === game.player.sel);
      drawBlockIcon(slots[i].querySelector('canvas'), game.player.hotbar[i]);
    }
    toast(BLOCKS[game.player.heldBlock()].name);
  }

  function toast(text){
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1400);
  }

  function setDebug(text){
    $('debug').textContent = text;
  }

  const show = (id, on) => $(id).classList.toggle('hidden', !on);

  return { init, refreshHotbar, toast, setDebug, show, $ };
})();

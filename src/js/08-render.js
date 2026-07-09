// ================= RENDER: canvas, chunks, minimap, lighting =================
'use strict';
let cv, ctx, lightCv, lightCtx, mmCv, mmCtx, mmBase = null;
const chunkCache = new Map(); // key -> canvas
G.shake = 0;

function initRender() {
  cv = document.getElementById('game');
  ctx = cv.getContext('2d');
  lightCv = document.createElement('canvas');
  lightCtx = lightCv.getContext('2d');
  mmCv = document.getElementById('minimap');
  mmCtx = mmCv.getContext('2d');
  const resize = () => {
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    lightCv.width = cv.width; lightCv.height = cv.height;
  };
  window.addEventListener('resize', resize);
  resize();
}

const TERRAIN_SPR = [['t_grass_', 8], ['t_dirt_', 4], ['t_sand_', 4], ['t_water_', 4]];
function chunkCanvas(cx, cy) {
  const key = cy * 64 + cx;
  let c = chunkCache.get(key);
  if (c) return c;
  const size = CHUNK * TILE;
  const can = document.createElement('canvas');
  can.width = size; can.height = size;
  const g = can.getContext('2d');
  for (let ty = 0; ty < CHUNK; ty++) for (let tx = 0; tx < CHUNK; tx++) {
    const x = cx * CHUNK + tx, y = cy * CHUNK + ty;
    if (x >= MAPW || y >= MAPH) continue;
    const k = tkey(x, y);
    const t = G.terrain[k];
    const [pre, nvar] = TERRAIN_SPR[t];
    g.drawImage(SPR[pre + (G.tvar[k] % nvar)], tx * TILE, ty * TILE);
    // shoreline darkening
    if (t !== 3 && (terrainAt(x + 1, y) === 3 || terrainAt(x - 1, y) === 3 || terrainAt(x, y + 1) === 3 || terrainAt(x, y - 1) === 3)) {
      g.fillStyle = 'rgba(40,60,30,0.25)';
      g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }
    const ore = G.oreType[k];
    if (ore && G.oreAmt[k] > 0) {
      const rich = Math.min(3, Math.floor(G.oreAmt[k] / 300));
      g.drawImage(SPR[ORE_SPRITE[ore] + '_' + rich], tx * TILE, ty * TILE);
    }
  }
  if (chunkCache.size > 60) {
    const first = chunkCache.keys().next().value;
    chunkCache.delete(first);
  }
  chunkCache.set(key, can);
  return can;
}
function flushDirtyChunks() {
  for (const key of G.dirtyChunks) chunkCache.delete(key);
  G.dirtyChunks.clear();
}

function w2sX(wx) { return (wx - G.cam.x) * G.cam.zoom + cv.width / 2; }
function w2sY(wy) { return (wy - G.cam.y) * G.cam.zoom + cv.height / 2; }
function s2wX(sx) { return (sx - cv.width / 2) / G.cam.zoom + G.cam.x; }
function s2wY(sy) { return (sy - cv.height / 2) / G.cam.zoom + G.cam.y; }

function render(input) {
  const Z = G.cam.zoom;
  flushDirtyChunks();
  ctx.imageSmoothingEnabled = Z < TILE;
  ctx.fillStyle = '#12233a';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake * 20, (Math.random() - 0.5) * G.shake * 20);

  // visible range
  const x0 = Math.floor(s2wX(0)), x1 = Math.ceil(s2wX(cv.width));
  const y0 = Math.floor(s2wY(0)), y1 = Math.ceil(s2wY(cv.height));

  // terrain chunks
  const c0x = Math.max(0, Math.floor(x0 / CHUNK)), c1x = Math.min(Math.ceil(MAPW / CHUNK) - 1, Math.floor(x1 / CHUNK));
  const c0y = Math.max(0, Math.floor(y0 / CHUNK)), c1y = Math.min(Math.ceil(MAPH / CHUNK) - 1, Math.floor(y1 / CHUNK));
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const can = chunkCanvas(cx, cy);
    ctx.drawImage(can, w2sX(cx * CHUNK), w2sY(cy * CHUNK), CHUNK * Z, CHUNK * Z);
  }

  const vis = e => e.x + e.w >= x0 && e.x <= x1 && e.y + e.h + 1 >= y0 && e.y - 1 <= y1;

  // corpses (below everything)
  for (const p of G.particles) if (p.kind === 'corpse') {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1) * 0.9;
    const s = p.s * Z;
    ctx.drawImage(SPR.corpse, w2sX(p.x) - s / 2, w2sY(p.y) - s / 2, s, s);
  }
  ctx.globalAlpha = 1;

  // ground layer: belts
  const beltFrame = Math.floor(G.time * 10 * G.mods.beltSpeed) % 8;
  for (const e of G.ents) {
    if (e.type !== 'belt' || !vis(e)) continue;
    ctx.drawImage(SPR[`belt_${e.dir}_${beltFrame}`], w2sX(e.x), w2sY(e.y), Z, Z);
  }
  // belt items
  const isz = Z * 0.42;
  for (const e of G.ents) {
    if (e.type !== 'belt' || !e.items.length || !vis(e)) continue;
    for (const it of e.items) {
      const [ix, iy] = beltItemXY(e, it);
      ctx.drawImage(SPR['i_' + it.id], w2sX(ix) - isz / 2, w2sY(iy) - isz / 2, isz, isz);
    }
  }

  // sorted drawables (buildings, trees, rocks, nests, player, biters)
  const draws = [];
  for (const e of G.ents) {
    if (e.type === 'belt' || !vis(e)) continue;
    draws.push({ sy: e.y + e.h, e });
  }
  for (const b of G.biters) if (b.x >= x0 - 1 && b.x <= x1 + 1 && b.y >= y0 - 1 && b.y <= y1 + 1)
    draws.push({ sy: b.y + 0.4, b });
  const p = G.player;
  if (p && G.screen !== 'dead') draws.push({ sy: p.y + 0.45, p });
  draws.sort((a, b) => a.sy - b.sy);
  for (const d of draws) {
    if (d.e) drawEntity(d.e, Z);
    else if (d.b) drawBiter(d.b, Z);
    else drawPlayer(d.p, Z);
  }

  drawParticles(Z);
  drawFloaties(Z);
  drawInteraction(input, Z);
  ctx.restore();
  drawNight();
  drawMiningProgress(input);
  if (G.tick % 20 === 0) drawMinimap();
}

function drawHpBar(e, Z) {
  if (e.hp === undefined || e.maxhp === undefined || e.hp >= e.maxhp) return;
  const sx = w2sX(e.x), sy = w2sY(e.y) - 6;
  const w = e.w * Z;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(sx, sy, w, 4);
  const f = e.hp / e.maxhp;
  ctx.fillStyle = f > 0.5 ? '#5fd35f' : f > 0.25 ? '#e8c33c' : '#e05038';
  ctx.fillRect(sx + 1, sy + 1, (w - 2) * f, 2);
}

function drawEntity(e, Z) {
  const sx = w2sX(e.x), sy = w2sY(e.y);
  switch (e.type) {
    case 'tree': {
      ctx.drawImage(SPR.shadow, sx - Z * 0.25, sy + Z * 0.45, Z * 1.5, Z * 0.75);
      ctx.drawImage(SPR['tree_' + e.variant], sx - Z * 0.35, sy - Z * 1.6, Z * 1.7, Z * 2.55);
      break;
    }
    case 'rock': ctx.drawImage(SPR['rock_' + e.variant], sx, sy, Z, Z); break;
    case 'inserter': {
      ctx.drawImage(SPR.ins_base, sx, sy, Z, Z);
      // arm: sprite points up; world angle = dir rotation + swing (0=front, PI=back)
      const rot = e.dir * Math.PI / 2 + e.angle;
      ctx.save();
      ctx.translate(sx + Z / 2, sy + Z * 0.72);
      ctx.rotate(rot);
      ctx.drawImage(SPR.ins_hand, -Z / 2, -Z * 0.72, Z, Z);
      if (e.holding) {
        const hsz = Z * 0.38;
        ctx.drawImage(SPR['i_' + e.holding], -hsz / 2, -Z * 0.52 - hsz / 2, hsz, hsz);
      }
      ctx.restore();
      break;
    }
    case 'drill': {
      const f = e.mining ? Math.floor(e.anim) % 4 : 0;
      ctx.drawImage(SPR[`drill_${e.dir}_${f}`], sx, sy, Z * 2, Z * 2);
      break;
    }
    case 'furnace': {
      const spr = e.working ? SPR[`furnace_on_${Math.floor(G.time * 6) % 4}`] : SPR.furnace_off;
      ctx.drawImage(spr, sx, sy, Z * 2, Z * 2);
      break;
    }
    case 'asm': {
      const f = e.working ? Math.floor(e.anim) % 4 : 0;
      ctx.drawImage(SPR[`asm_${f}`], sx, sy, Z * 2, Z * 2);
      break;
    }
    case 'lab': {
      const f = e.working ? Math.floor(e.anim * 2) % 4 : 0;
      ctx.drawImage(SPR[`lab_${f}`], sx, sy, Z * 2, Z * 2);
      break;
    }
    case 'chest': ctx.drawImage(SPR.chest, sx, sy, Z, Z); break;
    case 'wall': {
      let m = 0;
      const isWall = (x, y) => { const o = entAt(x, y); return o && o.type === 'wall'; };
      if (isWall(e.x, e.y - 1)) m |= 1;
      if (isWall(e.x + 1, e.y)) m |= 2;
      if (isWall(e.x, e.y + 1)) m |= 4;
      if (isWall(e.x - 1, e.y)) m |= 8;
      ctx.drawImage(SPR['wall_' + m], sx, sy, Z, Z);
      break;
    }
    case 'turret': {
      ctx.drawImage(SPR.turret_base, sx, sy, Z * 2, Z * 2);
      const rot16 = ((Math.round(e.aim / (Math.PI / 8)) % 16) + 16) % 16;
      ctx.drawImage(SPR['turret_gun_' + rot16], sx, sy, Z * 2, Z * 2);
      break;
    }
    case 'nest': {
      const f = Math.floor(G.time * 2 + e.id) % 3;
      ctx.drawImage(SPR['nest_' + f], sx - Z * 0.25, sy - Z * 0.25, Z * 2.5, Z * 2.5);
      break;
    }
  }
  drawHpBar(e, Z);
}

function drawPlayer(p, Z) {
  const sx = w2sX(p.x), sy = w2sY(p.y);
  ctx.drawImage(SPR.shadow, sx - Z * 0.4, sy - Z * 0.05, Z * 0.8, Z * 0.35);
  const f = p.moving ? p.frame : 0;
  if (p.hurtT > 5.7) ctx.globalAlpha = 0.6;
  ctx.drawImage(SPR[`ply_${p.dir}_${f}`], sx - Z * 0.5, sy - Z * 0.85, Z, Z);
  ctx.globalAlpha = 1;
}

function drawBiter(b, Z) {
  const sx = w2sX(b.x), sy = w2sY(b.y);
  const s = Z * b.scale;
  ctx.drawImage(SPR.shadow, sx - s * 0.4, sy + s * 0.1, s * 0.8, s * 0.3);
  ctx.drawImage(SPR[`biter_${b.dir}_${b.frame}`], sx - s / 2, sy - s / 2, s, s);
  if (b.hp < b.maxhp) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(sx - s / 2, sy - s * 0.62, s, 3);
    ctx.fillStyle = '#e05038';
    ctx.fillRect(sx - s / 2, sy - s * 0.62, s * clamp(b.hp / b.maxhp, 0, 1), 3);
  }
}

function drawParticles(Z) {
  for (const pt of G.particles) {
    const a = 1 - pt.t / pt.life;
    const sx = w2sX(pt.x), sy = w2sY(pt.y);
    switch (pt.kind) {
      case 'smoke':
        ctx.fillStyle = `rgba(70,70,78,${a * 0.45})`;
        ctx.beginPath(); ctx.arc(sx, sy, pt.s * Z, 0, 7); ctx.fill();
        break;
      case 'puff':
        ctx.fillStyle = `rgba(180,170,150,${a * 0.7})`;
        ctx.beginPath(); ctx.arc(sx, sy, pt.s * Z, 0, 7); ctx.fill();
        break;
      case 'blood':
        ctx.fillStyle = `rgba(150,40,40,${a})`;
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
        break;
      case 'fire': {
        const c = pt.t / pt.life < 0.4 ? '255,200,80' : '230,90,40';
        ctx.fillStyle = `rgba(${c},${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, pt.s * Z * a, 0, 7); ctx.fill();
        break;
      }
      case 'tracer':
        ctx.strokeStyle = `rgba(255,230,140,${a})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(w2sX(pt.x1), w2sY(pt.y1)); ctx.stroke();
        break;
      case 'flash':
        ctx.fillStyle = `rgba(255,240,180,${a})`;
        ctx.beginPath(); ctx.arc(sx, sy, pt.s * Z * 0.5, 0, 7); ctx.fill();
        break;
    }
  }
}
function drawFloaties(Z) {
  ctx.font = `bold ${Math.max(11, Z * 0.28)}px sans-serif`;
  ctx.textAlign = 'center';
  for (const f of G.floaties) {
    const a = 1 - f.t / f.life;
    ctx.fillStyle = `rgba(0,0,0,${a * 0.7})`;
    ctx.fillText(f.text, w2sX(f.x) + 1, w2sY(f.y) + 1);
    ctx.fillStyle = `rgba(255,245,200,${a})`;
    ctx.fillText(f.text, w2sX(f.x), w2sY(f.y));
  }
  ctx.textAlign = 'left';
}

// ghost preview + hover info
function drawInteraction(input, Z) {
  if (UI.hoverUI || G.screen !== 'play') return;
  const tx = Math.floor(input.wx), ty = Math.floor(input.wy);
  const p = G.player;
  const sel = G.hotbarSel >= 0 ? p.inv[G.hotbarSel] : null;
  const placing = sel && ITEMS[sel.id].place;
  if (placing) {
    const type = ITEMS[sel.id].place;
    const B = BUILDINGS[type];
    const ok = canPlaceRect(tx, ty, B.w, B.h) && dist2(p.x, p.y, tx + B.w / 2, ty + B.h / 2) <= (REACH + 1) * (REACH + 1);
    ctx.globalAlpha = 0.55;
    const spr = ghostSprite(type, G.placeDir);
    if (spr) ctx.drawImage(spr, w2sX(tx), w2sY(ty), B.w * Z, B.h * Z);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ok ? 'rgba(120,255,120,0.9)' : 'rgba(255,80,80,0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(w2sX(tx), w2sY(ty), B.w * Z, B.h * Z);
    if (B.rot) {
      // direction arrow
      const cx = w2sX(tx + B.w / 2), cy = w2sY(ty + B.h / 2);
      const [dx, dy] = DIRS[G.placeDir];
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * Z * 0.6, cy + dy * Z * 0.6); ctx.stroke();
    }
  } else {
    // hover highlight
    const e = entAt(tx, ty);
    if (e) {
      ctx.strokeStyle = 'rgba(255,220,90,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w2sX(e.x) + 1, w2sY(e.y) + 1, e.w * Z - 2, e.h * Z - 2);
      drawNameplate(nameOf(e), infoOf(e), input);
    } else if (oreAt(tx, ty) && oreAmtAt(tx, ty) > 0) {
      ctx.strokeStyle = 'rgba(200,200,255,0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(w2sX(tx), w2sY(ty), Z, Z);
      drawNameplate(ITEMS[ORE_NAMES[oreAt(tx, ty)]].name, '매장량 ' + fmt(oreAmtAt(tx, ty)) + ' · 우클릭 홀드: 채굴', input);
    }
  }
}
function nameOf(e) {
  if (e.type === 'tree') return '나무';
  if (e.type === 'rock') return '바위';
  if (e.type === 'nest') return '바이터 둥지';
  return BUILDINGS[e.type] ? BUILDINGS[e.type].name : e.type;
}
function infoOf(e) {
  if (e.type === 'tree') return '우클릭 홀드: 벌목 (원목 4)';
  if (e.type === 'rock') return '우클릭 홀드: 채굴 (돌 10)';
  if (e.type === 'nest') return '공격해서 파괴하세요';
  let s = '좌클릭: 열기 · 우클릭 홀드: 회수';
  if (e.type === 'belt' || e.type === 'wall') s = '우클릭 홀드: 회수';
  return s;
}
function drawNameplate(name, info, input) {
  const x = input.sx + 16, y = input.sy - 8;
  ctx.font = 'bold 13px sans-serif';
  const w = Math.max(ctx.measureText(name).width, ctx.measureText(info).width) + 16;
  ctx.fillStyle = 'rgba(12,14,18,0.85)';
  ctx.fillRect(x, y - 18, w, info ? 38 : 22);
  ctx.strokeStyle = 'rgba(255,220,90,0.4)';
  ctx.strokeRect(x, y - 18, w, info ? 38 : 22);
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(name, x + 8, y - 3);
  if (info) {
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#c8cdd8';
    ctx.fillText(info, x + 8, y + 13);
  }
}
function drawMiningProgress(input) {
  const p = G.player;
  if (!p || !p.mineTarget || p.mineT <= 0) return;
  const f = clamp(p.mineT / (p.mineTime || 1), 0, 1);
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(input.sx, input.sy, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(input.sx, input.sy, 16, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
}

// ---------------- day/night ----------------
function darknessNow() {
  const DAY = 420; // seconds per full cycle
  const t = (G.time % DAY) / DAY;
  // day 0..0.55, dusk, night, dawn
  if (t < 0.5) return 0;
  if (t < 0.6) return (t - 0.5) / 0.1 * 0.55;
  if (t < 0.9) return 0.55;
  return (1 - (t - 0.9) / 0.1) * 0.55;
}
function drawNight() {
  const dark = darknessNow();
  if (dark <= 0.01 || G.screen === 'title') return;
  lightCtx.clearRect(0, 0, lightCv.width, lightCv.height);
  lightCtx.fillStyle = `rgba(8,12,30,${dark})`;
  lightCtx.fillRect(0, 0, lightCv.width, lightCv.height);
  lightCtx.globalCompositeOperation = 'destination-out';
  const punch = (wx, wy, r, str) => {
    const sx = w2sX(wx), sy = w2sY(wy);
    const sr = r * G.cam.zoom;
    if (sx < -sr || sy < -sr || sx > cv.width + sr || sy > cv.height + sr) return;
    const grad = lightCtx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    grad.addColorStop(0, `rgba(0,0,0,${str})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = grad;
    lightCtx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  };
  const p = G.player;
  if (p) punch(p.x, p.y, 8, 0.95);
  for (const e of G.ents) {
    if (e.type === 'furnace' && e.working) punch(e.x + 1, e.y + 1, 4, 0.8);
    else if (e.type === 'turret') punch(e.x + 1, e.y + 1, 3, 0.5);
    else if (e.type === 'lab' && e.working) punch(e.x + 1, e.y + 1, 3.5, 0.6);
    else if (e.type === 'drill' && e.mining) punch(e.x + 1, e.y + 1, 3, 0.5);
  }
  lightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCv, 0, 0);
}

// ---------------- minimap ----------------
function buildMinimapBase() {
  const img = mmCtx.createImageData(MAPW, MAPH);
  const cols = [[86, 130, 62], [138, 106, 69], [216, 192, 130], [42, 95, 138]];
  const oreCols = [null, [122, 149, 168], [197, 118, 61], [51, 52, 60], [154, 145, 127]];
  for (let i = 0; i < MAPW * MAPH; i++) {
    let c = cols[G.terrain[i]];
    if (G.oreType[i] && G.oreAmt[i] > 0) c = oreCols[G.oreType[i]];
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }
  mmBase = document.createElement('canvas');
  mmBase.width = MAPW; mmBase.height = MAPH;
  mmBase.getContext('2d').putImageData(img, 0, 0);
}
function drawMinimap() {
  if (!mmBase) return;
  const S = mmCv.width;
  mmCtx.imageSmoothingEnabled = false;
  mmCtx.drawImage(mmBase, 0, 0, S, S);
  const sc = S / MAPW;
  // buildings
  mmCtx.fillStyle = '#e8e8f0';
  for (const e of G.ents) {
    if (!BUILDINGS[e.type]) continue;
    mmCtx.fillRect(e.x * sc - 1, e.y * sc - 1, Math.max(2, e.w * sc), Math.max(2, e.h * sc));
  }
  mmCtx.fillStyle = '#c05aec';
  for (const e of G.ents) if (e.type === 'nest') mmCtx.fillRect(e.x * sc - 1, e.y * sc - 1, 3, 3);
  mmCtx.fillStyle = '#ff5050';
  for (const b of G.biters) mmCtx.fillRect(b.x * sc - 1, b.y * sc - 1, 2, 2);
  const p = G.player;
  if (p) {
    mmCtx.fillStyle = '#ffe040';
    mmCtx.fillRect(p.x * sc - 2, p.y * sc - 2, 4, 4);
  }
  // viewport
  mmCtx.strokeStyle = 'rgba(255,255,255,0.5)';
  const vw = cv.width / G.cam.zoom * sc, vh = cv.height / G.cam.zoom * sc;
  mmCtx.strokeRect(G.cam.x * sc - vw / 2, G.cam.y * sc - vh / 2, vw, vh);
}

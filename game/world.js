/* =====================================================================
   ETHERGARD — world: tiles, props, map generation, collision, lighting
   ===================================================================== */
"use strict";

/* ------------------------------------------------------------------ */
/* tile definitions (char -> texture + solidity)                      */
/* ------------------------------------------------------------------ */
const TILE_DEF = {
  '.': { tex: 't_grass',  solid: false },
  ',': { tex: 't_grass2', solid: false },
  '=': { tex: 't_path',   solid: false },
  'B': { tex: 't_stone',  solid: false },
  '~': { tex: 't_water',  solid: true, liquid: true },
  'S': { tex: 't_sand',   solid: false },
  '#': { tex: 't_dwall',  solid: true },
  'D': { tex: 't_dfloor', solid: false },
  'W': { tex: 't_dwall',  solid: true },
  'C': { tex: 't_cave',   solid: false },
  'x': { tex: 't_snow',   solid: false },
  'L': { tex: 't_lava',   solid: true, damage: 12 },
  'd': { tex: 't_dirt',   solid: false },
  ' ': { tex: null,       solid: true, void: true },
};

/* ------------------------------------------------------------------ */
/* prop drawers — (ctx, sx, sy=base, data, t)                          */
/* ------------------------------------------------------------------ */
const Props = {
  tree(ctx, x, y, d, t) {
    const sway = Math.sin(t * 1.3 + x) * 3;
    shadow(ctx, x, y, 22, 0.25);
    ctx.fillStyle = "#5a3d22"; rr(ctx, x - 6, y - 34, 12, 34, 4, "#5a3d22");
    ctx.fillStyle = "#4a3018"; ctx.fillRect(x - 6, y - 30, 4, 28);
    const g = ["#2f6d34", "#3f8a42", "#57a84f"];
    for (let i = 0; i < 3; i++) {
      ell(ctx, x + sway * (i / 3), y - 44 - i * 14, 62 - i * 12, 50 - i * 10, g[i]);
    }
    ctx.globalAlpha = 0.4; ell(ctx, x - 12 + sway, y - 66, 20, 16, "#8fd07a"); ctx.globalAlpha = 1;
  },
  pine(ctx, x, y, d, t) {
    const sway = Math.sin(t * 1.1 + x) * 2;
    shadow(ctx, x, y, 16, 0.25);
    ctx.fillStyle = "#4a3018"; rr(ctx, x - 4, y - 20, 8, 20, 3, "#4a3018");
    const g = ["#1f5a2e", "#2c6e38", "#3a8244"];
    for (let i = 0; i < 4; i++) {
      const ly = y - 18 - i * 16, lw = 42 - i * 9;
      ctx.fillStyle = g[i % 3];
      ctx.beginPath();
      ctx.moveTo(x - lw / 2 + sway, ly); ctx.lineTo(x + lw / 2 + sway, ly);
      ctx.lineTo(x + sway, ly - 26); ctx.closePath(); ctx.fill();
    }
  },
  bush(ctx, x, y) {
    shadow(ctx, x, y, 14, 0.2);
    ell(ctx, x, y - 8, 34, 24, "#2f6d34");
    ell(ctx, x - 8, y - 12, 20, 18, "#3f8a42");
    ell(ctx, x + 8, y - 10, 18, 16, "#57a84f");
  },
  flower(ctx, x, y, d) {
    const col = d && d.c || ["#ff6a8a", "#ffd24a", "#6aa8ff", "#e06aff"][(x * 7 + y) % 4];
    ctx.strokeStyle = "#3f8a42"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU;
      ell(ctx, x + Math.cos(a) * 3.5, y - 10 + Math.sin(a) * 3.5, 4, 4, col);
    }
    ell(ctx, x, y - 10, 3.5, 3.5, "#ffe06a");
  },
  grasstuft(ctx, x, y, d, t) {
    ctx.strokeStyle = "#4f9e46"; ctx.lineWidth = 2;
    const sway = Math.sin(t * 2 + x) * 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 4, y); ctx.quadraticCurveTo(x + i * 4 + sway, y - 6, x + i * 5 + sway, y - 11); ctx.stroke();
    }
  },
  rock(ctx, x, y) {
    shadow(ctx, x, y, 15, 0.22);
    ctx.fillStyle = "#6b6f78"; ell(ctx, x, y - 10, 34, 26, "#6b6f78");
    ctx.fillStyle = "#8a8e98"; ell(ctx, x - 5, y - 15, 18, 12, "#8a8e98");
    ctx.fillStyle = "#4f535c"; ell(ctx, x + 8, y - 6, 12, 8, "#4f535c");
  },
  boulder(ctx, x, y) {
    shadow(ctx, x, y, 24, 0.24);
    ctx.fillStyle = "#5a5e66"; ell(ctx, x, y - 18, 56, 44, "#5a5e66");
    ctx.fillStyle = "#767b86"; ell(ctx, x - 8, y - 26, 30, 20, "#767b86");
    ctx.fillStyle = "#43464e"; ell(ctx, x + 12, y - 10, 18, 12, "#43464e");
  },
  chest(ctx, x, y, d) {
    shadow(ctx, x, y, 16, 0.25);
    const open = d && d.opened;
    ctx.fillStyle = "#6b4a2a"; rr(ctx, x - 16, y - 18, 32, 18, 3, "#6b4a2a");
    ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 14, y - 16, 28, 6);
    if (open) {
      ctx.fillStyle = "#4a3018"; rr(ctx, x - 16, y - 34, 32, 12, 5, "#4a3018");
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ell(ctx, x, y - 14, 26, 12, rgba(255, 220, 120, 0.4)); ctx.restore();
    } else {
      ctx.fillStyle = "#5a3d22"; rr(ctx, x - 16, y - 30, 32, 14, 6, "#5a3d22");
      ctx.fillStyle = "#c8a24a"; ctx.fillRect(x - 17, y - 22, 34, 3);
    }
    ctx.fillStyle = "#d9b25a"; ctx.fillRect(x - 3, y - 20, 6, 6);
    if (d && d.locked && !open) { ctx.fillStyle = "#ffcf3a"; ell(ctx, x, y - 17, 5, 5, "#ffcf3a"); }
  },
  torch(ctx, x, y, d, t) {
    ctx.fillStyle = "#4a3018"; rr(ctx, x - 3, y - 26, 6, 26, 2, "#4a3018");
    const f = Math.sin(t * 14 + x) * 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x + f * 0.3, y - 30, 14, 20, rgba(255, 140, 40, 0.5));
    ctx.restore();
    ctx.fillStyle = "#ff8a2a";
    ctx.beginPath(); ctx.moveTo(x - 5, y - 28); ctx.quadraticCurveTo(x + f, y - 44, x + 5, y - 28); ctx.fill();
    ctx.fillStyle = "#ffd24a";
    ctx.beginPath(); ctx.moveTo(x - 3, y - 28); ctx.quadraticCurveTo(x + f, y - 38, x + 3, y - 28); ctx.fill();
  },
  campfire(ctx, x, y, d, t) {
    shadow(ctx, x, y, 18, 0.2);
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y - 4);
    ctx.moveTo(x + 12, y); ctx.lineTo(x - 12, y - 4); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x, y - 14, 30, 34, rgba(255, 140, 40, 0.4)); ctx.restore();
    const f = Math.sin(t * 16) * 3;
    ctx.fillStyle = "#ff7a2a";
    ctx.beginPath(); ctx.moveTo(x - 8, y - 4); ctx.quadraticCurveTo(x + f, y - 30, x + 8, y - 4); ctx.fill();
    ctx.fillStyle = "#ffe06a";
    ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.quadraticCurveTo(x + f, y - 20, x + 4, y - 4); ctx.fill();
  },
  fountain(ctx, x, y, d, t) {
    shadow(ctx, x, y, 40, 0.2);
    ctx.fillStyle = "#8a8e98"; ell(ctx, x, y - 6, 84, 46, "#8a8e98");
    ctx.fillStyle = "#4a86b8"; ell(ctx, x, y - 8, 70, 36, "#4a86b8");
    ctx.fillStyle = "#6ab0e0"; ell(ctx, x, y - 10, 58, 28, "#6ab0e0");
    ctx.globalAlpha = 0.4; ell(ctx, x - 8, y - 14, 20, 8, "#cfeaff"); ctx.globalAlpha = 1;
    ctx.fillStyle = "#9a9ea8"; rr(ctx, x - 6, y - 40, 12, 34, 4, "#9a9ea8");
    ell(ctx, x, y - 42, 24, 12, "#b0b4be");
    // water jets
    ctx.strokeStyle = rgba(180, 220, 255, 0.6); ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + t;
      ctx.beginPath(); ctx.moveTo(x, y - 44);
      ctx.quadraticCurveTo(x + Math.cos(a) * 20, y - 56, x + Math.cos(a) * 30, y - 30); ctx.stroke();
    }
  },
  house(ctx, x, y, d) {
    const w = (d && d.w) || 120, h = (d && d.h) || 90;
    const col = (d && d.col) || "#b08a5a", roof = (d && d.roof) || "#8a3f3f";
    shadow(ctx, x, y, w * 0.5, 0.2);
    ctx.fillStyle = col; ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = "#96744a"; ctx.fillRect(x - w / 2, y - h * 0.4, w, h * 0.4);
    // roof
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 12, y - h); ctx.lineTo(x + w / 2 + 12, y - h);
    ctx.lineTo(x, y - h - 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6e3030"; ctx.fillRect(x - w / 2 - 12, y - h, w + 24, 6);
    // door
    ctx.fillStyle = "#5a3d22"; rr(ctx, x - 14, y - 44, 28, 44, 4, "#5a3d22");
    ctx.fillStyle = "#3f2a17"; ctx.fillRect(x - 12, y - 40, 24, 40);
    ctx.fillStyle = "#c8a24a"; ell(ctx, x + 7, y - 22, 3, 3, "#c8a24a");
    // windows
    ctx.fillStyle = "#2a3a4a";
    for (const wx of [-w / 3, w / 3]) { rr(ctx, x + wx - 10, y - h + 16, 20, 20, 3, "#2a3a4a");
      ctx.fillStyle = "#ffcf6a"; ctx.fillRect(x + wx - 7, y - h + 19, 14, 14); ctx.fillStyle = "#2a3a4a";
      ctx.fillRect(x + wx - 1, y - h + 19, 2, 14); ctx.fillRect(x + wx - 7, y - h + 25, 14, 2); }
  },
  shopSign(ctx, x, y) {
    ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 2, y - 40, 4, 40);
    ctx.fillStyle = "#8a6238"; rr(ctx, x - 22, y - 56, 44, 20, 4, "#8a6238");
    ctx.fillStyle = "#ffd24a"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("상점", x, y - 42);
  },
  pillar(ctx, x, y) {
    shadow(ctx, x, y, 16, 0.24);
    ctx.fillStyle = "#7a7e88"; rr(ctx, x - 12, y - 70, 24, 70, 3, "#7a7e88");
    ctx.fillStyle = "#9a9ea8"; ctx.fillRect(x - 12, y - 70, 6, 70);
    ctx.fillStyle = "#5f636c"; ctx.fillRect(x + 4, y - 70, 8, 70);
    ctx.fillStyle = "#8a8e98"; rr(ctx, x - 16, y - 76, 32, 10, 3, "#8a8e98");
    rr(ctx, x - 16, y - 8, 32, 10, 3, "#8a8e98");
  },
  gravestone(ctx, x, y) {
    shadow(ctx, x, y, 12, 0.2);
    ctx.fillStyle = "#8a8e98";
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x - 12, y - 24);
    ctx.arc(x, y - 24, 12, Math.PI, 0); ctx.lineTo(x + 12, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5f636c"; ctx.fillRect(x - 6, y - 26, 12, 3);
    ctx.fillRect(x - 2, y - 30, 4, 14);
  },
  barrel(ctx, x, y) {
    shadow(ctx, x, y, 12, 0.22);
    ctx.fillStyle = "#7a5330"; rr(ctx, x - 12, y - 26, 24, 26, 5, "#7a5330");
    ctx.fillStyle = "#8a6238"; ell(ctx, x, y - 26, 24, 8, "#8a6238");
    ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 12, y - 18, 24, 3); ctx.fillRect(x - 12, y - 8, 24, 3);
  },
  crate(ctx, x, y) {
    shadow(ctx, x, y, 12, 0.22);
    ctx.fillStyle = "#8a6238"; rr(ctx, x - 13, y - 26, 26, 26, 3, "#8a6238");
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 3;
    ctx.strokeRect(x - 13, y - 26, 26, 26);
    ctx.beginPath(); ctx.moveTo(x - 13, y - 26); ctx.lineTo(x + 13, y); ctx.moveTo(x + 13, y - 26); ctx.lineTo(x - 13, y); ctx.stroke();
  },
  fence(ctx, x, y) {
    ctx.fillStyle = "#7a5330";
    ctx.fillRect(x - 20, y - 20, 4, 22); ctx.fillRect(x + 16, y - 20, 4, 22);
    ctx.fillRect(x - 20, y - 16, 40, 4); ctx.fillRect(x - 20, y - 8, 40, 4);
  },
  door(ctx, x, y, d) {
    const open = d && d.opened;
    ctx.fillStyle = "#3a2f24"; ctx.fillRect(x - 22, y - 52, 44, 52);
    if (open) {
      ctx.fillStyle = "#0a0810"; ctx.fillRect(x - 18, y - 48, 36, 48);
    } else {
      ctx.fillStyle = "#6b4a2a"; rr(ctx, x - 18, y - 48, 36, 48, 3, "#6b4a2a");
      ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 1, y - 48, 2, 48);
      ctx.strokeStyle = "#3f2a17"; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) ctx.strokeRect(x - 18, y - 48 + i * 12, 36, 12);
      ctx.fillStyle = d && d.locked ? "#ffcf3a" : "#c8a24a";
      ell(ctx, x + 10, y - 24, 4, 4, d && d.locked ? "#ffcf3a" : "#c8a24a");
    }
  },
  stairs(ctx, x, y) {
    ctx.fillStyle = "#0a0810"; ctx.fillRect(x - 26, y - 30, 52, 34);
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      ctx.fillStyle = rgba(40 + i * 8, 38 + i * 8, 52 + i * 8, 1);
      ctx.fillRect(x - 26 + t * 6, y - 30 + i * 6, 52 - t * 12, 6);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x, y - 10, 24, 16, rgba(120, 80, 200, 0.25)); ctx.restore();
  },
  shrine(ctx, x, y, d, t) {
    shadow(ctx, x, y, 30, 0.25);
    ctx.fillStyle = "#6a7488"; rr(ctx, x - 26, y - 12, 52, 12, 4, "#6a7488");
    ctx.fillStyle = "#7a8498"; rr(ctx, x - 20, y - 56, 40, 46, 4, "#7a8498");
    ctx.fillStyle = "#5a6478"; ctx.fillRect(x - 20, y - 34, 40, 6);
    // floating crystal
    const fl = Math.sin(t * 2) * 4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x, y - 74 + fl, 40, 46, rgba(120, 200, 255, 0.35)); ctx.restore();
    ctx.fillStyle = d && d.taken ? "#4a5a6a" : "#7ad2ff";
    ctx.beginPath();
    ctx.moveTo(x, y - 90 + fl); ctx.lineTo(x + 11, y - 74 + fl);
    ctx.lineTo(x, y - 58 + fl); ctx.lineTo(x - 11, y - 74 + fl); ctx.closePath(); ctx.fill();
    if (!(d && d.taken)) { ctx.fillStyle = "#d0f0ff";
      ctx.beginPath(); ctx.moveTo(x, y - 90 + fl); ctx.lineTo(x + 5, y - 74 + fl); ctx.lineTo(x, y - 66 + fl); ctx.closePath(); ctx.fill(); }
  },
  sign(ctx, x, y) {
    ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 2, y - 34, 4, 34);
    ctx.fillStyle = "#8a6238"; rr(ctx, x - 20, y - 50, 40, 20, 3, "#8a6238");
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 2; ctx.strokeRect(x - 20, y - 50, 40, 20);
    ctx.fillStyle = "#3f2a17"; for (let i = 0; i < 3; i++) ctx.fillRect(x - 15, y - 46 + i * 5, 30, 2);
  },
  lamp(ctx, x, y, d, t) {
    ctx.fillStyle = "#3a3a44"; rr(ctx, x - 3, y - 48, 6, 48, 2, "#3a3a44");
    ctx.fillStyle = "#2a2a34"; rr(ctx, x - 8, y - 62, 16, 16, 3, "#2a2a34");
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x, y - 54, 22, 22, rgba(255, 210, 120, 0.4)); ctx.restore();
    ctx.fillStyle = "#ffe6a0"; ell(ctx, x, y - 54, 7, 8, "#ffe6a0");
  },
  crystal(ctx, x, y, d, t) {
    const fl = Math.sin(t * 2 + x) * 3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, x, y - 20 + fl, 30, 34, rgba(120, 100, 255, 0.3)); ctx.restore();
    ctx.fillStyle = "#9a7aff";
    ctx.beginPath(); ctx.moveTo(x, y - 40 + fl); ctx.lineTo(x + 9, y - 16 + fl);
    ctx.lineTo(x, y - 4 + fl); ctx.lineTo(x - 9, y - 16 + fl); ctx.closePath(); ctx.fill();
  },
  banner(ctx, x, y, d, t) {
    const sw = Math.sin(t * 2 + x) * 3;
    ctx.fillStyle = (d && d.col) || "#8a2f3f";
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 60); ctx.lineTo(x + 12, y - 60);
    ctx.lineTo(x + 12 + sw, y - 16); ctx.lineTo(x + sw, y - 24);
    ctx.lineTo(x - 12 + sw, y - 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd24a"; ell(ctx, x, y - 42, 10, 10, "#ffd24a");
  },
  web(ctx, x, y) {
    ctx.strokeStyle = rgba(220, 220, 230, 0.25); ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 20, y - 20 - Math.sin(a) * 20); ctx.lineTo(x + Math.cos(a) * 20, y - 20 + Math.sin(a) * 20); ctx.stroke(); }
    for (let r = 6; r <= 18; r += 6) { ctx.beginPath(); ctx.arc(x, y - 20, r, 0, TAU); ctx.stroke(); }
  },
};

const PROP_SOLID = { tree: 1, pine: 1, rock: 1, boulder: 1, chest: 1, fountain: 1,
  house: 1, pillar: 1, barrel: 1, crate: 1, gravestone: 1, shrine: 1, banner: 0 };

/* ------------------------------------------------------------------ */
/* map registry                                                       */
/* ------------------------------------------------------------------ */
const World = {
  maps: {},
  cur: null,

  get(id, flags) {
    // maps rebuilt fresh each entry (cheap) but seeded => stable layout
    return MAP_BUILDERS[id](flags || {});
  },

  tileAt(map, px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return TILE_DEF[' '];
    const ch = map.grid[ty][tx];
    return TILE_DEF[ch] || TILE_DEF['.'];
  },

  solidAt(map, px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
    return map.solid[ty][tx];
  },

  /* circle-vs-tile collision resolution; returns adjusted {x,y} */
  move(map, e, dx, dy) {
    const r = e.r || 12;
    let nx = e.x + dx, ny = e.y + dy;
    // x axis
    if (!this._blocked(map, nx, e.y, r)) e.x = nx;
    else e.x = this._slideX(map, e.x, nx, e.y, r);
    // y axis
    if (!this._blocked(map, e.x, ny, r)) e.y = ny;
    else e.y = this._slideY(map, e.x, e.y, ny, r);
  },
  _blocked(map, x, y, r) {
    // sample points around circle
    for (const [ox, oy] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r*0.7,-r*0.7],[r*0.7,-r*0.7],[-r*0.7,r*0.7],[r*0.7,r*0.7]]) {
      if (this.solidAt(map, x + ox, y + oy)) return true;
    }
    return false;
  },
  _slideX(map, ox, nx, y, r) { return this._blocked(map, nx, y, r) ? ox : nx; },
  _slideY(map, x, oy, ny, r) { return this._blocked(map, x, ny, r) ? oy : ny; },

  /* draw ground tiles in view */
  drawGround(ctx, map) {
    const x0 = Math.max(0, Math.floor(Camera.vx / TILE));
    const y0 = Math.max(0, Math.floor(Camera.vy / TILE));
    const x1 = Math.min(map.w - 1, Math.ceil((Camera.vx + VIEW_W) / TILE));
    const y1 = Math.min(map.h - 1, Math.ceil((Camera.vy + VIEW_H) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const ch = map.grid[ty][tx];
        const def = TILE_DEF[ch] || TILE_DEF['.'];
        const sx = tx * TILE - Camera.vx, sy = ty * TILE - Camera.vy;
        if (!def.tex) { ctx.fillStyle = "#080610"; ctx.fillRect(sx, sy, TILE + 1, TILE + 1); continue; }
        const im = Assets.img[def.tex];
        if (im) ctx.drawImage(im, sx, sy, TILE + 1, TILE + 1);
        else { ctx.fillStyle = "#3a6"; ctx.fillRect(sx, sy, TILE, TILE); }
        // subtle grid darkening at solid wall bases for depth
        if (def.solid && !def.liquid && !def.void && ty + 1 < map.h && !(TILE_DEF[map.grid[ty+1][tx]]||{}).solid) {
          ctx.fillStyle = rgba(0, 0, 0, 0.28);
          ctx.fillRect(sx, sy + TILE - 6, TILE + 1, 8);
        }
      }
    }
  },
};

/* ------------------------------------------------------------------ */
/* generation helpers                                                 */
/* ------------------------------------------------------------------ */
function blankGrid(w, h, ch) {
  const g = [];
  for (let y = 0; y < h; y++) g.push(new Array(w).fill(ch));
  return g;
}
function buildSolid(grid, props, w, h) {
  const solid = [];
  for (let y = 0; y < h; y++) {
    solid.push(new Array(w).fill(false));
    for (let x = 0; x < w; x++) {
      const def = TILE_DEF[grid[y][x]] || TILE_DEF['.'];
      if (def.solid) solid[y][x] = true;
    }
  }
  for (const p of props) {
    if (PROP_SOLID[p.type]) {
      const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
      if (ty >= 0 && ty < h && tx >= 0 && tx < w) solid[ty][tx] = true;
      // wide props block extra tiles
      if (p.type === 'house' || p.type === 'fountain' || p.type === 'boulder' || p.type === 'shrine') {
        for (let oy = -1; oy <= 0; oy++) for (let ox = -1; ox <= 1; ox++) {
          const yy = ty + oy, xx = tx + ox;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) solid[yy][xx] = true;
        }
      }
    }
  }
  return solid;
}
function px(tx) { return tx * TILE + TILE / 2; }

/* ------------------------------------------------------------------ */
/* MAP BUILDERS                                                       */
/* ------------------------------------------------------------------ */
const MAP_BUILDERS = {

  /* ---------------- TOWN ---------------- */
  town(flags) {
    const W = 30, H = 22;
    const g = blankGrid(W, H, '.');
    // outer tree/wall border
    for (let x = 0; x < W; x++) { g[0][x] = ','; g[H-1][x] = ','; }
    for (let y = 0; y < H; y++) { g[y][0] = ','; g[y][W-1] = ','; }
    // central plaza (stone)
    for (let y = 8; y < 14; y++) for (let x = 11; x < 19; x++) g[y][x] = 'B';
    // paths
    for (let x = 1; x < W - 1; x++) g[10][x] = g[11][x] = '=';
    for (let y = 1; y < H - 1; y++) g[y][14] = g[y][15] = '=';
    // pond
    for (let y = 3; y < 6; y++) for (let x = 3; x < 7; x++) g[y][x] = '~';
    // east gate opening (to field) keep path
    const props = [], npcs = [], enemySpawns = [], lights = [], portals = [], chests = [], items = [];
    // houses
    props.push({ x: px(5), y: px(16), type: 'house', data: { w: 130, h: 86, col: "#b58a5a", roof: "#8a3f3f" } });
    props.push({ x: px(24), y: px(6), type: 'house', data: { w: 120, h: 80, col: "#a88f6a", roof: "#5a7a8a" } });
    props.push({ x: px(24), y: px(17), type: 'house', data: { w: 130, h: 86, col: "#b0956a", roof: "#7a5a3a" } });
    // shop (merchant house)
    props.push({ x: px(6), y: px(6), type: 'house', data: { w: 120, h: 80, col: "#8a6a9a", roof: "#c8a24a" } });
    props.push({ x: px(8), y: px(7), type: 'shopSign' });
    // fountain (off the crossroads so paths stay clear)
    props.push({ x: px(18), y: px(8), type: 'fountain' });
    // decorations
    props.push({ x: px(11), y: px(8), type: 'lamp' }); lights.push({ x: px(11), y: px(8) - 54, r: 150, color: [255, 210, 120], flicker: 0.05 });
    props.push({ x: px(18), y: px(13), type: 'lamp' }); lights.push({ x: px(18), y: px(13) - 54, r: 150, color: [255, 210, 120], flicker: 0.05 });
    props.push({ x: px(3), y: px(19), type: 'crate' });
    props.push({ x: px(4), y: px(19), type: 'barrel' });
    props.push({ x: px(27), y: px(13), type: 'barrel' });
    for (const [fx, fy] of [[9, 9], [20, 9], [9, 14], [20, 14], [12, 6], [17, 16]])
      props.push({ x: px(fx), y: px(fy), type: 'flower' });
    for (const [fx, fy] of [[2, 2], [27, 2], [2, 13], [22, 20], [8, 20]])
      props.push({ x: px(fx), y: px(fy), type: 'tree' });
    props.push({ x: px(15), y: px(19), type: 'sign', data: { talk: 'sign_town' } });
    npcs.push({ x: px(14.5), y: px(8), type: 'elder', talk: 'elder', name: '촌장 에런' });
    npcs.push({ x: px(7), y: px(9), type: 'merchant', talk: 'merchant', name: '상인 보로', shop: true });
    npcs.push({ x: px(14), y: px(2), type: 'guard', talk: 'guard', name: '경비병' });
    npcs.push({ x: px(21), y: px(12), type: 'villager', talk: 'villager1', name: '마을 사람' });
    npcs.push({ x: px(10), y: px(15), type: 'girl', talk: 'villager2', name: '리나' });
    npcs.push({ x: px(19), y: px(18), type: 'sage', talk: 'sage', name: '현자 미라' });
    // signpost prop already; talk handled via nearest npc-like; add sign as npc for talk
    npcs.push({ x: px(15.4), y: px(19), type: null, talk: 'sign_town', name: '표지판', invisible: true });

    // east exit portal (to field) — wide band so it's easy to hit
    portals.push({ tx: W - 2, ty: 8, w: 2, h: 6, to: 'field', spawn: 'fromTown' });
    const solid = buildSolid(g, props, W, H);
    // ensure exit tiles walkable
    for (let y = 8; y < 14; y++) { solid[y][W - 1] = false; solid[y][W - 2] = false; }
    return { id: 'town', name: '알데미어 마을', w: W, h: H, grid: g, solid, props, npcs,
      enemySpawns, lights, portals, chests, items,
      music: 'town', ambient: [20, 24, 50, 0.10],
      entries: { start: { x: px(14.5), y: px(14) }, fromField: { x: px(27), y: px(11) } } };
  },

  /* ---------------- FIELD ---------------- */
  field(flags) {
    const W = 42, H = 30, seed = 1234;
    const rng = makeRng(seed);
    const g = blankGrid(W, H, '.');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (rng() < 0.18) g[y][x] = ',';
    // border of trees (props) — mark edge as grass, place tree props
    const props = [], npcs = [], enemySpawns = [], lights = [], portals = [], chests = [], items = [];
    // winding main path west->east
    let py2 = 14;
    for (let x = 1; x < W - 1; x++) {
      g[py2][x] = '='; g[py2 + 1][x] = '=';
      if (rng() < 0.3) py2 = clamp(py2 + (rng() < 0.5 ? -1 : 1), 6, H - 8);
    }
    // pond
    for (let y = 4; y < 9; y++) for (let x = 30; x < 37; x++)
      if (dist(x, y, 33, 6) < 3.6) g[y][x] = '~';
    // scatter trees around border + clusters
    for (let x = 0; x < W; x++) { if (rng() < 0.7) props.push({ x: px(x), y: px(0.6), type: rng()<0.5?'pine':'tree' });
      if (rng() < 0.7) props.push({ x: px(x), y: px(H - 0.6), type: rng()<0.5?'pine':'tree' }); }
    for (let y = 0; y < H; y++) {
      if (y < 12 || y > 15) {   // leave the exit bands (rows 12-15) open
        props.push({ x: px(0.5), y: px(y), type: rng()<0.5?'pine':'tree' });
        props.push({ x: px(W - 0.6), y: px(y), type: rng()<0.5?'pine':'tree' });
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = randInt(2, W - 3), y = randInt(2, H - 3);
      if (g[y][x] === '=' || Math.abs(y - 14) < 2) continue;
      const t = rng();
      props.push({ x: px(x), y: px(y), type: t < 0.35 ? 'tree' : t < 0.5 ? 'pine' : t < 0.65 ? 'rock' : t < 0.8 ? 'bush' : 'grasstuft' });
    }
    for (let i = 0; i < 24; i++) { const x = randInt(1, W-2), y = randInt(1, H-2);
      if (g[y][x] === '.' && rng() < 0.6) props.push({ x: px(x) + rand(-10,10), y: px(y), type: 'flower' }); }
    props.push({ x: px(3), y: px(12), type: 'sign', data: { talk: 'sign_forest' } });
    npcs.push({ x: px(3.4), y: px(12), type: null, talk: 'sign_forest', name: '표지판', invisible: true });
    // enemies
    const espots = [[10, 8], [14, 20], [20, 10], [24, 22], [30, 16], [18, 6], [26, 8], [12, 24], [34, 20]];
    for (const [x, y] of espots) enemySpawns.push({ x: px(x), y: px(y), type: rng() < 0.5 ? 'slime' : 'goblin' });
    // portals (wide bands)
    portals.push({ tx: 0, ty: 12, w: 2, h: 4, to: 'town', spawn: 'fromField' });
    portals.push({ tx: W - 2, ty: 12, w: 2, h: 4, to: 'forest', spawn: 'fromField' });
    const solid = buildSolid(g, props, W, H);
    for (let y = 12; y < 16; y++) { solid[y][0] = solid[y][1] = false; solid[y][W-1] = solid[y][W-2] = false; }
    return { id: 'field', name: '알데미어 들판', w: W, h: H, grid: g, solid, props, npcs,
      enemySpawns, lights, portals, chests, items,
      music: 'field', ambient: [30, 30, 60, 0.06],
      entries: { fromTown: { x: px(2), y: px(14) }, fromForest: { x: px(W - 3), y: px(14) } } };
  },

  /* ---------------- FOREST ---------------- */
  forest(flags) {
    const W = 38, H = 34, seed = 5678;
    const rng = makeRng(seed);
    const g = blankGrid(W, H, ',');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (rng() < 0.35) g[y][x] = '.';
    const props = [], npcs = [], enemySpawns = [], lights = [], portals = [], chests = [], items = [];
    // dense tree border + interior forest
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const edge = x < 2 || y < 2 || x > W - 3 || y > H - 3;
      const westGate = x < 2 && y >= 14 && y <= 17;   // keep the west entrance clear
      if (edge && !westGate) { props.push({ x: px(x), y: px(y), type: rng() < 0.6 ? 'pine' : 'tree' }); }
    }
    // clearing path west entrance -> center -> NE shrine
    let cy = 16;
    for (let x = 1; x < 20; x++) { g[cy][x] = 'd'; g[cy+1][x] = 'd'; if (rng()<0.35) cy=clamp(cy+(rng()<0.5?-1:1),8,H-9); }
    let cx = 20;
    for (let y = cy; y > 6; y--) { g[y][cx] = 'd'; g[y][cx+1] = 'd'; if (rng()<0.35) cx=clamp(cx+(rng()<0.5?-1:1),14,W-9); }
    // branch to chest area (SE deep)
    let bx = 20, by = 17;
    for (let y = 17; y < H - 4; y++) { g[y][bx] = 'd'; if (rng()<0.4) bx=clamp(bx+(rng()<0.5?-1:1),14,W-6); }
    // interior trees / rocks / webs
    for (let i = 0; i < 90; i++) {
      const x = randInt(2, W - 3), y = randInt(2, H - 3);
      if (g[y][x] === 'd') continue;
      const t = rng();
      if (t < 0.5) props.push({ x: px(x) + rand(-8, 8), y: px(y), type: rng() < 0.4 ? 'tree' : 'pine' });
      else if (t < 0.62) props.push({ x: px(x), y: px(y), type: 'rock' });
      else if (t < 0.72) props.push({ x: px(x), y: px(y), type: 'bush' });
      else if (t < 0.8) props.push({ x: px(x), y: px(y), type: 'mushroom_x' }); // handled? fallback flower
    }
    // shrine (NE)
    const shX = cx, shY = 6;
    props.push({ x: px(shX + 0.5), y: px(shY), type: 'shrine', data: { taken: flags.shrineTaken } });
    lights.push({ x: px(shX + 0.5), y: px(shY) - 60, r: 200, color: [120, 200, 255], flicker: 0.1 });
    npcs.push({ x: px(shX + 0.5), y: px(shY) + 0.6, type: null, talk: 'shrine', name: '고대의 제단', invisible: true, shrine: true });
    // sage near entrance
    npcs.push({ x: px(4), y: px(15), type: 'sage', talk: 'sage', name: '현자 미라' });
    props.push({ x: px(4), y: px(17), type: 'campfire' });
    lights.push({ x: px(4), y: px(17) - 10, r: 170, color: [255, 150, 60], flicker: 0.15 });
    // deep chest w/ dungeon key
    chests.push({ x: px(bx + 0.5), y: px(H - 5), loot: { key: 'dungeon_key' }, opened: flags.forestChest, locked: false, flag: 'forestChest' });
    // enemies
    const espots = [[10, 12], [14, 20], [8, 22], [18, 24], [22, 12], [24, 20], [16, 8], [28, 10], [12, 27], [26, 26], [20, 30], [30, 22]];
    for (const [x, y] of espots) {
      const r = rng(); enemySpawns.push({ x: px(x), y: px(y), type: r < 0.4 ? 'goblin' : r < 0.7 ? 'bat' : r < 0.9 ? 'mage' : 'orc' });
    }
    // portals: west->field, dungeon entrance (NE top) -> dungeon
    portals.push({ tx: 0, ty: 14, w: 2, h: 4, to: 'field', spawn: 'fromForest' });
    // dungeon entrance as a door prop near top-right
    const dEntX = W - 6, dEntY = 3;
    for (let y = 1; y < 4; y++) for (let x = W - 8; x < W - 3; x++) g[y][x] = 'W';
    for (let x = W - 7; x < W - 4; x++) { g[3][x] = 'C'; g[4][x] = 'C'; }
    props.push({ x: px(dEntX), y: px(dEntY + 1.4), type: 'door', data: { opened: false } });
    lights.push({ x: px(dEntX), y: px(dEntY), r: 130, color: [180, 100, 255], flicker: 0.1 });
    portals.push({ tx: dEntX, ty: dEntY + 1, w: 1, h: 1, to: 'dungeon', spawn: 'entrance', needFlag: 'canEnterDungeon',
      lockedMsg: '봉인된 문이다. 먼저 던전 열쇠를 찾아야 한다.', requireKey: 'dungeon_key' });
    const solid = buildSolid(g, props, W, H);
    for (let y = 14; y < 18; y++) { solid[y][0] = false; solid[y][1] = false; g[y][0] = 'd'; g[y][1] = 'd'; }
    solid[dEntY + 1][dEntX] = false;
    return { id: 'forest', name: '저주받은 숲', w: W, h: H, grid: g, solid, props, npcs,
      enemySpawns, lights, portals, chests, items,
      music: 'forest', ambient: [10, 26, 22, 0.35],
      entries: { fromField: { x: px(2), y: px(16) }, fromDungeon: { x: px(dEntX), y: px(dEntY + 2.4) } } };
  },

  /* ---------------- DUNGEON ---------------- */
  dungeon(flags) {
    const W = 34, H = 40, seed = 9012;
    const rng = makeRng(seed);
    const g = blankGrid(W, H, 'W');       // all wall, carve rooms
    const props = [], npcs = [], enemySpawns = [], lights = [], portals = [], chests = [], items = [];
    const rooms = [];
    function carveRoom(x, y, w, h) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
        if (i > 0 && j > 0 && i < W - 1 && j < H - 1) g[j][i] = 'D';
      rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    }
    function corridor(x1, y1, x2, y2) {
      let x = x1, y = y1;
      while (x !== x2) { g[y][x] = 'D'; g[y+1] && (g[y+1][x] = g[y+1][x] === 'W' ? 'D' : g[y+1][x]); x += sign(x2 - x); }
      while (y !== y2) { g[y][x] = 'D'; g[y][x+1] = g[y][x+1] === 'W' ? 'D' : g[y][x+1]; y += sign(y2 - y); }
    }
    // entrance room (top)
    carveRoom(13, 2, 8, 6);
    // a chain of rooms downward
    carveRoom(4, 10, 8, 7);
    carveRoom(22, 11, 8, 7);
    carveRoom(12, 19, 10, 7);
    carveRoom(4, 28, 9, 8);
    carveRoom(21, 28, 9, 8);
    // connect
    corridor(rooms[0].cx, rooms[0].y + rooms[0].h - 1, rooms[3].cx, rooms[3].cy);
    corridor(rooms[1].cx, rooms[1].cy, rooms[3].cx, rooms[3].cy);
    corridor(rooms[2].cx, rooms[2].cy, rooms[3].cx, rooms[3].cy);
    corridor(rooms[3].cx, rooms[3].cy, rooms[4].cx, rooms[4].cy);
    corridor(rooms[3].cx, rooms[3].cy, rooms[5].cx, rooms[5].cy);
    corridor(rooms[0].cx, rooms[0].cy, rooms[1].cx, rooms[1].cy);
    corridor(rooms[0].cx, rooms[0].cy, rooms[2].cx, rooms[2].cy);
    // torches along walls (scan floor tiles adjacent to wall)
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] === 'D' && g[y-1][x] === 'W' && rng() < 0.10) {
        props.push({ x: px(x), y: px(y) - 2, type: 'torch' });
        lights.push({ x: px(x), y: px(y) - 24, r: 150, color: [255, 140, 50], flicker: 0.2 });
      }
    }
    // decor: pillars, webs, barrels
    for (const r of rooms) {
      if (rng() < 0.6) { props.push({ x: px(r.x + 1), y: px(r.y + r.h - 2), type: 'pillar' });
        props.push({ x: px(r.x + r.w - 2), y: px(r.y + r.h - 2), type: 'pillar' }); }
      if (rng() < 0.5) props.push({ x: px(r.cx + 1), y: px(r.y + 1), type: 'web' });
      if (rng() < 0.5) props.push({ x: px(r.x + 1), y: px(r.cy), type: 'barrel' });
      if (rng() < 0.4) props.push({ x: px(r.cx), y: px(r.cy), type: 'gravestone' });
    }
    // entrance portal (back to forest) at top room
    portals.push({ tx: rooms[0].cx, ty: 2, w: 1, h: 1, to: 'forest', spawn: 'fromDungeon' });
    props.push({ x: px(rooms[0].cx), y: px(2.4), type: 'stairs' });
    // treasure chest (loot: gear) in room[1]
    chests.push({ x: px(rooms[1].cx), y: px(rooms[1].cy), loot: { item: pick(['chain_armor','iron_shield','power_ring']), gold: 80, potions: 2 }, opened: flags.dungChest1, flag: 'dungChest1' });
    chests.push({ x: px(rooms[2].cx), y: px(rooms[2].cy), loot: { item: 'potion_big', gold: 60, potions: 3 }, opened: flags.dungChest2, flag: 'dungChest2' });
    // stairs down to boss in bottom-center between rooms 4/5
    const bossX = 17, bossY = 37;
    for (let y = 35; y < 39; y++) for (let x = 15; x < 20; x++) if (x<W-1&&y<H-1) g[y][x] = 'D';
    corridor(rooms[4].cx, rooms[4].cy, bossX, 36);
    corridor(rooms[5].cx, rooms[5].cy, bossX, 36);
    props.push({ x: px(bossX), y: px(bossY), type: 'stairs' });
    lights.push({ x: px(bossX), y: px(bossY) - 10, r: 160, color: [180, 60, 220], flicker: 0.15 });
    portals.push({ tx: bossX, ty: bossY, w: 1, h: 1, to: 'boss', spawn: 'entrance' });
    // enemies in rooms
    for (const r of rooms.slice(1)) {
      const n = randInt(2, 3);
      for (let i = 0; i < n; i++) {
        const t = rng(); const type = t < 0.4 ? 'skeleton' : t < 0.65 ? 'wraith' : t < 0.85 ? 'mage' : 'orc';
        enemySpawns.push({ x: px(r.x + 1 + randInt(0, r.w - 3)), y: px(r.y + 1 + randInt(0, r.h - 3)), type });
      }
    }
    const solid = buildSolid(g, props, W, H);
    return { id: 'dungeon', name: '봉인된 던전', w: W, h: H, grid: g, solid, props, npcs,
      enemySpawns, lights, portals, chests, items,
      music: 'dungeon', ambient: [4, 2, 10, 0.78],
      entries: { entrance: { x: px(rooms[0].cx), y: px(5) }, fromBoss: { x: px(bossX), y: px(bossY) - 1 } } };
  },

  /* ---------------- BOSS ARENA ---------------- */
  boss(flags) {
    const W = 24, H = 20;
    const g = blankGrid(W, H, 'W');
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) g[y][x] = 'D';
    // lava border accents in corners
    for (const [cx2, cy2] of [[3,3],[W-4,3],[3,H-4],[W-4,H-4]])
      for (let y = cy2; y < cy2 + 2; y++) for (let x = cx2; x < cx2 + 2; x++) g[y][x] = 'L';
    const props = [], npcs = [], enemySpawns = [], lights = [], portals = [], chests = [], items = [];
    // pillars
    for (const [x, y] of [[5, 5], [W-6, 5], [5, H-6], [W-6, H-6]]) props.push({ x: px(x), y: px(y), type: 'pillar' });
    // torches
    for (const [x, y] of [[4, 2], [W-5, 2], [12, 2]]) { props.push({ x: px(x), y: px(y)+8, type: 'torch' });
      lights.push({ x: px(x), y: px(y), r: 170, color: [255, 90, 40], flicker: 0.25 }); }
    // entrance stairs (top) back up
    props.push({ x: px(12), y: px(2.4), type: 'stairs' });
    // boss spawn
    npcs.push({ x: px(12), y: px(7), type: null, talk: 'boss_intro', name: '심연의 군주', invisible: true, bossTrigger: true });
    lights.push({ x: px(12), y: px(H/2), r: 260, color: [150, 40, 200], flicker: 0.08 });
    const solid = buildSolid(g, props, W, H);
    return { id: 'boss', name: '심연의 옥좌', w: W, h: H, grid: g, solid, props, npcs,
      enemySpawns, lights, portals, chests, items,
      bossArena: true, music: 'boss', ambient: [16, 2, 20, 0.6],
      entries: { entrance: { x: px(12), y: px(15) } } };
  },
};

/* fallback prop for unknown types */
Props.mushroom_x = function (ctx, x, y) {
  ctx.fillStyle = "#8a4a3a"; ell(ctx, x, y - 8, 16, 10, "#a85a4a");
  ctx.fillStyle = "#e8d0b0"; rr(ctx, x - 3, y - 8, 6, 8, 2, "#e8d0b0");
  ctx.fillStyle = "#ffe0d0"; ell(ctx, x - 3, y - 11, 3, 2, "#ffe0d0");
};

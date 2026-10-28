/* 운빨존망겜 — render/renderer.js  (module RENDER)
 * UB.Render — everything drawn on the game canvas underneath the DOM HUD (DESIGN §6.2):
 *   layout (solo · co-op stacked in portrait · side by side when wide), reserved HUD bands, DPR ≤ 2;
 *   cached static layers (night sky, field island with cliff, sand path, slot tiles) rebuilt on resize;
 *   animated world (twinkling parallax sky, drifting clouds, shooting stars, path flow chevrons, portal swirl);
 *   units via UB.Sprites (idle bob desynced per copy, attack squash from 'atk', drop-in pop, glide on move,
 *   rarity tile glow, merge sparkle, myth-ingredient hint, fortune/paladin/chrono auras);
 *   monsters interpolated between ticks (alpha), HP bars, boss bar + name, hit flash, death pop + coin fly-up,
 *   hunt timer ring, lucky box; VFX per fx key from atk/aoe/chain/skill events (impacts deferred until the
 *   projectile lands), damage numbers, summon pillars, merge vortex, myth cinematic, boss entrance, danger
 *   vignettes, emotes, gift flights, time-stop overlay.
 * All public rects/points are CSS px relative to the canvas' top-left corner. */
(function (UB) {
  'use strict';

  var HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
  var TAU = Math.PI * 2;
  var D = UB.Data || {};
  var GEOM = D.GEOM || { W: 760, H: 460, GX: 80, GY: 80, CELL: 100, COLS: 6, ROWS: 3, SLOTS: 18,
    PATH: [[30, 30], [730, 30], [730, 430], [30, 430]], STACK: [[], [[0, 0]], [[-20, 4], [20, 4]], [[0, -16], [-22, 16], [22, 16]]] };
  var FW = GEOM.W, FH = GEOM.H, GX = GEOM.GX, GY = GEOM.GY, CELL = GEOM.CELL, COLS = GEOM.COLS, ROWS = GEOM.ROWS;
  var NS = COLS * ROWS;
  var UNITS = D.UNITS || {}, MONS = D.MONSTERS || {}, BAL = D.BAL || {};
  var BOX_TIME = BAL.BOX_TIME || 8, HUNT_TIME = BAL.HUNT_TIME || 30, LIMIT = BAL.MONSTER_LIMIT || 100;
  var RCOL = ['#c9d1d9', '#4da3ff', '#b46bff', '#ffb526', '#ff4d6d'];
  var RGLOW = ['#ffffff', '#8fd0ff', '#e0b8ff', '#ffe9a8', '#ffb3c1'];
  var RAINBOW = ['#ff4d6d', '#ff9a1f', '#ffe14a', '#5be37d', '#4dd2ff', '#8a6bff'];
  var INK = '#1b1030';

  // island visual extents (field units): surface −PAD…W+PAD, cliff below
  var PAD = 16, CLIFF = 30, SHADOW = 20;
  var VX0 = -PAD, VY0 = -PAD, VX1 = FW + PAD, VY1 = FH + PAD + CLIFF;
  var VW = VX1 - VX0, VH = VY1 - VY0;
  var USIZE = [0, 56, 48, 44], UY_OFF = 3;
  var SMAX = 1.9;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function X() { return UB.FX; }
  function SPR() { return UB.Sprites; }
  var errSeen = {};
  function report(e, where) {
    var key = where + ':' + (e && e.message);
    var t = Date.now();
    if (errSeen[key] && t - errSeen[key] < 3000) return;
    errSeen[key] = t;
    if (UB.reportError) UB.reportError(e, where);
  }

  // ── geometry tables ─────────────────────────────────────────
  var SCX = new Float32Array(NS), SCY = new Float32Array(NS);
  var UPX = new Float32Array(NS * 12), UPY = new Float32Array(NS * 12);
  (function () {
    for (var s = 0; s < NS; s++) {
      var col = s % COLS, row = Math.floor(s / COLS);
      SCX[s] = GX + CELL * (col + 0.5); SCY[s] = GY + CELL * (row + 0.5);
      for (var n = 1; n <= 3; n++) for (var k = 0; k < n; k++) {
        var off = GEOM.STACK[n][k];
        UPX[s * 12 + n * 3 + k] = SCX[s] + off[0]; UPY[s * 12 + n * 3 + k] = SCY[s] + off[1] + UY_OFF;
      }
    }
  })();
  var SEGS = [], PLEN = 0;
  (function () {
    var P = GEOM.PATH;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
      SEGS.push({ x: a[0], y: a[1], ux: dx / len, uy: dy / len, len: len, s: PLEN, ang: Math.atan2(dy, dx) });
      PLEN += len;
    }
  })();
  var PP = { x: 0, y: 0, ang: 0 };
  function pathXY(d) {
    d %= PLEN; if (d < 0) d += PLEN;
    for (var i = 0; i < SEGS.length; i++) {
      var g = SEGS[i];
      if (d < g.s + g.len || i === SEGS.length - 1) { var t = d - g.s; PP.x = g.x + g.ux * t; PP.y = g.y + g.uy * t; PP.ang = g.ang; return PP; }
    }
    return PP;
  }

  // ── field orientation ("upright frame") ──
  // Everything the renderer draws lives in a per-field upright frame (u → screen right, v → screen down, field
  // units). Normally it is the sim frame; on tall portrait screens the solo field is turned 90° clockwise (sim x → v,
  // sim y → FH − u) so the 760×460 board fills the screen. Sim positions are converted once, where the renderer reads
  // them (events, monsters, slots, box, path); sprites, particles, text and gravity stay upright either way.
  function makeGeo(rot) {
    var g = { rot: rot, uw: rot ? FH : FW, uh: rot ? FW : FH }, s, n, k;
    g.vx0 = -PAD; g.vy0 = -PAD; g.vx1 = g.uw + PAD; g.vy1 = g.uh + PAD + CLIFF; g.vw = g.vx1 - g.vx0; g.vh = g.vy1 - g.vy0;
    g.scx = new Float32Array(NS); g.scy = new Float32Array(NS); g.tlx = new Float32Array(NS); g.tly = new Float32Array(NS);
    g.upx = new Float32Array(NS * 12); g.upy = new Float32Array(NS * 12);
    for (s = 0; s < NS; s++) {
      var col = s % COLS, row = Math.floor(s / COLS);
      g.scx[s] = rot ? FH - SCY[s] : SCX[s]; g.scy[s] = rot ? SCX[s] : SCY[s];
      g.tlx[s] = rot ? FH - GY - CELL * (row + 1) : GX + CELL * col; g.tly[s] = rot ? GX + CELL * col : GY + CELL * row;
      for (n = 1; n <= 3; n++) for (k = 0; k < n; k++) {
        var off = GEOM.STACK[n][k];
        g.upx[s * 12 + n * 3 + k] = g.scx[s] + off[0]; g.upy[s * 12 + n * 3 + k] = g.scy[s] + off[1] + UY_OFF;
      }
    }
    var P0 = GEOM.PATH[0], P2 = GEOM.PATH[2];
    g.grid = rot ? [FH - GY - ROWS * CELL, GX, ROWS * CELL, COLS * CELL] : [GX, GY, COLS * CELL, ROWS * CELL];
    g.path = rot ? [FH - P2[1], P0[0], FH - P0[1], P2[0]] : [P0[0], P0[1], P2[0], P2[1]];
    g.portal = rot ? [FH - P0[1], P0[0]] : [P0[0], P0[1]];
    return g;
  }
  var GEO0 = makeGeo(0), GEO1 = makeGeo(1), GEO = [GEO0, GEO0];
  var PU = { x: 0, y: 0, ang: 0 };
  /** sim path position d → upright frame of geometry g */
  function pathU(g, d) {
    var q = pathXY(d);
    if (!g.rot) { PU.x = q.x; PU.y = q.y; PU.ang = q.ang; }
    else { PU.x = FH - q.y; PU.y = q.x; PU.ang = q.ang + Math.PI / 2; if (PU.ang > Math.PI) PU.ang -= TAU; }
    return PU;
  }
  /** sim (x, y) on field p → upright u / v */
  function UX(p, x, y) { return GEO[p] && GEO[p].rot ? FH - y : x; }
  function UY(p, x, y) { return GEO[p] && GEO[p].rot ? x : y; }
  var DIRR = { r: 'd', d: 'l', l: 'u', u: 'r' };
  function UDIR(p, d) { return GEO[p] && GEO[p].rot ? (DIRR[d] || d) : d; }

  // ── module state ────────────────────────────────────────────
  var canvas = null, ctx = null, cssW = 0, cssH = 0, dpr = 1, DW = 0, DH = 0;
  var reserved = { top: 0, bottom: 0 };
  var viewOpt = { myIdx: 0, mode: 'solo' };
  var settings = { dmgNumbers: true, shake: true, quality: 'high', autoQuality: true };
  var FIELDS = [], FBP = [null, null], nFieldsLaid = -1, needLayout = true, layoutMode = 'solo';
  var now = 0, rt = 0, curAlpha = 1, lastGame = null, frameNo = 0;
  var sel = null, drag = null;
  var reduced = false, inited = false, spritesReady = false;
  var high = true;
  var lastFrameMs = 0;
  var S = {};                                   // FX sprite ids
  var SKYIMG = { tw: null, sp: null }, PIL_W = [44, 54, 66, 92, 104], PIL_H = [150, 190, 250, 560, 640], PIL_DUR = [0.6, 0.65, 0.8, 1.25, 1.55];
  var sky = null, islandOX = 0, islandOY = 0, islandCache = [];
  // INTEGRATION (main.js): partner connection badge on the co-op name plate (UB.Render.setNet)
  var netInfo = { rtt: null, unstable: false, ai: false, takeover: false };
  // INTEGRATION (main.js): solo field re-fit into the area a UI sheet leaves free (UB.Render.setFocus)
  var FOC = { rect: null, anim: null };
  var tileGlow = [], tileMyth = [], vigRed = null, vigDark = null, spot = null, clouds = [], holyBed = null, chev = null;

  function PState() {
    this.atkT = new Float64Array(54); this.face = new Int8Array(54); this.born = new Float64Array(54);
    this.cx = new Float32Array(54); this.cy = new Float32Array(54);
    this.pend = new Float64Array(NS); this.moved = new Float64Array(NS);
    this.prevU = new Array(NS); this.prevN = new Int8Array(NS);
    this.monMap = new Map(); this.flash = new Map(); this.bossDisp = new Map();
    this.merge = new Uint8Array(NS); this.ingr = new Uint8Array(NS); this.fortune = new Uint8Array(NS);
    this.paladin = false; this.chrono = -1; this.hintDirty = true;
    this.emoteRef = null; this.emoteT0 = -9; this.boxId = 0; this.boxT0 = -9;
    this.tsI = 0; this.tsT0 = -9; this.tsSlot = 0; this.portal = 0; this.portalRed = 0;
    this.count = 0; this.countShown = 0; this.lod = 0; this.focusT0 = -9; this.glowCv = null; this.glowDirty = true; this.glowK = 0; this.glowOX = 0; this.glowOY = 0;
    this.reset();
  }
  PState.prototype.reset = function () {
    this.atkT.fill(-9); this.face.fill(0); this.born.fill(-9); this.cx.fill(NaN); this.cy.fill(NaN);
    this.pend.fill(-1); this.moved.fill(-9); for (var i = 0; i < NS; i++) this.prevU[i] = null; this.prevN.fill(0);
    this.monMap.clear(); this.flash.clear(); this.bossDisp.clear();
    this.merge.fill(0); this.ingr.fill(0); this.fortune.fill(0); this.paladin = false; this.chrono = -1; this.hintDirty = true;
    this.emoteRef = null; this.emoteT0 = -9; this.boxId = 0; this.boxT0 = -9; this.tsI = 0; this.tsT0 = -9;
    this.portal = 0; this.portalRed = 0; this.count = 0; this.countShown = 0; this.glowDirty = true; this.focusT0 = -9;
  };
  var PS = [new PState(), new PState()];
  var vig = { danger: 0, boss: 0, warnT: -9, bossWarnT: -9, dim: 0 };

  // ═══════════════════════════ INIT / SPRITES ═══════════════════════════
  function initSprites() {
    var F = X();
    if (!F || spritesReady) return;
    F.init();
    var g = function (c, c2) { return F.sid('glow', c, c2); };
    S.glowW = g('#ffffff'); S.glowY = g('#ffcf3a', '#fff8d8'); S.glowO = g('#ff8a1a', '#fff0c0'); S.glowR = g('#ff3a2a', '#ffd0a0');
    S.glowB = g('#4dc8ff', '#effcff'); S.glowP = g('#a86bff', '#f3e8ff'); S.glowG = g('#4be07a', '#eaffea'); S.glowPk = g('#ff4d8d', '#ffe2ee');
    S.glowV = g('#7a2aff', '#e8d0ff'); S.glowT = g('#38e8a0', '#e0fff0');
    S.softW = F.sid('soft', '#ffffff'); S.softB = F.sid('soft', '#8fe0ff'); S.softP = F.sid('soft', '#c79bff'); S.softPk = F.sid('soft', '#ffa8d8');
    S.softY = F.sid('soft', '#ffe58a'); S.softG = F.sid('soft', '#8af5b0');
    S.sparkW = F.sid('spark', '#ffffff'); S.sparkY = F.sid('spark', '#ffd23a', '#fffbe0'); S.sparkB = F.sid('spark', '#5fd0ff', '#ffffff');
    S.sparkP = F.sid('spark', '#b46bff', '#ffffff'); S.sparkPk = F.sid('spark', '#ff6aa8', '#ffffff'); S.sparkG = F.sid('spark', '#5be37d', '#ffffff');
    S.sparkO = F.sid('spark', '#ff8a2a', '#fff3c0'); S.sparkR = F.sid('spark', '#ff3a4a', '#ffe0e0');
    S.twinkle = F.sid('twinkle', '#cfe0ff'); S.twinkleY = F.sid('twinkle', '#ffe9a8'); S.twinkleP = F.sid('twinkle', '#ffc8f0');
    S.puffW = F.sid('puff', '#f4f0ff'); S.puffG = F.sid('puff', '#b0a6c4'); S.puffD = F.sid('puff', '#7a6e8e'); S.puffO = F.sid('puff', '#ff8a2a');
    S.puffR = F.sid('puff', '#ff4a1a'); S.puffY = F.sid('puff', '#ffcf3a'); S.puffGr = F.sid('puff', '#5ad05a'); S.puffTox = F.sid('puff', '#7ae04a');
    S.puffV = F.sid('puff', '#6a2ab0'); S.puffB = F.sid('puff', '#bfeeff'); S.puffPk = F.sid('puff', '#ff9ad6'); S.puffBr = F.sid('puff', '#c8a070');
    S.ringW = F.sid('ring', '#ffffff'); S.ringY = F.sid('ring', '#ffcf3a', '#fffbe0'); S.ringB = F.sid('ring', '#5fd0ff'); S.ringO = F.sid('ring', '#ff8a2a', '#fff3c0');
    S.ringP = F.sid('ring', '#b46bff'); S.ringG = F.sid('ring', '#5be37d'); S.ringR = F.sid('ring', '#ff3a4a', '#ffd0d0'); S.ringPk = F.sid('ring', '#ff6aa8');
    S.ringV = F.sid('ring', '#8a3aff', '#e0c8ff');
    S.shockW = F.sid('shock', '#ffffff'); S.shockY = F.sid('shock', '#ffb526', '#fff6d0'); S.shockB = F.sid('shock', '#7fdcff');
    S.shockO = F.sid('shock', '#ff7a1a', '#fff0c0'); S.shockPk = F.sid('shock', '#ff4d8d', '#ffe8f2'); S.shockR = F.sid('shock', '#ff2a3a', '#ffd8d8');
    S.shockV = F.sid('shock', '#8a3aff', '#f0e0ff'); S.shockG = F.sid('shock', '#5be37d', '#efffef');
    S.discB = F.sid('disc', '#9fe6ff'); S.discTox = F.sid('disc', '#7ae04a'); S.discV = F.sid('disc', '#5a1aa0'); S.discY = F.sid('disc', '#ffd86a');
    S.shardB = F.sid('shard', '#6fd6ff'); S.shardW = F.sid('shard', '#d8f6ff');
    S.flameO = F.sid('flame', '#ff5a1a', '#ffc23a'); S.flameR = F.sid('flame', '#e8202a', '#ff8a2a'); S.flameB = F.sid('flame', '#2a8aff', '#a8f0ff');
    S.star5Y = F.sid('star5', '#ffcf3a'); S.star5Pk = F.sid('star5', '#ff6aa8'); S.star5W = F.sid('star5', '#ffffff'); S.star5B = F.sid('star5', '#6fd6ff');
    S.conf = RAINBOW.map(function (c) { return F.sid('confetti', c); });
    S.bubbleG = F.sid('bubble', '#7ae04a'); S.bubbleB = F.sid('bubble', '#8fe0ff'); S.bubbleTox = F.sid('bubble', '#a8ff5a');
    S.snow = F.sid('snow', '#9fe6ff'); S.leaf = F.sid('leaf', '#5ad16a'); S.leafL = F.sid('leaf', '#a8ec6a');
    S.debris = F.sid('debris', '#6a5a5a'); S.debrisL = F.sid('debris', '#a8906a'); S.debrisI = F.sid('debris', '#bfefff');
    S.dot = F.sid('dot', '#ffffff');
    S.streakW = F.sid('streak', '#ffffff'); S.streakY = F.sid('streak', '#ffc23a', '#fffbe0'); S.streakB = F.sid('streak', '#5fd0ff', '#ffffff');
    S.streakG = F.sid('streak', '#5be37d', '#efffef'); S.streakP = F.sid('streak', '#b46bff', '#f6eaff'); S.streakO = F.sid('streak', '#ff6a1a', '#fff0b0');
    S.streakV = F.sid('streak', '#9a4aff', '#f0e0ff'); S.streakTox = F.sid('streak', '#7ae04a', '#f0ffe0');
    S.ray = [F.sid('ray', '#fff1b0'), F.sid('ray', '#ffd23a'), F.sid('ray', '#ffffff')]; S.rayWheel = F.sid('raywheel', '#fff1b0'); S.reticle = F.sid('reticle', '#ff3a4a');
    S.rayR = RAINBOW.map(function (c) { return F.sid('ray', c); });
    S.pillar = [F.sid('pillar', '#e8eef6', '#ffffff'), F.sid('pillar', '#4da3ff', '#a8dcff'), F.sid('pillar', '#a86bff', '#e0c0ff'),
      F.sid('pillar', '#ffb526', '#ffe9a8'), F.sid('pillar', '#ff4d8d', '#ffd0e0')];
    S.pillarR = RAINBOW.map(function (c) { return F.sid('pillar', c, '#ffffff'); });
    S.pillarHoly = F.sid('pillar', '#ffcf3a', '#fff6c0');
    S.shadow = F.sid('shadow');
    S.swirlP = F.sid('swirl', '#a86bff', '#ffd8ff'); S.swirlR = F.sid('swirl', '#ff3a5a', '#ffd0a0'); S.swirlV = F.sid('swirl', '#7a2aff', '#d8b8ff');
    S.swirlY = F.sid('swirl', '#ffcf3a', '#ffffff'); S.swirlPk = F.sid('swirl', '#ff6aa8', '#ffffff'); S.swirlB = F.sid('swirl', '#5fd0ff', '#ffffff');
    S.crescent = F.sid('crescent', '#b46bff'); S.crescentW = F.sid('crescent', '#ffffff');
    S.cross = F.sid('cross', '#ffcf3a'); S.skull = F.sid('skull');
    S.chevron = F.sid('chevron', '#a87a40'); S.chevronC = F.sid('chevron', '#5fd0ff');
    S.scorch = F.sid('scorch', '#2a1408'); S.frost = F.sid('frost', '#8fdcff'); S.puddle = F.sid('puddle', '#5ad04a'); S.decalV = F.sid('scorch', '#2a0a4a');
    S.dial = F.sid('dial', '#ffcf3a');
    S.arrow = F.sid('p_arrow'); S.bolt = F.sid('p_bolt'); S.windarrow = F.sid('p_windarrow'); S.shuriken = F.sid('p_shuriken');
    S.bomb = F.sid('p_bomb'); S.cannonball = F.sid('p_cannonball'); S.fireball = F.sid('p_fireball'); S.frostorb = F.sid('p_frostorb');
    S.hammer = F.sid('p_hammer'); S.mace = F.sid('p_mace'); S.globTox = F.sid('p_glob', '#6ad83a'); S.globPlague = F.sid('p_glob', '#3ae0a0');
    S.orbHoly = F.sid('p_orb', '#ffcf3a', '#ffffff'); S.orbB = F.sid('p_orb', '#5fd0ff', '#ffffff'); S.voidorb = F.sid('p_void');
    S.clock = F.sid('p_clock'); S.card = F.sid('p_card'); S.coin = F.sid('coin'); S.gem = F.sid('gem');
    S.orbR = [0, 1, 2, 3, 4].map(function (r) { return F.sid('p_orb', RCOL[r], '#ffffff'); });
    S.die = [0]; S.dieG = [0];
    for (var i = 1; i <= 6; i++) { S.die.push(F.sid('die' + i)); S.dieG.push(F.sid('die' + i, 'gold')); }
    S.clover = F.sid('clover', '#5be37d'); S.arrowUp = F.sid('arrowUp', '#5be37d'); S.arrowUpY = F.sid('arrowUp', '#ffcf3a');
    S.sparkR5 = [S.sparkW, S.sparkB, S.sparkP, S.sparkY, S.sparkPk]; S.ringR5 = [S.ringW, S.ringB, S.ringP, S.ringY, S.ringPk];
    S.glowR5 = [S.glowW, S.glowB, S.glowP, S.glowY, S.glowPk]; S.swirlR5 = [S.swirlB, S.swirlB, S.swirlP, S.swirlY];
    S.ringMy = [S.ringPk, S.ringY, S.ringB];
    SKYIMG.tw = [S.twinkle, S.twinkleY, S.twinkleP];
    SKYIMG.sp = [S.softPk, S.softB, S.softY, S.softP];
    buildProjKinds();
    spritesReady = true;
  }

  // ── projectile kinds (per unit fx key) ──
  // spr, size (field units), dur (s @ 250 units), arc (height), spin (rad/s; 0 = face motion), trail sprite, trail len,
  // glow sprite, impact kind, shadow (lobbed), flameTrail
  var PK = {};
  function buildProjKinds() {
    var ix = 0;
    function k(name, o) { o.name = name; o.ix = ix++; PK[name] = o; }
    k('arrow', { spr: S.arrow, size: 30, dur: 0.16, arc: 12, trail: S.streakW, tl: 30, imp: 'pierce' });
    k('bolt', { spr: S.bolt, size: 27, dur: 0.11, arc: 4, trail: S.streakB, tl: 36, imp: 'pierce' });
    k('windarrow', { spr: S.windarrow, size: 42, dur: 0.15, arc: 8, trail: S.streakG, tl: 52, glow: S.glowG, imp: 'wind', leaves: true });
    k('ice', { spr: S.shardB, size: 24, dur: 0.15, arc: 10, trail: S.streakB, tl: 26, imp: 'ice', point: true });
    k('frostorb', { spr: S.frostorb, size: 28, dur: 0.2, arc: 20, trail: S.streakB, tl: 30, glow: S.glowB, imp: 'none' });
    k('frostnova', { spr: S.snow, size: 30, dur: 0.17, arc: 0, spin: 9, trail: S.streakB, tl: 40, glow: S.glowB, imp: 'none' });
    k('hammer', { spr: S.hammer, size: 28, dur: 0.18, arc: 34, spin: 16, imp: 'bonk', shadow: true });
    k('mace', { spr: S.mace, size: 26, dur: 0.18, arc: 26, spin: 11, imp: 'clank', shadow: true });
    k('coin', { spr: S.coin, size: 18, dur: 0.17, arc: 30, spin: 0.001, flip: true, trail: S.streakY, tl: 18, imp: 'coin' });
    k('card', { spr: S.card, size: 20, dur: 0.13, arc: 6, spin: 22, trail: S.streakW, tl: 22, imp: 'card' });
    k('bomb', { spr: S.bomb, size: 24, dur: 0.26, arc: 72, spin: 7, imp: 'none', shadow: true, fuse: true });
    k('cannon', { spr: S.cannonball, size: 24, dur: 0.22, arc: 46, imp: 'none', shadow: true, trail: S.streakW, tl: 20, muzzle: 'smoke' });
    k('fire', { spr: S.fireball, size: 34, dur: 0.18, arc: 10, glow: S.glowO, imp: 'none', flame: S.flameO });
    k('fireball', { spr: S.fireball, size: 48, dur: 0.2, arc: 16, glow: S.glowO, imp: 'none', flame: S.flameO });
    k('poison', { spr: S.globTox, size: 22, dur: 0.2, arc: 34, spin: 3, imp: 'splat', shadow: true });
    k('star', { spr: S.star5Y, size: 24, dur: 0.18, arc: 14, spin: 9, trail: S.streakY, tl: 30, glow: S.glowY, imp: 'star' });
    k('dice', { spr: S.die[1], size: 24, dur: 0.2, arc: 40, spin: 12, imp: 'none', dice: true, shadow: true });
    k('plague', { spr: S.globPlague, size: 28, dur: 0.2, arc: 26, spin: 2, trail: S.streakTox, tl: 26, glow: S.glowT, imp: 'none' });
    k('holy', { spr: S.orbHoly, size: 34, dur: 0.15, arc: 0, trail: S.streakY, tl: 44, glow: S.glowY, imp: 'holy' });
    k('void', { spr: S.voidorb, size: 34, dur: 0.22, arc: 10, trail: S.streakV, tl: 36, imp: 'void' });
    k('clock', { spr: S.clock, size: 28, dur: 0.16, arc: 8, spin: 6, trail: S.streakY, tl: 26, imp: 'clock' });
    k('slash', { spr: S.shuriken, size: 24, dur: 0.1, arc: 0, spin: 34, trail: S.streakP, tl: 34, imp: 'slash' });
  }

  function buildStatic() {
    if (!HAS_DOM) return;
    var F = X();
    // tile glow per rarity (128 px sprite, drawn scaled over a tile)
    tileGlow = [];
    for (var r = 0; r < 5; r++) tileGlow.push(makeTileGlow(RCOL[r], RGLOW[r], r));
    tileMyth = RAINBOW.map(function (c) { return makeTileGlow(c, '#ffffff', 4); });
    vigRed = makeVignette('#ff1430'); vigDark = makeVignette('#05010f');
    holyBed = [makeHolyBed(0), makeHolyBed(1)];
    chev = [S.chevron, S.chevronC].map(function (id) { return [0, 1, 2, 3].map(function (r) { return rotSprite(F.img(id), r); }); });
    spot = makeSpot();
    clouds = [makeCloud(1), makeCloud(3)];
    void F;
  }
  function makeTileGlow(col, glow, r) {
    var F = X(), cv = F.mk(128, 128), c = cv.getContext('2d');
    c.save();
    c.shadowColor = col; c.shadowBlur = r >= 2 ? 14 : 9;
    F.rrect(c, 14, 14, 100, 100, 22);
    c.lineWidth = r >= 3 ? 5 : 4; c.strokeStyle = F.rgba(col, r === 0 ? 0.55 : 0.95); c.stroke();
    c.restore();
    var g = c.createRadialGradient(64, 70, 6, 64, 64, 62);
    g.addColorStop(0, F.rgba(glow, r === 0 ? 0.16 : 0.38)); g.addColorStop(0.7, F.rgba(col, r === 0 ? 0.08 : 0.2)); g.addColorStop(1, F.rgba(col, 0));
    F.rrect(c, 16, 16, 96, 96, 20); c.fillStyle = g; c.fill();
    F.rrect(c, 18, 18, 92, 92, 18); c.lineWidth = 1.5; c.strokeStyle = F.rgba('#ffffff', r === 0 ? 0.25 : 0.45); c.stroke();
    return cv;
  }
  // cached per-field tile layer (rebuilt on board change / rescale): rarity glows 일반–전설 (static), fortune
  // neighbourhood aura, paladin holy bed — one integer blit per frame instead of ~20 scaled blits + path fills
  var GLM = 34;                                   // layer margin around the slot grid (field units; holy bed reaches 30)
  function buildGlowLayer(L, Pl, st) {
    var F = X(), k = L.k, G = L.g, R = G.grid, ox = Math.floor((R[0] - GLM) * k), oy = Math.floor((R[1] - GLM) * k);
    var w = Math.ceil((R[2] + GLM * 2) * k) + 2, h = Math.ceil((R[3] + GLM * 2) * k) + 2;
    var cv = st.glowCv && st.glowCv.width === w && st.glowCv.height === h ? st.glowCv : F.mk(w, h), c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
    c.setTransform(k, 0, 0, k, -ox, -oy);
    c.globalAlpha = 1;
    if (st.paladin) {
      c.globalAlpha = 0.62;
      c.drawImage(holyBed[G.rot ? 1 : 0], R[0] - 30, R[1] - 30, R[2] + 60, R[3] + 60);
      c.globalAlpha = 1;
    }
    for (var s = 0; s < NS; s++) {
      var cx = G.tlx[s], cy = G.tly[s];
      if (st.fortune[s] === 1) {
        c.globalAlpha = 0.27; c.fillStyle = '#ffd84a';
        F.rrect(c, cx + 3, cy + 3, CELL - 6, CELL - 6, 18); c.fill();
        c.globalAlpha = 1;
      }
      var u = Pl.slots[s].u, def = u && UNITS[u];
      if (!def || def.r >= 4) continue;
      c.globalAlpha = def.r === 3 ? 0.93 : 1;
      c.drawImage(tileGlow[def.r], cx - 8, cy - 8, CELL + 16, CELL + 16);
      c.globalAlpha = 1;
    }
    st.glowCv = cv; st.glowOX = ox; st.glowOY = oy; st.glowK = k; st.glowDirty = false;
  }
  // per-scale caches of animated tile sprites at device size (1:1 integer blits): 12 myth hue frames, 15 dial ticks
  var TCS = [];
  function tileCache(k) {
    for (var q = 0; q < TCS.length; q++) if (TCS[q].k === k) return TCS[q];
    var TC = { k: k, myth: [], dial: null };
    TCS.push(TC); if (TCS.length > 3) TCS.shift();
    var F = X(), d = Math.round((CELL + 16) * k), i;
    for (i = 0; i < 12; i++) {
      var cv = F.mk(d, d), c = cv.getContext('2d'), h0 = i >> 1;
      c.drawImage(tileMyth[h0], 0, 0, d, d);
      if (i & 1) { c.globalAlpha = 0.5; c.drawImage(tileMyth[(h0 + 1) % 6], 0, 0, d, d); }
      TC.myth.push(cv);
    }
    // chrono dial: 60 ticks with a 90° symmetry → 15 frames of 6° (it "ticks" like a clock)
    var dd = Math.round(130 * k), dimg = F.img(S.dial);
    TC.dial = [];
    for (i = 0; i < 15; i++) {
      var dc = F.mk(dd + 2, dd + 2), x = dc.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.translate((dd + 2) / 2, (dd + 2) / 2); x.rotate(i * Math.PI / 30); x.globalAlpha = 0.38;
      x.drawImage(dimg, -dd / 2, -dd / 2, dd, dd);
      TC.dial.push(dc);
    }
    return TC;
  }
  function makeHolyBed(rot) {        // golden aura around the whole slot grid (paladin buff), baked into the glow layer
    var F = X(), W = (rot ? ROWS : COLS) * CELL + 60, H = (rot ? COLS : ROWS) * CELL + 60, sc = 0.5, cv = F.mk(W * sc, H * sc), c = cv.getContext('2d');
    c.scale(sc, sc);
    c.save(); c.shadowColor = '#ffd84a'; c.shadowBlur = 26;
    F.rrect(c, 22, 22, W - 44, H - 44, 30); c.lineWidth = 7; c.strokeStyle = 'rgba(255,220,110,0.95)'; c.stroke();
    c.restore();
    F.rrect(c, 22, 22, W - 44, H - 44, 30); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,235,0.95)'; c.stroke();
    for (var i = 0; i < 16; i++) {
      var t = i / 16, x = 22 + t * (W - 44);
      c.fillStyle = 'rgba(255,246,200,0.9)';
      c.beginPath(); c.arc(x, 22, 3, 0, TAU); c.arc(x, H - 22, 3, 0, TAU); c.fill();
    }
    return cv;
  }
  function rotSprite(src, quarter) {    // axis-aligned pre-rotated copy (quarter turns) → no rotation at draw time
    var F = X(), cv = F.mk(src.width, src.height), c = cv.getContext('2d');
    c.translate(src.width / 2, src.height / 2); c.rotate(quarter * Math.PI / 2); c.drawImage(src, -src.width / 2, -src.height / 2);
    return cv;
  }
  function makeVignette(col) {
    var F = X(), cv = F.mk(256, 256), c = cv.getContext('2d');
    var g = c.createRadialGradient(128, 128, 64, 128, 128, 160);
    g.addColorStop(0, F.rgba(col, 0)); g.addColorStop(0.35, F.rgba(col, 0.2)); g.addColorStop(0.7, F.rgba(col, 0.62)); g.addColorStop(1, F.rgba(col, 0.95));
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    return cv;
  }
  function makeSpot() {
    var F = X(), cv = F.mk(256, 256), c = cv.getContext('2d');
    var g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(6,2,18,0)'); g.addColorStop(0.16, 'rgba(6,2,18,0)'); g.addColorStop(0.42, 'rgba(6,2,18,0.72)'); g.addColorStop(1, 'rgba(6,2,18,0.86)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    return cv;
  }
  function makeCloud(seed) {
    var F = X(), cv = F.mk(320, 120), c = cv.getContext('2d'), s = seed * 9301 + 49297;
    function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (var i = 0; i < 9; i++) {
      var x = 50 + r() * 220, y = 50 + r() * 30, rad = 26 + r() * 36;
      var g = c.createRadialGradient(x, y - rad * 0.3, 0, x, y, rad);
      g.addColorStop(0, 'rgba(200,170,255,0.55)'); g.addColorStop(0.6, 'rgba(140,100,220,0.3)'); g.addColorStop(1, 'rgba(120,80,200,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
    }
    return cv;
  }

  // ═══════════════════════════ SKY ═══════════════════════════
  var STARS = [], SPARKS = [], SHOOT = { t: -9, x: 0, y: 0, vx: 0, vy: 0, next: 4 };
  function seedSky() {
    STARS.length = 0; SPARKS.length = 0;
    for (var i = 0; i < 46; i++) STARS.push({ x: Math.random(), y: Math.random(), s: rnd(5, 13), ph: rnd(0, TAU), w: rnd(0.8, 2.4), z: Math.random() < 0.35 ? 2 : 1, c: i % 7 === 0 ? 1 : (i % 11 === 0 ? 2 : 0) });
    for (i = 0; i < 22; i++) SPARKS.push({ x: Math.random(), y: Math.random(), s: rnd(6, 16), ph: rnd(0, TAU), v: rnd(6, 16), c: i % 4 });
  }
  var cloudsS = [];
  function buildSky() {
    var F = X();
    cloudsS = clouds.map(function (cl) {
      var cw = Math.round(Math.max(DW * 0.55, 260 * dpr)), cv = F.mk(cw, Math.round(cw * 0.375));
      cv.getContext('2d').drawImage(cl, 0, 0, cv.width, cv.height);
      return cv;
    });
    sky = F.mk(DW, DH);
    var c = sky.getContext('2d'), w = DW, h = DH, m = Math.max(w, h), i;
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0c0622'); g.addColorStop(0.45, '#1c0d44'); g.addColorStop(1, '#2d1764');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    var blobs = [[0.15, 0.22, 0.7, '#6a32c8', 0.28], [0.88, 0.6, 0.55, '#ff4d8d', 0.12], [0.5, 1.05, 0.8, '#3e6bff', 0.2], [0.75, 0.05, 0.5, '#4a2aa8', 0.22]];
    for (i = 0; i < blobs.length; i++) {
      var b = blobs[i], rg = c.createRadialGradient(b[0] * w, b[1] * h, 0, b[0] * w, b[1] * h, b[2] * m);
      rg.addColorStop(0, F.rgba(b[3], b[4])); rg.addColorStop(1, F.rgba(b[3], 0));
      c.fillStyle = rg; c.fillRect(0, 0, w, h);
    }
    // faint star dust
    var s = 1234;
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (i = 0; i < Math.round(w * h / 2600); i++) {
      c.fillStyle = 'rgba(255,255,255,' + (0.15 + r() * 0.45).toFixed(2) + ')';
      var sz = (r() < 0.9 ? 1 : 2) * Math.max(1, dpr * 0.75);
      c.fillRect(Math.floor(r() * w), Math.floor(r() * h), sz, sz);
    }
    // moon
    var mx = w * 0.86, my = Math.max(h * 0.09, 40 * dpr), mr = Math.max(16, Math.min(w, h) * 0.055);
    var mg = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4.2);
    mg.addColorStop(0, 'rgba(255,236,190,0.35)'); mg.addColorStop(0.4, 'rgba(255,200,240,0.1)'); mg.addColorStop(1, 'rgba(255,200,240,0)');
    c.fillStyle = mg; c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    var md = c.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, mr * 0.1, mx, my, mr);
    md.addColorStop(0, '#fffaf0'); md.addColorStop(0.7, '#ffe9bf'); md.addColorStop(1, '#f2c98a');
    c.fillStyle = md; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    c.fillStyle = 'rgba(214,168,110,0.35)';
    [[0.3, -0.2, 0.22], [-0.35, 0.25, 0.16], [0.1, 0.45, 0.12], [-0.2, -0.45, 0.1]].forEach(function (q) {
      c.beginPath(); c.arc(mx + q[0] * mr, my + q[1] * mr, q[2] * mr, 0, TAU); c.fill();
    });
    // distant hills / castle silhouettes
    var hy = h * 0.88;
    function hills(base, amp, f1, f2, ph, col) {     // smooth rolling silhouette (quadratic through midpoints)
      var n = 14, px = [], py = [];
      for (var q = 0; q <= n; q++) { px.push(q / n * w); py.push(base + Math.sin(q * f1 + ph) * amp + Math.sin(q * f2 + ph * 2) * amp * 0.45); }
      c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(px[0], py[0]);
      for (q = 1; q < n; q++) c.quadraticCurveTo(px[q], py[q], (px[q] + px[q + 1]) / 2, (py[q] + py[q + 1]) / 2);
      c.lineTo(px[n], py[n]); c.lineTo(w, h); c.closePath(); c.fill();
    }
    hills(hy, h * 0.02, 0.9, 2.3, 0, '#1a0c3e');
    c.fillStyle = '#140932';
    var tx = w * 0.12, tw = Math.max(10, w * 0.035), th = h * 0.07;
    for (i = 0; i < 3; i++) {
      var bx = tx + i * tw * 1.3, bh = th * (i === 1 ? 1.35 : 1);
      c.fillRect(bx, hy - bh, tw, bh + h);
      c.beginPath(); c.moveTo(bx - tw * 0.15, hy - bh); c.lineTo(bx + tw / 2, hy - bh - tw * 1.1); c.lineTo(bx + tw * 1.15, hy - bh); c.fill();
      c.fillStyle = 'rgba(255,214,120,0.55)'; c.fillRect(bx + tw * 0.38, hy - bh * 0.6, tw * 0.24, tw * 0.32); c.fillStyle = '#140932';
    }
    hills(h * 0.935, h * 0.014, 1.3, 2.9, 1, '#100728');
  }
  // device-px inner rects of the islands drawn this frame (sky details under them are invisible)
  var HIDR = new Float32Array(8), hidN = 0;
  function skyHidden() {
    hidN = 0;
    if (!lastGame || !FIELDS.length) return false;
    for (var i = 0; i < FIELDS.length && i < 2; i++) {
      var L = FIELDS[i], k = L.k, o = i * 4;
      var G = L.g;
      HIDR[o] = L.dx + (G.vx0 + 26) * k; HIDR[o + 1] = L.dy + (G.vy0 + 26) * k; HIDR[o + 2] = L.dx + (G.vx1 - 26) * k; HIDR[o + 3] = L.dy + (G.vy1 - 8) * k;
      hidN++;
    }
    return hidN > 0;
  }
  function underIsland(x, y) {
    for (var i = 0; i < hidN; i++) { var o = i * 4; if (x > HIDR[o] && x < HIDR[o + 2] && y > HIDR[o + 1] && y < HIDR[o + 3]) return true; }
    return false;
  }
  function drawSky(dtR) {
    var F = X();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (sky && !DBG.noSky) ctx.drawImage(sky, 0, 0); else { ctx.fillStyle = '#1c0d44'; ctx.fillRect(0, 0, DW, DH); }
    if (!spritesReady || DBG.noSky) return;
    var w = DW, h = DH, i, sh = F.SH, px = sh.x * dpr * 0.25, py = sh.y * dpr * 0.25;
    // clouds (slow parallax)
    for (i = 0; i < cloudsS.length; i++) {
      var cc = cloudsS[i], cw = cc.width, sp = 4 + i * 3;
      var cx = ((rt * sp * dpr + i * w * 0.53) % (w + cw)) - cw, cy = h * (0.18 + i * 0.27);
      ctx.globalAlpha = 0.16 + 0.06 * i;
      ctx.drawImage(cc, Math.round(cx + px), Math.round(cy + py));
    }
    // twinkling stars (pre-scaled 1:1 blits; the ones hidden behind an island are skipped)
    var tw = SKYIMG.tw, hid = skyHidden();
    for (i = 0; i < STARS.length; i++) {
      var st = STARS[i], a = 0.35 + 0.65 * Math.abs(Math.sin(rt * st.w + st.ph));
      var sx = ((st.x * w + rt * st.z * 2.5 * dpr) % w) + px * st.z, sy = st.y * h * 0.92 + py * st.z;
      if (hid && underIsland(sx, sy)) continue;
      var si = F.simg(tw[st.c], st.s * dpr * (0.6 + 0.4 * a));
      if (!si) continue;
      ctx.globalAlpha = a * (st.z === 2 ? 0.95 : 0.6);
      ctx.drawImage(si, Math.round(sx - si.width / 2), Math.round(sy - si.height / 2));
    }
    // floating sparkles (additive)
    if (high && crowd < 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      var sp2 = SKYIMG.sp;
      for (i = 0; i < SPARKS.length; i++) {
        var q = SPARKS[i], yy = ((q.y * h - rt * q.v * dpr) % h + h) % h, xx = q.x * w + Math.sin(rt * 0.6 + q.ph) * 18 * dpr;
        if (hid && underIsland(xx, yy)) continue;
        var al = 0.25 + 0.25 * Math.sin(rt * 1.7 + q.ph), s3 = F.simg(sp2[q.c], q.s * dpr);
        if (!s3) continue;
        ctx.globalAlpha = al;
        ctx.drawImage(s3, Math.round(xx - s3.width / 2), Math.round(yy - s3.height / 2));
      }
      // shooting star
      if (rt > SHOOT.next) {
        SHOOT.t = rt; SHOOT.x = rnd(0.1, 0.8) * w; SHOOT.y = rnd(0.02, 0.3) * h;
        var ang = rnd(0.35, 0.6), spd = rnd(700, 1000) * dpr;
        SHOOT.vx = Math.cos(ang) * spd; SHOOT.vy = Math.sin(ang) * spd; SHOOT.next = rt + rnd(6, 11);
      }
      var su = (rt - SHOOT.t) / 0.7;
      if (su >= 0 && su < 1) {
        var img = F.img(S.streakW), L = 160 * dpr, th = 6 * dpr, ex = SHOOT.x + SHOOT.vx * (rt - SHOOT.t), ey = SHOOT.y + SHOOT.vy * (rt - SHOOT.t);
        var spd2 = Math.sqrt(SHOOT.vx * SHOOT.vx + SHOOT.vy * SHOOT.vy), ux = SHOOT.vx / spd2, uy = SHOOT.vy / spd2;
        ctx.globalAlpha = Math.sin(su * Math.PI) * 0.9;
        ctx.setTransform(ux * L / img.width, uy * L / img.width, -uy * th / img.height, ux * th / img.height, ex, ey);
        ctx.drawImage(img, -img.width, -img.height / 2);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    void dtR;
  }

  // ═══════════════════════════ ISLAND (static) ═══════════════════════════
  function islandPath(c, grow, G) {
    var g = grow || 0;
    G = G || GEO0;
    X().rrect(c, G.vx0 - g, G.vy0 - g, G.uw + PAD * 2 + g * 2, G.uh + PAD * 2 + g * 2, 38 + g);
  }
  function buildIsland(k, G) {
    G = G || GEO0;
    var VX0 = G.vx0, VY0 = G.vy0, VX1 = G.vx1, VW = G.vw, VH = G.vh, FW = G.uw, FH = G.uh;    // upright frame
    var F = X(), x0 = Math.floor((VX0 - 6) * k), y0 = Math.floor((VY0 - 6) * k);
    var w = Math.ceil((VW + 12) * k) + 2, h = Math.ceil((VH + SHADOW + 12) * k) + 2;
    var cv = F.mk(w, h), c = cv.getContext('2d'), i, j, s = 777;
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    c.setTransform(k, 0, 0, k, -x0, -y0);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // drop shadow + cliff body
    c.save();
    c.shadowColor = 'rgba(6,0,22,0.55)'; c.shadowBlur = 22 * k; c.shadowOffsetY = 16 * k;
    F.rrect(c, VX0, VY0 + CLIFF, FW + PAD * 2, FH + PAD * 2, 38);
    c.fillStyle = '#5a3420'; c.fill();
    c.restore();
    // cliff strata
    c.save();
    F.rrect(c, VX0, VY0 + CLIFF, FW + PAD * 2, FH + PAD * 2, 38); c.clip();
    var cg = c.createLinearGradient(0, FH + PAD - 10, 0, FH + PAD + CLIFF);
    cg.addColorStop(0, '#8a5634'); cg.addColorStop(0.5, '#6e4128'); cg.addColorStop(1, '#4a2a1a');
    c.fillStyle = cg; c.fillRect(VX0 - 4, FH, VW + 8, PAD + CLIFF + 8);
    c.strokeStyle = 'rgba(40,18,8,0.45)'; c.lineWidth = 2.2;
    for (j = 0; j < 2; j++) {
      c.beginPath();
      for (i = 0; i <= 40; i++) { var xx = VX0 + i / 40 * VW, yy = FH + PAD + 9 + j * 9 + Math.sin(i * 1.7 + j * 2) * 1.6; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
      c.stroke();
    }
    for (i = 0; i < 46; i++) {
      var sx = VX0 + 10 + r() * (VW - 20), sy = FH + PAD + 5 + r() * (CLIFF - 8), sr = 2.5 + r() * 4.5;
      c.fillStyle = r() < 0.5 ? '#a07a58' : '#7a5a40';
      c.beginPath(); c.ellipse(sx, sy, sr * 1.3, sr, 0, 0, TAU); c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(40,18,8,0.5)'; c.stroke();
    }
    // side faces (left/right) darker
    var sg = c.createLinearGradient(VX0, 0, VX1, 0);
    sg.addColorStop(0, 'rgba(20,6,0,0.35)'); sg.addColorStop(0.08, 'rgba(20,6,0,0)'); sg.addColorStop(0.92, 'rgba(20,6,0,0)'); sg.addColorStop(1, 'rgba(20,6,0,0.35)');
    c.fillStyle = sg; c.fillRect(VX0, FH, VW, PAD + CLIFF + 4);
    c.restore();
    // hanging roots
    c.strokeStyle = '#3e2414'; c.lineWidth = 2;
    for (i = 0; i < 16; i++) {
      var rx = VX0 + 40 + r() * (VW - 80), rl = 8 + r() * 14;
      c.beginPath(); c.moveTo(rx, FH + PAD + 2); c.quadraticCurveTo(rx + (r() - 0.5) * 8, FH + PAD + rl * 0.6, rx + (r() - 0.5) * 6, FH + PAD + rl); c.stroke();
    }
    // surface
    c.save();
    islandPath(c, 0, G);
    var gg = c.createLinearGradient(0, VY0, 0, FH + PAD);
    gg.addColorStop(0, '#52d07e'); gg.addColorStop(0.55, '#43bd6c'); gg.addColorStop(1, '#36a85d');
    c.fillStyle = gg; c.fill();
    c.clip();
    for (i = 0; i < 160; i++) {                       // soft grass patches
      var px = VX0 + r() * VW, py = VY0 + r() * (FH + PAD * 2), pr = 8 + r() * 30;
      c.fillStyle = r() < 0.5 ? 'rgba(110,230,150,0.16)' : 'rgba(30,120,60,0.16)';
      c.beginPath(); c.ellipse(px, py, pr * 1.4, pr, r() * 3, 0, TAU); c.fill();
    }
    // garden bed behind the slot grid
    F.rrect(c, G.grid[0] - 14, G.grid[1] - 14, G.grid[2] + 28, G.grid[3] + 28, 26);
    c.fillStyle = 'rgba(20,90,45,0.20)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(160,255,190,0.25)'; c.stroke();
    // path band
    var P0 = [G.path[0], G.path[1]], pw = G.path[2] - G.path[0], ph = G.path[3] - G.path[1];
    F.rrect(c, P0[0], P0[1], pw, ph, 14);
    c.lineWidth = 54; c.strokeStyle = 'rgba(20,70,30,0.35)'; c.stroke();     // grass shade around path
    F.rrect(c, P0[0], P0[1], pw, ph, 14);
    c.lineWidth = 50; c.strokeStyle = '#b88a4c'; c.stroke();
    F.rrect(c, P0[0], P0[1], pw, ph, 14);
    c.lineWidth = 43; c.strokeStyle = '#e9c58b'; c.stroke();
    F.rrect(c, P0[0], P0[1], pw, ph, 14);
    c.lineWidth = 26; c.strokeStyle = 'rgba(250,228,180,0.55)'; c.stroke();
    // worn wheel tracks + pebbles
    c.lineWidth = 2; c.strokeStyle = 'rgba(170,120,60,0.22)';
    F.rrect(c, P0[0] - 9, P0[1] - 9, pw + 18, ph + 18, 22); c.stroke();
    F.rrect(c, P0[0] + 9, P0[1] + 9, pw - 18, ph - 18, 8); c.stroke();
    for (i = 0; i < 170; i++) {
      var d = r() * PLEN, q = pathU(G, d), off = (r() - 0.5) * 36, nx = -Math.sin(q.ang), ny = Math.cos(q.ang);
      var bx = q.x + nx * off, by = q.y + ny * off, br = 1.2 + r() * 2.6;
      c.fillStyle = r() < 0.5 ? 'rgba(196,150,90,0.75)' : 'rgba(255,240,205,0.8)';
      c.beginPath(); c.ellipse(bx, by, br * 1.3, br, r() * 3, 0, TAU); c.fill();
    }
    // grass tufts (avoiding the path band)
    for (i = 0; i < 260; i++) {
      var tx = VX0 + r() * VW, ty = VY0 + r() * (FH + PAD * 2);
      if (onPath(G, tx, ty, 30) || onTiles(G, tx, ty, 6)) continue;
      var tl = 4 + r() * 5;
      c.strokeStyle = r() < 0.6 ? 'rgba(30,120,60,0.75)' : 'rgba(160,250,180,0.7)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(tx - 2.5, ty); c.lineTo(tx - 3.5, ty - tl); c.moveTo(tx, ty); c.lineTo(tx, ty - tl * 1.25); c.moveTo(tx + 2.5, ty); c.lineTo(tx + 3.8, ty - tl); c.stroke();
    }
    // tufts poking over the path edges
    for (i = 0; i < 70; i++) {
      var dd = r() * PLEN, qq = pathU(G, dd), side = r() < 0.5 ? -1 : 1, nx2 = -Math.sin(qq.ang) * side, ny2 = Math.cos(qq.ang) * side;
      var ex = qq.x + nx2 * 25, ey = qq.y + ny2 * 25;
      c.strokeStyle = 'rgba(40,150,70,0.9)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - nx2 * 6 + (r() - 0.5) * 4, ey - ny2 * 6 - 2); c.moveTo(ex + 2, ey); c.lineTo(ex - nx2 * 5 + 3, ey - ny2 * 5 - 3); c.stroke();
    }
    // flowers
    var FL = ['#ffffff', '#ffe14a', '#ff9ad6', '#a8dcff'];
    for (i = 0; i < 70; i++) {
      var fx = VX0 + 6 + r() * (VW - 12), fy = VY0 + 6 + r() * (FH + PAD * 2 - 12);
      if (onPath(G, fx, fy, 30) || onTiles(G, fx, fy, 10)) continue;
      var fc = FL[Math.floor(r() * FL.length)], fr = 2 + r() * 1.6;
      for (j = 0; j < 5; j++) {
        var fa = j / 5 * TAU;
        c.fillStyle = fc; c.beginPath(); c.arc(fx + Math.cos(fa) * fr, fy + Math.sin(fa) * fr, fr * 0.8, 0, TAU); c.fill();
      }
      c.fillStyle = '#ffb526'; c.beginPath(); c.arc(fx, fy, fr * 0.6, 0, TAU); c.fill();
    }
    // little rocks
    for (i = 0; i < 12; i++) {
      var ox = VX0 + 10 + r() * (VW - 20), oy = VY0 + 10 + r() * (FH + PAD * 2 - 20);
      if (onPath(G, ox, oy, 32) || onTiles(G, ox, oy, 12)) continue;
      var orr = 3 + r() * 3;
      c.fillStyle = '#8a8ea8'; c.beginPath(); c.ellipse(ox, oy, orr * 1.4, orr, 0, 0, TAU); c.fill();
      c.lineWidth = 1.4; c.strokeStyle = 'rgba(27,16,48,0.6)'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(ox - orr * 0.4, oy - orr * 0.35, orr * 0.5, orr * 0.3, 0, 0, TAU); c.fill();
    }
    c.restore();
    // surface rim: top light, bottom overhang
    c.save();
    islandPath(c, 0, G);
    c.lineWidth = 3; c.strokeStyle = 'rgba(190,255,200,0.55)'; c.stroke();
    c.restore();
    c.save();
    c.beginPath();
    for (i = 0; i <= 60; i++) {
      var hx = VX0 + 30 + i / 60 * (VW - 60), hy = FH + PAD + 1 + (i % 2 ? 4.5 : 1.5) + Math.sin(i * 0.8) * 1.2;
      if (i) c.lineTo(hx, hy); else c.moveTo(hx, hy);
    }
    c.lineWidth = 5; c.strokeStyle = '#2e9c58'; c.stroke();
    c.restore();
    // slot tiles
    for (var t = 0; t < NS; t++) {
      var x = G.tlx[t] + 6, y = G.tly[t] + 6, ts = CELL - 12;
      F.rrect(c, x, y + 5, ts, ts, 16); c.fillStyle = 'rgba(16,70,36,0.55)'; c.fill();
      F.rrect(c, x, y, ts, ts, 16);
      var tg = c.createLinearGradient(0, y, 0, y + ts);
      tg.addColorStop(0, '#9be8a6'); tg.addColorStop(1, '#73d088');
      c.fillStyle = tg; c.fill();
      c.lineWidth = 2.2; c.strokeStyle = 'rgba(30,110,60,0.55)'; c.stroke();
      F.rrect(c, x + 3, y + 3, ts - 6, ts - 6, 13); c.lineWidth = 1.8; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.beginPath(); c.moveTo(x + 8, y + 6); c.lineTo(x + ts * 0.55, y + 6); c.lineTo(x + 8, y + ts * 0.5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(20,90,45,0.18)'; c.beginPath(); c.ellipse(x + ts / 2, y + ts * 0.8, ts * 0.32, ts * 0.09, 0, 0, TAU); c.fill();
    }
    // portal stone base (top-left path corner)
    var PX = G.portal[0], PY = G.portal[1];
    c.beginPath(); c.arc(PX, PY + 3, 33, 0, TAU); c.fillStyle = 'rgba(20,6,40,0.45)'; c.fill();
    c.beginPath(); c.arc(PX, PY, 32, 0, TAU);
    var pg = c.createRadialGradient(PX - 8, PY - 10, 4, PX, PY, 34);
    pg.addColorStop(0, '#9a8ab8'); pg.addColorStop(1, '#4a3a6a');
    c.fillStyle = pg; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(PX, PY, 24, 0, TAU); c.fillStyle = '#1a0830'; c.fill();
    for (i = 0; i < 8; i++) {
      var ra = i / 8 * TAU;
      c.fillStyle = 'rgba(220,190,255,0.85)';
      c.beginPath(); c.arc(PX + Math.cos(ra) * 28.5, PY + Math.sin(ra) * 28.5, 1.8, 0, TAU); c.fill();
    }
    islandOX = x0; islandOY = y0;
    return cv;
  }
  /** cached island canvas for a field's scale + orientation (≤ 3 kept: two co-op scales, or a sheet opening/closing
   *  on the solo board never rebuild twice) */
  function islandFor(L) {
    var k = L.k, rot = L.g.rot ? 1 : 0, i, c;
    for (i = 0; i < islandCache.length; i++) { c = islandCache[i]; if (Math.abs(c.k - k) < 1e-6 && c.rot === rot) return c; }
    var cv = buildIsland(k, L.g);
    c = { k: k, rot: rot, cv: cv, ox: islandOX, oy: islandOY, grey: null };
    islandCache.push(c);
    if (islandCache.length > 3) islandCache.shift();
    return c;
  }
  /** desaturated + blue-tinted copy of an island (time stop): one extra 1:1 blit instead of a 'saturation' blend
   *  pass (a non-separable blend mode costs ~1.2 ms per field on a CPU rasterizer) */
  function islandGrey(c) {
    if (!c) return null;
    if (c.grey) return c.grey;
    var src = c.cv, w = src.width, h = src.height, cv = X().mk(w, h), x = cv.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0);
    try {
      var id = x.getImageData(0, 0, w, h), d = id.data;
      for (var i = 0; i < d.length; i += 4) {
        var L = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d[i] = L * 0.78 + 8; d[i + 1] = L * 0.84 + 12; d[i + 2] = Math.min(255, L * 1.02 + 40);
      }
      x.putImageData(id, 0, 0);
    } catch (e) { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); }
    c.grey = cv;
    return cv;
  }
  function onPath(G, x, y, half) {
    var P = G.path;
    var inOuter = x > P[0] - half && x < P[2] + half && y > P[1] - half && y < P[3] + half;
    var inInner = x > P[0] + half && x < P[2] - half && y > P[1] + half && y < P[3] - half;
    return inOuter && !inInner;
  }
  function onTiles(G, x, y, m) { var R = G.grid; return x > R[0] - m && x < R[0] + R[2] + m && y > R[1] - m && y < R[1] + R[3] + m; }

  // ═══════════════════════════ LAYOUT ═══════════════════════════
  function fieldCount(game) {
    var n = viewOpt.mode === 'solo' ? 1 : 2;
    if (game && game.players) n = Math.min(n, Math.max(1, game.players.length));
    return n;
  }
  function layout(n) {
    FIELDS.length = 0; FBP[0] = FBP[1] = null; GEO[0] = GEO[1] = GEO0;
    nFieldsLaid = n; needLayout = false;
    if (!cssW || !cssH) return;
    var top = clamp(reserved.top || 0, 0, cssH * 0.45), bot = clamp(reserved.bottom || 0, 0, cssH * 0.45);
    var aw = cssW, ah = Math.max(60, cssH - top - bot), M = cssW < 500 ? 3 : 10, plate = 22, gap = 8, s, i;
    var mine = viewOpt.myIdx === 1 ? 1 : 0, other = 1 - mine, G = GEO0, VW = G.vw, VH = G.vh;
    var boxes = [];
    if (n === 1) {
      // solo: the board turns upright when that makes it substantially bigger (tall portrait screens)
      var sA = Math.min((aw - 2 * M) / VW, (ah - 2 * M) / VH, SMAX);
      var sB = Math.min((aw - 2 * M) / GEO1.vw, (ah - 2 * M) / GEO1.vh, SMAX);
      if (settings.rotate !== false && sB > sA * 1.15) { G = GEO1; s = sB; } else s = sA;
      boxes.push({ p: mine, bx: (aw - G.vw * s) / 2, by: top + (ah - G.vh * s) / 2, s: s, plate: false, g: G });
      layoutMode = 'solo';
    } else {
      var s1 = Math.min((aw - 2 * M) / VW, (ah - 2 * M - 2 * plate - gap) / (2 * VH), SMAX);
      var s2 = Math.min((aw - 3 * M) / (2 * VW), (ah - 2 * M - plate) / VH, SMAX);
      if (s2 > s1 * 1.04) {
        layoutMode = 'side';
        // wide screens leave height to spare: my board grows into it, the partner's shrinks (≥ 72 % of mine)
        var hLim = Math.min((ah - 2 * M - plate) / VH, SMAX), sm = s2, sp = s2;
        if (hLim > s2 * 1.08) {
          var cand = Math.min(hLim, (aw - 3 * M) / (VW * 1.72));
          if (cand > s2 * 1.05) { sm = cand; sp = Math.min(cand, (aw - 3 * M) / VW - cand); }
        }
        var tw = VW * (sm + sp) + M, bx0 = (aw - tw) / 2;
        var bym = top + (ah - (VH * sm + plate)) / 2 + plate, byp = top + (ah - (VH * sp + plate)) / 2 + plate;
        boxes.push({ p: mine, bx: bx0, by: bym, s: sm, plate: true, g: G });
        boxes.push({ p: other, bx: bx0 + VW * sm + M, by: byp, s: sp, plate: true, g: G });
      } else {
        s = s1; layoutMode = 'stack';
        var th = 2 * (VH * s + plate) + gap, by1 = top + (ah - th) / 2;
        boxes.push({ p: other, bx: (aw - VW * s) / 2, by: by1 + plate, s: s, plate: true, g: G });
        boxes.push({ p: mine, bx: (aw - VW * s) / 2, by: by1 + plate + VH * s + gap + plate, s: s, plate: true, g: G });
      }
    }
    for (i = 0; i < boxes.length; i++) {
      var b = boxes[i], g = b.g, L = { p: b.p, mine: b.p === mine, s: b.s, k: b.s * dpr, x: 0, y: 0, ox: 0, oy: 0, dx: 0, dy: 0, plate: null, g: g,
        base: { s: b.s, bx: b.bx, by: b.by } };
      L.ox = Math.round((b.bx - g.vx0 * b.s) * dpr); L.oy = Math.round((b.by - g.vy0 * b.s) * dpr);
      L.x = L.ox / dpr; L.y = L.oy / dpr;
      if (b.plate) L.plate = { x: L.x + g.vx0 * b.s + 8, y: L.y + g.vy0 * b.s - plate, w: g.vw * b.s - 16, h: plate - 3 };
      FIELDS.push(L); FBP[b.p] = L; GEO[b.p] = g;
    }
    // per-field clip (device px) so big effects never spill into the other field
    if (FIELDS.length === 2) {
      var A = FIELDS[0], Bf = FIELDS[1];
      if (layoutMode === 'stack') {
        var cut = Math.round(((A.y + (A.g.vy1 + SHADOW * 0.5) * A.s) + Bf.plate.y) / 2 * dpr);
        A.clip = [0, 0, DW, cut]; Bf.clip = [0, cut, DW, DH - cut];
      } else {
        var mid = Math.round(((A.x + A.g.vx1 * A.s) + (Bf.x + Bf.g.vx0 * Bf.s)) / 2 * dpr);
        A.clip = [0, 0, mid, DH]; Bf.clip = [mid, 0, DW - mid, DH];
      }
    }
    if (FOC.rect && layoutMode === 'solo' && FIELDS[0]) { var T = focusTarget(FIELDS[0]); geom(FIELDS[0], T.s, T.bx, T.by); FOC.anim = null; }
    if (FIELDS.length && spritesReady) {
      var k = FIELDS[0].k;
      for (i = 0; i < FIELDS.length; i++) FIELDS[i].isl = islandFor(FIELDS[i]);
      for (i = 0; i < 2; i++) PS[i].glowDirty = true;
      warm();
    }
  }
  // ── focus: animated pan/zoom of the solo field (CSS px boxes of the island's visual extent) ──
  function geom(L, s, bx, by) {
    L.s = s; L.k = s * dpr;
    L.ox = Math.round((bx - L.g.vx0 * s) * dpr); L.oy = Math.round((by - L.g.vy0 * s) * dpr);
    L.x = L.ox / dpr; L.y = L.oy / dpr;
  }
  function focusTarget(L) {
    var B = L.base, R = FOC.rect, VW = L.g.vw, VH = L.g.vh;
    if (!R) return B;
    var M = cssW < 500 ? 4 : 10, w0 = VW * B.s, h0 = VH * B.s;
    var f = Math.min(1, (R.w - 2 * M) / w0, (R.h - 2 * M) / h0);
    f = clamp(f, 0.62, 1);                       // past ~60 % it is better to let the sheet cover the far edge
    var s = B.s * f, w = VW * s, h = VH * s;
    var bx = R.x + (R.w - w) / 2, by = R.y + (R.h - h) / 2;
    if (h > R.h - 2 * M) by = R.edge === 'top' ? R.y + R.h - h - M : R.y + M;
    if (w > R.w - 2 * M) bx = R.edge === 'left' ? R.x + R.w - w - M : R.x + M;
    if (f === 1 && Math.abs(bx - B.bx) < 1 && Math.abs(by - B.by) < 1) return B;
    return { s: s, bx: bx, by: by };
  }
  function focusNow() { return typeof performance !== 'undefined' ? performance.now() / 1000 : 0; }
  function setFocus(r, snap) {
    FOC.rect = r && r.w > 40 && r.h > 40 ? { x: +r.x || 0, y: +r.y || 0, w: +r.w, h: +r.h, edge: r.edge || 'bottom' } : null;
    var L = layoutMode === 'solo' ? FIELDS[0] : null;
    if (!L || !L.base) { FOC.anim = null; return; }
    var T = focusTarget(L), from = { s: L.s, bx: L.x + L.g.vx0 * L.s, by: L.y + L.g.vy0 * L.s };
    if (Math.abs(T.s - from.s) < 1e-6 && Math.abs(T.bx - from.bx) < 0.5 && Math.abs(T.by - from.by) < 0.5) { FOC.anim = null; return; }
    if (snap || reduced) { geom(L, T.s, T.bx, T.by); FOC.anim = null; focusSettle(L); return; }
    FOC.anim = { from: from, to: T, t0: focusNow(), dur: FOC.rect ? 0.42 : 0.34 };
  }
  function focusStep() {
    var A = FOC.anim, L = FIELDS[0];
    if (!A || !L || layoutMode !== 'solo') { FOC.anim = null; return; }
    var u = clamp((focusNow() - A.t0) / A.dur, 0, 1), e = 1 - Math.pow(1 - u, 3);
    geom(L, lerp(A.from.s, A.to.s, e), lerp(A.from.bx, A.to.bx, e), lerp(A.from.by, A.to.by, e));
    if (u >= 1) { FOC.anim = null; focusSettle(L); }
  }
  function focusSettle(L) {                     // crisp static layers at the final scale (cached per scale)
    if (spritesReady && (!L.isl || Math.abs(L.isl.k - L.k) > 1e-6)) L.isl = islandFor(L);
    warm();
  }
  var warmKey = '';
  /** pre-build unit + monster sprite buckets for every field scale on screen (co-op fields may differ) */
  function warm() {
    var Sp = SPR();
    if (!Sp || !Sp.warmAsync || !FIELDS.length) return;
    var key = FIELDS.map(function (L) { return L.s.toFixed(3); }).join(',') + '|' + dpr;
    if (key === warmKey) return;
    warmKey = key;
    var units = [], pairs = [], seen = {};
    FIELDS.forEach(function (L) {
      var s = L.s, sk = s.toFixed(3);
      if (seen[sk]) return;
      seen[sk] = 1;
      units.push(USIZE[1] * s, USIZE[2] * s, USIZE[3] * s);
      for (var t in MONS) pairs.push([t, 2 * (MONS[t].size || 16) * s]);   // each monster only at its own size
    });
    try {
      Sp.warmAsync({ units: units, pairs: pairs, dpr: dpr }).catch(function () {});
    } catch (e) { report(e, 'Render.warm'); }
  }

  // ═══════════════════════════ EFFECTS POOL ═══════════════════════════
  var E_PROJ = 1, E_TRACER = 2, E_BEAM = 3, E_CHAIN = 4, E_SKYBOLT = 5, E_BREATH = 6, E_METEOR = 7, E_PILLAR = 8,
    E_VORTEX = 9, E_ORB = 10, E_MYTH = 11, E_BOSSIN = 12, E_BH = 13, E_SMITE = 15, E_DICE = 16,
    E_CORPSE = 17, E_SLASH = 18, E_ZONE = 19, E_GIFT = 20, E_RAYS = 21, E_BOXOPEN = 22;
  var EFX = [], EPOOL = [], ECAP = 420;
  function efx(type, p, dur) {
    if (EFX.length >= ECAP) return null;
    var e = EPOOL.pop() || {};
    e.type = type; e.p = p; e.t0 = now; e.dur = dur; e.done = false;
    e.x = 0; e.y = 0; e.x2 = 0; e.y2 = 0; e.r = 0; e.a = 0; e.b = 0; e.c = 0; e.v = 0; e.u = null; e.s = 0; e.k = null;
    e.ref = null; e.pts = null; e.seed = (Math.random() * 1e6) | 0; e.fired = false; e.mine = false; e.big = false;
    EFX.push(e);
    return e;
  }
  var projCount = 0;
  function projCap() { return high ? 180 : 70; }

  // timed callbacks for rare events (merge / myth / boss); per-attack deferral uses the typed queue below
  var LQ = [];
  function later(delay, fn) { LQ.push({ at: now + delay, fn: fn }); }
  var DQ = [], DQT = new Float64Array(4096), dqN = 0;
  function defer(ev, at) {
    if (dqN >= 4096) { handle(ev, true); return; }
    DQ[dqN] = ev; DQT[dqN] = at; dqN++;
  }
  function runQueues() {
    var i, j = 0;
    for (i = 0; i < dqN; i++) {
      if (DQT[i] <= now) {
        var ev = DQ[i]; DQ[i] = null;
        try { handle(ev, true); } catch (e) { report(e, 'Render.deferred:' + ev.t); }
      } else { DQ[j] = DQ[i]; DQT[j] = DQT[i]; j++; }
    }
    for (i = j; i < dqN; i++) DQ[i] = null;
    dqN = j;
    if (LQ.length) {
      for (i = 0; i < LQ.length; i++) {
        if (LQ[i].at <= now) {
          var q = LQ[i]; LQ.splice(i, 1); i--;
          try { q.fn(); } catch (e2) { report(e2, 'Render.later'); }
        }
      }
    }
  }

  // ═══════════════════════════ HELPERS ═══════════════════════════
  // ── big sprites vs the visible edge ──
  // The path runs 46 field units inside the island's outer edge, but a boss's art reaches 0.59–0.77 × its sprite size
  // sideways (UB.Sprites.monsterHalfWidth). On the upright phone board (3 CSS px side margin), in stacked phone co-op
  // and at the side-by-side co-op clip, the screen / clip edge would cut off its arm, cape or orbiting die. Bosses and
  // hunt monsters are therefore DRAWN pulled inward just far enough to stay whole (+ EDGE_GAP CSS px). It is
  // continuous along the path (they cut the corner a little), and everything anchored to the monster uses the same
  // position: hunt ring, HP / boss bar, hunt timer, reticle, focus lines, projectile / beam targets and homing, hit
  // sparks, damage numbers, skill FX, death pop and death burst (via RX, monPos, refPos, corpse, onKill).
  var EDGE_GAP = 2;
  function isBig(m) { return !!m.boss || m.hunt >= 0; }
  /** upright u at which a big monster of type t and sprite size sz (field units) is drawn on field L */
  function edgeU(L, t, sz, u) {
    if (!L) return u;
    var Sp = SPR(), hw = (Sp && Sp.monsterHalfWidth ? Sp.monsterHalfWidth(t) : 0.6) * sz + EDGE_GAP / L.s;
    var c0 = L.clip ? L.clip[0] : 0, c1 = L.clip ? L.clip[0] + L.clip[2] : DW;   // device px (unshaken: L.ox)
    var lo = (c0 - L.ox) / L.k + hw, hi = (c1 - L.ox) / L.k - hw;
    if (lo > hi) return (lo + hi) / 2;
    return u < lo ? lo : (u > hi ? hi : u);
  }
  var MP = { x: 0, y: 0, s: 30, ok: false, dir: 'r' };
  /** interpolated position (ground point, as drawn) of monster id on field p → MP */
  function monPos(p, id, fx, fy) {
    var st = PS[p], m = st && st.monMap.get(id), x, y;
    if (m) {
      x = m.px + (m.x - m.px) * curAlpha; y = m.py + (m.y - m.py) * curAlpha; MP.s = 2 * (m.size || 16); MP.ok = true; MP.dir = UDIR(p, m.dir || 'r');
    } else { x = fx || 0; y = fy || 0; MP.s = 32; MP.ok = false; MP.dir = 'r'; }
    MP.x = UX(p, x, y); MP.y = UY(p, x, y);                     // upright frame
    if (m && isBig(m)) MP.x = edgeU(FBP[p], m.t, MP.s, MP.x);
    return MP;
  }
  /** upright interpolated position (as drawn) of a live monster object on field p → RQ */
  var RQ = { x: 0, y: 0 };
  function refPos(p, m) {
    var x = m.px + (m.x - m.px) * curAlpha, y = m.py + (m.y - m.py) * curAlpha;
    RQ.x = UX(p, x, y); RQ.y = UY(p, x, y);
    if (isBig(m)) RQ.x = edgeU(FBP[p], m.t, 2 * (m.size || 16), RQ.x);
    return RQ;
  }
  function isMine(p) { return p === viewOpt.myIdx || layoutMode === 'solo'; }
  function shakeIf(p, amt) {
    if (!settings.shake) return;
    if (p !== viewOpt.myIdx && FIELDS.length > 1) amt *= 0.45;
    X().shake(amt * (reduced ? 0.3 : 1));
  }
  function flashIf(p, color, a, dur) {
    if (p !== viewOpt.myIdx && FIELDS.length > 1) a *= 0.35;
    X().flash(color, a * (reduced ? 0.4 : 1), dur);
  }
  // particle shortcuts (field p)
  function P(p, spr, x, y, vx, vy, life, s0, s1, a, g, drag, fl, rot, vr) { return X().emit(p, spr, x, y, vx, vy, life, s0, s1, a, g, drag, fl, rot, vr); }
  var BIG = false;                                 // set around the big moments so their bursts skip the taper
  // impact glows landing on the same hot spot (several AoE heroes on one crowd front) dim each other instead of
  // stacking additively into a white blob: ≤ 8 recent glows per field, each one within 90 units in the last 0.3 s
  // halves the next one's alpha
  var HG = [new Float32Array(24), new Float32Array(24)], HGI = [0, 0];
  function hotA(p, x, y) {
    var h = HG[p] || HG[0], c = 0;
    for (var i = 0; i < 24; i += 3) if (now - h[i + 2] < 0.3 && Math.abs(h[i] - x) < 90 && Math.abs(h[i + 1] - y) < 90) c++;
    var j = HGI[p] = ((HGI[p] || 0) + 3) % 24; h[j] = x; h[j + 1] = y; h[j + 2] = now;
    return c ? Math.pow(0.5, c) : 1;
  }
  function burst(p, spr, x, y, count, spMin, spMax, life, s0, s1, a, g, drag, fl, spin) {
    var c = X().n(count, BIG);
    for (var i = 0; i < c; i++) {
      var ang = Math.random() * TAU, sp = rnd(spMin, spMax);
      P(p, spr, x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, life * rnd(0.75, 1.2), s0, s1, a, g, drag, fl, ang, spin ? rnd(-spin, spin) : 0);
    }
  }
  function ring(p, spr, x, y, s0, s1, life, a) { return P(p, spr, x, y, 0, 0, life, s0, s1, a == null ? 1 : a, 0, 0, 1); }
  // repeating AoE impact rings stop at 240 units (≈ ⅔ of the board): bigger additive rings read as a wash, not a ring
  function iring(p, spr, x, y, s0, s1, life, a) { return ring(p, spr, x, y, s0, Math.min(s1, 240), life, a); }
  var decalN = [0, 0], decalT = [0, 0];
  function decal(p, spr, x, y, size, life, a) {
    if (!high || p < 0 || p > 1) return;
    if (now - decalT[p] > 0.3) { decalT[p] = now; decalN[p] = 0; }
    if (decalN[p] >= 1 || crowd > 0.6 || X().stats().particles > X().Q.cap * 0.5) return;   // ≤ ~3 new decals/s per field
    decalN[p]++;
    size = Math.min(size, 110);                    // stays on the path band instead of washing over the island edge
    P(p, spr, x, y, 0, 0, Math.min(life, 1.6), size, size * 1.04, a * 0.85, 0, 0, 64 | 32, Math.random() * TAU, 0);
  }

  // ═══════════════════════════ EVENTS ═══════════════════════════
  var AC = { on: false, p: -1, u: '', arrive: 0, n: 0, ids: new Int32Array(64) };
  function acAdd(id) { if (AC.n < 64) AC.ids[AC.n++] = id; }
  function acHas(id) { for (var i = 0; i < AC.n; i++) if (AC.ids[i] === id) return true; return false; }
  var KEEP = { hit: 1, aoe: 1, kill: 1, coin: 1, spawn: 1, stone: 1, skill: 1, chain: 1 };

  function onEvent(ev) {
    if (!ev || typeof ev.t !== 'string' || !inited) return;
    try { route(ev); } catch (e) { report(e, 'Render.onEvent:' + ev.t); }
  }
  function route(ev) {
    var t = ev.t;
    if (t === 'atk') { onAtk(ev); return; }
    if (AC.on) {
      if (KEEP[t] && ev.p === AC.p) {
        if (AC.arrive > now + 0.003) {
          if (t === 'hit' && ev.u === AC.u) { acAdd(ev.m); defer(ev, AC.arrive); return; }
          if (t === 'aoe' && ev.u === AC.u && ev.fx !== 'blackhole') { defer(ev, AC.arrive); return; }
          if (t === 'kill' && acHas(ev.m)) { corpse(ev, AC.arrive); defer(ev, AC.arrive); return; }
          if (t === 'coin') { defer(ev, AC.arrive); return; }
          if (t === 'skill' && ev.k === 'dice' && ev.u === AC.u) { defer(ev, AC.arrive); return; }
        }
        if ((t === 'skill' && ev.k !== 'dice') || (t === 'aoe' && ev.fx === 'blackhole')) AC.on = false;
      } else AC.on = false;
    }
    handle(ev, false);
  }
  function handle(ev, deferred) {
    switch (ev.t) {
      case 'hit': onHit(ev); break;
      case 'kill': onKill(ev, deferred); break;
      case 'aoe': onAoe(ev); break;
      case 'chain': onChain(ev); break;
      case 'spawn': onSpawn(ev); break;
      case 'summon': onSummon(ev); break;
      case 'merge': onMerge(ev); break;
      case 'myth': onMyth(ev); break;
      case 'sell': onSell(ev); break;
      case 'move': onMove(ev); break;
      case 'gamble': if (ev.ok && ev.s >= 0) pillar(ev.p, ev.s, UNITS[ev.u] ? UNITS[ev.u].r : 2, false, 0.06); break;
      case 'upgrade': onUpgrade(ev); break;
      case 'gift': onGift(ev); break;
      case 'skill': onSkill(ev); break;
      case 'bossSkill': onBossSkill(ev); break;
      case 'coin': onCoin(ev); break;
      case 'stone': onStone(ev); break;
      case 'hunt': onHunt(ev); break;
      case 'box': onBox(ev); break;
      case 'emote': if (PS[ev.p]) PS[ev.p].emoteT0 = now; break;
      case 'warn': if (ev.p === viewOpt.myIdx) vig.warnT = rt; break;
      case 'bossWarn': vig.bossWarnT = rt; break;
      case 'wave': onWave(ev); break;
      case 'bossFocus': onBossFocus(ev); break;
      case 'end': onEnd(ev); break;
      default: break;
    }
  }

  // ── attacks ──
  function onAtk(ev) {
    var p = ev.p, st = PS[p];
    AC.on = true; AC.p = p; AC.u = ev.u; AC.n = 0; AC.arrive = now;
    if (!st || !FBP[p]) return;
    var idx = ev.s * 3 + ev.k, ux0 = UX(p, ev.x, ev.y), ux1 = UX(p, ev.tx, ev.ty);
    if (idx >= 0 && idx < 54) {
      st.atkT[idx] = now;
      if (ux1 !== ux0) st.face[idx] = ux1 < ux0 ? 1 : 0;
    }
    var fx = ev.fx, x = ux0, y = UY(p, ev.x, ev.y) - 8;
    var tg = monPos(p, ev.m, ev.tx, ev.ty);
    var tx = tg.x, ty = tg.y - tg.s * 0.4;
    var dist = Math.sqrt((tx - x) * (tx - x) + (ty - y) * (ty - y));
    if (fx === 'snipe') {
      var e = efx(E_TRACER, p, 0.16); if (!e) return;
      e.x = x; e.y = y - 4; e.x2 = tx; e.y2 = ty;
      P(p, S.sparkY, x + (tx > x ? 16 : -16), y - 6, 0, 0, 0.12, 26, 40, 1, 0, 0, 1, Math.random() * 3);
      P(p, S.glowY, x + (tx > x ? 14 : -14), y - 6, 0, 0, 0.14, 20, 36, 0.9, 0, 0, 1);
      impactFx(p, 'snipe', tx, ty);
      return;
    }
    if (fx === 'icebeam') {
      var b = efx(E_BEAM, p, 0.22); if (!b) return;
      b.x = x; b.y = y - 6; b.x2 = tx; b.y2 = ty; b.ref = tg.ok ? st.monMap.get(ev.m) : null;
      AC.arrive = now + 0.06;
      burst(p, S.snow, tx, ty, 3, 30, 80, 0.4, 10, 4, 0.9, 0, 2, 2, 4);
      return;
    }
    if (fx === 'lightning' || fx === 'storm' || fx === 'zeus') {
      P(p, fx === 'zeus' ? S.glowY : S.glowB, x, y - 14, 0, 0, 0.18, 24, 40, 0.9, 0, 0, 1);
      return;
    }
    if (fx === 'meteor') {
      var me = efx(E_METEOR, p, 0.5); if (!me) return;
      me.x2 = tx; me.y2 = tg.y; me.x = tx + 160; me.y = tg.y - 520;
      AC.arrive = now + 0.5;
      P(p, S.glowO, x, y - 18, 0, 0, 0.3, 30, 60, 0.9, 0, 0, 1);
      return;
    }
    if (fx === 'dragonfire') {
      var br = efx(E_BREATH, p, 0.22); if (!br) return;
      br.x = x + (tx > x ? 10 : -10); br.y = y - 10; br.x2 = tx; br.y2 = ty;
      AC.arrive = now + 0.2;
      return;
    }
    var kd = PK[fx];
    if (!kd || projCount >= projCap()) return;
    var pr = efx(E_PROJ, p, kd.dur * clamp(dist / 250, 0.6, 1.5)); if (!pr) return;
    projCount++;
    pr.k = kd; pr.x = x; pr.y = y; pr.x2 = tx; pr.y2 = ty; pr.ref = tg.ok ? st.monMap.get(ev.m) : null;
    pr.a = kd.arc * clamp(dist / 250, 0.5, 1.4); pr.v = kd.dice ? 1 + ((Math.random() * 6) | 0) : 0;
    AC.arrive = now + pr.dur;
    if (kd.muzzle === 'smoke') { P(p, S.puffG, x + (tx > x ? 18 : -18), y - 4, (tx > x ? 40 : -40), -20, 0.45, 14, 30, 0.7, -30, 2, 16); }
  }

  function impactFx(p, kind, x, y) {
    switch (kind) {
      case 'pierce':
        burst(p, S.streakW, x, y, 3, 120, 220, 0.16, 12, 6, 0.9, 0, 6, 1 | 4);
        ring(p, S.ringW, x, y, 6, 22, 0.16, 0.8); break;
      case 'snipe':
        ring(p, S.ringY, x, y, 8, 40, 0.2, 1);
        burst(p, S.streakY, x, y, 5, 180, 360, 0.2, 14, 6, 1, 0, 5, 1 | 4); break;
      case 'wind':
        burst(p, S.leaf, x, y, 3, 60, 140, 0.5, 9, 7, 1, 60, 2, 2, 8);
        ring(p, S.ringG, x, y, 6, 30, 0.2, 0.9); break;
      case 'ice':
        burst(p, S.snow, x, y, 3, 40, 100, 0.4, 9, 4, 0.95, 0, 3, 2, 5);
        ring(p, S.ringB, x, y, 6, 26, 0.18, 0.8); break;
      case 'bonk':
        burst(p, S.star5Y, x, y - 6, 3, 80, 150, 0.4, 10, 6, 1, 260, 1.5, 2, 6);
        ring(p, S.ringY, x, y, 6, 30, 0.18, 0.9); break;
      case 'clank':
        burst(p, S.streakY, x, y, 5, 140, 260, 0.2, 12, 5, 1, 0, 4, 1 | 4);
        ring(p, S.ringW, x, y, 6, 32, 0.18, 0.9); break;
      case 'coin':
        burst(p, S.sparkY, x, y, 3, 30, 80, 0.3, 14, 6, 1, 0, 3, 1); break;
      case 'card':
        P(p, S.card, x, y, rnd(-60, 60), -120, 0.45, 18, 14, 1, 520, 0.5, 2, 0, rnd(-14, 14));
        burst(p, S.sparkPk, x, y, 2, 30, 80, 0.25, 14, 6, 1, 0, 3, 1); break;
      case 'star':
        burst(p, S.sparkY, x, y, 4, 60, 140, 0.3, 14, 5, 1, 0, 4, 1);
        ring(p, S.ringY, x, y, 6, 30, 0.2, 0.8); break;
      case 'splat':
        burst(p, S.globTox, x, y, 4, 50, 120, 0.35, 8, 4, 1, 200, 2, 0);
        P(p, S.bubbleTox, x, y, 0, -30, 0.5, 6, 12, 0.9, 0, 0, 16); break;
      case 'holy':
        P(p, S.cross, x, y - 10, 0, -20, 0.32, 26, 34, 1, 0, 0, 1 | 16);
        ring(p, S.ringY, x, y, 8, 36, 0.22, 0.9); break;
      case 'void':
        P(p, S.ringV, x, y, 0, 0, 0.22, 46, 6, 1, 0, 0, 1);
        burst(p, S.sparkP, x, y, 3, 40, 90, 0.25, 12, 4, 1, 0, 3, 1); break;
      case 'clock':
        ring(p, S.ringY, x, y, 6, 34, 0.24, 0.9);
        P(p, S.clock, x, y, 0, -30, 0.3, 14, 20, 0.9, 0, 0, 16); break;
      case 'slash':
        var e = efx(E_SLASH, p, 0.2); if (e) { e.x = x; e.y = y; e.a = rnd(-0.9, 0.9); e.v = 1; }
        burst(p, S.sparkP, x, y, 3, 60, 140, 0.25, 12, 5, 1, 0, 4, 1); break;
      default: break;
    }
  }

  function onHit(ev) {
    var p = ev.p, st = PS[p];
    if (!st || !FBP[p]) return;
    var pf = st.flash.get(ev.m);                    // a monster under constant fire blinks instead of staying white
    if (pf === undefined || now - pf > 0.16) st.flash.set(ev.m, now);
    if (!settings.dmgNumbers) return;
    var m = monPos(p, ev.m, ev.x, ev.y), def = UNITS[ev.u];
    var style = ev.cr ? 'c' : (def && def.dmg === 'magic' ? 'm' : (def && def.dmg === 'true' ? 't' : 'w'));
    var sc = ev.cr ? 1.38 : (def && def.r >= 4 ? 1.1 : (def && def.r === 3 ? 1.04 : 0.94));
    var ny = m.y - m.s * 0.78 - 4, mo = st.monMap.get(ev.m);
    if (mo && mo.boss) ny = bossNumY(FBP[p], m.y, m.s, ny);
    X().number(p, m.x + rnd(-6, 6), ny, ev.d, style, sc, ev.m, false, ev.cr);
  }
  /** a boss's damage numbers start above its name + HP bar (same geometry as drawBossBar), not on them — unless the
   *  bar sits below the boss (top lane) */
  function bossNumY(L, y, sz, ny) {
    var k = L.k, top = y - sz * 0.72 - 18;
    if (top < L.g.vy0 + 30) return ny;
    var bh = Math.max(9 * dpr, 12 * k), np = Math.max(12 * dpr, 15 * k), hPx = (11.5 + 6 * clamp((L.s - 0.45) / 0.8, 0, 1)) * dpr;
    return Math.min(ny, top - (bh + np * 1.1 + hPx * 0.6) / k);
  }

  // ── kills / corpses ──
  var MCOL = { slime: '#5be37d', bat: '#a86bff', goblin: '#7cc95a', turtle: '#5ab0a0', ghost: '#e8e6ff', mushroom: '#ff5a5a',
    sporeling: '#ff9ad6', imp: '#ff4d4d', golemite: '#9a9aa8', skeleton: '#f0ead8', goldgoblin: '#ffd84a', mimic: '#c98b4a',
    luckydragon: '#5fe0a0', kingslime: '#5be37d', stonegolem: '#9a9aa8', vampire: '#c0203a', lich: '#6aff9a', demonlord: '#ff3a2a', dicegod: '#ffd84a' };
  var MSPK = null;
  function monSpark(t) {
    if (!MSPK) {
      var F = X(); MSPK = {};
      for (var id in MCOL) MSPK[id] = F.sid('spark', MCOL[id], '#ffffff');
    }
    return MSPK[t] || S.sparkW;
  }
  function corpse(ev, popAt) {
    var p = ev.p, st = PS[p];
    if (!st || !FBP[p]) return;
    var mo = st.monMap.get(ev.m), e = efx(E_CORPSE, p, (popAt - now) + 0.2);
    if (!e) return;
    e.u = ev.mt; e.a = popAt; e.ref = mo || null; e.big = mo ? isBig(mo) : (!!ev.boss || ev.hunt >= 0);
    if (mo) { e.x = UX(p, mo.x, mo.y); e.y = UY(p, mo.x, mo.y); e.s = 2 * (mo.size || 16); e.k = UDIR(p, mo.dir || 'r'); e.v = mo.fx || 0; e.b = mo.id; }
    else { e.x = UX(p, ev.x, ev.y); e.y = UY(p, ev.x, ev.y); e.s = 2 * ((MONS[ev.mt] && MONS[ev.mt].size) || 16); e.k = 'r'; e.b = ev.m; }
  }
  function onKill(ev, deferred) {
    var p = ev.p, st = PS[p];
    if (!st || !FBP[p]) return;
    if (!deferred) corpse(ev, now);
    var mo = st.monMap.get(ev.m), sx0 = mo ? mo.x : ev.x, sy0 = mo ? mo.y : ev.y, x = UX(p, sx0, sy0), y = UY(p, sx0, sy0);
    var S2 = 2 * ((MONS[ev.mt] && MONS[ev.mt].size) || 16), cy = y - S2 * 0.3;
    if (ev.boss || ev.hunt >= 0) x = edgeU(FBP[p], ev.mt, S2, x);
    var F = X();
    if (ev.boss) { bossDeath(p, x, cy, S2, ev); return; }
    var big = ev.hunt >= 0;
    BIG = big;
    burst(p, S.puffW, x, cy, big ? 10 : 3, 40, big ? 150 : 90, 0.3, S2 * 0.3, S2 * 0.5, 0.7, -40, 3, 16);
    burst(p, monSpark(ev.mt), x, cy, big ? 14 : 4, 80, big ? 260 : 170, 0.32, 16, 6, 1, 0, 3, 1);
    ring(p, S.ringW, x, cy, S2 * 0.4, S2 * 1.4, 0.22, 0.75);
    if (ev.g > 0) {
      P(p, S.coin, x, cy - 6, rnd(-20, 20), -150, 0.62, 13, 13, 1, 340, 0, 16 | 32);
      if (F.floaterCount() < 46 || ev.g >= 5) F.number(p, x, cy - S2 * 0.5 - 10, ev.g, 'g', 0.78, 0, true, false);
    }
    if (big) {
      var hc = [S.sparkY, S.sparkG, S.sparkY][ev.hunt] || S.sparkY;
      burst(p, hc, x, cy, 20, 100, 320, 0.6, 22, 8, 1, 60, 2, 1);
      for (var i = 0, nI = F.n(24, BIG); i < nI; i++) P(p, S.conf[i % 6], x, cy, rnd(-220, 220), rnd(-380, -140), rnd(0.9, 1.4), 9, 9, 1, 520, 1, 2 | 32, rnd(0, 6), rnd(-12, 12));
      ring(p, S.shockY, x, cy, 20, 180, 0.45, 1);
      shakeIf(p, 0.25);
    }
    BIG = false;
  }
  function bossDeath(p, x, y, S2, ev) {
    var F = X(), i, nni;
    BIG = true;
    flashIf(p, '#ffffff', 0.38, 0.4);
    shakeIf(p, 0.7);
    ring(p, S.shockW, x, y, 30, 520, 0.6, 1);
    ring(p, S.shockY, x, y, 20, 340, 0.5, 1);
    ring(p, S.shockPk, x, y, 10, 220, 0.42, 1);
    P(p, S.glowW, x, y, 0, 0, 0.5, 60, 300, 1, 0, 0, 1);
    burst(p, S.puffW, x, y, 18, 80, 320, 0.8, 40, 80, 0.9, -40, 2.5, 16);
    burst(p, S.sparkY, x, y, 34, 160, 560, 0.8, 26, 8, 1, 120, 1.6, 1);
    for (i = 0, nni = F.n(26, BIG); i < nni; i++) P(p, S.coin, x, y, rnd(-260, 260), rnd(-520, -220), rnd(1, 1.5), 16, 16, 1, 820, 0.6, 2 | 16 | 32, 0, rnd(-6, 6));
    for (i = 0, nni = F.n(36, BIG); i < nni; i++) P(p, S.conf[i % 6], x, y, rnd(-300, 300), rnd(-560, -200), rnd(1.2, 1.8), 11, 11, 1, 620, 1, 2 | 32, rnd(0, 6), rnd(-14, 14));
    var e = efx(E_RAYS, p, 1.4); if (e) { e.x = x; e.y = y; e.r = 300; e.v = 1; }
    if (ev.g > 0) F.number(p, x, y - S2 * 0.6, ev.g, 'g', 1.7, 0, true, false);
    decal(p, S.scorch, x, y + S2 * 0.25, S2 * 1.6, 3, 0.55);
    BIG = false;
  }

  // ── area effects ──
  function onAoe(ev) {
    var p = ev.p; if (!FBP[p]) return;
    var x = UX(p, ev.x, ev.y), y = UY(p, ev.x, ev.y) - 8, r = ev.r || 60, u = ev.u;
    switch (ev.fx) {
      case 'explode': explosion(p, x, y, r, u); break;
      case 'frostnova': frostNova(p, x, y, r); break;
      case 'freeze': freezeBurst(p, x, y, r); break;
      case 'meteor': meteorImpact(p, x, y, r); break;
      case 'poison': poisonCloud(p, x, y, r); break;
      case 'smite': case 'holy': smite(p, x, y, r); break;
      case 'blackhole': break;            // drawn by the skill event
      case 'dice6': dice6(p, x, y, r); break;
      case 'dragonfire': dragonBurst(p, x, y, r); break;
      default: explosion(p, x, y, r, u);
    }
  }
  function explosion(p, x, y, r, u) {
    var fire = u === 'pyro' || u === 'meteor', heavy = u === 'cannon';
    var glow = fire ? S.glowR : S.glowO, puff = fire ? S.puffR : S.puffO;
    P(p, glow, x, y, 0, 0, 0.18, r * 0.8, r * 1.6, 0.95, 0, 0, 1);
    ring(p, fire ? S.ringO : S.ringY, x, y, r * 0.4, r * 2.2, 0.26, 0.95);
    burst(p, puff, x, y, 3 + r / 22, r * 1.4, r * 3.2, 0.32, r * 0.3, r * 0.55, 0.95, -20, 5, 16);
    burst(p, S.puffY, x, y, 1, r * 0.6, r * 1.4, 0.2, r * 0.3, r * 0.5, 0.9, 0, 5, 16 | 1);
    burst(p, heavy ? S.puffD : S.puffG, x, y, heavy ? 4 : 2, r * 0.6, r * 1.6, 0.7, r * 0.28, r * 0.6, 0.7, -40, 2.5, 8);
    burst(p, S.streakO, x, y, 3 + r / 30, r * 4, r * 7, 0.22, 16, 7, 1, 0, 4, 1 | 4);
    if (heavy || r >= 80) burst(p, S.debris, x, y, 3, 120, 260, 0.6, 8, 7, 1, 700, 1, 2, 10);
    if (fire) burst(p, S.flameO, x, y, 3, 20, 60, 0.6, 14, 6, 0.9, -80, 1.5, 1);
    if (r >= 85) decal(p, S.scorch, x, y + 6, r * 1.5, 2.2, 0.42);
    if (heavy) shakeIf(p, 0.06);
  }
  function frostNova(p, x, y, r) {
    P(p, S.glowB, x, y, 0, 0, 0.22, r * 0.8, r * 2.1, 0.85 * hotA(p, x, y), 0, 0, 1);
    ring(p, S.ringB, x, y, r * 0.3, r * 2.2, 0.3, 1);
    ring(p, S.ringW, x, y, r * 0.2, r * 1.6, 0.22, 0.7);
    var c = X().n(5 + r / 16);
    for (var i = 0; i < c; i++) {
      var a = i / c * TAU + rnd(-0.2, 0.2), sp = r * rnd(2.2, 3.4);
      P(p, S.shardB, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.3, 13, 9, 1, 0, 6, 2, a + Math.PI / 2, 0);
    }
    burst(p, S.snow, x, y, 3 + r / 30, r * 0.6, r * 1.8, 0.7, 11, 6, 0.95, 20, 2, 2, 4);
    if (r >= 90) decal(p, S.frost, x, y + 4, r * 1.7, 1.6, 0.5);
  }
  function freezeBurst(p, x, y, r) {
    P(p, S.glowW, x, y, 0, 0, 0.3, r, r * 2.4, hotA(p, x, y), 0, 0, 1);
    iring(p, S.shockB, x, y, r * 0.3, r * 2.4, 0.4, 1);
    for (var i = 0, nI = X().n(12, BIG); i < nI; i++) {
      var a = i / 12 * TAU, d = r * rnd(0.35, 0.85);
      P(p, S.shardW, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - 10, 0, -8, 0.75, 22, 34, 1, 0, 0, 2 | 16 | 32, rnd(-0.4, 0.4), 0);
    }
    burst(p, S.snow, x, y, 10, r * 0.8, r * 2.2, 0.8, 13, 6, 1, 10, 2, 2, 5);
    decal(p, S.frost, x, y + 4, r * 2, 2.2, 0.62);
    shakeIf(p, 0.1);
  }
  function meteorImpact(p, x, y, r) {
    var ha = hotA(p, x, y);
    P(p, S.glowW, x, y, 0, 0, 0.16, r * 0.6, r * 1.5, ha, 0, 0, 1);
    P(p, S.glowO, x, y, 0, 0, 0.32, r * 0.9, r * 1.9, ha, 0, 0, 1);
    iring(p, S.shockO, x, y, r * 0.3, r * 2.4, 0.42, ha);
    ring(p, S.shockW, x, y, r * 0.2, r * 1.8, 0.3, 0.8 * ha);
    burst(p, S.puffR, x, y, 10, r * 1.2, r * 3.2, 0.42, r * 0.28, r * 0.55, 0.95, -20, 4, 16);
    burst(p, S.puffD, x, y, 6, r * 0.6, r * 1.8, 0.9, r * 0.25, r * 0.6, 0.75, -50, 2, 8);
    burst(p, S.streakO, x, y, 14, r * 4, r * 8, 0.35, 22, 8, 1, 0, 3, 1 | 4);
    burst(p, S.debris, x, y, 8, 160, 380, 0.9, 10, 9, 1, 820, 0.8, 2, 12);
    burst(p, S.flameO, x, y, 6, 30, 120, 0.7, 18, 6, 0.9, -90, 1.4, 1);
    decal(p, S.scorch, x, y + 6, r * 1.9, 3.2, 0.62);
    shakeIf(p, 0.32);
  }
  function poisonCloud(p, x, y, r) {
    ring(p, S.ringG, x, y, r * 0.3, r * 1.9, 0.3, 0.45);
    P(p, S.glowT, x, y, 0, 0, 0.22, r * 0.5, r * 1.0, 0.25 * hotA(p, x, y), 0, 0, 1);
    var e = efx(E_ZONE, p, 1.3); if (e) { e.x = x; e.y = y; e.r = r; e.v = 0; }
    decal(p, S.puddle, x, y + 6, r * 1.6, 1.8, 0.55);
  }
  function smite(p, x, y, r) {
    var ha = hotA(p, x, y);
    if (now - SMT[p] > 0.35) {                    // a rapid-fire smiter keeps one pillar standing, not a stack of them
      SMT[p] = now;
      var e = efx(E_SMITE, p, 0.6); if (e) { e.x = x; e.y = y + 8; e.r = r; e.v = ha; }
    }
    iring(p, S.shockY, x, y + 6, r * 0.3, r * 1.9, 0.4, 0.85 * ha);
    P(p, S.glowY, x, y, 0, 0, 0.3, r * 0.7, r * 1.5, 0.7 * ha, 0, 0, 1);
    for (var i = 0, nI = X().n(7, BIG); i < nI; i++) P(p, S.cross, x + rnd(-r, r) * 0.7, y + rnd(-r, r) * 0.45, 0, rnd(-90, -40), rnd(0.4, 0.7), 14, 24, 1, 0, 0, 1 | 16);
    burst(p, S.sparkY, x, y, 10, r, r * 3, 0.4, 16, 6, 1, 0, 3, 1);
    shakeIf(p, 0.12);
  }
  function dice6(p, x, y, r) {
    P(p, S.glowY, x, y, 0, 0, 0.3, r, r * 2.6, hotA(p, x, y), 0, 0, 1);
    iring(p, S.shockY, x, y, r * 0.3, r * 2.4, 0.4, 1);
    burst(p, S.coin, x, y, 10, 120, 300, 0.8, 14, 14, 1, 620, 0.6, 2 | 16 | 32, 6);
    burst(p, S.sparkY, x, y, 12, r * 1.5, r * 4, 0.4, 18, 6, 1, 0, 3, 1);
    burst(p, S.puffY, x, y, 5, r, r * 2.4, 0.4, r * 0.4, r * 0.7, 0.9, 0, 4, 16 | 1);
    shakeIf(p, 0.14);
  }
  function dragonBurst(p, x, y, r) {
    var ha = hotA(p, x, y);
    P(p, S.glowR, x, y, 0, 0, 0.26, r * 0.6, r * 1.3, ha, 0, 0, 1);
    iring(p, S.shockO, x, y, r * 0.3, r * 2.1, 0.34, ha);
    burst(p, S.flameR, x, y, 10, r * 0.8, r * 2.4, 0.45, 24, 8, 1, -60, 2.5, 1);
    burst(p, S.puffR, x, y, 5, r * 1.0, r * 2.4, 0.4, r * 0.22, r * 0.42, 0.95, -30, 4, 16);
    burst(p, S.puffD, x, y, 3, r * 0.5, r * 1.4, 0.85, r * 0.2, r * 0.5, 0.7, -60, 2, 8);
    burst(p, S.flameO, x, y, 5, 20, 80, 1.0, 13, 4, 0.9, -110, 1, 1);
    decal(p, S.scorch, x, y + 6, r * 1.6, 2.6, 0.5);
    shakeIf(p, 0.1);
  }

  var SKYT = [-9, -9], SMT = [-9, -9];
  function onChain(ev) {
    var p = ev.p; if (!FBP[p] || !ev.pts || ev.pts.length < 2) return;
    var zeus = ev.u === 'zeus', storm = ev.u === 'stormlord';
    var e = efx(E_CHAIN, p, zeus ? 0.32 : 0.24); if (!e) return;
    var pts = ev.pts;
    if (GEO[p].rot) { pts = []; for (var j = 0; j < ev.pts.length; j++) pts.push([UX(p, ev.pts[j][0], ev.pts[j][1]), UY(p, ev.pts[j][0], ev.pts[j][1])]); }
    e.pts = pts; e.u = ev.u; e.v = zeus ? 2 : (storm ? 1 : 0);
    for (var i = 1; i < pts.length; i++) {
      var q = pts[i];
      P(p, zeus ? S.sparkY : S.sparkB, q[0], q[1] - 12, 0, 0, 0.2, 22, 34, 1, 0, 0, 1, Math.random() * 3);
      if (i === 1 || X().Q.high) burst(p, zeus ? S.streakY : S.streakB, q[0], q[1] - 12, 2, 100, 220, 0.16, 12, 5, 1, 0, 4, 1 | 4);
    }
    if (zeus) {
      var f = pts[1], ha = hotA(p, f[0], f[1]);
      if (now - (SKYT[p] || -9) > 0.22) {         // one sky bolt at a time per field (several crossing the board wash it out)
        SKYT[p] = now;
        var sb = efx(E_SKYBOLT, p, 0.3); if (sb) { sb.x = f[0]; sb.y = f[1] - 10; }
      }
      ring(p, S.shockY, f[0], f[1], 20, 140, 0.3, ha);
      shakeIf(p, 0.08);
    }
  }

  // ── spawns / bosses ──
  var lastBossFx = -9;
  function onSpawn(ev) {
    var st = PS[ev.p]; if (!st || !FBP[ev.p]) return;
    var mon = MONS[ev.mt];
    var PO = GEO[ev.p].portal;
    if (ev.boss) {
      st.portalRed = 1;
      var e = efx(E_BOSSIN, ev.p, 1.6); if (e) { e.x = PO[0]; e.y = PO[1]; e.u = ev.mt; }
      ring(ev.p, S.shockR, PO[0], PO[1], 20, 360, 0.6, 1);
      burst(ev.p, S.puffV, PO[0], PO[1], 14, 60, 220, 0.9, 30, 60, 0.8, -20, 2, 16);
      if (now - lastBossFx > 0.3) {
        lastBossFx = now;
        vig.boss = 1;
        shakeIf(viewOpt.myIdx, 0.62);
      }
      return;
    }
    if (ev.hunt >= 0) {
      ring(ev.p, S.shockY, PO[0], PO[1], 10, 200, 0.45, 1);
      burst(ev.p, S.sparkY, PO[0], PO[1], 16, 80, 240, 0.5, 20, 6, 1, 0, 2, 1);
      st.portal = 1;
      return;
    }
    if (mon && st.portal < 0.35) st.portal = Math.min(1, st.portal + 0.35);
  }
  function onWave(ev) {
    for (var i = 0; i < FIELDS.length; i++) {
      var p = FIELDS[i].p, q = GEO[p].portal;
      ring(p, ev.boss ? S.shockR : S.shockP, q[0], q[1], 16, ev.boss ? 260 : 150, 0.5, 0.9);
      PS[p].portal = 1;
    }
  }
  // ── 보스 집중 (last BOSS_FOCUS_T s of a boss wave: every unit in range shoots the boss) ──
  /** the boss every unit is focusing on field p right now (null when no focus phase) */
  function focusBossOf(game, p) {
    var W = game && game.wave, Pl = game && game.players && game.players[p];
    if (!W || !W.focus || W.bossDown || !Pl) return null;
    for (var i = 0; i < Pl.mons.length; i++) { var m = Pl.mons[i]; if (m.boss && !m.dead && (m.w == null || m.w === W.n)) return m; }
    return null;
  }
  function onBossFocus(ev) {
    for (var i = 0; i < FIELDS.length; i++) {
      var p = FIELDS[i].p, st = PS[p], b = focusBossOf(lastGame, p);
      if (!b) continue;
      st.focusT0 = now;
      var m = monPos(p, b.id, b.x, b.y), cy = m.y - m.s * 0.45;
      ring(p, S.shockR, m.x, cy, m.s * 3.2, m.s * 0.8, 0.4, 1);         // contracting: the lock snaps on
      ring(p, S.ringW, m.x, cy, m.s * 0.6, m.s * 2.4, 0.3, 0.9);
      burst(p, S.sparkR, m.x, cy, 12, 120, 300, 0.4, 18, 6, 1, 0, 3, 1);
      shakeIf(p, 0.22);
    }
    flashIf(viewOpt.myIdx, '#ff3a4a', 0.12, 0.25);
  }
  function onBossSkill(ev) {
    var p = ev.p; if (!FBP[p]) return;
    var m = monPos(p, ev.m, 0, 0); if (!m.ok) return;
    var x = m.x, y = m.y - m.s * 0.45, r = m.s;
    switch (ev.k) {
      case 'split':
        burst(p, S.puffGr, x, y, 12, 80, 240, 0.6, 20, 40, 0.95, 120, 2, 16);
        ring(p, S.shockG, x, y, 20, r * 3, 0.4, 1); shakeIf(p, 0.2); break;
      case 'regen':
        for (var i = 0, nI = X().n(6, BIG); i < nI; i++) P(p, S.sparkG, x + rnd(-r, r) * 0.4, y + rnd(-r, r) * 0.3, 0, rnd(-90, -50), 0.7, 16, 8, 1, 0, 0, 1);
        if (ev.v > 0) X().number(p, x + r * 0.5, y - r * 0.5, ev.v, 'h', 1, 0, true, false); break;
      case 'summon':
        ring(p, S.ringV, x, m.y, r * 0.5, r * 2.2, 0.5, 1);
        P(p, S.discV, x, m.y, 0, 0, 0.7, r * 1.5, r * 2, 0.7, 0, 0, 64 | 32);
        burst(p, S.puffV, x, m.y, 8, 40, 140, 0.7, 20, 40, 0.8, -40, 2, 16); break;
      case 'enrage':
        ring(p, S.shockR, x, y, r * 0.3, r * 4, 0.5, 1);
        P(p, S.glowR, x, y, 0, 0, 0.5, r, r * 3, 1, 0, 0, 1);
        burst(p, S.sparkR, x, y, 18, 120, 340, 0.5, 20, 6, 1, 0, 2, 1);
        shakeIf(p, 0.45); vig.boss = Math.max(vig.boss, 0.7); break;
      case 'dice':
        var e = efx(E_DICE, p, 1.25); if (e) { e.x = x; e.y = y - r * 0.9; e.v = ev.v | 0; e.r = 1.7; e.ref = m.ok ? PS[p].monMap.get(ev.m) : null; e.mine = true; } break;
      case 'shield':
        ring(p, S.shockB, x, y, r * 0.5, r * 2.4, 0.45, 1);
        burst(p, S.sparkB, x, y, 10, 60, 200, 0.4, 16, 6, 1, 0, 3, 1); break;
    }
  }

  // ── board events ──
  function pillar(p, s, r, dbl, delay) {
    BIG = r >= 3 || !!dbl;                        // legend / myth / 럭키 더블 bursts skip the emission taper
    try { pillarFx(p, s, r, dbl, delay); } finally { BIG = false; }
  }
  function pillarFx(p, s, r, dbl, delay) {
    var g = GEO[p] || GEO0;
    var st = PS[p]; if (!st || !FBP[p] || s < 0 || s >= NS) return;
    st.pend[s] = now + (delay || 0.08);
    var e = efx(E_PILLAR, p, PIL_DUR[r] || 0.6); if (!e) return;
    e.x = g.scx[s]; e.y = g.scy[s] + 36; e.v = r; e.s = s; e.a = dbl ? 1 : 0;
    var x = g.scx[s], y = g.scy[s], c = S.sparkR5[r] || S.sparkW;
    ring(p, S.ringR5[r] || S.ringW, x, y + 30, 20, 90 + r * 22, 0.4, 0.95);
    for (var i = 0, nI = X().n(6 + r * 5, BIG); i < nI; i++) P(p, c, x + rnd(-24, 24), y + rnd(-10, 34), rnd(-10, 10), rnd(-260, -90), rnd(0.4, 0.8), rnd(12, 20), 4, 1, 0, 1, 1);
    if (r >= 3) {
      var rays = efx(E_RAYS, p, r === 4 ? 1.5 : 1.15); if (rays) { rays.x = x; rays.y = y; rays.r = r === 4 ? 260 : 200; rays.v = r === 4 ? 1 : 0; }
      ring(p, r === 4 ? S.shockPk : S.shockY, x, y, 30, r === 4 ? 620 : 460, 0.6, 1);
      ring(p, S.shockW, x, y, 20, 300, 0.45, 0.8);
      burst(p, c, x, y, r === 4 ? 30 : 20, 120, 420, 0.7, 22, 6, 1, 0, 2, 1);
      if (r === 4) for (var j = 0, nJ = X().n(30, BIG); j < nJ; j++) P(p, S.conf[j % 6], x, y, rnd(-260, 260), rnd(-460, -160), rnd(1, 1.5), 9, 9, 1, 560, 1, 2 | 32, rnd(0, 6), rnd(-12, 12));
      flashIf(p, r === 4 ? '#ffe0f0' : '#fff3c0', r === 4 ? 0.34 : 0.22, r === 4 ? 0.4 : 0.3);
      shakeIf(p, r === 4 ? 0.4 : 0.26);
    }
    if (dbl) {
      for (var d = 0, nD = X().n(14, BIG); d < nD; d++) P(p, S.clover, x + rnd(-30, 30), y + rnd(-20, 20), rnd(-160, 160), rnd(-300, -120), rnd(0.8, 1.2), 16, 14, 1, 420, 1, 2 | 32, rnd(0, 6), rnd(-8, 8));
      ring(p, S.shockG, x, y, 20, 260, 0.5, 1);
    }
  }
  function onSummon(ev) { pillar(ev.p, ev.s, ev.r | 0, !!ev.dbl, 0.08); }
  function onMerge(ev) {
    var g = GEO[ev.p] || GEO0;
    var p = ev.p, st = PS[p]; if (!st || !FBP[p]) return;
    var from = ev.from, dest = ev.s, oldU = st.prevU[from] || null;
    var e = efx(E_VORTEX, p, 0.42);
    if (e) { e.x = g.scx[from]; e.y = g.scy[from] + 4; e.u = oldU; e.v = Math.max(0, (ev.r | 0) - 1); }
    if (dest >= 0) st.pend[dest] = now + 0.5;
    later(0.4, function () {
      var x = g.scx[from], y = g.scy[from];
      P(p, S.glowW, x, y, 0, 0, 0.25, 30, 120, 1, 0, 0, 1);
      burst(p, [S.sparkB, S.sparkP, S.sparkY][Math.min(2, Math.max(0, (ev.r | 0) - 1))], x, y, 14, 100, 300, 0.4, 18, 6, 1, 0, 3, 1);
      if (dest >= 0 && dest !== from) {
        var o = efx(E_ORB, p, 0.18);
        if (o) { o.x = x; o.y = y; o.x2 = g.scx[dest]; o.y2 = g.scy[dest]; o.v = ev.r | 0; o.a = 20; }
      }
      if (dest >= 0) later(dest !== from ? 0.18 : 0, function () { pillar(p, dest, ev.r | 0, false, 0.02); });
    });
  }
  function onMyth(ev) {
    var g = GEO[ev.p] || GEO0;
    var p = ev.p, st = PS[p]; if (!st || !FBP[p]) return;
    var dest = ev.s, mine = isMine(p), recipe = (D.RECIPES && D.RECIPES[ev.u]) || [];
    var G = lastGame, Pl = G && G.players && G.players[p], used = {};
    var T = 0.62;
    for (var i = 0; i < recipe.length; i++) {
      var ing = recipe[i], src = -1, s;
      for (s = 0; s < NS; s++) {
        if (used[s] || st.prevU[s] !== ing) continue;
        var cu = Pl ? Pl.slots[s].u : null, cn = Pl ? Pl.slots[s].n : 0;
        if (cu !== ing || cn < st.prevN[s]) { src = s; break; }
      }
      if (src < 0) for (s = 0; s < NS; s++) if (!used[s] && st.prevU[s] === ing) { src = s; break; }
      if (src < 0) continue;
      used[src] = 1;
      var o = efx(E_ORB, p, T - 0.05);
      if (o) { o.x = g.scx[src]; o.y = g.scy[src]; o.x2 = g.scx[dest]; o.y2 = g.scy[dest]; o.v = UNITS[ing] ? UNITS[ing].r : 0; o.a = 90 + i * 25; o.u = ing; }
      burst(p, S.sparkW, g.scx[src], g.scy[src], 8, 60, 160, 0.3, 14, 4, 1, 0, 3, 1);
    }
    st.pend[dest] = now + T + 0.04;
    var e = efx(E_MYTH, p, 2.2); if (e) { e.x = g.scx[dest]; e.y = g.scy[dest]; e.v = T; e.mine = mine; e.u = ev.u; }
    if (mine) vig.dim = Math.max(vig.dim, 0.01);
    later(T, function () {
      BIG = true;
      try { mythBurst(); } finally { BIG = false; }
    });
    function mythBurst() {
      var x = g.scx[dest], y = g.scy[dest], F = X();
      flashIf(p, '#fff4fb', mine ? 0.22 : 0.4, 0.32);
      shakeIf(p, 0.5);
      ring(p, S.shockPk, x, y, 30, 760, 0.7, 1);
      ring(p, S.shockY, x, y, 20, 520, 0.6, 1);
      ring(p, S.shockB, x, y, 10, 340, 0.5, 1);
      P(p, S.glowW, x, y, 0, 0, 0.45, 60, 340, 1, 0, 0, 1);
      for (var j = 0, nJ = F.n(46, BIG); j < nJ; j++) P(p, S.conf[j % 6], x, y, rnd(-340, 340), rnd(-600, -180), rnd(1.2, 1.8), 10, 10, 1, 560, 1, 2 | 32, rnd(0, 6), rnd(-14, 14));
      burst(p, S.sparkPk, x, y, 26, 150, 520, 0.8, 24, 6, 1, 0, 1.6, 1);
      burst(p, S.sparkY, x, y, 20, 120, 420, 0.8, 22, 6, 1, 0, 1.6, 1);
      var rays = efx(E_RAYS, p, 1.6); if (rays) { rays.x = x; rays.y = y; rays.r = 330; rays.v = 1; }
      var pe = efx(E_PILLAR, p, 1.4); if (pe) { pe.x = x; pe.y = y + 36; pe.v = 4; pe.s = dest; pe.a = 0; pe.b = 1; }
    }
  }
  function onSell(ev) {
    var g = GEO[ev.p] || GEO0;
    var p = ev.p; if (!FBP[p] || ev.s < 0) return;
    var x = g.scx[ev.s], y = g.scy[ev.s];
    burst(p, S.puffW, x, y, 6, 40, 120, 0.4, 16, 30, 0.9, -40, 3, 16);
    ring(p, S.ringW, x, y + 20, 10, 70, 0.3, 0.8);
    if (ev.coins > 0) {
      burst(p, S.coin, x, y, Math.min(8, 2 + ev.coins / 4), 60, 160, 0.7, 13, 13, 1, 520, 0.5, 2 | 32, 5);
      X().number(p, x, y - 30, ev.coins, 'g', 1, 0, true, false);
    }
    if (ev.stones > 0) {
      burst(p, S.gem, x, y, 2 + ev.stones, 60, 160, 0.7, 15, 15, 1, 520, 0.5, 2 | 32, 4);
      X().number(p, x, y - 30, ev.stones, 's', 1.05, 0, true, false);
    }
  }
  function onMove(ev) {
    var g = GEO[ev.p] || GEO0;
    var p = ev.p, st = PS[p]; if (!st || !FBP[p]) return;
    var a = ev.from, b = ev.to, i, t;
    if (a < 0 || b < 0 || a >= NS || b >= NS) return;
    st.moved[a] = now; st.moved[b] = now; st.glowDirty = true; st.hintDirty = true;
    if (st.prevU[a] && st.prevU[a] === st.prevU[b]) {          // pour: copies of a join b
      for (i = st.prevN[b]; i < 3; i++) { st.cx[b * 3 + i] = g.scx[a]; st.cy[b * 3 + i] = g.scy[a]; st.born[b * 3 + i] = -9; }
      return;
    }
    for (i = 0; i < 3; i++) {                                  // swap: per-copy state travels with the units
      var ia = a * 3 + i, ib = b * 3 + i;
      t = st.atkT[ia]; st.atkT[ia] = st.atkT[ib]; st.atkT[ib] = t;
      t = st.face[ia]; st.face[ia] = st.face[ib]; st.face[ib] = t;
      t = st.cx[ia]; st.cx[ia] = st.cx[ib]; st.cx[ib] = t;
      t = st.cy[ia]; st.cy[ia] = st.cy[ib]; st.cy[ib] = t;
      st.born[ia] = -9; st.born[ib] = -9;
    }
    var pu = st.prevU[a]; st.prevU[a] = st.prevU[b]; st.prevU[b] = pu;
    var pn = st.prevN[a]; st.prevN[a] = st.prevN[b]; st.prevN[b] = pn;
    burst(p, S.puffW, g.scx[b], g.scy[b] + 30, 4, 30, 80, 0.35, 12, 22, 0.8, -20, 3, 16);
  }
  function onUpgrade(ev) {
    var g = GEO[ev.p] || GEO0;
    var p = ev.p, G = lastGame, Pl = G && G.players && G.players[p]; if (!Pl || !FBP[p]) return;
    var R = { basic: [0, 1], epic: [2], legend: [3, 4] }[ev.k], spr = ev.k === 'luck' ? S.clover : (ev.k === 'legend' ? S.arrowUpY : S.arrowUp);
    for (var s = 0; s < NS; s++) {
      var u = Pl.slots[s].u; if (!u) continue;
      if (R && R.indexOf(UNITS[u] ? UNITS[u].r : -1) < 0) continue;
      P(p, spr, g.scx[s] + rnd(-14, 14), g.scy[s] + 10, 0, -70, 0.7, 14, 16, 1, 0, 0.5, 16 | 32);
      P(p, ev.k === 'legend' ? S.sparkY : S.sparkG, g.scx[s], g.scy[s], 0, -40, 0.4, 30, 10, 0.9, 0, 0, 1);
      if (!R) break;
    }
  }
  function onGift(ev) {
    var A = FBP[ev.p], B = FBP[ev.to];
    if (!A || !B || !PS[ev.to]) return;
    var dur = 0.85;
    PS[ev.to].pend[ev.ds] = now + dur;
    var e = efx(E_GIFT, ev.to, dur); if (!e) return;
    var ga = GEO[ev.p] || GEO0, gb = GEO[ev.to] || GEO0;
    e.x = A.x + ga.scx[ev.s] * A.s; e.y = A.y + ga.scy[ev.s] * A.s; e.x2 = B.x + gb.scx[ev.ds] * B.s; e.y2 = B.y + gb.scy[ev.ds] * B.s;
    e.u = ev.u; e.s = ev.ds; e.v = UNITS[ev.u] ? UNITS[ev.u].r : 0;
    burst(ev.p, S.sparkPk, ga.scx[ev.s], ga.scy[ev.s], 10, 60, 180, 0.4, 16, 5, 1, 0, 3, 1);
  }
  function onSkill(ev) {
    var p = ev.p, st = PS[p]; if (!st || !FBP[p]) return;
    var ex = UX(p, ev.x, ev.y), ey = UY(p, ev.x, ev.y);
    if (ev.k === 'timestop') {
      st.tsT0 = now;
      ring(p, S.shockW, ex, ey, 30, 1050, 0.6, 1);       // ≈ the field's diagonal: bigger is clipped anyway
      ring(p, S.shockB, ex, ey, 20, 760, 0.5, 1);
      flashIf(p, '#cfe8ff', 0.32, 0.35);
      shakeIf(p, 0.2);
    } else if (ev.k === 'blackhole') {
      var b = efx(E_BH, p, 1.15); if (b) { b.x = ex; b.y = ey - 6; b.r = 150; }
      shakeIf(p, 0.28);
    } else if (ev.k === 'dice') {
      var cnt = 0;
      for (var i = 0; i < EFX.length; i++) if (EFX[i].type === E_DICE && !EFX[i].mine) cnt++;
      if (cnt >= 10) return;
      var m = monPos(p, -1, ev.x, ev.y);
      var d = efx(E_DICE, p, 0.95); if (d) { d.x = m.x; d.y = m.y - 46; d.v = ev.v | 0; d.r = ev.v === 6 ? 1.2 : 0.9; }
    }
  }
  function onCoin(ev) {
    var p = ev.p; if (!FBP[p]) return;
    var x = UX(p, ev.x, ev.y), y = UY(p, ev.x, ev.y) - 20;
    P(p, S.coin, x, y, rnd(-20, 20), -160, 0.65, 15, 15, 1, 360, 0, 16 | 32);
    P(p, S.sparkY, x, y, 0, -60, 0.3, 26, 10, 1, 0, 0, 1);
    X().number(p, x, y - 18, ev.g, 'g', ev.g >= 5 ? 1.1 : 0.85, 0, true, false);
  }
  function onStone(ev) {
    var p = ev.p; if (!FBP[p]) return;
    var x = UX(p, ev.x, ev.y), y = UY(p, ev.x, ev.y) - 24;
    for (var i = 0; i < Math.min(6, ev.n || 1); i++) P(p, S.gem, x + rnd(-10, 10), y, rnd(-80, 80), rnd(-260, -160), 0.9, 17, 17, 1, 480, 0, 2 | 16 | 32, 0, rnd(-4, 4));
    P(p, S.glowB, x, y, 0, 0, 0.4, 30, 90, 0.9, 0, 0, 1);
    X().number(p, x, y - 26, ev.n || 1, 's', 1.25, 0, true, false);
  }
  function onHunt(ev) {
    var p = ev.p; if (!FBP[p] || ev.st !== 'fail') return;
    var m = monPos(p, ev.m, 0, 0); if (!m.ok) return;
    burst(p, S.puffW, m.x, m.y - 20, 14, 60, 200, 0.6, 24, 50, 0.95, -60, 2, 16);
    var cv = X().textSprite('도망!', { font: 'bhs', px: Math.round(24 * dpr), grad: ['#ffffff', '#c9d1d9'], stroke: INK, sw: 0.16 });
    X().textFloat(p, m.x, m.y - m.s, cv, 1, 1.2, 40);
  }
  function onBox(ev) {
    var p = ev.p, st = PS[p]; if (!st || !FBP[p]) return;
    var x = UX(p, ev.x, ev.y), y = UY(p, ev.x, ev.y) - 18;
    if (ev.st === 'spawn') {
      st.boxT0 = now;
      ring(p, S.shockY, x, y, 10, 200, 0.45, 1);
      burst(p, S.sparkY, x, y, 14, 60, 220, 0.5, 18, 6, 1, 0, 2, 1);
    } else if (ev.st === 'expire') {
      burst(p, S.puffW, x, y, 10, 40, 140, 0.5, 20, 40, 0.9, -40, 2, 16);
    } else if (ev.st === 'open') {
      var k = ev.reward && ev.reward.k, e = efx(E_BOXOPEN, p, 0.6);
      if (e) { e.x = x; e.y = y; e.u = k; }
      ring(p, S.shockY, x, y, 10, 240, 0.45, 1);
      P(p, S.glowY, x, y, 0, 0, 0.35, 40, 160, 1, 0, 0, 1);
      if (k === 'coins') burst(p, S.coin, x, y, 14, 140, 320, 0.9, 15, 15, 1, 700, 0.5, 2 | 16 | 32, 6);
      else if (k === 'stones') burst(p, S.gem, x, y, 6, 120, 260, 0.9, 17, 17, 1, 640, 0.5, 2 | 16 | 32, 4);
      else if (k === 'summon') { burst(p, S.sparkPk, x, y, 20, 100, 320, 0.6, 20, 6, 1, 0, 2, 1); ring(p, S.shockPk, x, y, 10, 220, 0.5, 1); }
      else if (k === 'trap') {
        burst(p, S.puffV, x, y, 14, 60, 220, 0.8, 26, 56, 0.9, -30, 2, 16);
        burst(p, S.skull, x, y, 5, 80, 200, 0.9, 20, 20, 1, 300, 1, 2 | 16 | 32, 6);
        var cv = X().textSprite('꽝!', { font: 'bhs', px: Math.round(30 * dpr), grad: ['#ffd8d8', '#ff3a4a'], stroke: INK, sw: 0.16 });
        X().textFloat(p, x, y - 30, cv, 1, 1.2, 46);
        shakeIf(p, 0.25);
      }
    }
  }
  function onEnd(ev) {
    BIG = !!ev.win;
    try { endFx(ev); } finally { BIG = false; }
  }
  function endFx(ev) {
    for (var i = 0; i < FIELDS.length; i++) {
      var p = FIELDS[i].p, uw = FIELDS[i].g.uw;
      if (ev.win) {
        for (var j = 0, nJ = X().n(70, BIG); j < nJ; j++) P(p, S.conf[j % 6], rnd(40, uw - 40), rnd(-60, 0), rnd(-60, 60), rnd(40, 160), rnd(2, 3.2), 11, 11, 1, 60, 0.3, 2 | 32, rnd(0, 6), rnd(-6, 6));
      }
    }
    if (ev.win) X().flash('#fff6d0', 0.45 * (reduced ? 0.4 : 1), 0.8);
    else { X().flash('#ff2040', 0.4 * (reduced ? 0.4 : 1), 0.9); shakeIf(viewOpt.myIdx, 0.6); }
  }

  // ═══════════════════════════ PER-FRAME BOARD STATE ═══════════════════════════
  function scanBoard(p, Pl, game, dt) {
    var st = PS[p], slots = Pl.slots, s, k, changed = false, glide = 1 - Math.exp(-dt * 16), G = GEO[p] || GEO0;
    for (s = 0; s < NS; s++) {
      var sl = slots[s], u = sl.u || null, n = u ? clamp(sl.n | 0, 1, 3) : 0, pu = st.prevU[s], pn = st.prevN[s];
      var moved = now - st.moved[s] < 0.05, pend = st.pend[s];
      if (u !== pu) {
        changed = true;
        for (k = 0; k < 3; k++) {
          var i = s * 3 + k;
          if (k < n) {
            if (!moved) { st.born[i] = pend > now - 0.5 ? pend : now; st.cx[i] = NaN; st.atkT[i] = -9; st.face[i] = G.scx[s] < G.uw / 2 ? 1 : 0; }
          }
        }
      } else if (n !== pn) {
        changed = true;
        for (k = pn; k < n; k++) {
          var j = s * 3 + k;
          if (!moved) { st.born[j] = pend > now - 0.5 ? pend : now; st.cx[j] = NaN; st.atkT[j] = -9; st.face[j] = G.scx[s] < G.uw / 2 ? 1 : 0; }
        }
      }
      st.prevU[s] = u; st.prevN[s] = n;
      if (pend > 0 && pend < now - 0.5) st.pend[s] = -1;
      for (k = 0; k < n; k++) {                               // glide copies toward their stack positions
        var q = s * 3 + k, tx = G.upx[s * 12 + n * 3 + k], ty = G.upy[s * 12 + n * 3 + k];
        if (st.cx[q] !== st.cx[q]) { st.cx[q] = tx; st.cy[q] = ty; }
        else { st.cx[q] += (tx - st.cx[q]) * glide; st.cy[q] += (ty - st.cy[q]) * glide; }
      }
    }
    if (changed) { st.hintDirty = true; st.glowDirty = true; }
    if (st.hintDirty) {
      st.hintDirty = false;
      st.paladin = false; st.chrono = -1; st.fortune.fill(0); st.ingr.fill(0);
      for (s = 0; s < NS; s++) {
        var uu = slots[s].u, def = uu && UNITS[uu];
        st.merge[s] = def && slots[s].n >= 3 && def.r <= 2 ? 1 : 0;
        if (!def) continue;
        if (def.auraAspd || def.auraDmg) st.paladin = true;
        if (def.auraSlow && st.chrono < 0) st.chrono = s;
        if (def.auraNb) { st.fortune[s] = 2; var nb = neighbours(s); for (k = 0; k < nb.length; k++) if (!st.fortune[nb[k]]) st.fortune[nb[k]] = 1; }
      }
      if (p === viewOpt.myIdx && UB.Sim && UB.Sim.craftable) {
        var cr = UB.Sim.craftable(game, p);
        for (var c = 0; c < cr.length; c++) {
          var rec = D.RECIPES[cr[c]];
          for (s = 0; s < NS; s++) if (slots[s].u && rec.indexOf(slots[s].u) >= 0) st.ingr[s] = 1;
        }
      }
    }
  }
  var NBC = [];
  function neighbours(s) {
    if (NBC[s]) return NBC[s];
    var out = [], row = Math.floor(s / COLS), col = s % COLS;
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var r2 = row + dr, c2 = col + dc;
      if (r2 >= 0 && r2 < ROWS && c2 >= 0 && c2 < COLS) out.push(r2 * COLS + c2);
    }
    return (NBC[s] = out);
  }

  // ═══════════════════════════ UPDATE (effects) ═══════════════════════════
  function updateEffects(dt) {
    for (var i = 0; i < EFX.length; i++) {
      var e = EFX[i], u = (now - e.t0) / e.dur;
      if (u >= 1 || e.done) {
        if (e.type === E_PROJ) { projCount--; projImpact(e); }
        else if (e.type === E_GIFT) giftArrive(e);
        e.ref = null; e.pts = null; e.k = null;
        EFX[i] = EFX[EFX.length - 1]; EFX.pop(); EPOOL.push(e); i--;
        continue;
      }
      var p = e.p;
      switch (e.type) {
        case E_PROJ:
          var kd = e.k;
          if (e.ref && !e.ref.dead) { var rq = refPos(p, e.ref); e.x2 = rq.x; e.y2 = rq.y - (e.ref.size || 16) * 0.8; }
          if (kd.flame && (frameNo & 1) === 0) {
            var q = projPos(e, u);
            P(p, kd.flame, q.x, q.y, rnd(-20, 20), rnd(-40, -10), 0.28, kd.size * 0.5, 4, 0.9, 0, 2, 1);
          }
          if (kd.leaves && (frameNo % 3) === 0) { var q2 = projPos(e, u); P(p, S.leafL, q2.x, q2.y, rnd(-30, 30), rnd(-30, 30), 0.4, 8, 6, 0.9, 0, 2, 2, rnd(0, 6), rnd(-8, 8)); }
          if (kd.fuse && (frameNo & 1) === 0) { var q3 = projPos(e, u); P(p, S.sparkY, q3.x + 6, q3.y - 9, rnd(-30, 30), rnd(-60, -20), 0.18, 10, 3, 1, 0, 0, 1); }
          break;
        case E_BREATH:
          var c = X().n(3);
          for (var j = 0; j < c; j++) {
            var t = Math.random(), bx = lerp(e.x, e.x2, t * u * 1.25), by = lerp(e.y, e.y2, t * u * 1.25);
            P(p, Math.random() < 0.5 ? S.flameR : S.flameO, bx + rnd(-8, 8), by + rnd(-8, 8), (e.x2 - e.x) * 1.2, (e.y2 - e.y) * 1.2, 0.26, 14 + t * 22, 30, 0.95, -40, 3, 1);
          }
          break;
        case E_METEOR:
          if ((frameNo & 1) === 0) {
            var mx = lerp(e.x, e.x2, u * u), my = lerp(e.y, e.y2, u * u);
            P(p, S.flameO, mx, my, rnd(-30, 30), rnd(-60, -20), 0.35, 34, 8, 0.95, 0, 2, 1);
            P(p, S.puffD, mx, my, rnd(-20, 20), -20, 0.6, 20, 40, 0.5, -20, 1, 0);
          }
          break;
        case E_ZONE:                          // fewer, larger, longer-lived puffs: same coverage, half the draws
          if (Math.random() < dt * 11 * X().Q.mul * (1 - X().pressure() * 0.5)) {
            var a = Math.random() * TAU, d = Math.sqrt(Math.random()) * e.r * 0.75;
            P(p, Math.random() < 0.6 ? S.puffTox : S.puffGr, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.7, rnd(-12, 12), rnd(-26, -6), 1.0, e.r * 0.3, e.r * 0.5, 0.42, 0, 1, 8);
            if (Math.random() < 0.4) P(p, S.bubbleTox, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.7, 0, -40, 0.6, 5, 10, 0.95, 0, 0, 16);
            if (Math.random() < 0.08) P(p, S.skull, e.x + Math.cos(a) * d * 0.5, e.y - 10, 0, -50, 0.8, 14, 18, 0.8, 0, 0, 8 | 16);
          }
          break;
        case E_BH:
          if (Math.random() < dt * 60 * X().Q.mul) {
            var ba = Math.random() * TAU, rr = e.r * rnd(1.0, 1.5);
            var sx = e.x + Math.cos(ba) * rr, sy = e.y + Math.sin(ba) * rr * 0.75;
            var vx = (e.x - sx) * 2.6 - Math.sin(ba) * rr * 1.4, vy = (e.y - sy) * 2.6 + Math.cos(ba) * rr * 1.0;
            P(p, Math.random() < 0.5 ? S.streakV : S.streakP, sx, sy, vx, vy, 0.34, 16, 6, 1, 0, 0, 1 | 4);
          }
          break;
        case E_GIFT:
          if ((frameNo & 1) === 0) {
            var gq = giftPos(e, u);
            X().emit(-1, Math.random() < 0.5 ? S.sparkPk : S.sparkY, gq.x, gq.y, rnd(-30, 30), rnd(-30, 30), 0.4, 14, 4, 1, 0, 1, 1);
          }
          break;
        case E_ORB:
          if ((frameNo & 1) === 0) {
            var oq = orbPos(e, u);
            P(p, S.sparkR5[e.v] || S.sparkW, oq.x, oq.y, rnd(-20, 20), rnd(-20, 20), 0.3, 16, 4, 1, 0, 1, 1);
          }
          break;
      }
    }
  }
  var PQ = { x: 0, y: 0, gx: 0, gy: 0 };
  function projPos(e, u) {
    u = clamp(u, 0, 1);
    PQ.gx = lerp(e.x, e.x2, u); PQ.gy = lerp(e.y, e.y2, u);
    PQ.x = PQ.gx; PQ.y = PQ.gy - Math.sin(u * Math.PI) * e.a;
    return PQ;
  }
  function projImpact(e) {
    if (e.k && e.k.imp && e.k.imp !== 'none') impactFx(e.p, e.k.imp, e.x2, e.y2);
  }
  var GQ = { x: 0, y: 0 };
  function giftPos(e, u) {
    var t = easeOut(u), mx = (e.x + e.x2) / 2 + (e.y2 - e.y) * 0.25, my = (e.y + e.y2) / 2 - Math.abs(e.x2 - e.x) * 0.1 - 40;
    GQ.x = (1 - t) * (1 - t) * e.x + 2 * (1 - t) * t * mx + t * t * e.x2;
    GQ.y = (1 - t) * (1 - t) * e.y + 2 * (1 - t) * t * my + t * t * e.y2;
    return GQ;
  }
  function giftArrive(e) {
    var g = GEO[e.p] || GEO0;
    var p = e.p, x = g.scx[e.s], y = g.scy[e.s];
    ring(p, S.shockPk, x, y, 10, 220, 0.45, 1);
    burst(p, S.sparkPk, x, y, 16, 80, 260, 0.5, 18, 6, 1, 0, 2, 1);
    burst(p, S.star5Pk, x, y, 5, 80, 200, 0.6, 12, 10, 1, 300, 1, 2 | 16, 6);
  }
  function orbPos(e, u) {
    var t = easeOut(u * 0.9 + u * u * 0.1), mx = (e.x + e.x2) / 2, my = (e.y + e.y2) / 2 - e.a;
    GQ.x = (1 - t) * (1 - t) * e.x + 2 * (1 - t) * t * mx + t * t * e.x2;
    GQ.y = (1 - t) * (1 - t) * e.y + 2 * (1 - t) * t * my + t * t * e.y2;
    return GQ;
  }

  // ═══════════════════════════ DRAW: FIELD ═══════════════════════════
  var UO = { t: 0, atk: 0, flip: false, alpha: 1, sel: false, lite: false };
  var MO = { t: 0, dir: 'r', flash: 0, fx: 0, alpha: 1, id: 0, lod: 0, mono: 0 };
  /** monster-crowd LOD level of a field: 0 full, 1 lite statuses, 2 + no shadows (thresholds lower on 'low'/auto-low) */
  function crowdLevel(n, tiny) {
    var a = high ? (tiny ? 28 : 45) : (tiny ? 16 : 26), b = high ? 100 : 60;
    return n > b ? 2 : (n > a ? 1 : 0);
  }
  var ORDER = new Int32Array(1024), RX = new Float32Array(1024), RY = new Float32Array(1024), BK = new Int32Array(160), BK2 = new Int32Array(160);
  var BARS = new Uint8Array(1024), BARC = new Set();

  function setT(L) { ctx.setTransform(L.k, 0, 0, L.k, L.dx, L.dy); dImgK = L.k; }
  var dImgK = 1;                                   // device px per unit of the current transform (set by setT)
  function dImg(id, x, y, size, a) {                  // centred sprite (field units) in current transform
    var F = X(), cv = F.img(id); if (!cv) return;
    var w = cv.width, h = cv.height, sc = size / (w > h ? w : h);
    if (a != null) ctx.globalAlpha = a;
    if (size * dImgK > F.SOFT_PX && F.soft(id)) {      // big soft glow: nearest-neighbour sampling (≈3× cheaper)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, x - w * sc / 2, y - h * sc / 2, w * sc, h * sc);
      ctx.imageSmoothingEnabled = true;
      return;
    }
    ctx.drawImage(cv, x - w * sc / 2, y - h * sc / 2, w * sc, h * sc);
  }
  /** like dImgR (uniform scale) but from an angle-quantized pre-rotated copy → axis-aligned draw (~4× cheaper on a
   *  CPU rasterizer). `sym` = rotational symmetry of the sprite (4 for 4-arm swirls); 16 steps per symmetric period. */
  function dImgQ(L, id, x, y, size, rot, a, sym, maxPx, steps) {
    var F = X(), src = F.img(id); if (!src) return;
    var r = F.rimg(id, rot, steps || (sym ? 16 : 32), TAU / (sym || 1), maxPx || 112);
    if (!r) return;
    var g = size / (src.width > src.height ? src.width : src.height) * L.k / r.f, w = r.cv.width * g, h = r.cv.height * g;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (a != null) ctx.globalAlpha = a;
    ctx.drawImage(r.cv, L.dx + x * L.k - w / 2, L.dy + y * L.k - h / 2, w, h);
  }
  function dImgR(L, id, x, y, size, rot, a, sx, sy) { // rotated / scaled sprite in field units
    var cv = X().img(id); if (!cv) return;
    var w = cv.width, h = cv.height, sc = size / (w > h ? w : h) * L.k, cs = Math.cos(rot), sn = Math.sin(rot);
    var ax = sx == null ? 1 : sx, ay = sy == null ? 1 : sy;
    ctx.setTransform(cs * sc * ax, sn * sc * ax, -sn * sc * ay, cs * sc * ay, L.dx + x * L.k, L.dy + y * L.k);
    if (a != null) ctx.globalAlpha = a;
    ctx.drawImage(cv, -w / 2, -h / 2);
  }

  // opt-in section profiler (UB.Render.profile(true)); zero cost when off
  var PROF = null, profT = 0;
  var probeCv = null, probeX = null;
  function pmark(name) {
    if (!PROF) return;
    if (DBG.flush) {
      if (!probeCv) { probeCv = X().mk(1, 1); probeX = probeCv.getContext('2d', { willReadFrequently: true }); }
      probeX.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1); probeX.getImageData(0, 0, 1, 1);
    }
    var t = performance.now();
    PROF[name] = (PROF[name] || 0) + (t - profT);
    profT = t;
    if (DBG.onMark) DBG.onMark(name);
  }
  function drawField(L, Pl, game) {
    var p = L.p, st = PS[p], F = X();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    var clipped = !!L.clip;
    if (clipped) { ctx.save(); ctx.beginPath(); ctx.rect(L.clip[0], L.clip[1], L.clip[2], L.clip[3]); ctx.clip(); F.setCull(L.clip[0], L.clip[1], L.clip[0] + L.clip[2], L.clip[1] + L.clip[3]); }
    else F.setCull(0, 0, DW, DH);
    var I = L.isl;
    if (!I && spritesReady) I = L.isl = islandFor(L);
    if (I) {
      if (Math.abs(L.k - I.k) < 1e-6) {
        ctx.drawImage(I.cv, L.dx + I.ox, L.dy + I.oy);
        var ig = st.tsI > 0.01 || st.chrono >= 0 ? islandGrey(I) : null;     // pre-built as soon as a 시간술사 exists
        if (ig && st.tsI > 0.01) { ctx.globalAlpha = Math.min(1, st.tsI * 0.92); ctx.drawImage(ig, L.dx + I.ox, L.dy + I.oy); ctx.globalAlpha = 1; }
      } else { var iq = L.k / I.k; ctx.drawImage(I.cv, L.dx + I.ox * iq, L.dy + I.oy * iq, I.cv.width * iq, I.cv.height * iq); }
    }
    pmark('island');
    setT(L);
    drawPathFlow(L, st);
    pmark('g.path');
    drawPortal(L, st);
    pmark('g.portal');
    F.drawParticles(ctx, p, L.k, L.dx, L.dy, 2);          // ground decals
    pmark('g.decals');
    setT(L);
    if (!DBG.noTiles) drawTiles(L, Pl, st);
    pmark('g.tiles');
    if (!DBG.noGfx) drawGroundFx(L);
    var fb = focusBossOf(game, p);
    if (fb) drawFocusLines(L, Pl, st, fb);
    pmark('g.fx');
    drawMonsters(L, Pl, st);
    pmark('monsters');
    if (!DBG.noUnits) drawUnits(L, Pl, st);
    pmark('units');
    drawBox(L, Pl, st);
    if (!DBG.noFxMid) drawFxMid(L);
    pmark('fxmid');
    if (!DBG.noPart) { F.drawParticles(ctx, p, L.k, L.dx, L.dy, 0); F.drawParticles(ctx, p, L.k, L.dx, L.dy, 1); }
    pmark('particles');
    setT(L);
    if (!DBG.noFxTop) drawFxTop(L);
    pmark('fxtop');
    if (!DBG.noBars) drawBars(L, Pl, st);
    pmark('bars');
    var hPx = (11.5 + 6 * clamp((L.s - 0.45) / 0.8, 0, 1)) * dpr;
    var nMinY = L.g.vy0 + 4 + hPx * 0.55 / L.k;            // numbers never rise above the island (name plate)
    if (!DBG.noFloat) F.drawFloaters(ctx, p, L.k, L.dx, L.dy, hPx, L.dy + nMinY * L.k);
    // number footprint + spawn budget for the next events: ~1 new number per 120 CSS px of field width per 0.15 s
    F.setFieldMetrics(p, hPx / L.k, clamp(Math.round(L.g.uw * L.s / 120), 3, 7), nMinY, L.g.vx0 + 6, L.g.vx1 - 6);
    if (st.tsI > 0.01) drawTimeStopClock(L, st);
    if (clipped) { ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    pmark('floaters');
  }

  var CHS = [];
  function chevScaled(k) {                   // chevrons pre-scaled to device px → 1:1 integer blits (per scale)
    for (var q = 0; q < CHS.length; q++) if (CHS[q].k === k) return CHS[q].set;
    var F = X(), px = Math.max(4, Math.round(15 * k));
    var set = chev.map(function (dirs) { return dirs.map(function (src) { var cv = F.mk(px, px), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, px, px); return cv; }); });
    CHS.push({ k: k, set: set }); if (CHS.length > 3) CHS.shift();
    return set;
  }
  function drawPathFlow(L, st) {
    if (!chev) return;
    var chrono = st.chrono >= 0, spacing = 60;
    var off = (now * (chrono ? 20 : 34)) % spacing, n = Math.floor(PLEN / spacing), sz = 15;
    if (crowd > 0.7 || st.lod === 2) return;         // the path is carpeted with monsters anyway
    var fast = !FOC.anim, set = fast ? chevScaled(L.k)[chrono ? 1 : 0] : chev[chrono ? 1 : 0];
    if (fast) ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (var i = 0; i < n; i++) {
      var d = i * spacing + off, q = pathU(L.g, d);
      var a = d < 50 ? d / 50 : 1;
      a *= chrono ? 0.7 + 0.3 * Math.sin(now * 3 + i) : 0.5;
      var dir = q.ang > 2.5 || q.ang < -2.5 ? 2 : (q.ang > 0.7 ? 1 : (q.ang < -0.7 ? 3 : 0)), cv = set[dir];
      ctx.globalAlpha = a;
      if (fast) ctx.drawImage(cv, Math.round(L.dx + q.x * L.k - cv.width / 2), Math.round(L.dy + q.y * L.k - cv.height / 2));
      else ctx.drawImage(cv, q.x - sz / 2, q.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
    if (fast) setT(L);
  }
  function drawPortal(L, st) {
    var q = L.g.portal, x = q[0], y = q[1], pulse = st.portal, red = st.portalRed;
    ctx.globalCompositeOperation = 'lighter';
    dImg(red > 0.05 ? S.glowR : S.glowP, x, y, 70 + pulse * 40, 0.55 + pulse * 0.4);
    dImgQ(L, red > 0.5 ? S.swirlR : S.swirlP, x, y, 52 + pulse * 10, -now * 2.2, 0.95, 4);
    dImgQ(L, S.swirlPk, x, y, 34, now * 3.1, 0.6 + pulse * 0.3, 4);
    setT(L);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    if (high && Math.random() < 0.25) {
      var a = Math.random() * TAU;
      P(L.p, S.sparkP, x + Math.cos(a) * 30, y + Math.sin(a) * 30, -Math.cos(a) * 50 - Math.sin(a) * 40, -Math.sin(a) * 50 + Math.cos(a) * 40, 0.5, 9, 3, 0.9, 0, 0, 1);
    }
  }
  function drawTiles(L, Pl, st) {
    var p = L.p, slots = Pl.slots, s, i, F = X(), g = L.g;
    if (st.glowDirty || !st.glowCv || (st.glowK !== L.k && !FOC.anim)) buildGlowLayer(L, Pl, st);
    if (st.glowCv) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (st.glowK === L.k) ctx.drawImage(st.glowCv, L.dx + st.glowOX, L.dy + st.glowOY);
      else { var gq = L.k / st.glowK; ctx.drawImage(st.glowCv, L.dx + st.glowOX * gq, L.dy + st.glowOY * gq, st.glowCv.width * gq, st.glowCv.height * gq); }
      setT(L);
    }
    var TCc = FOC.anim ? null : tileCache(L.k);
    for (s = 0; s < NS; s++) {
      var sl = slots[s], u = sl.u, x = g.tlx[s], y = g.tly[s];
      if (u && UNITS[u] && UNITS[u].r === 4) {
        var hp = (now * 1.6 + s * 0.4) % 6;
        if (TCc) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(TCc.myth[Math.floor(hp * 2) % 12], Math.round(L.dx + (x - 8) * L.k), Math.round(L.dy + (y - 8) * L.k));
          setT(L);
        } else {
          var h0 = Math.floor(hp), hf = hp - h0;
          ctx.globalAlpha = 1; ctx.drawImage(tileMyth[h0], x - 8, y - 8, CELL + 16, CELL + 16);
          ctx.globalAlpha = hf; ctx.drawImage(tileMyth[(h0 + 1) % 6], x - 8, y - 8, CELL + 16, CELL + 16);
          ctx.globalAlpha = 1;
        }
      }
      if (sel && sel.p === p && sel.slot === s) {
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(rt * 7);
        ctx.drawImage(tileGlow[0], x - 10, y - 10, CELL + 20, CELL + 20);
        ctx.lineWidth = Math.max(3, 2 / L.s); ctx.strokeStyle = '#ffffff';
        F.rrect(ctx, x + 4, y + 4, CELL - 8, CELL - 8, 18); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (drag && drag.p === p && drag.over === s && drag.from !== s) {
        ctx.globalAlpha = 0.6 + 0.3 * Math.sin(rt * 9);
        ctx.fillStyle = '#7dff9a'; F.rrect(ctx, x + 6, y + 6, CELL - 12, CELL - 12, 16); ctx.fill();
        ctx.globalAlpha = 1; ctx.lineWidth = Math.max(3, 2 / L.s); ctx.strokeStyle = '#eaffef';
        F.rrect(ctx, x + 4, y + 4, CELL - 8, CELL - 8, 18); ctx.stroke();
      }
      if (st.ingr[s] && p === viewOpt.myIdx) {
        var hh = (now * 2 + s * 0.5) % 6;
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(rt * 5 + s);
        ctx.lineWidth = Math.max(3.5, 2.2 / L.s); ctx.strokeStyle = RAINBOW[Math.floor(hh)];
        ctx.setLineDash(DASH); ctx.lineDashOffset = -rt * 40;
        F.rrect(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 19); ctx.stroke();
        ctx.setLineDash(NODASH);
        ctx.globalAlpha = 1;
      }
    }
    // paladin: holy bed is baked into the glow layer; rising sparkles keep it alive
    if (st.paladin) {
      if (high && Math.random() < 0.3) {
        var ps = (Math.random() * NS) | 0;
        if (slots[ps].u) P(p, S.sparkY, g.scx[ps] + rnd(-26, 26), g.scy[ps] + rnd(0, 30), 0, rnd(-60, -30), 0.8, 10, 4, 0.9, 0, 0, 1 | 8);
      }
    }
    // chrono: clock dial under the chrono, ticking forward one minute mark (6°) at a time
    if (st.chrono >= 0) {
      ctx.globalCompositeOperation = 'lighter';
      if (TCc) {
        var tk = now * 0.4 / (Math.PI / 30), ti = Math.floor(tk), tf = tk - ti, dc = TCc.dial[(ti + (tf > 0.82 ? 1 : 0)) % 15];
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(dc, Math.round(L.dx + g.scx[st.chrono] * L.k - dc.width / 2), Math.round(L.dy + (g.scy[st.chrono] + 6) * L.k - dc.height / 2));
      } else dImgR(L, S.dial, g.scx[st.chrono], g.scy[st.chrono] + 6, 130, now * 0.4, 0.38);
      setT(L);
      ctx.globalCompositeOperation = 'source-over';
    }
    // range circle of the selected unit
    if (sel && sel.p === p && lastGame && sel.slot >= 0 && sel.slot < NS) {
      var su = slots[sel.slot].u;
      if (su && UB.Sim && UB.Sim.unitStats) {
        var rs = rangeOf(lastGame, p, su, sel.slot);
        if (rs > 0) {
          ctx.globalAlpha = 0.1; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(g.scx[sel.slot], g.scy[sel.slot], rs, 0, TAU); ctx.fill();
          ctx.globalAlpha = 0.85; ctx.lineWidth = Math.max(2.5, 1.6 / L.s); ctx.strokeStyle = '#ffffff';
          ctx.setLineDash(DASH2); ctx.lineDashOffset = -rt * 30;
          ctx.stroke(); ctx.setLineDash(NODASH); ctx.globalAlpha = 1;
        }
      }
    }
  }
  var DASH = [14, 9], DASH2 = [12, 10], NODASH = [];
  var DBG = {};
  // status-overlay LOD: each status costs the sprite module 1–4 extra blits per monster, so crowded fields keep
  // only the most telling ones (freeze > stun > shield > enraged > burn > poison > slow > shred).
  var FX_PRI = [32, 2, 64, 128, 8, 4, 1, 16], LOD1 = new Uint8Array(256), LOD2 = new Uint8Array(256);
  (function () {
    for (var m = 0; m < 256; m++) {
      var got = 0, out1 = 0, out2 = 0;
      for (var i = 0; i < FX_PRI.length; i++) {
        if (!(m & FX_PRI[i])) continue;
        if (got === 0) out1 = FX_PRI[i];
        if (got < 2) out2 |= FX_PRI[i];
        got++;
      }
      LOD1[m] = out1; LOD2[m] = out2;
    }
  })();
  var rangeCache = { key: '', r: 0, t: -9 };
  function rangeOf(game, p, u, s) {
    var key = p + '|' + u + '|' + s;
    if (rangeCache.key === key && rt - rangeCache.t < 0.5) return rangeCache.r;
    var st = UB.Sim.unitStats(game, p, u, s);
    rangeCache.key = key; rangeCache.r = st ? st.range : 0; rangeCache.t = rt;
    return rangeCache.r;
  }

  function drawMonsters(L, Pl, st) {
    var mons = Pl.mons, n = mons.length, i, Sp = SPR(), F = X();
    if (n > 1024) n = 1024;
    // interpolate + counting sort by y (feet)
    BK.fill(0);
    var rot = L.g.rot;
    for (i = 0; i < n; i++) {
      var m = mons[i];
      var x = m.px + (m.x - m.px) * curAlpha, y = m.py + (m.y - m.py) * curAlpha;
      if (rot) { RX[i] = FH - y; RY[i] = x; } else { RX[i] = x; RY[i] = y; }
      var b = (RY[i] + 60) >> 2; if (b < 0) b = 0; else if (b > 159) b = 159;
      BK[b]++;
    }
    var acc = 0;
    for (i = 0; i < 160; i++) { BK2[i] = acc; acc += BK[i]; }
    for (i = 0; i < n; i++) { var bb = (RY[i] + 60) >> 2; if (bb < 0) bb = 0; else if (bb > 159) bb = 159; ORDER[BK2[bb]++] = i; }
    var hunt = Pl.hunt && Pl.hunt.active;
    // crowd LOD: 1 = one cheap sprite per status (≤ 2 statuses), 2 = also no ground shadows / glints (≤ 1 status)
    var tiny = 32 * L.k < 27, lvl = crowdLevel(n, tiny);
    var flashDur = lvl === 2 ? 0.06 : (lvl === 1 ? 0.09 : 0.13);
    st.lod = lvl;
    var mono = st.tsI > 0.01 ? st.tsI * 0.85 : 0;           // time stop: monsters drained of colour
    // 시간술사's aura slows every monster on the field: the cyan path flow already says so, a per-monster ice tint
    // on all of them would only cost a blit each and tell nothing
    var auraMask = st.chrono >= 0 ? 254 : 255;
    MO.t = now; MO.mono = mono;
    for (var o = 0; o < n; o++) {
      i = ORDER[o];
      var mm = mons[i], sz = 2 * (mm.size || 16), rx = RX[i], ry = RY[i];
      var special = isBig(mm);
      if (special) rx = RX[i] = edgeU(L, mm.t, sz, rx);       // RX is reused by drawBars (bars, timer, reticle)
      if (mm.hunt >= 0) drawHuntRing(L, mm, rx, ry, sz, hunt);
      var ft = st.flash.get(mm.id);
      MO.flash = ft !== undefined ? clamp(1 - (now - ft) / (special ? 0.1 : flashDur), 0, 1) * (mm.boss ? 0.55 : 1) : 0;
      var fxm = mm.fx & auraMask;
      if (lvl && !special) fxm = lvl === 2 ? LOD1[fxm] : LOD2[fxm];
      MO.dir = rot ? (DIRR[mm.dir] || 'r') : (mm.dir || 'r'); MO.fx = fxm; MO.alpha = 1; MO.id = mm.id; MO.lod = special ? 0 : lvl; MO.mono = mono;
      if (DBG.nofx) MO.fx = 0; if (DBG.noflash) MO.flash = 0; if (DBG.skip) continue;
      if (Sp) Sp.drawMonster(ctx, mm.t, rx, ry - sz * 0.22, sz, MO);
    }
    // corpses (death pops)
    for (i = 0; i < EFX.length; i++) {
      var e = EFX[i];
      if (e.type !== E_CORPSE || e.p !== L.p) continue;
      var cx = e.x, cy = e.y, s2 = e.s;
      if (e.ref) { cx = UX(e.p, e.ref.x, e.ref.y); cy = UY(e.p, e.ref.x, e.ref.y); }
      if (e.big) cx = edgeU(L, e.u, s2, cx);
      var pu = now < e.a ? 0 : (now - e.a) / 0.2;
      if (pu > 1) continue;
      var sq = 1 + 0.5 * pu, sx = sq, sy = 1 / sq;
      var fx2 = cx, fy2 = cy + s2 * 0.28;
      ctx.setTransform(L.k * sx, 0, 0, L.k * sy, L.dx + fx2 * L.k * (1 - sx), L.dy + fy2 * L.k * (1 - sy));
      MO.flash = pu > 0 ? 1 - pu * 0.5 : 0; MO.dir = e.k || 'r'; MO.fx = pu > 0 ? 0 : (st.lod ? LOD1[e.v & 255] : e.v); MO.alpha = 1 - pu; MO.id = e.b; MO.lod = st.lod;
      if (Sp) Sp.drawMonster(ctx, e.u, cx, cy - s2 * 0.22, s2, MO);
    }
    setT(L);
    void F;
  }
  function drawHuntRing(L, m, x, y, sz, hunt) {
    var F = X(), H = (D.HUNTS && D.HUNTS[m.hunt]) || { color: '#ffd84a' };
    var left = hunt && hunt.id === m.id ? clamp(hunt.t / HUNT_TIME, 0, 1) : 1;
    var gy = y + sz * 0.28, rx = sz * 0.62, ry = sz * 0.24;
    ctx.globalCompositeOperation = 'lighter';
    dImg(S.glowY, x, gy, sz * 1.5, 0.45 + 0.2 * Math.sin(now * 6));
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = Math.max(4, 2.4 / L.s); ctx.lineCap = 'round';
    ctx.globalAlpha = 0.6; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.ellipse(x, gy, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = left < 0.25 && Math.sin(now * 14) > 0 ? '#ff4d6d' : H.color;
    ctx.beginPath(); ctx.ellipse(x, gy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
    void F;
  }

  function drawTimeStopClock(L, st) {
    var I = st.tsI, F = X(), cx = L.g.uw / 2, cy = L.g.uh / 2, age = now - st.tsT0;
    var spin = age < 0.5 ? (1 - easeOut(age / 0.5)) * -14 : 0, tremble = Math.sin(now * 40) * 0.01;
    ctx.globalCompositeOperation = 'lighter';
    dImgQ(L, S.dial, cx, cy, 360 + 20 * Math.sin(age * 3), age * 0.2, 0.55 * I, 4, 160, 8);
    setT(L);
    ctx.globalCompositeOperation = 'source-over';
    // hands
    var ha = 0.9 + spin + tremble, ma = -1.7 + spin * 3 + tremble * 2;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.8 * I;
    ctx.strokeStyle = INK; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * 80, cy - Math.cos(ha) * 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * 125, cy - Math.cos(ma) * 125); ctx.stroke();
    ctx.strokeStyle = '#ffe58a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * 80, cy - Math.cos(ha) * 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * 125, cy - Math.cos(ma) * 125); ctx.stroke();
    ctx.fillStyle = '#ffe58a'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    // ripple rings
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 2; i++) {
      var ru = ((now * 0.8 + i * 0.5) % 1);
      dImg(S.ringB, cx, cy, 200 + ru * 520, (1 - ru) * 0.35 * I);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    void F;
  }

  function drawUnits(L, Pl, st) {
    var p = L.p, slots = Pl.slots, Sp = SPR(); if (!Sp) return;
    UO.lite = !high;
    for (var s = 0; s < NS; s++) {
      var sl = slots[s], u = sl.u; if (!u) continue;
      var n = clamp(sl.n | 0, 1, 3), size = USIZE[n], dragging = drag && drag.p === p && drag.from === s;
      for (var k = 0; k < n; k++) {
        var i = s * 3 + k, b = st.born[i];
        if (now < b) continue;
        var x = st.cx[i], y = st.cy[i];
        if (x !== x) { x = L.g.upx[s * 12 + n * 3 + k]; y = L.g.upy[s * 12 + n * 3 + k]; }
        var al = 1, dy = 0, pu = (now - b) / 0.17, atk = 1 - (now - st.atkT[i]) / 0.26;
        if (pu < 1) { al = 0.25 + 0.75 * pu; dy = -(1 - pu) * (1 - pu) * 40; }
        else if (pu < 2.6) { var la = 1 - (pu - 1) / 1.6; if (la > atk) atk = la; }
        UO.t = now + i * 0.613; UO.atk = atk > 0 ? atk : 0; UO.flip = st.face[i] === 1;
        UO.alpha = dragging ? 0.32 : al; UO.sel = false;
        Sp.drawUnit(ctx, u, x, y + dy, size, UO);
      }
      if (st.merge[s] && !dragging) drawMergeBadge(L, s);
    }
  }
  function drawMergeBadge(L, s) {
    var tx = L.g.tlx[s], ty = L.g.tly[s], x = tx + CELL - 16, y = ty + 16 + Math.sin(rt * 5 + s) * 3;
    ctx.globalCompositeOperation = 'lighter';
    dImg(S.glowG, x, y, 40, 0.7);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 12.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3ec46a'; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill();
    dImg(S.arrowUp, x, y - 0.5, 15, 1);
    var tw = Math.sin(rt * 4 + s * 1.7);
    if (tw > 0) {
      ctx.globalCompositeOperation = 'lighter';
      dImg(S.sparkW, tx + 22, ty + 30, 22 * tw, tw);
      dImg(S.sparkG, tx + 74, ty + 78, 18 * (1 - tw * 0.5), 0.8);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }
  function drawBox(L, Pl, st) {
    var B = Pl.box; if (!B) return;
    var Sp = SPR(), x = UX(L.p, B.x, B.y), y = UY(L.p, B.x, B.y) - 18 + Math.sin(rt * 4) * 4, F = X();
    var age = now - st.boxT0, pop = age < 0.3 ? easeOut(age / 0.3) * 1.15 - 0.15 * Math.max(0, age / 0.3 - 0.7) : 1;
    var blink = B.t < 2 ? (Math.sin(rt * 18) > 0 ? 1 : 0.45) : 1;
    ctx.globalCompositeOperation = 'lighter';
    dImgQ(L, S.rayWheel, x, y, 140 * pop, rt * 0.9, 0.35 * blink, 8, 160, 12);
    setT(L);
    dImg(S.glowY, x, y, 90 * pop, 0.6 * blink);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // timer ring
    var left = clamp(B.t / BOX_TIME, 0, 1), rr = 30 * pop;
    ctx.lineWidth = Math.max(5, 3 / L.s); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(27,16,48,0.7)'; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = left < 0.25 ? '#ff4d6d' : '#ffd84a';
    ctx.beginPath(); ctx.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
    if (Sp && Sp.icon) {
      var px = Math.max(8, Math.round(46 * L.k)), ic = Sp.icon('box', px);
      if (ic) {
        ctx.globalAlpha = blink;
        var wob = Math.sin(rt * 9) * 0.08, cw = Math.cos(wob) * pop, sw = Math.sin(wob) * pop;
        ctx.setTransform(cw, sw, -sw, cw, L.dx + x * L.k, L.dy + y * L.k);
        ctx.drawImage(ic, -px / 2, -px / 2);
        ctx.globalAlpha = 1;
      }
    }
    if (p0(L)) {
      var tc = F.textSprite('터치!', { font: 'bhs', px: Math.round(16 * dpr), grad: ['#fffbd0', '#ffc21a'], stroke: INK, sw: 0.2 });
      if (tc) {
        var by = L.dy + (y - 46 - Math.abs(Math.sin(rt * 6)) * 6) * L.k;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(tc, Math.round(L.dx + x * L.k - tc.width / 2), Math.round(by - tc.height / 2));
      }
    }
    setT(L);
  }
  function p0(L) { return L.p === viewOpt.myIdx; }

  function drawGroundFx(L) {
    for (var i = 0; i < EFX.length; i++) {
      var e = EFX[i]; if (e.p !== L.p) continue;
      var u = (now - e.t0) / e.dur;
      if (e.type === E_BH) {
        var grow = u < 0.15 ? easeOut(u / 0.15) : (u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1);
        dImg(S.discV, e.x, e.y + 8, e.r * 2.1 * grow, 0.5);
        dImgQ(L, S.swirlV, e.x, e.y, e.r * 2.0 * grow, -now * 7, 0.55, 4, 160);
        setT(L);
      } else if (e.type === E_METEOR) {
        var sh = clamp(u * 1.1, 0, 1);
        dImg(S.shadow, e.x2, e.y2 + 4, 30 + sh * 120, 0.3 + 0.6 * sh);
        ctx.globalCompositeOperation = 'lighter';
        dImg(S.glowO, e.x2, e.y2, 40 + sh * 140, 0.15 + 0.35 * sh);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      } else if (e.type === E_SMITE) {
        dImg(S.discY, e.x, e.y, e.r * 2 * easeOut(u * 3), 0.6 * (1 - u));
      } else if (e.type === E_PROJ && e.k.shadow) {
        var gx = lerp(e.x, e.x2, clamp(u, 0, 1)), gy = lerp(e.y, e.y2, clamp(u, 0, 1)) + 24;
        dImg(S.shadow, gx, gy, e.k.size * 1.1, 0.45);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFxMid(L) {
    var F = X();
    for (var i = 0; i < EFX.length; i++) {
      var e = EFX[i]; if (e.p !== L.p) continue;
      var u = (now - e.t0) / e.dur;
      if (u < 0) continue;
      switch (e.type) {
        case E_PROJ: drawProj(L, e, u); break;
        case E_TRACER: {
          var a = 1 - u, cv = F.img(S.streakY), dx = e.x2 - e.x, dy = e.y2 - e.y, len = Math.sqrt(dx * dx + dy * dy) + 1e-6;
          ctx.globalCompositeOperation = 'lighter';
          ctx.setTransform(dx / len * len / cv.width * L.k, dy / len * len / cv.width * L.k, -dy / len * 14 / cv.height * L.k, dx / len * 14 / cv.height * L.k, L.dx + e.x2 * L.k, L.dy + e.y2 * L.k);
          ctx.globalAlpha = a; ctx.drawImage(cv, -cv.width, -cv.height / 2);
          ctx.setTransform(dx / len * len / cv.width * L.k, dy / len * len / cv.width * L.k, -dy / len * 5 / cv.height * L.k, dx / len * 5 / cv.height * L.k, L.dx + e.x2 * L.k, L.dy + e.y2 * L.k);
          ctx.drawImage(F.img(S.streakW), -cv.width, -cv.height / 2);
          setT(L); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          break;
        }
        case E_BEAM: {
          if (e.ref && !e.ref.dead) { var rq = refPos(e.p, e.ref); e.x2 = rq.x; e.y2 = rq.y - (e.ref.size || 16) * 0.8; }
          var bw = (u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8), ddx = e.x2 - e.x, ddy = e.y2 - e.y, bl = Math.sqrt(ddx * ddx + ddy * ddy) + 1e-6;
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.35 * bw; ctx.strokeStyle = '#5fd0ff'; ctx.lineWidth = 22 * bw;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x2, e.y2); ctx.stroke();
          ctx.globalAlpha = 0.9 * bw; ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 9 * bw; ctx.stroke();
          ctx.globalAlpha = bw; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5 * bw; ctx.stroke();
          for (var j = 0; j < 4; j++) {
            var t = ((now * 3 + j / 4) % 1);
            dImgQ(L, S.shardW, e.x + ddx * t, e.y + ddy * t, 14 * bw, Math.atan2(ddy, ddx) + Math.PI / 2, bw, 2);
          }
          setT(L);
          dImg(S.glowB, e.x2, e.y2, 60 * bw, bw);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          void bl;
          break;
        }
        case E_BREATH: {
          var bu = clamp(u * 1.25, 0, 1), ex = lerp(e.x, e.x2, bu), ey = lerp(e.y, e.y2, bu);
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.5 * (1 - u * 0.5); ctx.strokeStyle = '#ff6a1a'; ctx.lineWidth = 34;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.globalAlpha = 0.8 * (1 - u * 0.5); ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 14; ctx.stroke();
          dImg(S.glowO, ex, ey, 90, 0.9);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          break;
        }
        case E_VORTEX: drawVortex(L, e, u); break;
        case E_ZONE: {
          var za = u < 0.15 ? u / 0.15 : (u > 0.7 ? (1 - u) / 0.3 : 1);
          dImg(S.discTox, e.x, e.y + 4, e.r * 1.8, 0.2 * za);
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  // ── projectile sprite cache: body / additive (trail + glow) pre-rendered per kind × 32 angles at the field's device
  //    scale, so each projectile is ≤ 2 integer-snapped 1:1 blits (a rotated draw costs ~8× that on a CPU rasterizer) ──
  var NROT = 32, PJ = null, PJS = [];
  function qAng(a) { var t = a % TAU; if (t < 0) t += TAU; return Math.round(t / TAU * NROT) % NROT; }
  function pjReset(k) {                       // select the cache of this scale (≤ 3 scales kept: co-op fields may differ)
    if (PJ && PJ.k === k) return;
    for (var i = 0; i < PJS.length; i++) if (PJS[i].k === k) { PJ = PJS[i]; return; }
    PJ = { k: k, body: new Map(), add: new Map() };
    PJS.push(PJ); if (PJS.length > 3) PJS.shift();
  }
  function pjBody(kd, sprId, q, flipLv, k) {
    var key = ((kd.ix * 2048 + sprId) * NROT + q) * 8 + flipLv, e = PJ.body.get(key);
    if (e) return e;
    var src = X().img(sprId); if (!src) return null;
    var w = src.width, h = src.height, sc = kd.size * k / (w > h ? w : h), sx = flipLv ? [1, 0.72, 0.42, 0.14][flipLv] : 1;
    var a = q / NROT * TAU, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), dw = w * sc * sx, dh = h * sc;
    var W = Math.ceil(dw * cs + dh * sn) + 2, H = Math.ceil(dw * sn + dh * cs) + 2, cv = X().mk(W, H), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.translate(W / 2, H / 2); c.rotate(a); c.drawImage(src, -dw / 2, -dh / 2, dw, dh);
    e = { cv: cv, ox: W / 2, oy: H / 2 };
    PJ.body.set(key, e);
    return e;
  }
  function pjAdd(kd, q, trail, glow, k) {
    var key = (kd.ix * NROT + q) * 4 + (trail ? 1 : 0) + (glow ? 2 : 0), e = PJ.add.get(key);
    if (e) return e;
    var F = X(), a = q / NROT * TAU, cs = Math.cos(a), sn = Math.sin(a), tl = kd.tl * k, th = kd.size * 0.32 * k, gs = kd.size * 2 * k;
    // bounds around the head (0,0): trail runs back to (−cs·tl, −sn·tl)
    var x0 = -gs / 2 * (glow ? 1 : 0), y0 = x0, x1 = -x0, y1 = -y0, m = th + 2;
    if (trail) { x0 = Math.min(x0, -cs * tl - m, -m); x1 = Math.max(x1, -cs * tl + m, m); y0 = Math.min(y0, -sn * tl - m, -m); y1 = Math.max(y1, -sn * tl + m, m); }
    var W = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2, ox = Math.round(-x0) + 1, oy = Math.round(-y0) + 1;
    var cv = F.mk(W, H), c = cv.getContext('2d');
    c.globalCompositeOperation = 'lighter';
    if (trail) {
      var tc = F.img(kd.trail);
      c.setTransform(cs * tl / tc.width, sn * tl / tc.width, -sn * th / tc.height, cs * th / tc.height, ox, oy);
      c.globalAlpha = 0.85; c.drawImage(tc, -tc.width, -tc.height / 2);
    }
    if (glow) {
      var gc = F.img(kd.glow);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.75; c.drawImage(gc, ox - gs / 2, oy - gs / 2, gs, gs);
    }
    e = { cv: cv, ox: ox, oy: oy };
    PJ.add.set(key, e);
    return e;
  }
  function drawProjFast(L, e, x, y, ang) {
    var kd = e.k, k = L.k, X0 = L.dx + x * k, Y0 = L.dy + y * k;
    pjReset(Math.round(k * 1000) / 1000);
    var trail = !!(kd.trail && high), glow = !!(kd.glow && high && crowd < 0.5);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    if (trail || glow) {
      var A = pjAdd(kd, qAng(ang), trail, glow, PJ.k);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(A.cv, Math.round(X0 - A.ox), Math.round(Y0 - A.oy));
      ctx.globalCompositeOperation = 'source-over';
    }
    var spr = kd.spr, rot = kd.spin ? (now - e.t0) * kd.spin + e.seed : ang, flipLv = 0;
    if (kd.dice) spr = S.die[1 + (((now * 18) | 0) + e.v) % 6];
    if (kd.flip) { var fx = Math.abs(Math.cos((now - e.t0) * 30)); flipLv = fx > 0.86 ? 0 : (fx > 0.57 ? 1 : (fx > 0.28 ? 2 : 3)); rot = 0; }
    if (kd.point) rot = ang + Math.PI / 2;
    if (kd.spin === 0.001) rot = 0;
    var B = pjBody(kd, spr, qAng(rot), flipLv, PJ.k);
    if (B) ctx.drawImage(B.cv, Math.round(X0 - B.ox), Math.round(Y0 - B.oy));
  }
  function drawProj(L, e, u) {
    var F = X(), kd = e.k, q = projPos(e, u), x = q.x, y = q.y;
    var q2x = lerp(e.x, e.x2, clamp(u + 0.04, 0, 1)), q2y = lerp(e.y, e.y2, clamp(u + 0.04, 0, 1)) - Math.sin(clamp(u + 0.04, 0, 1) * Math.PI) * e.a;
    var ang = Math.atan2(q2y - y, q2x - x);
    if (!FOC.anim && !DBG.slowProj) { drawProjFast(L, e, x, y, ang); setT(L); return; }
    if (kd.trail && high) {
      var cv = F.img(kd.trail), tl = kd.tl, cs = Math.cos(ang), sn = Math.sin(ang), th = kd.size * 0.32;
      ctx.globalCompositeOperation = 'lighter';
      ctx.setTransform(cs * tl / cv.width * L.k, sn * tl / cv.width * L.k, -sn * th / cv.height * L.k, cs * th / cv.height * L.k, L.dx + x * L.k, L.dy + y * L.k);
      ctx.globalAlpha = 0.85; ctx.drawImage(cv, -cv.width, -cv.height / 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (kd.glow && high && crowd < 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      setT(L); dImg(kd.glow, x, y, kd.size * 2, 0.75);
      ctx.globalCompositeOperation = 'source-over';
    }
    var spr = kd.spr, rot = kd.spin ? (now - e.t0) * kd.spin + e.seed : ang, sx = 1;
    if (kd.dice) { spr = S.die[1 + (((now * 18) | 0) + e.v) % 6]; }
    if (kd.flip) { sx = Math.cos((now - e.t0) * 30); rot = 0; }
    if (kd.point) rot = ang + Math.PI / 2;
    if (kd.spin === 0.001) rot = 0;
    dImgR(L, spr, x, y, kd.size, rot, 1, sx, 1);
    setT(L);
    ctx.globalAlpha = 1;
  }
  function drawVortex(L, e, u) {
    var Sp = SPR();
    ctx.globalCompositeOperation = 'lighter';
    dImgQ(L, S.swirlR5[e.v] || S.swirlB, e.x, e.y, 150 * (1 - u * 0.6), now * 9, 0.95, 4, 160);
    setT(L);
    ctx.globalCompositeOperation = 'source-over';
    if (Sp && e.u) {
      for (var i = 0; i < 3; i++) {
        var a = now * 10 + i * TAU / 3, r = 42 * (1 - easeOut(u));
        UO.t = now; UO.atk = 0; UO.flip = false; UO.alpha = 1 - u * 0.8; UO.sel = false;
        Sp.drawUnit(ctx, e.u, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.6, USIZE[3], UO);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawFxTop(L) {
    var F = X();
    for (var i = 0; i < EFX.length; i++) {
      var e = EFX[i]; if (e.p !== L.p) continue;
      var u = (now - e.t0) / e.dur;
      if (u < 0) continue;
      switch (e.type) {
        case E_CHAIN: {
          var a = u < 0.15 ? 1 : 1 - (u - 0.15) / 0.85, seed = e.seed + ((now * 30) | 0);
          var col = e.v === 2 ? '#ffd23a' : (e.v === 1 ? '#8a7aff' : '#5fd0ff'), w = e.v === 2 ? 5 : (e.v === 1 ? 4 : 3);
          F.bolt(ctx, e.pts, seed, w, col, a, high);
          break;
        }
        case E_SKYBOLT: {
          var sa = 1 - u, pts = SKYP;
          pts[0][0] = e.x + 30; pts[0][1] = e.y - 460; pts[1][0] = e.x - 10; pts[1][1] = e.y - 200; pts[2][0] = e.x; pts[2][1] = e.y;
          F.bolt(ctx, pts, e.seed + ((now * 30) | 0), 7, '#ffd23a', sa, true);
          break;
        }
        case E_METEOR: {
          var mx = lerp(e.x, e.x2, u * u), my = lerp(e.y, e.y2, u * u), ang = Math.atan2(e.y2 - e.y, e.x2 - e.x);
          var ma = clamp(u * 4, 0, 1);              // fades in high above the field (also hides the clip edge)
          ctx.globalCompositeOperation = 'lighter';
          dImg(S.glowO, mx, my, 150, 0.9 * ma);
          setT(L);
          var cv = F.img(S.streakO), tl = 220, th = 70, cs = Math.cos(ang), sn = Math.sin(ang);
          ctx.setTransform(cs * tl / cv.width * L.k, sn * tl / cv.width * L.k, -sn * th / cv.height * L.k, cs * th / cv.height * L.k, L.dx + mx * L.k, L.dy + my * L.k);
          ctx.globalAlpha = 0.95 * ma; ctx.drawImage(cv, -cv.width, -cv.height / 2);
          ctx.globalCompositeOperation = 'source-over';
          dImgQ(L, S.fireball, mx, my, 90, ang, ma);
          setT(L);
          break;
        }
        case E_PILLAR: drawPillar(L, e, u); break;
        case E_RAYS: drawRays(L, e, u); break;
        case E_ORB: {
          var q = orbPos(e, u);
          ctx.globalCompositeOperation = 'lighter';
          dImg(S.orbR[e.v] || S.orbR[0], q.x, q.y, 44, 1);
          dImg(S.glowW, q.x, q.y, 22, 1);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case E_MYTH: drawMythFx(L, e, u); break;
        case E_BOSSIN: {
          var bx = e.x, by = e.y;
          ctx.globalCompositeOperation = 'lighter';
          dImgQ(L, S.swirlR, bx, by, 160 * (1 - u * 0.4), -now * 5, (1 - u) * 0.95, 4, 160);
          setT(L);
          dImg(S.glowR, bx, by, 260 * (0.6 + 0.4 * Math.sin(u * 10)), (1 - u) * 0.8);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case E_BH: {
          var grow = u < 0.15 ? easeOut(u / 0.15) : (u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1);
          ctx.globalCompositeOperation = 'lighter';
          dImgQ(L, S.swirlP, e.x, e.y, e.r * 0.9 * grow, -now * 11, 0.7, 4, 160);
          setT(L);
          dImg(S.ringV, e.x, e.y, e.r * 2.3 * grow * (0.95 + 0.05 * Math.sin(now * 30)), 0.75);
          ctx.globalCompositeOperation = 'source-over';
          dImg(S.voidorb, e.x, e.y, 64 * grow, 1);
          if (u > 0.82 && !e.fired) {
            e.fired = true;
            ring(L.p, S.shockV, e.x, e.y, e.r * 2, 20, 0.25, 1);
            P(L.p, S.glowP, e.x, e.y, 0, 0, 0.3, 60, 200, 1, 0, 0, 1);
          }
          break;
        }
        case E_SMITE: {
          var su = (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88) * 0.8 * (e.v > 0 ? e.v : 1), pcv = F.img(S.pillarHoly), pw = e.r * 0.95 * (0.6 + 0.5 * su), ph = 400;
          ctx.globalCompositeOperation = 'lighter';
          ctx.setTransform(pw / pcv.width * L.k, 0, 0, ph / pcv.height * L.k, L.dx + e.x * L.k, L.dy + e.y * L.k);
          ctx.globalAlpha = su; ctx.drawImage(pcv, -pcv.width / 2, -pcv.height);
          setT(L);
          dImg(S.cross, e.x, e.y - 60 - u * 40, 80, su);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case E_DICE: drawDice(L, e, u); break;
        case E_SLASH: {
          var sl = 1 - u;
          ctx.globalCompositeOperation = 'lighter';
          dImgQ(L, S.crescent, e.x, e.y - 10, 70 * (0.6 + u * 0.6), e.a, sl);
          dImgQ(L, S.crescentW, e.x, e.y - 10, 60 * (0.6 + u * 0.6), e.a + Math.PI * 0.9, sl * 0.9);
          setT(L);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case E_BOXOPEN: {
          ctx.globalCompositeOperation = 'lighter';
          dImg(S.glowY, e.x, e.y, 120 * (1 + u), 1 - u);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  var SKYP = [[0, 0], [0, 0], [0, 0]];
  function drawPillar(L, e, u) {
    var F = X(), r = e.v, myth = r === 4;
    var inA = u < 0.1 ? u / 0.1 : 1, outA = u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1, a = inA * outA;
    var w = (PIL_W[r] || 50) * (0.75 + 0.25 * inA) * (1 + 0.08 * Math.sin(now * 30)) * (e.b ? 1.5 : 1);
    var h = (PIL_H[r] || 150) * (0.6 + 0.4 * easeOut(u * 4)) * (e.b ? 1.2 : 1);
    ctx.globalCompositeOperation = 'lighter';
    if (myth) {
      for (var i = 0; i < 2; i++) {
        var cv = F.img(S.pillarR[(i * 3 + ((now * 6) | 0)) % 6]), off = Math.sin(now * 8 + i * 2.5) * 10;
        ctx.setTransform(w * 1.1 / cv.width * L.k, 0, 0, h / cv.height * L.k, L.dx + (e.x + off) * L.k, L.dy + e.y * L.k);
        ctx.globalAlpha = a * 0.42; ctx.drawImage(cv, -cv.width / 2, -cv.height);
      }
    }
    var pc = F.img(S.pillar[r] || S.pillar[0]);
    ctx.setTransform(w * 0.8 / pc.width * L.k, 0, 0, h / pc.height * L.k, L.dx + e.x * L.k, L.dy + e.y * L.k);
    ctx.globalAlpha = a * (r >= 3 ? 0.85 : 0.9); ctx.drawImage(pc, -pc.width / 2, -pc.height);
    setT(L);
    dImg(S.glowR5[r] || S.glowW, e.x, e.y - 30, w * 1.6, a * 0.7);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  function drawRays(L, e, u) {
    var F = X(), a = (u < 0.15 ? u / 0.15 : 1) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1), n = e.v ? 12 : 9;
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) {
      var cv = F.img(e.v ? S.rayR[i % 6] : S.ray[i % 2]), ang = now * 0.9 + i * TAU / n, len = e.r * (0.8 + 0.2 * Math.sin(now * 4 + i)), wd = 40;
      var cs = Math.cos(ang), sn = Math.sin(ang);
      ctx.setTransform(cs * wd / cv.width * L.k, sn * wd / cv.width * L.k, -sn * len / cv.height * L.k, cs * len / cv.height * L.k, L.dx + e.x * L.k, L.dy + e.y * L.k);
      ctx.globalAlpha = a * 0.55;
      ctx.drawImage(cv, -cv.width / 2, -cv.height);
    }
    setT(L);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  function drawMythFx(L, e, u) {
    var t = now - e.t0, T = e.v;
    ctx.globalCompositeOperation = 'lighter';
    if (t < T) {                              // gathering: contracting rainbow rings
      var g = t / T;
      for (var i = 0; i < 3; i++) {
        var rr = (1 - ((g + i / 3) % 1)) * 260 + 30;
        dImg(S.ringMy[i], e.x, e.y, rr, 0.8 * g);
      }
      dImgQ(L, S.swirlPk, e.x, e.y, 120 + g * 60, now * 8, g, 4, 160);
      setT(L);
    } else {
      var a = clamp(1 - (t - T) / (e.dur - T), 0, 1);
      dImg(S.glowPk, e.x, e.y, 200 + 80 * Math.sin(now * 6), a * 0.9);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    void u;
  }
  function drawDice(L, e, u) {
    var F = X(), t = now - e.t0, sc = e.r || 1;
    if (e.ref && !e.ref.dead && e.mine) { var rq = refPos(e.p, e.ref); e.x = rq.x; e.y = rq.y - (e.ref.size || 40) * 2; }
    var roll = t < 0.38, face = roll ? 1 + (((now * 22) | 0) % 6) : e.v;
    var hop = roll ? -Math.sin(t / 0.38 * Math.PI) * 26 : 0;
    var land = roll ? 1 : (t < 0.5 ? 1 + 0.35 * Math.sin((t - 0.38) / 0.12 * Math.PI) : 1);
    var a = u > 0.8 ? (1 - u) / 0.2 : 1, gold = e.v === 6 && !roll;
    var size = 30 * sc * land, y = e.y + hop - (roll ? 0 : (t - 0.38) * 14);
    if (gold) {
      ctx.globalCompositeOperation = 'lighter';
      dImg(S.glowY, e.x, y, size * 3, a);
      ctx.globalCompositeOperation = 'source-over';
    }
    dImgQ(L, (gold ? S.dieG : S.die)[face], e.x, y, size, roll ? t * 16 : Math.sin(t * 20) * 0.05 * (1 - u), a, 4, 64, 8);
    setT(L);
    if (!roll) {
      var str = 'x' + e.v, st = e.v === 6 ? 'c' : (e.v >= 4 ? 'g' : 'w');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      F.drawGlyphs(ctx, str, L.dx + (e.x + size * 0.55) * L.k, L.dy + (y - size * 0.1) * L.k, st, (e.v === 6 ? 22 : 15) * dpr * Math.min(1.4, sc), 0, a);
      setT(L);
    }
    ctx.globalAlpha = 1;
  }

  function drawBars(L, Pl, st) {
    var mons = Pl.mons, n = Math.min(1024, mons.length), k = L.k, ox = L.dx, oy = L.dy, i, m;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var minW = 13 * dpr, bh = Math.max(2.5 * dpr, 3.6 * k), pad = Math.max(1, Math.round(dpr * 0.75));
    // crowds: one bar per bar-sized screen cell (a column of overlapping monsters would otherwise draw a "ladder")
    var dedupe = n > 36, cw = Math.max(minW, 22 * k), ch = Math.max(bh * 3.2, 32 * k * (n > 80 ? 1 : 0.6));   // ≈ ½–1 monster tall
    if (dedupe) { if (BARC.size) BARC.clear(); for (i = 0; i < n; i++) BARS[i] = 1; }
    if (dedupe) for (i = 0; i < n; i++) {
      m = mons[i];
      if (m.boss || m.hunt >= 0 || !(m.hp < m.mhp) || m.hp <= 0) continue;
      var szc = 2 * (m.size || 16), key = Math.floor((ox + RX[i] * k) / cw) * 4096 + Math.floor((oy + (RY[i] - szc * 0.72 - 7) * k) / ch);
      if (BARC.has(key)) BARS[i] = 0; else BARC.add(key);
    }
    // pass 0: backgrounds, pass 1..3: green/yellow/red fills (fewer fillStyle switches)
    for (var pass = 0; pass < 4; pass++) {
      ctx.fillStyle = pass === 0 ? INK : (pass === 1 ? '#6dee8e' : (pass === 2 ? '#ffd84a' : '#ff5470'));
      ctx.globalAlpha = pass === 0 ? 0.78 : 1;
      for (i = 0; i < n; i++) {
        m = mons[i];
        if (m.boss || !(m.hp < m.mhp) || m.hp <= 0 || (dedupe && !BARS[i])) continue;
        var r = m.hp / m.mhp;
        if (pass === 1 && r <= 0.5) continue;
        if (pass === 2 && (r > 0.5 || r <= 0.25)) continue;
        if (pass === 3 && r > 0.25) continue;
        var sz = 2 * (m.size || 16), bw = Math.max(minW, sz * 0.7 * k) * (m.hunt >= 0 ? 1.6 : 1);
        var X0 = Math.round(ox + RX[i] * k - bw / 2), Y0 = Math.round(oy + (RY[i] - sz * 0.22 - sz * 0.5 - 7) * k);
        if (pass === 0) ctx.fillRect(X0 - pad, Y0 - pad, Math.round(bw) + pad * 2, Math.round(bh) + pad * 2);
        else ctx.fillRect(X0, Y0, Math.max(1, Math.round(bw * r)), Math.round(bh));
      }
    }
    ctx.globalAlpha = 1;
    // hunt timer text
    var hunt = Pl.hunt && Pl.hunt.active;
    if (hunt) {
      for (i = 0; i < n; i++) {
        m = mons[i];
        if (m.id !== hunt.id) continue;
        var s2 = 2 * (m.size || 16);
        X().drawGlyphs(ctx, String(Math.ceil(hunt.t)), ox + RX[i] * k, oy + (RY[i] - s2 * 0.72 - 22) * k, hunt.t < 8 ? 'r' : 'g', 15 * dpr, 0.5, 1);
        break;
      }
    }
    // boss bars (+ the 보스 집중 lock-on reticle)
    var fb = focusBossOf(lastGame, L.p);
    for (i = 0; i < n; i++) {
      m = mons[i];
      if (!m.boss) continue;
      if (m === fb) drawReticle(L, st, m, RX[i], RY[i]);
      drawBossBar(L, st, m, RX[i], RY[i], m === fb);
    }
    setT(L);
  }
  function drawFocusLines(L, Pl, st, b) {
    var bq = refPos(L.p, b), bx = bq.x, by = bq.y, sz = 2 * (b.size || 44), ty = by - sz * 0.32, SX = L.g.scx, SY = L.g.scy;
    var grow = easeOut((now - st.focusT0) / 0.35), slots = Pl.slots, any = false;
    if (st.focusT0 < -1) grow = 1;
    ctx.beginPath();
    for (var s = 0; s < NS; s++) {
      var u = slots[s].u, def = u && UNITS[u];
      if (!def) continue;
      var dx = bx - SX[s], dy = by - SY[s], rg = (def.range || 250) + 20;
      if (dx * dx + dy * dy > rg * rg) continue;
      ctx.moveTo(SX[s], SY[s] - 6); ctx.lineTo(SX[s] + (bx - SX[s]) * grow, SY[s] - 6 + (ty - SY[s] + 6) * grow);
      any = true;
    }
    if (!any) return;
    var k = L.k, pulse = 0.7 + 0.3 * Math.sin(now * 9);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.3 * pulse; ctx.strokeStyle = '#ff2a3a'; ctx.lineWidth = 6 / k * dpr; ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffe0e4'; ctx.lineWidth = 1.6 / k * dpr;
    ctx.setLineDash(FDASH); ctx.lineDashOffset = -now * 90; ctx.stroke(); ctx.setLineDash(NODASH);
    ctx.globalAlpha = 1;
  }
  var FDASH = [9, 11];
  function drawReticle(L, st, m, x, y) {
    var sz = 2 * (m.size || 44), cy = y - sz * 0.22, age = now - st.focusT0, lock = st.focusT0 < -1 ? 1 : easeOut(age / 0.4);
    var sc = (1 + (1 - lock) * 1.6) * (1 + 0.06 * Math.sin(now * 8)), rot = now * 0.8 + (1 - lock) * 3;
    dImgQ(L, S.reticle, x, cy, sz * 1.5 * sc, rot, 0.25 + 0.75 * lock, 4, 128);
    ctx.globalAlpha = 1;
  }
  function drawBossBar(L, st, m, x, y, focus) {
    var F = X(), k = L.k, sz = 2 * (m.size || 44), ratio = clamp(m.hp / Math.max(1, m.mhp), 0, 1);
    var bd = st.bossDisp.get(m.id);
    if (bd === undefined) bd = ratio;
    bd = ratio > bd ? ratio : bd + (ratio - bd) * 0.06;
    st.bossDisp.set(m.id, bd);
    var bw = Math.max(110 * dpr, 150 * k), bh = Math.max(9 * dpr, 12 * k);
    var top = y - sz * 0.22 - sz * 0.5 - 18;
    var Y = oyOf(L) + top * k - bh;
    if (top < L.g.vy0 + 30) Y = oyOf(L) + (y + sz * 0.32 + 10) * k;
    // keep the bar on screen (inside this field's clip), not inside the island: a boss on the edge path then keeps
    // its bar above itself instead of over the slot grid
    var cx0 = L.clip ? L.clip[0] : 0, cx1 = L.clip ? L.clip[0] + L.clip[2] : DW;
    var xmin = cx0 + 4 * dpr, xmax = cx1 - 4 * dpr - bw;
    var X0 = Math.round(clamp(L.dx + x * k - bw / 2, xmin, Math.max(xmin, xmax))), Y0 = Math.round(Y), pad = Math.max(2, Math.round(2 * dpr));
    var blink = focus && Math.sin(rt * 16) > 0;
    if (focus) {                                       // 보스 집중: pulsing red halo behind the bar
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(rt * 8); ctx.fillStyle = '#ff2a3a';
      F.rrect(ctx, X0 - pad * 4, Y0 - pad * 4, bw + pad * 8, bh + pad * 8, bh); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = INK; F.rrect(ctx, X0 - pad * 1.5, Y0 - pad * 1.5, bw + pad * 3, bh + pad * 3, bh * 0.6); ctx.fill();
    ctx.fillStyle = '#3a1f52'; ctx.fillRect(X0, Y0, bw, bh);
    ctx.fillStyle = '#fff3c0'; ctx.fillRect(X0, Y0, bw * bd, bh);
    ctx.fillStyle = m.fx & 128 ? (Math.sin(rt * 14) > 0 ? '#ff2a3a' : '#ff6a3a') : '#ff3355';
    ctx.fillRect(X0, Y0, bw * ratio, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(X0, Y0, bw * ratio, bh * 0.4);
    if (m.sh > 0) {
      var shr = clamp(m.sh / Math.max(1, m.mhp), 0, 1);
      ctx.fillStyle = 'rgba(110,220,255,0.85)'; ctx.fillRect(X0, Y0 + bh * 0.55, bw * shr, bh * 0.45);
    }
    ctx.strokeStyle = blink ? '#ffffff' : (focus ? '#ff4d5e' : '#ffcf4a'); ctx.lineWidth = Math.max(1.5, (focus ? 2.2 : 1.6) * dpr);
    F.rrect(ctx, X0 - pad * 0.5, Y0 - pad * 0.5, bw + pad, bh + pad, bh * 0.45); ctx.stroke();
    var def = MONS[m.t], name = def ? def.name : m.t;
    var tc = F.textSprite(name, { font: 'bhs', px: Math.round(Math.max(12 * dpr, 15 * k)), grad: ['#ffffff', '#ffd0d8'], stroke: INK, sw: 0.22 });
    if (tc) ctx.drawImage(tc, Math.round(X0 - pad), Math.round(Y0 - tc.height * 0.82));
    if (focus && tc) {                                 // "집중!" tag after the name
      var fc = F.textSprite('집중!', { font: 'bhs', px: Math.round(Math.max(11 * dpr, 13 * k)), grad: ['#fff2a8', '#ff4d5e'], stroke: INK, sw: 0.24 });
      if (fc) { ctx.globalAlpha = blink ? 1 : 0.8; ctx.drawImage(fc, Math.round(X0 - pad + tc.width + 3 * dpr), Math.round(Y0 - tc.height * 0.82 + (tc.height - fc.height) / 2)); ctx.globalAlpha = 1; }
    }
    // HP % inside the bar's right end (keeps the line above free for the name, whatever its length)
    F.drawGlyphs(ctx, Math.ceil(ratio * 100) + '%', X0 + bw - pad, Y0 + bh * 0.5, 'w', bh * 1.12, 1, 1);
  }
  function oyOf(L) { return L.dy; }

  // ═══════════════════════════ DRAW: SCREEN LAYER ═══════════════════════════
  function drawScreen(game) {
    var F = X();
    // myth spotlight dim
    var dimTarget = 0, dimX = 0, dimY = 0;
    for (var i = 0; i < EFX.length; i++) {
      var e = EFX[i];
      if (e.type === E_MYTH && e.mine && FBP[e.p]) {
        var t = now - e.t0, a = t < e.v ? easeOut(t / e.v) : clamp(1 - (t - e.v - 0.55) / 0.9, 0, 1);
        if (a > dimTarget) { dimTarget = a; var L = FBP[e.p]; dimX = L.x + e.x * L.s; dimY = L.y + e.y * L.s; }
      }
    }
    if (dimTarget > 0.01 && spot) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      var R = 150 * dpr / 0.16, cx = dimX * dpr, cy = dimY * dpr;
      ctx.globalAlpha = dimTarget * 0.8;
      ctx.drawImage(spot, cx - R, cy - R, R * 2, R * 2);
      ctx.fillStyle = 'rgba(6,2,18,0.86)';
      if (cy - R > 0) ctx.fillRect(0, 0, DW, cy - R);
      if (cy + R < DH) ctx.fillRect(0, cy + R, DW, DH - cy - R);
      if (cx - R > 0) ctx.fillRect(0, Math.max(0, cy - R), cx - R, Math.min(DH, R * 2));
      if (cx + R < DW) ctx.fillRect(cx + R, Math.max(0, cy - R), DW - cx - R, Math.min(DH, R * 2));
      ctx.globalAlpha = 1;
      // re-draw the myth bursts above the dim so they pop (clipped to their field)
      for (i = 0; i < EFX.length; i++) {
        var me = EFX[i];
        if ((me.type === E_MYTH || me.type === E_PILLAR || me.type === E_RAYS || me.type === E_ORB) && FBP[me.p] && me.p === viewOpt.myIdx) {
          var LL = FBP[me.p];
          ctx.save();
          if (LL.clip) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(LL.clip[0], LL.clip[1], LL.clip[2], LL.clip[3]); ctx.clip(); }
          setT(LL);
          var uu = (now - me.t0) / me.dur;
          if (me.type === E_MYTH) drawMythFx(LL, me, uu);
          else if (me.type === E_PILLAR) drawPillar(LL, me, uu);
          else if (me.type === E_RAYS) drawRays(LL, me, uu);
          else if (me.type === E_ORB) { var q = orbPos(me, uu); ctx.globalCompositeOperation = 'lighter'; dImg(S.orbR[me.v] || S.orbR[0], q.x, q.y, 44, 1); ctx.globalCompositeOperation = 'source-over'; }
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    }
    // gifts (CSS space)
    for (i = 0; i < EFX.length; i++) {
      var g = EFX[i]; if (g.type !== E_GIFT) continue;
      drawGift(g, (now - g.t0) / g.dur);
    }
    F.setCull(0, 0, DW, DH);
    F.drawParticles(ctx, -1, dpr, 0, 0, 0);
    F.drawParticles(ctx, -1, dpr, 0, 0, 1);
    // drag ghost
    if (drag && game && FBP[drag.p] && game.players[drag.p]) {
      var Pl = game.players[drag.p], sl = Pl.slots[drag.from], L2 = FBP[drag.p], Sp = SPR();
      if (sl && sl.u && Sp && drag.sx != null) {
        var n = clamp(sl.n | 0, 1, 3);
        ctx.setTransform(L2.k, 0, 0, L2.k, drag.sx * dpr, drag.sy * dpr);
        ctx.globalCompositeOperation = 'lighter';
        dImg(S.glowR5[UNITS[sl.u] ? UNITS[sl.u].r : 0] || S.glowW, 0, -6, 120, 0.55);
        ctx.globalCompositeOperation = 'source-over';
        for (var k2 = 0; k2 < n; k2++) {
          var off = GEOM.STACK[n][k2];
          UO.t = now + k2; UO.atk = 0; UO.flip = false; UO.alpha = 0.92; UO.sel = false;
          Sp.drawUnit(ctx, sl.u, off[0], off[1] - 14 + Math.sin(rt * 9) * 2, USIZE[n] * 1.08, UO);
        }
      }
    }
    // plates + emotes
    for (i = 0; i < FIELDS.length; i++) {
      var Lf = FIELDS[i], P2 = game && game.players[Lf.p];
      if (P2 && P2.emote && FIELDS.length > 1) drawEmote(Lf, P2);
    }
    // vignettes
    drawVignettes(game);
    F.drawFlash(ctx, DW, DH, 1);
  }
  function drawGift(e, u) {
    var Sp = SPR(), q = giftPos(e, u), px = Math.round(34 * dpr), c = q.x * dpr, d = q.y * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    var gl = X().img(S.glowPk); ctx.globalAlpha = 0.9; ctx.drawImage(gl, c - px * 1.3, d - px * 1.3, px * 2.6, px * 2.6);
    ctx.globalCompositeOperation = 'source-over';
    var por = Sp && Sp.portrait ? Sp.portrait(e.u, px) : null;
    if (por) {
      var wob = Math.sin(u * 14) * 0.2, sc = 0.8 + 0.3 * Math.sin(u * Math.PI);
      ctx.setTransform(Math.cos(wob) * sc, Math.sin(wob) * sc, -Math.sin(wob) * sc, Math.cos(wob) * sc, c, d);
      ctx.globalAlpha = 1; ctx.drawImage(por, -px / 2, -px / 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  function drawPlate(L, Pl) {
    var F = X(), pl = L.plate, x = pl.x * dpr, y = pl.y * dpr, w = pl.w * dpr, h = pl.h * dpr, r = h / 2;
    var st = PS[L.p], count = Pl.mons ? Pl.mons.length : 0, danger = count >= 90 ? 2 : (count >= 70 ? 1 : 0);
    var nm = Pl.name || (L.mine ? '나' : '친구');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    st.countShown = count;
    if (L.mine) {
      // my field: a compact name tag only — the HUD's big monster gauge already shows my count
      var tm = F.textSprite('★ ' + nm, { font: 'jua', px: Math.round(h * 0.62), fill: '#ffe9a8' });
      var mw = Math.min(w, (tm ? tm.width : 60 * dpr) + r * 1.7);
      ctx.globalAlpha = 0.78; ctx.fillStyle = INK; F.rrect(ctx, x, y, mw, h, r); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = Math.max(1, 1.5 * dpr); ctx.strokeStyle = 'rgba(255,207,74,0.9)';
      F.rrect(ctx, x, y, mw, h, r); ctx.stroke();
      if (tm) ctx.drawImage(tm, Math.round(x + (mw - tm.width) / 2), Math.round(y + h / 2 - tm.height / 2));
      return;
    }
    ctx.globalAlpha = 0.78; ctx.fillStyle = INK; F.rrect(ctx, x, y, w, h, r); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = Math.max(1, 1.5 * dpr); ctx.strokeStyle = danger === 2 ? 'rgba(255,70,90,0.95)' : 'rgba(120,190,255,0.85)';
    F.rrect(ctx, x, y, w, h, r); ctx.stroke();
    // monster gauge on the right
    var gw = Math.min(w * 0.36, 130 * dpr), gx = x + w - gw - r * 0.6, gy = y + h * 0.28, gh = h * 0.44;
    var fill = clamp(count / LIMIT, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; F.rrect(ctx, gx, gy, gw, gh, gh / 2); ctx.fill();
    ctx.fillStyle = danger === 2 ? (Math.sin(rt * 12) > 0 ? '#ff2a3a' : '#ff7a3a') : (danger === 1 ? '#ff9a1f' : '#ffd84a');
    if (fill > 0.01) { F.rrect(ctx, gx, gy, Math.max(gh, gw * fill), gh, gh / 2); ctx.fill(); }
    var Sp = SPR(), ic = Sp && Sp.icon ? Sp.icon('monster', Math.round(h * 0.86)) : null;
    var tw = F.drawGlyphs(ctx, String(count), gx - 5 * dpr, y + h / 2, danger ? 'r' : 'w', h * 0.66, 1, 1);
    var left = gx - 7 * dpr - tw - (ic ? ic.width : 0);
    if (ic) ctx.drawImage(ic, Math.round(left), Math.round(y + h / 2 - ic.height / 2));
    // connection badge (AI partner / ping / unstable), then the name in what is left
    var bx0 = x + r * 0.8, badge = null, bcol = null, btxt = '#ffffff', bars = 0, lvl = 0;
    if (netInfo.ai) { if (netInfo.takeover) { badge = 'AI 대신'; bcol = 'rgba(62,197,255,0.32)'; btxt = '#bff2ff'; } }   // AI mode: the name says it
    else if (netInfo.unstable) { badge = '불안정'; bcol = Math.sin(rt * 8) > 0 ? 'rgba(255,77,109,0.55)' : 'rgba(255,77,109,0.25)'; btxt = '#ffd0d8'; }
    else if (netInfo.rtt != null) { badge = Math.round(netInfo.rtt) + 'ms'; bars = 1; lvl = netInfo.rtt < 90 ? 3 : (netInfo.rtt < 200 ? 2 : 1); btxt = '#cfe6ff'; }
    var bw = 0, bt = null;
    if (badge) {
      bt = F.textSprite(badge, { font: 'jua', px: Math.round(h * 0.5), fill: btxt });
      bw = (bt ? bt.width : 0) + (bars ? h * 0.78 : 0) + (bcol ? h * 0.5 : 0);
    }
    var tc = F.textSprite(nm, { font: 'jua', px: Math.round(h * 0.62), fill: '#cfe6ff' });
    var room = left - 6 * dpr - bx0 - (bw ? bw + 6 * dpr : 0);
    if (tc && room > 8) {
      var cw = Math.min(tc.width, room);
      ctx.drawImage(tc, 0, 0, cw, tc.height, Math.round(bx0), Math.round(y + h / 2 - tc.height / 2), cw, tc.height);
      bx0 += cw + 6 * dpr;
    }
    if (badge && bx0 + bw < left) {
      var by0 = y + h * 0.16, bh = h * 0.68;
      if (bcol) { ctx.fillStyle = bcol; F.rrect(ctx, bx0, by0, bw, bh, bh / 2); ctx.fill(); }
      var tx0 = bx0 + (bcol ? h * 0.25 : 0);
      if (bars) {
        var cols = ['#ff5a6e', '#ffd84a', '#7dff9a'], bwid = h * 0.13;
        for (var bi = 0; bi < 3; bi++) {
          var bhh = h * (0.22 + 0.14 * bi);
          ctx.fillStyle = bi < lvl ? cols[lvl - 1] : 'rgba(255,255,255,0.22)';
          ctx.fillRect(Math.round(tx0 + bi * bwid * 1.6), Math.round(y + h * 0.78 - bhh), Math.max(1, Math.round(bwid)), Math.round(bhh));
        }
        tx0 += h * 0.78;
      }
      if (bt) ctx.drawImage(bt, Math.round(tx0), Math.round(y + h / 2 - bt.height / 2));
    }
  }
  function drawEmote(L, Pl) {
    var F = X(), st = PS[L.p], E = Pl.emote, txt = (D.EMOTES && D.EMOTES[E.e]) || '';
    if (!txt) return;
    if (st.emoteRef !== E) { st.emoteRef = E; if (now - st.emoteT0 > 0.5) st.emoteT0 = now; }
    var age = now - st.emoteT0, pop = age < 0.25 ? 0.5 + 0.7 * easeOut(age / 0.25) - 0.2 * clamp((age - 0.15) / 0.1, 0, 1) : 1;
    var a = E.t < 0.35 ? clamp(E.t / 0.35, 0, 1) : 1;
    var tc = F.textSprite(txt, { font: 'bhs', px: Math.round(19 * dpr), fill: '#2a1240' });
    if (!tc) return;
    var bw = tc.width + 22 * dpr, bh = tc.height + 10 * dpr;
    var ax = (L.plate ? L.plate.x + L.plate.w * 0.36 : L.x + L.g.uw * L.s * 0.3) * dpr, ay = (L.plate ? L.plate.y + L.plate.h + 4 : L.y + 6) * dpr;
    var cx = ax, cy = ay + bh / 2 + 6 * dpr + Math.sin(rt * 3) * 2 * dpr;
    ctx.setTransform(pop, 0, 0, pop, cx, cy);
    ctx.globalAlpha = a;
    ctx.fillStyle = INK; F.rrect(ctx, -bw / 2 - 2.5 * dpr, -bh / 2 - 2.5 * dpr, bw + 5 * dpr, bh + 5 * dpr, bh / 2 + 2 * dpr); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10 * dpr, -bh / 2 - 1); ctx.lineTo(-2 * dpr, -bh / 2 - 12 * dpr); ctx.lineTo(4 * dpr, -bh / 2 - 1); ctx.fill();
    ctx.fillStyle = '#ffffff'; F.rrect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8 * dpr, -bh / 2 + 1); ctx.lineTo(-2 * dpr, -bh / 2 - 8 * dpr); ctx.lineTo(2 * dpr, -bh / 2 + 1); ctx.fill();
    ctx.drawImage(tc, -tc.width / 2, -tc.height / 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  var vigBands = null;
  function buildVigBands() {
    var F = X(), bx = Math.max(1, Math.round(DW * 0.25)), by = Math.max(1, Math.round(DH * 0.25)), sx = 256 * 0.25;
    function band(w, h, sx0, sy0, sw, sh) { var cv = F.mk(w, h); cv.getContext('2d').drawImage(vigRed, sx0, sy0, sw, sh, 0, 0, w, h); return cv; }
    vigBands = { w: DW, h: DH, bx: bx, by: by,
      t: band(DW, by, 0, 0, 256, sx), b: band(DW, by, 0, 256 - sx, 256, sx),
      l: band(bx, Math.max(1, DH - 2 * by), 0, sx, sx, 256 - 2 * sx), r: band(bx, Math.max(1, DH - 2 * by), 256 - sx, sx, sx, 256 - 2 * sx) };
  }
  function drawVignettes(game) {
    var my = game && game.players && game.players[viewOpt.myIdx], count = my && my.mons ? my.mons.length : 0;
    var target = count >= 90 ? 0.62 : (count >= 70 ? 0.36 : 0), dt = Math.min(0.1, lastDt);
    vig.danger += (target - vig.danger) * Math.min(1, dt * 3);
    vig.boss = Math.max(0, vig.boss - dt * 0.7);
    var warnA = clamp(1 - (rt - vig.warnT) / 0.8, 0, 1), bw = rt - vig.bossWarnT;
    var bossWarn = bw >= 0 && bw < 3.2 ? (0.5 + 0.5 * Math.sin(bw * TAU * 1.6 - Math.PI / 2)) * 0.6 : 0;
    var pulse = count >= 90 ? 0.72 + 0.28 * Math.sin(rt * 9) : 0.8 + 0.2 * Math.sin(rt * 4.5);
    var a = vig.danger * pulse + warnA * 0.5 + bossWarn + vig.boss * 0.75;
    if (reduced) a *= 0.6;
    if (a > 0.01 && vigRed) {
      if (!vigBands || vigBands.w !== DW || vigBands.h !== DH) buildVigBands();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = clamp(a, 0, 1);
      // 4 pre-scaled bands blitted 1:1 (the transparent centre is skipped — saves fill-rate)
      var V = vigBands;
      ctx.drawImage(V.t, 0, 0); ctx.drawImage(V.b, 0, DH - V.by);
      ctx.drawImage(V.l, 0, V.by); ctx.drawImage(V.r, DW - V.bx, V.by);
      ctx.globalAlpha = 1;
    }
  }

  // ═══════════════════════════ FRAME ═══════════════════════════
  var lastDt = 0.016, crowd = 0;
  var SPF = [1, 1, 1.45, 1.8];               // VFX clock vs game speed: 2x/3x feel faster without turning into a blur
  function frame(game, alpha, dtReal) {
    if (!inited || !ctx || DBG.noFrame) return;
    var t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    try { frameInner(game, alpha, dtReal); } catch (e) { report(e, 'Render.frame'); try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } catch (e2) { /* ignore */ } }
    if (t0) lastFrameMs = performance.now() - t0;
  }
  function frameInner(game, alpha, dtReal) {
    var F = X();
    if (PROF) { profT = performance.now(); PROF._n = (PROF._n || 0) + 1; }
    if (!spritesReady) { initSprites(); if (spritesReady) { buildStatic(); needLayout = true; seedSky(); if (DW) buildSky(); } }
    var s2 = UB.Render.settings || settings;
    settings = s2;
    adaptQuality(+dtReal || 0);
    var q = s2.quality === 'low' || (AQ.auto && s2.autoQuality !== false) ? 'low' : 'high';
    if ((q === 'high') !== high) { high = q === 'high'; F.setQuality(q); F.setFloaterCap(high ? 90 : 46, high ? 40 : 24); }
    var dt = clamp(+dtReal || 0, 0, 0.1);
    lastDt = dt; rt += dt; frameNo++;
    if (game && game !== lastGame) { resetAll(); lastGame = game; }
    else if (!game) lastGame = null;
    var nf = fieldCount(game);
    if (needLayout || nf !== nFieldsLaid) layout(nf);
    var paused = game && game.paused;
    var spf = game && (game.phase === 'playing' || game.phase === 'ready') ? SPF[game.speed | 0] || 1 : 1;
    var vdt = paused ? 0 : dt * spf;
    now += vdt;
    curAlpha = clamp(alpha == null ? 1 : +alpha, 0, 1);
    // per field state
    if (game && game.players) {
      for (var i = 0; i < FIELDS.length; i++) {
        var L = FIELDS[i], Pl = game.players[L.p], st = PS[L.p];
        if (!Pl) continue;
        var mm = st.monMap, mons = Pl.mons;
        mm.clear();
        for (var j = 0; j < mons.length; j++) mm.set(mons[j].id, mons[j]);
        if (st.flash.size > 600) st.flash.forEach(function (v, key, map) { if (now - v > 0.5) map.delete(key); });
        if (st.bossDisp.size > 8) st.bossDisp.clear();
        scanBoard(L.p, Pl, game, vdt);
        st.portal = Math.max(0, st.portal - vdt * 2.2); st.portalRed = Math.max(0, st.portalRed - vdt * 0.25);
        var tsTarget = Pl.tstop > 0 ? 1 : 0;
        st.tsI += (tsTarget - st.tsI) * Math.min(1, (tsTarget ? 14 : 5) * Math.max(vdt, dt * 0.2));
        if (st.tsI < 0.005) st.tsI = 0;
      }
    }
    var total = 0;
    if (game && game.players) for (var gi = 0; gi < game.players.length; gi++) total += game.players[gi].mons.length;
    crowd = clamp((total - 120) / 260, 0, 1);
    F.setPressure(crowd);
    if (vdt > 0) { runQueues(); updateEffects(vdt); F.updateParticles(vdt); F.updateFloaters(vdt); }
    F.updateShake(dt, settings.shake !== false, reduced ? 0.3 : 1);
    F.updateFlash(dt);
    if (FOC.anim) focusStep();
    var sx = Math.round(F.SH.x * dpr), sy = Math.round(F.SH.y * dpr);
    for (var f = 0; f < FIELDS.length; f++) { FIELDS[f].dx = FIELDS[f].ox + sx; FIELDS[f].dy = FIELDS[f].oy + sy; }
    pmark('update');
    // draw
    drawSky(dt);
    if (game && game.players) for (var pf = 0; pf < FIELDS.length; pf++) {
      var Lp = FIELDS[pf], Pp = game.players[Lp.p];
      if (Lp.plate && Pp) drawPlate(Lp, Pp);
    }
    pmark('sky');
    if (game && game.players) {
      for (var g = 0; g < FIELDS.length; g++) {
        var L2 = FIELDS[g], P2 = game.players[L2.p];
        if (P2) drawField(L2, P2, game);
      }
    }
    if (!DBG.noScreen) drawScreen(game);
    pmark('screen');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // ── adaptive quality: when real frames stay slow (EMA of the rAF interval > 20.5 ms for 1.2 s) the 'low' paths
  //    switch on automatically; they switch back once frames are fast again *and* the scene has calmed down to < 60 %
  //    of the load that triggered the drop (hysteresis + growing back-off, so it never flip-flops) ──
  var AQ = { ema: 16.7, slow: 0, auto: false, loadAt: 0, calm: 0, back: 4, drops: 0 };
  function sceneLoad() {
    var n = 0, G = lastGame;
    if (G && G.players) for (var i = 0; i < G.players.length; i++) n += G.players[i].mons.length;
    return n + X().stats().particles * 0.2 + projCount * 0.5 + EFX.length * 0.3;
  }
  function adaptQuality(dt) {
    if (!(dt > 0.002) || dt >= 0.099 || !lastGame) return;      // ignore synthetic/zero dt, hitches, tab switches
    var ms = dt * 1000;
    AQ.ema += (ms - AQ.ema) * 0.08;
    if (!AQ.auto) {
      if (AQ.ema > 20.5) AQ.slow += dt; else AQ.slow = Math.max(0, AQ.slow - dt * 2);
      if (AQ.slow > 1.2) { AQ.auto = true; AQ.slow = 0; AQ.calm = 0; AQ.loadAt = sceneLoad(); AQ.drops++; }
    } else {
      if (AQ.ema < 15.5 && sceneLoad() < AQ.loadAt * 0.6) AQ.calm += dt; else AQ.calm = Math.max(0, AQ.calm - dt);
      if (AQ.calm > AQ.back) { AQ.auto = false; AQ.calm = 0; AQ.ema = 16.7; AQ.back = Math.min(30, AQ.back * 1.6); }
    }
  }
  function resetAll() {
    AQ.auto = false; AQ.slow = 0; AQ.calm = 0; AQ.ema = 16.7;
    PS[0].reset(); PS[1].reset();
    for (var i = 0; i < EFX.length; i++) { EFX[i].ref = null; EFX[i].pts = null; EFX[i].k = null; EPOOL.push(EFX[i]); }
    EFX.length = 0; projCount = 0; LQ.length = 0;
    for (i = 0; i < dqN; i++) DQ[i] = null;
    dqN = 0; AC.on = false;
    vig.danger = 0; vig.boss = 0; vig.warnT = -9; vig.bossWarnT = -9;
    if (X()) X().clear();
  }

  // ═══════════════════════════ PUBLIC API ═══════════════════════════
  function init(cv) {
    if (!HAS_DOM || !cv || !cv.getContext) return false;
    canvas = cv;
    ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
    inited = !!ctx;
    try {
      var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      reduced = !!(mq && mq.matches);
      if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { reduced = e.matches; });
    } catch (e) { reduced = false; }
    initSprites();
    if (spritesReady) { buildStatic(); seedSky(); }
    if (X() && X().onFonts) X().onFonts(function () { warmKey = ''; });
    var r = cv.getBoundingClientRect ? cv.getBoundingClientRect() : { width: cv.width, height: cv.height };
    if (!cssW) resize(r.width || cv.width || 390, r.height || cv.height || 844, (typeof window !== 'undefined' && window.devicePixelRatio) || 1, reserved);
    return inited;
  }
  function resize(w, h, ratio, res) {
    if (!canvas) return;
    cssW = Math.max(1, +w || 1); cssH = Math.max(1, +h || 1);
    dpr = clamp(+ratio || 1, 1, 2);
    if (res && typeof res === 'object') reserved = { top: +res.top || 0, bottom: +res.bottom || 0 };
    DW = Math.round(cssW * dpr); DH = Math.round(cssH * dpr);
    if (canvas.width !== DW) canvas.width = DW;
    if (canvas.height !== DH) canvas.height = DH;
    if (canvas.style) { canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px'; }
    if (spritesReady) { buildSky(); islandCache.length = 0; }
    needLayout = true;
    layout(nFieldsLaid > 0 ? nFieldsLaid : fieldCount(lastGame));
  }
  function setView(v) {
    v = v || {};
    var myIdx = v.myIdx === 1 ? 1 : 0, mode = v.mode === 'ai' || v.mode === 'p2p' ? v.mode : 'solo';
    if (myIdx !== viewOpt.myIdx || mode !== viewOpt.mode) { viewOpt.myIdx = myIdx; viewOpt.mode = mode; needLayout = true; }
    if (needLayout && cssW) layout(fieldCount(lastGame));
  }
  function hitTest(sx, sy) {
    if (needLayout && cssW) layout(fieldCount(lastGame));
    var order = FIELDS.slice().sort(function (a, b) { return (b.mine ? 1 : 0) - (a.mine ? 1 : 0); });
    for (var i = 0; i < order.length; i++) {
      var L = order[i], G = L.g, fu = (sx - L.x) / L.s, fv = (sy - L.y) / L.s;
      var fx = G.rot ? fv : fu, fy = G.rot ? FH - fu : fv;            // upright → sim
      var Pl = lastGame && lastGame.players && lastGame.players[L.p];
      if (Pl && Pl.box) {
        var bu = UX(L.p, Pl.box.x, Pl.box.y), bv = UY(L.p, Pl.box.x, Pl.box.y) - 18;   // the box hovers 18 above its spot
        var dx = fu - bu, dy = fv - bv, rr = Math.max(38, 24 / L.s);
        if (dx * dx + dy * dy <= rr * rr) return { p: L.p, box: true };
      }
      if (fx >= GX && fx < GX + COLS * CELL && fy >= GY && fy < GY + ROWS * CELL) {
        var col = Math.floor((fx - GX) / CELL), row = Math.floor((fy - GY) / CELL);
        return { p: L.p, slot: row * COLS + col };
      }
      if (fu >= G.vx0 && fu <= G.vx1 && fv >= G.vy0 && fv <= G.uh + PAD) return { p: L.p, field: true };
    }
    return null;
  }
  function slotRect(p, s) {
    var L = FBP[p]; if (!L || !(s >= 0 && s < NS)) return null;
    return { x: L.x + L.g.tlx[s] * L.s, y: L.y + L.g.tly[s] * L.s, w: CELL * L.s, h: CELL * L.s };
  }
  /** the 760×460 play area on screen (CSS px); `rot` = drawn upright (portrait solo), then w/h are swapped */
  function fieldRect(p) {
    var L = FBP[p]; if (!L) return null;
    return { x: L.x, y: L.y, w: L.g.uw * L.s, h: L.g.uh * L.s, scale: L.s, rot: !!L.g.rot };
  }
  function fieldToScreen(p, x, y) {
    var L = FBP[p]; if (!L) return null;
    return { x: L.x + UX(p, x, y) * L.s, y: L.y + UY(p, x, y) * L.s };
  }
  function screenToField(sx, sy) {
    for (var i = 0; i < FIELDS.length; i++) {
      var L = FIELDS[i], G = L.g, fu = (sx - L.x) / L.s, fv = (sy - L.y) / L.s;
      if (fu >= G.vx0 && fu <= G.vx1 && fv >= G.vy0 && fv <= G.vy1) return { p: L.p, x: G.rot ? fv : fu, y: G.rot ? FH - fu : fv };
    }
    return null;
  }
  function setSelection(s) {
    sel = s && s.slot != null && s.p != null ? { p: s.p | 0, slot: s.slot | 0 } : null;
  }
  function setDrag(d) {
    drag = d && d.from != null && d.p != null ? { p: d.p | 0, from: d.from | 0, sx: +d.sx, sy: +d.sy, over: d.over == null ? -1 : d.over } : null;
  }
  function stats() {
    var f = X() ? X().stats() : {};
    return { ms: Math.round(lastFrameMs * 100) / 100, effects: EFX.length, projectiles: projCount, deferred: dqN, particles: f.particles || 0,
      floaters: f.floaters || 0, fields: FIELDS.length, layout: layoutMode, dpr: dpr, quality: high ? 'high' : 'low',
      auto: AQ.auto, frameEma: Math.round(AQ.ema * 10) / 10, autoDrops: AQ.drops,
      focus: FIELDS.filter(function (L) { return !!focusBossOf(lastGame, L.p); }).length, rot: FIELDS.some(function (L) { return !!L.g.rot; }),
      sprites: SPR() && SPR().stats ? SPR().stats() : null };
  }
  function layoutInfo() {
    return { mode: layoutMode, cssW: cssW, cssH: cssH, dpr: dpr, reserved: { top: reserved.top, bottom: reserved.bottom },
      fields: FIELDS.map(function (L) { return { p: L.p, mine: L.mine, x: L.x, y: L.y, w: L.g.uw * L.s, h: L.g.uh * L.s, scale: L.s, plate: L.plate, rot: !!L.g.rot }; }) };
  }

  UB.Render = {
    init: init, resize: resize, setView: setView, frame: frame, onEvent: onEvent,
    hitTest: hitTest, slotRect: slotRect, fieldRect: fieldRect, fieldToScreen: fieldToScreen, screenToField: screenToField,
    setSelection: setSelection, setDrag: setDrag,
    setFocus: setFocus,
    setNet: function (o) {
      if (!o || typeof o !== 'object') { netInfo = { rtt: null, unstable: false, ai: false, takeover: false }; return; }
      if ('rtt' in o) netInfo.rtt = typeof o.rtt === 'number' && isFinite(o.rtt) && o.rtt > 0 ? o.rtt : null;
      if ('unstable' in o) netInfo.unstable = !!o.unstable;
      if ('ai' in o) netInfo.ai = !!o.ai;
      if ('takeover' in o) netInfo.takeover = !!o.takeover;
    },
    settings: settings,
    clear: resetAll, stats: stats, layout: layoutInfo, _dbg: DBG, _aq: AQ,
    _fx: function () { return EFX.map(function (e) { return { type: e.type, p: e.p, t: +(now - e.t0).toFixed(3), dur: e.dur, mine: e.mine, v: e.v }; }); },
    /** dev: profile(true) starts per-section timing, profile() returns {section: avg ms}, profile(false) stops */
    profile: function (on) {
      if (on === true) { PROF = {}; return null; }
      if (on === false) { PROF = null; return null; }
      if (!PROF) return null;
      var out = {}, n = PROF._n || 1;
      for (var key in PROF) if (key !== '_n') out[key] = Math.round(PROF[key] / n * 1000) / 1000;
      out.frames = n;
      return out;
    }
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

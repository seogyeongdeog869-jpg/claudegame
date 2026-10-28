/* 운빨존망겜 — js/art/sprites.js  (module: SPRITES)
 * Procedural canvas art for every unit, monster and icon (+ portraits). No image files, no emoji.
 *
 * Conventions (details in docs/modules/sprites.md):
 *  - drawUnit / drawMonster: (x, y) = visual centre of the character box, `size` = character height, both in the
 *    ctx's CURRENT user units (CSS px when the caller pre-scaled the ctx by devicePixelRatio, field units when the
 *    caller scaled the ctx to the field). The effective device scale is read from ctx.getTransform(), so bodies are
 *    always cached at real device resolution (bucketed ~4 px) and blitted with transforms. Feet = y + size/2.
 *  - portrait / icon / monsterPortrait(px): canvases of exactly px × px pixels (ask for px × DPR for crisp HiDPI).
 *  - Every art function draws in "art units": character height 100, origin at the feet / ground point, y down,
 *    facing RIGHT, light from the top-left.
 */
(function (UB) {
  'use strict';

  var TAU = Math.PI * 2;
  var OUT = '#1b1030';          // outline ink
  var NOOPT = {};
  var HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

  // ───────────────────────────── colour helpers (cache-time only) ─────────────────────────────
  var _rgb = {};
  function rgbOf(h) {
    var c = _rgb[h];
    if (c) return c;
    var s = h.charAt(0) === '#' ? h.slice(1) : h;
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    _rgb[h] = c;
    return c;
  }
  function hx2(v) { v = clamp(Math.round(v), 0, 255); return (v < 16 ? '0' : '') + v.toString(16); }
  function toHex(r, g, b) { return '#' + hx2(r) + hx2(g) + hx2(b); }
  function mix(a, b, t) {
    var x = rgbOf(a), y = rgbOf(b);
    return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  function rgba(h, a) { var x = rgbOf(h); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }
  var SHADE = '#2a1458', LIGHT = '#fff9ec';
  function dk(h, t) { return mix(h, SHADE, t); }
  function lt(h, t) { return mix(h, LIGHT, t); }
  function hsl(h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }

  // ───────────────────────────── shape builder (Path2D + bbox + local transform) ─────────────────────────────
  function Sh() {
    this.p = new Path2D();
    this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9;
    this.ma = 1; this.mb = 0; this.mc = 0; this.md = 1; this.me = 0; this.mf = 0; this.rot = 0; this.sc = 1;
    this.rule = 'nonzero';
  }
  var SP = Sh.prototype;
  /** Local frame for the following commands: translate (x,y), rotate r, uniform scale s (mirror with s<0 not supported). */
  SP.T = function (x, y, r, s) {
    r = r || 0; s = s == null ? 1 : s;
    var co = Math.cos(r) * s, si = Math.sin(r) * s;
    this.ma = co; this.mb = si; this.mc = -si; this.md = co; this.me = x || 0; this.mf = y || 0;
    this.rot = r; this.sc = s;
    return this;
  };
  SP.I = function () { return this.T(0, 0, 0, 1); };
  SP.X = function (x, y) { return this.ma * x + this.mc * y + this.me; };
  SP.Y = function (x, y) { return this.mb * x + this.md * y + this.mf; };
  SP._b = function (x, y) {
    if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
  };
  SP.M = function (x, y) { var X = this.X(x, y), Y = this.Y(x, y); this._b(X, Y); this.p.moveTo(X, Y); return this; };
  SP.L = function (x, y) { var X = this.X(x, y), Y = this.Y(x, y); this._b(X, Y); this.p.lineTo(X, Y); return this; };
  SP.Q = function (cx, cy, x, y) {
    var CX = this.X(cx, cy), CY = this.Y(cx, cy), X = this.X(x, y), Y = this.Y(x, y);
    this._b(CX, CY); this._b(X, Y); this.p.quadraticCurveTo(CX, CY, X, Y); return this;
  };
  SP.C = function (ax, ay, bx, by, x, y) {
    var AX = this.X(ax, ay), AY = this.Y(ax, ay), BX = this.X(bx, by), BY = this.Y(bx, by), X = this.X(x, y), Y = this.Y(x, y);
    this._b(AX, AY); this._b(BX, BY); this._b(X, Y); this.p.bezierCurveTo(AX, AY, BX, BY, X, Y); return this;
  };
  SP.Z = function () { this.p.closePath(); return this; };
  SP.E = function (cx, cy, rx, ry, r) {
    var X = this.X(cx, cy), Y = this.Y(cx, cy), s = Math.abs(this.sc);
    rx *= s; ry *= s;
    var rr = (r || 0) + this.rot, co = Math.cos(rr), si = Math.sin(rr);
    this.p.moveTo(X + rx * co, Y + rx * si);
    this.p.ellipse(X, Y, rx, ry, rr, 0, TAU);
    this.p.closePath();
    var hw = Math.sqrt(rx * rx * co * co + ry * ry * si * si), hh = Math.sqrt(rx * rx * si * si + ry * ry * co * co);
    this._b(X - hw, Y - hh); this._b(X + hw, Y + hh);
    return this;
  };
  SP.O = function (cx, cy, r) { return this.E(cx, cy, r, r); };
  SP.A = function (cx, cy, r, a0, a1, ccw) {           // arc (continues current sub-path)
    var X = this.X(cx, cy), Y = this.Y(cx, cy), s = Math.abs(this.sc);
    this.p.arc(X, Y, r * s, a0 + this.rot, a1 + this.rot, !!ccw);
    this._b(X - r * s, Y - r * s); this._b(X + r * s, Y + r * s);
    return this;
  };
  SP.R = function (x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    return this.M(x + r, y).L(x + w - r, y).Q(x + w, y, x + w, y + r).L(x + w, y + h - r).Q(x + w, y + h, x + w - r, y + h)
      .L(x + r, y + h).Q(x, y + h, x, y + h - r).L(x, y + r).Q(x, y, x + r, y).Z();
  };
  SP.P = function (pts) {
    this.M(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) this.L(pts[i], pts[i + 1]);
    return this.Z();
  };
  /** Smooth closed curve through points (Catmull-Rom → Bézier). */
  SP.B = function (pts, ten) {
    var n = pts.length >> 1, t = (ten == null ? 1 : ten) / 6, i;
    function px(j) { return pts[((j % n + n) % n) * 2]; }
    function py(j) { return pts[((j % n + n) % n) * 2 + 1]; }
    this.M(px(0), py(0));
    for (i = 0; i < n; i++) {
      this.C(px(i) + (px(i + 1) - px(i - 1)) * t, py(i) + (py(i + 1) - py(i - 1)) * t,
        px(i + 1) - (px(i + 2) - px(i)) * t, py(i + 1) - (py(i + 2) - py(i)) * t, px(i + 1), py(i + 1));
    }
    return this.Z();
  };
  /** Smooth open curve through points (for strokes). */
  SP.S = function (pts, ten) {
    var n = pts.length >> 1, t = (ten == null ? 1 : ten) / 6, i;
    function px(j) { return pts[clamp(j, 0, n - 1) * 2]; }
    function py(j) { return pts[clamp(j, 0, n - 1) * 2 + 1]; }
    this.M(px(0), py(0));
    for (i = 0; i < n - 1; i++) {
      this.C(px(i) + (px(i + 1) - px(i - 1)) * t, py(i) + (py(i + 1) - py(i - 1)) * t,
        px(i + 1) - (px(i + 2) - px(i)) * t, py(i + 1) - (py(i + 2) - py(i)) * t, px(i + 1), py(i + 1));
    }
    return this;
  };
  /** Tapered capsule from (x1,y1) radius r1 to (x2,y2) radius r2. */
  SP.K = function (x1, y1, x2, y2, r1, r2) {
    if (r2 == null) r2 = r1;
    var a = Math.atan2(y2 - y1, x2 - x1), i, n = 9, an;
    an = a + Math.PI / 2;
    this.M(x1 + Math.cos(an) * r1, y1 + Math.sin(an) * r1);
    for (i = 0; i <= n; i++) { an = a + Math.PI / 2 + Math.PI * i / n; this.L(x1 + Math.cos(an) * r1, y1 + Math.sin(an) * r1); }
    for (i = 0; i <= n; i++) { an = a - Math.PI / 2 + Math.PI * i / n; this.L(x2 + Math.cos(an) * r2, y2 + Math.sin(an) * r2); }
    return this.Z();
  };
  /** Regular star / burst polygon. */
  SP.St = function (cx, cy, n, r1, r2, rot) {
    rot = rot == null ? -Math.PI / 2 : rot;
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 ? r2 : r1, a = rot + Math.PI * i / n;
      if (i === 0) this.M(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else this.L(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    return this.Z();
  };
  /** Rounded star (soft points) — for sparkles, bursts. */
  SP.Sp = function (cx, cy, n, r1, r2, rot) {
    rot = rot == null ? -Math.PI / 2 : rot;
    for (var i = 0; i < n; i++) {
      var a = rot + TAU * i / n, a2 = a + Math.PI / n, a3 = a + TAU / n;
      if (i === 0) this.M(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      this.Q(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, cx + Math.cos(a3) * r1, cy + Math.sin(a3) * r1);
    }
    return this.Z();
  };
  SP.EO = function () { this.rule = 'evenodd'; return this; };
  function sh() { return new Sh(); }

  // ───────────────────────────── painting kit ─────────────────────────────
  var LW = 2;                 // inner line width in art units (set per render pass)
  var GLOSS = 1;              // highlight multiplier (portrait pass may tweak)

  /** Soft cel shading: shadow crescent (bottom-right) + light gradient + top-left highlight + inner ink line. */
  function cel(c, s, base, o) {
    o = o || NOOPT;
    var x0 = s.x0, y0 = s.y0, w = s.x1 - x0, h = s.y1 - y0, m = Math.min(w, h);
    c.save();
    c.clip(s.p, s.rule);
    c.fillStyle = o.dark || dk(base, o.dk == null ? 0.34 : o.dk);
    c.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    var off = o.off != null ? o.off : clamp(m * 0.17, 1.2, 9);
    var ox = o.ox != null ? o.ox : 0.75;
    c.translate(-off * ox, -off);
    var g = c.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, o.top || lt(base, o.lt == null ? 0.2 : o.lt));
    g.addColorStop(0.6, base);
    g.addColorStop(1, o.bot || dk(base, 0.08));
    c.fillStyle = g;
    c.fill(s.p, s.rule);
    c.translate(off * ox, off);
    var hl = (o.hl == null ? 0.42 : o.hl) * GLOSS;
    if (hl > 0) {
      var hxp = x0 + w * (o.hx != null ? o.hx : 0.3), hyp = y0 + h * (o.hy != null ? o.hy : 0.2), hr = Math.max(1, m * (o.hr || 0.5));
      var rg = c.createRadialGradient(hxp, hyp, 0, hxp, hyp, hr);
      rg.addColorStop(0, 'rgba(255,255,255,' + clamp(hl, 0, 1) + ')');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg;
      c.fillRect(x0, y0, w, h);
    }
    if (o.rim) {                // reflected rim light on the shadow side
      c.strokeStyle = o.rim; c.lineWidth = LW * 1.6; c.globalAlpha = 0.55;
      c.translate(off * 0.25, off * 0.25); c.stroke(s.p); c.globalAlpha = 1;
    }
    c.restore();
    if (o.lw !== 0) ink(c, s, o.lw, o.lc);
  }
  /** Flat fill + ink. */
  function flat(c, s, col, lw, lc) {
    c.fillStyle = col; c.fill(s.p, s.rule);
    if (lw !== 0) ink(c, s, lw, lc);
  }
  function ink(c, s, lw, lc) {
    c.lineWidth = lw == null ? LW : lw * LW;
    c.strokeStyle = lc || OUT; c.lineJoin = 'round'; c.lineCap = 'round';
    c.stroke(s.p);
  }
  /** Stroke an open path. w is in LW multiples unless abs===true. */
  function line(c, s, col, w, abs) {
    c.lineWidth = abs ? w : (w == null ? 1 : w) * LW;
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke(s.p);
  }
  /** Glossy hard highlight streak (metal, gems, glass) clipped to a shape. */
  function shine(c, s, a, o) {
    o = o || NOOPT;
    var x0 = s.x0, y0 = s.y0, w = s.x1 - x0, h = s.y1 - y0;
    c.save(); c.clip(s.p, s.rule);
    c.globalAlpha = (a == null ? 0.7 : a) * GLOSS;
    c.fillStyle = o.col || '#ffffff';
    var e = sh().E(x0 + w * (o.x || 0.34), y0 + h * (o.y || 0.26), w * (o.w || 0.2), h * (o.h || 0.12), o.r == null ? -0.5 : o.r);
    c.fill(e.p);
    c.restore();
  }
  /** Soft radial glow (no ink), art units. */
  function glowDot(c, x, y, r, col, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a == null ? 0.9 : a));
    g.addColorStop(0.45, rgba(col, (a == null ? 0.9 : a) * 0.35));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function sparkleShape(c, x, y, r, col, a) {
    var s = sh().Sp(x, y, 4, r, r * 0.18, -Math.PI / 2);
    c.globalAlpha = a == null ? 1 : a;
    c.fillStyle = col; c.fill(s.p);
    c.globalAlpha = 1;
  }

  // ───────────────────────────── canvas + compositing ─────────────────────────────
  function mk(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function ctx2(cv) {
    var c = cv.getContext('2d');
    c.lineJoin = 'round'; c.lineCap = 'round';
    return c;
  }
  /** Solid-colour copy of a canvas' alpha. */
  function silhouette(src, col) {
    var c = mk(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  /** Morphological dilation (outline) of a canvas' alpha by r px, filled with col. */
  function dilate(src, r, col) {
    var c = mk(src.width, src.height), x = c.getContext('2d');
    var n = r > 3 ? 20 : (r > 1.6 ? 16 : 12), i, a;
    for (i = 0; i < n; i++) { a = TAU * i / n; x.drawImage(src, Math.cos(a) * r, Math.sin(a) * r); }
    if (r > 1.2) for (i = 0; i < n; i++) { a = TAU * (i + 0.5) / n; x.drawImage(src, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); }
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  /** Soft glow canvas (same size as src) — blurred halo of src's alpha. */
  function glowOf(src, col, blur, spread, strength) {
    var c = mk(src.width, src.height), x = c.getContext('2d');
    var d = spread > 0 ? dilate(src, spread, col) : silhouette(src, col);
    var OFF = 4096;
    x.shadowColor = col; x.shadowOffsetX = OFF; x.shadowOffsetY = 0;
    x.shadowBlur = blur;
    x.drawImage(d, -OFF, 0);
    x.shadowBlur = blur * 0.45;
    x.globalAlpha = strength == null ? 0.85 : strength;
    x.drawImage(d, -OFF, 0);
    return c;
  }

  /** Per-bucket metrics: k = device px per art unit, ow = outer outline px, lw = inner line (art units). */
  function metrics(bucket) {
    var k = bucket / 100;
    var ow = clamp(0.55 + bucket * 0.03, 1.15, 4.2);
    var lwpx = clamp(0.45 + bucket * 0.0125, 0.7, 2.0);
    return { k: k, ow: ow, lw: lwpx / k, pad: Math.ceil(ow + 2), bucket: bucket };
  }

  /**
   * Render one component: fn(ctx, L) draws in art units inside `box` [x0,y0,x1,y1].
   * L.B() / L.F() give un-outlined back / front layers (glows, translucent bits, glints).
   * Returns {cv, ax, ay, raw}: ax/ay = canvas px of the art origin.
   */
  function comp(fn, box, M, extraPad, noOutline) {
    var pad = M.pad + (extraPad || 0), k = M.k;
    var W = Math.ceil((box[2] - box[0]) * k + pad * 2), H = Math.ceil((box[3] - box[1]) * k + pad * 2);
    var ax = Math.round(-box[0] * k + pad), ay = Math.round(-box[1] * k + pad);
    var main = mk(W, H), mc = ctx2(main);
    mc.setTransform(k, 0, 0, k, ax, ay);
    var L = { k: k, M: M, back: null, front: null, bc: null, fc: null };
    L.B = function () {
      if (!L.back) { L.back = mk(W, H); L.bc = ctx2(L.back); L.bc.setTransform(k, 0, 0, k, ax, ay); }
      return L.bc;
    };
    L.F = function () {
      if (!L.front) { L.front = mk(W, H); L.fc = ctx2(L.front); L.fc.setTransform(k, 0, 0, k, ax, ay); }
      return L.fc;
    };
    var oldLW = LW;
    LW = M.lw;
    fn(mc, L);
    LW = oldLW;
    var out = mk(W, H), oc = out.getContext('2d');
    if (L.back) oc.drawImage(L.back, 0, 0);
    if (!noOutline) oc.drawImage(dilate(main, M.ow, OUT), 0, 0);
    oc.drawImage(main, 0, 0);
    if (L.front) oc.drawImage(L.front, 0, 0);
    return { cv: out, ax: ax, ay: ay };
  }

  // ───────────────────────────── affine scratch (no allocations at runtime) ─────────────────────────────
  var mA = 1, mB = 0, mC = 0, mD = 1, mE = 0, mF = 0;
  function mset(a, b, c, d, e, f) { mA = a; mB = b; mC = c; mD = d; mE = e; mF = f; }
  function mtr(x, y) { mE += mA * x + mC * y; mF += mB * x + mD * y; }
  function mrot(r) {
    if (!r) return;
    var co = Math.cos(r), si = Math.sin(r);
    var a = mA * co + mC * si, b = mB * co + mD * si, c = mC * co - mA * si, d = mD * co - mB * si;
    mA = a; mB = b; mC = c; mD = d;
  }
  function msc(sx, sy) { mA *= sx; mB *= sx; mC *= sy; mD *= sy; }
  /** Lazily built horizontal mirror of a cached component (mirrored blits are slower than plain ones). */
  function mirrorOf(cmp) {
    var mm = cmp.mir;
    if (mm) return mm;
    var cv = mk(cmp.cv.width, cmp.cv.height), c = cv.getContext('2d');
    c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cmp.cv, 0, 0);
    mm = cmp.mir = { cv: cv, ax: cmp.cv.width - cmp.ax, ay: cmp.ay, mir: cmp };
    return mm;
  }
  var SNAP_EPS = 0.004;
  /**
   * Draw a cached component with the scratch matrix. Axis-aligned 1:1 blits are snapped to whole device pixels
   * (fast raster path, crisp); mirrored ones use a cached mirror; everything else uses the full transform.
   */
  function blit(ctx, cmp) {
    var a = mA, d = mD;
    if (mB === 0 && mC === 0) {
      if (a < 0) {
        if (cmp.nm) { ctx.setTransform(a, 0, 0, d, mE, mF); ctx.drawImage(cmp.cv, -cmp.ax, -cmp.ay); return; }   // no cached mirror
        cmp = mirrorOf(cmp); a = -a;
      }
      if (a > 1 - SNAP_EPS && a < 1 + SNAP_EPS && d > 1 - SNAP_EPS && d < 1 + SNAP_EPS) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(cmp.cv, Math.round(mE - cmp.ax), Math.round(mF - cmp.ay));
        return;
      }
      ctx.setTransform(a, 0, 0, d, mE, mF);
      ctx.drawImage(cmp.cv, -cmp.ax, -cmp.ay);
      return;
    }
    ctx.setTransform(mA, mB, mC, mD, mE, mF);
    ctx.drawImage(cmp.cv, -cmp.ax, -cmp.ay);
  }

  // ───────────────────────────── caching ─────────────────────────────
  /** Size buckets of ~5 % (≈2 px at 40 px, 4 px at 80 px): every request is within ±2.5 % of a bucket and is
   *  blitted 1:1 (crisp, fastest raster path) instead of being resampled. */
  function bucketOf(s) {
    if (!(s > 8)) return 8;
    if (s > 1024) return 1024;
    var step = Math.max(1, Math.round(s * 0.05));
    return Math.round(s / step) * step;
  }
  var SNAP_RATIO = 0.035;
  var RIGS = new Map();          // insertion-ordered registry of built rigs (for eviction); lookups go through def._rig
  var MAX_RIGS = 900;
  var stats = { builds: 0, buildMs: 0, hits: 0, fallbacks: 0, evictions: 0 };
  var budgetStart = 0, budgetUsed = 0;
  var BUILD_BUDGET_MS = 6;       // per ~frame window: larger builds fall back to the nearest cached bucket

  function evictIfNeeded() {
    if (RIGS.size <= MAX_RIGS) return;
    var drop = Math.ceil(MAX_RIGS / 4), it = RIGS.keys(), k;
    while (drop-- > 0 && !(k = it.next()).done) {
      var r = RIGS.get(k.value);
      RIGS.delete(k.value);
      if (r && r.owner) {
        if (r.owner._rig) delete r.owner._rig[r.bucket];
        var l = r.owner._built, j = l ? l.indexOf(r.bucket) : -1;
        if (j >= 0) l.splice(j, 1);
      }
      stats.evictions++;
    }
  }
  /** Get the rig of `def` for `bucket`; builds lazily within a per-frame budget, else reuses the nearest cached bucket. */
  function getRig(def, kind, bucket, builder, force) {
    var tab = def._rig || (def._rig = {}), r = tab[bucket];
    if (r) { stats.hits++; return r; }
    var t0 = now();
    if (t0 - budgetStart > 14) { budgetStart = t0; budgetUsed = 0; }
    var list = def._built;
    if (!force && budgetUsed > BUILD_BUDGET_MS && list && list.length) {
      var best = list[list.length - 1], i;
      for (i = 0; i < list.length; i++) if (list[i] >= bucket) { best = list[i]; break; }
      stats.fallbacks++;
      return tab[best];
    }
    r = builder(def, bucket);
    r.owner = def; r.bucket = bucket;
    tab[bucket] = r;
    RIGS.set(kind + def.id + '|' + bucket, r);
    list = def._built || (def._built = []);
    list.push(bucket); list.sort(function (a, b) { return a - b; });
    var dt = now() - t0;
    budgetUsed += dt; stats.builds++; stats.buildMs += dt;
    evictIfNeeded();
    return r;
  }
  var SMALL = new Map();         // shared small sprites (rings, sparkles, status overlays)
  function cached(key, fn) {
    var v = SMALL.get(key);
    if (!v) { v = fn(); SMALL.set(key, v); }
    return v;
  }

  // ───────────────────────────── rarity palette ─────────────────────────────
  var RAR = [
    { key: 'common', name: '일반', c: '#c9d1d9', g: '#ffffff', d: '#7d8899', card: ['#b9c4d2', '#6f7c91', '#47526a'] },
    { key: 'rare', name: '희귀', c: '#4da3ff', g: '#8fd0ff', d: '#2160c4', card: ['#7cc2ff', '#2f74d8', '#173c8c'] },
    { key: 'epic', name: '영웅', c: '#b46bff', g: '#e0b8ff', d: '#6a2fc0', card: ['#d3a2ff', '#8a45e0', '#45187f'] },
    { key: 'legend', name: '전설', c: '#ffb526', g: '#ffe9a8', d: '#c06a0c', card: ['#ffe38a', '#ffa928', '#b3500c'] },
    { key: 'myth', name: '신화', c: '#ff4d6d', g: '#ffb3c1', d: '#a01c4a', card: ['#ff9ab4', '#e8396a', '#6a1a6e'] }
  ];
  var RAINBOW = ['#ff4d6d', '#ffb526', '#fff35a', '#5cf08a', '#4dd2ff', '#8a6bff', '#ff5ad2', '#ff4d6d'];
  function rainbowGrad(c, cx, cy, ang, r) {
    var g, i;
    if (c.createConicGradient) {
      g = c.createConicGradient(ang, cx, cy);
      for (i = 0; i < RAINBOW.length; i++) g.addColorStop(i / (RAINBOW.length - 1), RAINBOW[i]);
    } else {
      g = c.createLinearGradient(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, cx - Math.cos(ang) * r, cy - Math.sin(ang) * r);
      for (i = 0; i < RAINBOW.length; i++) g.addColorStop(i / (RAINBOW.length - 1), RAINBOW[i]);
    }
    return g;
  }

  // ───────────────────────────── shared small sprites ─────────────────────────────
  /** 4-point twinkle sprite, d px square. */
  function sparkleImg(d, col) {
    d = Math.max(4, Math.round(d));
    return cached('spk|' + d + '|' + col, function () {
      var cv = mk(d, d), c = cv.getContext('2d'), h = d / 2;
      var g = c.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, rgba(col, 0.75)); g.addColorStop(0.35, rgba(col, 0.25)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(0, 0, d, d);
      var s = sh().Sp(h, h, 4, h * 0.95, h * 0.12);
      c.fillStyle = lt(col, 0.55); c.fill(s.p);
      s = sh().Sp(h, h, 4, h * 0.55, h * 0.08);
      c.fillStyle = '#ffffff'; c.fill(s.p);
      return { cv: cv, ax: Math.round(h), ay: Math.round(h) };
    });
  }
  /** Rarity pedestal ring under a unit's feet. Myth: F rainbow frames. */
  var RING_FRAMES = 8;
  function ringImg(r, bucket, frame) {
    return cached('ring|' + r + '|' + bucket + '|' + (r === 4 ? frame : 0), function () {
      var M = metrics(bucket), R = RAR[r] || RAR[0];
      var k = M.k, pad = Math.ceil(bucket * 0.06) + 2;
      var box = [-38, -13, 38, 13];
      var W = Math.ceil((box[2] - box[0]) * k + pad * 2), H = Math.ceil((box[3] - box[1]) * k + pad * 2);
      var ax = Math.round(-box[0] * k + pad), ay = Math.round(-box[1] * k + pad);
      var cv = mk(W, H), c = ctx2(cv);
      c.setTransform(k, 0, 0, k, ax, ay);
      // contact shadow
      var g = c.createRadialGradient(0, 0, 0, 0, 0, 26);
      g.addColorStop(0, 'rgba(20,8,40,0.5)'); g.addColorStop(0.6, 'rgba(20,8,40,0.28)'); g.addColorStop(1, 'rgba(20,8,40,0)');
      c.save(); c.scale(1, 0.34); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); c.restore();
      var lw = Math.max(1.6 / k, 2.2);
      var col = R.c;
      if (r >= 2) {         // glow halo
        c.save();
        c.shadowColor = R.g; c.shadowBlur = bucket * (r >= 3 ? 0.07 : 0.05);
        c.strokeStyle = rgba(R.g, 0.8); c.lineWidth = lw * 1.2;
        c.beginPath(); c.ellipse(0, 0, 29, 9.2, 0, 0, TAU); c.stroke();
        c.restore();
      }
      // disc
      var dg = c.createLinearGradient(0, -9, 0, 9);
      dg.addColorStop(0, rgba(lt(col, 0.4), r >= 3 ? 0.42 : 0.3));
      dg.addColorStop(1, rgba(col, r >= 3 ? 0.62 : 0.5));
      c.fillStyle = dg;
      c.beginPath(); c.ellipse(0, 0, 28.5, 9, 0, 0, TAU); c.fill();
      // ring band (dark edge, colour band, light top edge)
      c.lineWidth = lw + 1.4 / k; c.strokeStyle = rgba(OUT, 0.55);
      c.beginPath(); c.ellipse(0, 0.6, 29, 9.2, 0, 0, TAU); c.stroke();
      c.lineWidth = lw;
      c.strokeStyle = r === 4 ? rainbowGrad(c, 0, 0, TAU * frame / RING_FRAMES, 30) : col;
      c.beginPath(); c.ellipse(0, 0, 29, 9.2, 0, 0, TAU); c.stroke();
      c.lineWidth = lw * 0.45; c.strokeStyle = rgba('#ffffff', 0.75);
      c.beginPath(); c.ellipse(0, -0.6, 27.5, 8.4, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      if (r >= 1) {          // inner ring
        c.lineWidth = lw * 0.5; c.strokeStyle = rgba(r === 4 ? '#ffffff' : lt(col, 0.3), 0.55);
        c.beginPath(); c.ellipse(0, 0, 20, 6.2, 0, 0, TAU); c.stroke();
      }
      if (r >= 3) {          // studs
        for (var i = 0; i < 6; i++) {
          var a = TAU * i / 6 + (r === 4 ? TAU * frame / RING_FRAMES / 6 : 0);
          var px = Math.cos(a) * 29, py = Math.sin(a) * 9.2;
          var st = sh().P([px, py - 2.6, px + 2, py, px, py + 2.6, px - 2, py]);
          flat(c, st, r === 4 ? '#ffffff' : '#fff3c4', 0.5, rgba(OUT, 0.8));
        }
      }
      return { cv: cv, ax: ax, ay: ay };
    });
  }
  /** Bright selection ring. */
  function selImg(bucket) {
    return cached('sel|' + bucket, function () {
      var k = bucket / 100, pad = 4, box = [-40, -14, 40, 14];
      var W = Math.ceil(80 * k + pad * 2), H = Math.ceil(28 * k + pad * 2), ax = Math.round(40 * k + pad), ay = Math.round(14 * k + pad);
      var cv = mk(W, H), c = ctx2(cv);
      c.setTransform(k, 0, 0, k, ax, ay);
      c.shadowColor = '#fff6a8'; c.shadowBlur = bucket * 0.06;
      c.lineWidth = Math.max(2 / k, 3); c.strokeStyle = '#fff6a8';
      c.setLineDash([7, 4.2]);
      c.beginPath(); c.ellipse(0, 0, 34, 11, 0, 0, TAU); c.stroke();
      c.setLineDash([]); c.shadowBlur = 0;
      c.lineWidth = Math.max(0.8 / k, 1.1); c.strokeStyle = '#ffffff';
      c.beginPath(); c.ellipse(0, 0, 34, 11, 0, 0, TAU); c.stroke();
      void box;
      return { cv: cv, ax: ax, ay: ay };
    });
  }
  /** Soft round aura (myth). */
  function auraImg(bucket, col) {
    return cached('aura|' + bucket + '|' + col, function () {
      var d = Math.ceil(bucket * 1.25), cv = mk(d, d), c = cv.getContext('2d'), h = d / 2;
      var g = c.createRadialGradient(h, h, 0, h, h, h);
      g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(0.45, rgba(col, 0.22)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(0, 0, d, d);
      return { cv: cv, ax: Math.round(h), ay: Math.round(h) };
    });
  }
  /** Ground shadow for monsters (w = width factor of the character height). */
  function shadowImg(bucket, wf) {
    wf = Math.round((wf || 0.8) * 20) / 20;
    return cached('shd|' + bucket + '|' + wf, function () {
      var w = Math.max(4, Math.ceil(bucket * 1.1 * wf)), h = Math.max(2, Math.ceil(w * 0.3)), cv = mk(w, h), c = cv.getContext('2d');
      c.translate(w / 2, h / 2); c.scale(1, h / w);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2);
      g.addColorStop(0, 'rgba(18,8,36,0.5)'); g.addColorStop(0.55, 'rgba(18,8,36,0.3)'); g.addColorStop(1, 'rgba(18,8,36,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, w / 2, 0, TAU); c.fill();
      return { cv: cv, ax: Math.round(w / 2), ay: Math.round(h / 2) };
    });
  }

  // ═════════════════════════════ CHIBI KIT ═════════════════════════════
  /** Mirror helper: calls fn(s) with s = -1 (left) and +1 (right). */
  function both(fn) { fn(-1); fn(1); }
  // Anatomy (art units, feet at 0, facing right): head centre (1,-70) r 25×23, torso -51..-15, legs -21..-4.
  var HX = 1, HY = -70, HR = 25, HRY = 23;
  var SKIN = '#ffdcc4';
  function skinDark(s) { return mix(s, '#d8607a', 0.38); }

  function headSh(dx, dy, rx, ry) { return sh().E(HX + (dx || 0), HY + (dy || 0), rx || HR, ry || HRY); }
  function head(c, skin, o) {
    o = o || NOOPT;
    skin = skin || SKIN;
    if (o.neck !== 0) {               // soft chin shadow on the body
      c.save(); c.translate(HX + 2 + (o.dx || 0), HY + HRY - 1 + (o.dy || 0)); c.scale(1, 0.4);
      var ng = c.createRadialGradient(0, 0, 0, 0, 0, 17);
      ng.addColorStop(0, 'rgba(40,16,70,0.32)'); ng.addColorStop(1, 'rgba(40,16,70,0)');
      c.fillStyle = ng; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.fill(); c.restore();
    }
    var s = headSh(o.dx, o.dy, o.rx, o.ry);
    cel(c, s, skin, { dark: o.dark || skinDark(skin), off: o.off || 3.4, ox: 0.9, hl: 0.28, hx: 0.3, hy: 0.28, lt: 0.14 });
    return s;
  }
  /** Shadow cast by a hair/hat shape onto the face (clip to head). */
  function castShadow(c, clipS, s, col, dy, a) {
    c.save(); c.clip(clipS.p);
    c.translate(0.8, dy == null ? 3 : dy);
    c.globalAlpha = a == null ? 0.5 : a;
    c.fillStyle = col; c.fill(s.p, s.rule);
    c.restore();
  }
  function ear(c, skin, x, y) {
    var s = sh().E(x == null ? -23 : x, y == null ? -65 : y, 4.6, 6.2, -0.2);
    cel(c, s, skin || SKIN, { dark: skinDark(skin || SKIN), off: 1.6, hl: 0.2 });
    line(c, sh().M((x == null ? -23 : x) + 0.6, (y == null ? -65 : y) - 2.6).Q((x == null ? -23 : x) - 1.6, (y == null ? -65 : y), (x == null ? -23 : x) + 0.6, (y == null ? -65 : y) + 2.6), rgba(OUT, 0.55), 0.6);
  }

  /** Big chibi eyes. o: {iris, dx, dy, s (scale), style: 'norm'|'happy'|'closed'|'glow'|'half'|'wink'|'determined'|'sly', lash, glow} */
  function eyes(c, o) {
    o = o || NOOPT;
    var y = (o.cy != null ? o.cy : HY + 4) + (o.dy || 0), iris = o.iris || '#5a3418', sc = o.s || 1;
    var ecx = o.cx != null ? o.cx : HX, gap = o.gap || 1;
    var xs = [ecx - 9 * gap + (o.dx || 0), ecx + 11.5 * gap + (o.dx || 0)];
    var st = o.style || 'norm', i;
    for (i = 0; i < 2; i++) {
      var x = xs[i], rx = (i ? 4.5 : 5.0) * sc * (o.w || 1), ry = 6.3 * sc;
      var es = (st === 'wink' && i === 1) ? 'happy' : st;
      if (es === 'happy') {
        line(c, sh().M(x - rx, y + 1.5).Q(x, y - 5.5, x + rx, y + 1.5), OUT, 1.25);
        continue;
      }
      if (es === 'closed') {
        line(c, sh().M(x - rx, y - 0.5).Q(x, y + 3.2, x + rx, y - 0.5), OUT, 1.15);
        continue;
      }
      if (es === 'glow') {
        var gc = o.glow || '#ff4dff';
        var gs = sh().M(x - rx * 1.1, y + 0.5).Q(x, y - ry * 0.9, x + rx * 1.15, y - 1.5).Q(x, y + ry * 0.55, x - rx * 1.1, y + 0.5).Z();
        if (o.L) glowDot(o.L.F(), x, y - 0.5, rx * 2.6, gc, 0.55);
        flat(c, gs, lt(gc, 0.25), 0.7);
        c.fillStyle = '#ffffff'; c.fill(sh().E(x + 0.4, y - 0.8, rx * 0.42, ry * 0.18).p);
        continue;
      }
      var top = y - ry, cut = (es === 'half') ? ry * 0.75 : (es === 'determined' ? ry * 0.3 : (es === 'sly' ? ry * 0.55 : 0));
      // eye body
      c.save();
      if (cut) { c.beginPath(); c.rect(x - rx - 3, top + cut, rx * 2 + 6, ry * 2 + 4); c.clip(); }
      var eb = sh().E(x, y, rx, ry);
      c.fillStyle = OUT; c.fill(eb.p);
      var ir = sh().E(x, y + 0.5, rx - 0.95, ry - 1.05);
      var g = c.createLinearGradient(0, y - ry, 0, y + ry);
      g.addColorStop(0, dk(iris, 0.55)); g.addColorStop(0.5, iris); g.addColorStop(1, lt(iris, 0.55));
      c.fillStyle = g; c.fill(ir.p);
      c.fillStyle = dk(iris, 0.7); c.fill(sh().E(x + 0.3, y - 0.4, rx * 0.42, ry * 0.46).p);
      c.fillStyle = '#ffffff'; c.fill(sh().O(x - rx * 0.3, y - ry * 0.36, rx * 0.44).p);
      c.globalAlpha = 0.9; c.fill(sh().O(x + rx * 0.36, y + ry * 0.4, rx * 0.2).p); c.globalAlpha = 1;
      c.restore();
      // upper lash line
      var ly = top + cut;
      var lo = ly + (cut ? 0.2 : ry * 0.5), hi = ly + (cut ? -0.2 : ry * 0.2), pk = ly - (cut ? 0.5 : 1.3);
      // upper lid: outer corner wraps lower, inner corner sits higher → soft, friendly look
      var lash = i === 0 ? sh().M(x - rx - 1.0, lo).Q(x - rx * 0.1, pk, x + rx + 0.6, hi)
        : sh().M(x - rx - 0.6, hi).Q(x + rx * 0.1, pk, x + rx + 1.0, lo);
      line(c, lash, OUT, o.lash || 1.25);
      if (o.lashes) {
        if (i === 0) line(c, sh().M(x - rx - 0.4, lo - 1.2).L(x - rx - 3, lo - 2.8), OUT, 0.9);
        else line(c, sh().M(x + rx + 0.4, lo - 1.2).L(x + rx + 3, lo - 2.8), OUT, 0.9);
      }
    }
  }
  function blush(c, o) {
    o = o || NOOPT;
    var y = (o.cy != null ? o.cy : HY + 11) + (o.dy || 0), a = o.a == null ? 0.55 : o.a, col = o.col || '#ff6f96';
    var bcx = o.cx != null ? o.cx : HX, gap = o.gap || 1;
    var xs = [bcx - 15 * gap + (o.dx || 0), bcx + 19.5 * gap + (o.dx || 0)];
    for (var i = 0; i < 2; i++) {
      c.save(); c.translate(xs[i], y); c.scale(o.s || 1, (o.s || 1) * 0.55);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, 5.6);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 5.6, 0, TAU); c.fill();
      c.restore();
    }
  }
  /** Mouth styles: smile, open, grin, cat, o, flat, smirk, fang, frown, tooth */
  function mouth(c, kind, x, y, s) {
    x = x == null ? HX + 3.5 : x; y = y == null ? HY + 15 : y; s = s || 1;
    var ms;
    switch (kind) {
      case 'open':
        ms = sh().M(x - 3.6 * s, y - 1.2 * s).Q(x, y - 0.2 * s, x + 3.6 * s, y - 1.2 * s).Q(x + 3.2 * s, y + 4.6 * s, x, y + 4.6 * s).Q(x - 3.2 * s, y + 4.6 * s, x - 3.6 * s, y - 1.2 * s).Z();
        c.fillStyle = '#7a1c34'; c.fill(ms.p);
        c.save(); c.clip(ms.p); c.fillStyle = '#ff7c92'; c.fill(sh().E(x + 0.4 * s, y + 4 * s, 2.8 * s, 1.8 * s).p); c.restore();
        ink(c, ms, 0.7);
        break;
      case 'grin':
        ms = sh().M(x - 4.6 * s, y - 1.6 * s).Q(x, y - 0.4 * s, x + 4.6 * s, y - 1.8 * s).Q(x + 3.4 * s, y + 4.4 * s, x, y + 4.4 * s).Q(x - 3.4 * s, y + 4.2 * s, x - 4.6 * s, y - 1.6 * s).Z();
        c.fillStyle = '#7a1c34'; c.fill(ms.p);
        c.save(); c.clip(ms.p); c.fillStyle = '#ffffff'; c.fillRect(x - 6 * s, y - 2.5 * s, 12 * s, 2.4 * s);
        c.fillStyle = '#ff7c92'; c.fill(sh().E(x, y + 4 * s, 2.8 * s, 1.6 * s).p); c.restore();
        ink(c, ms, 0.7);
        break;
      case 'cat':
        line(c, sh().M(x - 3.8 * s, y - 0.6 * s).Q(x - 1.9 * s, y + 2.6 * s, x, y - 0.2 * s).Q(x + 1.9 * s, y + 2.6 * s, x + 3.8 * s, y - 0.6 * s), OUT, 0.8);
        break;
      case 'o':
        ms = sh().E(x, y + 0.6 * s, 1.9 * s, 2.3 * s);
        c.fillStyle = '#7a1c34'; c.fill(ms.p); ink(c, ms, 0.7);
        break;
      case 'flat':
        line(c, sh().M(x - 2.4 * s, y + 0.6 * s).L(x + 2.4 * s, y + 0.2 * s), OUT, 0.8);
        break;
      case 'smirk':
        line(c, sh().M(x - 3 * s, y + 0.6 * s).Q(x + 1 * s, y + 2.2 * s, x + 3.8 * s, y - 1.4 * s), OUT, 0.85);
        break;
      case 'frown':
        line(c, sh().M(x - 2.8 * s, y + 1.6 * s).Q(x, y - 0.8 * s, x + 2.8 * s, y + 1.6 * s), OUT, 0.8);
        break;
      case 'fang':
        line(c, sh().M(x - 3.6 * s, y - 0.4 * s).Q(x, y + 2.6 * s, x + 3.6 * s, y - 0.4 * s), OUT, 0.8);
        ms = sh().P([x - 2 * s, y + 0.9 * s, x - 0.6 * s, y + 1.4 * s, x - 1.3 * s, y + 3.6 * s]);
        flat(c, ms, '#ffffff', 0.45);
        break;
      default: // smile
        line(c, sh().M(x - 2.9 * s, y - 0.4 * s).Q(x, y + 2.7 * s, x + 2.9 * s, y - 0.4 * s), OUT, 0.85);
    }
  }
  /** Simple tunic torso. */
  function torsoSh(w0, w1, y0, y1) {
    w0 = w0 || 11; w1 = w1 || 15.5; y0 = y0 || -51; y1 = y1 || -15;
    return sh().M(-w0, y0).Q(0, y0 - 2, w0, y0).Q(w1 + 1, (y0 + y1) / 2, w1, y1 - 2.5).Q(w1, y1 + 0.5, w1 - 4, y1 + 0.5)
      .L(-w1 + 4, y1 + 0.5).Q(-w1, y1 + 0.5, -w1, y1 - 2.5).Q(-w1 - 1, (y0 + y1) / 2, -w0, y0).Z();
  }
  function legs(c, col, boot, o) {
    o = o || NOOPT;
    var y0 = o.y0 || -22;
    cel(c, sh().R(-10.5, y0, 8.5, -y0 - 3, 3), col, { off: 1.6, hl: 0.15 });
    cel(c, sh().R(2.5, y0, 8.5, -y0 - 3, 3), col, { off: 1.6, hl: 0.15 });
    if (boot) {
      cel(c, sh().M(-14, -1.5).Q(-14.5, -9, -7, -9.5).Q(-1.5, -9.5, -0.5, -4).Q(0, 0, -5, 0).L(-11, 0).Q(-14, 0, -14, -1.5).Z(), boot, { off: 1.8, hl: 0.35 });
      cel(c, sh().M(1.5, -1.5).Q(1, -9.5, 8, -9.8).Q(14, -9.6, 16.5, -3.5).Q(17, 0, 12, 0).L(5, 0).Q(1.5, 0, 1.5, -1.5).Z(), boot, { off: 1.8, hl: 0.35 });
    }
  }
  function arm(c, x1, y1, x2, y2, sleeve, hand, o) {
    o = o || NOOPT;
    var r = o.r || 4.4;
    cel(c, sh().K(x1, y1, x2, y2, r + 0.6, r - 0.2), sleeve, { off: 1.6, hl: 0.22 });
    if (o.cuff) cel(c, sh().K(x1 + (x2 - x1) * 0.78, y1 + (y2 - y1) * 0.78, x2, y2, r + 0.4, r + 0.2), o.cuff, { off: 1.2, hl: 0.3 });
    if (hand !== null) hand_(c, x2 + (o.hx || 0), y2 + (o.hy || 0), r * 0.98, hand || SKIN);
  }
  function hand_(c, x, y, r, col) {
    var s = sh().O(x, y, r || 4.3);
    cel(c, s, col || SKIN, { dark: skinDark(col || SKIN), off: 1.3, hl: 0.3 });
    return s;
  }
  function belt(c, y, col, buckle) {
    cel(c, sh().R(-16, y, 32, 4.6, 1.6), col || '#6b3d22', { off: 1, hl: 0.25 });
    if (buckle) cel(c, sh().R(2, y - 0.6, 6, 5.8, 1.2), buckle, { off: 1, hl: 0.6, dk: 0.4 });
  }
  /** Soft glowing orb (no outline glow on L.B). */
  function orb(c, L, x, y, r, col, core) {
    if (L) glowDot(L.B(), x, y, r * 2.6, col, 0.6);
    var s = sh().O(x, y, r);
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, core || '#ffffff'); g.addColorStop(0.4, lt(col, 0.35)); g.addColorStop(1, dk(col, 0.3));
    c.fillStyle = g; c.fill(s.p);
    shine(c, s, 0.85, { x: 0.32, y: 0.26, w: 0.22, h: 0.14 });
    ink(c, s, 0.9);
    return s;
  }
  function wood(c, s, col) { cel(c, s, col || '#a8693a', { off: 1.4, hl: 0.3, dk: 0.4 }); }
  function metal(c, s, col, o) {
    o = o || NOOPT;
    cel(c, s, col || '#b9c4d2', { off: o.off || 2, hl: 0.5, dk: 0.42, lt: 0.35 });
    shine(c, s, 0.65, o.sh || { x: 0.3, y: 0.25, w: 0.18, h: 0.1 });
  }
  function gold(c, s, o) {
    o = o || NOOPT;
    cel(c, s, o.col || '#ffc934', { off: o.off || 2, hl: 0.55, dark: '#c46a16', lt: 0.45 });
    if (o.shine !== 0) shine(c, s, 0.8, o.sh || { x: 0.3, y: 0.24, w: 0.2, h: 0.11 });
  }
  /** Little twinkle star on a layer (gallery-grade detail, no ink). */
  function twinkle(c, x, y, r, col) {
    glowDot(c, x, y, r * 1.6, col || '#ffffff', 0.5);
    sparkleShape(c, x, y, r, '#ffffff', 1);
  }

  // shoulders (just under the big head so arms never cross the chin)
  var SBX = -10, SBY = -42, SFX = 9, SFY = -42;
  /** Long robe / gown from y0 (shoulders) to the ground. */
  function robeSh(w0, w1, y0, y1) {
    y1 = y1 == null ? -3 : y1;
    return sh().M(-w0, y0).Q(1, y0 - 2.5, w0 + 1, y0).Q(w1 - 3, (y0 + y1) * 0.5, w1, y1 - 2).Q(w1 + 1, y1 + 1.5, w1 - 4, y1 + 2)
      .Q(1, y1 + 4.5, -w1 + 4, y1 + 2).Q(-w1 - 1, y1 + 1.5, -w1, y1 - 2).Q(-w1 + 3, (y0 + y1) * 0.5, -w0, y0).Z();
  }
  /** Hood behind the head (big rounded cowl). tip: [x,y] optional point. */
  function hoodBackSh(tip) {
    var s = sh().M(-21, -46).C(-32, -54, -34, -82, -22, -94);
    if (tip) s.Q(tip[0] + 10, tip[1] + 4, tip[0], tip[1]).Q(tip[0] + 18, tip[1] - 4, -6, -101);
    else s.Q(-12, -101, -2, -101);
    return s.C(12, -102, 31, -92, 30, -72).C(30, -60, 27, -52, 22, -46).Z();
  }
  /** Hood rim that frames the face (covers the top of the head). */
  function hoodFrontSh(lo) {
    lo = lo || -60;
    return sh().M(-25, lo + 2).C(-31, -86, -14, -102, 4, -101).C(21, -100, 33, -86, 28, lo - 1).Q(25.5, lo - 1, 23.5, lo - 5)
      .C(24.5, -80, 14, -89, 2, -89).C(-12, -89, -21.5, -79, -20.5, lo).Z();
  }
  function brows(c, o) {
    o = o || NOOPT;
    var y = (o.cy != null ? o.cy : HY - 7) + (o.dy || 0), dx = o.dx || 0, col = o.col || OUT, tilt = o.tilt || 0;
    if (o.bushy) {
      both(function (sd) {
        var x = sd < 0 ? HX - 9 + dx : HX + 11.5 + dx;
        var b = sh().M(x - 7, y + 1 + sd * tilt * -1).Q(x - 3, y - 4.5, x + 1, y - 3.5).Q(x + 6, y - 3, x + 7.5, y + 1.5 + sd * tilt).Q(x + 2, y, x - 7, y + 1 + sd * tilt * -1).Z();
        cel(c, b, col, { off: 1, hl: 0.4, dk: 0.25, lw: 0.8 });
      });
      return;
    }
    both(function (sd) {
      var x = sd < 0 ? HX - 9 + dx : HX + 11.5 + dx;
      var inner = sd < 0 ? x + 4 : x - 4, outer = sd < 0 ? x - 4.5 : x + 4.5;
      line(c, sh().M(outer, y).Q(x, y - 2.2, inner, y + tilt), col, 1.05);
    });
  }
  function mustache(c, x, y, col, w) {
    w = w || 1;
    both(function (sd) {
      var m = sh().M(x, y - 1).C(x + sd * 4 * w, y - 4, x + sd * 10 * w, y - 3, x + sd * 12.5 * w, y - 6.5).C(x + sd * 13.5 * w, y - 2, x + sd * 9 * w, y + 3.2, x + sd * 4 * w, y + 2.4).Q(x + sd * 1.5, y + 2, x, y + 1).Z();
      cel(c, m, col || '#6b4426', { off: 1.2, hl: 0.4 });
    });
  }
  /** Deterministic jagged/leafy outline: pushes a tuft outward between every pair of points (closed). */
  function shag(pts, amp, seed) {
    var n = pts.length >> 1, out = [], i, area = 0;
    for (i = 0; i < n; i++) { var j = (i + 1) % n; area += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; }
    var sg = area > 0 ? 1 : -1, r = seed || 1;
    for (i = 0; i < n; i++) {
      var x0 = pts[i * 2], y0 = pts[i * 2 + 1], x1 = pts[((i + 1) % n) * 2], y1 = pts[((i + 1) % n) * 2 + 1];
      var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1;
      r = (r * 9301 + 49297) % 233280;
      var a = amp * (0.6 + 0.6 * r / 233280);
      out.push(x0, y0, (x0 + x1) / 2 + dy / l * a * sg, (y0 + y1) / 2 - dx / l * a * sg);
    }
    return out;
  }
  /** Spoked wooden wheel. */
  function wheel(c, x, y, r, col, hub) {
    var ring = sh().O(x, y, r).O(x, y, r * 0.72).EO();
    cel(c, ring, col || '#8a5a32', { off: r * 0.12, hl: 0.3 });
    var sp = sh();
    for (var i = 0; i < 8; i++) { var a = TAU * i / 8; sp.M(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2).L(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); }
    line(c, sp, OUT, 2.2); line(c, sp, col || '#8a5a32', 1.1);
    cel(c, sh().O(x, y, r * 0.26), hub || '#c9d2dc', { off: 1, hl: 0.6 });
  }
  /** Teardrop flame (outlined) — base at (x,y), height h. */
  function flameArt(c, L, x, y, h, glow) {
    if (L && glow !== 0) glowDot(L.B(), x, y - h * 0.45, h * 0.95, '#ff8a1a', 0.7);
    var w = h * 0.42;
    var o1 = sh().M(x, y - h).C(x + w * 0.3, y - h * 0.7, x + w, y - h * 0.5, x + w, y - h * 0.18).C(x + w, y + h * 0.05, x + w * 0.5, y + h * 0.12, x, y + h * 0.12)
      .C(x - w * 0.5, y + h * 0.12, x - w, y + h * 0.05, x - w, y - h * 0.18).C(x - w, y - h * 0.42, x - w * 0.55, y - h * 0.5, x - w * 0.4, y - h * 0.75).Q(x - w * 0.1, y - h * 0.62, x, y - h).Z();
    cel(c, o1, '#ff6a1f', { off: h * 0.06, dark: '#d8301a', top: '#ffb43a', hl: 0.3 });
    var o2 = sh().M(x + w * 0.05, y - h * 0.62).C(x + w * 0.5, y - h * 0.4, x + w * 0.62, y - h * 0.2, x + w * 0.55, y - h * 0.05).C(x + w * 0.45, y + h * 0.06, x - w * 0.45, y + h * 0.06, x - w * 0.55, y - h * 0.05).C(x - w * 0.6, y - h * 0.25, x - w * 0.2, y - h * 0.38, x + w * 0.05, y - h * 0.62).Z();
    flat(c, o2, '#ffd23a', 0);
    flat(c, sh().E(x, y - h * 0.08, w * 0.3, h * 0.14), '#fff6c8', 0);
  }
  /** 5-point gold star decoration. */
  function starDeco(c, x, y, r, col) { cel(c, sh().St(x, y, 5, r, r * 0.45), col || '#ffd84a', { off: r * 0.2, dark: '#e08a1a', hl: 0.6, lw: 0.6 }); }

  // ═════════════════════════════ UNITS ═════════════════════════════
  var UNIT_BOX = [-60, -128, 62, 12];
  var UDEF = {}, UNIT_ORDER = [];
  function U(id, d) { d.id = id; d.box = d.box || UNIT_BOX; UDEF[id] = d; UNIT_ORDER.push(id); }

  // ── shared cat parts (복냥이, 타짜냥, …) ──
  function catEars(c, fur, inner, o) {
    o = o || NOOPT;
    var dy = o.dy || 0;
    var e1 = sh().M(-24, -66 + dy).Q(-27, -88 + dy, -20, -96 + dy).Q(-11, -89 + dy, -5, -84 + dy).Z();
    var e2 = sh().M(8, -85 + dy).Q(16, -92 + dy, 25, -96 + dy).Q(30, -86 + dy, 27, -66 + dy).Z();
    cel(c, e1, fur, { off: 2, dk: o.dk || 0.26 }); cel(c, e2, fur, { off: 2, dk: o.dk || 0.26 });
    flat(c, sh().M(-21, -73 + dy).Q(-22, -86 + dy, -19, -91 + dy).Q(-13, -87 + dy, -10, -84 + dy).Z(), inner || '#ffb0c4', 0);
    flat(c, sh().M(12, -84 + dy).Q(18, -89 + dy, 23, -91 + dy).Q(25, -84 + dy, 23, -72 + dy).Z(), inner || '#ffb0c4', 0);
  }
  function catHeadSh(dy) { dy = dy || 0; return sh().M(-27, -62 + dy).C(-28, -82 + dy, -14, -88 + dy, 1, -88 + dy).C(17, -88 + dy, 30, -82 + dy, 29, -62 + dy).C(28, -48 + dy, 16, -43 + dy, 1, -43 + dy).C(-14, -43 + dy, -26, -48 + dy, -27, -62 + dy).Z(); }
  function whiskers(c, dy, col) {
    dy = dy || 0; col = col || rgba(OUT, 0.75);
    line(c, sh().M(-16, -55 + dy).L(-29, -57 + dy), col, 0.55); line(c, sh().M(-16, -52 + dy).L(-28, -50 + dy), col, 0.55);
    line(c, sh().M(22, -56 + dy).L(35, -58 + dy), col, 0.55); line(c, sh().M(22, -53 + dy).L(34, -51 + dy), col, 0.55);
  }
  function catNose(c, x, y) {
    flat(c, sh().M(x - 2.2, y - 1.2).L(x + 2.2, y - 1.2).Q(x + 1, y + 1.6, x, y + 1.6).Q(x - 1, y + 1.6, x - 2.2, y - 1.2).Z(), '#ff8aa8', 0.5);
  }
  function snowflake(c, x, y, r, col, w) {
    var s = sh(), i, a;
    for (i = 0; i < 3; i++) {
      a = Math.PI * i / 3;
      s.M(x + Math.cos(a) * r, y + Math.sin(a) * r).L(x - Math.cos(a) * r, y - Math.sin(a) * r);
    }
    for (i = 0; i < 6; i++) {
      a = Math.PI * i / 3;
      var bx = x + Math.cos(a) * r * 0.58, by = y + Math.sin(a) * r * 0.58;
      s.M(bx + Math.cos(a + 0.9) * r * 0.3, by + Math.sin(a + 0.9) * r * 0.3).L(bx, by).L(bx + Math.cos(a - 0.9) * r * 0.3, by + Math.sin(a - 0.9) * r * 0.3);
    }
    line(c, s, OUT, (w || 1) * 2.1);
    line(c, s, col || '#e8fbff', (w || 1) * 1.05);
  }

  // ───── A-line: 사수 ─────
  U('archer', { r: 0, line: 'A', name: '꼬마 궁수', draw: function (c, L) {
    var G = '#5cc04f', GD = '#3f9a45', HAIR = '#8b5531', i;
    var qt = function () { return sh().T(-14, -43, -0.42); };
    for (i = 0; i < 3; i++) {
      var x = -3.4 + i * 3.4;
      line(c, qt().M(x, -20).L(x, -26), '#6b4426', 1.2);
      cel(c, qt().P([x, -25, x - 2.8, -30, x, -35.5, x + 2.8, -30]), i === 1 ? '#ffffff' : '#ff6464', { off: 0.8, hl: 0.3 });
    }
    cel(c, qt().R(-5.5, -21, 11, 26, 4), '#94592f', { off: 2 });
    cel(c, qt().R(-6.4, -22.6, 12.8, 4.4, 2), '#6e3d1f', { off: 0.8, hl: 0.3 });
    arm(c, SBX, SBY, -16.5, -27, G);
    legs(c, '#835232', '#5a3620');
    cel(c, torsoSh(), G);
    belt(c, -28, '#6b3d22', '#ffd34a');
    var hb = sh().M(-20, -47).C(-31, -54, -35, -80, -24, -93).Q(-31, -101, -43, -104).Q(-25, -111, -8, -100).C(10, -103, 30, -92, 29, -72).C(29, -60, 27, -52, 22, -47).Z();
    cel(c, hb, GD, { off: 3 });
    var cp = sh().M(-17, -53).Q(1, -58, 19, -53).L(21, -41).Q(16, -36, 11, -40).Q(6, -35, 1, -39).Q(-4, -35, -9, -39).Q(-14, -35, -19, -40).Z();
    cel(c, cp, G, { off: 2.4 });
    var hs = head(c);
    var hair = sh().M(-20, -68).Q(-19, -84, -3, -88).Q(14, -89, 23, -73).Q(18, -76, 15, -70).Q(11, -77, 6, -71).Q(2, -78, -3, -71).Q(-8, -78, -12, -69).Q(-16, -74, -20, -68).Z();
    castShadow(c, hs, hair, skinDark(SKIN), 2.6, 0.45);
    cel(c, hair, HAIR, { off: 2 });
    eyes(c, { iris: '#3f8a2c' });
    blush(c);
    mouth(c, 'smile');
    var hf = sh().M(-25, -58).C(-30, -86, -14, -101, 4, -100).C(21, -99, 32, -86, 28, -61).Q(25.5, -61, 23.5, -65).C(24.5, -80, 14, -89, 2, -89).C(-12, -89, -21.5, -79, -20.5, -60).Z();
    cel(c, hf, G, { off: 2.4 });
    line(c, sh().M(18.5, -64).L(19, 0), '#f6efdc', 0.75);
    var bow = sh().M(17.5, -66).Q(44, -32, 17.5, 2).Q(36.5, -32, 17.5, -66).Z();
    wood(c, bow, '#bf7a3e');
    cel(c, sh().O(17.5, -66, 2.4), '#7a4a26', { off: 0.8 });
    cel(c, sh().O(17.5, 2, 2.4), '#7a4a26', { off: 0.8 });
    cel(c, sh().R(27.6, -37.5, 5.6, 10, 1.8), '#6b3d22', { off: 1, hl: 0.3 });
    arm(c, SFX, SFY, 27, -31, G);
  } });

  // ───── B-line: 폭발 ─────
  U('bomber', { r: 0, line: 'B', name: '폭탄병',
    fx: [{ x: 35, y: -58, s: 10, c: '#ffcf40', sp: 9 }],
    draw: function (c, L) {
      var SUIT = '#e8893a', HEL = '#98a6b4';
      arm(c, SBX, SBY, -17, -27, SUIT);
      legs(c, '#7d4a28', '#4a2c1a');
      cel(c, torsoSh(11, 16), SUIT);
      cel(c, sh().M(-6, -51).L(6, -51).L(4, -16).L(-4, -16).Z(), '#f6d9a8', { off: 1.2, hl: 0.2 });   // front placket
      belt(c, -28, '#5a3420', '#c9d2dc');
      cel(c, sh().O(-11, -23, 4.6), '#2b2738', { off: 1.4, hl: 0.5 });   // spare bomb on belt
      var hs = head(c);
      ear(c, SKIN, -23, -64);
      var hair = sh().M(-19, -70).Q(-14, -80, 0, -81).Q(14, -81, 22, -70).Q(16, -73, 12, -68).Q(8, -74, 3, -69).Q(-3, -74, -8, -68).Q(-13, -73, -19, -70).Z();
      cel(c, hair, '#5b3a26', { off: 1.6 });
      castShadow(c, hs, sh().M(-30, -80).L(32, -80).L(32, -74).Q(1, -66, -30, -74).Z(), skinDark(SKIN), 1.5, 0.35);
      eyes(c, { iris: '#7a4a1e', style: 'determined' });
      blush(c);
      flat(c, sh().E(-14, -55, 3.2, 1.8, 0.2), rgba('#5a4a5a', 0.35), 0);     // soot smudge
      mouth(c, 'grin');
      // tin helmet
      var hel = sh().M(-28, -76).C(-28, -100, -12, -106, 2, -106).C(18, -106, 31, -98, 30, -76).Q(1, -82, -28, -76).Z();
      metal(c, hel, HEL);
      var rim = sh().M(-32, -77).Q(1, -86, 34, -77).Q(35, -72, 31, -71.5).Q(1, -79, -29, -71.5).Q(-33, -72, -32, -77).Z();
      metal(c, rim, mix(HEL, '#5d6b7d', 0.3), { off: 1 });
      cel(c, sh().O(1, -98, 2), '#e8eef5', { off: 0.6, hl: 0.8 });
      // goggles strapped on the helmet
      cel(c, sh().R(-14, -90, 30, 4, 2), '#5a3a26', { off: 0.8, hl: 0.2 });
      cel(c, sh().O(-6, -88, 4.6), '#3a2a24', { off: 1 });
      cel(c, sh().O(9, -88, 4.6), '#3a2a24', { off: 1 });
      flat(c, sh().O(-6, -88, 3), '#ffe066', 0); flat(c, sh().O(9, -88, 3), '#ffe066', 0);
      shine(c, sh().O(-6, -88, 3), 0.9); shine(c, sh().O(9, -88, 3), 0.9);
      // bomb raised in front hand
      var bomb = sh().O(26, -36, 12);
      cel(c, bomb, '#2f2a44', { off: 3.2, hl: 0.55, lt: 0.25, rim: '#6a5a9a' });
      shine(c, bomb, 0.9, { x: 0.3, y: 0.24, w: 0.17, h: 0.1 });
      cel(c, sh().T(32, -46, 0.7).R(-3.6, -3.2, 7.2, 6.4, 1.6), '#8a93a3', { off: 1, hl: 0.5 });
      line(c, sh().M(34, -48.5).Q(38, -55, 35, -58), OUT, 2.2);
      line(c, sh().M(34, -48.5).Q(38, -55, 35, -58), '#d9b07a', 1);
      var F = L.F();
      glowDot(F, 35, -58, 8, '#ffb020', 0.9);
      sparkleShape(F, 35, -58, 4.6, '#fff2a0', 1);
      arm(c, SFX, SFY, 19, -32, SUIT, SKIN, { hx: 1 });
    } });

  // ───── C-line: 냉기 ─────
  U('frost', { r: 0, line: 'C', name: '눈꽃요정', hover: 1,
    fx: [{ x: 33, y: -63, s: 9, c: '#bff4ff', sp: 5 }],
    parts: [{ z: -1, pv: [-5, -50], box: [-44, -96, 0, -28], noOutline: true, anim: 'flap', draw: function (c) {
      var w1 = sh().M(-4, -52).C(-14, -76, -34, -92, -41, -84).C(-46, -76, -28, -60, -4, -52).Z();
      var w2 = sh().M(-4, -49).C(-20, -50, -34, -42, -32, -34).C(-29, -27, -16, -36, -4, -49).Z();
      [w1, w2].forEach(function (w) {
        var g = c.createLinearGradient(-40, -90, -4, -50);
        g.addColorStop(0, 'rgba(240,253,255,0.97)'); g.addColorStop(0.5, 'rgba(150,226,255,0.88)'); g.addColorStop(1, 'rgba(90,190,255,0.8)');
        c.fillStyle = g; c.fill(w.p);
        line(c, w, '#2a6aa8', 1.3);
      });
      line(c, sh().M(-6, -53).Q(-22, -70, -36, -83), 'rgba(255,255,255,0.85)', 0.7);
      line(c, sh().M(-6, -50).Q(-18, -46, -29, -38), 'rgba(255,255,255,0.85)', 0.7);
      sparkleShape(c, -33, -79, 3, '#ffffff', 0.95);
    } }],
    draw: function (c, L) {
      var DR = '#bfeeff', HAIR = '#9fe0ff';
      // hair back
      var hb = sh().M(-24, -76).C(-30, -60, -26, -48, -18, -44).Q(-6, -48, 0, -46).Q(12, -48, 22, -44).C(30, -50, 30, -66, 26, -78).Z();
      cel(c, hb, dk(HAIR, 0.12), { off: 2.5 });
      arm(c, SBX + 1, SBY, -15, -29, DR, SKIN, { r: 3.8 });
      // dangling legs
      cel(c, sh().K(-5, -22, -8, -8, 3.4, 3), SKIN, { dark: skinDark(SKIN), off: 1.2, hl: 0.2 });
      cel(c, sh().K(5, -22, 7, -9, 3.4, 3), SKIN, { dark: skinDark(SKIN), off: 1.2, hl: 0.2 });
      cel(c, sh().E(-8.5, -6, 4.6, 3.4, -0.3), '#ffffff', { off: 1, dk: 0.25 });
      cel(c, sh().E(8, -6.5, 4.8, 3.4, 0.25), '#ffffff', { off: 1, dk: 0.25 });
      // petal dress
      var dr = sh().M(-9, -51).Q(1, -54, 11, -51).Q(15, -38, 19, -24).Q(15, -19, 11, -23).Q(8, -16, 3, -21).Q(-1, -15, -5, -21).Q(-10, -16, -12, -23).Q(-17, -19, -18, -25).Q(-13, -38, -9, -51).Z();
      cel(c, dr, DR, { off: 2.6, dark: '#79c6ea' });
      line(c, sh().M(-7, -40).Q(1, -37, 11, -40), rgba('#ffffff', 0.9), 0.8);
      snowflake(c, 2, -33, 3.6, '#ffffff', 0.7);
      var hs = head(c, SKIN, { rx: 24, ry: 22.5 });
      // hair front: soft bob with bangs
      var hf = sh().M(-26, -58).C(-29, -82, -14, -94, 2, -94).C(20, -94, 31, -82, 27, -58).Q(24, -66, 22, -70).Q(19, -77, 13, -78).Q(10, -71, 4, -70).Q(4, -77, -1, -80).Q(-6, -71, -12, -71).Q(-12, -77, -15, -79).Q(-21, -72, -22, -62).Z();
      castShadow(c, hs, hf, skinDark(SKIN), 2.4, 0.4);
      cel(c, hf, HAIR, { off: 2.6, dark: '#56b2e0', hl: 0.55 });
      line(c, sh().M(-14, -88).Q(-4, -92, 6, -90), rgba('#ffffff', 0.8), 0.9);
      // antennae curls
      line(c, sh().M(-4, -93).Q(-8, -104, -14, -106), OUT, 1.2);
      line(c, sh().M(6, -93).Q(10, -104, 17, -105), OUT, 1.2);
      cel(c, sh().O(-14.5, -106, 3), '#ffffff', { off: 0.8, dk: 0.25 });
      cel(c, sh().O(17.5, -105, 3), '#ffffff', { off: 0.8, dk: 0.25 });
      eyes(c, { iris: '#2f9fe0', lashes: 1 });
      blush(c, { a: 0.6 });
      mouth(c, 'o', HX + 3.5, HY + 15, 0.9);
      snowflake(c, 20, -82, 4.4, '#ffffff', 0.8);
      // snowflake wand
      line(c, sh().M(23, -32).L(32, -58), OUT, 2.2);
      line(c, sh().M(23, -32).L(32, -58), '#dff6ff', 1);
      glowDot(L.B(), 33, -63, 12, '#8fe4ff', 0.75);
      snowflake(c, 33, -63, 7, '#ffffff', 1);
      arm(c, SFX - 1, SFY, 22, -33, DR, SKIN, { r: 3.8 });
    } });

  U('witch', { r: 1, line: 'C', name: '서리마녀', box: [-60, -136, 64, 12],
    fx: [{ x: 27, y: -36, s: 9, c: '#bff4ff', sp: 4 }],
    draw: function (c, L) {
      var HAT = '#2f62c9', DRESS = '#27407e', HAIR = '#3b3f8f';
      // long hair behind
      var hb = sh().M(-24, -78).C(-34, -58, -30, -34, -22, -26).Q(-14, -30, -10, -34).Q(-4, -40, 2, -44).Q(14, -44, 24, -46).C(30, -58, 30, -70, 25, -80).Z();
      cel(c, hb, HAIR, { off: 3, hl: 0.3 });
      arm(c, SBX, SBY, -16, -27, DRESS, SKIN, { cuff: '#bfeeff' });
      legs(c, '#1c2448', '#1c2448', { y0: -14 });
      var dr = sh().M(-10, -51).Q(1, -54, 12, -51).Q(16, -32, 22, -9).Q(12, -5, 1, -6.5).Q(-10, -5, -21, -9).Q(-15, -32, -10, -51).Z();
      cel(c, dr, DRESS, { off: 3, lt: 0.25 });
      line(c, sh().M(-19.5, -12).Q(1, -8, 20.5, -12), '#9fe3ff', 1.2);
      cel(c, sh().M(-13, -52).Q(1, -48, 15, -52).L(17, -44).Q(1, -38, -15, -44).Z(), '#9fe3ff', { off: 1.6, hl: 0.4 });   // capelet
      cel(c, sh().P([1, -46, 4, -42, 1, -38, -2, -42]), '#ffffff', { off: 0.6, hl: 0.6 });
      var hs = head(c);
      var hf = sh().M(-26, -60).C(-28, -80, -14, -90, 2, -90).C(18, -90, 30, -80, 27, -60).Q(23, -68, 20, -74).Q(14, -70, 9, -74).Q(6, -68, 1, -74).Q(-5, -69, -10, -74).Q(-14, -68, -20, -70).Q(-23, -66, -26, -60).Z();
      castShadow(c, hs, hf, skinDark(SKIN), 2.4, 0.45);
      cel(c, hf, HAIR, { off: 2.4, hl: 0.4 });
      eyes(c, { iris: '#38a0ff', style: 'sly', lashes: 1 });
      blush(c, { a: 0.45 });
      mouth(c, 'smirk');
      // witch hat
      var brim = sh().E(2, -88, 36, 8.5, -0.06);
      cel(c, brim, HAT, { off: 2.4, lt: 0.3 });
      var cone = sh().M(-17, -91).C(-14, -106, -10, -114, -14, -122).Q(-20, -128, -30, -128).Q(-12, -136, -2, -124).C(6, -112, 12, -100, 20, -92).Q(1, -86, -17, -91).Z();
      cel(c, cone, HAT, { off: 3.2, lt: 0.3 });
      var band = sh().M(-17.5, -93).Q(1, -88, 20, -94).L(17.5, -100).Q(1, -95, -15.5, -99.5).Z();
      cel(c, band, '#9fe3ff', { off: 1, hl: 0.4 });
      snowflake(c, 6, -96.5, 4.6, '#ffffff', 0.75);
      // ice orb in front hand
      orb(c, L, 27, -36, 8.6, '#5fd0ff', '#ffffff');
      snowflake(c, 27, -36, 4.2, '#ffffff', 0.6);
      arm(c, SFX, SFY, 20, -30, DRESS, SKIN, { cuff: '#bfeeff' });
    } });

  // ───── E-line: 행운 ─────
  U('luckycat', { r: 0, line: 'E', name: '복냥이',
    fx: [{ x: 4, y: -43, s: 8, c: '#fff2a0', sp: 3 }],
    draw: function (c, L) {
      var FUR = '#fffaf3', i;
      // curled tail
      var tail = sh().M(-14, -10).C(-30, -10, -36, -26, -30, -36).C(-26, -42, -20, -38, -23, -33).C(-27, -26, -22, -18, -12, -18).Z();
      cel(c, tail, FUR, { off: 2, dk: 0.22 });
      flat(c, sh().M(-30, -36).C(-26, -42, -20, -38, -23, -33).Q(-27, -34, -30, -36).Z(), '#f29a45', 0.6);
      // raised paw (back arm, beckoning)
      cel(c, sh().K(-15, -44, -33, -62, 6, 5.4), FUR, { off: 2, dk: 0.22 });
      var paw = sh().O(-35, -68, 7);
      cel(c, paw, FUR, { off: 1.8, dk: 0.22 });
      flat(c, sh().E(-35, -66.5, 2.8, 2.3, 0), '#ffa3bb', 0);
      for (i = 0; i < 3; i++) flat(c, sh().O(-39.5 + i * 4.5, -72.5, 1.35), '#ffa3bb', 0);
      // body
      var body = sh().M(-17, -48).C(-24, -34, -24, -10, -14, -4).Q(1, 1, 16, -4).C(26, -10, 26, -34, 19, -48).Z();
      cel(c, body, FUR, { off: 3.4, dk: 0.24 });
      flat(c, sh().E(1, -22, 11, 12), rgba('#ffe9d6', 0.7), 0);
      cel(c, sh().E(-9, -3, 7, 4), FUR, { off: 1.2, dk: 0.22 });
      cel(c, sh().E(11, -3, 7.5, 4), FUR, { off: 1.2, dk: 0.22 });
      // koban coin held to the belly
      var kb = sh().E(7, -24, 8.5, 11.5, 0.12);
      gold(c, kb);
      line(c, sh().M(3.5, -30).L(10.5, -29).M(3, -24).L(11, -23).M(2.5, -18).L(10, -17), rgba('#a8560c', 0.9), 0.7);
      cel(c, sh().O(15, -24, 5), FUR, { off: 1.4, dk: 0.22 });   // front paw over coin
      // head
      catEars(c, FUR, '#ffb0c4', { dk: 0.22 });
      var hd = catHeadSh();
      cel(c, hd, FUR, { off: 3.2, dk: 0.2, hl: 0.35 });
      // calico patches (clipped to head)
      c.save(); c.clip(hd.p);
      flat(c, sh().M(-30, -86).Q(-10, -90, -8, -76).Q(-14, -66, -30, -68).Z(), '#f39a45', 0);
      flat(c, sh().E(20, -84, 8, 6, 0.3), '#3a2d3a', 0);
      c.restore();
      ink(c, hd);
      // face
      eyes(c, { style: 'happy', dy: 6 });
      blush(c, { dy: 5, a: 0.7 });
      catNose(c, 4, -57);
      mouth(c, 'cat', 4, -54.5, 1);
      whiskers(c, 1);
      // red collar + gold bell
      cel(c, sh().M(-18, -48).Q(1, -40, 21, -48).L(21, -43).Q(1, -35, -18, -43).Z(), '#e53140', { off: 1.4, hl: 0.4 });
      var bell = sh().O(3, -40, 5.2);
      gold(c, bell);
      line(c, sh().M(-1.5, -40).L(7.5, -40), '#a0520a', 0.6);
      flat(c, sh().O(3, -37.6, 1), '#7a3a08', 0);
    } });

  // ── fallback / codex placeholder: hooded shadow with a glowing question mark (not in UNIT_IDS) ──
  UDEF.mystery = { id: 'mystery', r: 0, line: '?', name: '???', box: UNIT_BOX, draw: function (c, L) {
    var P = '#4a3f6e';
    var cl = sh().M(-20, -50).C(-30, -36, -28, -10, -24, -2).Q(1, 3, 26, -2).C(30, -10, 32, -36, 22, -50).Z();
    cel(c, cl, P, { off: 3, dark: '#2a2346' });
    var hd = sh().M(-26, -52).C(-32, -86, -12, -102, 2, -102).C(18, -102, 34, -86, 28, -52).Q(1, -42, -26, -52).Z();
    cel(c, hd, P, { off: 3, dark: '#2a2346' });
    var face = sh().E(2, -66, 17, 15);
    flat(c, face, '#16102a', 0.6);
    glowDot(L.F(), 2, -66, 22, '#b9a2ff', 0.35);
    questionMark(c, 2, -70, 0.9, '#e6dcff');
  } };

  // ───── A-line (cont.) ─────
  U('crossbow', { r: 1, line: 'A', name: '석궁 사수', box: [-60, -124, 66, 12], draw: function (c, L) {
    var TAB = '#2f6fd6', MAIL = '#a3aec0', STEEL = '#c9d2de', GLOVE = '#8a5a3a', i, j;
    arm(c, SBX, SBY, -17, -27, MAIL, GLOVE);
    legs(c, '#4a4f66', '#5a3620');
    var ts = torsoSh(11.5, 16);
    cel(c, ts, MAIL, { dk: 0.4 });
    c.save(); c.clip(ts.p);
    for (j = 0; j < 9; j++) for (i = 0; i < 9; i++) line(c, sh().A(-16 + i * 4 + (j % 2) * 2, -50 + j * 4, 1.6, 0.2, Math.PI - 0.2), rgba(OUT, 0.28), 0.45);
    c.restore();
    var tb = sh().M(-11, -50).Q(1, -52.5, 13, -50).L(14, -16).Q(1, -11, -12, -16).Z();
    cel(c, tb, TAB, { off: 2.6 });
    line(c, sh().M(-9, -47).L(-10, -17.5).M(11, -47).L(12, -17.5), '#ffd34a', 0.9);
    gold(c, sh().P([-5, -33, 1, -40, 7, -33, 7, -29, 1, -35, -5, -29]), { off: 1 });
    belt(c, -25, '#6b3d22', '#ffd34a');
    var hs = head(c);
    ear(c, SKIN, -23, -64);
    var hair = sh().M(-22, -73).Q(-14, -69, -10, -75).Q(-4, -69, 2, -76).Q(8, -69, 14, -76).Q(20, -70, 25, -73).L(25, -82).L(-22, -82).Z();
    cel(c, hair, '#a8683a', { off: 1.4 });
    castShadow(c, hs, sh().M(-30, -84).L(32, -84).L(32, -76).Q(1, -70, -30, -76).Z(), skinDark(SKIN), 2, 0.4);
    eyes(c, { iris: '#4a78b8', style: 'determined' });
    blush(c, { a: 0.45 });
    mouth(c, 'flat');
    var dome = sh().M(-23, -78).C(-24, -98, -8, -106, 2, -106).C(14, -106, 28, -98, 27, -78).Q(2, -84, -23, -78).Z();
    metal(c, dome, STEEL);
    line(c, sh().M(2, -105).Q(4, -93, 3, -82), rgba(OUT, 0.5), 0.8);
    var brim = sh().M(-36, -76).Q(2, -89, 40, -76).Q(42, -71, 37, -70).Q(2, -80, -32, -70).Q(-38, -71, -36, -76).Z();
    metal(c, brim, mix(STEEL, '#7d8899', 0.35), { off: 1.2 });
    for (i = 0; i < 5; i++) flat(c, sh().O(-16 + i * 9, -82.5 + Math.abs(i - 2) * 0.6, 1.1), '#eef3f8', 0.5);
    // crossbow (horizontal, aimed right)
    var stock = sh().M(-2, -33).L(38, -33).Q(40, -33, 40, -30).L(40, -28).L(16, -28).Q(10, -22, 2, -23).Q(-3, -24, -3, -28).Z();
    wood(c, stock, '#a8642e');
    line(c, sh().M(34, -50).L(24, -31).L(34, -12), '#f2ecd8', 0.7);
    var prod = sh().M(33, -52).Q(43, -31, 33, -10).Q(38.5, -31, 33, -52).Z();
    metal(c, prod, '#6a7488', { off: 1 });
    cel(c, sh().R(35, -34.6, 5, 7.6, 1.6), '#4a5060', { off: 0.8, hl: 0.4 });
    line(c, sh().M(12, -35).L(45, -35), OUT, 2.4);
    line(c, sh().M(12, -35).L(45, -35), '#e8d2a0', 1.1);
    metal(c, sh().P([44, -38, 51, -35, 44, -32]), '#dfe6ee', { off: 0.6 });
    flat(c, sh().P([11, -35, 15, -38.5, 17, -35, 15, -31.5]), '#ff5a5a', 0.6);
    arm(c, SFX, SFY, 15, -26, MAIL, GLOVE);
  } });

  U('sniper', { r: 2, line: 'A', name: '저격수', box: [-58, -132, 60, 12],
    fx: [{ x: 29.8, y: -55, s: 15, c: '#ffffff', sp: 2.6 }],
    draw: function (c, L) {
      var G1 = '#62803c', G2 = '#86a04a', G3 = '#3e5a2a', i;
      var capePts = shag([-14, -52, -26, -46, -32, -30, -33, -12, -28, 0, -14, -1, 0, -12, 8, -30, 4, -48], 5, 7);
      var cape = sh().P(capePts);
      cel(c, cape, G3, { off: 3, hl: 0.2 });
      c.save(); c.clip(cape.p);
      for (i = 0; i < 9; i++) flat(c, sh().P(shag([0, -6, 6, 0, 0, 6, -6, 0].map(function (v, k) { return v + (k % 2 ? -44 + (i % 3) * 15 : -26 + Math.floor(i / 3) * 9); }), 2.5, i + 3)), i % 2 ? G1 : G2, 0);
      c.restore();
      arm(c, SBX, SBY, -15, -30, G1, '#5a4030');
      legs(c, G3, '#3a2a1e');
      var ts = torsoSh(11, 15.5);
      cel(c, ts, G1, { off: 2.4 });
      c.save(); c.clip(ts.p);
      [[-8, -44, 6, 4], [6, -30, 7, 4], [-6, -22, 6, 3.5], [8, -46, 4, 3]].forEach(function (p) { flat(c, sh().E(p[0], p[1], p[2], p[3], 0.4), G3, 0); });
      c.restore();
      belt(c, -26, '#4a3a26', '#8a8f6a');
      var hb = sh().P(shag([-22, -46, -31, -58, -33, -76, -26, -92, -12, -102, 4, -104, 20, -98, 30, -84, 31, -66, 26, -50], 4.5, 11));
      cel(c, hb, G3, { off: 3 });
      var hs = head(c);
      var hair = sh().M(-20, -70).Q(-16, -82, -2, -85).Q(14, -86, 22, -72).Q(16, -74, 12, -69).Q(7, -75, 2, -70).Q(-4, -75, -8, -69).Q(-14, -74, -20, -70).Z();
      cel(c, hair, '#5a3a22', { off: 1.6 });
      eyes(c, { iris: '#d98a1a', style: 'determined' });
      c.save(); c.clip(hs.p);
      var mask = sh().M(-28, -61).Q(2, -54, 32, -62).L(32, -40).L(-28, -40).Z();
      cel(c, mask, '#4f5f32', { off: 2, hl: 0.25 });
      c.restore();
      line(c, sh().M(-24, -59.5).Q(2, -53.2, 28, -60.5), OUT, 0.9);
      var hf = hoodFrontSh(-60);
      cel(c, hf, G1, { off: 2.4 });
      for (i = 0; i < 9; i++) {
        var a = Math.PI * (1.08 + i * 0.105), lx = 2 + Math.cos(a) * 28, ly = -76 + Math.sin(a) * 26;
        cel(c, sh().T(lx, ly, a + Math.PI / 2).E(0, -2, 3, 6), i % 2 ? G2 : G3, { off: 1, hl: 0.25, lw: 0.7 });
      }
      // long rifle held upright-diagonal (port arms): long barrel rises past the head
      var R = function () { return sh().T(4, -26, -1.0); };
      wood(c, R().M(-26, -2).L(-8, -3.4).L(0, -2.4).L(0, 4.4).L(-10, 5.4).L(-24, 9.6).Q(-30, 8.6, -29, 3).Z(), '#9a5a2c');
      metal(c, R().R(-2, -6, 22, 9.5, 2.2), '#4a5262', { off: 1 });
      metal(c, R().R(18, -3.6, 46, 4.6, 1.6), '#7a8496', { off: 0.8 });
      metal(c, R().R(62, -5.2, 8, 7.6, 1.4), '#4a5262', { off: 0.8 });
      metal(c, R().R(4, -9.5, 3, 4.5, 0.8), '#2a2e38', { off: 0.5 });
      metal(c, R().R(17, -9.5, 3, 4.5, 0.8), '#2a2e38', { off: 0.5 });
      metal(c, R().R(-2, -15.5, 29, 7, 3.4), '#30343f', { off: 1 });
      flat(c, R().E(27.5, -12, 2.2, 3.6), '#8ff0ff', 0.6);
      cel(c, R().R(4, 3.5, 6, 6, 1.5), '#30343f', { off: 0.6, hl: 0.3 });
      arm(c, SBX + 1, SBY + 1, 7, -28, G1, '#5a4030');
      arm(c, SFX, SFY, 16, -44, G1, '#5a4030');
    } });

  U('windarcher', { r: 3, line: 'A', name: '바람의 궁수', box: [-66, -124, 68, 14],
    fx: [{ x: 19, y: -74, s: 9, c: '#c8fff0', sp: 4 }, { x: 19, y: 8, s: 8, c: '#c8fff0', sp: 5 }, { x: 44, y: -32, s: 7, c: '#ffffff', sp: 6 }],
    parts: [{ z: -1, pv: [-2, -46], box: [-66, -54, 12, 4], anim: 'cape', draw: function (c) {
      var cape = sh().M(-11, -48).C(-30, -47, -46, -34, -58, -12).Q(-52, -12, -50, -7).Q(-44, -12, -40, -3).Q(-35, -8, -29, 0).C(-18, -6, -4, -20, 8, -46).Z();
      cel(c, cape, '#1fa868', { off: 4, dark: '#0f6a4a', lt: 0.3 });
      var lin = sh().M(-58, -12).Q(-52, -12, -50, -7).Q(-44, -12, -40, -3).Q(-35, -8, -29, 0).Q(-30, -8, -38, -10).Q(-46, -16, -58, -12).Z();
      flat(c, lin, '#9ff0c4', 0.6);
      line(c, sh().M(-16, -44).Q(-34, -34, -44, -14), rgba('#ffffff', 0.35), 0.9);
    } }],
    draw: function (c, L) {
      var HAIR = '#f6e7a6', TUN = '#ecfff4', TR = '#22b070';
      var hb = sh().M(-20, -86).C(-34, -90, -44, -80, -48, -66).C(-52, -54, -50, -42, -58, -30).C(-46, -34, -40, -46, -40, -56).C(-38, -50, -34, -46, -30, -46).C(-34, -56, -30, -66, -22, -72).Z();
      cel(c, hb, HAIR, { off: 3, dark: '#d6a85a' });
      line(c, sh().M(-28, -80).C(-38, -76, -44, -62, -48, -44), rgba('#ffffff', 0.7), 0.8);
      gold(c, sh().T(-28, -80, -0.7).R(-3.5, -4.5, 7, 9, 2.4), { off: 0.6, shine: 0 });
      cel(c, sh().M(25, -70).Q(35, -78, 43, -92).Q(37, -76, 27, -62).Z(), SKIN, { dark: skinDark(SKIN), off: 1.4 });
      arm(c, SBX, SBY, -17, -27, TUN, SKIN, { cuff: TR });
      legs(c, '#d9bf8f', '#2f7a52');
      cel(c, sh().R(-11, -15, 9, 10, 3), '#2f7a52', { off: 1.2 });
      cel(c, sh().R(3, -15, 9, 10, 3), '#2f7a52', { off: 1.2 });
      var ts = torsoSh(11, 16, -51, -12);
      cel(c, ts, TUN, { dk: 0.25 });
      cel(c, sh().M(-16, -14).L(-10, -26).L(1, -16).L(11, -26).L(17, -14).Q(1, -9, -16, -14).Z(), TR, { off: 1.6 });
      belt(c, -29, '#7a4a26', '#ffd34a');
      line(c, sh().M(-5, -50).L(4, -38).L(13, -50), TR, 1.2);
      var hs = head(c);
      cel(c, sh().M(-22, -68).Q(-36, -74, -47, -90).Q(-36, -84, -24, -59).Z(), SKIN, { dark: skinDark(SKIN), off: 1.4 });
      var hf = sh().M(-26, -58).C(-30, -84, -14, -95, 2, -95).C(20, -95, 32, -82, 27, -60).Q(24, -70, 18, -76).Q(10, -70, 2, -73).Q(8, -78, 10, -82).Q(-2, -76, -10, -72).Q(-14, -68, -18, -62).Q(-22, -62, -26, -58).Z();
      castShadow(c, hs, hf, skinDark(SKIN), 2.6, 0.4);
      cel(c, hf, HAIR, { off: 2.6, dark: '#d6a85a', hl: 0.55 });
      line(c, sh().M(-16, -88).Q(-2, -93, 12, -90), rgba('#ffffff', 0.85), 0.9);
      gold(c, sh().M(-24, -80).Q(2, -90, 28, -80).L(28, -77).Q(2, -87, -24, -77).Z(), { off: 0.8, shine: 0 });
      cel(c, sh().P([3, -88, 6, -84, 3, -80, 0, -84]), '#3affa8', { off: 0.8, hl: 0.8 });
      eyes(c, { iris: '#1fbf7a', lashes: 1 });
      blush(c);
      mouth(c, 'smile');
      // glowing bow
      var B = L.B();
      B.save(); B.shadowColor = '#5fffd0'; B.shadowBlur = 7 * L.k; B.lineWidth = 6; B.strokeStyle = 'rgba(120,255,220,0.65)';
      B.beginPath(); B.moveTo(17, -72); B.quadraticCurveTo(50, -33, 17, 6); B.stroke(); B.restore();
      line(c, sh().M(18.5, -70).L(19, 4), '#c8fff0', 0.9);
      var bow = sh().M(17, -72).Q(50, -33, 17, 6).Q(42, -33, 17, -72).Z();
      gold(c, bow, { off: 1 });
      both(function (sd) { cel(c, sh().T(17, -33 + sd * 39, 0).E(0, 0, 3.4, 2.4), '#3affa8', { off: 0.8, hl: 0.8 }); });
      gold(c, sh().M(30, -40).Q(38, -46, 41, -56).Q(36, -44, 32, -37).Z(), { off: 0.6, shine: 0 });
      gold(c, sh().M(30, -26).Q(38, -20, 41, -10).Q(36, -22, 32, -29).Z(), { off: 0.6, shine: 0 });
      arm(c, SFX, SFY, 32, -33, TUN, SKIN, { cuff: TR });
      var F = L.F();
      F.save(); F.globalAlpha = 0.7; F.strokeStyle = '#eafff8'; F.lineWidth = LW * 1.1; F.lineCap = 'round';
      F.beginPath(); F.ellipse(-2, -8, 26, 6, -0.12, Math.PI * 0.95, Math.PI * 1.75); F.stroke();
      F.beginPath(); F.ellipse(4, -2, 30, 7, -0.1, Math.PI * 0.05, Math.PI * 0.62); F.stroke();
      F.restore();
    } });

  // ───── B-line (cont.) ─────
  U('pyro', { r: 1, line: 'B', name: '화염술사', box: [-60, -126, 62, 12],
    parts: [{ z: 1, pv: [26, -82], box: [12, -112, 40, -76], anim: function (t, a, o) { o.sx = 1 + 0.07 * Math.sin(t * 13) + a * 0.25; o.sy = 1 + 0.1 * Math.sin(t * 11 + 1) + a * 0.35; },
      draw: function (c, L) { flameArt(c, L, 26, -82, 24); } }],
    draw: function (c, L) {
      var RED = '#e0383d', TRIM = '#ffc93a';
      var hb = hoodBackSh([-38, -104]);
      cel(c, hb, dk(RED, 0.15), { off: 3 });
      arm(c, SBX, SBY, -18, -27, RED, SKIN, { r: 5, cuff: TRIM });
      var rb = robeSh(11, 21, -51);
      cel(c, rb, RED, { off: 3.4 });
      c.save(); c.clip(rb.p);
      var hem = sh().M(-24, 0).L(-24, -7);
      for (var i = 0; i < 6; i++) hem.Q(-20 + i * 8, -16, -16 + i * 8, -7);
      hem.L(26, 0).Z();
      cel(c, hem, '#ff9a2a', { off: 1.4, top: '#ffd23a', hl: 0.3, lw: 0.7 });
      c.restore();
      ink(c, rb);
      line(c, sh().M(1, -49).L(1, -10), TRIM, 1);
      belt(c, -30, '#7a1e22', TRIM);
      cel(c, sh().M(-14, -52).Q(1, -46, 16, -52).L(17, -44).Q(1, -38, -15, -44).Z(), dk(RED, 0.1), { off: 1.6 });
      var hs = head(c);
      var hair = sh().M(-20, -66).Q(-22, -80, -12, -86).Q(-4, -91, 6, -89).Q(18, -88, 23, -76).Q(25, -70, 23, -66).Q(20, -71, 16, -69).Q(17, -76, 12, -79).Q(11, -72, 5, -69).Q(6, -77, 0, -80).Q(-2, -72, -8, -68).Q(-8, -75, -12, -77).Q(-14, -70, -20, -66).Z();
      castShadow(c, hs, hair, skinDark(SKIN), 2.6, 0.45);
      cel(c, hair, '#ff8a2a', { off: 1.6, dark: '#d0501a' });
      eyes(c, { iris: '#ff6a1a' });
      blush(c, { a: 0.6 });
      mouth(c, 'grin');
      var hf = hoodFrontSh(-60);
      cel(c, hf, RED, { off: 2.4 });
      line(c, sh().M(-21.5, -62).C(-22, -79, -12, -89.5, 2, -89.5).C(15, -89.5, 25, -80, 24.5, -64), TRIM, 0.9);
      // staff
      var st = sh().K(24, 0, 26, -80, 2.4, 2.4);
      wood(c, st, '#7a4a26');
      gold(c, sh().M(20, -78).Q(19, -88, 15, -92).Q(22, -90, 26, -84).Q(30, -90, 37, -92).Q(33, -88, 32, -78).Q(26, -74, 20, -78).Z(), { off: 1 });
      cel(c, sh().O(26, -79, 2.6), '#ff3a3a', { off: 0.8, hl: 0.8 });
      arm(c, SFX, SFY, 23, -31, RED, SKIN, { r: 5, cuff: TRIM });
    } });

  U('cannon', { r: 2, line: 'B', name: '대포장군', box: [-46, -126, 66, 12],
    fx: [{ x: 52, y: -38, s: 9, c: '#ffd36a', sp: 3 }],
    draw: function (c, L) {
      var BR = '#d9a046', COAT = '#d23a3a', NAVY = '#2a2a48', D = -16;
      // carriage + rear wheel
      wood(c, sh().M(-36, -2).L(-30, -8).L(12, -26).L(18, -20).L(-26, 2).Q(-34, 4, -36, -2).Z(), '#7a4a28');
      wheel(c, -22, -14, 13, '#8a5a32');
      // general's back arm (resting on the breech)
      arm(c, -8, -64, -18, -48, COAT, '#ffffff', { cuff: '#ffd34a' });
      // barrel
      var bar = sh().M(-22, -48).L(40, -45).L(40, -27).L(-22, -22).Q(-32, -22, -32, -35).Q(-32, -48, -22, -48).Z();
      cel(c, bar, BR, { off: 4, dark: '#8a4a12', lt: 0.35 });
      shine(c, bar, 0.7, { x: 0.4, y: 0.2, w: 0.3, h: 0.08, r: 0 });
      [2, 22].forEach(function (x) { gold(c, sh().R(x, -48.5 + x * 0.05, 5, 24 - x * 0.1, 1.6), { col: '#ffcf55', off: 1, shine: 0 }); });
      gold(c, sh().R(38, -49, 9, 26, 3.4), { col: '#ffcf55', off: 1.4 });
      flat(c, sh().E(46.6, -36, 2.4, 8.4), '#2a1a20', 0.6);
      cel(c, sh().O(-33, -35, 4), BR, { off: 1, dark: '#8a4a12' });
      // front wheel
      wheel(c, 10, -14, 14, '#9a6438');
      // general: dangling boots
      cel(c, sh().K(-2, -46, -4, -32, 4, 3.6), '#f2f2f6', { off: 1.2, dk: 0.25 });
      cel(c, sh().K(8, -46, 10, -33, 4, 3.6), '#f2f2f6', { off: 1.2, dk: 0.25 });
      cel(c, sh().E(-3, -30, 6, 4, 0.2), '#22202e', { off: 1, hl: 0.5 });
      cel(c, sh().E(11.5, -31, 6.4, 4, 0.2), '#22202e', { off: 1, hl: 0.5 });
      // coat (sitting)
      var co = sh().M(-11, -68).Q(1, -70, 12, -68).Q(16, -58, 16, -46).Q(1, -42, -14, -46).Q(-15, -58, -11, -68).Z();
      cel(c, co, COAT, { off: 2.6 });
      line(c, sh().M(-10, -66).L(12, -47), '#ffffff', 1.6);
      [[3, -62], [3, -55], [3, -48]].forEach(function (p) { gold(c, sh().O(p[0] + 4, p[1], 1.4), { off: 0.4, shine: 0 }); });
      gold(c, sh().O(-5, -57, 3.2), { off: 0.8 }); cel(c, sh().O(-5, -57, 1.6), '#3a8aff', { off: 0.4, hl: 0.7, lw: 0.5 });
      var hs = head(c, SKIN, { dy: D, rx: 24, ry: 22 });
      ear(c, SKIN, -22, -80);
      cel(c, sh().M(-22, -90).Q(-26, -82, -22, -76).Q(-18, -84, -16, -90).Z(), '#e8e8ec', { off: 1, dk: 0.25 });
      eyes(c, { iris: '#6a4a2a', dy: D, style: 'determined' });
      brows(c, { dy: D - 1, bushy: 1, col: '#ececf2', tilt: 1.5 });
      blush(c, { dy: D, a: 0.5 });
      mouth(c, 'open', HX + 4, HY + D + 16, 0.8);
      mustache(c, HX + 4, HY + D + 11.5, '#efeff4', 1.05);
      flat(c, sh().E(HX + 4, HY + D + 8, 2.4, 1.8), mix(SKIN, '#e07a6a', 0.4), 0.6);
      // bicorne
      var hat = sh().M(-32, -96).Q(-14, -124, 2, -122).Q(18, -125, 36, -97).Q(2, -108, -32, -96).Z();
      cel(c, hat, NAVY, { off: 3, lt: 0.3 });
      line(c, sh().M(-30, -97).Q(2, -107, 34, -98), '#ffd34a', 1.1);
      cel(c, sh().O(9, -108, 5), '#ffffff', { off: 1.2, dk: 0.2 });
      cel(c, sh().O(9, -108, 3), '#e8304a', { off: 0.8, hl: 0.5, lw: 0.5 });
      cel(c, sh().M(4, -118).C(-4, -132, -14, -130, -20, -124).C(-12, -126, -6, -122, 0, -114).Z(), '#ffffff', { off: 1.2, dk: 0.25 });
      // epaulettes + commanding arm
      both(function (sd) { gold(c, sh().E(sd * 12, -66, 6, 3.2, sd * 0.25), { off: 0.8 }); });
      arm(c, 11, -64, 27, -66, COAT, '#ffffff', { cuff: '#ffd34a' });
    } });

  U('meteor', { r: 3, line: 'B', name: '메테오 마법사', box: [-60, -134, 64, 12],
    fx: [{ x: 32, y: -72, s: 10, c: '#ffb43a', sp: 5 }, { x: -24, y: -112, s: 7, c: '#fff3a0', sp: 3 }],
    draw: function (c, L) {
      var ROBE = '#ff8a2a', HAT = '#6a3ad1', i;
      arm(c, SBX, SBY, -19, -27, ROBE, SKIN, { r: 5.4, cuff: '#ffd34a' });
      var rb = robeSh(11, 22, -51);
      cel(c, rb, ROBE, { off: 3.4, dark: '#c0501a' });
      c.save(); c.clip(rb.p);
      cel(c, sh().R(-26, -8, 52, 12), '#6a3ad1', { off: 1, hl: 0.2, lw: 0.6 });
      [[-12, -22], [12, -30], [-4, -38], [16, -14]].forEach(function (p) { starDeco(c, p[0], p[1], 3.2, '#ffe28a'); });
      c.restore();
      ink(c, rb);
      cel(c, sh().M(-15, -31).Q(1, -26, 17, -31).L(17, -26).Q(1, -21, -15, -26).Z(), '#6a3ad1', { off: 1 });
      var hs = head(c);
      // long white beard
      var bd = sh().M(-17, -58).Q(-21, -42, -10, -31).Q(-4, -26, 0, -30).Q(3, -22, 8, -27).Q(14, -24, 16, -32).Q(24, -42, 21, -58).Q(2, -48, -17, -58).Z();
      cel(c, bd, '#f6f4fb', { off: 2.4, dark: '#b9b2d6', hl: 0.5 });
      line(c, sh().M(-6, -46).Q(-4, -38, -3, -33).M(7, -46).Q(8, -38, 9, -31), rgba('#8a82b0', 0.7), 0.7);
      mustache(c, HX + 3.5, HY + 13, '#ffffff', 0.9);
      flat(c, sh().E(HX + 4, HY + 10, 2.6, 2), mix(SKIN, '#e07a6a', 0.45), 0.6);
      eyes(c, { style: 'happy' });
      brows(c, { bushy: 1, col: '#ffffff', dy: 1 });
      blush(c, { a: 0.6 });
      // star-spangled hat
      var brim = sh().E(2, -88, 35, 8.5, -0.05);
      cel(c, brim, HAT, { off: 2.4, lt: 0.3 });
      var cone = sh().M(-19, -91).C(-14, -108, -6, -120, 6, -124).C(16, -127, 28, -122, 34, -112).Q(25, -115, 19, -111).C(14, -104, 16, -97, 22, -91).Q(2, -86, -19, -91).Z();
      cel(c, cone, HAT, { off: 3.2, lt: 0.3 });
      cel(c, sh().M(-19, -92).Q(2, -87, 22, -92).L(20, -98).Q(2, -94, -17, -98).Z(), '#ffcf3a', { off: 1, hl: 0.5 });
      starDeco(c, 34, -112, 4.6);
      starDeco(c, -6, -106, 3.4); starDeco(c, 10, -116, 2.6);
      var moon = sh().O(9, -103, 4.2).O(11, -104.5, 3.4).EO();
      flat(c, moon, '#fff3a0', 0.6);
      // staff with a fiery meteor
      wood(c, sh().K(27, 0, 29, -58, 2.4, 2.2), '#7a4a26');
      gold(c, sh().M(23, -56).Q(20, -68, 26, -76).Q(24, -68, 26, -62).Q(30, -58, 35, -62).Q(36, -56, 29, -53).Q(25, -52, 23, -56).Z(), { off: 0.8 });
      glowDot(L.B(), 32, -70, 20, '#ff7a1a', 0.75);
      var tail = sh().M(28, -66).Q(20, -76, 16, -88).Q(26, -80, 37, -72).Z();
      cel(c, tail, '#ffb43a', { off: 1, dark: '#ff6a1f', hl: 0.4 });
      var met = sh().O(32, -69, 7);
      cel(c, met, '#ff6a2a', { off: 1.8, dark: '#b83a1a', top: '#ffd23a', hl: 0.6 });
      flat(c, sh().O(30, -71, 2), '#fff6c8', 0);
      // wide bell sleeve reaching the staff
      cel(c, sh().M(7, -45).Q(16, -44, 24, -38).L(27, -28).Q(20, -24, 14, -27).Q(10, -34, 5, -36).Z(), ROBE, { off: 1.6, dark: '#c0501a' });
      cel(c, sh().M(23, -37).L(28, -28).L(25, -26.5).L(20.5, -35).Z(), '#ffd34a', { off: 0.6, lw: 0.7 });
      hand_(c, 27, -32, 4.4);
    } });

  // ───── C-line (cont.) ─────
  function iceShard(c, x, y, r, len, col) {
    var s = sh().T(x, y, r).P([0, -len, len * 0.28, -len * 0.35, 0, len * 0.25, -len * 0.28, -len * 0.35]);
    cel(c, s, col || '#a8f0ff', { off: len * 0.08, dark: '#4aa8e0', lt: 0.45, hl: 0.5 });
    line(c, sh().T(x, y, r).M(0, -len * 0.92).L(0, len * 0.15), rgba('#ffffff', 0.75), 0.6);
    return s;
  }
  U('blizzard', { r: 2, line: 'C', name: '눈보라 정령', hover: 1, box: [-62, -126, 62, 8],
    fx: [{ x: 2, y: -48, s: 13, c: '#bffcff', sp: 3 }],
    parts: [-1, 1].map(function (sd) {
      var px = sd * 36, py = -54 + sd * 4;
      return { z: sd < 0 ? -1 : 1, pv: [px, py], box: [px - 12, py - 18, px + 12, py + 12], anim: function (t, a, o, ph) { o.dy = Math.sin(t * 2.4 + sd + ph) * 3.5 - a * 4; o.r = Math.sin(t * 1.7 + sd) * 0.15; },
        draw: function (c) { iceShard(c, px, py, sd * 0.35, 15); } };
    }),
    draw: function (c, L) {
      var ICE = '#bfeeff', i;
      glowDot(L.B(), 2, -54, 44, '#8fe8ff', 0.4);
      var body = sh().M(-30, -76).C(-33, -58, -22, -40, -10, -26).C(-3, -17, 0, -10, 4, -3).C(6, -11, 10, -19, 15, -27).C(26, -43, 35, -60, 31, -78).Z();
      cel(c, body, ICE, { off: 5, dark: '#6fb8e8', lt: 0.35, hl: 0.3 });
      c.save(); c.clip(body.p);
      for (i = 0; i < 4; i++) {
        var y0 = -70 + i * 15;
        var band = sh().M(-36, y0).Q(0, y0 + 9 - i, 38, y0 - 6).L(38, y0 - 2).Q(0, y0 + 13 - i, -36, y0 + 4).Z();
        flat(c, band, rgba('#ffffff', 0.55 - i * 0.08), 0);
      }
      c.restore();
      // snow-cloud head with ice spikes
      iceShard(c, -15, -96, -0.45, 15);
      iceShard(c, 18, -97, 0.45, 15);
      iceShard(c, 2, -101, 0, 19);
      var hd = sh().B([-32, -76, -34, -88, -22, -98, -8, -102, 8, -103, 22, -98, 34, -88, 33, -76, 20, -68, 2, -66, -16, -68], 1);
      cel(c, hd, '#f2fcff', { off: 4, dark: '#9fd6f2', hl: 0.55 });
      mface(c, 0, -84, { style: 'glow', glow: '#4ad8ff', L: L, s: 1.05, blush: 0.5 });
      mouth(c, 'o', 3.5, -73, 0.85);
      // crystal core
      var core = sh().P([2, -62, 11, -52, 7, -38, -3, -38, -7, -52]);
      glowDot(L.F(), 2, -50, 16, '#7ff6ff', 0.55);
      cel(c, core, '#5ff0ff', { off: 2, dark: '#1f9ad8', lt: 0.6, hl: 0.7 });
      line(c, sh().M(2, -62).L(2, -38).M(-7, -52).L(11, -52), rgba('#ffffff', 0.7), 0.6);
      twinkle(L.F(), -2, -58, 3.2);
      snowflake(c, -18, -40, 3.6, '#ffffff', 0.6);
      snowflake(c, 20, -30, 3, '#ffffff', 0.6);
    } });

  U('icequeen', { r: 3, line: 'C', name: '빙결여왕', box: [-60, -132, 64, 12],
    fx: [{ x: 30, y: -76, s: 10, c: '#d8fbff', sp: 3.5 }, { x: 2, y: -112, s: 8, c: '#ffffff', sp: 4.4 }],
    draw: function (c, L) {
      var HAIR = '#eef6ff', GOWN = '#d6efff', i;
      // crystal fan collar behind the head
      for (i = 0; i < 7; i++) {
        var a = -Math.PI + 0.32 + i * 0.42;
        iceShard(c, Math.cos(a) * 22, -54 + Math.sin(a) * 22, a + Math.PI / 2, 20, '#bff4ff');
      }
      var hb = sh().M(-22, -84).C(-34, -70, -32, -42, -28, -24).Q(-20, -28, -14, -26).Q(-8, -36, -4, -46).L(18, -46).Q(26, -38, 28, -28).Q(32, -50, 26, -82).Z();
      cel(c, hb, HAIR, { off: 3, dark: '#9fbbe8' });
      arm(c, SBX, SBY, -17, -27, '#bfe6ff', SKIN, { r: 4, cuff: '#ffffff' });
      var gown = sh().M(-10, -51).Q(1, -54, 12, -51).Q(14, -38, 20, -26).Q(31, -12, 31, -3).Q(1, 4, -29, -3).Q(-29, -12, -18, -26).Q(-12, -38, -10, -51).Z();
      cel(c, gown, GOWN, { off: 4, dark: '#6fb0ea', lt: 0.5, hl: 0.45 });
      c.save(); c.clip(gown.p);
      cel(c, sh().M(-6, -40).L(8, -40).L(14, 4).L(-12, 4).Z(), '#f4fbff', { off: 1.6, dark: '#bfe0f8', hl: 0.3, lw: 0.6 });
      for (i = 0; i < 7; i++) cel(c, sh().P([-24 + i * 8, -9, -21 + i * 8, -4, -24 + i * 8, 1, -27 + i * 8, -4]), '#8fdcff', { off: 0.6, hl: 0.5, lw: 0.5 });
      c.restore();
      ink(c, gown);
      cel(c, sh().M(-11, -51).Q(1, -54, 13, -51).L(12, -40).Q(1, -36, -10, -40).Z(), '#9fdcff', { off: 1.4, hl: 0.4 });
      line(c, sh().M(-10, -41).Q(1, -37, 12, -41), '#ffffff', 0.9);
      var hs = head(c);
      var hf = sh().M(-26, -56).C(-30, -82, -14, -94, 2, -94).C(20, -94, 31, -82, 27, -54).Q(24, -64, 20, -74).Q(12, -72, 4, -76).Q(10, -80, 12, -84).Q(0, -80, -8, -74).Q(-14, -72, -18, -64).Q(-22, -62, -26, -56).Z();
      castShadow(c, hs, hf, skinDark(SKIN), 2.4, 0.4);
      cel(c, hf, HAIR, { off: 2.6, dark: '#a8c4ee', hl: 0.6 });
      eyes(c, { iris: '#5fbfff', lashes: 1 });
      blush(c, { a: 0.5 });
      mouth(c, 'smile');
      // ice crown
      [[-14, -92, -0.35, 11], [-6, -96, -0.15, 14], [2, -98, 0, 19], [10, -96, 0.15, 14], [18, -92, 0.35, 11]].forEach(function (p) { iceShard(c, p[0], p[1], p[2], p[3]); });
      cel(c, sh().M(-18, -90).Q(2, -98, 22, -90).L(21, -86).Q(2, -94, -17, -86).Z(), '#e6f8ff', { off: 0.8, hl: 0.6 });
      cel(c, sh().O(2, -92, 2.4), '#5fd0ff', { off: 0.6, hl: 0.8 });
      // scepter
      metal(c, sh().K(27, -24, 30, -68, 1.8, 1.8), '#e6eef6', { off: 0.6 });
      glowDot(L.B(), 30, -76, 14, '#8fe8ff', 0.7);
      snowflake(c, 30, -76, 7.5, '#ffffff', 1.1);
      cel(c, sh().O(30, -76, 2.6), '#8fe8ff', { off: 0.6, hl: 0.8 });
      arm(c, SFX, SFY, 27, -34, '#bfe6ff', SKIN, { r: 4, cuff: '#ffffff' });
    } });

  // ───── D-line: 번개·기절 ─────
  U('hammer', { r: 0, line: 'D', name: '망치돌이', box: [-62, -128, 60, 12], draw: function (c, L) {
    var CAP = '#ff8a2a', OV = '#3b6fd1';
    // mallet carried on the shoulder (head sticks out top-left)
    wood(c, sh().K(21, -29, -26, -96, 2.9, 2.6), '#a8683a');
    var mh = function () { return sh().T(-33, -102, -0.61); };
    var mhead = mh().R(-19, -12.5, 38, 25, 7);
    cel(c, mhead, '#d09050', { off: 4, dark: '#8a5228', lt: 0.3 });
    cel(c, mh().R(-19.5, -13, 7, 26, 3), '#8a8f9e', { off: 1.2, hl: 0.5 });
    cel(c, mh().R(12.5, -13, 7, 26, 3), '#8a8f9e', { off: 1.2, hl: 0.5 });
    line(c, mh().M(-8, -6).Q(-2, -9, 6, -6).M(-6, 4).Q(0, 1, 8, 4), rgba('#6a3a18', 0.7), 0.7);
    arm(c, SBX - 1, SBY, -19, -27, '#ffd34a');
    legs(c, OV, '#6a3a1e');
    var ts = torsoSh(13, 18);
    cel(c, ts, '#ffd34a', { off: 2.4 });
    var bib = sh().M(-12, -40).L(13, -40).L(16, -14).Q(1, -11, -15, -14).Z();
    cel(c, bib, OV, { off: 2.4 });
    line(c, sh().M(-11, -40).L(-9, -51).M(12, -40).L(10, -51), OV, 2.2);
    gold(c, sh().O(-9, -38, 2), { off: 0.5, shine: 0 }); gold(c, sh().O(12, -38, 2), { off: 0.5, shine: 0 });
    cel(c, sh().R(-4, -33, 10, 7, 2), dk(OV, 0.15), { off: 0.8, hl: 0.2 });
    var hs = head(c);
    var hb = sh().M(-24, -72).L(-32, -76).L(-26, -66).L(-31, -62).L(-22, -60).Z();
    cel(c, hb, '#6a3a1e', { off: 1.2 });
    ear(c, SKIN, -23, -63);
    eyes(c, { iris: '#7a4a1e', style: 'determined' });
    blush(c, { a: 0.6 });
    mouth(c, 'grin');
    var bd = sh().T(14, -61, -0.5).R(-5, -2.2, 10, 4.4, 1.6);
    flat(c, bd, '#ffe2b8', 0.6);
    flat(c, sh().T(14, -61, -0.5).O(-1.6, 0, 0.6), '#d8a878', 0); flat(c, sh().T(14, -61, -0.5).O(1.6, 0, 0.6), '#d8a878', 0);
    // orange cap, brim forward
    var cap = sh().M(-24, -76).C(-24, -96, -8, -101, 2, -101).C(15, -101, 27, -94, 27, -78).Q(2, -84, -24, -76).Z();
    cel(c, cap, CAP, { off: 3, lt: 0.3 });
    castShadow(c, hs, sh().M(-30, -80).L(34, -80).L(34, -75).Q(2, -68, -30, -75).Z(), skinDark(SKIN), 1.5, 0.35);
    var brim = sh().M(14, -80).Q(30, -86, 43, -79).Q(42, -73, 31, -73).Q(22, -74, 13, -75).Z();
    cel(c, brim, dk(CAP, 0.12), { off: 1.4 });
    cel(c, sh().O(2, -101, 2.4), dk(CAP, 0.2), { off: 0.6 });
    starDeco(c, 4, -88, 5, '#ffffff');
    arm(c, SFX, SFY, 21, -29, '#ffd34a');
  } });

  U('knight', { r: 1, line: 'D', name: '철퇴기사', box: [-60, -124, 62, 12], draw: function (c, L) {
    var ST = '#c9d2de', BLUE = '#2f6fe0', i;
    var plume = sh().M(2, -101).C(-14, -118, -36, -112, -46, -92).C(-40, -95, -34, -93, -30, -86).C(-22, -98, -12, -100, 2, -95).Z();
    cel(c, plume, '#3a7bff', { off: 2.6, lt: 0.4 });
    line(c, sh().M(0, -99).C(-14, -110, -28, -106, -38, -94), rgba('#ffffff', 0.6), 0.8);
    arm(c, SBX, SBY, -18, -27, ST, '#8a93a6');
    legs(c, '#9aa4b4', '#6a7486');
    var sk = sh().M(-15, -27).L(16, -27).L(19, -11).Q(1, -6, -18, -11).Z();
    cel(c, sk, BLUE, { off: 2 });
    line(c, sh().M(-17, -12).Q(1, -7, 18, -12), '#ffd34a', 1);
    var bp = torsoSh(12, 16.5, -51, -24);
    metal(c, bp, ST);
    line(c, sh().M(1, -48).L(1, -27), rgba(OUT, 0.45), 0.8);
    belt(c, -28, '#6b3d22', '#ffd34a');
    head(c, SKIN, { neck: 0 });
    eyes(c, { iris: '#3a6ad0', s: 0.92, dy: -1 });
    blush(c, { a: 0.5, dy: -2 });
    var helm = sh().M(-27, -64).C(-28, -93, -12, -99, 2, -99).C(16, -99, 30, -93, 29, -64).C(29, -55, 26, -49, 20, -46).L(-18, -46).C(-25, -49, -27, -55, -27, -64).Z();
    helm.M(-17, -77).L(23, -77).Q(25, -77, 25, -74).L(25, -62).Q(25, -60, 23, -60).L(10, -60).L(10, -50).Q(10, -48, 8, -48).L(-3, -48).Q(-5, -48, -5, -50).L(-5, -60).L(-17, -60).Q(-19, -60, -19, -62).L(-19, -74).Q(-19, -77, -17, -77).Z();
    helm.EO();
    metal(c, helm, ST, { sh: { x: 0.28, y: 0.14, w: 0.16, h: 0.08 } });
    line(c, sh().M(2, -98).Q(4, -90, 3, -80), rgba(OUT, 0.45), 0.8);
    for (i = 0; i < 3; i++) flat(c, sh().O(-22, -70 + i * 6, 1.1), '#eef3f8', 0.5);
    gold(c, sh().R(-2, -103, 8, 6, 2), { off: 0.6, shine: 0 });
    both(function (sd) { metal(c, sh().E(sd * 14 + 1, -43, 8, 5.6, sd * 0.25), ST, { off: 1.2 }); });
    // spiked mace
    wood(c, sh().K(27, -20, 34, -52, 2.2, 2), '#7a4a26');
    var mh = sh().O(35, -57, 8);
    for (i = 0; i < 8; i++) {
      var a = TAU * i / 8;
      metal(c, sh().P([35 + Math.cos(a - 0.3) * 7, -57 + Math.sin(a - 0.3) * 7, 35 + Math.cos(a) * 13, -57 + Math.sin(a) * 13, 35 + Math.cos(a + 0.3) * 7, -57 + Math.sin(a + 0.3) * 7]), '#8a93a6', { off: 0.6 });
    }
    metal(c, mh, '#9aa4b4', { off: 2 });
    arm(c, SFX + 2, SFY + 3, 27, -23, ST, '#8a93a6');
  } });

  U('thunder', { r: 2, line: 'D', name: '천둥술사', box: [-60, -128, 62, 12],
    fx: [{ x: 30, y: -90, s: 12, c: '#fff36a', sp: 9 }, { x: -30, y: -100, s: 7, c: '#bff4ff', sp: 7 }, { x: 24, y: -108, s: 6, c: '#ffffff', sp: 8 }],
    draw: function (c, L) {
      var ROBE = '#4a3fb8', HAIR = '#ffe14a';
      var hair = sh().M(-24, -64).L(-40, -70).L(-28, -78).L(-42, -92).L(-25, -91).L(-31, -110).L(-14, -98).L(-9, -118).L(1, -101).L(12, -116).L(14, -99).L(29, -108).L(24, -93).L(38, -90).L(27, -80).L(33, -70).L(25, -64).Z();
      cel(c, hair, HAIR, { off: 3, dark: '#e09a12', lt: 0.4 });
      arm(c, SBX, SBY, -18, -27, ROBE, SKIN, { r: 5, cuff: HAIR });
      var rb = robeSh(11, 19, -51);
      cel(c, rb, ROBE, { off: 3, lt: 0.3 });
      c.save(); c.clip(rb.p);
      var z = sh().M(-24, -2).L(-24, -10);
      for (var i = 0; i < 8; i++) z.L(-20 + i * 6, i % 2 ? -10 : -15);
      z.L(26, -10).L(26, -2).Z();
      cel(c, z, HAIR, { off: 1, dark: '#e09a12', hl: 0.4, lw: 0.7 });
      c.restore();
      ink(c, rb);
      cel(c, sh().M(-14, -52).Q(1, -46, 16, -52).L(15, -43).Q(1, -38, -13, -43).Z(), HAIR, { off: 1.4, dark: '#e09a12' });
      belt(c, -30, '#2a2266', HAIR);
      var hs = head(c);
      var bangs = sh().M(-23, -64).Q(-24, -82, -10, -89).Q(4, -94, 18, -88).Q(27, -80, 26, -64).Q(22, -72, 18, -73).L(16, -64).Q(12, -72, 7, -73).L(4, -63).Q(0, -72, -5, -73).L(-8, -64).Q(-12, -71, -16, -71).Z();
      castShadow(c, hs, bangs, skinDark(SKIN), 2.4, 0.45);
      cel(c, bangs, HAIR, { off: 2.2, dark: '#e09a12', lt: 0.4 });
      eyes(c, { iris: '#ffb400' });
      brows(c, { dy: -2, tilt: -1.4 });
      blush(c, { a: 0.55 });
      mouth(c, 'grin');
      // forked lightning staff
      metal(c, sh().K(23, 0, 28, -78, 2.2, 2), '#6a7488', { off: 0.8 });
      metal(c, sh().M(27, -78).Q(20, -84, 21, -96).L(24, -96).Q(25, -86, 29, -82).Q(33, -86, 35, -96).L(38, -95).Q(37, -84, 30, -76).Z(), '#9aa4b4', { off: 0.8 });
      glowDot(L.B(), 30, -92, 20, '#fff36a', 0.75);
      var bolt = sh().P([31, -108, 24, -94, 29.5, -94, 26, -82, 36, -98, 30.5, -98, 34, -108]);
      cel(c, bolt, '#fff36a', { off: 1, dark: '#ffb400', hl: 0.6 });
      arm(c, SFX, SFY, 24, -30, ROBE, SKIN, { r: 5, cuff: HAIR });
    } });

  U('stormlord', { r: 3, line: 'D', name: '폭풍군주', box: [-62, -138, 64, 12],
    fx: [{ x: 33, y: -84, s: 10, c: '#bfe8ff', sp: 6 }],
    parts: [{ z: 1, pv: [0, -116], box: [-38, -138, 40, -84], anim: function (t, a, o, ph) { o.dy = Math.sin(t * 2 + ph) * 2.5 - a * 3; o.sx = 1 + a * 0.08; o.sy = 1 + a * 0.08; },
      draw: function (c, L) {
        glowDot(L.B(), 4, -98, 16, '#fff36a', 0.6);
        var bolt = sh().P([6, -112, -1, -98, 4, -98, -2, -86, 11, -102, 5.5, -102, 10, -112]);
        cel(c, bolt, '#fff36a', { off: 1, dark: '#ffb400', hl: 0.6 });
        var cl = sh().B([-34, -112, -30, -124, -18, -130, -6, -134, 8, -134, 20, -130, 32, -124, 36, -112, 26, -104, 10, -106, -4, -104, -20, -106], 1);
        cel(c, cl, '#6a7090', { off: 4, dark: '#3a3e5a', lt: 0.35, hl: 0.35 });
        flat(c, sh().E(-8, -126, 10, 4), rgba('#ffffff', 0.25), 0);
      } }],
    draw: function (c, L) {
      var AR = '#4a6aa0', GOLD = '#ffd34a', HAIR = '#e8ecf8';
      var cape = sh().M(-14, -50).C(-28, -40, -34, -20, -34, -2).Q(-14, 4, 4, -2).L(18, -48).Z();
      cel(c, cape, '#1e2a52', { off: 3 });
      c.save(); c.clip(cape.p);
      flat(c, sh().M(-36, 0).Q(-32, -20, -22, -34).Q(-24, -18, -20, 2).Z(), '#2f6ae0', 0);
      line(c, sh().M(-33, -4).Q(-29, -20, -22, -32), rgba('#9fd0ff', 0.7), 0.7);
      c.restore();
      ink(c, cape);
      arm(c, SBX, SBY, -18, -27, AR, '#3a4a6e');
      legs(c, '#3a4a6e', '#2a3450');
      var bp = torsoSh(12, 16.5, -51, -18);
      metal(c, bp, AR);
      line(c, sh().M(-11, -48).Q(1, -44, 13, -48).M(1, -46).L(1, -20), GOLD, 0.9);
      var bolt = sh().P([3, -42, -2, -34, 2, -34, -1, -26, 6, -36, 2.5, -36, 5, -42]);
      cel(c, bolt, '#fff36a', { off: 0.6, dark: '#ffb400', hl: 0.6, lw: 0.6 });
      belt(c, -22, '#2a3450', GOLD);
      var hs = head(c);
      ear(c, SKIN, -23, -64);
      var hair = sh().M(-24, -66).C(-30, -84, -16, -96, 2, -95).C(18, -95, 30, -86, 27, -70).Q(20, -80, 12, -78).Q(6, -84, -2, -80).Q(-10, -84, -16, -76).Q(-20, -72, -24, -66).Z();
      castShadow(c, hs, hair, skinDark(SKIN), 2.2, 0.4);
      cel(c, hair, HAIR, { off: 2.4, dark: '#9aa6c8', hl: 0.5 });
      eyes(c, { iris: '#2f9fff', style: 'determined' });
      brows(c, { dy: -1, tilt: 1.6 });
      blush(c, { a: 0.4 });
      mouth(c, 'smirk');
      gold(c, sh().M(-24, -82).Q(2, -92, 28, -82).L(27, -78).Q(2, -88, -23, -78).Z(), { off: 0.8, shine: 0 });
      both(function (sd) {
        var x = sd < 0 ? -24 : 28;
        gold(c, sh().M(x, -82).Q(x + sd * 10, -92, x + sd * 14, -102).Q(x + sd * 6, -96, x + sd * 2, -96).Q(x + sd * 6, -90, x - sd * 1, -88).Z(), { off: 0.8 });
      });
      cel(c, sh().P([2, -90, 5, -86, 2, -82, -1, -86]), '#3ad0ff', { off: 0.6, hl: 0.8 });
      both(function (sd) { metal(c, sh().E(sd * 14 + 1, -46, 9.5, 7, sd * 0.25), AR, { off: 1.4 }); gold(c, sh().M(sd * 14 + 1 - 9 * sd, -48).Q(sd * 14 + 1, -55, sd * 14 + 1 + 9 * sd, -48).L(sd * 14 + 1 + 7 * sd, -46).Q(sd * 14 + 1, -51, sd * 14 + 1 - 7 * sd, -46).Z(), { off: 0.5, shine: 0 }); });
      // lightning spear
      metal(c, sh().K(27, -6, 33, -76, 2, 1.8), '#3a4a6e', { off: 0.6 });
      glowDot(L.B(), 34, -84, 14, '#fff36a', 0.6);
      gold(c, sh().P([34, -98, 29, -86, 33, -86, 30, -76, 39, -89, 35, -89, 38, -98]), { off: 0.8 });
      arm(c, SFX, SFY, 28, -32, AR, '#3a4a6e');
    } });

  // ───── E-line (cont.) ─────
  function suit(c, kind, x, y, s, rot) {
    var T = function () { return sh().T(x, y, rot || 0, s); };
    var red = kind === 'h' || kind === 'd', col = red ? '#e8304a' : '#2a2438', p;
    if (kind === 'h') p = T().M(0, 3).C(-4, 0, -4, -3.4, -2, -3.4).C(-1, -3.4, 0, -2.6, 0, -2).C(0, -2.6, 1, -3.4, 2, -3.4).C(4, -3.4, 4, 0, 0, 3).Z();
    else if (kind === 'd') p = T().P([0, -3.6, 2.6, 0, 0, 3.6, -2.6, 0]);
    else if (kind === 's') p = T().M(0, -3.6).C(4, 0, 3.4, 2.6, 1, 1.4).L(1.6, 3.4).L(-1.6, 3.4).L(-1, 1.4).C(-3.4, 2.6, -4, 0, 0, -3.6).Z();
    else p = T().O(0, -1.8, 1.5).O(-1.7, 0.6, 1.5).O(1.7, 0.6, 1.5).M(-0.7, 0.6).L(0.7, 0.6).L(1.4, 3.4).L(-1.4, 3.4).Z();
    c.fillStyle = col; c.fill(p.p);
  }
  function cardArt(c, x, y, rot, kind, w) {
    w = w || 1;
    var s = sh().T(x, y, rot).R(-5.5 * w, -15 * w, 11 * w, 15 * w, 2 * w);
    cel(c, s, '#ffffff', { off: 1, dk: 0.2, hl: 0.3, lw: 0.8 });
    var cx = x + Math.sin(rot) * 7.5 * w, cy = y - Math.cos(rot) * 7.5 * w;
    suit(c, kind, cx, cy, w * 1.05, rot);
  }
  U('gambler', { r: 1, line: 'E', name: '타짜냥', box: [-60, -124, 62, 12],
    fx: [{ x: 26, y: -52, s: 8, c: '#ffffff', sp: 3 }],
    draw: function (c, L) {
      var FUR = '#aab2c8', STR = '#6f7794', VEST = '#2b2b3c', i;
      var tail = sh().M(-14, -12).C(-30, -12, -38, -28, -32, -40).C(-28, -46, -21, -42, -24, -36).C(-28, -28, -22, -20, -12, -20).Z();
      cel(c, tail, FUR, { off: 2, dk: 0.3 });
      line(c, sh().M(-28, -20).L(-24, -24).M(-33, -30).L(-28, -31).M(-30, -39).L(-26, -36), STR, 1.1);
      arm(c, SBX, SBY, -17, -27, '#f4f4f8', FUR);
      legs(c, '#2a2a3a', null);
      cel(c, sh().E(-7, -4, 7, 4.4), FUR, { off: 1.2, dk: 0.3 });
      cel(c, sh().E(9, -4, 7.5, 4.4), FUR, { off: 1.2, dk: 0.3 });
      var ts = torsoSh(11.5, 16);
      cel(c, ts, '#f4f4f8', { dk: 0.25 });
      both(function (sd) {
        var v = sd < 0 ? sh().M(-11.5, -51).L(-1, -51).L(1, -32).L(-2, -15).L(-15.5, -15).Q(-16.5, -34, -11.5, -51).Z()
          : sh().M(12.5, -51).L(3, -51).L(1, -32).L(4, -15).L(16.5, -15).Q(17.5, -34, 12.5, -51).Z();
        cel(c, v, VEST, { off: 1.8, lt: 0.3 });
      });
      for (i = 0; i < 3; i++) gold(c, sh().O(-3.2, -36 + i * 6, 1.3), { off: 0.4, shine: 0 });
      catEars(c, FUR, '#ffb0c4', { dk: 0.3 });
      var hd = catHeadSh();
      cel(c, hd, FUR, { off: 3, dk: 0.3, hl: 0.35 });
      c.save(); c.clip(hd.p);
      flat(c, sh().E(4, -50, 13, 7), '#f4f4f8', 0);
      line(c, sh().M(-6, -86).L(-4, -79).M(1, -88).L(1, -80).M(8, -86).L(6, -79).M(-26, -64).L(-20, -63).M(-26, -58).L(-20, -58), STR, 1.2);
      c.restore();
      ink(c, hd);
      eyes(c, { iris: '#c8d43a', style: 'sly', dy: 5 });
      blush(c, { dy: 5, a: 0.45 });
      catNose(c, 4, -57);
      mouth(c, 'smirk', 5, -53.5, 1);
      whiskers(c, 1);
      // red bow tie
      both(function (sd) { cel(c, sh().M(1, -46).L(1 + sd * 8, -50).L(1 + sd * 8, -41).Z(), '#e53140', { off: 0.8, hl: 0.4, lw: 0.8 }); });
      cel(c, sh().O(1, -45.5, 2.2), '#c0202e', { off: 0.6 });
      // fedora (tilted)
      var hT = function () { return sh().T(2, -86, -0.08); };
      var crown = hT().M(-15, 0).C(-17, -14, -12, -20, -4, -20).Q(1, -16, 6, -20).C(14, -20, 19, -14, 18, 0).Z();
      cel(c, crown, '#2a2438', { off: 2.4, lt: 0.35 });
      cel(c, hT().M(-15.5, -1).L(18.5, -1).L(18, -6).L(-16, -6).Z(), '#d8283a', { off: 0.8, hl: 0.4 });
      var brim = hT().M(-33, 2).Q(2, -8, 38, 1).Q(40, 6, 34, 6).Q(2, 0, -29, 7).Q(-35, 6, -33, 2).Z();
      cel(c, brim, '#2a2438', { off: 1.4, lt: 0.4 });
      // fan of cards
      ['s', 'h', 'd', 'c'].forEach(function (k, j) { cardArt(c, 24, -34, -0.75 + j * 0.42, k, 1); });
      arm(c, SFX, SFY, 22, -33, '#f4f4f8', FUR);
    } });

  function cashCoin(c, x, y, r) {
    var s = sh().O(x, y, r).M(x - r * 0.3, y - r * 0.3).L(x + r * 0.3, y - r * 0.3).L(x + r * 0.3, y + r * 0.3).L(x - r * 0.3, y + r * 0.3).Z().EO();
    gold(c, s, { off: r * 0.15 });
    line(c, sh().O(x, y, r * 0.72), rgba('#b0600c', 0.6), 0.5);
  }
  U('toad', { r: 2, line: 'E', name: '황금두꺼비', box: [-60, -112, 62, 12],
    fx: [{ x: 33, y: -37, s: 10, c: '#fff3a0', sp: 4 }, { x: -20, y: -60, s: 7, c: '#ffffff', sp: 3 }],
    draw: function (c, L) {
      var G = '#ffc93a', GD = '#d07a10', i;
      both(function (sd) { cel(c, sh().E(sd * 27 + 1, -13, 14, 11, sd * 0.3), G, { off: 2.6, dark: GD }); });
      var body = sh().B([-33, -10, -36, -34, -27, -52, -10, -60, 10, -61, 28, -54, 38, -36, 36, -10, 20, -2, 0, 0, -20, -2], 1);
      cel(c, body, G, { off: 4.5, dark: GD, lt: 0.4, hl: 0.45 });
      c.save(); c.clip(body.p);
      flat(c, sh().E(3, -20, 23, 16), '#fff0b0', 0);
      line(c, sh().M(-14, -24).Q(3, -19, 22, -24).M(-12, -16).Q(3, -11, 20, -16), rgba('#e0a030', 0.6), 0.7);
      [[-22, -42, 3], [-14, -50, 2.2], [26, -46, 2.6], [-28, -28, 2.2], [32, -28, 2]].forEach(function (w) { cel(c, sh().O(w[0], w[1], w[2]), '#e8a020', { off: 0.6, hl: 0.5, lw: 0.5 }); });
      c.restore();
      ink(c, body);
      // eye domes
      both(function (sd) { cel(c, sh().E(sd < 0 ? -13 : 16, -61, 11.5, 10.5), G, { off: 2, dark: GD, hl: 0.5 }); });
      eyes(c, { cx: 0, cy: -62, gap: 1.42, s: 1.05, iris: '#3a2410' });
      blush(c, { cx: 2, cy: -46, gap: 1.35, a: 0.65, s: 1.2 });
      // wide mouth + coin
      line(c, sh().M(-20, -40).Q(4, -32, 30, -42), OUT, 1.1);
      cashCoin(c, 32, -37, 8.5);
      // lucky coin necklace
      line(c, sh().M(-30, -34).Q(2, -22, 34, -32), '#e8303a', 1.4);
      for (i = 0; i < 4; i++) cashCoin(c, -18 + i * 11, -28 + Math.abs(i - 1.5) * -1.6, 3.4);
      both(function (sd) {
        var fx = sd < 0 ? -12 : 16;
        cel(c, sh().E(fx, -3, 7, 3.6), G, { off: 1, dark: GD });
        for (i = -1; i <= 1; i++) cel(c, sh().O(fx + i * 4 + 2, -1.5, 1.8), G, { off: 0.4, dark: GD, lw: 0.6 });
      });
    } });

  U('fortune', { r: 3, line: 'E', name: '행운의 여신', box: [-62, -122, 62, 12],
    fx: [{ x: -14, y: -104, s: 8, c: '#fff3a0', sp: 3 }, { x: 18, y: -106, s: 7, c: '#ffffff', sp: 4 }],
    parts: [{ z: 1, pv: [33, -38], box: [12, -60, 54, -16], anim: 'spin', draw: function (c, L) {
      var cx = 33, cy = -38, r = 17, cols = ['#ff4d6d', '#ffd84a', '#4dd2ff', '#5cf08a', '#ff9a3a', '#b46bff', '#ffffff', '#ff5ad2'], i;
      for (i = 0; i < 8; i++) {
        var a0 = TAU * i / 8, a1 = TAU * (i + 1) / 8;
        var w = sh().M(cx, cy).L(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r).A(cx, cy, r, a0, a1).Z();
        cel(c, w, cols[i], { off: 1, hl: 0.25, lw: 0.5 });
      }
      var rim = sh().O(cx, cy, r + 2.6).O(cx, cy, r).EO();
      gold(c, rim, { off: 1, shine: 0 });
      for (i = 0; i < 8; i++) { var a = TAU * (i + 0.5) / 8; gold(c, sh().O(cx + Math.cos(a) * (r + 3.6), cy + Math.sin(a) * (r + 3.6), 2.2), { off: 0.5, shine: 0 }); }
      gold(c, sh().O(cx, cy, 4.4), { off: 1 });
      cel(c, sh().O(cx, cy, 2), '#ff4d6d', { off: 0.5, hl: 0.8, lw: 0.5 });
    } }],
    draw: function (c, L) {
      var HAIR = '#ff9ec8', DR = '#fff6e4';
      var B = L.B();
      glowDot(B, 2, -104, 22, '#ffe28a', 0.7);
      var hb = sh().M(-22, -86).C(-38, -72, -36, -44, -30, -22).Q(-24, -18, -20, -24).Q(-22, -32, -14, -34).Q(-14, -42, -6, -46).L(20, -46).Q(28, -40, 28, -28).Q(36, -52, 27, -82).Z();
      cel(c, hb, HAIR, { off: 3, dark: '#d0609a' });
      arm(c, SBX, SBY, -18, -27, SKIN, SKIN, { r: 4 });
      gold(c, sh().K(-15, -33, -17, -29, 4.4, 4.4), { off: 0.6, shine: 0 });
      var rb = robeSh(11, 20, -51);
      cel(c, rb, DR, { off: 3.4, dark: '#e0c08a', hl: 0.4 });
      c.save(); c.clip(rb.p);
      gold(c, sh().R(-24, -9, 50, 4, 1), { off: 0.6, shine: 0 });
      line(c, sh().M(-6, -28).Q(-8, -16, -12, -4).M(8, -28).Q(10, -16, 14, -4), rgba('#d8b070', 0.7), 0.8);
      c.restore();
      ink(c, rb);
      gold(c, sh().M(-13, -32).Q(1, -27, 15, -32).L(15, -27).Q(1, -22, -13, -27).Z(), { off: 0.8 });
      cel(c, sh().O(1, -29.5, 2.4), '#5cf08a', { off: 0.6, hl: 0.8, lw: 0.6 });
      gold(c, sh().M(-11, -51).L(-5, -51).L(7, -36).L(3, -34).Z(), { off: 0.5, shine: 0 });
      var hs = head(c);
      var hf = sh().M(-26, -56).C(-30, -84, -14, -95, 2, -95).C(20, -95, 32, -82, 27, -56).Q(24, -68, 20, -74).Q(14, -70, 6, -76).Q(8, -81, 6, -85).Q(-2, -78, -10, -75).Q(-16, -70, -19, -62).Q(-23, -60, -26, -56).Z();
      castShadow(c, hs, hf, skinDark(SKIN), 2.4, 0.4);
      cel(c, hf, HAIR, { off: 2.6, dark: '#d0609a', hl: 0.55 });
      // four-leaf clover pin
      for (var i = 0; i < 4; i++) { var a = TAU * i / 4 + 0.4; cel(c, sh().O(-18 + Math.cos(a) * 3, -80 + Math.sin(a) * 3, 2.8), '#5cd65c', { off: 0.6, hl: 0.4, lw: 0.6 }); }
      eyes(c, { iris: '#ff7ab0', lashes: 1 });
      blush(c, { a: 0.6 });
      mouth(c, 'smile');
      // halo
      var halo = sh().E(2, -103, 17, 5.2).E(2, -103, 12.5, 3.2).EO();
      gold(c, halo, { off: 0.8 });
      arm(c, SFX, SFY, 18, -33, SKIN, SKIN, { r: 4 });
      gold(c, sh().K(15, -35, 17, -34, 4.4, 4.4), { off: 0.6, shine: 0 });
    } });

  // ───── M: 신화 ─────
  function isoCube(c, x, y, s, top, left, right, pipCol, pips) {
    var tp = sh().P([x, y - s, x + s * 0.95, y - s * 0.5, x, y, x - s * 0.95, y - s * 0.5]);
    var lf = sh().P([x - s * 0.95, y - s * 0.5, x, y, x, y + s * 1.05, x - s * 0.95, y + s * 0.55]);
    var rt = sh().P([x + s * 0.95, y - s * 0.5, x, y, x, y + s * 1.05, x + s * 0.95, y + s * 0.55]);
    cel(c, lf, left, { off: s * 0.08, dk: 0.25, hl: 0.15, lw: 0.8 });
    cel(c, rt, right, { off: s * 0.08, dk: 0.25, hl: 0.1, lw: 0.8 });
    cel(c, tp, top, { off: s * 0.08, dk: 0.2, hl: 0.5, lw: 0.8 });
    var pc = pipCol || '#e8304a', r = s * 0.13;
    var dot = function (px, py, sx) { var e = sh().E(px, py, r * (sx || 1), r * 0.62); c.fillStyle = pc; c.fill(e.p); };
    (pips || [1, 2, 3])[0] && dot(x, y - s * 0.5, 1.3);
    // left face: 2
    var lp = function (u, v) { return [x - s * 0.95 + (s * 0.95) * u, y - s * 0.5 + s * 0.5 * u + s * 1.05 * v]; };
    var rp = function (u, v) { return [x + (s * 0.95) * u, y + s * 0.5 * -u + s * 1.05 * v]; };
    [[0.3, 0.3], [0.7, 0.7]].forEach(function (q) { var p = lp(q[0], q[1]); var e = sh().E(p[0], p[1], r * 0.62, r * 0.85, 0.5); c.fillStyle = pc; c.fill(e.p); });
    [[0.3, 0.25], [0.5, 0.5], [0.7, 0.75]].forEach(function (q) { var p = rp(q[0], q[1]); var e = sh().E(p[0], p[1], r * 0.62, r * 0.85, -0.5); c.fillStyle = pc; c.fill(e.p); });
  }

  U('dragon', { r: 4, line: 'M', name: '드래곤 로드', box: [-64, -128, 64, 12],
    fx: [{ x: 42, y: -56, s: 9, c: '#ffb43a', sp: 7 }],
    parts: [-1, 1].map(function (sd) {
      var pv = sd < 0 ? [-12, -58] : [6, -62];
      return { z: -1, pv: pv, box: sd < 0 ? [-64, -112, -6, -40] : [-2, -118, 50, -48], anim: sd < 0 ? 'slowL' : 'slowR', draw: function (c) {
        var w = sd < 0
          ? sh().M(-10, -60).C(-20, -84, -40, -104, -58, -106).Q(-54, -96, -60, -88).Q(-50, -86, -52, -76).Q(-42, -76, -42, -64).Q(-30, -66, -26, -52).Q(-18, -56, -10, -50).Z()
          : sh().M(4, -64).C(10, -88, 26, -110, 44, -114).Q(42, -102, 48, -94).Q(38, -92, 40, -82).Q(32, -82, 32, -70).Q(22, -72, 20, -58).Q(12, -62, 4, -56).Z();
        cel(c, w, '#ff7a4a', { off: 3, dark: '#c0303a', top: '#ffb070', hl: 0.3 });
        var bone = sd < 0 ? sh().M(-10, -58).C(-22, -82, -40, -102, -58, -106) : sh().M(4, -62).C(12, -86, 26, -108, 44, -114);
        line(c, bone, OUT, 3.2); line(c, bone, '#c8283a', 1.8);
        line(c, sd < 0 ? sh().M(-30, -86).Q(-36, -78, -42, -64).M(-40, -96).Q(-48, -88, -52, -76) : sh().M(18, -92).Q(26, -84, 32, -70).M(30, -104).Q(36, -96, 40, -82), rgba('#c0303a', 0.9), 0.8);
      } };
    }),
    draw: function (c, L) {
      var RED = '#e8333f', RD = '#a01c34', BEL = '#ffd28a', i;
      var tail = sh().M(-14, -14).C(-30, -10, -44, -18, -48, -32).C(-50, -38, -46, -42, -42, -38).C(-40, -26, -30, -22, -14, -24).Z();
      cel(c, tail, RED, { off: 2.4, dark: RD });
      cel(c, sh().P([-44, -38, -54, -46, -46, -50, -40, -44]), '#ffd28a', { off: 1, hl: 0.4 });
      both(function (sd) {
        cel(c, sh().E(sd * 12 + 1, -12, 10, 9), RED, { off: 2, dark: RD });
        cel(c, sh().E(sd * 12 + 4, -3, 8.5, 4.5), RED, { off: 1.2, dark: RD });
        for (i = 0; i < 3; i++) flat(c, sh().P([sd * 12 + 6 + i * 3.4, -1, sd * 12 + 8 + i * 3.4, 1.6, sd * 12 + 4.6 + i * 3.4, 1.6]), '#fff6e0', 0.5);
      });
      var body = sh().B([-18, -50, -24, -30, -18, -8, 1, -2, 20, -8, 25, -30, 17, -50, 0, -56], 1);
      cel(c, body, RED, { off: 4, dark: RD, lt: 0.3 });
      var belly = sh().E(4, -26, 12, 18);
      cel(c, belly, BEL, { off: 2, dark: '#e8a050', hl: 0.4, lw: 0.8 });
      c.save(); c.clip(belly.p); for (i = 0; i < 4; i++) line(c, sh().M(-10, -38 + i * 8).Q(4, -34 + i * 8, 18, -38 + i * 8), rgba('#c07a30', 0.7), 0.6); c.restore();
      // tiny knight rider (behind the head)
      cel(c, sh().R(-22, -86, 15, 14, 4), '#3a6ad8', { off: 1.4 });
      var rh = sh().O(-15, -92, 9.5);
      metal(c, rh, '#c9d2de', { off: 1.6 });
      flat(c, sh().R(-12, -94.5, 10, 3.4, 1.4), '#1b1030', 0);
      flat(c, sh().O(-7.5, -92.8, 0.9), '#8fe8ff', 0); flat(c, sh().O(-4, -92.8, 0.9), '#8fe8ff', 0);
      cel(c, sh().M(-16, -101).C(-24, -112, -34, -108, -38, -100).C(-30, -102, -24, -100, -18, -96).Z(), '#ff3a4a', { off: 1.2 });
      line(c, sh().M(-6, -80).L(10, -120), OUT, 2.2); line(c, sh().M(-6, -80).L(10, -120), '#c9a46a', 1.1);
      cel(c, sh().P([9, -119, 24, -114, 11, -108]), '#ffd34a', { off: 0.8, hl: 0.4 });
      // head
      both(function (sd) {
        var hx = sd < 0 ? -6 : 8;
        cel(c, sh().M(hx - 4, -76).Q(hx - 10, -92, hx - 20, -98).Q(hx - 10, -94, hx + 4, -80).Z(), '#fff0d0', { off: 1.4, dk: 0.25 });
      });
      var hd = sh().B([-14, -64, -10, -78, 4, -84, 18, -80, 28, -70, 40, -62, 40, -50, 28, -46, 10, -46, -8, -52], 1);
      cel(c, hd, RED, { off: 4, dark: RD, lt: 0.35 });
      flat(c, sh().E(33, -55, 7, 5), mix(RED, '#ffb070', 0.35), 0);
      flat(c, sh().E(36, -60, 1.4, 1), RD, 0); flat(c, sh().E(31, -61, 1.4, 1), RD, 0);
      eyes(c, { cx: 6, cy: -66, gap: 0.9, iris: '#ffb400', s: 1.05 });
      blush(c, { cx: 6, cy: -56, gap: 0.95, a: 0.6 });
      line(c, sh().M(16, -51).Q(26, -46, 36, -50), OUT, 0.9);
      flat(c, sh().P([24, -49.5, 26, -45.5, 28, -49.5]), '#ffffff', 0.5);
      for (i = 0; i < 3; i++) cel(c, sh().P([-12 - i * 2, -70 + i * 8, -18 - i * 2.4, -66 + i * 8, -12 - i * 2, -62 + i * 8]), '#ffd28a', { off: 0.6, lw: 0.7 });
      both(function (sd) { cel(c, sh().K(sd * 14 + 6, -44, sd * 18 + 10, -34, 3.6, 3.2), RED, { off: 1, dark: RD }); });
    } });

  U('chrono', { r: 4, line: 'M', name: '시간술사', box: [-62, -128, 62, 12],
    fx: [{ x: 26, y: -34, s: 9, c: '#fff3a0', sp: 3 }],
    parts: [
      { z: -1, pv: [0, -72], box: [-52, -124, 52, -20], draw: function (c, L) {
        var cx = 0, cy = -72, i;
        glowDot(L.B(), cx, cy, 62, '#ffd84a', 0.35);
        var rim = sh().O(cx, cy, 48);
        gold(c, rim, { off: 4 });
        for (i = 0; i < 12; i++) { var a = TAU * i / 12; gold(c, sh().O(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48, i % 3 ? 2.4 : 3.8), { off: 0.6, shine: 0 }); }
        var face = sh().O(cx, cy, 40);
        var g = c.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, 40);
        g.addColorStop(0, '#3a52b8'); g.addColorStop(1, '#141c4a');
        c.fillStyle = g; c.fill(face.p); ink(c, face, 0.8);
        line(c, sh().O(cx, cy, 34), rgba('#ffd84a', 0.55), 0.6);
        for (i = 0; i < 12; i++) {
          var b = TAU * i / 12 - Math.PI / 2, r1 = i % 3 ? 32 : 28;
          line(c, sh().M(cx + Math.cos(b) * r1, cy + Math.sin(b) * r1).L(cx + Math.cos(b) * 37.5, cy + Math.sin(b) * 37.5), '#ffd84a', i % 3 ? 0.9 : 1.8);
        }
        for (i = 0; i < 16; i++) { var sa = i * 2.39996, sr = 8 + (i * 7.3) % 24; flat(c, sh().O(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 0.7), rgba('#ffffff', 0.7), 0); }
      } },
      { z: -1, pv: [0, -72], box: [-7, -116, 7, -64], anim: function (t, a, o) { o.r = t * 0.9 + a * 6; }, draw: function (c) {
        gold(c, sh().M(-2.6, -70).L(-2, -106).L(0, -113).L(2, -106).L(2.6, -70).Z(), { off: 0.5, shine: 0 });
      } },
      { z: -1, pv: [0, -72], box: [-7, -106, 7, -64], anim: function (t, a, o) { o.r = 2.1 + t * 0.075; }, draw: function (c) {
        gold(c, sh().M(-3.6, -70).L(-3, -96).L(0, -103).L(3, -96).L(3.6, -70).Z(), { off: 0.6, shine: 0 });
        gold(c, sh().O(0, -72, 3.6), { off: 0.6 });
      } }
    ],
    draw: function (c, L) {
      var ROBE = '#2b3c8f', GOLD = '#ffcf4a';
      var hb = hoodBackSh();
      cel(c, hb, dk(ROBE, 0.15), { off: 3 });
      arm(c, SBX, SBY, -18, -27, ROBE, SKIN, { r: 5.2, cuff: GOLD });
      var rb = robeSh(11, 21, -51);
      cel(c, rb, ROBE, { off: 3.4, lt: 0.3 });
      c.save(); c.clip(rb.p);
      gold(c, sh().R(-26, -8, 52, 3.6, 1), { off: 0.6, shine: 0 });
      line(c, sh().M(1, -48).L(1, -9), GOLD, 1);
      c.restore();
      ink(c, rb);
      cel(c, sh().M(-14, -52).Q(1, -46, 16, -52).L(16, -44).Q(1, -38, -14, -44).Z(), dk(ROBE, 0.05), { off: 1.4 });
      gold(c, sh().O(1, -44, 3.2), { off: 0.8 });
      var hs = head(c);
      var hair = sh().M(-20, -66).Q(-18, -82, -4, -86).Q(12, -88, 22, -72).Q(16, -74, 12, -68).Q(8, -76, 2, -70).Q(-4, -76, -8, -68).Q(-14, -74, -20, -66).Z();
      castShadow(c, hs, hair, skinDark(SKIN), 2.6, 0.45);
      cel(c, hair, '#cfd8ff', { off: 1.8, dark: '#8a96d8' });
      eyes(c, { iris: '#ffb400', lashes: 1 });
      blush(c, { a: 0.45 });
      mouth(c, 'smile');
      var hf = hoodFrontSh(-60);
      cel(c, hf, ROBE, { off: 2.4 });
      line(c, sh().M(-21.5, -62).C(-22, -79, -12, -89.5, 2, -89.5).C(15, -89.5, 25, -80, 24.5, -64), GOLD, 0.9);
      // hourglass
      gold(c, sh().R(18, -48, 16, 4, 1.6), { off: 0.6 });
      gold(c, sh().R(18, -22, 16, 4, 1.6), { off: 0.6 });
      var gl = sh().M(20, -44).Q(20, -36, 26, -35).Q(20, -34, 20, -22).L(32, -22).Q(32, -34, 26, -35).Q(32, -36, 32, -44).Z();
      c.fillStyle = 'rgba(200,240,255,0.65)'; c.fill(gl.p);
      flat(c, sh().M(21.5, -22).Q(22, -28, 26, -29).Q(30, -28, 30.5, -22).Z(), '#ffcf4a', 0);
      flat(c, sh().M(23, -42).L(29, -42).Q(27, -38, 26, -36).Q(25, -38, 23, -42).Z(), '#ffcf4a', 0);
      ink(c, gl, 0.8);
      arm(c, SFX, SFY, 22, -29, ROBE, SKIN, { r: 5.2, cuff: GOLD });
    } });

  U('zeus', { r: 4, line: 'M', name: '천둥신', box: [-62, -124, 66, 12],
    fx: [{ x: 45, y: -108, s: 11, c: '#fff36a', sp: 7 }, { x: 23, y: -18, s: 9, c: '#ffffff', sp: 8 }],
    draw: function (c, L) {
      var TAN = '#f6caa0', WH = '#ffffff', GOLD = '#ffcf4a', i;
      var hb = sh().B([-24, -84, -32, -70, -32, -54, -26, -44, -18, -50, -20, -64, -12, -86, 0, -96, 14, -94], 0.9);
      cel(c, hb, '#f4f4fb', { off: 3, dark: '#b4b8d8' });
      arm(c, SBX, SBY, -19, -30, TAN, TAN, { r: 4.8 });
      gold(c, sh().K(-16, -34, -18, -31, 5, 5), { off: 0.5, shine: 0 });
      legs(c, TAN, null);
      var rb = robeSh(12, 20, -51, -10);
      cel(c, rb, WH, { off: 3.4, dark: '#b8c2dc', hl: 0.4 });
      c.save(); c.clip(rb.p);
      line(c, sh().M(-6, -46).Q(-4, -30, -10, -12).M(6, -40).Q(10, -26, 8, -12), rgba('#9aa6c8', 0.7), 0.8);
      c.restore();
      ink(c, rb);
      gold(c, sh().M(-12, -52).L(-4, -52).L(16, -24).L(12, -20).Z(), { off: 0.6 });
      // fluffy cloud base
      var cl = sh().B([-32, -6, -28, -16, -16, -20, -4, -16, 8, -20, 22, -18, 32, -10, 30, 2, 14, 4, -2, 2, -18, 4, -30, 2], 1);
      cel(c, cl, '#ffffff', { off: 3, dark: '#b8c8ec', hl: 0.5 });
      var hs = head(c, TAN);
      var hair = sh().M(-24, -64).Q(-30, -84, -14, -94).Q(2, -100, 18, -94).Q(30, -86, 27, -68).Q(22, -76, 16, -78).Q(10, -74, 4, -78).Q(-4, -74, -10, -78).Q(-16, -74, -18, -70).Q(-22, -70, -24, -64).Z();
      castShadow(c, hs, hair, skinDark(TAN), 2.2, 0.4);
      cel(c, hair, '#f4f4fb', { off: 2.4, dark: '#b4b8d8', hl: 0.55 });
      for (i = 0; i < 7; i++) {
        var a = Math.PI * (1.1 + i * 0.13);
        cel(c, sh().T(2 + Math.cos(a) * 25, -74 + Math.sin(a) * 23, a + Math.PI / 2 + 0.5).E(0, 0, 2.4, 4.6), '#7ad65a', { off: 0.6, hl: 0.4, lw: 0.6 });
      }
      eyes(c, { iris: '#2fa8ff', style: 'determined' });
      brows(c, { bushy: 1, col: '#ffffff', tilt: 2 });
      var bd = sh().B([-18, -58, -22, -44, -14, -30, -6, -24, 2, -28, 8, -22, 16, -28, 24, -40, 22, -58, 10, -52, -6, -52], 0.9);
      cel(c, bd, '#f6f6fc', { off: 2.6, dark: '#b4b8d8', hl: 0.5 });
      line(c, sh().M(-8, -46).Q(-8, -38, -6, -30).M(6, -46).Q(8, -36, 10, -28), rgba('#9aa0c8', 0.7), 0.7);
      mustache(c, HX + 3.5, HY + 13, '#ffffff', 1);
      // golden thunderbolt held high
      glowDot(L.B(), 37, -66, 40, '#fff36a', 0.55);
      var bolt = sh().P([37, -114, 52, -114, 42, -84, 50, -84, 34, -48, 41, -48, 21, -12, 26, -42, 18, -42, 29, -78, 22, -78]);
      gold(c, bolt, { off: 1.6, col: '#ffd84a' });
      line(c, sh().M(44, -110).L(35, -82).L(42, -82).L(29, -52), rgba('#ffffff', 0.8), 0.7);
      arm(c, SFX, SFY, 32, -60, TAN, TAN, { r: 4.8 });
      gold(c, sh().K(26, -55, 29, -58, 5, 5), { off: 0.5, shine: 0 });
    } });

  U('assassin', { r: 4, line: 'M', name: '그림자 암살자', box: [-64, -118, 64, 12],
    parts: [{ z: -1, pv: [-6, -52], box: [-64, -66, 2, -18], anim: 'cape', draw: function (c) {
      var s1 = sh().M(-4, -56).C(-20, -62, -36, -50, -48, -56).Q(-54, -58, -60, -52).Q(-50, -48, -46, -44).C(-34, -40, -18, -48, -4, -46).Z();
      var s2 = sh().M(-4, -50).C(-16, -48, -30, -34, -44, -34).Q(-50, -34, -54, -26).Q(-44, -26, -40, -24).C(-28, -24, -14, -38, -2, -44).Z();
      cel(c, s2, '#7a2ee0', { off: 2, dark: '#4a1a9a' });
      cel(c, s1, '#9a4cff', { off: 2, dark: '#5a22b0' });
    } }],
    draw: function (c, L) {
      var NIN = '#2e2848', ND = '#1a1530', SC = '#9a4cff', B = L.B();
      // back dagger (reverse grip)
      B.save(); B.shadowColor = '#c88aff'; B.shadowBlur = 6 * L.k; B.strokeStyle = 'rgba(200,140,255,0.7)'; B.lineWidth = 4;
      B.beginPath(); B.moveTo(-21, -27); B.lineTo(-30, -8); B.moveTo(23, -31); B.lineTo(42, -20); B.stroke(); B.restore();
      metal(c, sh().P([-20, -28, -23, -26, -31, -6, -27, -8]), '#e6dcff', { off: 0.6 });
      arm(c, SBX, SBY, -19, -29, NIN, ND);
      legs(c, NIN, ND);
      both(function (sd) { line(c, sh().M(sd * 6.5 + 0.5 - 3.5, -14).L(sd * 6.5 + 0.5 + 3.5, -12).M(sd * 6.5 + 0.5 - 3.5, -10).L(sd * 6.5 + 0.5 + 3.5, -8), rgba('#8a82b0', 0.8), 0.7); });
      var ts = torsoSh(11.5, 15.5);
      cel(c, ts, NIN, { off: 2.4, lt: 0.3 });
      line(c, sh().M(-9, -50).L(6, -28).M(10, -50).L(2, -38), rgba(ND, 0.9), 0.8);
      cel(c, sh().R(-16, -27, 32, 5, 1.6), SC, { off: 1, hl: 0.4 });
      head(c, SKIN);
      eyes(c, { style: 'glow', glow: '#ff4dff', L: L, dy: -1 });
      var hood = sh().M(-27, -64).C(-28, -93, -12, -99, 2, -99).C(16, -99, 30, -93, 29, -64).C(29, -53, 26, -46, 20, -43).L(-18, -43).C(-25, -46, -27, -53, -27, -64).Z();
      hood.M(-20, -73).Q(2, -78, 26, -73).L(26, -60).Q(2, -57, -20, -60).Z();
      hood.EO();
      cel(c, hood, NIN, { off: 3, lt: 0.35 });
      cel(c, sh().M(-24, -80).Q(2, -90, 28, -80).L(28, -76).Q(2, -86, -24, -76).Z(), SC, { off: 0.8, hl: 0.4 });
      metal(c, sh().R(-4, -86, 12, 7, 1.6), '#c9d2de', { off: 0.6 });
      // neck scarf wrap
      cel(c, sh().M(-18, -50).Q(1, -42, 22, -50).L(22, -42).Q(1, -35, -18, -42).Z(), SC, { off: 1.4, hl: 0.4 });
      // front dagger
      metal(c, sh().P([24, -33, 26, -29, 44, -19, 41, -23]), '#e6dcff', { off: 0.6 });
      line(c, sh().M(26, -30).L(42, -21), rgba('#ff9aff', 0.9), 0.5);
      arm(c, SFX, SFY, 23, -31, NIN, ND);
    } });

  U('casinoking', { r: 4, line: 'M', name: '카지노 킹', box: [-64, -124, 66, 12],
    fx: [{ x: 26, y: -56, s: 9, c: '#ffffff', sp: 3 }],
    draw: function (c, L) {
      var GS = '#ffcc33', RED = '#c8102e', i;
      var cape = sh().M(-14, -52).C(-32, -44, -36, -20, -34, -2).Q(-10, 4, 18, -2).L(18, -48).Z();
      cel(c, cape, RED, { off: 3 });
      var erm = sh().M(-20, -54).Q(1, -60, 22, -54).Q(24, -46, 20, -44).Q(1, -50, -18, -44).Q(-22, -46, -20, -54).Z();
      cel(c, erm, '#ffffff', { off: 1.6, dk: 0.2 });
      for (i = 0; i < 5; i++) flat(c, sh().P([-14 + i * 8, -52, -13 + i * 8, -48, -15 + i * 8, -48]), '#1b1030', 0);
      arm(c, SBX - 2, SBY + 1, -21, -28, GS, '#ffffff', { r: 5 });
      legs(c, '#8a1a2a', '#ffcc33', { y0: -16 });
      var belly = sh().E(1, -29, 21, 21);
      cel(c, belly, GS, { off: 4, dark: '#c46a16', lt: 0.4, hl: 0.5 });
      flat(c, sh().M(-6, -48).L(1, -36).L(8, -48).Z(), '#ffffff', 0.6);
      for (i = 0; i < 3; i++) cel(c, sh().O(1.5, -32 + i * 7, 1.8), '#e8304a', { off: 0.5, hl: 0.8, lw: 0.6 });
      line(c, sh().M(-14, -42).Q(-6, -26, 2, -24), '#fff3a0', 0.9);
      coinArt(c, null, 2, -24, 4.4, 0);
      var hs = head(c, SKIN, { rx: 26, ry: 23 });
      ear(c, SKIN, -24, -66);
      eyes(c, { style: 'happy', dy: -1 });
      blush(c, { a: 0.75, s: 1.2 });
      mouth(c, 'open', HX + 4, HY + 17, 0.85);
      mustache(c, HX + 4, HY + 12, '#6b4426', 1.1);
      flat(c, sh().E(HX + 4, HY + 9, 2.8, 2.2), mix(SKIN, '#e07a6a', 0.5), 0.6);
      cel(c, sh().M(-24, -76).Q(2, -86, 28, -76).Q(26, -84, 18, -88).Q(2, -92, -14, -88).Q(-22, -84, -24, -76).Z(), '#6b4426', { off: 1.6 });
      crownArt(c, L, 2, -98, 0.5);
      // giant die
      isoCube(c, 32, -42, 14, '#ffffff', '#e6e2f4', '#d2cce8', '#e8304a');
      arm(c, SFX, SFY, 22, -34, GS, '#ffffff', { r: 5 });
      gold(c, sh().O(25, -32, 1.6), { off: 0.4, shine: 0 });
    } });

  U('plague', { r: 4, line: 'M', name: '역병 박사', box: [-64, -120, 66, 12],
    fx: [{ x: 33, y: -16, s: 10, c: '#b4ff8a', sp: 4 }],
    draw: function (c, L) {
      var COAT = '#3a3448', MASK = '#e8dcc0', GL = '#7dff6a', i;
      arm(c, SBX, SBY, -19, -28, COAT, '#2a2430', { r: 5 });
      var rb = robeSh(12, 21, -51);
      cel(c, rb, COAT, { off: 3.4, lt: 0.3 });
      line(c, sh().M(1, -48).L(1, -6), rgba('#1b1030', 0.8), 0.8);
      belt(c, -30, '#5a3a26', '#c9a24a');
      for (i = 0; i < 3; i++) {
        var vx = -12 + i * 7;
        cel(c, sh().R(vx - 2.2, -26, 4.4, 7, 1.6), i === 1 ? '#ff6a9a' : GL, { off: 0.8, hl: 0.6, lw: 0.7 });
        flat(c, sh().R(vx - 1.4, -28, 2.8, 2.4, 0.6), '#8a6a4a', 0.5);
      }
      cel(c, sh().M(-22, -52).Q(-24, -40, -14, -40).L(-14, -50).Z(), dk(COAT, 0.1), { off: 1 });
      cel(c, sh().M(24, -52).Q(26, -40, 16, -40).L(16, -50).Z(), dk(COAT, 0.1), { off: 1 });
      // mask (whole head) + beak
      var hs = head(c, MASK, { dark: '#b8a888' });
      var beak = sh().M(10, -64).C(24, -66, 38, -60, 47, -46).C(40, -50, 30, -50, 14, -50).Z();
      cel(c, beak, MASK, { off: 2, dark: '#b8a888', hl: 0.45 });
      line(c, sh().M(14, -57).Q(28, -57, 44, -48), rgba('#8a7a5a', 0.9), 0.7);
      for (i = 0; i < 4; i++) line(c, sh().M(18 + i * 6, -61 + i * 0.8).L(18 + i * 6, -59 + i * 0.8), rgba('#6a5a3a', 0.9), 0.6);
      both(function (sd) {
        var gx = sd < 0 ? -8 : 12;
        glowDot(L.F(), gx, -67, 9, GL, 0.5);
        gold(c, sh().O(gx, -67, 6.4), { col: '#c9a24a', off: 0.8, shine: 0 });
        cel(c, sh().O(gx, -67, 4.6), GL, { off: 1, dark: '#2a9a3a', lt: 0.5, hl: 0.7 });
      });
      // wide-brim hat
      var brim = sh().E(2, -84, 38, 8.5, -0.04);
      cel(c, brim, '#2a2438', { off: 2.2, lt: 0.35 });
      var crown = sh().M(-18, -86).L(-17, -108).Q(2, -112, 21, -108).L(22, -86).Q(2, -82, -18, -86).Z();
      cel(c, crown, '#2a2438', { off: 2.6, lt: 0.35 });
      cel(c, sh().M(-18, -89).Q(2, -85, 22, -89).L(22, -95).Q(2, -91, -18, -95).Z(), '#5a2a6a', { off: 0.8, hl: 0.3 });
      // green lantern
      line(c, sh().M(30, -34).Q(33, -38, 36, -34), OUT, 1.6);
      glowDot(L.B(), 33, -18, 26, GL, 0.65);
      metal(c, sh().R(27, -33, 12, 4, 1.4), '#4a4458', { off: 0.6 });
      var glass = sh().R(28, -29, 10, 15, 3);
      cel(c, glass, GL, { off: 1.4, dark: '#2a9a3a', lt: 0.6, hl: 0.6 });
      flameArt(c, null, 33, -18, 7, 0);
      metal(c, sh().R(27, -15, 12, 4, 1.4), '#4a4458', { off: 0.6 });
      line(c, sh().M(30, -29).L(30, -14).M(36, -29).L(36, -14), rgba('#2a2438', 0.9), 0.7);
      var F = L.F();
      F.globalAlpha = 0.5;
      [[40, -36, 4], [44, -44, 3], [38, -50, 2.4]].forEach(function (p) { var g2 = F.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2] * 1.6); g2.addColorStop(0, 'rgba(160,255,130,0.9)'); g2.addColorStop(1, 'rgba(160,255,130,0)'); F.fillStyle = g2; F.beginPath(); F.arc(p[0], p[1], p[2] * 1.6, 0, TAU); F.fill(); });
      F.globalAlpha = 1;
      arm(c, SFX, SFY, 31, -36, COAT, '#2a2430', { r: 5 });
    } });

  U('paladin', { r: 4, line: 'M', name: '성기사', box: [-62, -128, 64, 12],
    fx: [{ x: 38, y: -104, s: 11, c: '#ffffff', sp: 4 }],
    parts: [{ z: -1, pv: [-2, -48], box: [-52, -56, 20, 4], anim: 'cape', draw: function (c) {
      var cape = sh().M(-12, -50).C(-28, -46, -40, -28, -46, -4).Q(-36, -6, -30, 0).Q(-22, -4, -14, 2).C(-4, -10, 6, -30, 10, -48).Z();
      cel(c, cape, '#ffffff', { off: 3, dark: '#b8c2e0', hl: 0.4 });
      line(c, sh().M(-46, -4).Q(-36, -6, -30, 0).Q(-22, -4, -14, 2), '#ffcf4a', 1.2);
    } }],
    draw: function (c, L) {
      var G = '#ffcf4a', B = L.B();
      arm(c, SBX, SBY, -18, -28, G, '#e8b030');
      legs(c, '#e8b84a', '#c4881a');
      var sk = sh().M(-15, -27).L(16, -27).L(19, -10).Q(1, -5, -18, -10).Z();
      cel(c, sk, '#ffffff', { off: 2, dark: '#b8c2e0' });
      cel(c, sh().R(-2.5, -26, 6, 18, 1), '#3a6ad8', { off: 0.8, lw: 0.6 });
      var bp = torsoSh(12, 16.5, -51, -24);
      gold(c, bp, { off: 3 });
      line(c, sh().M(1, -48).L(1, -27), rgba('#a8600c', 0.8), 0.8);
      belt(c, -28, '#7a4a1e', '#ffffff');
      var hs = head(c);
      var hair = sh().M(-21, -66).Q(-22, -80, -10, -82).Q(2, -86, 14, -82).Q(24, -78, 24, -66).Q(19, -72, 14, -70).Q(10, -75, 4, -70).Q(-2, -75, -7, -69).Q(-13, -74, -21, -66).Z();
      cel(c, hair, '#ffe08a', { off: 1.6, dark: '#d0a040' });
      eyes(c, { iris: '#2f8fff' });
      brows(c, { dy: -1 });
      blush(c, { a: 0.5 });
      mouth(c, 'smile');
      // winged helm
      var helm = sh().M(-24, -76).C(-25, -96, -9, -102, 2, -102).C(14, -102, 28, -96, 27, -76).Q(2, -84, -24, -76).Z();
      gold(c, helm, { off: 3 });
      line(c, sh().M(2, -101).L(2, -82), rgba('#a8600c', 0.8), 0.8);
      cel(c, sh().P([2, -96, 5, -92, 2, -86, -1, -92]), '#3ad0ff', { off: 0.6, hl: 0.8 });
      both(function (sd) {
        var x = sd < 0 ? -22 : 26;
        var w = sh().M(x, -84).C(x + sd * 8, -96, x + sd * 16, -104, x + sd * 20, -108).Q(x + sd * 16, -98, x + sd * 17, -94).Q(x + sd * 12, -92, x + sd * 12, -88).Q(x + sd * 6, -86, x, -80).Z();
        cel(c, w, '#ffffff', { off: 1.4, dark: '#b8c2e0', hl: 0.5 });
      });
      // kite shield over the body
      var shd = sh().M(-26, -48).Q(-12, -52, 0, -48).Q(2, -26, -13, -12).Q(-28, -26, -26, -48).Z();
      cel(c, shd, '#ffffff', { off: 2.6, dark: '#b8c2e0', hl: 0.5 });
      var rim = sh().M(-26, -48).Q(-12, -52, 0, -48).Q(2, -26, -13, -12).Q(-28, -26, -26, -48).Z().M(-23, -45.5).Q(-26, -26, -13, -15.5).Q(-1, -26, -3, -45.5).Q(-12, -49, -23, -45.5).Z().EO();
      gold(c, rim, { off: 0.8, shine: 0 });
      cel(c, sh().R(-15, -43, 4, 24, 1), '#3a6ad8', { off: 0.6, lw: 0.6 });
      cel(c, sh().R(-21, -36, 16, 4, 1), '#3a6ad8', { off: 0.6, lw: 0.6 });
      gold(c, sh().O(-13, -34, 3), { off: 0.6 });
      // glowing holy sword raised
      B.save(); B.shadowColor = '#fff6a8'; B.shadowBlur = 8 * L.k; B.strokeStyle = 'rgba(255,246,190,0.85)'; B.lineWidth = 7;
      B.beginPath(); B.moveTo(28, -48); B.lineTo(39, -104); B.stroke(); B.restore();
      var blade = sh().M(26, -50).L(36, -103).L(40, -108).L(40.5, -101).L(31, -49).Z();
      metal(c, blade, '#fffbe8', { off: 0.8 });
      line(c, sh().M(29, -52).L(38, -100), rgba('#ffe8a0', 0.9), 0.6);
      gold(c, sh().T(28, -48, 0.19).R(-9, -2.4, 18, 4.8, 2), { off: 0.6 });
      gold(c, sh().T(27, -44, 0.19).R(-2.2, -2, 4.4, 9, 1.4), { off: 0.4, shine: 0 });
      arm(c, SFX, SFY, 26, -41, G, '#e8b030');
    } });

  U('voidmage', { r: 4, line: 'M', name: '공허술사', box: [-62, -126, 66, 12],
    fx: [{ x: -26, y: -96, s: 7, c: '#d8b8ff', sp: 3 }, { x: 4, y: -84, s: 7, c: '#ffffff', sp: 4 }],
    parts: [{ z: 1, pv: [34, -48], box: [16, -66, 52, -30], anim: 'spinFast', draw: function (c, L) {
      var s1 = sh(), i;
      for (i = 0; i < 3; i++) {
        var a = TAU * i / 3;
        s1.M(34 + Math.cos(a) * 6, -48 + Math.sin(a) * 6).Q(34 + Math.cos(a + 1.1) * 15, -48 + Math.sin(a + 1.1) * 15, 34 + Math.cos(a + 2.1) * 16, -48 + Math.sin(a + 2.1) * 16);
      }
      line(c, s1, '#2a0f55', 3.4); line(c, s1, '#c88aff', 1.8);
      for (i = 0; i < 3; i++) { var b = TAU * i / 3 + 2.1; sparkleShape(c, 34 + Math.cos(b) * 16, -48 + Math.sin(b) * 16, 2.6, '#ffffff', 0.95); }
    } }],
    draw: function (c, L) {
      var ROBE = '#3a1a72', i;
      var hb = hoodBackSh([-40, -100]);
      cel(c, hb, dk(ROBE, 0.15), { off: 3 });
      arm(c, SBX, SBY, -18, -27, ROBE, '#efe4ff', { r: 5.2 });
      var rb = robeSh(11, 21, -51);
      var g = c.createLinearGradient(0, -51, 0, 0);
      cel(c, rb, ROBE, { off: 3.4, lt: 0.3 });
      c.save(); c.clip(rb.p);
      g.addColorStop(0, 'rgba(120,60,220,0)'); g.addColorStop(1, 'rgba(160,90,255,0.55)');
      c.fillStyle = g; c.fillRect(-26, -51, 52, 52);
      for (i = 0; i < 22; i++) { var sx = -20 + (i * 17.3) % 40, sy = -46 + (i * 11.7) % 44; flat(c, sh().O(sx, sy, i % 5 ? 0.6 : 1.1), '#ffffff', 0); }
      sparkleShape(c, 8, -20, 3, '#ffffff', 0.9); sparkleShape(c, -10, -34, 2.4, '#e8d0ff', 0.9);
      c.restore();
      ink(c, rb);
      cel(c, sh().M(-14, -52).Q(1, -46, 16, -52).L(16, -44).Q(1, -38, -14, -44).Z(), dk(ROBE, 0.05), { off: 1.4 });
      cel(c, sh().O(1, -44, 2.8), '#c88aff', { off: 0.6, hl: 0.8 });
      var hs = head(c, '#f2e8ff', { dark: '#b9a0e0' });
      var hair = sh().M(-21, -64).Q(-20, -82, -4, -86).Q(12, -88, 22, -72).Q(16, -74, 12, -66).Q(8, -76, 2, -70).Q(-4, -76, -8, -66).Q(-14, -72, -21, -64).Z();
      castShadow(c, hs, hair, '#9a80c8', 2.6, 0.45);
      cel(c, hair, '#d8ccff', { off: 1.8, dark: '#8a7ad0' });
      eyes(c, { iris: '#b35cff', lashes: 1 });
      blush(c, { a: 0.4, col: '#c86aff' });
      mouth(c, 'smirk');
      glowDot(L.F(), 2, -84, 5, '#d8a8ff', 0.8);
      cel(c, sh().P([2, -88, 4, -84, 2, -80, 0, -84]), '#e0c0ff', { off: 0.4, hl: 0.8, lw: 0.5 });
      var hf = hoodFrontSh(-60);
      cel(c, hf, ROBE, { off: 2.4 });
      line(c, sh().M(-21.5, -62).C(-22, -79, -12, -89.5, 2, -89.5).C(15, -89.5, 25, -80, 24.5, -64), '#c88aff', 0.9);
      // void orb
      glowDot(L.B(), 34, -48, 24, '#a060ff', 0.75);
      var orbS = sh().O(34, -48, 8.4);
      var og = c.createRadialGradient(34, -48, 1, 34, -48, 8.4);
      og.addColorStop(0, '#000000'); og.addColorStop(0.7, '#1a0838'); og.addColorStop(1, '#8a4aff');
      c.fillStyle = og; c.fill(orbS.p); ink(c, orbS, 0.9);
      line(c, sh().A(34, -48, 6.4, -2.6, -1.4), rgba('#e8d0ff', 0.8), 0.6);
      arm(c, SFX, SFY, 25, -36, ROBE, '#efe4ff', { r: 5.2 });
    } });

  // ═════════════════════════════ MONSTERS ═════════════════════════════
  var MDEF = {}, MON_ORDER = [];
  /* `hw` = horizontal reach of the drawn art from the anchor x, art units (= % of size), either facing: body + outline
   * at small sizes, gait sway/squash, animated parts and status overlays (shield bubble, aura). Measured from real
   * draws; tests/sprites-test.js re-measures it and fails when the art outgrows (or drifts well inside) the value.
   * Without one it is estimated from the boxes. Read by the renderer to keep big sprites inside the visible field. */
  function MON(id, d) {
    d.id = id; d.box = d.box || [-56, -100, 56, 8];
    if (!(d.hw > 0)) { var ub = unionBox(d, 6); d.hw = Math.max(-ub[0], ub[2]) + 6; }
    MDEF[id] = d; MON_ORDER.push(id);
  }

  // ── status overlay sprites (built per rig bucket, cached on the rig) ──
  function stSprite(rig, name, def) {
    var v = rig.st[name];
    if (v) return v;
    var M = rig.M, hb = def.hb || [36, 70];
    switch (name) {
      case 'star':
        v = comp(function (c) { cel(c, sh().St(0, 0, 5, 10, 4.6), '#ffe14a', { off: 1.6, hl: 0.7, dark: '#f08a12' }); }, [-11, -11, 11, 11], M);
        break;
      case 'bubble':
        v = comp(function (c) {
          var s = sh().O(0, 0, 4.6);
          var g = c.createRadialGradient(-1.4, -1.6, 0.4, 0, 0, 4.6);
          g.addColorStop(0, '#eaffd8'); g.addColorStop(0.5, '#8cf05a'); g.addColorStop(1, '#3fa52e');
          c.fillStyle = g; c.fill(s.p); ink(c, s, 0.8, '#1f5a1c');
          c.fillStyle = '#ffffff'; c.fill(sh().O(-1.6, -1.8, 1.2).p);
        }, [-6, -6, 6, 6], M, 0, true);
        break;
      case 'flame':
        v = comp(function (c, L) {
          glowDot(L.B(), 0, -5, 10, '#ff7a1a', 0.55);
          var o1 = sh().M(0, -15).C(3, -10, 7, -6, 6.5, -1.5).C(6, 3, 3, 4.5, 0, 4.5).C(-3, 4.5, -6, 3, -6.5, -1.5).C(-7, -5, -2, -8, 0, -15).Z();
          var g = c.createLinearGradient(0, -15, 0, 4);
          g.addColorStop(0, '#ffb43a'); g.addColorStop(1, '#ff4a1a');
          c.fillStyle = g; c.fill(o1.p); ink(c, o1, 0.7, '#a8200c');
          var o2 = sh().M(0, -7).C(2, -4, 3.6, -2, 3.2, 0.5).C(3, 2.6, 1.4, 3.2, 0, 3.2).C(-1.4, 3.2, -3, 2.6, -3.2, 0.5).C(-3.4, -2, -1, -3, 0, -7).Z();
          c.fillStyle = '#fff3a0'; c.fill(o2.p);
        }, [-9, -17, 9, 7], M, 2, true);
        break;
      case 'flake':
        v = comp(function (c) { snowflake(c, 0, 0, 5.2, '#e6fbff', 0.8); }, [-7, -7, 7, 7], M, 0, true);
        break;
      case 'crack':
        v = comp(function (c) {
          var s = sh().M(0, -8).Q(6, -6.5, 7.5, -7).Q(8, 2, 0, 8).Q(-8, 2, -7.5, -7).Q(-6, -6.5, 0, -8).Z();
          cel(c, s, '#a9b6c8', { off: 1.4, hl: 0.5, dk: 0.4 });
          line(c, sh().M(1, -8).L(-1.5, -3).L(2, -0.5).L(-0.5, 4).L(1, 8), '#2a1a3a', 1.3);
          line(c, sh().M(1, -8).L(-1.5, -3).L(2, -0.5).L(-0.5, 4).L(1, 8), '#ff5a3a', 0.6);
          flat(c, sh().P([8.5, -9, 12, -10, 11, -6.5]), '#a9b6c8', 0.5);
        }, [-9, -11, 13, 10], M);
        break;
      case 'ice':
        v = comp(function (c) {
          var w = hb[0] + 8, h = hb[1] + 10;
          var s = sh().R(-w, -h, w * 2, h + 4, 8);
          var g = c.createLinearGradient(-w, -h, w, 4);
          g.addColorStop(0, 'rgba(225,250,255,0.78)'); g.addColorStop(0.45, 'rgba(140,215,255,0.5)'); g.addColorStop(1, 'rgba(90,170,240,0.62)');
          c.fillStyle = g; c.fill(s.p);
          line(c, s, 'rgba(40,110,190,0.95)', 1.4);
          line(c, sh().R(-w + 3, -h + 3, w * 2 - 6, h - 2, 6), 'rgba(255,255,255,0.7)', 0.8);
          c.save(); c.clip(s.p);
          c.fillStyle = 'rgba(255,255,255,0.55)';
          c.fill(sh().P([-w, -h * 0.2, -w * 0.2, -h, -w * 0.02, -h, -w, -h * 0.02]).p);
          c.fill(sh().P([-w * 0.55, 4, w * 0.4, -h, w * 0.5, -h, -w * 0.45, 4]).p);
          c.restore();
          line(c, sh().M(w * 0.3, -h * 0.55).L(w * 0.55, -h * 0.4).L(w * 0.45, -h * 0.2), 'rgba(255,255,255,0.9)', 0.8);
          twinkle(c, -w * 0.55, -h * 0.8, 3.4);
        }, [-hb[0] - 10, -hb[1] - 12, hb[0] + 10, 6], M, 0, true);
        break;
      case 'shield':
        v = comp(function (c) {
          var r = Math.max(hb[0], hb[1] * 0.55) + 8;
          var s = sh().O(0, 0, r);
          var g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r);
          g.addColorStop(0, 'rgba(120,220,255,0.05)'); g.addColorStop(0.85, 'rgba(140,230,255,0.32)'); g.addColorStop(1, 'rgba(210,250,255,0.7)');
          c.fillStyle = g; c.fill(s.p);
          line(c, s, 'rgba(120,230,255,0.95)', 1.2);
          c.save(); c.clip(s.p); c.globalAlpha = 0.6; c.fillStyle = '#ffffff';
          c.fill(sh().E(-r * 0.42, -r * 0.5, r * 0.3, r * 0.14, -0.6).p); c.restore();
          line(c, sh().A(0, 0, r - 3, Math.PI * 0.15, Math.PI * 0.45), 'rgba(255,255,255,0.75)', 1);
        }, [-hb[0] - 12, -hb[1] * 0.55 - 12, hb[0] + 12, hb[1] * 0.55 + 12].map(function (v, i) { var r = Math.max(hb[0], hb[1] * 0.55) + 10; return i < 2 ? -r : r; }), M, 0, true);
        break;
    }
    rig.st[name] = v;
    return v;
  }
  /** Crowd LOD (o.lod ≥ 1): one unscaled (1:1, pixel-snapped) sprite per status; slow/poison rely on the body tint. */
  function statusLite(ctx, def, rig, m, gx, gy, u, su, t, fxm, A0) {
    var hb = def.hb || [36, 70], hw = hb[0], hh = hb[1], head = def.head || [0, -hh], th, c2;
    if (fxm & 32) { mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy); msc(u, u); ctx.globalAlpha = A0 * 0.92; blit(ctx, stSprite(rig, 'ice', def)); }
    if (fxm & 4) {
      c2 = (t * 0.85) % 1;
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx + Math.sin(t * 3) * 3 * su, gy + (-hh * 0.55 - c2 * hh * 0.6) * su); msc(u, u);
      ctx.globalAlpha = A0 * (c2 < 0.8 ? 1 : (1 - c2) * 5); blit(ctx, stSprite(rig, 'bubble', def));
    }
    if (fxm & 8) {
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - hh * 0.36 * su); msc(u, u);
      ctx.globalAlpha = A0 * (0.8 + 0.2 * Math.sin(t * 31)); blit(ctx, stSprite(rig, 'flame', def));
    }
    if (fxm & 16) { mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx + hw * 0.78 * su, gy - hh * 0.86 * su); msc(u, u); ctx.globalAlpha = A0; blit(ctx, stSprite(rig, 'crack', def)); }
    if (fxm & 64) { mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - hh * 0.5 * su); msc(u, u); ctx.globalAlpha = A0 * 0.9; blit(ctx, stSprite(rig, 'shield', def)); }
    if (fxm & 2) {
      th = t * 5.5;
      mset(m.a, m.b, m.c, m.d, m.e, m.f);
      mtr(gx + (head[0] + Math.cos(th) * Math.max(16, hw * 0.65)) * su, gy + (head[1] - 6 + Math.sin(th) * 5.5) * su); msc(u, u);
      ctx.globalAlpha = A0; blit(ctx, stSprite(rig, 'star', def));
    }
    ctx.globalAlpha = A0;
  }
  function statusOverlays(ctx, def, rig, m, gx, gy, u, su, t, fxm, A0) {
    var hb = def.hb || [36, 70], hw = hb[0], hh = hb[1], i, s, th, c2, img;
    var head = def.head || [0, -hh];
    if (fxm & 32) {
      img = stSprite(rig, 'ice', def);
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy); msc(u, u); ctx.globalAlpha = A0 * 0.92; blit(ctx, img);
    }
    if (fxm & 1) {
      img = stSprite(rig, 'flake', def);
      for (i = 0; i < 2; i++) {
        th = t * 1.7 + i * Math.PI;
        s = 0.75 + 0.2 * Math.sin(th * 2);
        mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx + Math.cos(th) * hw * 0.95 * su, gy + (-hh * 0.28 + Math.sin(th) * 5) * su); msc(u * s, u * s);
        ctx.globalAlpha = A0 * (0.7 + 0.3 * Math.sin(th)); blit(ctx, img);
      }
    }
    if (fxm & 4) {
      img = stSprite(rig, 'bubble', def);
      for (i = 0; i < 3; i++) {
        c2 = (t * 0.85 + i / 3) % 1;
        s = 0.55 + c2 * 0.65;
        mset(m.a, m.b, m.c, m.d, m.e, m.f);
        mtr(gx + ((i - 1) * hw * 0.5 + Math.sin(t * 3 + i * 2) * 3) * su, gy + (-hh * 0.5 - c2 * hh * 0.7) * su); msc(u * s, u * s);
        ctx.globalAlpha = A0 * (c2 < 0.8 ? 1 : (1 - c2) * 5); blit(ctx, img);
      }
    }
    if (fxm & 8) {
      img = stSprite(rig, 'flame', def);
      for (i = 0; i < 3; i++) {
        s = 0.85 + 0.22 * Math.sin(t * 17 + i * 2.1);
        mset(m.a, m.b, m.c, m.d, m.e, m.f);
        mtr(gx + (i - 1) * hw * 0.55 * su, gy + (-hh * (i === 1 ? 0.42 : 0.16)) * su); msc(u * s * (1 + 0.1 * Math.sin(t * 23 + i)), u * s);
        ctx.globalAlpha = A0 * (0.85 + 0.15 * Math.sin(t * 31 + i)); blit(ctx, img);
      }
    }
    if (fxm & 16) {
      img = stSprite(rig, 'crack', def);
      s = 1 + 0.08 * Math.sin(t * 6);
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx + hw * 0.78 * su, gy + -hh * 0.86 * su); msc(u * s, u * s);
      ctx.globalAlpha = A0; blit(ctx, img);
    }
    if (fxm & 64) {
      img = stSprite(rig, 'shield', def);
      s = 1 + 0.035 * Math.sin(t * 5);
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - hh * 0.5 * su); msc(u * s, u * s);
      ctx.globalAlpha = A0 * (0.85 + 0.15 * Math.sin(t * 3)); blit(ctx, img);
    }
    if (fxm & 2) {
      img = stSprite(rig, 'star', def);
      for (i = 0; i < 3; i++) {
        th = t * 5.5 + i * TAU / 3;
        s = 0.7 + 0.25 * Math.sin(th);
        mset(m.a, m.b, m.c, m.d, m.e, m.f);
        mtr(gx + (head[0] + Math.cos(th) * Math.max(16, hw * 0.65)) * su, gy + (head[1] - 6 + Math.sin(th) * 5.5) * su); msc(u * s, u * s);
        ctx.globalAlpha = A0 * (0.75 + 0.25 * Math.sin(th)); blit(ctx, img);
      }
    }
    ctx.globalAlpha = A0;
  }

  /** Generic face for monsters (positions explicit). */
  function mface(c, x, y, o) {
    o = o || NOOPT;
    eyes(c, { cx: x, cy: y, gap: o.gap || 1, s: o.s || 1, iris: o.iris || '#2a1a40', style: o.style, glow: o.glow, L: o.L, w: o.w, lashes: o.lashes });
    if (o.blush !== 0) blush(c, { cx: x, cy: y + 8 * (o.s || 1), gap: o.gap || 1, a: o.blush || 0.55, s: o.s || 1 });
    if (o.mouth) mouth(c, o.mouth, x + 2.5 * (o.gap || 1), y + (o.my || 12) * (o.s || 1), o.ms || o.s || 1);
  }

  MON('slime', { name: '슬라임', gait: 'hop', hopH: 11, stride: 0.55, shadow: 0.9, hb: [40, 64], hw: 54, head: [2, -62], box: [-48, -84, 48, 6],
    draw: function (c, L) {
      var GR = '#62dc5a';
      var body = sh().M(-41, -7).C(-45, -30, -30, -53, -11, -60).Q(-3, -64, 1, -76).Q(6, -65, 13, -60).C(31, -53, 45, -30, 41, -7).Q(39, 1, 28, 1).L(-28, 1).Q(-39, 1, -41, -7).Z();
      cel(c, body, GR, { off: 5, dark: '#2c9a52', lt: 0.25, hl: 0 });
      c.save(); c.clip(body.p);
      var sg = c.createRadialGradient(4, -10, 2, 4, -10, 34);
      sg.addColorStop(0, 'rgba(210,255,170,0.6)'); sg.addColorStop(1, 'rgba(210,255,170,0)');
      c.fillStyle = sg; c.fillRect(-46, -80, 92, 82);
      c.restore();
      flat(c, sh().E(-20, -38, 6.5, 11, 0.55), rgba('#ffffff', 0.85), 0);
      flat(c, sh().O(-10, -52, 3), rgba('#ffffff', 0.9), 0);
      flat(c, sh().E(26, -12, 5, 2.4, -0.5), rgba('#ffffff', 0.35), 0);
      mface(c, 1, -28, { s: 1.2, iris: '#1d5a2a', mouth: 'open', my: 12, ms: 1 });
      ink(c, body, 0);
    } });

  MON('bat', { name: '박쥐', gait: 'fly', lift: 14, stride: 0.5, shadow: 0.6, hb: [24, 64], hw: 86, head: [0, -78], box: [-26, -100, 26, -30],
    parts: [-1, 1].map(function (sd) {
      return { z: -1, pv: [sd * 13, -62], box: sd < 0 ? [-82, -96, -8, -36] : [8, -96, 82, -36], anim: sd < 0 ? 'wingL' : 'wingR', draw: function (c) {
        var X = function (v) { return v * sd; };
        var w = sh().M(X(12), -66).Q(X(32), -88, X(58), -86).Q(X(74), -84, X(79), -70).Q(X(70), -68, X(67), -58).Q(X(60), -63, X(53), -52).Q(X(46), -60, X(39), -49).Q(X(32), -58, X(14), -52).Z();
        cel(c, w, '#6a3fb8', { off: 3, dark: '#3e2180', hl: 0.25 });
        line(c, sh().M(X(16), -62).Q(X(40), -78, X(67), -59), rgba(OUT, 0.55), 0.8);
        line(c, sh().M(X(22), -64).Q(X(44), -74, X(53), -53), rgba(OUT, 0.55), 0.8);
        line(c, sh().M(X(18), -62).Q(X(30), -66, X(39), -50), rgba(OUT, 0.55), 0.8);
        cel(c, sh().O(X(58), -86, 2.4), '#e8dcff', { off: 0.6 });
      } };
    }),
    draw: function (c, L) {
      var P = '#9466e0';
      both(function (s) {
        var e = sh().M(s * 4, -74).Q(s * 9, -90, s * 18, -98).Q(s * 22, -86, s * 19, -70).Z();
        cel(c, e, P, { off: 2, dark: '#5a34a8' });
        flat(c, sh().M(s * 9, -76).Q(s * 12, -86, s * 17, -92).Q(s * 18, -84, s * 16, -74).Z(), '#ff9ed2', 0);
      });
      both(function (s) { cel(c, sh().K(s * 6, -40, s * 7, -33, 2.6, 2.2), '#ffcf6a', { off: 0.8 }); });
      var b = sh().E(0, -58, 22, 21);
      cel(c, b, P, { off: 4, dark: '#5a34a8', hl: 0.4 });
      flat(c, sh().E(1, -46, 12, 8), rgba('#ffd9f4', 0.55), 0);
      flat(c, sh().M(-10, -77).Q(-4, -70, 0, -78).Q(4, -70, 10, -77).Q(4, -82, 0, -81).Q(-4, -82, -10, -77).Z(), '#b28cf0', 0);
      mface(c, -1, -60, { s: 1.05, iris: '#ff3a6a', mouth: 'fang', my: 12, blush: 0.6 });
    } });

  MON('goblin', { name: '고블린', gait: 'walk', hopH: 5, stride: 0.42, shadow: 0.7, hb: [30, 86], hw: 61, head: [2, -84], box: [-50, -98, 50, 6],
    draw: function (c, L) {
      var SK = '#7cc44a', SD = '#3f8a3a';
      arm(c, -9, -40, -16, -26, SK, SK, { r: 4 });
      both(function (sd) { cel(c, sh().K(sd * 6 + 1, -18, sd * 7 + 1, -6, 4, 3.6), SK, { off: 1.2, dark: SD }); cel(c, sh().E(sd * 7 + 4, -3.5, 7.5, 4), SK, { off: 1.2, dark: SD }); });
      var tun = sh().M(-11, -44).Q(1, -46, 13, -44).Q(16, -30, 16, -16).L(10, -12).L(6, -17).L(1, -11).L(-4, -17).L(-9, -12).L(-15, -16).Q(-15, -30, -11, -44).Z();
      cel(c, tun, '#9a6236', { off: 2.4 });
      cel(c, sh().R(-15, -27, 31, 4.4, 1.6), '#5a3a20', { off: 0.8 });
      both(function (sd) {
        var e = sd < 0 ? sh().M(-18, -64).Q(-34, -64, -48, -76).Q(-36, -56, -18, -54).Z() : sh().M(22, -66).Q(36, -68, 47, -80).Q(40, -60, 22, -56).Z();
        cel(c, e, SK, { off: 2, dark: SD });
        flat(c, sd < 0 ? sh().M(-22, -61).Q(-32, -62, -42, -71).Q(-32, -59, -22, -57).Z() : sh().M(26, -63).Q(34, -65, 42, -74).Q(36, -61, 26, -59).Z(), '#ffa3a3', 0);
      });
      var hd = sh().E(2, -62, 21, 19);
      cel(c, hd, SK, { off: 3, dark: SD, hl: 0.35 });
      mface(c, 1, -63, { iris: '#ffc21a', style: 'sly', s: 1, blush: 0.4 });
      cel(c, sh().E(6, -55, 4, 3.2), mix(SK, '#3f8a3a', 0.25), { off: 1, dark: SD, lw: 0.8 });
      line(c, sh().M(-6, -48).Q(4, -43, 14, -49), OUT, 0.9);
      flat(c, sh().P([8, -47.4, 10, -43.5, 11.6, -47.8]), '#ffffff', 0.5);
      metal(c, sh().P([22, -34, 26, -32, 40, -44, 37, -46]), '#d8e0ea', { off: 0.6 });
      cel(c, sh().R(19, -36, 6, 4, 1.4), '#6a3a1e', { off: 0.5 });
      arm(c, 10, -40, 21, -31, SK, SK, { r: 4 });
    } });

  MON('turtle', { name: '거북기사', gait: 'heavy', hopH: 2, tilt: 0.05, stride: 0.5, shadow: 0.95, hb: [40, 70], hw: 74, head: [36, -66], box: [-52, -92, 60, 6],
    draw: function (c, L) {
      var SK = '#8fd16a', SD = '#4a9a4a', ST = '#aab6c6', i;
      [[-30, -10], [-16, -8], [18, -8], [30, -10]].forEach(function (p, j) { cel(c, sh().K(p[0], -20, p[0] + 2, -4, 6, 5.4), SK, { off: 1.4, dark: SD }); cel(c, sh().E(p[0] + 3, -2.5, 7, 3.4), SK, { off: 1, dark: SD }); });
      cel(c, sh().P([-40, -22, -50, -16, -40, -14]), SK, { off: 0.8, dark: SD });
      cel(c, sh().M(-40, -16).Q(4, -8, 40, -16).L(40, -24).Q(4, -14, -40, -24).Z(), '#f2d98a', { off: 1.2, dark: '#c8a050' });
      var shell = sh().M(-41, -22).C(-43, -62, -14, -76, 4, -76).C(26, -76, 42, -58, 40, -22).Q(0, -14, -41, -22).Z();
      metal(c, shell, ST, { off: 5, sh: { x: 0.3, y: 0.18, w: 0.18, h: 0.08 } });
      c.save(); c.clip(shell.p);
      var pl = sh().M(-8, -66).L(14, -66).L(22, -46).L(4, -36).L(-14, -46).Z();
      line(c, pl, rgba(OUT, 0.55), 0.9);
      line(c, sh().M(-8, -66).L(-24, -62).M(14, -66).L(28, -56).M(22, -46).L(38, -40).M(4, -36).L(4, -20).M(-14, -46).L(-36, -40), rgba(OUT, 0.5), 0.8);
      c.restore();
      for (i = 0; i < 6; i++) flat(c, sh().O(-30 + i * 12, -24 + Math.abs(i - 2.5) * -0.6, 1.4), '#eef3f8', 0.6);
      metal(c, sh().M(-42, -24).Q(0, -16, 41, -24).L(41, -20).Q(0, -12, -42, -20).Z(), '#7d8899', { off: 1 });
      // head with tiny helmet
      cel(c, sh().K(28, -32, 36, -48, 7, 7), SK, { off: 1.6, dark: SD });
      var hd = sh().E(40, -56, 16, 14);
      cel(c, hd, SK, { off: 2.6, dark: SD, hl: 0.35 });
      mface(c, 38, -55, { gap: 0.8, s: 0.9, iris: '#2a3a1a', mouth: 'smile', my: 11, blush: 0.5 });
      var hel = sh().M(25, -60).C(25, -74, 33, -78, 41, -78).C(50, -78, 57, -72, 56, -60).Q(40, -64, 25, -60).Z();
      metal(c, hel, ST, { off: 2 });
      metal(c, sh().P([39, -78, 42, -88, 45, -78]), '#d8e0ea', { off: 0.6 });
      metal(c, sh().M(52, -62).Q(58, -64, 62, -60).Q(58, -58, 52, -59).Z(), '#7d8899', { off: 0.6 });
    } });

  MON('ghost', { name: '유령', gait: 'float', lift: 10, stride: 0.5, shadow: 0.62, alpha: 0.86, hb: [30, 80], hw: 56, head: [0, -84], box: [-44, -100, 44, 2],
    draw: function (c, L) {
      glowDot(L.B(), 0, -50, 48, '#d8d0ff', 0.35);
      var g = sh().M(-30, -54).C(-30, -82, -14, -94, 2, -94).C(18, -94, 32, -82, 32, -54).L(34, -16).Q(28, -10, 23, -16).Q(17, -8, 11, -15).Q(5, -7, -1, -15).Q(-7, -7, -13, -15).Q(-19, -8, -24, -16).Q(-29, -10, -32, -16).Z();
      cel(c, g, '#f6f4ff', { off: 5, dark: '#b4ace6', hl: 0.6 });
      both(function (sd) { cel(c, sh().E(sd * 33 + 1, -46, 6, 8, sd * 0.5), '#f6f4ff', { off: 1.4, dark: '#b4ace6' }); });
      both(function (sd) {
        var x = sd < 0 ? -9 : 13;
        var e = sh().E(x, -64, 5.4, 7.4);
        flat(c, e, '#2a1a40', 0.6);
        flat(c, sh().O(x - 1.8, -67, 2.1), '#ffffff', 0); flat(c, sh().O(x + 1.8, -61.5, 1), '#ffffff', 0);
      });
      blush(c, { cx: 2, cy: -54, gap: 1, a: 0.6 });
      var m = sh().M(-2, -50).Q(3, -46, 8, -50).Q(7, -42, 3, -42).Q(-1, -42, -2, -50).Z();
      flat(c, m, '#4a2040', 0.7);
      cel(c, sh().E(3.6, -43, 3, 3.4), '#ff8aa8', { off: 0.8, lw: 0.6 });
    } });

  MON('mushroom', { name: '독버섯', gait: 'hop', hopH: 8, stride: 0.5, shadow: 0.85, hb: [38, 84], hw: 58, head: [0, -88], box: [-48, -98, 48, 6],
    draw: function (c, L) {
      var CAP = '#e8333a';
      both(function (sd) { cel(c, sh().E(sd * 9 + 1, -4, 8, 4.6), '#f2dcc0', { off: 1.2, dk: 0.3 }); });
      var stem = sh().M(-18, -48).Q(-22, -24, -16, -8).Q(1, -2, 18, -8).Q(24, -24, 20, -48).Z();
      cel(c, stem, '#fff2dc', { off: 3, dark: '#d8b890', hl: 0.4 });
      both(function (sd) { cel(c, sh().K(sd * 18 + 1, -34, sd * 24 + 1, -24, 3.4, 3), '#fff2dc', { off: 1, dark: '#d8b890' }); });
      mface(c, 0, -32, { iris: '#5a1a2a', style: 'sly', s: 0.9, blush: 0.6, mouth: 'smirk', my: 11 });
      var cap = sh().M(-40, -46).C(-44, -74, -22, -92, 1, -92).C(24, -92, 46, -74, 42, -46).Q(20, -40, 1, -44).Q(-20, -40, -40, -46).Z();
      cel(c, cap, CAP, { off: 5, dark: '#a01a30', lt: 0.3, hl: 0.45 });
      c.save(); c.clip(cap.p);
      [[-24, -66, 6.5], [-4, -82, 5], [14, -68, 7.5], [30, -56, 4.5], [-32, -50, 3.6], [4, -56, 3.2]].forEach(function (p) { cel(c, sh().E(p[0], p[1], p[2], p[2] * 0.85), '#ffffff', { off: 0.8, dk: 0.2, hl: 0.2, lw: 0.6 }); });
      c.restore();
      ink(c, cap);
      flat(c, sh().M(-36, -47).Q(1, -38, 38, -47).Q(1, -43, -36, -47).Z(), '#f6c8b0', 0.6);
    } });

  MON('sporeling', { name: '포자', gait: 'roll', stride: 0.4, shadow: 0.6, hb: [30, 66], hw: 54, head: [0, -70], box: [-44, -86, 44, 4],
    draw: function (c, L) {
      var P = '#ff9ad6';
      var pts = [], i, n = 14;
      for (i = 0; i < n; i++) { var a = TAU * i / n, r = i % 2 ? 31 : 36; pts.push(Math.cos(a) * r, -36 + Math.sin(a) * r * 0.95); }
      var b = sh().B(pts, 1);
      cel(c, b, P, { off: 5, dark: '#d0509a', lt: 0.35, hl: 0.55 });
      for (i = 0; i < 5; i++) flat(c, sh().O(-20 + i * 10, -52 + (i % 2) * 34, 2.2), rgba('#ffffff', 0.55), 0);
      line(c, sh().M(2, -70).Q(4, -80, 12, -84), OUT, 1.6); line(c, sh().M(2, -70).Q(4, -80, 12, -84), '#8ad66a', 0.8);
      cel(c, sh().E(14, -85, 5, 3, -0.4), '#8ad66a', { off: 0.8, lw: 0.7 });
      mface(c, 0, -38, { iris: '#4a1a3a', s: 1.15, mouth: 'o', my: 12, blush: 0.7 });
    } });

  MON('imp', { name: '꼬마악마', gait: 'walk', hopH: 7, stride: 0.38, shadow: 0.66, hb: [28, 88], hw: 61, head: [2, -88], box: [-30, -104, 52, 6],
    parts: [-1, 1].map(function (sd) {
      return { z: -1, pv: [sd * 8, -46], box: sd < 0 ? [-38, -66, -2, -30] : [2, -66, 38, -30], anim: sd < 0 ? 'wingL' : 'wingR', draw: function (c) {
        var X = function (v) { return v * sd; };
        var w = sh().M(X(6), -48).Q(X(18), -64, X(34), -62).Q(X(30), -54, X(32), -46).Q(X(25), -48, X(22), -40).Q(X(16), -44, X(6), -40).Z();
        cel(c, w, '#8a1a3a', { off: 2, dark: '#4a0a20', hl: 0.25 });
      } };
    }),
    draw: function (c, L) {
      var R = '#e8443a', RD = '#a01a2a';
      line(c, sh().M(-10, -18).C(-26, -16, -28, -34, -38, -30), OUT, 2.4);
      line(c, sh().M(-10, -18).C(-26, -16, -28, -34, -38, -30), R, 1.2);
      cel(c, sh().P([-38, -30, -44, -36, -44, -26]), R, { off: 0.6, dark: RD });
      arm(c, -9, -40, -16, -27, R, R, { r: 3.8 });
      both(function (sd) { cel(c, sh().K(sd * 6 + 1, -18, sd * 7 + 1, -6, 4, 3.6), R, { off: 1, dark: RD }); cel(c, sh().E(sd * 7 + 3, -3.5, 6.5, 3.6), '#3a1a2a', { off: 1 }); });
      var bd = sh().E(1, -30, 14, 15);
      cel(c, bd, R, { off: 2.6, dark: RD });
      flat(c, sh().E(2, -27, 8, 9), '#ffb08a', 0.6);
      both(function (sd) {
        var x = sd < 0 ? -12 : 14;
        cel(c, sh().M(x - 5, -76).Q(x + sd * 2, -92, x + sd * 10, -98).Q(x + sd * 4, -88, x + 5, -76).Z(), '#fff0d8', { off: 1.2, dk: 0.3 });
      });
      var hd = sh().E(2, -62, 21, 19);
      cel(c, hd, R, { off: 3, dark: RD, hl: 0.35 });
      mface(c, 1, -63, { iris: '#ffd21a', style: 'sly', blush: 0.35, mouth: 'fang', my: 13 });
      // trident
      metal(c, sh().K(24, -10, 30, -70, 1.6, 1.6), '#3a3448', { off: 0.6 });
      metal(c, sh().M(22, -70).Q(22, -78, 24, -82).L(26, -74).L(30, -86).L(34, -74).L(37, -82).Q(39, -78, 38, -70).Q(30, -66, 22, -70).Z(), '#5a5470', { off: 0.8 });
      arm(c, 10, -40, 24, -33, R, R, { r: 3.8 });
    } });

  MON('golemite', { name: '바위돌이', gait: 'heavy', hopH: 2.5, tilt: 0.07, stride: 0.5, shadow: 0.95, hb: [40, 76], hw: 54, head: [0, -80], box: [-50, -90, 52, 6],
    draw: function (c, L) {
      var RK = '#9a9cae', RD = '#5a5a70', MOSS = '#5cb84a';
      both(function (sd) { cel(c, sh().P([sd * 8 - 7, -16, sd * 8 + 7, -16, sd * 9 + 9, -1, sd * 9 - 8, -1]), RK, { off: 2, dark: RD }); });
      both(function (sd) { cel(c, sh().P([sd * 30 - 8, -50, sd * 30 + 8, -52, sd * 36 + 8, -30, sd * 34 - 4, -22, sd * 26 - 8, -30]), RK, { off: 2.4, dark: RD }); });
      var body = sh().P([-34, -18, -40, -44, -28, -70, -6, -78, 18, -76, 36, -62, 40, -36, 32, -16, 8, -10, -16, -10]);
      cel(c, body, RK, { off: 5, dark: RD, lt: 0.3, hl: 0.4 });
      line(c, sh().M(-28, -44).L(-14, -40).L(-8, -26).M(20, -30).L(30, -40).M(-4, -64).L(6, -56), rgba(OUT, 0.5), 0.9);
      c.save(); c.clip(body.p);
      var moss = sh().M(-34, -64).Q(-20, -84, 4, -82).Q(28, -84, 40, -62).Q(30, -58, 26, -64).Q(20, -58, 14, -64).Q(6, -58, 0, -66).Q(-8, -58, -14, -64).Q(-22, -56, -34, -64).Z();
      cel(c, moss, MOSS, { off: 2, dark: '#2f7a3a', hl: 0.35, lw: 0.8 });
      c.restore();
      ink(c, body);
      cel(c, sh().E(-8, -82, 4, 3), MOSS, { off: 0.6, lw: 0.6 }); cel(c, sh().E(-4, -85, 2.6, 2), '#ff9ad6', { off: 0.4, lw: 0.5 });
      both(function (sd) {
        var x = sd < 0 ? -9 : 13;
        glowDot(L.F(), x, -48, 7, '#ffb43a', 0.6);
        flat(c, sh().E(x, -48, 4.4, 3.4), '#2a1a1a', 0.6);
        flat(c, sh().E(x + 0.5, -48.5, 2.6, 2), '#ffc84a', 0);
      });
      line(c, sh().M(-4, -36).Q(3, -33, 10, -36), OUT, 1);
    } });

  MON('skeleton', { name: '해골병사', gait: 'walk', hopH: 4, stride: 0.4, shadow: 0.7, hb: [30, 90], hw: 62, head: [2, -92], box: [-46, -104, 46, 6],
    draw: function (c, L) {
      var BONE = '#f4f1ea', BD = '#b8aea0';
      metal(c, sh().P([-14, -34, -12, -36, -30, -62, -32, -60]), '#a8a090', { off: 0.6 });
      arm(c, -9, -40, -14, -32, BONE, BONE, { r: 2.6 });
      both(function (sd) { cel(c, sh().K(sd * 6 + 1, -20, sd * 7 + 1, -6, 2.6, 2.4), BONE, { off: 0.8, dark: BD }); cel(c, sh().E(sd * 7 + 3, -3.5, 6, 3.4), BONE, { off: 0.8, dark: BD }); });
      cel(c, sh().E(1, -22, 11, 5), '#6a5a8a', { off: 1 });
      var rib = sh().R(-9, -44, 20, 20, 7);
      cel(c, rib, BONE, { off: 2, dark: BD });
      line(c, sh().M(-6, -38).L(8, -38).M(-6, -32).L(8, -32).M(1, -44).L(1, -26), rgba(OUT, 0.7), 0.7);
      var sk = sh().M(-20, -62).C(-22, -86, -8, -94, 2, -94).C(14, -94, 26, -86, 24, -62).C(24, -54, 18, -52, 16, -46).L(-10, -46).C(-14, -52, -20, -54, -20, -62).Z();
      cel(c, sk, BONE, { off: 3.4, dark: BD, hl: 0.5 });
      both(function (sd) {
        var x = sd < 0 ? -7 : 12;
        flat(c, sh().E(x, -66, 6, 6.6), '#2a1a3a', 0.6);
        glowDot(L.F(), x + 0.6, -65, 5, '#ff4a4a', 0.6);
        flat(c, sh().O(x + 0.6, -65, 1.8), '#ff6a5a', 0);
      });
      flat(c, sh().P([2, -58, 5, -53, -1, -53]), '#2a1a3a', 0.5);
      line(c, sh().M(-6, -48).L(-6, -45).M(0, -48).L(0, -45).M(6, -48).L(6, -45).M(12, -48).L(12, -45), rgba(OUT, 0.8), 0.7);
      var hel = sh().M(-22, -72).C(-22, -92, -6, -98, 3, -98).C(14, -98, 26, -92, 26, -72).Q(2, -78, -22, -72).Z();
      metal(c, hel, '#8a8f9e', { off: 2 });
      flat(c, sh().P([14, -90, 18, -86, 15, -84]), '#5a5f6e', 0.5);
      // bone shield
      var shd = sh().O(22, -32, 14);
      cel(c, shd, '#e8e0d0', { off: 3, dark: BD, hl: 0.4 });
      line(c, sh().M(12, -40).L(32, -24).M(32, -40).L(12, -24), rgba('#a89a88', 0.95), 1.6);
      line(c, sh().O(22, -32, 10.5), rgba('#a89a88', 0.9), 0.8);
      cel(c, sh().O(22, -32, 3.6), '#c9a24a', { off: 0.6 });
    } });

  MON('goldgoblin', { name: '황금 고블린', gait: 'walk', hopH: 6, stride: 0.38, shadow: 0.8, hunt: 0, hb: [34, 90], hw: 62, head: [4, -86], box: [-56, -102, 52, 6],
    fx: [{ x: -30, y: -74, s: 10, c: '#fff3a0', sp: 4 }, { x: 22, y: -86, s: 8, c: '#ffffff', sp: 5 }],
    draw: function (c, L) {
      var SK = '#ffc93a', SD = '#c87a10';
      // loot sack
      var sack = sh().M(-14, -58).C(-34, -66, -50, -52, -48, -30).C(-46, -14, -26, -10, -14, -18).C(-8, -30, -6, -46, -14, -58).Z();
      cel(c, sack, '#a8743e', { off: 4, dark: '#6a4022', hl: 0.35 });
      line(c, sh().M(-36, -44).Q(-30, -40, -24, -44).M(-40, -30).Q(-34, -26, -28, -30), rgba(OUT, 0.5), 0.7);
      [[-24, -64], [-30, -62], [-18, -66]].forEach(function (p) { coinArt(c, null, p[0], p[1], 4.6, 0); });
      cel(c, sh().R(-18, -62, 8, 5, 2), '#6a4022', { off: 0.6 });
      arm(c, -9, -40, -14, -54, SK, SK, { r: 4 });
      both(function (sd) { cel(c, sh().K(sd * 6 + 1, -18, sd * 7 + 1, -6, 4, 3.6), SK, { off: 1.2, dark: SD }); cel(c, sh().E(sd * 7 + 4, -3.5, 7.5, 4), SK, { off: 1.2, dark: SD }); });
      var tun = sh().M(-11, -44).Q(1, -46, 13, -44).Q(16, -30, 16, -16).L(10, -12).L(6, -17).L(1, -11).L(-4, -17).L(-9, -12).L(-15, -16).Q(-15, -30, -11, -44).Z();
      cel(c, tun, '#7a2ee0', { off: 2.4 });
      gold(c, sh().R(-15, -27, 31, 4.4, 1.6), { off: 0.8, shine: 0 });
      both(function (sd) {
        var e = sd < 0 ? sh().M(-18, -64).Q(-34, -64, -48, -76).Q(-36, -56, -18, -54).Z() : sh().M(22, -66).Q(36, -68, 47, -80).Q(40, -60, 22, -56).Z();
        cel(c, e, SK, { off: 2, dark: SD });
      });
      gold(c, sh().O(-40, -66, 2.6).O(-40, -66, 1.4).EO(), { off: 0.4, shine: 0 });
      var hd = sh().E(2, -62, 21, 19);
      cel(c, hd, SK, { off: 3, dark: SD, hl: 0.55 });
      mface(c, 1, -63, { iris: '#2a8a3a', style: 'happy', blush: 0.6 });
      cel(c, sh().E(6, -55, 4, 3.2), mix(SK, SD, 0.25), { off: 1, dark: SD, lw: 0.8 });
      mouth(c, 'grin', 5, -49, 1);
      arm(c, 10, -40, 22, -34, SK, SK, { r: 4 });
      coinArt(c, null, 26, -36, 6.4);
    } });

  MON('mimic', { name: '미믹', gait: 'hop', hopH: 9, stride: 0.6, shadow: 0.95, hunt: 1, hb: [40, 74], hw: 54, head: [0, -78], box: [-46, -90, 50, 6],
    fx: [{ x: 32, y: -60, s: 8, c: '#fff3a0', sp: 4 }],
    parts: [{ z: 1, pv: [-36, -40], box: [-46, -72, 46, -34], anim: 'chomp', draw: function (c, L) {
      var lid = sh().M(-38, -40).L(-38, -56).Q(-36, -68, -20, -70).L(22, -70).Q(38, -68, 40, -56).L(40, -40).Z();
      cel(c, lid, '#b06a30', { off: 4, dark: '#6a3a18', lt: 0.3 });
      line(c, sh().M(-38, -54).Q(1, -60, 40, -54), rgba('#6a3a18', 0.7), 0.8);
      both(function (sd) { gold(c, sh().R(sd * 28 - 4, -70, 8, 30, 2), { off: 0.8, shine: 0 }); });
      for (var i = 0; i < 7; i++) cel(c, sh().P([-30 + i * 10, -40, -25 + i * 10, -40, -27.5 + i * 10, -34]), '#ffffff', { off: 0.5, dk: 0.2, lw: 0.6 });
      both(function (sd) {
        var x = sd < 0 ? -6 : 14;
        glowDot(L.F(), x, -55, 8, '#ffd21a', 0.5);
        flat(c, sh().M(x - 5, -53).Q(x, -62, x + 5, -56).Q(x, -50, x - 5, -53).Z(), '#ffe14a', 0.7);
        flat(c, sh().E(x + 0.6, -55.5, 1.2, 2.4), '#1b1030', 0);
      });
    } }],
    draw: function (c, L) {
      flat(c, sh().M(-36, -40).Q(2, -30, 38, -40).L(38, -48).Q(2, -40, -36, -48).Z(), '#5a0a20', 0);
      var tongue = sh().M(14, -40).C(26, -36, 38, -30, 42, -18).Q(44, -10, 38, -10).Q(34, -14, 34, -20).C(30, -28, 22, -34, 14, -36).Z();
      var base = sh().R(-38, -42, 78, 42, 7);
      cel(c, base, '#a8642e', { off: 4, dark: '#5a3018', lt: 0.25 });
      line(c, sh().M(-38, -22).L(40, -22), rgba('#5a3018', 0.7), 0.8);
      both(function (sd) { gold(c, sh().R(sd * 28 - 4, -42, 8, 42, 2), { off: 0.8, shine: 0 }); });
      gold(c, sh().R(-4, -38, 10, 12, 2.4), { off: 0.8 });
      flat(c, sh().O(1, -33, 1.8), '#3a1a08', 0);
      for (var i = 0; i < 7; i++) cel(c, sh().P([-30 + i * 10, -42, -25 + i * 10, -42, -27.5 + i * 10, -48]), '#ffffff', { off: 0.5, dk: 0.2, lw: 0.6 });
      cel(c, tongue, '#ff6a8a', { off: 2, dark: '#c0305a', hl: 0.5 });
      line(c, sh().M(18, -38).Q(30, -32, 38, -18), rgba('#c0305a', 0.8), 0.7);
      both(function (sd) { cel(c, sh().E(sd * 24 + 1, -1, 7, 3.4), '#5a3018', { off: 0.8 }); });
    } });

  MON('luckydragon', { name: '행운룡', gait: 'float', lift: 12, stride: 0.5, shadow: 0.85, hunt: 2, hb: [42, 82], hw: 73, head: [34, -92], box: [-58, -106, 64, 4],
    fx: [{ x: 42, y: -30, s: 11, c: '#fff3a0', sp: 4 }, { x: -38, y: -44, s: 7, c: '#ffffff', sp: 5 }],
    draw: function (c, L) {
      var J = '#3ad08a', JD = '#16805a', GO = '#ffd84a', i;
      glowDot(L.B(), 4, -48, 50, '#ffe28a', 0.35);
      var pts = [-48, -20, -38, -44, -22, -42, -10, -26, 6, -30, 16, -48, 26, -64];
      var path = function () { return sh().S(pts, 1); };
      line(c, path(), OUT, 16.5, true);
      c.lineWidth = 14; c.strokeStyle = JD; c.stroke(path().p);
      c.save(); c.translate(-1, -1.8); c.lineWidth = 10; c.strokeStyle = J; c.stroke(path().p); c.restore();
      c.save(); c.translate(-2, -4); c.lineWidth = 2.6; c.strokeStyle = lt(J, 0.45); c.stroke(path().p); c.restore();
      c.save(); c.translate(1.6, 4.2); c.lineWidth = 4; c.strokeStyle = GO; c.stroke(path().p); c.restore();
      [[-40, -44], [-24, -44], [6, -32], [16, -50]].forEach(function (p, j) { gold(c, sh().T(p[0], p[1] - 8, -0.3 + j * 0.15).P([-3.4, 2, 0, -7, 3.4, 2]), { off: 0.6, shine: 0 }); });
      cel(c, sh().P([-48, -20, -58, -12, -54, -24, -60, -30, -46, -26]), GO, { off: 0.8, dark: '#d08a1a' });
      both(function (sd) { cel(c, sh().K(sd < 0 ? -10 : 8, -22, sd < 0 ? -14 : 12, -10, 3.4, 3), J, { off: 0.8, dark: JD }); });
      // golden mane
      var mane = sh().B([14, -66, 8, -80, 12, -94, 22, -100, 30, -96, 26, -86, 32, -80, 24, -70], 1);
      cel(c, mane, GO, { off: 2, dark: '#d08a1a', hl: 0.5 });
      both(function (sd) {
        var x0 = sd < 0 ? 28 : 40, s2 = sh().M(x0, -84).Q(x0 - 3, -96, x0 - 9, -104).M(x0 - 1.5, -94).L(x0 + 4, -100);
        line(c, s2, OUT, 2.4); line(c, s2, GO, 1.2);
      });
      var hd = sh().B([20, -74, 26, -86, 40, -88, 50, -82, 60, -74, 60, -62, 50, -57, 34, -57, 23, -63], 1);
      cel(c, hd, J, { off: 3, dark: JD, hl: 0.45 });
      flat(c, sh().E(56, -66, 2, 1.5), JD, 0);
      eyes(c, { cx: 34, cy: -74, gap: 0.68, s: 0.95, iris: '#c84a10' });
      blush(c, { cx: 36, cy: -64, gap: 0.7, a: 0.55 });
      line(c, sh().M(46, -61).Q(52, -56, 59, -61), OUT, 0.9);
      var w1 = sh().M(54, -68).C(62, -68, 66, -58, 61, -48), w2 = sh().M(49, -59).C(51, -50, 47, -44, 42, -42);
      line(c, w1, OUT, 1.6); line(c, w1, GO, 0.8); line(c, w2, OUT, 1.6); line(c, w2, GO, 0.8);
      // lucky coin held in a claw
      coinArt(c, null, 42, -30, 11);
      cel(c, sh().K(30, -40, 36, -34, 3.4, 3.4), J, { off: 0.8, dark: JD });
    } });

  // ───── BOSSES ─────
  MON('kingslime', { name: '킹슬라임', boss: 1, gait: 'squish', stride: 0.7, shadow: 1.05, hb: [46, 84], hw: 59, head: [0, -100], box: [-56, -112, 56, 6], pScale: 0.7,
    draw: function (c, L) {
      var GR = '#4fd86a', i;
      var body = sh().M(-48, -8).C(-53, -42, -36, -70, -12, -77).Q(1, -81, 14, -77).C(38, -70, 53, -42, 48, -8).Q(46, 1, 32, 1).L(-32, 1).Q(-46, 1, -48, -8).Z();
      cel(c, body, GR, { off: 6, dark: '#1f8f58', lt: 0.25, hl: 0 });
      c.save(); c.clip(body.p);
      var sg = c.createRadialGradient(4, -12, 2, 4, -12, 44);
      sg.addColorStop(0, 'rgba(210,255,170,0.6)'); sg.addColorStop(1, 'rgba(210,255,170,0)');
      c.fillStyle = sg; c.fillRect(-56, -84, 112, 86);
      [[-30, -20, 4], [-22, -30, 2.4], [30, -24, 3.4], [22, -14, 2]].forEach(function (b) { line(c, sh().O(b[0], b[1], b[2]), rgba('#ffffff', 0.6), 0.6); });
      c.restore();
      flat(c, sh().E(-26, -48, 8, 13, 0.55), rgba('#ffffff', 0.85), 0);
      flat(c, sh().O(-15, -64, 3.4), rgba('#ffffff', 0.9), 0);
      ink(c, body);
      mface(c, 1, -40, { s: 1.4, iris: '#1d5a2a', blush: 0.6 });
      brows(c, { cy: -55, dx: -0.5, bushy: 1, col: '#1f8f58', tilt: -1 });
      mustache(c, 4, -26, '#f6d34a', 1.25);
      mouth(c, 'open', 4, -21, 1.1);
      crownArt(c, L, 2, -84, 0.62, '#ff3a5a');
      twinkle(L.F(), -20, -100, 4); twinkle(L.F(), 28, -92, 3.4);
    } });

  MON('stonegolem', { name: '스톤 골렘', boss: 1, gait: 'heavy', hopH: 2, tilt: 0.045, stride: 0.6, shadow: 1.15, hb: [52, 94], hw: 75, head: [2, -104], box: [-64, -114, 64, 6], pScale: 0.72,
    live: function (ctx, t) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 0.35 + 0.25 * Math.sin(t * 3);
      var g = ctx.createRadialGradient(2, -56, 0, 2, -56, 30);
      g.addColorStop(0, 'rgba(110,240,255,0.9)'); g.addColorStop(1, 'rgba(110,240,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-30, -86, 64, 60);
    },
    draw: function (c, L) {
      var RK = '#8f93a8', RD = '#4e5068', RUNE = '#5ff0ff', MOSS = '#5cb84a', F = L.F();
      both(function (sd) { cel(c, sh().P([sd * 16 - 11, -26, sd * 16 + 11, -26, sd * 18 + 13, -1, sd * 17 - 12, -1]), RK, { off: 3, dark: RD }); });
      // big arms
      both(function (sd) {
        cel(c, sh().P([sd * 36 - 12, -84, sd * 36 + 12, -86, sd * 48 + 12, -58, sd * 44 - 6, -50, sd * 32 - 10, -62]), RK, { off: 3, dark: RD });
        cel(c, sh().B([sd * 48 - 14, -40, sd * 46, -56, sd * 48 + 16, -48, sd * 52 + 14, -22, sd * 46, -8, sd * 42 - 14, -20], 0.8), RK, { off: 4, dark: RD, hl: 0.4 });
        line(F, sh().M(sd * 44 - 4, -38).L(sd * 48 + 2, -30).L(sd * 44 + 6, -22), RUNE, 1.2);
      });
      var torso = sh().P([-38, -30, -44, -62, -32, -88, -8, -96, 16, -94, 38, -84, 46, -58, 38, -28, 14, -18, -16, -18]);
      cel(c, torso, RK, { off: 6, dark: RD, lt: 0.3, hl: 0.4 });
      line(c, sh().M(-32, -62).L(-20, -58).L(-16, -44).M(26, -40).L(36, -50).M(-10, -84).L(0, -76).M(-26, -32).L(-14, -26), rgba(OUT, 0.5), 1);
      c.save(); c.clip(torso.p);
      cel(c, sh().M(-44, -80).Q(-30, -100, -6, -96).Q(-14, -88, -22, -86).Q(-30, -80, -44, -76).Z(), MOSS, { off: 1.6, dark: '#2f7a3a', lw: 0.8 });
      cel(c, sh().M(20, -96).Q(40, -96, 46, -80).Q(38, -82, 32, -86).Q(26, -84, 20, -96).Z(), MOSS, { off: 1.6, dark: '#2f7a3a', lw: 0.8 });
      c.restore();
      ink(c, torso);
      // head
      var hd = sh().P([-14, -84, -16, -100, -4, -108, 10, -108, 20, -100, 18, -84, 2, -80]);
      cel(c, hd, RK, { off: 3, dark: RD, hl: 0.45 });
      both(function (sd) {
        var x = sd < 0 ? -5 : 10;
        glowDot(F, x, -94, 7, RUNE, 0.7);
        flat(c, sh().P([x - 4, -95, x + 4, -97, x + 3, -92, x - 3, -91]), '#1a2a3a', 0.6);
        flat(c, sh().E(x, -94, 2.2, 1.6), '#bffcff', 0);
      });
      // glowing runes on the chest
      var R = sh().O(2, -56, 12).M(2, -70).L(2, -42).M(-12, -56).L(16, -56).M(-6, -64).L(10, -48);
      glowDot(L.F(), 2, -56, 22, RUNE, 0.45);
      line(c, R, OUT, 2.6);
      line(c, R, RUNE, 1.4);
      line(F, sh().M(-30, -74).L(-24, -70).L(-28, -64).M(30, -72).L(24, -66).L(30, -60), RUNE, 1.1);
    } });

  MON('vampire', { name: '뱀파이어 백작', boss: 1, gait: 'float', lift: 7, stride: 0.6, shadow: 0.95, hb: [44, 98], hw: 77, head: [2, -104], box: [-66, -120, 66, 6], pScale: 0.74,
    parts: [-1, 1].map(function (sd) {
      return { z: -1, pv: [sd * 10, -58], box: sd < 0 ? [-66, -66, 2, 2] : [-2, -66, 66, 2], anim: sd < 0 ? 'slowL' : 'slowR', draw: function (c) {
        var X = function (v) { return v * sd; };
        var cp = sh().M(X(8), -60).C(X(28), -60, X(52), -44, X(62), -4).Q(X(52), -10, X(46), -2).Q(X(40), -12, X(32), -2).Q(X(26), -12, X(18), -4).L(X(6), -20).Z();
        cel(c, cp, '#2a2238', { off: 4, lt: 0.3 });
        var lin = sh().M(X(12), -54).C(X(28), -52, X(46), -38, X(54), -10).Q(X(46), -14, X(42), -8).Q(X(36), -16, X(30), -8).Q(X(24), -16, X(16), -10).L(X(10), -24).Z();
        cel(c, lin, '#c8102e', { off: 2, dark: '#7a0a20', hl: 0.3, lw: 0.6 });
      } };
    }),
    draw: function (c, L) {
      var PALE = '#efe6f8';
      // tall collar behind head
      var col = sh().M(-26, -50).C(-44, -70, -42, -96, -30, -104).Q(-14, -84, 2, -82).Q(18, -84, 34, -104).C(46, -96, 48, -70, 30, -50).Z();
      cel(c, col, '#2a2238', { off: 3, lt: 0.3 });
      cel(c, sh().M(-22, -52).C(-36, -68, -36, -88, -28, -96).Q(-12, -80, 2, -78).Q(16, -80, 32, -96).C(40, -88, 40, -68, 26, -52).Z(), '#c8102e', { off: 2, dark: '#7a0a20', lw: 0.6 });
      both(function (sd) { cel(c, sh().K(sd * 7 + 1, -22, sd * 8 + 1, -6, 3.6, 3.2), '#1e1a2a', { off: 1 }); cel(c, sh().E(sd * 8 + 4, -4, 7, 3.6), '#120e1c', { off: 1, hl: 0.5 }); });
      var coat = sh().M(-14, -54).Q(1, -57, 16, -54).Q(20, -36, 22, -14).L(14, -20).L(1, -12).L(-12, -20).L(-20, -14).Q(-18, -36, -14, -54).Z();
      cel(c, coat, '#2a2238', { off: 3, lt: 0.3 });
      cel(c, sh().M(-6, -54).L(8, -54).L(6, -26).L(1, -22).L(-4, -26).Z(), '#c8102e', { off: 1.4, dark: '#7a0a20' });
      cel(c, sh().M(-4, -54).L(6, -54).L(1, -42).Z(), '#ffffff', { off: 0.8, dk: 0.2 });
      gold(c, sh().O(1, -46, 2.6), { off: 0.6 });
      cel(c, sh().O(1, -46, 1.2), '#ff2a4a', { off: 0.3, hl: 0.8, lw: 0.4 });
      both(function (sd) { arm(c, sd * 12 + 1, -50, sd * 20 + 1, -32, '#2a2238', '#ffffff', { r: 4 }); });
      var hs = head(c, PALE, { dark: '#b9a0d8', neck: 0 });
      both(function (sd) { cel(c, sh().M(sd * 22 + 1, -74).Q(sd * 34 + 1, -82, sd * 38 + 1, -92).Q(sd * 32 + 1, -72, sd * 23 + 1, -62).Z(), PALE, { dark: '#b9a0d8', off: 1.2 }); });
      var hair = sh().M(-25, -66).C(-30, -88, -14, -97, 2, -97).C(18, -97, 33, -88, 27, -66).Q(24, -76, 18, -80).Q(10, -80, 2, -70).Q(-6, -80, -14, -80).Q(-22, -76, -25, -66).Z();
      castShadow(c, hs, hair, '#a890c8', 2.4, 0.45);
      cel(c, hair, '#2a2238', { off: 2.4, lt: 0.35, hl: 0.55 });
      eyes(c, { iris: '#ff2a4a', style: 'sly', lashes: 1 });
      brows(c, { dy: -1, tilt: 1.8 });
      blush(c, { a: 0.4, col: '#ff5a8a' });
      mouth(c, 'fang', HX + 3.5, HY + 15, 1.15);
      flat(c, sh().P([HX + 6, HY + 15, HX + 7.4, HY + 15.4, HX + 6.8, HY + 18.6]), '#ffffff', 0.45);
    } });

  MON('lich', { name: '리치', boss: 1, gait: 'float', lift: 12, stride: 0.6, shadow: 0.9, hb: [42, 98], hw: 66, head: [2, -104], box: [-58, -126, 64, 4], pScale: 0.72,
    parts: [{ z: 1, pv: [38, -92], box: [24, -126, 54, -86], anim: function (t, a, o) { o.sx = 1 + 0.09 * Math.sin(t * 12) + a * 0.3; o.sy = 1 + 0.13 * Math.sin(t * 10 + 1) + a * 0.3; }, draw: function (c, L) {
      glowDot(L.B(), 38, -102, 20, '#6aff5a', 0.7);
      var o1 = sh().M(38, -124).C(41, -116, 46, -110, 46, -102).C(46, -94, 42, -90, 38, -90).C(34, -90, 30, -94, 30, -102).C(30, -108, 34, -112, 35, -118).Q(37, -114, 38, -124).Z();
      cel(c, o1, '#6aff5a', { off: 1.4, dark: '#1f9a3a', top: '#d8ffb0', hl: 0.4 });
      flat(c, sh().E(38, -97, 3.4, 4.6), '#eaffd0', 0);
    } }],
    draw: function (c, L) {
      var ROBE = '#3a2458', BONE = '#f2eee2', GF = '#6aff5a', F = L.F();
      var hood = sh().M(-28, -54).C(-38, -76, -30, -104, 2, -108).C(32, -104, 40, -76, 30, -54).Z();
      cel(c, hood, dk(ROBE, 0.2), { off: 3 });
      var rb = sh().M(-14, -56).Q(1, -60, 16, -56).Q(26, -34, 30, -8).L(24, -14).L(20, -2).L(14, -12).L(8, 0).L(2, -12).L(-4, 0).L(-10, -12).L(-16, -2).L(-20, -14).L(-26, -8).Q(-22, -34, -14, -56).Z();
      cel(c, rb, ROBE, { off: 3.4, lt: 0.3 });
      line(c, sh().M(-20, -16).L(-14, -26).L(-6, -18).L(2, -28).L(10, -18).L(18, -26).L(24, -16), GF, 0.9);
      cel(c, sh().M(-16, -58).Q(1, -50, 18, -58).L(18, -50).Q(1, -42, -16, -50).Z(), '#5a3a7a', { off: 1.2 });
      gold(c, sh().O(1, -48, 3), { col: '#9aa4b4', off: 0.6 });
      cel(c, sh().O(1, -48, 1.6), GF, { off: 0.4, hl: 0.8, lw: 0.4 });
      // skull
      var sk = sh().M(-19, -70).C(-21, -94, -7, -100, 2, -100).C(13, -100, 25, -94, 23, -70).C(23, -62, 17, -60, 15, -54).L(-11, -54).C(-15, -60, -19, -62, -19, -70).Z();
      cel(c, sk, BONE, { off: 3.4, dark: '#b0a690', hl: 0.5 });
      both(function (sd) {
        var x = sd < 0 ? -6 : 11;
        flat(c, sh().E(x, -74, 6, 6.8), '#1a1028', 0.6);
        glowDot(F, x, -75, 9, GF, 0.75);
        flameArt(F, null, x, -73, 9, 0);
      });
      flat(c, sh().P([2, -66, 5, -61, -1, -61]), '#1a1028', 0.5);
      line(c, sh().M(-6, -56).L(-6, -53).M(0, -56).L(0, -53).M(6, -56).L(6, -53).M(12, -56).L(12, -53), rgba(OUT, 0.8), 0.7);
      // iron crown
      var cr = sh().M(-18, -90).L(-20, -104).L(-12, -96).L(-6, -110).L(2, -98).L(10, -110).L(16, -96).L(24, -104).L(22, -90).Q(2, -96, -18, -90).Z();
      metal(c, cr, '#6a7488', { off: 1.6 });
      [[-6, -100], [10, -100]].forEach(function (p) { cel(c, sh().O(p[0], p[1], 2), GF, { off: 0.5, hl: 0.8, lw: 0.5 }); });
      // bony hands + staff
      cel(c, sh().O(-22, -36, 4.6), BONE, { off: 1, dark: '#b0a690' });
      wood(c, sh().K(34, -6, 38, -88, 2.4, 2.6), '#4a3a2a');
      cel(c, sh().O(38, -88, 4), BONE, { off: 1, dark: '#b0a690' });
      cel(c, sh().O(33, -50, 4.6), BONE, { off: 1, dark: '#b0a690' });
      F.globalAlpha = 0.45;
      [[-34, -40, 5], [-40, -62, 3.6], [44, -40, 4]].forEach(function (p) { glowDot(F, p[0], p[1], p[2] * 2, GF, 0.7); });
      F.globalAlpha = 1;
    } });

  MON('demonlord', { name: '마왕', boss: 1, gait: 'walk', hopH: 3, stride: 0.55, shadow: 1.1, hb: [48, 100], hw: 68, head: [2, -108], box: [-66, -128, 66, 6], pScale: 0.7,
    draw: function (c, L) {
      var AR = '#2e2040', AD = '#160e22', SKN = '#e0404a', GL = '#ff3a2a', F = L.F();
      var cape = sh().M(-18, -62).C(-40, -54, -50, -24, -54, -2).L(-44, -8).L(-38, 0).L(-30, -8).L(-22, 0).L(30, 0).L(38, -8).L(46, 0).L(52, -6).C(48, -26, 40, -54, 20, -62).Z();
      cel(c, cape, '#7a0a20', { off: 4, dark: '#3a0410' });
      both(function (sd) { cel(c, sh().P([sd * 9 - 7, -24, sd * 9 + 7, -24, sd * 10 + 9, -2, sd * 10 - 8, -2]), AR, { off: 2, dark: AD, hl: 0.45 }); });
      var bp = sh().M(-20, -62).Q(1, -66, 22, -62).Q(26, -40, 22, -22).Q(1, -16, -20, -22).Q(-24, -40, -20, -62).Z();
      metal(c, bp, AR, { off: 3 });
      line(F, sh().M(-12, -42).L(-6, -34).L(-12, -26).M(14, -42).L(8, -34).L(14, -26), GL, 1);
      var skl = sh().O(1, -30, 6);
      cel(c, skl, '#e8e0d0', { off: 1.2, hl: 0.4 });
      flat(c, sh().O(-1.4, -31, 1.4), '#1a1028', 0); flat(c, sh().O(3.4, -31, 1.4), '#1a1028', 0);
      both(function (sd) {
        metal(c, sh().E(sd * 20 + 1, -60, 12, 9, sd * 0.25), AR, { off: 2 });
        for (var i = 0; i < 3; i++) metal(c, sh().P([sd * (12 + i * 8) + 1 - 3, -66 + i * 1.5, sd * (14 + i * 8) + 1, -80 + i * 3, sd * (12 + i * 8) + 1 + 3, -66 + i * 1.5]), '#5a4a6a', { off: 0.6 });
      });
      arm(c, -18, -48, -26, -32, AR, '#3a2a4a', { r: 5 });
      // horns
      both(function (sd) {
        var hx = sd < 0 ? -18 : 22;
        var hn = sh().M(hx, -84).C(hx + sd * 18, -88, hx + sd * 26, -104, hx + sd * 20, -122).C(hx + sd * 16, -108, hx + sd * 8, -100, hx - sd * 2, -96).Z();
        cel(c, hn, '#3a2a3a', { off: 2, lt: 0.45, hl: 0.4 });
        line(c, sh().M(hx + sd * 10, -90).L(hx + sd * 12, -96).M(hx + sd * 16, -98).L(hx + sd * 19, -102), rgba('#8a7a8a', 0.9), 0.8);
        cel(c, sh().P([hx + sd * 20, -122, hx + sd * 17, -114, hx + sd * 22, -114]), GL, { off: 0.5, lw: 0.6 });
      });
      var hs = head(c, SKN, { dark: '#9a1a3a', neck: 0 });
      var hair = sh().M(-25, -62).C(-30, -88, -14, -96, 2, -96).C(18, -96, 32, -88, 27, -62).Q(22, -76, 12, -80).Q(6, -79, 2, -71).Q(-2, -79, -8, -80).Q(-18, -76, -25, -62).Z();
      castShadow(c, hs, hair, '#9a1a3a', 2.4, 0.4);
      cel(c, hair, '#2a1a2e', { off: 2.4, lt: 0.35 });
      eyes(c, { style: 'glow', glow: '#ffd21a', L: L, s: 1.05 });
      brows(c, { dy: 0, tilt: 2.6 });
      mouth(c, 'fang', HX + 3.5, HY + 15, 1.2);
      // spiked dark crown
      var cr = sh().M(-18, -88).L(-20, -104).L(-10, -94).L(-4, -112).L(2, -96).L(8, -112).L(14, -94).L(24, -104).L(22, -88).Q(2, -94, -18, -88).Z();
      metal(c, cr, '#4a3a5a', { off: 1.6 });
      cel(c, sh().O(2, -92, 2.8), GL, { off: 0.6, hl: 0.8 });
      // demonic greatsword
      glowDot(L.B(), 40, -60, 26, GL, 0.5);
      var bl = sh().M(30, -40).L(38, -108).L(44, -116).L(48, -106).L(38, -38).Z();
      metal(c, bl, '#3a2a4a', { off: 1 });
      line(F, sh().M(33, -46).L(42, -106), '#ff6a3a', 0.9);
      metal(c, sh().T(34, -40, 0.13).R(-11, -3, 22, 6, 2.4), '#5a4a6a', { off: 0.8 });
      cel(c, sh().O(34, -40, 2.4), GL, { off: 0.5, hl: 0.8 });
      arm(c, 17, -48, 33, -36, AR, '#3a2a4a', { r: 5 });
    } });

  MON('dicegod', { name: '운명의 주사위신', boss: 1, gait: 'float', lift: 12, stride: 0.6, shadow: 1, hb: [46, 94], hw: 71, head: [6, -112], box: [-60, -124, 62, 4], pScale: 0.72,
    parts: [
      { z: -1, pv: [-44, -78], box: [-58, -92, -30, -64], anim: function (t, a, o) { o.dx = Math.cos(t * 1.6) * 6; o.dy = Math.sin(t * 1.6) * 5 - a * 4; o.r = t * 1.2; }, draw: function (c) { diceArt(c, -44, -78, 8, 0.3, '#ffcf4a', '#ffffff', 3); } },
      { z: 1, pv: [48, -30], box: [34, -44, 62, -16], anim: function (t, a, o) { o.dx = Math.cos(t * 1.9 + 2) * 6; o.dy = Math.sin(t * 1.9 + 2) * 5 - a * 4; o.r = -t * 1.4; }, draw: function (c) { diceArt(c, 48, -30, 8, -0.2, '#ff4d6d', '#ffffff', 6); } }
    ],
    draw: function (c, L) {
      var W = '#fbf8ff', i;
      glowDot(L.B(), 4, -56, 60, '#c88aff', 0.45);
      var top = sh().P([-34, -86, -22, -98, 46, -98, 34, -86]);
      var right = sh().P([34, -86, 46, -98, 46, -30, 34, -18]);
      var front = sh().R(-36, -88, 72, 72, 12);
      cel(c, right, '#cfc6e8', { off: 2, dk: 0.25, hl: 0.2 });
      cel(c, top, '#ffffff', { off: 2, dk: 0.2, hl: 0.5 });
      cel(c, front, W, { off: 6, dark: '#c8bce6', hl: 0.55, lt: 0.2 });
      flat(c, sh().E(6, -92, 4, 1.6), '#e8304a', 0.5);
      [[40, -74], [40, -52], [40, -30]].forEach(function (p, j) { flat(c, sh().E(p[0], p[1] - j * 0.2, 2, 3.4, -0.4), '#e8304a', 0.5); });
      mface(c, -1, -56, { s: 1.6, iris: '#6a2ae0', blush: 0.7 });
      mouth(c, 'grin', 3, -34, 1.6);
      crownArt(c, L, 6, -104, 0.5, '#3ad0ff');
      both(function (sd) {
        var hx = sd < 0 ? -46 : 52, hy = sd < 0 ? -40 : -52;
        cel(c, sh().O(hx, hy, 7), '#ffffff', { off: 1.6, dk: 0.25, hl: 0.5 });
        cel(c, sh().O(hx + sd * 2, hy - 6, 2.6), '#ffffff', { off: 0.6, dk: 0.25 });
      });
      for (i = 0; i < 3; i++) twinkle(L.F(), -30 + i * 30, -112 + (i % 2) * 8, 3);
    } });

  // ═════════════════════════════ ICONS (art space: centre 0,0, ±50) ═════════════════════════════
  var IDEF = {}, ICON_ORDER = [];
  function ICON(name, fn) { IDEF[name] = fn; ICON_ORDER.push(name); }
  function coinArt(c, L, x, y, r, sym) {
    x = x || 0; y = y || 0; r = r || 40;
    var edge = sh().E(x, y + r * 0.12, r, r);
    cel(c, edge, '#d98a16', { off: 2, dark: '#9a4c0c', hl: 0 });
    var face = sh().O(x, y, r);
    gold(c, face, { off: r * 0.1, shine: 0 });
    var inner = sh().O(x, y, r * 0.76);
    cel(c, inner, '#ffcf3a', { off: -r * 0.06, dark: '#e8a020', hl: 0.25, lw: 0.6 });
    if (sym !== 0) {
      var st = sh().St(x, y + r * 0.02, 5, r * 0.46, r * 0.2);
      c.save(); c.translate(r * 0.05, r * 0.06); c.fillStyle = 'rgba(160,80,10,0.55)'; c.fill(st.p); c.restore();
      cel(c, st, '#fff0a0', { off: r * 0.06, dark: '#ffb52a', hl: 0.6, lw: 0.5 });
    }
    shine(c, face, 0.85, { x: 0.28, y: 0.22, w: 0.18, h: 0.1, r: -0.7 });
  }
  function gemArt(c, L, x, y, r, col) {
    x = x || 0; y = y || 0; r = r || 40; col = col || '#45d4ff';
    var top = y - r * 0.55, mid = y - r * 0.12, bot = y + r * 0.85;
    var outline = sh().P([x - r * 0.55, top, x + r * 0.55, top, x + r, mid, x, bot, x - r, mid]);
    cel(c, outline, col, { off: 0, hl: 0 });
    var facets = [
      [[x - r * 0.55, top, x - r * 0.2, top, x - r * 0.42, mid, x - r, mid], 0.45],
      [[x - r * 0.2, top, x + r * 0.2, top, x + r * 0.32, mid, x - r * 0.42, mid], 0.65],
      [[x + r * 0.2, top, x + r * 0.55, top, x + r, mid, x + r * 0.32, mid], 0.25],
      [[x - r, mid, x - r * 0.42, mid, x, bot], -0.05],
      [[x - r * 0.42, mid, x + r * 0.32, mid, x, bot], 0.18],
      [[x + r * 0.32, mid, x + r, mid, x, bot], -0.3]
    ];
    facets.forEach(function (f) {
      var s = sh().P(f[0]);
      c.fillStyle = f[1] >= 0 ? lt(col, f[1]) : dk(col, -f[1]);
      c.fill(s.p);
      line(c, s, rgba(dk(col, 0.6), 0.5), 0.45);
    });
    ink(c, outline);
    sparkleShape(c, x - r * 0.3, top + r * 0.18, r * 0.22, '#ffffff', 0.95);
    if (L) twinkle(L.F(), x + r * 0.62, y + r * 0.3, r * 0.16);
  }
  function diceArt(c, x, y, r, rot, col, pip, n) {
    var s = sh().T(x, y, rot).R(-r, -r, r * 2, r * 2, r * 0.36);
    cel(c, s, col || '#ffffff', { off: r * 0.2, dk: 0.28, hl: 0.5 });
    var P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n || 5];
    P.forEach(function (q) {
      var pp = sh().T(x, y, rot).O(q[0] * r * 0.5, q[1] * r * 0.5, r * ((n || 5) === 1 ? 0.3 : 0.17));
      cel(c, pp, pip || '#e8304a', { off: 0.8, hl: 0.3, lw: 0.5 });
    });
  }
  function swordArt(c, x, y, rot, s, blade) {
    var T = function () { return sh().T(x, y, rot, s); };
    var b = T().M(-4.4, -14).L(-4.4, -49).L(0, -58).L(4.4, -49).L(4.4, -14).Z();
    metal(c, b, blade || '#dfe8f2', { sh: { x: 0.25, y: 0.45, w: 0.12, h: 0.4, r: 0 } });
    line(c, T().M(0, -16).L(0, -52), rgba('#ffffff', 0.8), 0.6);
    gold(c, T().R(-12, -16, 24, 5.6, 2.6));
    cel(c, T().R(-2.8, -10.5, 5.6, 14, 2), '#c0392b', { off: 1, hl: 0.3 });
    gold(c, T().O(0, 6, 4.2));
  }
  function questionMark(c, x, y, s, col) {
    var q = sh().T(x, y, 0, s).M(-9, -8).C(-9, -18, 9, -19, 9, -8).C(9, -2, 2, -1, 2, 5);
    line(c, q, OUT, 6.2); line(c, q, col || '#ffffff', 3.6);
    var d = sh().T(x, y, 0, s).O(2, 13, 2.8);
    flat(c, d, col || '#ffffff', 0.9);
  }

  ICON('coin', function (c, L) { coinArt(c, L, 0, -4, 40); });
  ICON('stone', function (c, L) { gemArt(c, L, 0, -4, 42, '#3fd8ff'); });
  ICON('sword', function (c, L) { swordArt(c, -20, 30, 0.75, 1.42); });
  ICON('summon', function (c, L) {
    var B = L.B();
    glowDot(B, 0, 6, 52, '#ffd84a', 0.6);
    var ring = sh().E(0, 12, 42, 16).E(0, 12, 33, 11.5).EO();
    gold(c, ring, { shine: 0 });
    var st = sh();
    for (var i = 0; i < 6; i++) { var a = TAU * i / 6; st.M(Math.cos(a) * 33, 12 + Math.sin(a) * 11.5).L(Math.cos(a + TAU / 3) * 33, 12 + Math.sin(a + TAU / 3) * 11.5); }
    line(c, st, '#fff2a0', 1.1);
    var beam = sh().M(-26, 10).L(-14, -44).Q(0, -50, 14, -44).L(26, 10).Q(0, 16, -26, 10).Z();
    var g = c.createLinearGradient(0, -48, 0, 12);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,240,170,0.85)');
    L.F().fillStyle = g; L.F().fill(beam.p);
    var F = L.F();
    sparkleShape(F, 0, -14, 20, '#ffffff', 1);
    twinkle(F, -22, -32, 6); twinkle(F, 24, -24, 5);
  });
  ICON('gamble', function (c, L) {
    diceArt(c, -14, 8, 22, -0.25, '#ffffff', '#e8304a', 5);
    diceArt(c, 17, -10, 19, 0.3, '#b98cff', '#ffffff', 3);
    twinkle(L.F(), 30, 18, 6);
  });
  ICON('upgrade', function (c, L) {
    var a = sh().M(0, -46).L(38, -4).L(16, -4).L(16, 40).Q(16, 44, 12, 44).L(-12, 44).Q(-16, 44, -16, 40).L(-16, -4).L(-38, -4).Z();
    cel(c, a, '#3ec5ff', { off: 6, dark: '#1f6fd0', lt: 0.4, hl: 0.5 });
    shine(c, a, 0.7, { x: 0.36, y: 0.2, w: 0.12, h: 0.12 });
    line(c, sh().M(-8, 30).L(-8, 0), rgba('#ffffff', 0.6), 1.2);
  });
  ICON('myth', function (c, L) {
    var B = L.B();
    glowDot(B, 0, 0, 54, '#ff6aa8', 0.65);
    var burst = sh().St(0, 0, 8, 46, 22, -Math.PI / 2);
    cel(c, burst, '#ff4d8d', { off: 5, dark: '#b01e5a', lt: 0.35 });
    c.save(); c.clip(burst.p); c.globalAlpha = 0.45; c.fillStyle = rainbowGrad(c, 0, 0, 0, 46); c.fillRect(-50, -50, 100, 100); c.restore();
    ink(c, burst);
    var st = sh().St(0, 2, 5, 22, 9.5);
    cel(c, st, '#fff7c8', { off: 2.4, dark: '#ffc24a', hl: 0.7 });
    twinkle(L.F(), -26, -30, 7);
  });
  ICON('hunt', function (c, L) {
    swordArt(c, -22, 30, 0.66, 1.28, '#e8eef6');
    swordArt(c, 22, 30, -0.66, 1.28, '#ffe2a0');
  });
  ICON('speed', function (c, L) {
    var a = sh().M(-40, -32).Q(-40, -38, -34, -35).L(2, -6).Q(7, 0, 2, 6).L(-34, 35).Q(-40, 38, -40, 32).Z();
    var b = sh().M(-2, -32).Q(-2, -38, 4, -35).L(40, -6).Q(45, 0, 40, 6).L(4, 35).Q(-2, 38, -2, 32).Z();
    cel(c, a, '#ffe14a', { off: 4, dark: '#f08a12', hl: 0.6 });
    cel(c, b, '#ffe14a', { off: 4, dark: '#f08a12', hl: 0.6 });
  });
  ICON('pause', function (c, L) {
    cel(c, sh().R(-30, -38, 22, 76, 8), '#ffffff', { off: 5, dk: 0.25, hl: 0.4 });
    cel(c, sh().R(8, -38, 22, 76, 8), '#ffffff', { off: 5, dk: 0.25, hl: 0.4 });
  });
  ICON('skull', function (c, L) {
    var s = sh().M(-34, -6).C(-36, -40, -16, -46, 0, -46).C(16, -46, 36, -40, 34, -6).C(34, 6, 24, 10, 22, 18).L(22, 30).Q(22, 36, 16, 36).L(-16, 36).Q(-22, 36, -22, 30).L(-22, 18).C(-24, 10, -34, 6, -34, -6).Z();
    cel(c, s, '#f6f1ea', { off: 5, dk: 0.3, hl: 0.5 });
    flat(c, sh().E(-14, -6, 9.5, 11, 0.15), '#2a1838', 0.8);
    flat(c, sh().E(14, -6, 9.5, 11, -0.15), '#2a1838', 0.8);
    flat(c, sh().O(-11, -9, 2.6), '#ffffff', 0); flat(c, sh().O(17, -9, 2.6), '#ffffff', 0);
    flat(c, sh().M(0, 6).L(4, 13).L(-4, 13).Z(), '#2a1838', 0.6);
    line(c, sh().M(-10, 22).L(-10, 34).M(0, 22).L(0, 35).M(10, 22).L(10, 34), rgba(OUT, 0.8), 0.9);
  });
  function crownArt(c, L, x, y, s, gemCol) {
    var T = function () { return sh().T(x, y, 0, s); };
    var cr = T().M(-38, 22).L(-42, -20).L(-20, 0).L(0, -34).L(20, 0).L(42, -20).L(38, 22).Q(0, 30, -38, 22).Z();
    gold(c, cr, { off: 5 });
    var band = T().M(-38, 22).L(-39, 10).Q(0, 18, 39, 10).L(38, 22).Q(0, 30, -38, 22).Z();
    gold(c, band, { col: '#ffb52a', off: 2, shine: 0 });
    [[-42, -20], [0, -34], [42, -20]].forEach(function (p) { gold(c, T().O(p[0], p[1] - 3, 5.2), { off: 1.2 }); });
    cel(c, T().O(0, 14, 6), gemCol || '#ff3a5a', { off: 1.6, hl: 0.7 });
    cel(c, T().O(-22, 15, 4.2), '#3ad0ff', { off: 1.2, hl: 0.7 });
    cel(c, T().O(22, 15, 4.2), '#5af07a', { off: 1.2, hl: 0.7 });
  }
  ICON('crown', function (c, L) { crownArt(c, L, 0, 4, 1); twinkle(L.F(), 30, -30, 6); });
  ICON('clock', function (c, L) {
    gold(c, sh().R(-8, -48, 16, 10, 3));
    both(function (s) { gold(c, sh().T(s * 30, -34, s * 0.7).R(-6, -4, 12, 8, 3), { shine: 0 }); });
    var rim = sh().O(0, 4, 40);
    gold(c, rim);
    var face = sh().O(0, 4, 31);
    cel(c, face, '#fffaf0', { off: -3, dark: '#e2d6c6', hl: 0.5, lw: 0.7 });
    for (var i = 0; i < 12; i++) {
      var a = TAU * i / 12, r1 = i % 3 ? 26 : 23;
      line(c, sh().M(Math.cos(a) * r1, 4 + Math.sin(a) * r1).L(Math.cos(a) * 28.5, 4 + Math.sin(a) * 28.5), OUT, i % 3 ? 0.7 : 1.2);
    }
    line(c, sh().M(0, 4).L(0, -18), OUT, 1.8);
    line(c, sh().M(0, 4).L(14, 12), '#e8304a', 1.5);
    cel(c, sh().O(0, 4, 3.6), '#e8304a', { off: 0.8 });
  });
  ICON('heart', function (c, L) {
    var h = sh().M(0, 40).C(-16, 28, -44, 8, -44, -14).C(-44, -32, -30, -42, -18, -42).C(-8, -42, -2, -36, 0, -28).C(2, -36, 8, -42, 18, -42).C(30, -42, 44, -32, 44, -14).C(44, 8, 16, 28, 0, 40).Z();
    cel(c, h, '#ff3d64', { off: 6, dark: '#b0123e', lt: 0.35, hl: 0.5 });
    shine(c, h, 0.85, { x: 0.24, y: 0.22, w: 0.12, h: 0.1, r: -0.7 });
  });
  function giftArt(c, L, x, y, s, col, rib) {
    var T = function () { return sh().T(x, y, 0, s); };
    cel(c, T().R(-34, -8, 68, 46, 5), col, { off: 5, lt: 0.25 });
    cel(c, T().R(-39, -22, 78, 18, 5), lt(col, 0.1), { off: 3, lt: 0.3 });
    cel(c, T().R(-7, -22, 14, 60, 2), rib, { off: 2, hl: 0.5, lt: 0.35 });
    both(function (sd) {
      var lp = T().M(0, -22).C(sd * 10, -46, sd * 34, -44, sd * 26, -28).C(sd * 20, -22, sd * 8, -22, 0, -22).Z();
      cel(c, lp, rib, { off: 2.4, hl: 0.5, lt: 0.35 });
    });
    cel(c, T().R(-7, -28, 14, 10, 4), rib, { off: 1.4, hl: 0.5 });
  }
  ICON('gift', function (c, L) { giftArt(c, L, 0, 4, 1, '#ff6aa8', '#ffe14a'); twinkle(L.F(), 32, -36, 6); });
  ICON('box', function (c, L) {
    glowDot(L.B(), 0, 0, 56, '#ffd84a', 0.5);
    var bx = sh().R(-38, -26, 76, 64, 7);
    cel(c, bx, '#c9782c', { off: 6, lt: 0.25 });
    line(c, sh().M(-38, -6).L(38, -6).M(-38, 16).L(38, 16), rgba('#7a3e14', 0.7), 0.9);
    gold(c, sh().R(-42, -34, 84, 14, 5));
    both(function (s) { gold(c, sh().R(s * 30 - 5, -26, 10, 64, 2), { shine: 0 }); });
    questionMark(c, 0, 12, 1.25, '#fff4a8');
    twinkle(L.F(), -30, -38, 6); twinkle(L.F(), 34, 26, 5);
  });
  // extras
  ICON('monster', function (c, L) {
    var b = sh().M(-38, 30).C(-44, 0, -28, -30, 0, -36).C(28, -30, 44, 0, 38, 30).Q(0, 40, -38, 30).Z();
    cel(c, b, '#9a6bff', { off: 6, dark: '#5a34b0', hl: 0.5 });
    both(function (s) { cel(c, sh().M(s * 14, -30).L(s * 26, -48).L(s * 30, -24).Z(), '#9a6bff', { off: 2, dark: '#5a34b0' }); });
    mface(c, -1, 0, { s: 1.6, iris: '#ff3a6a', mouth: 'fang', my: 12, ms: 1.6, blush: 0.6 });
  });
  ICON('star', function (c, L) { var s = sh().St(0, 4, 5, 46, 21); cel(c, s, '#ffd84a', { off: 6, dark: '#f08a12', hl: 0.6 }); shine(c, s, 0.7, { x: 0.38, y: 0.28, w: 0.1, h: 0.1 }); });
  ICON('gear', function (c, L) {
    var g = sh().St(0, 0, 10, 44, 34, 0);
    var ring = sh(); var n = 10, i;
    for (i = 0; i < n; i++) {
      var a0 = TAU * i / n, a1 = a0 + TAU / n * 0.5;
      var p = [[Math.cos(a0 - 0.12) * 33, Math.sin(a0 - 0.12) * 33], [Math.cos(a0) * 44, Math.sin(a0) * 44], [Math.cos(a1) * 44, Math.sin(a1) * 44], [Math.cos(a1 + 0.12) * 33, Math.sin(a1 + 0.12) * 33]];
      if (i === 0) ring.M(p[0][0], p[0][1]); else ring.L(p[0][0], p[0][1]);
      ring.L(p[1][0], p[1][1]).L(p[2][0], p[2][1]).L(p[3][0], p[3][1]);
    }
    ring.Z(); ring.E(0, 0, 14, 14).EO();
    void g;
    cel(c, ring, '#c3ccd8', { off: 5, dk: 0.45, hl: 0.5 });
  });
  ICON('chat', function (c, L) {
    var b = sh().M(-40, -10).C(-40, -34, -20, -40, 0, -40).C(20, -40, 40, -34, 40, -10).C(40, 12, 20, 18, 4, 18).L(-16, 36).L(-12, 17).C(-30, 14, -40, 6, -40, -10).Z();
    cel(c, b, '#ffffff', { off: 5, dk: 0.25, hl: 0.4 });
    [-18, 0, 18].forEach(function (x) { cel(c, sh().O(x, -10, 5.4), '#7a5af0', { off: 1.4, hl: 0.4 }); });
  });
  ICON('play', function (c, L) { var p = sh().M(-24, -38).Q(-24, -46, -16, -41).L(34, -6).Q(40, 0, 34, 6).L(-16, 41).Q(-24, 46, -24, 38).Z(); cel(c, p, '#5ef08a', { off: 5, dark: '#1f9a4a', hl: 0.6 }); });
  ICON('merge', function (c, L) {
    [[-26, 18, '#c9d1d9'], [0, 26, '#c9d1d9'], [26, 18, '#c9d1d9']].forEach(function (p) { cel(c, sh().O(p[0], p[1], 10), p[2], { off: 2, dk: 0.3 }); });
    var a = sh().M(0, -46).L(22, -20).L(9, -20).L(9, 4).L(-9, 4).L(-9, -20).L(-22, -20).Z();
    cel(c, a, '#b46bff', { off: 4, dark: '#6a2fc0', hl: 0.5 });
  });
  ICON('sell', function (c, L) {
    coinArt(c, L, -6, 6, 32);
    var a = sh().M(44, -24).L(24, -46).L(24, -34).L(4, -34).L(4, -14).L(24, -14).L(24, -2).Z();
    cel(c, a, '#5ef08a', { off: 3, dark: '#1f9a4a', hl: 0.5 });
  });
  ICON('lock', function (c, L) {
    var sh1 = sh().M(-20, -6).L(-20, -22).C(-20, -50, 20, -50, 20, -22).L(20, -6).L(11, -6).L(11, -22).C(11, -38, -11, -38, -11, -22).L(-11, -6).Z();
    metal(c, sh1, '#c3ccd8');
    gold(c, sh().R(-32, -10, 64, 50, 8));
    flat(c, sh().O(0, 10, 6), '#5a3010', 0.6); flat(c, sh().R(-2.6, 12, 5.2, 14, 2), '#5a3010', 0.6);
  });
  ICON('sound', function (c, L) {
    cel(c, sh().M(-38, -14).L(-20, -14).L(2, -36).L(2, 36).L(-20, 14).L(-38, 14).Z(), '#ffffff', { off: 4, dk: 0.25 });
    line(c, sh().A(4, 0, 18, -0.9, 0.9), OUT, 4.2); line(c, sh().A(4, 0, 18, -0.9, 0.9), '#ffffff', 2.2);
    line(c, sh().A(4, 0, 32, -0.85, 0.85), OUT, 4.2); line(c, sh().A(4, 0, 32, -0.85, 0.85), '#ffffff', 2.2);
  });
  ICON('mute', function (c, L) {
    cel(c, sh().M(-38, -14).L(-20, -14).L(2, -36).L(2, 36).L(-20, 14).L(-38, 14).Z(), '#c9d1d9', { off: 4, dk: 0.25 });
    var x = sh().M(14, -16).L(42, 16).M(42, -16).L(14, 16);
    line(c, x, OUT, 6); line(c, x, '#ff4d6d', 3.4);
  });

  // ═════════════════════════════ RIG BUILDING ═════════════════════════════
  var SCR = null, SCRX = null;     // read-back scratch (willReadFrequently) for trimming
  /** Crop fully transparent margins (smaller blits, less memory). */
  function trim(cmp) {
    var cv = cmp.cv, w = cv.width, h = cv.height, x, y, i;
    if (w * h < 100) return cmp;
    if (!SCR || SCR.width < w || SCR.height < h) {
      SCR = mk(Math.max(w, SCR ? SCR.width : 0), Math.max(h, SCR ? SCR.height : 0));
      SCRX = SCR.getContext('2d', { willReadFrequently: true });
    }
    SCRX.clearRect(0, 0, w, h); SCRX.drawImage(cv, 0, 0);
    var d = SCRX.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (y = 0; y < h; y++) {
      i = y * w * 4 + 3;
      for (x = 0; x < w; x++, i += 4) {
        if (d[i] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      }
    }
    if (x1 < 0) return cmp;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
    return cropTo(cmp, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }
  function cropTo(cmp, x0, y0, w, h) {
    if (x0 === 0 && y0 === 0 && w === cmp.cv.width && h === cmp.cv.height) return cmp;
    var nc = mk(w, h);
    nc.getContext('2d').drawImage(cmp.cv, -x0, -y0);
    var out = { cv: nc, ax: cmp.ax - x0, ay: cmp.ay - y0 };
    for (var key in cmp) if (key !== 'cv' && key !== 'ax' && key !== 'ay' && key !== 'mir') out[key] = cmp[key];
    return out;
  }
  function buildParts(def, M, rig) {
    var list = def.parts || [], i;
    for (i = 0; i < list.length; i++) {
      var p = list[i];
      var pc = trim(comp(p.draw, p.box, M, 0, p.noOutline));
      pc.px = p.pv[0] * M.k; pc.py = p.pv[1] * M.k; pc.anim = p.anim; pc.def = p;
      (p.z < 0 ? rig.back : rig.front).push(pc);
    }
  }
  /** Union of a def's box and its parts' boxes (+ slack for animation), art units. */
  function unionBox(def, slack) {
    var b = def.box.slice(), list = def.parts || [], i;
    for (i = 0; i < list.length; i++) {
      var q = list[i].box;
      b[0] = Math.min(b[0], q[0] - slack); b[1] = Math.min(b[1], q[1] - slack); b[2] = Math.max(b[2], q[2] + slack); b[3] = Math.max(b[3], q[3] + slack);
    }
    return b;
  }
  /** Flatten body + parts (posed at time t) into one canvas: {cv, ax, ay}. */
  function flatten(rig, box, pad, t, a, ph) {
    var k = rig.k, W = Math.ceil((box[2] - box[0]) * k + pad * 2), H = Math.ceil((box[3] - box[1]) * k + pad * 2);
    var ax = Math.round(-box[0] * k + pad), ay = Math.round(-box[1] * k + pad);
    var cv = mk(W, H), c = cv.getContext('2d');
    var one = function (p) {
      c.setTransform(1, 0, 0, 1, ax, ay);
      if (p.anim) {
        partAnim(p, t, a, ph);
        c.translate(p.px + PA.dx * k, p.py + PA.dy * k); c.rotate(PA.r); c.scale(PA.sx, PA.sy); c.translate(-p.px, -p.py);
      }
      c.drawImage(p.cv, -p.ax, -p.ay);
    };
    rig.back.forEach(one);
    c.setTransform(1, 0, 0, 1, ax, ay); c.drawImage(rig.body.cv, -rig.body.ax, -rig.body.ay);
    rig.front.forEach(one);
    return { cv: cv, ax: ax, ay: ay };
  }
  var RIM_FRAMES = 8;
  function buildUnitRig(def, bucket) {
    var M = metrics(bucket), r = def.r | 0;
    var gp = r >= 2 ? Math.ceil(bucket * (r >= 4 ? 0.11 : 0.085)) + 3 : 0;
    var body = comp(def.draw, def.box, M, 0);
    var rig = { k: M.k, M: M, body: trim(body), back: [], front: [], glow: null, rim: null, ring: null, ringF: null, v: {} };
    buildParts(def, M, rig);
    if (r >= 2) {
      var ub = unionBox(def, 0), flat0 = flatten(rig, ub, M.pad + gp, 0, 0, 0), R = RAR[r];
      if (r < 4) {
        rig.glow = trim({ cv: glowOf(flat0.cv, R.g, bucket * (r === 3 ? 0.085 : 0.07), M.ow * 0.7, r === 3 ? 1 : 0.85), ax: flat0.ax, ay: flat0.ay });
      } else {
        var band = clamp(bucket * 0.024, 1.3, 3.6);
        var mask = dilate(flat0.cv, band, '#ffffff');
        var halo = glowOf(flat0.cv, '#ff74b4', bucket * 0.09, band, 0.75);
        var cx = flat0.ax, cy = flat0.ay - 52 * M.k;
        rig.rim = [];
        var rc = mk(mask.width, mask.height), x = rc.getContext('2d'), crop = null;
        for (var f = 0; f < RIM_FRAMES; f++) {
          var cv = mk(mask.width, mask.height), c = cv.getContext('2d');
          c.drawImage(halo, 0, 0);
          x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, rc.width, rc.height);
          x.drawImage(mask, 0, 0);
          x.globalCompositeOperation = 'source-in';
          x.fillStyle = rainbowGrad(x, cx, cy, TAU * f / RIM_FRAMES, 60 * M.k);
          x.fillRect(0, 0, rc.width, rc.height);
          c.drawImage(rc, 0, 0);
          var fr = { cv: cv, ax: flat0.ax, ay: flat0.ay };
          if (!crop) { var tr = trim(fr); crop = [flat0.ax - tr.ax, flat0.ay - tr.ay, tr.cv.width, tr.cv.height]; rig.rim.push(tr); }
          else rig.rim.push(cropTo(fr, crop[0], crop[1], crop[2], crop[3]));
        }
      }
    }
    if (r === 4) { rig.ringF = []; for (var j = 0; j < RING_FRAMES; j++) rig.ringF.push(ringImg(4, bucket, j)); }
    else rig.ring = ringImg(r, bucket, 0);
    rig.spk = sparkleImg(bucket * 0.2, r === 4 ? '#ff9ad6' : '#ffd35a');
    rig.spk2 = sparkleImg(bucket * 0.2, '#9ff0ff');
    rig.spk3 = sparkleImg(bucket * 0.2, '#fff3a0');
    if (def.fx) rig.fx = def.fx.map(function (q) { return { x: q.x * M.k, y: q.y * M.k, img: sparkleImg(bucket * (q.s || 8) / 100 * 1.6, q.c || '#ffffff'), sp: q.sp || 4 }; });
    if (r === 4) rig.aura = auraImg(bucket, '#ff86c8');
    return rig;
  }
  var PERIOD = { wingL: TAU / 17, wingR: TAU / 17, chomp: TAU / 9, slowL: TAU / 4, slowR: TAU / 4, cape: TAU / 5, flap: TAU / 11 };
  function buildMonRig(def, bucket) {
    var M = metrics(bucket), live = !!def.boss;
    var pad = def.boss ? Math.ceil(bucket * 0.04) : 0;
    var body = comp(def.draw, def.box, M, pad);
    var rig = { k: M.k, M: M, body: trim(body), back: [], front: [], st: {}, live: live };
    buildParts(def, M, rig);
    if (!live) {
      var hasParts = rig.back.length + rig.front.length > 0, n = hasParts ? (def.frames || 6) : 1, cyc = 1, i;
      (def.parts || []).forEach(function (p) { if (PERIOD[p.anim]) cyc = Math.max(cyc === 1 ? 0 : cyc, PERIOD[p.anim]); });
      rig.cycle = def.cycle || cyc;
      rig.frames = [];
      var ub = unionBox(def, 6);
      for (i = 0; i < n; i++) rig.frames.push(hasParts ? trim(flatten(rig, ub, M.pad, rig.cycle * i / n, 0, 0)) : rig.body);
      rig.tilt = def.gait === 'roll' ? 0.2 : (def.gait === 'heavy' ? (def.tilt || 0.06) : (def.gait === 'walk' ? (def.tilt || 0.075) : 0));
    }
    rig.shadow = shadowImg(bucket, def.shadow || 0.8);
    if (def.fx) rig.fx = def.fx.map(function (q) { return { x: q.x * M.k, y: q.y * M.k, img: sparkleImg(bucket * (q.s || 8) / 100 * 1.6, q.c || '#ffffff'), sp: q.sp || 4 }; });
    return rig;
  }
  /** Pre-rotated pose of a component around its anchor (feet) — runtime blits stay axis-aligned. */
  function tiltOf(cmp, th) {
    var key = th > 0 ? 'tp' : 'tn';
    if (cmp[key]) return cmp[key];
    var w = cmp.cv.width, h = cmp.cv.height, ax = cmp.ax, ay = cmp.ay, co = Math.cos(th), si = Math.sin(th);
    var xs = [], ys = [];
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(function (p) { var dx = p[0] - ax, dy = p[1] - ay; xs.push(co * dx - si * dy); ys.push(si * dx + co * dy); });
    var x0 = Math.floor(Math.min.apply(null, xs)) - 1, x1 = Math.ceil(Math.max.apply(null, xs)) + 1;
    var y0 = Math.floor(Math.min.apply(null, ys)) - 1, y1 = Math.ceil(Math.max.apply(null, ys)) + 1;
    var cv = mk(x1 - x0, y1 - y0), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.translate(-x0, -y0); c.rotate(th); c.drawImage(cmp.cv, -ax, -ay);
    cmp[key] = { cv: cv, ax: -x0, ay: -y0 };
    return cmp[key];
  }
  var SQ_STEP = 0.03;
  /** Pre-scaled (squash/stretch) pose of a component, anchored at the feet. */
  function squashOf(cmp, qx, qy) {
    var sq = cmp.sq || (cmp.sq = {}), key = qx * 100 + qy, v = sq[key];
    if (v) return v;
    var sx = 1 + qx * SQ_STEP, sy = 1 + qy * SQ_STEP;
    var w = Math.max(1, Math.round(cmp.cv.width * sx)), h = Math.max(1, Math.round(cmp.cv.height * sy));
    var cv = mk(w, h), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(cmp.cv, 0, 0, w, h);
    v = sq[key] = { cv: cv, ax: Math.round(cmp.ax * sx), ay: Math.round(cmp.ay * sy) };
    return v;
  }
  var VARIANT_COL = { flash: '#ffffff', ice: '#9fe8ff', poison: '#86ff5c', rage: '#ff2a3a', dark: '#1b1030' };
  var greyT0 = 0, greyN = 0;
  /** ≤ 10 new grey variants per ~frame (pixel read-back), so the first time-stop never hitches */
  function greyOk() {
    var t = now();
    if (t - greyT0 > 14) { greyT0 = t; greyN = 0; }
    return greyN++ < 10;
  }
  /** Desaturated, slightly blue copy (luminance kept) — the "time stopped" look, blended over the coloured sprite. */
  function greyCanvas(src) {
    var w = src.width, h = src.height, cv = mk(w, h), c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(src, 0, 0);
    try {
      var id = c.getImageData(0, 0, w, h), d = id.data;
      for (var i = 0; i < d.length; i += 4) {
        var L = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        d[i] = L * 0.84; d[i + 1] = L * 0.9; d[i + 2] = Math.min(255, L * 1.12 + 10);
      }
      c.putImageData(id, 0, 0);
    } catch (e) { /* tainted / no readback: fall back to a flat silhouette */ return silhouette(src, '#8a93b8'); }
    return cv;
  }
  /** Solid-colour variant (flash / ice / poison / rage / dark) — or 'grey' (desaturated) — of one component. */
  function tintOf(cmp, name) {
    var v = cmp.v || (cmp.v = {});
    var t = v[name];
    if (!t) {
      t = v[name] = { cv: name === 'grey' ? greyCanvas(cmp.cv) : silhouette(cmp.cv, VARIANT_COL[name] || '#ffffff'), ax: cmp.ax, ay: cmp.ay, px: cmp.px, py: cmp.py, anim: cmp.anim, def: cmp.def };
    }
    return t;
  }
  /** Variant of a whole live rig (body + parts). */
  function variant(rig, name) {
    var v = rig.v || (rig.v = {});
    if (v[name]) return v[name];
    v[name] = { body: tintOf(rig.body, name), back: rig.back.map(function (p) { return tintOf(p, name); }), front: rig.front.map(function (p) { return tintOf(p, name); }) };
    return v[name];
  }

  // ── part animation presets ──
  var PA = { r: 0, sx: 1, sy: 1, dx: 0, dy: 0 };
  function partAnim(p, t, a, ph) {
    PA.r = 0; PA.sx = 1; PA.sy = 1; PA.dx = 0; PA.dy = 0;
    var an = p.anim, s;
    if (!an) return PA;
    if (typeof an === 'function') { an(t, a, PA, ph); return PA; }
    switch (an) {
      case 'flap': s = Math.sin(t * 11 + ph); PA.sx = 0.78 + 0.22 * s; break;
      case 'wingL': s = Math.sin(t * 17 + ph); PA.r = -0.55 * s; PA.sy = 1 - 0.12 * s; break;
      case 'wingR': s = Math.sin(t * 17 + ph); PA.r = 0.55 * s; PA.sy = 1 - 0.12 * s; break;
      case 'slowL': s = Math.sin(t * 4 + ph); PA.r = -0.16 * s; break;
      case 'slowR': s = Math.sin(t * 4 + ph); PA.r = 0.16 * s; break;
      case 'spin': PA.r = t * 1.6 + a * 2.5; break;
      case 'spinFast': PA.r = t * 4 + a * 4; break;
      case 'hover': PA.dy = Math.sin(t * 2.2 + ph) * 3 - a * 3; break;
      case 'chomp': s = 0.5 + 0.5 * Math.sin(t * 9 + ph); PA.r = -0.38 * s; break;
      case 'cape': s = Math.sin(t * 5 + ph); PA.sx = 1 + 0.07 * s; PA.sy = 1 - 0.02 * s; break;
    }
    return PA;
  }
  // Rotating parts (wings, clock hands, wheels, orbiting dice…) are drawn from cached copies pre-rotated around
  // their pivot (≈4° steps): a rotated drawImage costs ~8× an axis-aligned one on a CPU rasterizer.
  var PR_N = 90, PR_STEP = TAU / PR_N;
  var rotT0 = 0, rotUsed = 0;
  function rotPart(p, r, sx, sy, force) {
    var tq = r % TAU; if (tq < 0) tq += TAU;
    var qr = Math.round(tq / PR_STEP) % PR_N, qs = Math.round((sx - 1) / 0.04), qt = Math.round((sy - 1) / 0.04);
    if (qs < -30 || qs > 30 || qt < -30 || qt > 30) return null;
    var tab = p.rc || (p.rc = new Map()), key = (qr * 64 + qs + 32) * 64 + qt + 32, e = tab.get(key);
    if (e) return e;
    if (tab.size >= 200) return null;
    if (!force) {                                     // ≤ 1.5 ms of copies per ~frame; the live rotated blit covers the rest
      var tn = now();
      if (tn - rotT0 > 14) { rotT0 = tn; rotUsed = 0; }
      if (rotUsed > 1.5) return null;
      var tb = tn;
    }
    var rr = qr * PR_STEP, fx = 1 + qs * 0.04, fy = 1 + qt * 0.04, co = Math.cos(rr), si = Math.sin(rr);
    var W = p.cv.width, H = p.cv.height, px = p.px, py = p.py, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var c4 = 0; c4 < 4; c4++) {
      var qx = (c4 & 1 ? W : 0) - p.ax - px, qy = (c4 & 2 ? H : 0) - p.ay - py;
      var wx = px + co * qx * fx - si * qy * fy, wy = py + si * qx * fx + co * qy * fy;
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wy < y0) y0 = wy; if (wy > y1) y1 = wy;
    }
    var ax = Math.round(-x0) + 1, ay = Math.round(-y0) + 1, cv = mk(Math.ceil(x1 - x0) + 3, Math.ceil(y1 - y0) + 3), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.setTransform(1, 0, 0, 1, ax, ay); c.translate(px, py); c.rotate(rr); c.scale(fx, fy); c.translate(-px, -py);
    c.drawImage(p.cv, -p.ax, -p.ay);
    e = { cv: cv, ax: ax, ay: ay, nm: 1 };
    tab.set(key, e);
    if (!force) rotUsed += now() - tb;
    return e;
  }
  /** pre-build the rotated part copies an idle rig will use (sampled over 12 s of its animation clock) */
  function warmRot(rig) {
    var lists = [rig.back, rig.front], n = 0;
    for (var l = 0; l < 2; l++) {
      var list = lists[l] || [];
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        if (!p.anim) continue;
        for (var t = 0; t < 12; t += 1 / 40) {
          partAnim(p, t, 0, 0);
          if (PA.r && rotPart(p, PA.r, PA.sx, PA.sy, true)) n++;
          if (p.rc && p.rc.size >= 200) break;
        }
      }
    }
    return n;
  }
  function drawParts(ctx, list, t, a, ph, b0, b1, b2, b3, b4, b5, k) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      mset(b0, b1, b2, b3, b4, b5);
      if (p.anim) {
        partAnim(p, t, a, ph);
        if (PA.r) {
          var rp = rotPart(p, PA.r, PA.sx, PA.sy);
          if (rp) { mtr(PA.dx * k, PA.dy * k); blit(ctx, rp); continue; }
        }
        mtr(p.px + PA.dx * k, p.py + PA.dy * k); mrot(PA.r); msc(PA.sx, PA.sy); mtr(-p.px, -p.py);
      }
      blit(ctx, p);
    }
  }

  function hash01(x, y) { var s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }
  var lastM = null;               // caller transform of the current draw (restored on error)
  var SC = { bucket: 0, u: 0 };   // resolved bucket + ctx-units-per-image-px for the current draw
  function resolveScale(size, es) {
    var dev = size * es, b = bucketOf(dev), r = dev / b;
    SC.bucket = b;
    SC.u = (r > 1 - SNAP_RATIO && r < 1 + SNAP_RATIO ? 1 : r) / es;
  }

  // ═════════════════════════════ drawUnit ═════════════════════════════
  function drawUnit(ctx, id, x, y, size, o) {
    if (!HAS_DOM || !ctx || !(size > 0.5)) return;
    var def = UDEF[id] || UDEF.mystery;
    o = o || NOOPT;
    var m = lastM = ctx.getTransform(), es = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    resolveScale(size, es);
    var rig = getRig(def, 'u:', SC.bucket, buildUnitRig);
    var u = rig.bucket === SC.bucket ? SC.u : size * es / rig.bucket / es;
    var t = +o.t || 0, a = o.atk > 0 ? (o.atk > 1 ? 1 : +o.atk) : 0, fl = o.flip ? -1 : 1;
    var al = o.alpha == null ? 1 : +o.alpha;
    if (!(al > 0)) return;
    var ga = ctx.globalAlpha, A0 = ga * al;
    var su = size / 100, k = rig.k, i, s;
    var ph = hash01(Math.round(x * 4) * 0.1, Math.round(y * 4) * 0.1) * TAU;
    var fx = x, fy = y + size * 0.5;
    var w = t * 3.6 + ph;
    var bob = (0.5 - 0.5 * Math.cos(w)) * 2.4 + (def.hover ? 7 + Math.sin(t * 2.6 + ph) * 3 : 0);
    var sy = 1, sx = 1, rec = 0;
    if (a > 0) {                                       // attack: squash at the shot, stretch, settle + recoil
      var p = 1 - a, env = a * a, osc = Math.cos(p * 7.2);
      sy = 1 - 0.17 * env * osc; sx = 1 + 0.14 * env * osc; rec = 5.5 * env;
    }
    var R = def.r | 0, lite = !!o.lite;               // lite (renderer's low/auto-low quality): no sparkles, no cross-fades
    ctx.globalAlpha = A0;
    if (R === 4) {                                     // soft pulsing aura
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(fx, fy - 44 * su); msc(u, u);
      ctx.globalAlpha = A0 * (0.55 + 0.25 * Math.sin(t * 3.1 + ph));
      blit(ctx, rig.aura);
      ctx.globalAlpha = A0;
    }
    mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(fx, fy); msc(u, u);
    if (R === 4) {
      var rp = (t * RING_FRAMES / 2.4 + ph) % RING_FRAMES, r0 = Math.floor(rp), rf = rp - r0;
      blit(ctx, rig.ringF[r0]);
      if (rf > 0.05 && !lite) { ctx.globalAlpha = A0 * rf; blit(ctx, rig.ringF[(r0 + 1) % RING_FRAMES]); ctx.globalAlpha = A0; }
    } else blit(ctx, rig.ring);
    if (o.sel) {
      s = 1 + 0.05 * Math.sin(t * 7);
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(fx, fy); msc(u * s, u * s);
      blit(ctx, selImg(rig.bucket));
    }
    mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(fx - fl * rec * su, fy - bob * su); msc(fl * sx * u, sy * u);
    var b0 = mA, b1 = mB, b2 = mC, b3 = mD, b4 = mE, b5 = mF;
    if (rig.glow) {
      if (R === 3) ctx.globalAlpha = A0 * (0.8 + 0.2 * Math.sin(t * 3 + ph));
      blit(ctx, rig.glow);
      ctx.globalAlpha = A0;
    }
    if (rig.rim) {
      var fp = (t * RIM_FRAMES / 1.6 + ph) % RIM_FRAMES, f0 = Math.floor(fp), ff = fp - f0;
      blit(ctx, rig.rim[f0]);
      if (ff > 0.05 && !lite) { ctx.globalAlpha = A0 * ff; mset(b0, b1, b2, b3, b4, b5); blit(ctx, rig.rim[(f0 + 1) % RIM_FRAMES]); ctx.globalAlpha = A0; }
    }
    if (R === 4 && !lite) orbitSparkles(ctx, rig, m, fx, fy - bob * su, u, su, t + ph, -1, A0);
    if (rig.back.length) drawParts(ctx, rig.back, t, a, ph, b0, b1, b2, b3, b4, b5, k);
    mset(b0, b1, b2, b3, b4, b5); blit(ctx, rig.body);
    if (rig.front.length) drawParts(ctx, rig.front, t, a, ph, b0, b1, b2, b3, b4, b5, k);
    if (rig.fx) {                                      // prop glints (fuse spark, scope glint, …)
      for (i = 0; i < rig.fx.length; i++) {
        var g = rig.fx[i];
        s = 0.62 + 0.38 * Math.sin(t * g.sp + i * 1.7 + ph) + a * 0.5;
        mset(b0, b1, b2, b3, b4, b5); mtr(g.x, g.y); msc(s, s);
        blit(ctx, g.img);
      }
    }
    if (lite) { /* no sparkles */ }
    else if (R === 4) orbitSparkles(ctx, rig, m, fx, fy - bob * su, u, su, t + ph, 1, A0);
    else if (R === 3) {                                // golden twinkles
      for (i = 0; i < 2; i++) {
        s = Math.sin(t * 2.4 + i * 2.6 + ph);
        if (s <= 0.05) continue;
        s = s * s;
        mset(m.a, m.b, m.c, m.d, m.e, m.f);
        mtr(fx + (i ? 27 : -25) * su, fy - bob * su + (i ? -30 : -90) * su); msc(u * s, u * s);
        ctx.globalAlpha = A0 * s; blit(ctx, i ? rig.spk3 : rig.spk);
      }
      ctx.globalAlpha = A0;
    }
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.globalAlpha = ga;
  }
  function orbitSparkles(ctx, rig, m, fx, fy, u, su, t, side, A0) {
    for (var i = 0; i < 3; i++) {
      var th = t * 1.9 + i * TAU / 3, d = Math.sin(th);
      if ((d >= 0) !== (side > 0)) continue;
      var px = Math.cos(th) * 36, py = -48 + d * 9 + Math.sin(th * 2 + i) * 7;
      var s = (0.62 + 0.3 * d) * (0.85 + 0.15 * Math.sin(t * 7 + i * 2));
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(fx + px * su, fy + py * su); msc(u * s, u * s);
      ctx.globalAlpha = A0 * (0.55 + 0.45 * (d * 0.5 + 0.5));
      blit(ctx, i === 0 ? rig.spk : (i === 1 ? rig.spk2 : rig.spk3));
    }
    ctx.globalAlpha = A0;
  }

  // ═════════════════════════════ drawMonster ═════════════════════════════
  var G = { lift: 0, rot: 0, sx: 1, sy: 1, tl: 0 };
  function gait(def, ph, t, amp, seed) {
    var g = def.gait || 'walk', s, c2, sq;
    G.lift = def.lift || 0; G.rot = 0; G.sx = 1; G.sy = 1; G.tl = 0;
    switch (g) {
      case 'hop':                         // slimes, mushrooms, mimic: hop with squash on landing
        c2 = ph * 0.5; c2 -= Math.floor(c2);
        s = Math.sin(Math.PI * c2);
        sq = Math.pow(1 - s, 6);
        G.lift += s * (def.hopH || 12) * amp;
        G.sy = 1 + (0.06 * s - 0.15 * sq) * amp + 0.025 * Math.sin(t * 5 + seed);
        G.sx = 1 + (-0.04 * s + 0.13 * sq) * amp - 0.02 * Math.sin(t * 5 + seed);
        break;
      case 'squish':                      // king slime: heavy wobble
        s = Math.sin(ph * Math.PI * 0.6 + t * 2.2 + seed);
        G.sy = 1 + 0.07 * s * amp; G.sx = 1 - 0.06 * s * amp;
        G.lift += Math.max(0, Math.sin(ph * Math.PI * 0.3)) * 5 * amp;
        break;
      case 'walk':                        // goblins, imps, skeletons: bouncy 3-pose waddle
        s = Math.sin(ph * Math.PI);
        G.lift += Math.abs(s) * (def.hopH || 5) * amp;
        G.tl = amp > 0.5 ? (s > 0.4 ? 1 : (s < -0.4 ? -1 : 0)) : 0;
        G.rot = s * 0.075 * amp;
        break;
      case 'heavy':                       // turtles, golems: slow waddle
        s = Math.sin(ph * Math.PI * 0.8);
        G.lift += Math.abs(s) * (def.hopH || 2) * amp;
        G.tl = amp > 0.5 ? (s > 0.45 ? 1 : (s < -0.45 ? -1 : 0)) : 0;
        G.rot = s * (def.tilt || 0.06) * amp;
        break;
      case 'float':                       // ghosts, liches, dice god, dragon
        G.lift += (Math.sin(t * 2.6 + seed) * 4 + 3) * (amp * 0.8 + 0.2);
        G.rot = Math.sin(t * 1.9 + seed) * 0.06 * amp;
        break;
      case 'fly':                         // bats
        G.lift += (Math.sin(t * 3.4 + seed) * 4 + Math.sin(t * 17 + seed) * 2.2) * (amp * 0.8 + 0.2);
        break;
      case 'roll':                        // sporelings: bouncy rolling puff
        c2 = ph * 0.8; c2 -= Math.floor(c2);
        s = Math.sin(Math.PI * c2);
        G.lift += s * 9 * amp;
        G.tl = amp > 0.5 ? (c2 < 0.33 ? -1 : (c2 > 0.66 ? 1 : 0)) : 0;
        G.sy = 1 - 0.12 * Math.pow(1 - s, 5) * amp; G.sx = 1 + 0.1 * Math.pow(1 - s, 5) * amp;
        break;
    }
    return G;
  }
  function faceOf(dir) {
    if (dir === 'l' || dir === 'u') return -1;
    if (typeof dir === 'number' && dir < 0) return -1;
    return 1;
  }
  function drawComps(ctx, set, t, ph, b, k) {
    if (set.back.length) drawParts(ctx, set.back, t, 0, ph, b[0], b[1], b[2], b[3], b[4], b[5], k);
    mset(b[0], b[1], b[2], b[3], b[4], b[5]); blit(ctx, set.body);
    if (set.front.length) drawParts(ctx, set.front, t, 0, ph, b[0], b[1], b[2], b[3], b[4], b[5], k);
  }
  var BM = [1, 0, 0, 1, 0, 0];
  function drawMonster(ctx, type, x, y, size, o) {
    if (!HAS_DOM || !ctx || !(size > 0.5)) return;
    var def = MDEF[type] || MDEF.slime;
    o = o || NOOPT;
    var m = lastM = ctx.getTransform(), es = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    resolveScale(size, es);
    var rig = getRig(def, 'm:', SC.bucket, buildMonRig);
    var u = rig.bucket === SC.bucket ? SC.u : size / rig.bucket;
    var t = +o.t || 0, fxm = o.fx | 0, fl = faceOf(o.dir), flash = +o.flash || 0, mono = o.mono > 0 ? (o.mono > 1 ? 1 : +o.mono) : 0;
    var al = (o.alpha == null ? 1 : +o.alpha) * (def.alpha || 1);
    if (!(al > 0)) return;
    var ga = ctx.globalAlpha, A0 = ga * al;
    var su = size / 100, k = rig.k, lod = rig.live ? 0 : o.lod | 0;
    var frozen = (fxm & 32) !== 0, stun = (fxm & 2) !== 0;
    var seed = (o.id != null ? (o.id * 2.39996) : hash01(def.id.length, size)) % TAU;
    var ph = (x + y) / (size * (def.stride || 0.45)) + seed;
    var amp = frozen ? 0 : (stun ? 0.25 : 1);
    var tt = frozen ? seed : t;
    gait(def, ph, tt, amp, seed);
    var lift = G.lift, gsx = G.sx, gsy = G.sy, i, s;
    var gx = x, gy = y + size * 0.5;
    // ground shadow (fixed unless the monster hops)
    if (lod < 2) {
      s = lod === 0 && (def.gait === 'hop' || def.gait === 'roll' || def.gait === 'squish') ? 1 - clamp((lift - (def.lift || 0)) / 60, 0, 0.35) : 1;
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - 1.5 * su); msc(u * s, u * s);
      ctx.globalAlpha = A0 * (def.lift ? 0.75 : 1);
      blit(ctx, rig.shadow);
      ctx.globalAlpha = A0;
    }
    var st = rig.st;
    if (fxm & 128) {                                  // enraged aura (behind)
      var ra = st.rage || (st.rage = auraImg(rig.bucket, '#ff2a2a'));
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - (lift + 46) * su); msc(u * 1.08, u * 1.08);
      ctx.globalAlpha = A0 * (0.7 + 0.3 * Math.sin(t * 13));
      blit(ctx, ra);
      ctx.globalAlpha = A0;
    }
    if (rig.live) {
      // bosses: fully live rig (smooth rotation, animated parts)
      var rot = G.rot + (stun && !frozen ? Math.sin(t * 9) * 0.05 : 0);
      if (def.liveBack) liveCall(ctx, def.liveBack, m, gx, gy - lift * su, su, fl, t, A0, fxm);
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - lift * su); mrot(rot); msc(fl * gsx * u, gsy * u);
      BM[0] = mA; BM[1] = mB; BM[2] = mC; BM[3] = mD; BM[4] = mE; BM[5] = mF;
      var pt = frozen ? seed : t;
      drawComps(ctx, rig, pt, ph, BM, k);
      if (def.live && !frozen) liveCall(ctx, def.live, m, gx, gy - lift * su, su, fl, t, A0, fxm, rot);
      if (fxm & 1) { ctx.globalAlpha = A0 * 0.2; drawComps(ctx, variant(rig, 'ice'), pt, ph, BM, k); }   // bosses: light frost (the flakes say "slowed")
      if (fxm & 4) { ctx.globalAlpha = A0 * (0.2 + 0.08 * Math.sin(t * 6)); drawComps(ctx, variant(rig, 'poison'), pt, ph, BM, k); }
      if (fxm & 128) { ctx.globalAlpha = A0 * (0.22 + 0.14 * Math.sin(t * 13)); drawComps(ctx, variant(rig, 'rage'), pt, ph, BM, k); }
      if (mono > 0) { ctx.globalAlpha = A0 * mono; drawComps(ctx, variant(rig, 'grey'), pt, ph, BM, k); }
      if (flash > 0) { ctx.globalAlpha = A0 * (flash > 1 ? 1 : flash) * 0.92; drawComps(ctx, variant(rig, 'flash'), pt, ph, BM, k); }
    } else {
      // normal monsters: baked frames + pre-tilted poses → one axis-aligned blit (+ tints)
      var nf = rig.frames.length, fi = 0;
      if (nf > 1) { fi = Math.floor(((frozen ? seed : t) / rig.cycle + seed / TAU) * nf) % nf; if (fi < 0) fi += nf; }
      var cmp = rig.frames[fi];
      if (G.tl && rig.tilt) cmp = tiltOf(cmp, G.tl * rig.tilt);
      if (gsx !== 1 || gsy !== 1) {                 // squash/stretch from a few pre-scaled poses
        var qx = Math.round((gsx - 1) / SQ_STEP), qy = Math.round((gsy - 1) / SQ_STEP);
        if (qx || qy) cmp = squashOf(cmp, qx, qy);
      }
      mset(m.a, m.b, m.c, m.d, m.e, m.f); mtr(gx, gy - lift * su); msc(fl * u, u);
      BM[0] = mA; BM[1] = mB; BM[2] = mC; BM[3] = mD; BM[4] = mE; BM[5] = mF;
      blit(ctx, cmp);
      if (fxm & 1) { ctx.globalAlpha = A0 * 0.34; mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); blit(ctx, tintOf(cmp, 'ice')); }
      if (fxm & 4) { ctx.globalAlpha = A0 * (0.2 + 0.08 * Math.sin(t * 6)); mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); blit(ctx, tintOf(cmp, 'poison')); }
      if (fxm & 128) { ctx.globalAlpha = A0 * (0.22 + 0.14 * Math.sin(t * 13)); mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); blit(ctx, tintOf(cmp, 'rage')); }
      if (mono > 0) {
        var gv = cmp.v && cmp.v.grey;
        if (!gv && greyOk()) gv = tintOf(cmp, 'grey');
        if (gv) { ctx.globalAlpha = A0 * mono; mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); blit(ctx, gv); }
      }
      if (flash > 0) { ctx.globalAlpha = A0 * (flash > 1 ? 1 : flash) * 0.92; mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); blit(ctx, tintOf(cmp, 'flash')); }
    }
    ctx.globalAlpha = A0;
    if (rig.fx && !frozen && lod < 2) {
      for (i = 0; i < rig.fx.length; i++) {
        var gfx = rig.fx[i];
        s = 0.55 + 0.45 * Math.sin(t * gfx.sp + i * 2.1 + seed);
        if (s <= 0.05) continue;
        mset(BM[0], BM[1], BM[2], BM[3], BM[4], BM[5]); mtr(gfx.x, gfx.y); msc(s, s);
        blit(ctx, gfx.img);
      }
    }
    if (fxm & ~128) (lod ? statusLite : statusOverlays)(ctx, def, rig, m, gx, gy - lift * su, u, su, t, fxm, A0);
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.globalAlpha = ga;
  }
  function liveCall(ctx, fn, m, gx, gy, su, fl, t, A0, fxm, rot) {
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.translate(gx, gy);
    if (rot) ctx.rotate(rot);
    ctx.scale(su * fl, su);
    try { fn(ctx, t, A0, fxm); } catch (e) { if (UB.reportError) UB.reportError(e, 'sprites.live'); }
    ctx.globalAlpha = A0;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ═════════════════════════════ ICON / PORTRAIT BUILDERS ═════════════════════════════
  function iconMetrics(px) {
    var k = px / 112;
    return { k: k, ow: clamp(px * 0.042, 1, 4.5), lw: clamp(0.35 + px * 0.014, 0.6, 2.2) / k, pad: 0, bucket: px };
  }
  var URLS = new Map();
  function urlOf(key, cvFn) {
    var u = URLS.get(key);
    if (!u) {
      try { u = cvFn().toDataURL('image/png'); } catch (e) { u = ''; if (UB.reportError) UB.reportError(e, 'sprites.url'); }
      URLS.set(key, u);
    }
    return u;
  }
  function icon(name, px) {
    px = Math.max(8, Math.round(px || 48));
    if (!HAS_DOM) return null;
    var fn = IDEF[name] || IDEF.star;
    return cached('icon|' + name + '|' + px, function () {
      var cmp = comp(fn, [-56, -56, 56, 56], iconMetrics(px), 0);
      if (cmp.cv.width === px && cmp.cv.height === px) return cmp.cv;
      var cv = mk(px, px); cv.getContext('2d').drawImage(cmp.cv, 0, 0); return cv;
    });
  }
  function iconURL(name, px) { px = Math.max(8, Math.round(px || 48)); return urlOf('i|' + name + '|' + px, function () { return icon(name, px); }); }

  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  /** Card frame: theme = {top, mid, bot, border, myth}. Calls body(c) between background and gloss. */
  function card(px, th, body) {
    var cv = mk(px, px), c = cv.getContext('2d');
    var rad = px * 0.17, bw = Math.max(1.5, px * 0.05), i;
    rrect(c, 0.5, 0.5, px - 1, px - 1, rad);
    c.fillStyle = OUT; c.fill();
    var ix = bw, iw = px - bw * 2, ir = Math.max(2, rad - bw * 0.8);
    c.save();
    rrect(c, ix, ix, iw, iw, ir); c.clip();
    var g = c.createLinearGradient(0, ix, 0, ix + iw);
    g.addColorStop(0, th.top); g.addColorStop(0.55, th.mid); g.addColorStop(1, th.bot);
    c.fillStyle = g; c.fillRect(0, 0, px, px);
    // light rays
    c.save(); c.translate(px / 2, px * 0.42);
    for (i = 0; i < 12; i++) {
      c.rotate(TAU / 12);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-px * 0.09, -px); c.lineTo(px * 0.09, -px); c.closePath();
      c.fillStyle = 'rgba(255,255,255,0.07)'; c.fill();
    }
    c.restore();
    var rg = c.createRadialGradient(px / 2, px * 0.45, 0, px / 2, px * 0.45, px * 0.55);
    rg.addColorStop(0, 'rgba(255,255,255,0.38)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = rg; c.fillRect(0, 0, px, px);
    if (th.myth) {
      c.globalAlpha = 0.32; c.globalCompositeOperation = 'overlay';
      c.fillStyle = rainbowGrad(c, px / 2, px / 2, -0.6, px); c.fillRect(0, 0, px, px);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      for (i = -2; i < 6; i++) {
        c.fillStyle = 'rgba(255,255,255,0.08)';
        c.beginPath(); c.moveTo(i * px * 0.25, px); c.lineTo(i * px * 0.25 + px * 0.08, px); c.lineTo(i * px * 0.25 + px * 0.58, 0); c.lineTo(i * px * 0.25 + px * 0.5, 0); c.fill();
      }
    }
    // dots pattern
    c.fillStyle = 'rgba(255,255,255,0.07)';
    for (i = 0; i < 7; i++) for (var j = 0; j < 7; j++) if ((i + j) % 2 === 0) { c.beginPath(); c.arc(ix + iw * (i + 0.5) / 7, ix + iw * (j + 0.5) / 7, px * 0.012, 0, TAU); c.fill(); }
    // floor shadow
    c.save(); c.translate(px / 2, px * 0.88); c.scale(1, 0.28);
    var fg = c.createRadialGradient(0, 0, 0, 0, 0, px * 0.34);
    fg.addColorStop(0, 'rgba(20,8,40,0.45)'); fg.addColorStop(1, 'rgba(20,8,40,0)');
    c.fillStyle = fg; c.beginPath(); c.arc(0, 0, px * 0.34, 0, TAU); c.fill(); c.restore();
    body(c);
    // gloss
    var gl = c.createLinearGradient(0, 0, px * 0.35, px * 0.6);
    gl.addColorStop(0, 'rgba(255,255,255,0.42)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.1)'); gl.addColorStop(0.51, 'rgba(255,255,255,0)');
    c.fillStyle = gl;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(px * 0.95, 0); c.quadraticCurveTo(px * 0.5, px * 0.18, 0, px * 0.55); c.closePath(); c.fill();
    c.restore();
    // border
    rrect(c, ix, ix, iw, iw, ir);
    c.lineWidth = Math.max(1.2, bw * 0.75);
    c.strokeStyle = th.myth ? rainbowGrad(c, px / 2, px / 2, 0, px) : th.border; c.stroke();
    rrect(c, ix + bw * 0.55, ix + bw * 0.55, iw - bw * 1.1, iw - bw * 1.1, Math.max(1, ir - bw * 0.5));
    c.lineWidth = Math.max(0.6, px * 0.008); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke();
    return cv;
  }
  function blitRigAt(c, rig, x, y, sc, which) {      // static pose, canvas pixel space
    var i, p;
    c.save(); c.translate(x, y); c.scale(sc, sc);
    if (which !== 'sil') {
      if (rig.glow) c.drawImage(rig.glow.cv, -rig.glow.ax, -rig.glow.ay);
      if (rig.rim) c.drawImage(rig.rim[0].cv, -rig.rim[0].ax, -rig.rim[0].ay);
    }
    var set = which === 'sil' ? variant(rig, 'dark') : rig;
    for (i = 0; i < set.back.length; i++) { p = set.back[i]; c.drawImage(p.cv, -p.ax, -p.ay); }
    c.drawImage(set.body.cv, -set.body.ax, -set.body.ay);
    for (i = 0; i < set.front.length; i++) { p = set.front[i]; c.drawImage(p.cv, -p.ax, -p.ay); }
    c.restore();
  }
  function portrait(id, px, opts) {
    if (!HAS_DOM) return null;
    px = Math.max(16, Math.round(px || 96));
    var sil = !!(opts && opts.silhouette);
    var def = UDEF[id] || UDEF.mystery;
    return cached('por|' + def.id + '|' + px + (sil ? '|s' : ''), function () {
      var r = def.r | 0, R = RAR[r];
      var th = sil ? { top: '#5b5a78', mid: '#3c3a58', bot: '#24223a', border: '#8a88a8' }
        : { top: R.card[0], mid: R.card[1], bot: R.card[2], border: r === 3 ? '#fff0b0' : lt(R.c, 0.45), myth: r === 4 };
      return card(px, th, function (c) {
        var ch = px * (def.pScale || 0.8), b = Math.round(ch);
        var rig = buildUnitRig(def, b);
        var feet = px * 0.88, y = feet + (def.pDy || 0) * ch / 100 - (def.hover ? ch * 0.05 : 0);
        blitRigAt(c, rig, px / 2 + (def.pDx || 0) * ch / 100, y, 1, sil ? 'sil' : null);
        if (!sil && r >= 3) {
          var sp = sparkleImg(px * 0.18, r === 4 ? '#ff9ad6' : '#ffd35a');
          c.drawImage(sp.cv, px * 0.14 - sp.ax, px * 0.2 - sp.ay);
          c.drawImage(sp.cv, px * 0.84 - sp.ax, px * 0.56 - sp.ay);
        }
      });
    });
  }
  function portraitURL(id, px, opts) {
    px = Math.max(16, Math.round(px || 96));
    var sil = !!(opts && opts.silhouette);
    return urlOf('p|' + id + '|' + px + (sil ? '|s' : ''), function () { return portrait(id, px, opts); });
  }
  function monsterPortrait(type, px) {
    if (!HAS_DOM) return null;
    px = Math.max(16, Math.round(px || 96));
    var def = MDEF[type] || MDEF.slime;
    return cached('mpor|' + def.id + '|' + px, function () {
      var th = def.boss ? { top: '#b02a4a', mid: '#5a1236', bot: '#24081c', border: '#ffcf4a' }
        : (def.hunt >= 0 ? { top: '#ffd96a', mid: '#2f9a6a', bot: '#123a30', border: '#fff0a8' }
          : { top: '#6a4aa8', mid: '#3a2466', bot: '#1a0f33', border: '#b9a2ff' });
      return card(px, th, function (c) {
        var ch = px * (def.pScale || 0.78), b = Math.round(ch);
        var rig = buildMonRig(def, b);
        blitRigAt(c, rig, px / 2, px * 0.9 - (def.lift || 0) * ch / 100 * 0.5, 1);
      });
    });
  }
  function monsterPortraitURL(type, px) {
    px = Math.max(16, Math.round(px || 96));
    return urlOf('mp|' + type + '|' + px, function () { return monsterPortrait(type, px); });
  }

  // ═════════════════════════════ PUBLIC API ═════════════════════════════
  function warm(spec) {
    if (!HAS_DOM) return 0;
    spec = spec || {};
    var dpr = spec.dpr || Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1), n = 0;
    (spec.units || []).forEach(function (s) {
      var b = bucketOf(s * dpr);
      UNIT_ORDER.forEach(function (id) { warmRot(getRig(UDEF[id], 'u:', b, buildUnitRig, true)); n++; });
    });
    (spec.monsters || []).forEach(function (s) {
      var b = bucketOf(s * dpr);
      MON_ORDER.forEach(function (id) { if (!MDEF[id].boss) { getRig(MDEF[id], 'm:', b, buildMonRig, true); n++; } });
    });
    (spec.bosses || []).forEach(function (s) {
      var b = bucketOf(s * dpr);
      MON_ORDER.forEach(function (id) { if (MDEF[id].boss) { warmRot(getRig(MDEF[id], 'm:', b, buildMonRig, true)); n++; } });
    });
    (spec.pairs || []).forEach(function (q) {          // [monsterType, cssSize]: only the buckets that will be drawn
      var d = MDEF[q[0]]; if (!d) return;
      var r = getRig(d, 'm:', bucketOf(q[1] * dpr), buildMonRig, true); if (d.boss) warmRot(r); n++;
    });
    return n;
  }
  /** Incremental warm-up: builds the requested rigs a few at a time (≤ ~8 ms per slice). Resolves with the count. */
  function warmAsync(spec) {
    spec = spec || {};
    var dpr = spec.dpr || Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1), jobs = [];
    (spec.units || []).forEach(function (s) { var b = bucketOf(s * dpr); UNIT_ORDER.forEach(function (id) { jobs.push([UDEF[id], 'u:', b, buildUnitRig]); }); });
    (spec.monsters || []).forEach(function (s) { var b = bucketOf(s * dpr); MON_ORDER.forEach(function (id) { if (!MDEF[id].boss) jobs.push([MDEF[id], 'm:', b, buildMonRig]); }); });
    (spec.bosses || []).forEach(function (s) { var b = bucketOf(s * dpr); MON_ORDER.forEach(function (id) { if (MDEF[id].boss) jobs.push([MDEF[id], 'm:', b, buildMonRig]); }); });
    (spec.pairs || []).forEach(function (q) { var d = MDEF[q[0]]; if (d) jobs.push([d, 'm:', bucketOf(q[1] * dpr), buildMonRig]); });
    return new Promise(function (resolve) {
      var i = 0;
      (function slice() {
        var t0 = now();
        while (i < jobs.length && now() - t0 < 8) {
          var j = jobs[i++];
          try {
            var rg = getRig(j[0], j[1], j[2], j[3], true);
            if (j[1] === 'u:' || j[0].boss) warmRot(rg);
          } catch (e) { if (UB.reportError) UB.reportError(e, 'Sprites.warmAsync'); }
        }
        if (i < jobs.length) setTimeout(slice, 0); else resolve(jobs.length);
      })();
    });
  }
  var LINE_ORDER = { A: 0, B: 1, C: 2, D: 3, E: 4, M: 5 };
  UNIT_ORDER.sort(function (a, b) { var A = UDEF[a], B = UDEF[b]; return (A.r - B.r) || (LINE_ORDER[A.line] - LINE_ORDER[B.line]); });
  var UNITS_META = {}, MONSTERS_META = {};
  UNIT_ORDER.forEach(function (id) { var d = UDEF[id]; UNITS_META[id] = { id: id, name: d.name, r: d.r, line: d.line }; });
  MON_ORDER.forEach(function (id) { var d = MDEF[id]; MONSTERS_META[id] = { id: id, name: d.name, boss: !!d.boss, hunt: d.hunt == null ? -1 : d.hunt }; });

  UB.Sprites = {
    ready: HAS_DOM,
    init: function (opts) { if (opts) warm(opts); return UB.Sprites; },
    drawUnit: function (ctx, id, x, y, size, o) {
      var ga = ctx && ctx.globalAlpha;
      try { drawUnit(ctx, id, x, y, size, o); } catch (e) { resetCtx(ctx, ga); if (UB.reportError) UB.reportError(e, 'Sprites.drawUnit'); }
    },
    drawMonster: function (ctx, type, x, y, size, o) {
      var ga = ctx && ctx.globalAlpha;
      try { drawMonster(ctx, type, x, y, size, o); } catch (e) { resetCtx(ctx, ga); if (UB.reportError) UB.reportError(e, 'Sprites.drawMonster'); }
    },
    portrait: portrait,
    portraitURL: portraitURL,
    icon: icon,
    iconURL: iconURL,
    monsterPortrait: monsterPortrait,
    monsterPortraitURL: monsterPortraitURL,
    warm: warm,
    warmAsync: warmAsync,
    clearCache: function () {
      RIGS.clear(); SMALL.clear(); URLS.clear();
      var clr = function (d) { d._rig = null; d._built = null; };
      for (var a in UDEF) clr(UDEF[a]);
      for (var b in MDEF) clr(MDEF[b]);
    },
    stats: function () { return { rigs: RIGS.size, small: SMALL.size, urls: URLS.size, builds: stats.builds, buildMs: Math.round(stats.buildMs * 10) / 10, hits: stats.hits, fallbacks: stats.fallbacks, evictions: stats.evictions }; },
    setBuildBudget: function (ms) { BUILD_BUDGET_MS = Math.max(0, +ms || 0); },
    has: function (id) { return !!UDEF[id] && id !== 'mystery'; },
    hasMonster: function (t) { return !!MDEF[t]; },
    /** horizontal reach of a monster's drawn art from its x, as a multiple of `size` (either facing; see MON) */
    monsterHalfWidth: function (t) { return (MDEF[t] || MDEF.slime).hw / 100; },
    hasIcon: function (n) { return !!IDEF[n]; },
    UNIT_IDS: UNIT_ORDER.slice(),
    MONSTER_IDS: MON_ORDER.slice(),
    ICONS: ICON_ORDER.slice(),
    UNITS: UNITS_META,
    MONSTERS: MONSTERS_META,
    RARITY: RAR.map(function (r) { return { key: r.key, name: r.name, color: r.c, glow: r.g }; }),
    FX: { SLOW: 1, STUN: 2, POISON: 4, BURN: 8, SHRED: 16, FREEZE: 32, SHIELD: 64, ENRAGED: 128 }
  };
  function resetCtx(ctx, ga) {
    try {
      if (lastM) ctx.setTransform(lastM.a, lastM.b, lastM.c, lastM.d, lastM.e, lastM.f);
      ctx.globalAlpha = ga == null ? 1 : ga; ctx.globalCompositeOperation = 'source-over';
    } catch (e2) { /* context unusable: nothing more to restore */ }
  }
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

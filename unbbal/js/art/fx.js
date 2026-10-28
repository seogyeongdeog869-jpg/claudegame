/* 운빨존망겜 — art/fx.js  (module RENDER)
 * UB.FX — the renderer's VFX toolkit:
 *   · procedural VFX sprite library (glows, sparks, puffs, rings, pillars, projectiles, dice, decals …),
 *     built once per (name, colour) into small offscreen canvases and addressed by integer ids;
 *   · pooled particles in struct-of-arrays typed buffers (no per-frame garbage), quality-aware caps;
 *   · damage-number floaters drawn from a pre-rendered glyph atlas (Black Han Sans, 8 colour styles),
 *     with aggregation when the screen gets busy;
 *   · cached text sprites, jagged flickering lightning bolts, screen shake (trauma model) and flashes.
 * Driven by UB.Render (DESIGN §6.2). Loads without a DOM (everything becomes a harmless no-op). */
(function (UB) {
  'use strict';

  var HAS_DOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
  var TAU = Math.PI * 2;
  var INK = '#1b1030';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mk(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function hexRgb(hex) {
    hex = String(hex || '#ffffff').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var v = parseInt(hex, 16) || 0;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function rgba(hex, a) { var c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function shade(hex, k) {             // k>0 lighten towards white, k<0 darken towards black
    var c = hexRgb(hex), i;
    for (i = 0; i < 3; i++) c[i] = Math.round(k >= 0 ? c[i] + (255 - c[i]) * k : c[i] * (1 + k));
    return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);
  }
  // deterministic tiny hash rng for sprite construction (stable art between reloads)
  function hrng(seed) {
    var s = seed | 0 || 1;
    return function () { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 8) & 0xffffff) / 0x1000000; };
  }
  function radial(c, x, y, r, stops) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    for (var i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  }
  function star5Path(c, x, y, ro, ri, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = rot - Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro;
      if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
  }
  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  // ═══════════════════════════ SPRITE LIBRARY ═══════════════════════════
  // Each builder draws into a w×h canvas. Particles are drawn centred, scaled to a "size" (largest side).
  var B = {};
  B.glow = [64, 64, function (c, w, h, col, col2) {
    c.fillStyle = radial(c, 32, 32, 32, [0, rgba(col2 || '#ffffff', 1), 0.16, rgba(col, 0.95), 0.42, rgba(col, 0.4),
      0.72, rgba(col, 0.1), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
  }];
  B.soft = [64, 64, function (c, w, h, col) {
    c.fillStyle = radial(c, 32, 32, 32, [0, rgba(col, 1), 0.35, rgba(col, 0.62), 0.7, rgba(col, 0.18), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
  }];
  B.spark = [64, 64, function (c, w, h, col, col2) {
    c.fillStyle = radial(c, 32, 32, 30, [0, rgba(col, 0.75), 0.3, rgba(col, 0.25), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
    c.translate(32, 32);
    for (var p = 0; p < 2; p++) {
      c.fillStyle = p ? (col2 || '#ffffff') : col;
      var L = p ? 22 : 31, T = p ? 2.2 : 4.2;
      for (var i = 0; i < 2; i++) {
        c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -T, L, 0); c.quadraticCurveTo(0, T, -L, 0); c.fill();
        c.rotate(Math.PI / 2);
      }
    }
  }];
  B.twinkle = [48, 48, function (c, w, h, col) {   // small 4-point star with a soft core (background stars)
    c.translate(24, 24);
    c.fillStyle = radial(c, 0, 0, 14, [0, rgba(col, 0.9), 0.4, rgba(col, 0.3), 1, rgba(col, 0)]);
    c.fillRect(-24, -24, 48, 48);
    c.fillStyle = '#ffffff';
    for (var i = 0; i < 2; i++) {
      c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(0, -2, 20, 0); c.quadraticCurveTo(0, 2, -20, 0); c.fill();
      c.rotate(Math.PI / 2);
    }
  }];
  B.puff = [64, 64, function (c, w, h, col) {
    var lt = shade(col, 0.35), blobs = [[32, 36, 20], [21, 33, 14], [43, 30, 15], [32, 24, 14]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      c.fillStyle = radial(c, b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, b[2] * 1.25, [0, rgba(lt, 0.95), 0.55, rgba(col, 0.85), 1, rgba(col, 0)]);
      c.beginPath(); c.arc(b[0], b[1], b[2] * 1.25, 0, TAU); c.fill();
    }
  }];
  B.ring = [128, 128, function (c, w, h, col, col2) {
    c.fillStyle = radial(c, 64, 64, 64, [0, rgba(col, 0), 0.62, rgba(col, 0), 0.8, rgba(col, 0.85), 0.88, rgba(col2 || '#ffffff', 0.95),
      0.95, rgba(col, 0.55), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
  }];
  B.shock = [256, 256, function (c, w, h, col, col2) {
    c.fillStyle = radial(c, 128, 128, 128, [0, rgba(col, 0.0), 0.45, rgba(col, 0.06), 0.72, rgba(col, 0.35), 0.86, rgba(col2 || '#ffffff', 0.95),
      0.93, rgba(col, 0.6), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
  }];
  B.disc = [128, 128, function (c, w, h, col) {   // filled soft disc with a rim (frost/poison zones, telegraph)
    c.fillStyle = radial(c, 64, 64, 64, [0, rgba(col, 0.28), 0.75, rgba(col, 0.38), 0.92, rgba(col, 0.7), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
  }];
  B.shard = [32, 64, function (c, w, h, col) {
    c.beginPath(); c.moveTo(16, 1); c.lineTo(29, 22); c.lineTo(16, 63); c.lineTo(3, 22); c.closePath();
    var g = c.createLinearGradient(0, 0, 32, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, shade(col, 0.4)); g.addColorStop(1, col);
    c.fillStyle = g; c.fill();
    c.lineWidth = 2; c.strokeStyle = rgba('#ffffff', 0.9); c.stroke();
    c.beginPath(); c.moveTo(16, 4); c.lineTo(16, 58); c.lineWidth = 1.4; c.strokeStyle = rgba('#ffffff', 0.7); c.stroke();
  }];
  B.flame = [48, 64, function (c, w, h, col, col2) {
    c.beginPath(); c.moveTo(24, 1);
    c.bezierCurveTo(30, 18, 45, 28, 44, 44); c.bezierCurveTo(43, 57, 34, 63, 24, 63);
    c.bezierCurveTo(14, 63, 5, 57, 4, 44); c.bezierCurveTo(3, 28, 18, 18, 24, 1); c.closePath();
    c.fillStyle = radial(c, 24, 46, 26, [0, '#fffbe6', 0.25, col2 || '#ffd23a', 0.65, col, 1, rgba(col, 0.15)]);
    c.fill();
  }];
  B.star5 = [64, 64, function (c, w, h, col) {
    star5Path(c, 32, 34, 28, 12.5, 0);
    c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    var g = c.createLinearGradient(0, 6, 0, 60); g.addColorStop(0, shade(col, 0.55)); g.addColorStop(1, col);
    c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(26, 25, 5, 3, -0.6, 0, TAU); c.fill();
  }];
  B.confetti = [16, 24, function (c, w, h, col) {
    c.fillStyle = col; c.fillRect(1, 1, 14, 22);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(1, 1, 14, 8);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(1, 17, 14, 6);
  }];
  B.bubble = [48, 48, function (c, w, h, col) {
    c.beginPath(); c.arc(24, 24, 20, 0, TAU);
    c.fillStyle = rgba(col, 0.28); c.fill();
    c.lineWidth = 3.5; c.strokeStyle = rgba(shade(col, 0.2), 0.95); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(17, 16, 5, 3.4, -0.7, 0, TAU); c.fill();
  }];
  B.snow = [64, 64, function (c, w, h, col) {
    c.fillStyle = radial(c, 32, 32, 32, [0, rgba(col, 0.6), 0.5, rgba(col, 0.18), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
    c.translate(32, 32); c.strokeStyle = '#ffffff'; c.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.stroke();
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(0, -12); c.lineTo(-6, -18); c.moveTo(0, -12); c.lineTo(6, -18); c.stroke();
      c.rotate(TAU / 6);
    }
  }];
  B.leaf = [32, 48, function (c, w, h, col) {
    c.beginPath(); c.moveTo(16, 2); c.quadraticCurveTo(31, 20, 16, 46); c.quadraticCurveTo(1, 20, 16, 2); c.closePath();
    var g = c.createLinearGradient(0, 0, 32, 48); g.addColorStop(0, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.25));
    c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = shade(col, -0.45); c.stroke();
    c.beginPath(); c.moveTo(16, 6); c.lineTo(16, 42); c.lineWidth = 1.5; c.strokeStyle = rgba('#ffffff', 0.55); c.stroke();
  }];
  B.debris = [32, 32, function (c, w, h, col) {
    var r = hrng(hexRgb(col)[0] * 31 + 7), i, pts = [];
    for (i = 0; i < 7; i++) { var a = i / 7 * TAU, d = 9 + r() * 5; pts.push(16 + Math.cos(a) * d, 16 + Math.sin(a) * d); }
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    c.fillStyle = rgba('#ffffff', 0.35); c.beginPath(); c.ellipse(12, 11, 4, 2.5, -0.5, 0, TAU); c.fill();
  }];
  B.dot = [16, 16, function (c, w, h, col) { c.fillStyle = col; c.beginPath(); c.arc(8, 8, 7, 0, TAU); c.fill(); }];
  B.streak = [128, 24, function (c, w, h, col, col2) {
    var g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.55, rgba(col, 0.55)); g.addColorStop(0.9, rgba(col2 || '#ffffff', 1)); g.addColorStop(1, rgba(col2 || '#ffffff', 0));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(w * 0.6, 2, w - 4, 6); c.quadraticCurveTo(w + 2, 12, w - 4, 18); c.quadraticCurveTo(w * 0.6, 22, 0, 12); c.fill();
  }];
  B.ray = [64, 256, function (c, w, h, col) {
    c.beginPath(); c.moveTo(32, 256); c.lineTo(0, 0); c.lineTo(64, 0); c.closePath();
    var g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, rgba(col, 0.95)); g.addColorStop(0.35, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fill();
    c.globalCompositeOperation = 'destination-in';
    var e = c.createLinearGradient(0, 0, w, 0);
    e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = e; c.fillRect(0, 0, w, h);
  }];
  B.reticle = [128, 128, function (c, w, h, col) {   // 보스 집중 lock-on crosshair (4-fold symmetric → rotated via rimg)
    c.translate(64, 64); c.lineCap = 'round'; c.lineJoin = 'round';
    function ring(lw, st, a0, r) {
      for (var q = 0; q < 4; q++) { c.beginPath(); c.arc(0, 0, r, a0 + q * Math.PI / 2 + 0.2, a0 + (q + 1) * Math.PI / 2 - 0.2); c.lineWidth = lw; c.strokeStyle = st; c.stroke(); }
    }
    ring(9, INK, 0, 50); ring(5, col, 0, 50); ring(1.8, '#ffffff', 0, 50);
    for (var i = 0; i < 4; i++) {                      // inward brackets at N/E/S/W
      c.save(); c.rotate(i * Math.PI / 2);
      c.beginPath(); c.moveTo(0, -60); c.lineTo(-9, -44); c.lineTo(0, -38); c.lineTo(9, -44); c.closePath();
      c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(0, -56); c.lineTo(0, -42); c.lineWidth = 1.6; c.strokeStyle = '#ffffff'; c.stroke();
      c.restore();
    }
    c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.lineWidth = 5; c.strokeStyle = rgba(INK, 0.7); c.stroke();
    c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = rgba(col, 0.9); c.stroke();
  }];
  B.raywheel = [160, 160, function (c, w, h, col) {   // 8 soft rays (lucky box) — rotated as a whole via rimg()
    var rc = mk(64, 256);
    B.ray[2](rc.getContext('2d'), 64, 256, col);
    c.translate(80, 80);
    for (var i = 0; i < 8; i++) {
      c.save(); c.rotate(i * TAU / 8);
      c.drawImage(rc, -11, -80, 22, 80);
      c.restore();
    }
  }];
  B.pillar = [96, 256, function (c, w, h, col, col2) {
    var g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.22, rgba(col, 0.35)); g.addColorStop(0.4, rgba(col2 || col, 0.85));
    g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.6, rgba(col2 || col, 0.85)); g.addColorStop(0.78, rgba(col, 0.35));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    var v = c.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, 'rgba(0,0,0,0.75)'); v.addColorStop(0.85, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }];
  B.shadow = [64, 32, function (c, w, h) {
    c.save(); c.translate(32, 16); c.scale(1, 0.5);
    c.fillStyle = radial(c, 0, 0, 32, [0, 'rgba(20,8,40,0.6)', 0.6, 'rgba(20,8,40,0.35)', 1, 'rgba(20,8,40,0)']);
    c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fill(); c.restore();
  }];
  B.swirl = [160, 160, function (c, w, h, col, col2) {
    c.translate(80, 80);
    c.fillStyle = radial(c, 0, 0, 80, [0, rgba(col2 || '#ffffff', 0.9), 0.25, rgba(col, 0.55), 0.7, rgba(col, 0.12), 1, rgba(col, 0)]);
    c.fillRect(-80, -80, 160, 160);
    c.lineCap = 'round';
    for (var arm = 0; arm < 4; arm++) {
      for (var i = 0; i < 40; i++) {
        var t = i / 40, a = arm * TAU / 4 + t * 4.2, r = 8 + t * 66;
        var x = Math.cos(a) * r, y = Math.sin(a) * r;
        c.fillStyle = rgba(i % 3 ? col : (col2 || '#ffffff'), (1 - t) * 0.75);
        c.beginPath(); c.arc(x, y, 6.5 * (1 - t * 0.7), 0, TAU); c.fill();
      }
    }
  }];
  B.crescent = [128, 64, function (c, w, h, col) {
    c.beginPath();
    c.moveTo(4, 56); c.quadraticCurveTo(64, -30, 124, 56); c.quadraticCurveTo(64, 6, 4, 56); c.closePath();
    var g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, shade(col, 0.3)); g.addColorStop(1, rgba(col, 0.2));
    c.fillStyle = g; c.fill();
  }];
  B.cross = [64, 96, function (c, w, h, col) {
    c.fillStyle = radial(c, 32, 40, 32, [0, rgba(col, 0.75), 0.5, rgba(col, 0.2), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(32, 2); c.quadraticCurveTo(36, 40, 32, 94); c.quadraticCurveTo(28, 40, 32, 2); c.fill();
    c.beginPath(); c.moveTo(10, 36); c.quadraticCurveTo(32, 40, 54, 36); c.quadraticCurveTo(32, 32, 10, 36); c.fill();
  }];
  B.skull = [48, 48, function (c, w, h) {
    c.lineJoin = 'round';
    c.beginPath(); c.arc(24, 21, 15, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(33, 39); c.lineTo(15, 39); c.closePath();
    c.fillStyle = '#f3f0ff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK;
    c.beginPath(); c.ellipse(18, 22, 4.4, 5, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(30, 22, 4.4, 5, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(24, 27); c.lineTo(21.5, 31); c.lineTo(26.5, 31); c.closePath(); c.fill();
    c.fillRect(19, 35, 2, 4); c.fillRect(23, 35, 2, 4); c.fillRect(27, 35, 2, 4);
  }];
  B.chevron = [32, 32, function (c, w, h, col) {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = 6;
    c.beginPath(); c.moveTo(10, 6); c.lineTo(22, 16); c.lineTo(10, 26); c.stroke();
  }];
  B.scorch = [128, 128, function (c, w, h, col) {
    var r = hrng(17);
    c.fillStyle = radial(c, 64, 64, 60, [0, rgba(col, 0.62), 0.55, rgba(col, 0.4), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
    for (var i = 0; i < 14; i++) {
      var a = r() * TAU, d = 26 + r() * 26, s = 5 + r() * 9;
      c.fillStyle = rgba(col, 0.25 + r() * 0.2);
      c.beginPath(); c.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s, s * 0.7, a, 0, TAU); c.fill();
    }
  }];
  B.frost = [128, 128, function (c, w, h, col) {
    var r = hrng(29), i;
    c.fillStyle = radial(c, 64, 64, 62, [0, rgba('#ffffff', 0.55), 0.4, rgba(col, 0.45), 0.85, rgba(col, 0.25), 1, rgba(col, 0)]);
    c.fillRect(0, 0, w, h);
    c.strokeStyle = rgba('#ffffff', 0.8); c.lineWidth = 1.6;
    for (i = 0; i < 9; i++) {
      var a = i / 9 * TAU + r() * 0.4, d = 20 + r() * 32;
      c.beginPath(); c.moveTo(64, 64);
      c.lineTo(64 + Math.cos(a) * d * 0.5 + r() * 6 - 3, 64 + Math.sin(a) * d * 0.5 + r() * 6 - 3);
      c.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); c.stroke();
    }
  }];
  B.puddle = [128, 128, function (c, w, h, col) {
    var r = hrng(41);
    c.save(); c.translate(64, 64); c.scale(1, 0.62);
    c.fillStyle = radial(c, 0, 0, 62, [0, rgba(col, 0.55), 0.7, rgba(col, 0.42), 1, rgba(col, 0)]);
    c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill(); c.restore();
    for (var i = 0; i < 7; i++) {
      var x = 30 + r() * 68, y = 44 + r() * 40, s = 3 + r() * 5;
      c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = rgba(shade(col, 0.35), 0.55); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x - s * 0.35, y - s * 0.35, s * 0.3, 0, TAU); c.fill();
    }
  }];
  B.dial = [256, 256, function (c, w, h, col) {
    c.translate(128, 128);
    c.fillStyle = radial(c, 0, 0, 128, [0, rgba('#fff6d8', 0.16), 0.8, rgba(col, 0.12), 0.9, rgba(col, 0.35), 1, rgba(col, 0)]);
    c.beginPath(); c.arc(0, 0, 128, 0, TAU); c.fill();
    c.lineWidth = 7; c.strokeStyle = rgba(col, 0.95); c.beginPath(); c.arc(0, 0, 112, 0, TAU); c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = rgba('#ffffff', 0.8); c.beginPath(); c.arc(0, 0, 104, 0, TAU); c.stroke();
    c.lineWidth = 2; c.strokeStyle = rgba(col, 0.6); c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.stroke();
    for (var i = 0; i < 60; i++) {
      var a = i / 60 * TAU, big = i % 5 === 0;
      c.save(); c.rotate(a);
      if (big) {
        c.fillStyle = i % 15 === 0 ? '#ffffff' : rgba(col, 1);
        c.beginPath(); c.moveTo(0, -101); c.lineTo(5, -90); c.lineTo(0, -79); c.lineTo(-5, -90); c.closePath(); c.fill();
      } else { c.fillStyle = rgba('#ffffff', 0.7); c.fillRect(-1, -100, 2, 7); }
      c.restore();
    }
  }];
  // ── projectiles (drawn pointing RIGHT) ──
  B.p_arrow = [72, 20, function (c) {
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(10, 10); c.lineTo(56, 10); c.stroke();
    c.strokeStyle = '#a8703a'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 10); c.lineTo(56, 10); c.stroke();
    c.beginPath(); c.moveTo(70, 10); c.lineTo(54, 3); c.lineTo(57, 10); c.lineTo(54, 17); c.closePath();
    c.fillStyle = '#e8edf5'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#5ad16a';
    c.beginPath(); c.moveTo(4, 2); c.lineTo(18, 9); c.lineTo(12, 10); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4, 18); c.lineTo(18, 11); c.lineTo(12, 10); c.closePath(); c.fill(); c.stroke();
  }];
  B.p_bolt = [64, 18, function (c) {
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 6.5; c.beginPath(); c.moveTo(10, 9); c.lineTo(50, 9); c.stroke();
    c.strokeStyle = '#a9b6c8'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(10, 9); c.lineTo(50, 9); c.stroke();
    c.beginPath(); c.moveTo(62, 9); c.lineTo(48, 2); c.lineTo(48, 16); c.closePath();
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#4da3ff';
    c.beginPath(); c.moveTo(4, 2); c.lineTo(16, 8); c.lineTo(10, 9); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4, 16); c.lineTo(16, 10); c.lineTo(10, 9); c.closePath(); c.fill(); c.stroke();
  }];
  B.p_windarrow = [88, 28, function (c) {
    c.fillStyle = radial(c, 60, 14, 30, [0, 'rgba(190,255,200,0.75)', 0.5, 'rgba(90,220,120,0.3)', 1, 'rgba(90,220,120,0)']);
    c.fillRect(0, 0, 88, 28);
    c.lineCap = 'round';
    c.strokeStyle = '#2e7d4a'; c.lineWidth = 6; c.beginPath(); c.moveTo(12, 14); c.lineTo(68, 14); c.stroke();
    c.strokeStyle = '#d8ffd8'; c.lineWidth = 3; c.beginPath(); c.moveTo(12, 14); c.lineTo(68, 14); c.stroke();
    c.beginPath(); c.moveTo(86, 14); c.lineTo(66, 5); c.lineTo(70, 14); c.lineTo(66, 23); c.closePath();
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#2e7d4a'; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#7dff9a';
    c.beginPath(); c.moveTo(4, 4); c.lineTo(22, 12); c.lineTo(14, 14); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(4, 24); c.lineTo(22, 16); c.lineTo(14, 14); c.closePath(); c.fill(); c.stroke();
  }];
  B.p_shuriken = [48, 48, function (c) {
    c.translate(24, 24); c.lineJoin = 'round';
    c.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2;
      c.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      c.lineTo(Math.cos(a + Math.PI / 4) * 6, Math.sin(a + Math.PI / 4) * 6);
    }
    c.closePath();
    c.fillStyle = '#5a4a7a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#d9c8ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.moveTo(0, -14); c.lineTo(0, 14); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 3.5, 0, TAU); c.fill();
  }];
  B.p_bomb = [48, 48, function (c) {
    c.lineCap = 'round';
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(30, 12); c.quadraticCurveTo(36, 4, 42, 6); c.stroke();
    c.beginPath(); c.arc(22, 28, 16, 0, TAU);
    c.fillStyle = radial(c, 16, 22, 20, [0, '#6a6a80', 0.5, '#2a2a3a', 1, '#121220']); c.fill();
    c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(16, 21, 5, 3, -0.6, 0, TAU); c.fill();
    c.fillStyle = '#4a4a60'; c.fillRect(25, 9, 9, 6);
    c.fillStyle = radial(c, 43, 6, 6, [0, '#ffffff', 0.4, '#ffd23a', 1, 'rgba(255,120,0,0)']); c.beginPath(); c.arc(43, 6, 6, 0, TAU); c.fill();
  }];
  B.p_cannonball = [48, 48, function (c) {
    c.beginPath(); c.arc(24, 24, 18, 0, TAU);
    c.fillStyle = radial(c, 17, 17, 24, [0, '#8a8ea8', 0.45, '#3a3c50', 1, '#16161f']); c.fill();
    c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(17, 16, 6, 3.5, -0.6, 0, TAU); c.fill();
  }];
  B.p_fireball = [80, 48, function (c) {
    c.fillStyle = radial(c, 54, 24, 26, [0, 'rgba(255,230,140,0.9)', 0.5, 'rgba(255,120,30,0.45)', 1, 'rgba(255,80,0,0)']);
    c.fillRect(0, 0, 80, 48);
    c.beginPath(); c.moveTo(4, 24); c.quadraticCurveTo(30, 6, 54, 9); c.arc(54, 24, 15, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(30, 42, 4, 24); c.closePath();
    var g = c.createLinearGradient(4, 0, 70, 0); g.addColorStop(0, 'rgba(255,60,0,0)'); g.addColorStop(0.45, '#ff5a1a'); g.addColorStop(0.75, '#ffb62e'); g.addColorStop(1, '#fff6c8');
    c.fillStyle = g; c.fill();
    c.fillStyle = radial(c, 57, 22, 10, [0, '#ffffff', 0.6, '#fff1a0', 1, 'rgba(255,241,160,0)']); c.beginPath(); c.arc(57, 22, 10, 0, TAU); c.fill();
  }];
  B.p_frostorb = [48, 48, function (c) {
    c.fillStyle = radial(c, 24, 24, 24, [0, 'rgba(220,250,255,0.9)', 0.55, 'rgba(110,210,255,0.4)', 1, 'rgba(110,210,255,0)']);
    c.fillRect(0, 0, 48, 48);
    c.beginPath(); c.arc(24, 24, 12, 0, TAU);
    c.fillStyle = radial(c, 20, 19, 14, [0, '#ffffff', 0.5, '#a8e8ff', 1, '#3aa0e8']); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = '#1a3a6a'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(20, 19, 4, 2.6, -0.6, 0, TAU); c.fill();
  }];
  B.p_hammer = [48, 48, function (c) {
    c.translate(24, 24); c.rotate(-0.5); c.lineJoin = 'round';
    c.fillStyle = '#c98b4a'; c.strokeStyle = INK; c.lineWidth = 3;
    rrect(c, -3, -4, 6, 26, 2); c.fill(); c.stroke();
    rrect(c, -14, -18, 28, 15, 4); c.fillStyle = '#b06a30'; c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-11, -16, 22, 4);
  }];
  B.p_mace = [48, 48, function (c) {
    c.translate(24, 24);
    c.fillStyle = '#d0d8e8'; c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round';
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * TAU;
      c.beginPath(); c.moveTo(Math.cos(a - 0.3) * 11, Math.sin(a - 0.3) * 11); c.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      c.lineTo(Math.cos(a + 0.3) * 11, Math.sin(a + 0.3) * 11); c.closePath(); c.fill(); c.stroke();
    }
    c.beginPath(); c.arc(0, 0, 12, 0, TAU);
    c.fillStyle = radial(c, -4, -4, 15, [0, '#ffffff', 0.4, '#a8b4c8', 1, '#5a6478']); c.fill(); c.stroke();
  }];
  B.p_glob = [48, 48, function (c, w, h, col) {
    c.fillStyle = radial(c, 24, 24, 24, [0, rgba(col, 0.6), 0.6, rgba(col, 0.2), 1, rgba(col, 0)]);
    c.fillRect(0, 0, 48, 48);
    c.beginPath(); c.arc(24, 25, 12, 0, TAU);
    c.fillStyle = radial(c, 20, 20, 15, [0, shade(col, 0.65), 0.5, col, 1, shade(col, -0.4)]); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = shade(col, -0.65); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(20, 20, 4, 2.6, -0.6, 0, TAU); c.fill();
  }];
  B.p_orb = [48, 48, function (c, w, h, col, col2) {
    c.fillStyle = radial(c, 24, 24, 24, [0, rgba(col2 || '#ffffff', 1), 0.3, rgba(col, 0.85), 0.62, rgba(col, 0.3), 1, rgba(col, 0)]);
    c.fillRect(0, 0, 48, 48);
  }];
  B.p_void = [48, 48, function (c) {
    c.fillStyle = radial(c, 24, 24, 24, [0, 'rgba(40,0,70,1)', 0.38, 'rgba(70,10,120,0.95)', 0.55, 'rgba(190,110,255,0.85)', 0.7, 'rgba(150,80,255,0.35)', 1, 'rgba(120,60,255,0)']);
    c.fillRect(0, 0, 48, 48);
    c.fillStyle = '#ffffff';
    c.fillRect(20, 19, 2, 2); c.fillRect(27, 25, 1.5, 1.5); c.fillRect(23, 28, 1.2, 1.2);
  }];
  B.p_clock = [48, 48, function (c) {
    c.fillStyle = radial(c, 24, 24, 24, [0, 'rgba(255,240,170,0.8)', 0.6, 'rgba(255,200,60,0.3)', 1, 'rgba(255,200,60,0)']);
    c.fillRect(0, 0, 48, 48);
    c.beginPath(); c.arc(24, 24, 12, 0, TAU);
    c.fillStyle = '#fff6dc'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#c08a1a'; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(24, 24); c.lineTo(24, 15); c.moveTo(24, 24); c.lineTo(30, 26); c.stroke();
  }];
  B.p_card = [34, 46, function (c) {
    c.lineJoin = 'round';
    rrect(c, 3, 3, 28, 40, 5); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    rrect(c, 7, 7, 20, 32, 3); c.lineWidth = 1.2; c.strokeStyle = '#ff4d6d'; c.stroke();
    c.fillStyle = '#ff2d55';
    c.beginPath(); c.moveTo(17, 14); c.lineTo(24, 23); c.lineTo(17, 32); c.lineTo(10, 23); c.closePath(); c.fill();
  }];
  // dice faces 1..6 (casino king / dice god)
  var PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  function dieBuilder(face) {
    return [64, 64, function (c, w, h, col) {
      var gold = col === 'gold';
      rrect(c, 5, 5, 54, 54, 12);
      c.fillStyle = gold ? '#fff0a8' : '#ffffff'; c.fill();
      c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
      c.fillStyle = gold ? 'rgba(200,130,0,0.35)' : 'rgba(120,110,170,0.25)'; rrect(c, 8, 38, 48, 18, 10); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; rrect(c, 11, 9, 30, 8, 4); c.fill();
      var P = PIPS[face];
      for (var i = 0; i < P.length; i++) {
        c.fillStyle = face === 1 ? '#ff2d55' : (gold ? '#a0560a' : INK);
        c.beginPath(); c.arc(32 + P[i][0] * 14, 32 + P[i][1] * 14, face === 1 ? 8 : 5.5, 0, TAU); c.fill();
      }
    }];
  }
  for (var df = 1; df <= 6; df++) B['die' + df] = dieBuilder(df);
  B.coin = [48, 48, function (c) {
    c.beginPath(); c.arc(24, 24, 18, 0, TAU);
    c.fillStyle = radial(c, 18, 16, 24, [0, '#fff7c2', 0.45, '#ffd23a', 1, '#d88a00']); c.fill();
    c.lineWidth = 3.5; c.strokeStyle = '#5a3200'; c.stroke();
    c.beginPath(); c.arc(24, 24, 11.5, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#c07800'; c.stroke();
    c.fillStyle = '#c07800'; c.fillRect(21.5, 16, 5, 16);
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(17, 15, 5, 3, -0.6, 0, TAU); c.fill();
  }];
  B.gem = [48, 48, function (c) {
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(12, 15); c.lineTo(36, 15); c.lineTo(44, 22); c.lineTo(24, 44); c.lineTo(4, 22); c.closePath();
    var g = c.createLinearGradient(0, 10, 0, 44); g.addColorStop(0, '#c8f4ff'); g.addColorStop(0.5, '#48c8ff'); g.addColorStop(1, '#2a6ae8');
    c.fillStyle = g; c.fill(); c.lineWidth = 3.2; c.strokeStyle = '#0f2050'; c.stroke();
    c.beginPath(); c.moveTo(4, 22); c.lineTo(44, 22); c.moveTo(17, 15); c.lineTo(24, 44); c.lineTo(31, 15); c.lineWidth = 1.6;
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.stroke();
  }];
  B.clover = [48, 48, function (c, w, h, col) {
    c.translate(24, 24); c.lineJoin = 'round';
    for (var i = 0; i < 4; i++) {
      c.save(); c.rotate(i * Math.PI / 2 + Math.PI / 4);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-10, -6, -12, -18, -4, -19); c.bezierCurveTo(-1, -19, 0, -15, 0, -13);
      c.bezierCurveTo(0, -15, 1, -19, 4, -19); c.bezierCurveTo(12, -18, 10, -6, 0, 0);
      c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = shade(col, -0.6); c.stroke();
      c.restore();
    }
  }];
  B.arrowUp = [40, 48, function (c, w, h, col) {
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(20, 3); c.lineTo(36, 22); c.lineTo(26, 22); c.lineTo(26, 44); c.lineTo(14, 44); c.lineTo(14, 22); c.lineTo(4, 22); c.closePath();
    var g = c.createLinearGradient(0, 0, 0, 48); g.addColorStop(0, shade(col, 0.6)); g.addColorStop(1, col);
    c.fillStyle = g; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
  }];

  var SPR = [], SPRK = new Map(), SPRN = [], SOFT = [];
  // smooth radial sprites: drawn large (> SOFT_PX device px) they use nearest-neighbour sampling — ~3× cheaper on a
  // CPU rasterizer, and their gradients are soft enough that it does not show
  var SOFT_NAMES = { glow: 1, soft: 1, ring: 1, shock: 1, disc: 1, scorch: 1, frost: 1, puddle: 1 }, SOFT_PX = 150;
  function sid(name, col, col2) {
    var key = name + '|' + (col || '') + '|' + (col2 || '');
    var id = SPRK.get(key);
    if (id !== undefined) return id;
    id = SPR.length;
    SPRK.set(key, id);
    SPR.push(null); SPRN.push(key); SOFT.push(SOFT_NAMES[name] ? 1 : 0);
    if (HAS_DOM) {
      var b = B[name] || B.glow, cv = mk(b[0], b[1]), c = cv.getContext('2d');
      try { b[2](c, b[0], b[1], col || '#ffffff', col2); } catch (e) { if (UB.reportError) UB.reportError(e, 'FX.sprite:' + name); }
      SPR[id] = cv;
    }
    return id;
  }
  function img(id) { return SPR[id]; }

  // ── pre-rotated copies: a rotated drawImage costs ~8× an axis-aligned one in a CPU rasterizer, so rotating
  //    sprites are drawn from lazily built, angle-quantized copies (axis-aligned, scaled) ──
  var ROT = [];
  /**
   * Rotated copy of sprite `id` at angle `a`, quantized to `nr` steps over `period` (use the sprite's symmetry, e.g.
   * TAU/4 for 4-arm swirls), built at ≤ `maxPx` along its longest side. `asp` (optional) first squashes the sprite to
   * that height/width ratio (streaks). Returns {cv, f} where f = rotated-canvas px per *source* px; draw the canvas
   * centred with width cv.width × (sourceScale / f).
   */
  function rimg(id, a, nr, period, maxPx, asp) {
    var src = SPR[id];
    if (!src) return null;
    period = period || TAU;
    var t = a % period; if (t < 0) t += period;
    var q = Math.round(t / period * nr) % nr;
    var slot = ROT[id] || (ROT[id] = {}), key = nr + '|' + period + '|' + maxPx + '|' + (asp || 0), arr = slot[key];
    if (!arr) arr = slot[key] = new Array(nr);
    var e = arr[q];
    if (e) return e;
    var w = src.width, h = src.height, f = Math.min(1, maxPx / Math.max(w, h)), sw = w * f, sh = asp ? sw * asp : h * f;
    var ang = q / nr * period, cs = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
    var W = Math.ceil(sw * cs + sh * sn) + 2, H = Math.ceil(sw * sn + sh * cs) + 2;
    var cv = mk(W, H), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.translate(W / 2, H / 2); c.rotate(ang);
    c.drawImage(src, -sw / 2, -sh / 2, sw, sh);
    e = arr[q] = { cv: cv, f: f, asp: asp ? (sh / sw) / (h / w) : 1 };
    return e;
  }

  // ═══════════════════════════ QUALITY ═══════════════════════════
  var Q = { high: true, cap: 720, mul: 1 };
  function setQuality(q) {
    Q.high = q !== 'low';
    Q.cap = Q.high ? 720 : 250;
    Q.mul = Q.high ? 1 : 0.5;
  }
  var nAcc = 0, pressure = 0;
  /** 0 (calm) … 1 (flooded screen): the renderer lowers emission when the world itself is expensive to draw */
  function setPressure(v) { pressure = v < 0 ? 0 : (v > 1 ? 1 : v); }
  /** scale an emission count by quality (fractional parts accumulate so low quality still emits on average). */
  function n(count, big) {
    // adaptive budget: emission tapers off early as the pool fills, so busy scenes keep ~300 live particles (each
    // one is a resampled blit) — the big moments (legend/myth summons, boss kills, wins) pass `big` and only respect
    // the hard cap
    var fill = pN / Q.cap, m = 1;
    if (!big) {
      m = fill < 0.28 ? 1 : (fill > 0.9 ? 0.12 : 1 - (fill - 0.28) * 1.42);
      m *= 1 - pressure * 0.55;
    }
    var v = count * Q.mul * m + nAcc, k = Math.floor(v);
    nAcc = v - k;
    return k;
  }

  // ═══════════════════════════ PARTICLES (SoA) ═══════════════════════════
  // flags: 1 additive · 2 rotate · 4 streak (stretched along velocity) · 8 fade-in · 16 pop (scale 0→1 fast)
  //        32 hold (alpha stays high, fades late) · 64 ground (drawn in the under layer)
  var PCAP = 1024;
  var PX = new Float32Array(PCAP), PY = new Float32Array(PCAP), PVX = new Float32Array(PCAP), PVY = new Float32Array(PCAP);
  var PAGE = new Float32Array(PCAP), PMAX = new Float32Array(PCAP), PS0 = new Float32Array(PCAP), PS1 = new Float32Array(PCAP);
  var PROT = new Float32Array(PCAP), PVR = new Float32Array(PCAP), PG = new Float32Array(PCAP), PDR = new Float32Array(PCAP);
  var PA = new Float32Array(PCAP), PSP = new Int16Array(PCAP), PF = new Int8Array(PCAP), PFL = new Uint8Array(PCAP);
  var pN = 0;
  /**
   * Spawn one particle. f = field/player index (−1 = screen space, CSS px). spr = sprite id. Returns index or −1.
   * life s · s0→s1 size (field units / CSS px) · a alpha · g gravity (+ = down) · drag (1/s) · fl flags · rot, vr
   */
  function emit(f, spr, x, y, vx, vy, life, s0, s1, a, g, drag, fl, rot, vr) {
    if (pN >= Q.cap || !(life > 0)) return -1;
    var i = pN++;
    PX[i] = x; PY[i] = y; PVX[i] = vx; PVY[i] = vy; PAGE[i] = 0; PMAX[i] = life; PS0[i] = s0; PS1[i] = s1;
    PA[i] = a == null ? 1 : a; PG[i] = g || 0; PDR[i] = drag || 0; PFL[i] = fl || 0; PROT[i] = rot || 0; PVR[i] = vr || 0;
    PSP[i] = spr; PF[i] = f;
    return i;
  }
  function killP(i) {
    var j = --pN;
    if (i === j) return;
    PX[i] = PX[j]; PY[i] = PY[j]; PVX[i] = PVX[j]; PVY[i] = PVY[j]; PAGE[i] = PAGE[j]; PMAX[i] = PMAX[j];
    PS0[i] = PS0[j]; PS1[i] = PS1[j]; PROT[i] = PROT[j]; PVR[i] = PVR[j]; PG[i] = PG[j]; PDR[i] = PDR[j];
    PA[i] = PA[j]; PSP[i] = PSP[j]; PF[i] = PF[j]; PFL[i] = PFL[j];
  }
  function updateParticles(dt) {
    for (var i = 0; i < pN; i++) {
      var age = PAGE[i] + dt;
      if (age >= PMAX[i]) { killP(i); i--; continue; }
      PAGE[i] = age;
      var d = PDR[i];
      if (d) { var k = 1 - d * dt; if (k < 0) k = 0; PVX[i] *= k; PVY[i] *= k; }
      PVY[i] += PG[i] * dt;
      PX[i] += PVX[i] * dt; PY[i] += PVY[i] * dt;
      if (PVR[i]) PROT[i] += PVR[i] * dt;
    }
  }
  /** move every particle of field f by (dx,dy) (unused by default; handy for re-layouts). */
  function clearParticles(f) {
    if (f == null) { pN = 0; return; }
    for (var i = 0; i < pN; i++) if (PF[i] === f) { killP(i); i--; }
  }
  /**
   * Draw particles of field f. Device transform: X = ox + x*k, Y = oy + y*k (uniform scale, no rotation).
   * pass: 0 = normal-blend non-ground, 1 = additive, 2 = ground layer (normal blend).
   */
  // pre-scaled copies for small particles: a 1:1 integer blit is ~2× cheaper than a resampled one on a CPU rasterizer
  var SIMG = [], simgN = 0;
  function simg(id, px) {
    var b = px <= 16 ? Math.round(px) : (px <= 32 ? Math.round(px / 2) * 2 : Math.round(px / 4) * 4);
    if (b < 1) b = 1;
    var row = SIMG[id] || (SIMG[id] = []), cv = row[b];
    if (cv) return cv;
    var src = SPR[id]; if (!src) return null;
    if (simgN > 2400) { SIMG.length = 0; simgN = 0; row = SIMG[id] = []; }
    var w = src.width, h = src.height, f = b / (w > h ? w : h);
    cv = mk(Math.max(1, Math.round(w * f)), Math.max(1, Math.round(h * f)));
    var c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, cv.width, cv.height);
    row[b] = cv; simgN++;
    return cv;
  }
  var CB = [0, 0, 0, 0], CULL = null;
  /** device-px rectangle outside of which particles are skipped (null = no culling) */
  function setCull(x0, y0, x1, y1) {
    if (x0 == null) { CULL = null; return; }
    CB[0] = x0; CB[1] = y0; CB[2] = x1; CB[3] = y1; CULL = CB;
  }
  function drawParticles(ctx, f, k, ox, oy, pass) {
    var any = false, i, cl = CULL;
    for (i = 0; i < pN; i++) {
      if (PF[i] !== f) continue;
      var fl = PFL[i];
      if (pass === 2) { if (!(fl & 64)) continue; }
      else if (fl & 64) continue;
      else if (((fl & 1) !== 0) !== (pass === 1)) continue;
      var cv = SPR[PSP[i]];
      if (!cv) continue;
      var u = PAGE[i] / PMAX[i];
      var s = PS0[i] + (PS1[i] - PS0[i]) * u;
      if (fl & 16) s *= u < 0.18 ? 0.35 + 0.65 * (u / 0.18) * (2 - u / 0.18) : 1;
      var al = PA[i] * ((fl & 32) ? (u > 0.7 ? (1 - u) / 0.3 : 1) : (1 - u));
      if ((fl & 8) && u < 0.15) al *= u / 0.15;
      if (al <= 0.01 || s <= 0) continue;
      var X = ox + PX[i] * k, Y = oy + PY[i] * k, w = cv.width, h = cv.height, sp = s * k;
      if (sp < 0.6) continue;
      var r, dw, dh, cx = X, cy = Y;
      if (fl & 4) {                                   // streak: pre-rotated fixed-aspect copy, length grows with speed
        var vx = PVX[i], vy = PVY[i], spd = Math.sqrt(vx * vx + vy * vy) + 1e-6, len = sp * (1 + spd * 0.012);
        r = rimg(PSP[i], Math.atan2(vy, vx), 32, TAU, 96, 0.11);
        if (!r) continue;
        var g = len / (w * r.f);
        dw = r.cv.width * g; dh = r.cv.height * g; cx = X - vx / spd * len * 0.5; cy = Y - vy / spd * len * 0.5; cv = r.cv;
      } else if (fl & 2) {
        r = rimg(PSP[i], PROT[i], 24, TAU, 64);
        if (!r) continue;
        var g2 = sp / (w > h ? w : h) / r.f;
        dw = r.cv.width * g2; dh = r.cv.height * g2; cv = r.cv;
      } else {
        var sc = sp / (w > h ? w : h);
        dw = w * sc; dh = h * sc;
        if (sp <= 56) { var sm = simg(PSP[i], sp); if (sm) { cv = sm; dw = -sm.width; dh = sm.height; } }
      }
      var aw = dw < 0 ? -dw : dw;
      if (cl && (cx + aw * 0.5 < cl[0] || cx - aw * 0.5 > cl[2] || cy + dh * 0.5 < cl[1] || cy - dh * 0.5 > cl[3])) continue;
      if (!any) { any = true; ctx.setTransform(1, 0, 0, 1, 0, 0); if (pass === 1) ctx.globalCompositeOperation = 'lighter'; }
      ctx.globalAlpha = al > 1 ? 1 : al;
      if (dw < 0) ctx.drawImage(cv, Math.round(cx - aw * 0.5), Math.round(cy - dh * 0.5));   // pre-scaled: 1:1, snapped
      else if (dw > SOFT_PX && SOFT[PSP[i]]) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cv, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
        ctx.imageSmoothingEnabled = true;
      } else ctx.drawImage(cv, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
    }
    if (any) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // ═══════════════════════════ GLYPH ATLAS + FLOATERS ═══════════════════════════
  var GLYPHS = '0123456789.+-x!만억%/';
  var GI = {};
  for (var gi = 0; gi < GLYPHS.length; gi++) GI[GLYPHS[gi]] = gi;
  // style: [fillTop, fillBottom, stroke, strokeWidthMul]
  var STYLES = {
    w: ['#ffffff', '#e9e4ff', '#2a1240', 1],      // physical
    m: ['#effaff', '#9fdcff', '#122a5a', 1],      // magic
    t: ['#fff0ff', '#e7a6ff', '#3a0f50', 1],      // true damage
    c: ['#fff6a8', '#ff9a1f', '#5a1200', 1.15],   // crit
    g: ['#fffbd0', '#ffc21a', '#5a3000', 1],      // coins
    h: ['#e6ffd8', '#3ee07a', '#0b3a1a', 1],      // heal
    s: ['#e6fbff', '#48c8ff', '#0a2a50', 1],      // stones
    r: ['#ffd8d8', '#ff3a4a', '#3a0008', 1]       // bad / trap
  };
  var STYLE_KEYS = Object.keys(STYLES), STYLE_IX = {};
  STYLE_KEYS.forEach(function (k, i) { STYLE_IX[k] = i; });
  var ATL = null, ATL_GH = 64, ATL_CH = 0, ATL_X = [], ATL_W = [], ATL_ADV = [], atlasFont = '';
  var fontsReady = false;
  function buildAtlas() {
    if (!HAS_DOM) return;
    var fs = ATL_GH, pad = Math.ceil(fs * 0.16), cv = mk(4, 4), c = cv.getContext('2d');
    atlasFont = fs + 'px "Black Han Sans", "Jua", system-ui, sans-serif';
    c.font = atlasFont;
    var x = 0, i;
    ATL_X.length = 0; ATL_W.length = 0; ATL_ADV.length = 0;
    for (i = 0; i < GLYPHS.length; i++) {
      var ch = GLYPHS[i] === 'x' ? '×' : GLYPHS[i];
      var mw = c.measureText(ch).width;
      ATL_X.push(x); ATL_W.push(Math.ceil(mw + pad * 2)); ATL_ADV.push(mw * 0.92);
      x += Math.ceil(mw + pad * 2) + 2;
    }
    ATL_CH = Math.ceil(fs * 1.25 + pad * 2);
    cv.width = x; cv.height = ATL_CH * STYLE_KEYS.length;
    c = cv.getContext('2d');
    c.font = atlasFont; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    for (var s = 0; s < STYLE_KEYS.length; s++) {
      var st = STYLES[STYLE_KEYS[s]], y0 = s * ATL_CH, cy = y0 + ATL_CH / 2 + fs * 0.04;
      var g = c.createLinearGradient(0, cy - fs * 0.45, 0, cy + fs * 0.4);
      g.addColorStop(0, st[0]); g.addColorStop(1, st[1]);
      for (i = 0; i < GLYPHS.length; i++) {
        var ch2 = GLYPHS[i] === 'x' ? '×' : GLYPHS[i], gx = ATL_X[i] + pad;
        c.lineWidth = fs * 0.2 * st[3]; c.strokeStyle = st[2];
        c.strokeText(ch2, gx, cy + fs * 0.05);           // drop shadow-ish thicker bottom
        c.strokeText(ch2, gx, cy);
        c.fillStyle = g; c.fillText(ch2, gx, cy);
      }
    }
    ATL = cv;
    SATL.length = 0;
  }
  function fmtGlyphs(v, plus, bang, out, o) {   // writes glyph indices, returns length (≤ 10)
    var len = 0, s;
    v = Math.max(0, Math.round(v));
    if (plus) out[o + len++] = GI['+'];
    var suffix = -1;
    if (v >= 1e8) { s = v / 1e8; suffix = GI['억']; }
    else if (v >= 1e4) { s = v / 1e4; suffix = GI['만']; }
    if (suffix >= 0) {
      var dec = s < 100, iv = dec ? Math.floor(s * 10) : Math.floor(s);
      var ip = dec ? Math.floor(iv / 10) : iv, fp = dec ? iv % 10 : -1;
      len = pushInt(ip, out, o, len);
      if (fp > 0) { out[o + len++] = GI['.']; out[o + len++] = fp; }
      out[o + len++] = suffix;
    } else len = pushInt(v, out, o, len);
    if (bang && len < 10) out[o + len++] = GI['!'];
    return len;
  }
  function pushInt(v, out, o, len) {
    if (v === 0) { out[o + len++] = 0; return len; }
    var start = len;
    while (v > 0 && len < 9) { out[o + len++] = v % 10; v = Math.floor(v / 10); }
    for (var a = start, b = len - 1; a < b; a++, b--) { var t = out[o + a]; out[o + a] = out[o + b]; out[o + b] = t; }
    return len;
  }

  var FCAP = 160;
  var FX_ = new Float32Array(FCAP), FY_ = new Float32Array(FCAP), FT = new Float32Array(FCAP), FDUR = new Float32Array(FCAP);
  var FVAL = new Float64Array(FCAP), FSC = new Float32Array(FCAP), FRISE = new Float32Array(FCAP), FDX = new Float32Array(FCAP);
  var FST = new Int8Array(FCAP), FF = new Int8Array(FCAP), FLEN = new Int8Array(FCAP), FPLUS = new Uint8Array(FCAP);
  var FBANG = new Uint8Array(FCAP), FID = new Int32Array(FCAP), FGL = new Int8Array(FCAP * 10);
  var FTEX = new Array(FCAP);
  var fN = 0;
  var floatCap = 90, aggAt = 40;
  function killF(i) {
    var j = --fN;
    if (i === j) { FTEX[j] = null; return; }
    FX_[i] = FX_[j]; FY_[i] = FY_[j]; FT[i] = FT[j]; FDUR[i] = FDUR[j]; FVAL[i] = FVAL[j]; FSC[i] = FSC[j];
    FRISE[i] = FRISE[j]; FDX[i] = FDX[j]; FST[i] = FST[j]; FF[i] = FF[j]; FLEN[i] = FLEN[j]; FPLUS[i] = FPLUS[j];
    FBANG[i] = FBANG[j]; FID[i] = FID[j]; FTEX[i] = FTEX[j]; FTEX[j] = null;
    for (var g = 0; g < 10; g++) FGL[i * 10 + g] = FGL[j * 10 + g];
  }
  // per-field number footprint (field units of one glyph line) + spawn-rate window, set by the renderer each frame
  var FGU = [24, 24, 24], FRATE = [6, 6, 6], FMINY = [-1e9, -1e9, -1e9], RN = [0, 0, 0], RT = [0, 0, 0], nClock = 0;
  var FMINX = [-1e9, -1e9, -1e9], FMAXX = [1e9, 1e9, 1e9];
  /** f: field; gu = glyph height in field units (on-screen footprint); rate = new numbers allowed per 0.15 s;
   *  minY = highest a number may rise to (field units) — the same clamp drawFloaters applies; minX / maxX = the
   *  island's left / right edge (a number nudged sideways stays on it) */
  function setFieldMetrics(f, gu, rate, minY, minX, maxX) {
    var j = f < 0 ? 2 : f;
    FGU[j] = gu > 4 ? gu : 24; FRATE[j] = rate > 0 ? rate : 6; FMINY[j] = minY == null ? -1e9 : minY;
    FMINX[j] = minX == null ? -1e9 : minX; FMAXX[j] = maxX == null ? 1e9 : maxX;
  }
  var GLYPH_HW = 0.3;                               // half advance of one glyph / glyph height (incl. the pop overshoot)
  function riseOf(i) { var u = FT[i] / FDUR[i]; return FRISE[i] * (1 - Math.pow(1 - Math.min(1, u * 1.25), 3)); }
  /** where number i is drawn right now (field units, y) */
  function curY(i, j) { var y = FY_[i] - riseOf(i); return y < FMINY[j] ? FMINY[j] : y; }
  function foldInto(i, value, st, scale, important, bang, j) {
    var cy = curY(i, j);
    FVAL[i] += value;
    if (important || FSC[i] < scale) FSC[i] = Math.max(FSC[i], scale);
    if (important) { FST[i] = st; if (bang) FBANG[i] = 1; FDUR[i] = Math.max(FDUR[i], 1.05); }
    FT[i] = Math.min(FT[i], 0.06);                  // pops again …
    // … from where it is now (no jump back down), climbing only a little more: a hot number that re-rose its full
    // height on every fold would climb into its neighbours and pile up with them on the top clamp line (the portal
    // corner, where monsters die as they spawn)
    if (FRISE[i] > 8) FRISE[i] = 8;
    FY_[i] = cy + riseOf(i);
    FLEN[i] = fmtGlyphs(FVAL[i], FPLUS[i], FBANG[i], FGL, i * 10);
    if (!FPLUS[i]) dropCoinsOn(i, j);
    return true;
  }
  /** a damage number that grew (more glyphs, crit scale) swallows the coin pops it now covers — coins are the low
   *  priority info (the coin itself still flies to the HUD) */
  function dropCoinsOn(i, j) {
    var gu = FGU[j], hw = FLEN[i] * FSC[i] * GLYPH_HW * gu, y = curY(i, j), f = FF[i];
    for (var k = fN - 1; k >= 0; k--) {
      if (k === i || FF[k] !== f || !FPLUS[k] || FTEX[k]) continue;
      if (Math.abs(FX_[k] - FX_[i]) < hw + FLEN[k] * FSC[k] * GLYPH_HW * gu &&
          Math.abs(curY(k, j) - y) < gu * (FSC[i] + FSC[k]) * 0.45) {
        var last = fN - 1;
        killF(k);                                   // moves the last floater into slot k
        if (i === last) i = k;
      }
    }
  }
  /**
   * Damage/coin number. f field, (x,y) field units, value, style key, scale (1 = normal), id (monster id for
   * aggregation, 0 = none), plus (prefix '+'), bang (suffix '!'). Returns true if shown/merged.
   * Readability rules: hits on the same monster merge; a number never lands on top of another one (it folds into it
   * instead — damage into damage, coins into coins); each field spawns at most FRATE numbers per 0.15 s, the rest fold
   * into the nearest fresh number or are dropped (chip damage first).
   */
  function number(f, x, y, value, style, scale, id, plus, bang) {
    var st = STYLE_IX[style] == null ? 0 : STYLE_IX[style], i, j = f < 0 ? 2 : f;
    var important = scale >= 1.3 || (style === 'c' && value >= 100);
    var busy = fN >= aggAt, gu = FGU[j], rx = gu * (busy ? 2.6 : 2.0), ry = gu * (busy ? 1.4 : 1.05), isPlus = plus ? 1 : 0;
    if (id) {                                   // merge into a recent floater of the same monster (busy: longer window)
      var win = busy ? 0.42 : 0.12;
      for (i = fN - 1; i >= 0; i--) {
        if (FID[i] === id && FF[i] === f && FT[i] < win && !FTEX[i]) return foldInto(i, value, st, scale, important || style === 'c', bang, j);
      }
    }
    if (busy && !important && value < 10 && !plus) return false;      // busy: drop tiny chip damage
    // fold into a number whose on-screen footprint (glyph count × size, at its current risen + clamped position) this
    // one would overlap — damage into damage, coins into coins; coin pops are low priority, so they gather from
    // further away. Hot spots therefore show one number that keeps counting up instead of a pile.
    var best = -1, bd = 1e9, nl = (value >= 1e4 ? 4 : (value >= 1e3 ? 4 : (value >= 100 ? 3 : (value >= 10 ? 2 : 1)))) + isPlus + (bang ? 1 : 0);
    var pry = isPlus ? ry * 1.8 : ry, mY = FMINY[j], y0 = y < mY ? mY : y, yE = y - (important ? 34 : 26);
    if (yE < mY) yE = mY;
    var onDmg = false, nf = 0, clash = -1, cd = 1e9;
    for (i = fN - 1; i >= 0; i--) {
      if (FF[i] !== f || FTEX[i]) continue;
      nf++;
      var dx = Math.abs(FX_[i] - x), hw = (FLEN[i] * FSC[i] + nl * (scale || 1)) * 0.42 * gu + gu * 0.25;
      if (dx >= Math.max(rx, hw)) continue;
      // overlap now, or later: the older number stops rising while this one still climbs into it
      var ey = FY_[i] - FRISE[i], dn = curY(i, j) - y0, de = (ey < mY ? mY : ey) - yE;
      var dy = (dn < 0) !== (de < 0) ? 0 : Math.min(Math.abs(dn), Math.abs(de));
      if (FPLUS[i] !== isPlus || (isPlus && FST[i] !== st)) {
        // a number of the other kind (coin pop vs damage) can't fold into this one: remember the nearest clash
        if (dy < ry) { if (isPlus && !FPLUS[i]) onDmg = true; if (dx < hw && dx + dy < cd) { cd = dx + dy; clash = i; } }
        continue;
      }
      // vertical reach grows with the bigger of the two (a crit is 1.38× tall)
      if (dy < pry * Math.max(1, (FSC[i] + (scale || 1)) * 0.5)) { var d2 = dx + dy * 1.6; if (d2 < bd) { bd = d2; best = i; } }
    }
    if (best >= 0) return foldInto(best, value, st, scale, important || style === 'c', bang, j);
    // a coin pop that would sit on a damage number on a crowded field is skipped (its coin still flies to the HUD)
    if (onDmg && !important && (busy || nf >= 6)) return false;
    // otherwise a coin pop never lands on a damage number (nor damage on a coin pop, e.g. at the portal where
    // monsters die as they spawn): it steps sideways, away from the other one, staying on the island — a coin pop
    // with no room on either side is skipped
    if (clash >= 0) {
      var nhw = nl * (scale || 1) * GLYPH_HW * gu, off = FLEN[clash] * FSC[clash] * GLYPH_HW * gu + nhw + gu * 0.2;
      var sd = x >= FX_[clash] ? 1 : -1, nx = FX_[clash] + sd * off;
      if (nx - nhw < FMINX[j] || nx + nhw > FMAXX[j]) nx = FX_[clash] - sd * off;
      if (nx - nhw >= FMINX[j] && nx + nhw <= FMAXX[j]) x = nx;
      else if (isPlus && !important) return false;
      // the new spot may hold a number of its own kind: fold into that one instead
      for (i = fN - 1; i >= 0; i--) {
        if (FF[i] !== f || FTEX[i] || FPLUS[i] !== isPlus || (isPlus && FST[i] !== st)) continue;
        var dx2 = Math.abs(FX_[i] - x), hw2 = (FLEN[i] * FSC[i] + nl * (scale || 1)) * GLYPH_HW * gu + gu * 0.2;
        var dy2 = Math.abs(curY(i, j) - y0);
        if (dx2 < hw2 && dy2 < pry * Math.max(1, (FSC[i] + (scale || 1)) * 0.5)) return foldInto(i, value, st, scale, important || style === 'c', bang, j);
      }
    }
    // spawn-rate budget per field: past it, fold into the nearest fresh number (wide radius) or drop
    if (nClock - RT[j] > 0.15) { RT[j] = nClock; RN[j] = 0; }
    if (RN[j] >= FRATE[j] && !important) {
      for (i = fN - 1; i >= 0; i--) {
        if (FF[i] !== f || FTEX[i] || FPLUS[i] !== isPlus || FT[i] > 0.4) continue;
        var ex = Math.abs(FX_[i] - x), ey = Math.abs(curY(i, j) - y0);
        if (ex < rx * 3 && ey < ry * 3) { var e2 = ex + ey * 1.6; if (e2 < bd) { bd = e2; best = i; } }
      }
      return best >= 0 ? foldInto(best, value, st, scale, style === 'c', bang, j) : false;
    }
    if (fN >= floatCap) {
      if (!important) return false;
      var old = 0;
      for (i = 1; i < fN; i++) if (FT[i] / FDUR[i] > FT[old] / FDUR[old]) old = i;
      killF(old);
    }
    RN[j]++;
    i = fN++;
    FX_[i] = x; FY_[i] = y; FT[i] = 0; FDUR[i] = important ? 1.05 : 0.85; FVAL[i] = value; FSC[i] = scale || 1;
    FRISE[i] = important ? 34 : 26; FDX[i] = (Math.random() - 0.5) * 10; FST[i] = st; FF[i] = f;
    FPLUS[i] = isPlus; FBANG[i] = bang ? 1 : 0; FID[i] = id || 0; FTEX[i] = null;
    FLEN[i] = fmtGlyphs(value, plus, bang, FGL, i * 10);
    return true;
  }
  /** floating text sprite (canvas from textSprite, device px) — e.g. "도망!" */
  function textFloat(f, x, y, cv, scale, dur, rise) {
    if (!cv) return;
    if (fN >= floatCap) killF(0);
    var i = fN++;
    FX_[i] = x; FY_[i] = y; FT[i] = 0; FDUR[i] = dur || 1; FVAL[i] = 0; FSC[i] = scale || 1; FRISE[i] = rise == null ? 30 : rise;
    FDX[i] = 0; FST[i] = 0; FF[i] = f; FLEN[i] = 0; FPLUS[i] = 0; FBANG[i] = 0; FID[i] = 0; FTEX[i] = cv;
  }
  function updateFloaters(dt) {
    nClock += dt;
    for (var i = 0; i < fN; i++) {
      FT[i] += dt;
      if (FT[i] >= FDUR[i]) { killF(i); i--; }
    }
  }
  /**
   * Draw floaters of field f. Positions: X = ox + x*k (device). hPx = glyph height in device px at scale 1.
   * `rk` converts the rise (field units) into device px.
   */
  function drawFloaters(ctx, f, k, ox, oy, hPx, minY) {
    if (!fN) return;
    if (minY == null) minY = -1e9;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (var i = 0; i < fN; i++) {
      if (FF[i] !== f) continue;
      var t = FT[i], u = t / FDUR[i];
      var pop = t < 0.09 ? 0.4 + 0.9 * (t / 0.09) : (t < 0.2 ? 1.3 - 0.3 * ((t - 0.09) / 0.11) : 1);
      var rise = FRISE[i] * (1 - Math.pow(1 - Math.min(1, u * 1.25), 3));
      var al = u > 0.72 ? (1 - u) / 0.28 : 1;
      var X = ox + (FX_[i] + FDX[i] * u) * k, Y = oy + (FY_[i] - rise) * k;
      if (Y < minY) Y = minY;                          // never rise over the name plate / off the island
      ctx.globalAlpha = al;
      if (FTEX[i]) {
        var cv = FTEX[i], sc = FSC[i] * pop;
        ctx.drawImage(cv, X - cv.width * sc / 2, Y - cv.height * sc / 2, cv.width * sc, cv.height * sc);
        continue;
      }
      if (!ATL || !FLEN[i]) continue;
      drawRun(ctx, FGL, i * 10, FLEN[i], FST[i], X, Y, hPx * FSC[i], pop, 0.5);
    }
    ctx.globalAlpha = 1;
  }
  // pre-scaled copies of the glyph atlas (integer cells): a settled number is drawn with 1:1 integer-snapped glyph
  // blits (≈2× cheaper than resampling the 64 px master on a CPU rasterizer, and crisper)
  var SATL = [];
  function satlas(h) {
    var i, A;
    for (i = 0; i < SATL.length; i++) { A = SATL[i]; if (Math.abs(A.gh - h) <= A.gh * 0.05) return A; }
    if (!ATL || h < 4 || h > 96) return null;
    if (SATL.length >= 10) SATL.shift();
    var gh = Math.round(h), gs = gh / ATL_GH, n = GLYPHS.length, X = new Int16Array(n), W = new Int16Array(n), ADV = new Float32Array(n), x = 0;
    for (i = 0; i < n; i++) { X[i] = x; W[i] = Math.ceil(ATL_W[i] * gs); ADV[i] = ATL_ADV[i] * gs; x += W[i] + 1; }
    var ch = Math.ceil(ATL_CH * gs), cv = mk(x, ch * STYLE_KEYS.length), c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    for (var st = 0; st < STYLE_KEYS.length; st++) for (i = 0; i < n; i++) c.drawImage(ATL, ATL_X[i], st * ATL_CH, ATL_W[i], ATL_CH, X[i], st * ch, W[i], ch);
    A = { gh: gh, gs: gs, cv: cv, x: X, w: W, adv: ADV, ch: ch, padx: ATL_GH * 0.16 * gs };
    SATL.push(A);
    return A;
  }
  /** glyph run (indices gl[o..o+len)) centred-ish at device (X,Y): align 0 left · 0.5 centre · 1 right; pop scales */
  function drawRun(ctx, gl, o, len, st, X, Y, h, pop, align) {
    var g, w = 0, A = pop === 1 ? satlas(h) : null;
    if (A) {
      for (g = 0; g < len; g++) w += A.adv[gl[o + g]];
      var x = X - w * align, y0 = Math.round(Y - A.ch / 2), sy = st * A.ch;
      for (g = 0; g < len; g++) {
        var q = gl[o + g];
        ctx.drawImage(A.cv, A.x[q], sy, A.w[q], A.ch, Math.round(x - A.padx), y0, A.w[q], A.ch);
        x += A.adv[q];
      }
      return w;
    }
    var hh = h * pop, gs = hh / ATL_GH;
    for (g = 0; g < len; g++) w += ATL_ADV[gl[o + g]] * gs;
    var x2 = X - w * align, sy2 = st * ATL_CH, dh = ATL_CH * gs, padx = ATL_GH * 0.16 * gs;
    for (g = 0; g < len; g++) {
      var q2 = gl[o + g];
      ctx.drawImage(ATL, ATL_X[q2], sy2, ATL_W[q2], ATL_CH, x2 - padx, Y - dh / 2, ATL_W[q2] * gs, dh);
      x2 += ATL_ADV[q2] * gs;
    }
    return w / pop;
  }

  /**
   * Draw a short string of atlas glyphs (digits . + - x ! 만 억 % /) at device px (X,Y = anchor, vertical centre).
   * align: 0 left, 0.5 centre, 1 right. Returns the drawn width. Unknown chars are skipped.
   */
  var GBUF = new Int8Array(32);
  function drawGlyphs(ctx, str, X, Y, style, hPx, align, alpha) {
    if (!ATL || !str) return 0;
    var st = STYLE_IX[style] == null ? 0 : STYLE_IX[style], n = 0;
    for (var i = 0; i < str.length && n < 32; i++) { var gl = GI[str[i]]; if (gl !== undefined) GBUF[n++] = gl; }
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    var w = drawRun(ctx, GBUF, 0, n, st, X, Y, hPx, 1, align == null ? 0.5 : align);
    ctx.globalAlpha = 1;
    return w;
  }

  // ═══════════════════════════ TEXT SPRITES ═══════════════════════════
  var TXT = new Map(), TXT_CAP = 320;
  /**
   * Cached text canvas. o: {font:'jua'|'bhs', px (device px), fill, stroke, sw (stroke width ratio), grad:[top,bottom]}
   * Key-cached; cleared when fonts finish loading.
   */
  function textSprite(str, o) {
    if (!HAS_DOM) return null;
    var key = str + '|' + o.font + '|' + o.px + '|' + (o.fill || '') + '|' + (o.stroke || '') + '|' + (o.sw || 0) + '|' + (o.grad ? o.grad.join() : '');
    var cv = TXT.get(key);
    if (cv) return cv;
    var font = o.px + 'px ' + (o.font === 'bhs' ? '"Black Han Sans", "Jua", system-ui, sans-serif' : '"Jua", system-ui, sans-serif');
    cv = mk(4, 4);
    var c = cv.getContext('2d');
    c.font = font;
    var sw = o.stroke ? Math.max(1, o.px * (o.sw || 0.18)) : 0;
    var w = c.measureText(str).width;
    cv.width = Math.ceil(w + sw * 2 + 4); cv.height = Math.ceil(o.px * 1.3 + sw * 2 + 2);
    c = cv.getContext('2d');
    c.font = font; c.textBaseline = 'middle'; c.textAlign = 'center'; c.lineJoin = 'round';
    var cx = cv.width / 2, cy = cv.height / 2 + o.px * 0.04;
    if (sw) { c.lineWidth = sw * 2; c.strokeStyle = o.stroke; c.strokeText(str, cx, cy); }
    if (o.grad) {
      var g = c.createLinearGradient(0, cy - o.px * 0.5, 0, cy + o.px * 0.45);
      g.addColorStop(0, o.grad[0]); g.addColorStop(1, o.grad[1]);
      c.fillStyle = g;
    } else c.fillStyle = o.fill || '#ffffff';
    c.fillText(str, cx, cy);
    if (TXT.size >= TXT_CAP) TXT.delete(TXT.keys().next().value);
    TXT.set(key, cv);
    return cv;
  }

  // ═══════════════════════════ LIGHTNING ═══════════════════════════
  var BP = new Float32Array(512);
  var boltSeed = 1;
  function brand() { boltSeed = (boltSeed * 1103515245 + 12345) & 0x7fffffff; return boltSeed / 0x7fffffff; }
  /**
   * Draw a jagged bolt through pts (array of [x,y] in field units) in the CURRENT ctx transform.
   * seed changes → new jitter (flicker). w = core width (field units). col = glow colour.
   */
  function bolt(ctx, pts, seed, w, col, alpha, forks) {
    if (!pts || pts.length < 2) return;
    boltSeed = (seed * 7919) | 1;
    var m = 0, i, j, n = pts.length;
    BP[m++] = pts[0][0]; BP[m++] = pts[0][1];
    for (i = 1; i < n && m < 500; i++) {
      var ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
      var dx = bx - ax, dy = by - ay, L = Math.sqrt(dx * dx + dy * dy) + 1e-6, nx = -dy / L, ny = dx / L;
      // stroking costs ~per vertex on a CPU rasterizer: ≤ 5 kinks per link (≈ one per 34 field units)
      var seg = Math.max(2, Math.min(5, Math.round(L / 34)));
      for (j = 1; j <= seg && m < 500; j++) {
        var t = j / seg, off = j === seg ? 0 : (brand() - 0.5) * Math.min(26, L * 0.3);
        BP[m++] = ax + dx * t + nx * off; BP[m++] = ay + dy * t + ny * off;
      }
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    if (forks) {                                   // soft glow: one wide stroke along the straight links (few vertices)
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.globalAlpha = alpha * 0.26; ctx.strokeStyle = col; ctx.lineWidth = w * 4.2;
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(BP[0], BP[1]);
    for (i = 2; i < m; i += 2) ctx.lineTo(BP[i], BP[i + 1]);
    ctx.globalAlpha = alpha * 0.85; ctx.strokeStyle = col; ctx.lineWidth = w * 2;
    ctx.stroke();
    ctx.globalAlpha = alpha; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.8;
    ctx.stroke();                                  // same path, white core
    if (forks) {                                   // little side branches
      ctx.globalAlpha = alpha * 0.7; ctx.strokeStyle = col; ctx.lineWidth = w * 0.9;
      ctx.beginPath();
      for (i = 4; i < m - 2; i += 6) {
        if (brand() > 0.55) continue;
        var fx = BP[i], fy = BP[i + 1], a = brand() * TAU, l = 10 + brand() * 18;
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * l * 0.5 + (brand() - 0.5) * 6, fy + Math.sin(a) * l * 0.5 + (brand() - 0.5) * 6);
        ctx.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ═══════════════════════════ SHAKE + FLASH ═══════════════════════════
  var SH = { trauma: 0, t: 0, x: 0, y: 0, max: 14 };
  function shake(amount) { SH.trauma = Math.min(1, SH.trauma + amount); }
  function updateShake(dt, enabled, scale) {
    SH.t += dt;
    SH.trauma = Math.max(0, SH.trauma - dt * 1.5);
    if (!enabled || SH.trauma <= 0) { SH.x = 0; SH.y = 0; return; }
    var a = SH.trauma * SH.trauma * SH.max * (scale || 1), t = SH.t;
    SH.x = a * (Math.sin(t * 47.3) * 0.6 + Math.sin(t * 91.7 + 1.3) * 0.4);
    SH.y = a * (Math.sin(t * 53.1 + 2.1) * 0.6 + Math.sin(t * 83.9 + 0.4) * 0.4);
  }
  var FL = [];   // {c, a, dur, t}
  function flash(color, alpha, dur) {
    if (FL.length >= 6) FL.shift();
    FL.push({ c: color || '#ffffff', a: alpha == null ? 0.5 : alpha, dur: dur || 0.25, t: 0 });
  }
  function updateFlash(dt) {
    for (var i = FL.length - 1; i >= 0; i--) { FL[i].t += dt; if (FL[i].t >= FL[i].dur) FL.splice(i, 1); }
  }
  /** full-canvas flashes (device px w×h). mul scales intensity (reduced motion). */
  function drawFlash(ctx, w, h, mul) {
    if (!FL.length) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (var i = 0; i < FL.length; i++) {
      var F = FL[i], u = F.t / F.dur, a = F.a * (u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.6)) * (mul == null ? 1 : mul);
      if (a <= 0.003) continue;
      ctx.globalAlpha = a > 1 ? 1 : a; ctx.fillStyle = F.c; ctx.fillRect(0, 0, w, h);
    }
    ctx.globalAlpha = 1;
  }

  // ═══════════════════════════ FONTS ═══════════════════════════
  var fontListeners = [];
  function onFonts(fn) { fontListeners.push(fn); if (fontsReady) { try { fn(); } catch (e) { if (UB.reportError) UB.reportError(e, 'FX.onFonts'); } } }
  function fontsDone() {
    fontsReady = true;
    TXT.clear();
    buildAtlas();
    for (var i = 0; i < fontListeners.length; i++) {
      try { fontListeners[i](); } catch (e) { if (UB.reportError) UB.reportError(e, 'FX.onFonts'); }
    }
  }
  var inited = false;
  function init() {
    if (inited || !HAS_DOM) return;
    inited = true;
    buildAtlas();                                    // provisional (fallback font) — rebuilt when fonts load
    try {
      if (document.fonts && document.fonts.load) {
        var to = new Promise(function (res) { setTimeout(res, 3500); });
        Promise.race([Promise.all([
          document.fonts.load(ATL_GH + 'px "Black Han Sans"', '0123456789만억'),
          document.fonts.load('24px "Jua"', '가나다라ABC')
        ]), to]).then(fontsDone, fontsDone);
      } else fontsReady = true;
    } catch (e) { fontsReady = true; }
  }

  function stats() { return { particles: pN, floaters: fN, cap: Q.cap, fonts: fontsReady, atlases: SATL.length }; }
  /** dev probe: live particles grouped by sprite id → {n, area (field units², current size), add (additive count)} */
  function pstats() {
    var out = {};
    for (var i = 0; i < pN; i++) {
      var u = PAGE[i] / PMAX[i], s = PS0[i] + (PS1[i] - PS0[i]) * u, k = PSP[i];
      var o = out[SPRN[k]] || (out[SPRN[k]] = { n: 0, area: 0, add: 0 });
      o.n++; o.area += s * s; if (PFL[i] & 1) o.add++;
    }
    return out;
  }
  /** dev probe: live number floaters → [{f, x, y (drawn, field units), v, len, sc, t, plus, st}] */
  function fstats() {
    var out = [];
    for (var i = 0; i < fN; i++) {
      if (FTEX[i]) continue;
      var j = FF[i] < 0 ? 2 : FF[i];
      out.push({ f: FF[i], x: FX_[i] + FDX[i] * (FT[i] / FDUR[i]), y: curY(i, j), v: FVAL[i], len: FLEN[i], sc: FSC[i], t: FT[i], plus: FPLUS[i], st: FST[i], gu: FGU[j], fy: FY_[i], rise: FRISE[i], id: FID[i], minY: FMINY[j] });
    }
    return out;
  }
  function clear() { pN = 0; fN = 0; for (var i = 0; i < FCAP; i++) FTEX[i] = null; SH.trauma = 0; FL.length = 0; }

  UB.FX = {
    init: init, clear: clear, stats: stats, _pstats: pstats, _fstats: fstats, setQuality: setQuality, setPressure: setPressure, pressure: function () { return pressure; }, n: n, Q: Q,
    sid: sid, img: img, soft: function (id) { return !!SOFT[id]; }, SOFT_PX: SOFT_PX, rgba: rgba, shade: shade, rrect: rrect, star5Path: star5Path, mk: mk,
    emit: emit, updateParticles: updateParticles, drawParticles: drawParticles, clearParticles: clearParticles, setCull: setCull, rimg: rimg, simg: simg,
    number: number, textFloat: textFloat, updateFloaters: updateFloaters, drawFloaters: drawFloaters,
    setFloaterCap: function (cap, agg) { floatCap = Math.min(FCAP, cap | 0); aggAt = agg | 0; }, setFieldMetrics: setFieldMetrics,
    floaterCount: function () { return fN; },
    drawGlyphs: drawGlyphs, textSprite: textSprite, onFonts: onFonts, fontsReady: function () { return fontsReady; },
    bolt: bolt,
    shake: shake, updateShake: updateShake, SH: SH,
    flash: flash, updateFlash: updateFlash, drawFlash: drawFlash,
    PCAP: PCAP
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

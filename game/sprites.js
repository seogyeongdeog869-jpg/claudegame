/* =====================================================================
   ETHERGARD — procedural sprite rendering (canvas vector art)
   All draw funcs receive SCREEN coords. (sx, sy) = center-x, feet-y.
   dir: 0 down, 1 left, 2 right, 3 up
   ===================================================================== */
"use strict";

const Sprites = {};

/* low-level helpers ------------------------------------------------- */
function rr(ctx, x, y, w, h, r, col) {
  roundRect(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
}
function ell(ctx, x, y, w, h, col) {
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
}
function shadow(ctx, sx, sy, w, a = 0.28) {
  ctx.fillStyle = rgba(0, 0, 0, a);
  ctx.beginPath(); ctx.ellipse(sx, sy, w, w * 0.4, 0, 0, TAU); ctx.fill();
}
function tintFlash(ctx, sx, sy, w, h, amt) {
  if (amt <= 0) return;
  ctx.save(); ctx.globalAlpha = amt; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ff5555';
  ell(ctx, sx, sy - h * 0.5, w, h, '#ff5555');
  ctx.restore();
}

/* ==================================================================
   HERO
   ================================================================== */
Sprites.hero = function (ctx, sx, sy, o) {
  const sc = o.scale || 1;
  const dir = o.dir, moving = o.moving, ph = o.walkPhase || 0;
  const atk = o.attackT != null ? o.attackT : -1;   // 0..1 swing or -1
  const bob = moving ? Math.abs(Math.sin(ph)) * 2 * sc : Math.sin((o.idleT || 0) * 2) * 1.2 * sc;
  const legSw = moving ? Math.sin(ph) * 4 * sc : 0;
  sy -= bob;

  // palette
  const skin = "#f0c090", skinD = "#d69a68";
  const hair = "#5a3b1e", hairH = "#7a542e";
  const top = "#3f77c4", topD = "#2c5490", topH = "#5a92da";
  const pant = "#3a3350", boot = "#241d2e";
  const cape = "#b5432f", capeD = "#8a2e20";

  shadow(ctx, sx, sy + 1, 13 * sc);

  const W = 22 * sc;      // body width unit
  const feet = sy;
  // helper local coords: everything relative to feet

  // --- cape (behind) for down/side ---
  if (dir !== 3) {
    ctx.save();
    const sway = (moving ? Math.sin(ph) * 3 : Math.sin((o.idleT||0)*1.5)) * sc;
    ctx.fillStyle = cape;
    ctx.beginPath();
    ctx.moveTo(sx - 7 * sc, feet - 30 * sc);
    ctx.quadraticCurveTo(sx - 11 * sc + sway, feet - 14 * sc, sx - 6 * sc + sway, feet - 4 * sc);
    ctx.lineTo(sx + 6 * sc + sway, feet - 4 * sc);
    ctx.quadraticCurveTo(sx + 11 * sc + sway, feet - 14 * sc, sx + 7 * sc, feet - 30 * sc);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = capeD;
    ctx.fillRect(sx - 1 * sc + sway, feet - 20 * sc, 2 * sc, 15 * sc);
    ctx.restore();
  }

  // --- legs ---
  const ly = feet - 12 * sc;
  if (dir === 1 || dir === 2) {
    rr(ctx, sx - 5 * sc, ly - legSw, 6 * sc, 13 * sc + legSw, 3 * sc, pant);
    rr(ctx, sx - 1 * sc, ly + legSw, 6 * sc, 13 * sc - legSw, 3 * sc, pant);
    rr(ctx, sx - 5 * sc, feet - 3 * sc - legSw, 7 * sc, 4 * sc, 2 * sc, boot);
    rr(ctx, sx - 1 * sc, feet - 3 * sc + legSw, 7 * sc, 4 * sc, 2 * sc, boot);
  } else {
    rr(ctx, sx - 7 * sc, ly - legSw, 6 * sc, 13 * sc + legSw, 3 * sc, pant);
    rr(ctx, sx + 1 * sc, ly + legSw, 6 * sc, 13 * sc - legSw, 3 * sc, pant);
    rr(ctx, sx - 8 * sc, feet - 3 * sc - legSw, 8 * sc, 4 * sc, 2 * sc, boot);
    rr(ctx, sx + 0 * sc, feet - 3 * sc + legSw, 8 * sc, 4 * sc, 2 * sc, boot);
  }

  // --- torso / tunic ---
  const ty = feet - 30 * sc;
  rr(ctx, sx - 10 * sc, ty, 20 * sc, 20 * sc, 6 * sc, top);
  rr(ctx, sx - 10 * sc, ty + 12 * sc, 20 * sc, 8 * sc, 5 * sc, topD);       // lower shade
  ctx.fillStyle = topH; ctx.fillRect(sx - 8 * sc, ty + 2 * sc, 3 * sc, 12 * sc); // highlight stripe
  // belt
  rr(ctx, sx - 10 * sc, feet - 20 * sc, 20 * sc, 3.5 * sc, 1.5 * sc, "#6b4a2a");
  ell(ctx, sx, feet - 18.2 * sc, 4 * sc, 3 * sc, "#d9b25a");

  // --- back arm (for side) drawn before head ---
  const armCol = top, handCol = skin;

  // --- head ---
  const hy = feet - 36 * sc;
  if (dir === 3) {
    // back of head: hair covering
    ell(ctx, sx, hy, 15 * sc, 15 * sc, skinD);
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(sx, hy, 7.5 * sc, Math.PI, TAU); ctx.fill();
    ctx.fillRect(sx - 7.5 * sc, hy - 1 * sc, 15 * sc, 6 * sc);
    ell(ctx, sx, hy + 3 * sc, 13 * sc, 8 * sc, hairH);
  } else {
    ell(ctx, sx, hy, 15 * sc, 15 * sc, skin);
    ell(ctx, sx - 3 * sc, hy - 2 * sc, 6 * sc, 6 * sc, "#f7d6a8"); // face highlight
    // hair
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(sx, hy - 1 * sc, 8 * sc, Math.PI, TAU); ctx.fill();
    ctx.fillRect(sx - 8 * sc, hy - 2 * sc, 16 * sc, 4 * sc);
    if (dir === 0) {
      ctx.fillRect(sx - 8 * sc, hy - 2 * sc, 3 * sc, 8 * sc);
      ctx.fillRect(sx + 5 * sc, hy - 2 * sc, 3 * sc, 8 * sc);
      // eyes
      ctx.fillStyle = "#2a2030";
      ctx.fillRect(sx - 5 * sc, hy + 1 * sc, 2.4 * sc, 3 * sc);
      ctx.fillRect(sx + 2.5 * sc, hy + 1 * sc, 2.4 * sc, 3 * sc);
    } else {
      // side: hair sweep + one eye
      const f = dir === 2 ? 1 : -1;
      ctx.fillStyle = hair; ctx.fillRect(sx - 8 * sc, hy - 3 * sc, 16 * sc, 5 * sc);
      ctx.fillStyle = "#2a2030";
      ctx.fillRect(sx + f * 2.5 * sc, hy + 1 * sc, 2.4 * sc, 3 * sc);
      ctx.fillStyle = skinD; // nose
      ctx.fillRect(sx + f * 6.5 * sc, hy + 1.5 * sc, 2 * sc, 2.5 * sc);
    }
  }

  // --- arms + weapon ---
  const swinging = atk >= 0;
  // compute swing angle: from windup to follow-through
  function drawSword(ang, hx, hy2) {
    ctx.save(); ctx.translate(hx, hy2); ctx.rotate(ang);
    // blade
    ctx.fillStyle = "#e6ecf5";
    ctx.beginPath();
    ctx.moveTo(0, -2 * sc); ctx.lineTo(26 * sc, -3 * sc);
    ctx.lineTo(30 * sc, 0); ctx.lineTo(26 * sc, 3 * sc); ctx.lineTo(0, 2 * sc);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(2 * sc, -1.2 * sc, 22 * sc, 1.4 * sc);
    // guard + hilt
    ctx.fillStyle = "#c8a24a"; ctx.fillRect(-2 * sc, -5 * sc, 3 * sc, 10 * sc);
    ctx.fillStyle = "#7a5330"; ctx.fillRect(-7 * sc, -2 * sc, 6 * sc, 4 * sc);
    if (o.equip && o.equip.element === "fire") {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(255, 130, 40, 0.5);
      ctx.beginPath(); ctx.ellipse(15 * sc, 0, 16 * sc, 4 * sc, 0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  const shoulderY = feet - 26 * sc;
  if (dir === 0 || dir === 3) {
    // both arms at sides
    const ax = 11 * sc;
    rr(ctx, sx - ax - 3 * sc, shoulderY, 5 * sc, 14 * sc, 2.5 * sc, top);
    rr(ctx, sx + ax - 2 * sc, shoulderY, 5 * sc, 14 * sc, 2.5 * sc, top);
    ell(ctx, sx - ax - 0.5 * sc, shoulderY + 14 * sc, 4.5 * sc, 4.5 * sc, skin);
    ell(ctx, sx + ax + 0.5 * sc, shoulderY + 14 * sc, 4.5 * sc, 4.5 * sc, skin);
    if (swinging) {
      // swing overhead arc facing down/up
      const base = dir === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const ang = base + (dir === 0 ? 1 : -1) * lerp(-1.4, 1.2, atk);
      drawSword(ang, sx + (dir === 0 ? ax : -ax) + 0.5 * sc, shoulderY + 12 * sc);
    }
  } else {
    const f = dir === 2 ? 1 : -1;
    // back arm
    rr(ctx, sx - f * 8 * sc, shoulderY + 1 * sc, 5 * sc, 13 * sc, 2.5 * sc, topD);
    // front arm + sword
    const hxx = sx + f * 8 * sc, hyy = shoulderY + 11 * sc;
    if (swinging) {
      const ang = (f === 1 ? 0 : Math.PI) + f * lerp(-1.7, 1.1, atk);
      rr(ctx, sx + f * 4 * sc, shoulderY, 6 * sc, 12 * sc, 2.5 * sc, top);
      drawSword(ang, hxx, hyy);
    } else {
      rr(ctx, sx + f * 5 * sc - 2 * sc, shoulderY + 1 * sc, 5 * sc, 13 * sc, 2.5 * sc, top);
      ell(ctx, hxx, hyy + 2 * sc, 4.5 * sc, 4.5 * sc, skin);
    }
  }

  tintFlash(ctx, sx, feet, 26 * sc, 40 * sc, o.hurt || 0);
};

/* portrait version of hero for dialogue */
Sprites.heroFace = function (ctx, x, y, s) {
  ell(ctx, x, y, s, s, "#f0c090");
  ctx.fillStyle = "#5a3b1e";
  ctx.beginPath(); ctx.arc(x, y - 2, s * 0.5, Math.PI, TAU); ctx.fill();
  ctx.fillRect(x - s * 0.5, y - s * 0.13, s, s * 0.28);
  ctx.fillStyle = "#2a2030";
  ctx.fillRect(x - s * 0.28, y, s * 0.13, s * 0.16);
  ctx.fillRect(x + s * 0.15, y, s * 0.13, s * 0.16);
};

/* ==================================================================
   ENEMIES
   ================================================================== */
Sprites.slime = function (ctx, sx, sy, o) {
  const p = o.palette, t = o.animT || 0;
  const sq = 1 + Math.sin(t * 6) * 0.10 * (o.moving ? 1 : 0.4);
  const w = 30 * sq, h = 26 / sq;
  shadow(ctx, sx, sy, 14);
  ctx.fillStyle = p[2]; ell(ctx, sx, sy - h * 0.45, w + 3, h + 3, p[2]);
  ctx.fillStyle = p[1]; ell(ctx, sx, sy - h * 0.5, w, h, p[1]);
  ctx.fillStyle = p[0]; ell(ctx, sx, sy - h * 0.6, w * 0.7, h * 0.55, p[0]);
  ctx.globalAlpha = 0.5; ell(ctx, sx - w * 0.18, sy - h * 0.75, 6, 5, "#ffffff"); ctx.globalAlpha = 1;
  // eyes
  ctx.fillStyle = "#1a2a1a";
  ell(ctx, sx - 6, sy - h * 0.55, 4, 5, "#12200f");
  ell(ctx, sx + 6, sy - h * 0.55, 4, 5, "#12200f");
  ctx.fillStyle = "#fff";
  ell(ctx, sx - 5, sy - h * 0.6, 1.6, 1.6, "#fff");
  ell(ctx, sx + 7, sy - h * 0.6, 1.6, 1.6, "#fff");
  tintFlash(ctx, sx, sy, 30, 24, o.hurt || 0);
};

Sprites.bat = function (ctx, sx, sy, o) {
  const p = o.palette, t = o.animT || 0;
  const flap = Math.sin(t * 18) * 0.6;
  shadow(ctx, sx, sy, 9, 0.2);
  const cy = sy - 16 + Math.sin(t * 4) * 3;
  ctx.fillStyle = p[1];
  // wings
  for (const f of [-1, 1]) {
    ctx.save(); ctx.translate(sx, cy); ctx.rotate(f * (0.4 + flap));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(f * 20, -8, f * 22, 4);
    ctx.quadraticCurveTo(f * 16, 2, f * 14, 8);
    ctx.quadraticCurveTo(f * 12, 3, f * 8, 8);
    ctx.quadraticCurveTo(f * 6, 3, 0, 6);
    ctx.closePath(); ctx.fillStyle = p[1]; ctx.fill();
    ctx.restore();
  }
  ell(ctx, sx, cy, 14, 15, p[0]);       // body
  // ears
  ctx.fillStyle = p[0];
  ctx.beginPath(); ctx.moveTo(sx - 6, cy - 6); ctx.lineTo(sx - 3, cy - 13); ctx.lineTo(sx - 1, cy - 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx + 6, cy - 6); ctx.lineTo(sx + 3, cy - 13); ctx.lineTo(sx + 1, cy - 6); ctx.fill();
  ctx.fillStyle = "#ff4a4a";
  ell(ctx, sx - 3.5, cy - 1, 3, 3.4, "#ff4a4a");
  ell(ctx, sx + 3.5, cy - 1, 3, 3.4, "#ff4a4a");
  tintFlash(ctx, sx, sy, 24, 24, o.hurt || 0);
};

/* generic humanoid monster (goblin, skeleton, mage, orc, wraith) */
function monHumanoid(ctx, sx, sy, o, cfg) {
  const p = o.palette, t = o.animT || 0, moving = o.moving, ph = o.walkPhase || 0;
  const atk = o.attackT != null ? o.attackT : -1;
  const bob = moving ? Math.abs(Math.sin(ph)) * 2 : Math.sin(t * 2) * 1;
  const legSw = moving ? Math.sin(ph) * 3.5 : 0;
  const H = cfg.scale || 1;
  const feet = sy - bob;
  if (cfg.ghost) {
    ctx.globalAlpha = 0.82;
  }
  shadow(ctx, sx, sy, 11 * H, cfg.ghost ? 0.12 : 0.26);

  // legs (or ghost tail)
  if (cfg.ghost) {
    ctx.fillStyle = p[1];
    ctx.beginPath();
    ctx.moveTo(sx - 10 * H, feet - 22 * H);
    ctx.quadraticCurveTo(sx - 12 * H, feet, sx - 3 * H + Math.sin(t*5)*3, feet + 2*H);
    ctx.quadraticCurveTo(sx, feet - 4*H, sx + 3*H + Math.sin(t*5+1)*3, feet + 2*H);
    ctx.quadraticCurveTo(sx + 12 * H, feet, sx + 10 * H, feet - 22 * H);
    ctx.closePath(); ctx.fill();
  } else {
    const ly = feet - 11 * H;
    rr(ctx, sx - 7 * H, ly - legSw, 5.5 * H, 12 * H + legSw, 2.5 * H, p[2]);
    rr(ctx, sx + 1.5 * H, ly + legSw, 5.5 * H, 12 * H - legSw, 2.5 * H, p[2]);
  }

  // torso
  const ty = feet - (cfg.ghost ? 40 : 28) * H;
  const torsoH = (cfg.ghost ? 20 : 18) * H;
  rr(ctx, sx - 9 * H, ty, 18 * H, torsoH, 5 * H, cfg.robe ? p[1] : p[0]);
  rr(ctx, sx - 9 * H, ty + torsoH * 0.55, 18 * H, torsoH * 0.5, 5 * H, p[2]);
  if (cfg.armor) { ctx.fillStyle = "#c9c9d2"; ctx.fillRect(sx - 6 * H, ty + 3 * H, 12 * H, 3 * H); }

  // head
  const hy = feet - (cfg.ghost ? 48 : 36) * H;
  ell(ctx, sx, hy, 15 * H, 15 * H, cfg.robe ? p[2] : p[0]);
  if (cfg.hood) {
    ctx.fillStyle = p[1];
    ctx.beginPath(); ctx.arc(sx, hy - 1 * H, 9 * H, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.fillStyle = "#120a1c"; ell(ctx, sx, hy + 1 * H, 11 * H, 11 * H, "#120a1c");
    ctx.fillStyle = cfg.eye || "#ff5a5a";
    ell(ctx, sx - 3.5 * H, hy + 1 * H, 3 * H, 3 * H, cfg.eye || "#ff5a5a");
    ell(ctx, sx + 3.5 * H, hy + 1 * H, 3 * H, 3 * H, cfg.eye || "#ff5a5a");
  } else {
    // face
    if (cfg.skull) {
      ctx.fillStyle = "#12100c";
      ell(ctx, sx - 4 * H, hy, 4 * H, 5 * H, "#12100c");
      ell(ctx, sx + 4 * H, hy, 4 * H, 5 * H, "#12100c");
      ctx.fillRect(sx - 1.5 * H, hy + 3 * H, 3 * H, 4 * H);
      // teeth
      ctx.fillStyle = "#d8d4c4";
      for (let i = -2; i <= 2; i++) ctx.fillRect(sx + i * 2.4 * H - 1 * H, hy + 6 * H, 1.6 * H, 2.4 * H);
    } else {
      ctx.fillStyle = cfg.eye || "#e33";
      ell(ctx, sx - 4 * H, hy, 3 * H, 3.6 * H, cfg.eye || "#e33");
      ell(ctx, sx + 4 * H, hy, 3 * H, 3.6 * H, cfg.eye || "#e33");
      ctx.fillStyle = "#fff";
      ell(ctx, sx - 4 * H, hy - 0.6 * H, 1 * H, 1 * H, "#fff");
      ell(ctx, sx + 4 * H, hy - 0.6 * H, 1 * H, 1 * H, "#fff");
      // brow / mouth
      ctx.strokeStyle = p[2]; ctx.lineWidth = 2 * H;
      ctx.beginPath(); ctx.moveTo(sx - 7 * H, hy - 5 * H); ctx.lineTo(sx - 1 * H, hy - 3 * H);
      ctx.moveTo(sx + 7 * H, hy - 5 * H); ctx.lineTo(sx + 1 * H, hy - 3 * H); ctx.stroke();
    }
  }
  // ears (goblin/orc)
  if (cfg.ears) {
    ctx.fillStyle = cfg.robe ? p[2] : p[0];
    ctx.beginPath(); ctx.moveTo(sx - 12 * H, hy - 2 * H); ctx.lineTo(sx - 20 * H, hy - 6 * H); ctx.lineTo(sx - 11 * H, hy + 4 * H); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx + 12 * H, hy - 2 * H); ctx.lineTo(sx + 20 * H, hy - 6 * H); ctx.lineTo(sx + 11 * H, hy + 4 * H); ctx.fill();
  }
  if (cfg.tusks) {
    ctx.fillStyle = "#e8e2cc";
    ctx.beginPath(); ctx.moveTo(sx - 4 * H, hy + 6 * H); ctx.lineTo(sx - 5 * H, hy + 11 * H); ctx.lineTo(sx - 2 * H, hy + 7 * H); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx + 4 * H, hy + 6 * H); ctx.lineTo(sx + 5 * H, hy + 11 * H); ctx.lineTo(sx + 2 * H, hy + 7 * H); ctx.fill();
  }

  // arms + weapon
  const shoulderY = feet - (cfg.ghost ? 38 : 25) * H;
  const swing = atk >= 0 ? lerp(-1.0, 1.1, atk) : 0;
  ctx.fillStyle = cfg.robe ? p[1] : p[0];
  rr(ctx, sx - 12 * H, shoulderY, 5 * H, 13 * H, 2.5 * H, cfg.robe ? p[1] : p[0]);
  ctx.save();
  ctx.translate(sx + 10 * H, shoulderY + 2 * H); ctx.rotate(swing);
  rr(ctx, -2.5 * H, 0, 5 * H, 13 * H, 2.5 * H, cfg.robe ? p[1] : p[0]);
  if (cfg.weapon === 'club') {
    ctx.fillStyle = "#6b4a2a"; rr(ctx, -3 * H, 8 * H, 6 * H, 16 * H, 3 * H, "#6b4a2a");
    ell(ctx, 0, 24 * H, 12 * H, 12 * H, "#5a3d22");
  } else if (cfg.weapon === 'sword') {
    ctx.fillStyle = "#b9c0cc";
    ctx.beginPath(); ctx.moveTo(-2 * H, 10 * H); ctx.lineTo(2 * H, 10 * H); ctx.lineTo(1 * H, 30 * H); ctx.lineTo(-1 * H, 30 * H); ctx.closePath(); ctx.fill();
  } else if (cfg.weapon === 'staff') {
    ctx.fillStyle = "#5a3d22"; rr(ctx, -1.5 * H, 4 * H, 3 * H, 26 * H, 1.5 * H, "#5a3d22");
    ctx.globalCompositeOperation = 'lighter';
    ell(ctx, 0, 30 * H, 12 * H, 12 * H, rgba(200, 120, 255, 0.6));
    ctx.globalCompositeOperation = 'source-over';
    ell(ctx, 0, 30 * H, 6 * H, 6 * H, cfg.eye || "#c86aff");
  }
  ctx.restore();

  if (cfg.ghost) ctx.globalAlpha = 1;
  tintFlash(ctx, sx, sy, 24 * H, 40 * H, o.hurt || 0);
}

Sprites.goblin   = (c, x, y, o) => monHumanoid(c, x, y, o, { ears: 1, weapon: 'sword', eye: "#ffcf3a", scale: 1 });
Sprites.skeleton = (c, x, y, o) => monHumanoid(c, x, y, o, { skull: 1, weapon: 'sword', armor: 1, scale: 1.05 });
Sprites.mage     = (c, x, y, o) => monHumanoid(c, x, y, o, { hood: 1, robe: 1, weapon: 'staff', eye: "#c86aff", scale: 1.05 });
Sprites.orc      = (c, x, y, o) => monHumanoid(c, x, y, o, { ears: 1, tusks: 1, weapon: 'club', eye: "#ffdd55", scale: 1.35 });
Sprites.wraith   = (c, x, y, o) => monHumanoid(c, x, y, o, { hood: 1, robe: 1, ghost: 1, eye: "#8ad6ff", scale: 1.05 });

/* ==================================================================
   BOSS — Lord of the Abyss
   ================================================================== */
Sprites.abyss_lord = function (ctx, sx, sy, o) {
  const p = o.palette, t = o.animT || 0;
  const H = 1.0;
  const float = Math.sin(t * 1.6) * 5;
  const feet = sy;
  const cy = feet - 46 - float;
  shadow(ctx, sx, sy, 34, 0.3);

  // aura
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 3; i >= 1; i--) {
    ell(ctx, sx, cy, (60 + i * 30) + Math.sin(t * 2) * 8, (75 + i * 35) + Math.sin(t * 2) * 8,
        rgba(150, 40, 220, 0.05 * i));
  }
  ctx.restore();

  // lower shadow-robe (tattered)
  ctx.fillStyle = p[2];
  ctx.beginPath();
  ctx.moveTo(sx - 34, cy);
  for (let i = 0; i <= 8; i++) {
    const xx = sx - 34 + i * 8.5;
    const yy = feet + (i % 2 ? 6 : -6) + Math.sin(t * 3 + i) * 4;
    ctx.lineTo(xx, yy);
  }
  ctx.lineTo(sx + 34, cy); ctx.closePath(); ctx.fill();

  // body
  rr(ctx, sx - 30, cy - 6, 60, 52, 16, p[1]);
  rr(ctx, sx - 30, cy + 18, 60, 30, 16, p[2]);
  // chest gem
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ell(ctx, sx, cy + 14, 26, 26, rgba(255, 80, 200, 0.5)); ctx.restore();
  ell(ctx, sx, cy + 14, 14, 16, "#ff5ac8");
  ell(ctx, sx - 2, cy + 11, 6, 7, "#ffd0f0");

  // shoulders / spikes
  ctx.fillStyle = p[0];
  for (const f of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx + f * 24, cy - 4);
    ctx.lineTo(sx + f * 44, cy - 20);
    ctx.lineTo(sx + f * 34, cy + 6);
    ctx.closePath(); ctx.fill();
  }

  // arms with claws
  const arm = o.attackT != null && o.attackT >= 0 ? Math.sin(o.attackT * Math.PI) : 0;
  for (const f of [-1, 1]) {
    ctx.save(); ctx.translate(sx + f * 30, cy + 6); ctx.rotate(f * (0.3 + arm * 0.6));
    rr(ctx, -6, 0, 12, 34, 6, p[1]);
    ctx.fillStyle = "#e8e0f0";
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(k * 5, 34); ctx.lineTo(k * 5 - 2, 46); ctx.lineTo(k * 5 + 3, 36); ctx.fill();
    }
    ctx.restore();
  }

  // head — horned demon skull
  const hy = cy - 30;
  ell(ctx, sx, hy, 34, 34, p[1]);
  ell(ctx, sx, hy + 3, 26, 26, p[2]);
  // horns
  ctx.fillStyle = "#20122e";
  for (const f of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx + f * 12, hy - 10);
    ctx.quadraticCurveTo(sx + f * 34, hy - 34, sx + f * 40, hy - 8);
    ctx.quadraticCurveTo(sx + f * 26, hy - 20, sx + f * 12, hy - 4);
    ctx.closePath(); ctx.fill();
  }
  // glowing eyes
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = "#ff3a6a";
  ell(ctx, sx - 8, hy + 2, 9, 7, "#ff3a6a");
  ell(ctx, sx + 8, hy + 2, 9, 7, "#ff3a6a");
  ctx.restore();
  ctx.fillStyle = "#fff";
  ell(ctx, sx - 8, hy + 1, 3, 3, "#fff");
  ell(ctx, sx + 8, hy + 1, 3, 3, "#fff");
  // maw
  ctx.fillStyle = "#12060f";
  ctx.beginPath(); ctx.moveTo(sx - 10, hy + 12); ctx.lineTo(sx + 10, hy + 12); ctx.lineTo(sx, hy + 22); ctx.fill();

  tintFlash(ctx, sx, sy, 70, 100, o.hurt || 0);
};

/* ==================================================================
   NPCs — simple standing villagers
   ================================================================== */
function npcBody(ctx, sx, sy, robe, robeD, skin, hair, o, hairStyle) {
  const t = o && o.idleT || 0;
  const bob = Math.sin(t * 2) * 1;
  const feet = sy - bob;
  shadow(ctx, sx, sy, 12);
  rr(ctx, sx - 8, feet - 12, 6, 12, 3, robeD);
  rr(ctx, sx + 2, feet - 12, 6, 12, 3, robeD);
  rr(ctx, sx - 10, feet - 30, 20, 20, 6, robe);
  rr(ctx, sx - 10, feet - 17, 20, 6, 4, robeD);
  rr(ctx, sx - 13, feet - 26, 5, 13, 2.5, robe);
  rr(ctx, sx + 8, feet - 26, 5, 13, 2.5, robe);
  ell(ctx, sx - 11, feet - 13, 4, 4, skin);
  ell(ctx, sx + 11, feet - 13, 4, 4, skin);
  const hy = feet - 36;
  ell(ctx, sx, hy, 15, 15, skin);
  ctx.fillStyle = hair;
  if (hairStyle === 'bald') {
    // just brows
  } else if (hairStyle === 'long') {
    ctx.beginPath(); ctx.arc(sx, hy - 1, 8, Math.PI, TAU); ctx.fill();
    ctx.fillRect(sx - 8, hy - 2, 16, 12);
  } else {
    ctx.beginPath(); ctx.arc(sx, hy - 1, 8, Math.PI, TAU); ctx.fill();
    ctx.fillRect(sx - 8, hy - 2, 16, 4);
  }
  ctx.fillStyle = "#2a2030";
  ctx.fillRect(sx - 5, hy + 1, 2.2, 3);
  ctx.fillRect(sx + 3, hy + 1, 2.2, 3);
}
Sprites.villager = (c, x, y, o) => npcBody(c, x, y, "#8a6f4a", "#6b5436", "#f0c090", "#3a2a1a", o, 'short');
Sprites.merchant = (c, x, y, o) => npcBody(c, x, y, "#3f8a6a", "#2c6249", "#f0c090", "#5a3b1e", o, 'short');
Sprites.guard    = (c, x, y, o) => { npcBody(c, x, y, "#5a6a8a", "#3f4d66", "#f0c090", "#3a2a1a", o, 'short');
  const feet = y - Math.sin((o&&o.idleT||0)*2)*1; c.fillStyle="#c9c9d2"; c.fillRect(x-8, feet-28, 16, 4); };
Sprites.girl     = (c, x, y, o) => npcBody(c, x, y, "#c46a9a", "#9c4d78", "#f5d0a8", "#d8a24a", o, 'long');
Sprites.sage     = (c, x, y, o) => npcBody(c, x, y, "#4a6a9a", "#33507a", "#e8c0a0", "#e8e8f0", o, 'long');

/* redefine elder cleanly (beard) */
Sprites.elder = function (c, x, y, o) {
  npcBody(c, x, y, "#6a5a8a", "#4d3f66", "#e8c0a0", "#dcdce4", o, 'long');
  const feet = y - Math.sin((o && o.idleT || 0) * 2) * 1;
  const hy = feet - 36;
  c.fillStyle = "#e8e8ee";
  c.beginPath(); c.moveTo(x - 6, hy + 4); c.quadraticCurveTo(x, hy + 20, x + 6, hy + 4); c.fill();
};

/* ==================================================================
   PORTRAITS for dialogue box
   ================================================================== */
Sprites.portrait = function (ctx, type, x, y, s) {
  const R = s * 0.5;
  ctx.save();
  // frame background
  ctx.fillStyle = "#1a1626";
  roundRect(ctx, x, y, s, s, 10); ctx.fill();
  ctx.clip();
  ctx.translate(x + R, y + R);
  const cx = 0, cy = s * 0.08, hr = s * 0.34;
  const face = (skin, hair, hairCol, opts = {}) => {
    ell(ctx, cx, cy, hr * 2, hr * 2, skin);
    if (hair !== 'none') {
      ctx.fillStyle = hairCol;
      if (hair === 'hood') {
        ctx.beginPath(); ctx.arc(cx, cy - hr * 0.2, hr * 1.35, Math.PI * 0.85, Math.PI * 2.15); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(cx, cy - hr * 0.15, hr * 1.1, Math.PI, TAU); ctx.fill();
        if (hair === 'long') ctx.fillRect(cx - hr, cy - hr * 0.3, hr * 2, hr * 1.6);
        else ctx.fillRect(cx - hr, cy - hr * 0.3, hr * 2, hr * 0.5);
      }
    }
    // eyes
    ctx.fillStyle = opts.eye || "#2a2030";
    if (opts.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; }
    ell(ctx, cx - hr * 0.4, cy + hr * 0.1, hr * 0.28, hr * 0.34, opts.eye || "#2a2030");
    ell(ctx, cx + hr * 0.4, cy + hr * 0.1, hr * 0.28, hr * 0.34, opts.eye || "#2a2030");
    if (opts.glow) ctx.restore();
    if (opts.beard) {
      ctx.fillStyle = "#e8e8ee";
      ctx.beginPath(); ctx.moveTo(cx - hr * 0.6, cy + hr * 0.4);
      ctx.quadraticCurveTo(cx, cy + hr * 1.5, cx + hr * 0.6, cy + hr * 0.4); ctx.fill();
    }
  };
  switch (type) {
    case 'hero':     face("#f0c090", 'short', "#5a3b1e"); break;
    case 'elder':    face("#e8c0a0", 'long', "#dcdce4", { beard: 1 }); break;
    case 'merchant': face("#f0c090", 'short', "#5a3b1e"); break;
    case 'guard':    face("#f0c090", 'short', "#3a2a1a");
                     ctx.fillStyle = "#c9c9d2"; ctx.fillRect(cx - hr, cy - hr * 0.9, hr * 2, hr * 0.5); break;
    case 'villager': face("#f0c090", 'short', "#3a2a1a"); break;
    case 'girl':     face("#f5d0a8", 'long', "#d8a24a"); break;
    case 'sage':     face("#e8c0a0", 'long', "#e8e8f0", { beard: 0 }); break;
    case 'boss':     face("#5a2c7a", 'none', "#000", { eye: "#ff3a6a", glow: 1 });
                     ctx.fillStyle = "#20122e";
                     for (const f of [-1, 1]) { ctx.beginPath();
                       ctx.moveTo(f * hr * 0.4, -hr * 0.7);
                       ctx.quadraticCurveTo(f * hr * 1.6, -hr * 1.9, f * hr * 1.8, -hr * 0.4);
                       ctx.quadraticCurveTo(f * hr, -hr, f * hr * 0.4, -hr * 0.3); ctx.fill(); }
                     break;
    case 'shrine':   ctx.fillStyle = "#7a8fb0"; ctx.fillRect(-R * 0.4, -R * 0.3, R * 0.8, R);
                     ctx.save(); ctx.globalCompositeOperation = 'lighter';
                     ell(ctx, 0, -R * 0.1, R * 0.9, R * 0.9, rgba(120, 200, 255, 0.5)); ctx.restore(); break;
    case 'sign':     ctx.fillStyle = "#8a6a3a"; ctx.fillRect(-R * 0.5, -R * 0.4, R, R * 0.8);
                     ctx.fillStyle = "#5a3d22"; ctx.fillRect(-R * 0.08, 0, R * 0.16, R); break;
    default:         face("#f0c090", 'short', "#5a3b1e");
  }
  ctx.restore();
  // frame border
  ctx.strokeStyle = "#c8a24a"; ctx.lineWidth = 3;
  roundRect(ctx, x, y, s, s, 10); ctx.stroke();
};

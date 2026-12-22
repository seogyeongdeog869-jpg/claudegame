'use strict';
/* =========================================================
   render: 월드 / 구조물 / 엔티티 / 조명 / 미니맵 / 큰 지도
   ========================================================= */
const cam = {x: 0, y: 0};
let shakeAmt = 0, shakeX = 0, shakeY = 0, hurtFlash = 0, muzzleT = 0;
const flashes = [];
function shake(a){ shakeAmt = Math.min(8, shakeAmt + a); }
function shakeAt(x, y, a){ if (G.me && dist(x, y, G.me.x, G.me.y) < 300) shake(a); }

function drawRot(img, x, y, ang, sc){
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang); if (sc && sc !== 1) ctx.scale(sc, sc);
  ctx.drawImage(img, -(img.width >> 1), -(img.height >> 1)); ctx.restore();
}
function shadow(x, y, r){ ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(Math.round(x) + 1, Math.round(y) + 2, r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
function bar(x, y, w, f, col){ ctx.fillStyle = '#000'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, 2); ctx.fillStyle = col; ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w * clamp(f, 0, 1)), 2); }

function drawStruct(s){
  const X = s.x * TS, Y = s.y * TS, P = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
  switch (s.k){
    case 'wood':
      P('#3a2410', 0, 0, 16, 16); for (let y = 0; y < 16; y += 4){ P('#8a6034', 0, y, 16, 3); P('#a07040', 1, y, 12, 1); P('#c0c0c0', 2, y + 1, 1, 1); P('#c0c0c0', 13, y + 1, 1, 1); } break;
    case 'stone':
      P('#4a4844', 0, 0, 16, 16); for (let y = 0; y < 16; y += 5){ const o = (y / 5) % 2 ? 4 : 0; for (let x = -o; x < 16; x += 8) P('#8a8680', x + 1, y + 1, 6, 3); } P('#a8a49c', 0, 0, 16, 1); break;
    case 'metal':
      P('#3a4450', 0, 0, 16, 16); P('#6a7a8a', 1, 1, 14, 14); P('#4a5a6a', 1, 7, 14, 2); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P('#b0c0d0', x, y, 1, 1); break;
    case 'door':
      P('#2a1a0a', 0, 0, 16, 16); P('#9a6a3a', 2, 1, 12, 14); P('#7a5028', 7, 1, 2, 14); P('#d8b44a', 11, 8, 2, 2); break;
    case 'bench':
      P('rgba(0,0,0,.35)', 2, 3, 14, 13); P('#5a3a1a', 1, 2, 14, 11); P('#8a6034', 1, 2, 14, 3); P('#9a9a9a', 3, 6, 4, 2); P('#c03a2a', 9, 6, 3, 3); P('#4a2a10', 2, 13, 2, 3); P('#4a2a10', 12, 13, 2, 3); break;
    case 'chest':
      P('rgba(0,0,0,.35)', 2, 4, 14, 12); P('#4a2a10', 1, 3, 14, 11); P('#9a6a3a', 2, 4, 12, 9); P('#4a2a10', 2, 7, 12, 1); P('#d8b44a', 7, 6, 2, 3); break;
    case 'bed':
      P('rgba(0,0,0,.3)', 3, 1, 12, 15); P('#5a3a1a', 2, 0, 12, 16); P('#d8d0c0', 3, 1, 10, 4); P('#6a3a5a', 3, 5, 10, 10); P('#8a5a7a', 3, 5, 10, 2); break;
    case 'fire': {
      P('#3a2a1a', 3, 9, 10, 2); P('#5a3a1a', 7, 6, 2, 7); for (const [x, y] of [[2, 10], [12, 10], [7, 13], [4, 5], [11, 5]]) P('#6a6a64', x, y, 2, 2);
      for (let k = 0; k < 6; k++){ const h = rand(2, 7); ctx.fillStyle = k < 2 ? '#ffe070' : k < 4 ? '#ff9a30' : '#e04a20'; ctx.fillRect(X + 4 + (Math.random() * 8 | 0), Y + 10 - h, 1 + (Math.random() * 2 | 0), h); }
      if (Math.random() < 0.1) G.parts.push({x: X + 8, y: Y + 4, vx: rand(-5, 5), vy: rand(-25, -10), life: 0.6, col: '#ffb040', sz: 1, drag: 1});
      break; }
    case 'farm': {
      P('#4e3a22', 0, 0, 16, 16); for (let y = 2; y < 16; y += 5) P('#3a2a16', 1, y, 14, 2);
      const g = s.data.g || 0, h = Math.round(1 + g * 5), col = g >= 1 ? '#c8a830' : '#5a9a2a';
      for (let y = 1; y < 16; y += 5) for (let x = 2; x < 15; x += 4){ P(col, x, y + 2 - h + 2, 1, h); if (g >= 1) P('#e05030', x, y + 1, 1, 1); }
      break; }
    case 'rain':
      P('rgba(0,0,0,.3)', 3, 3, 13, 13); P('#3a3a3a', 2, 2, 12, 12); P('#5a7a9a', 3, 3, 10, 10);
      P('#8ac0e0', 3, 13 - Math.round(Math.min(5, s.data.w || 0) * 2), 10, Math.round(Math.min(5, s.data.w || 0) * 2)); break;
    case 'ammo': {
      const on = (s.data.s || 0) > 0, o = s.data.o || {}, tot = (o.bullet || 0) + (o.shell || 0) + (o.rifle || 0);
      P('rgba(0,0,0,.3)', 3, 3, 13, 13); P('#3c3a34', 1, 2, 14, 12); P('#5a5648', 2, 3, 12, 5); P('#24221e', 3, 9, 10, 4);
      P(on ? (Math.floor(G.time * 4) % 2 ? '#ffd040' : '#c08020') : '#553', 12, 4, 2, 2);
      for (let i = 0; i < Math.min(5, Math.ceil(tot / 20)); i++) P('#d8b040', 4 + i * 2, 10, 1, 2);
      break; }
    case 'spike':
      for (let y = 2; y < 16; y += 4) for (let x = 2; x < 16; x += 4){ P('#5a4a3a', x, y + 1, 2, 2); P('#c0c0c0', x, y, 1, 1); } break;
    case 'lamp':
      P('rgba(0,0,0,.3)', 6, 6, 8, 8); P('#3a3a3a', 6, 4, 4, 10); P('#ffe8a0', 5, 2, 6, 4); P('#fff', 7, 3, 2, 1); break;
    case 'turret': case 'fturret': {
      P('rgba(0,0,0,.35)', 2, 3, 14, 13); P('#3a3a3a', 2, 2, 12, 12); P(s.k === 'turret' ? '#5a6a4a' : '#7a3a2a', 3, 3, 10, 10);
      ctx.save(); ctx.translate(X + 8, Y + 8); ctx.rotate(s.data.a || 0); ctx.fillStyle = '#222'; ctx.fillRect(0, -1, s.k === 'turret' ? 9 : 7, 3); if (s.k === 'fturret'){ ctx.fillStyle = '#c06020'; ctx.fillRect(6, -2, 2, 5); } ctx.restore();
      P('#888', 6, 6, 4, 4);
      if (!(s.data.ammo > 0) && (G.time * 2 | 0) % 2) P('#e03a2a', 12, 1, 3, 3);
      break; }
  }
  if (s.hp < s.max) bar(X + 8, Y - 3, 14, s.hp / s.max, '#c9a46a');
}

function render(){
  const p = G.me;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  const cx = Math.round(cam.x + shakeX), cy = Math.round(cam.y + shakeY);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH);
  // 청크
  const c0x = Math.floor(cx / (CH * TS)), c1x = Math.floor((cx + VW) / (CH * TS)), c0y = Math.floor(cy / (CH * TS)), c1y = Math.floor((cy + VH) / (CH * TS));
  for (let ccy = c0y; ccy <= c1y; ccy++) for (let ccx = c0x; ccx <= c1x; ccx++){
    const ch = getChunk(ccx, ccy), img = chunkCanvas(ch);
    ctx.drawImage(img, ccx * CH * TS - cx, ccy * CH * TS - cy);
  }
  ctx.translate(-cx, -cy);
  const vis = (x, y, m) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m;
  // 물 반짝임
  const tx0 = Math.floor(cx / TS), ty0 = Math.floor(cy / TS), tx1 = Math.ceil((cx + VW) / TS), ty1 = Math.ceil((cy + VH) / TS);
  ctx.fillStyle = 'rgba(160,210,230,0.35)';
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++){
    if (getTile(x, y) !== WATER) continue;
    const ph = (G.time * 0.6 + hash(x, y, 3) * 10) % 4;
    if (ph < 1) ctx.fillRect(x * TS + (hash(x, y, 4) * 12 | 0) + (ph * 3 | 0), y * TS + (hash(x, y, 5) * 14 | 0), 2, 1);
  }
  // 구조물
  for (const s of G.structs.values()) if (vis(s.x * TS + 8, s.y * TS + 8, 20)) drawStruct(s);
  // 상자
  for (const c of cratesNear(cx + VW / 2, cy + VH / 2, Math.max(VW, VH) / 2 + 20)){
    const o = G.opened.has(c.id), sp = c.kind === 'supply' ? (o ? SPR.supplyO : SPR.supply) : c.kind === 'mil' || c.kind === 'police' ? (o ? SPR.milO : SPR.mil) : c.kind === 'med' ? (o ? SPR.medO : SPR.med) : (o ? SPR.crateO : SPR.crate);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(c.x - 5, c.y - 4, 13, 12); ctx.drawImage(sp, c.x - 6, c.y - 6);
    if (c.kind === 'supply' && !o && Math.random() < 0.3) G.parts.push({x: c.x + rand(-2, 2), y: c.y - 6, vx: rand(-6, 6), vy: rand(-22, -12), life: rand(0.8, 1.4), col: 'rgba(230,80,60,0.5)', sz: 2, drag: 0.5});
  }
  // 아이템
  for (const it of G.items){
    if (!vis(it.x, it.y, 12)) continue;
    const img = SPR['i_' + it.type] || SPR.i_bag, bob = Math.round(Math.sin(G.time * 3 + it.bob) * 1);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(it.x - 3, it.y + 3, 7, 2);
    ctx.drawImage(img, Math.round(it.x - img.width / 2), Math.round(it.y - img.height / 2) + bob);
    if (((G.time * 2 + it.bob) % 2) < 0.15){ ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 3, it.y - 4 + bob, 1, 1); }
  }
  // 좀비
  for (const z of G.zombies){
    if (!vis(z.x, z.y, 20)) continue;
    const sc = ZDEF[z.type].scale;
    shadow(z.x, z.y, z.r);
    drawRot(z.flash > 0 ? SPR['zw_' + z.type] : SPR['z_' + z.type], z.x, z.y, z.ang + Math.sin(z.step) * 0.12, sc);
    const f = z.hpf != null ? z.hpf : z.hp / z.max;
    if (f < 0.999) bar(z.x, z.y - z.r - 6, 12, f, '#c03a2b');
  }
  // 플레이어들
  for (const q of G.players.values()){
    if (q.dead) continue;
    if (!vis(q.x, q.y, 20)) continue;
    shadow(q.x, q.y, 5);
    const wi = q.weapon | 0, w = W[wi], wimg = SPR['w' + wi];
    ctx.save(); ctx.translate(Math.round(q.x), Math.round(q.y));
    let wa = q.ang || 0; if (w.melee && q === p && p.swing > 0) wa += (p.swing / 0.2 - 0.5) * 2.2; else if (w.melee) wa += 0.6;
    ctx.save(); ctx.rotate(wa); ctx.drawImage(wimg, w.melee ? 2 : 3, w.melee ? 1 : 2); ctx.restore();
    ctx.rotate((q.ang || 0) + (q.moving ? Math.sin(q.step) * 0.08 : 0));
    const img = (q === p && p.invT > 0 && (G.time * 20 | 0) % 2) ? SPR.playerW : SPR['p' + ((q.jacket | 0) % JACKETS.length)];
    ctx.drawImage(img, -5, -5); ctx.restore();
    if (q !== p){
      ctx.font = '6px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(q.name + ' Lv' + q.lvl, q.x + 1, q.y - 9);
      ctx.fillStyle = '#bfe8ff'; ctx.fillText(q.name + ' Lv' + q.lvl, q.x, q.y - 10); bar(q.x, q.y + 8, 12, q.hp / (q.mh || 100), '#7ad04a');
    }
  }
  if (p.dead){ ctx.fillStyle = 'rgba(120,0,0,.6)'; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); }
  // 재장전 / 수색 바
  if (p.reloadT > 0) bar(p.x, p.y + 9, 16, 1 - p.reloadT / wStat(p, p.weapon).reload, '#d8c84a');
  if (p.search) bar(p.search.x, p.search.y - 12, 20, p.search.t / p.search.need, '#7ad04a');
  // 건설 미리보기
  if (buildMode && !p.dead){
    const [bx, by] = buildTarget(); const ok = canPlaceAt(bx, by) && dist(p.x, p.y, bx * TS + 8, by * TS + 8) <= 3.6 * TS;
    ctx.strokeStyle = demolish ? '#e05040' : ok ? '#7ad04a' : '#e05040'; ctx.lineWidth = 1; ctx.strokeRect(bx * TS + 0.5, by * TS + 0.5, 15, 15);
    if (!demolish){ ctx.globalAlpha = 0.5; drawStruct({x: bx, y: by, k: buildSel, hp: 1, max: 1, data: {}}); ctx.globalAlpha = 1; }
  }
  // 총알
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1; ctx.beginPath();
  for (const b of G.bullets){ ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.012, b.y - b.vy * 0.012); }
  ctx.stroke();
  // 화염
  for (const f of G.flames){
    const t = 1 - f.life / f.max, r = 2 + t * 5;
    ctx.fillStyle = t < 0.3 ? 'rgba(255,240,150,.9)' : t < 0.6 ? 'rgba(255,150,40,.75)' : 'rgba(200,60,20,.5)';
    ctx.fillRect(Math.round(f.x - r / 2), Math.round(f.y - r / 2), Math.ceil(r), Math.ceil(r));
  }
  for (const q of G.parts){ ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.sz, q.sz); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // 조명
  const dark = darkness();
  if (dark > 0.01){
    lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, VW, VH);
    lctx.fillStyle = `rgba(4,6,20,${dark})`; lctx.fillRect(0, 0, VW, VH);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { if (x < -r || y < -r || x > VW + r || y > VH + r) return; const g = lctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = g; lctx.beginPath(); lctx.arc(x, y, r, 0, Math.PI * 2); lctx.fill(); };
    for (const q of G.players.values()){
      if (q.dead) continue;
      const sx = q.x - cx, sy = q.y - cy; hole(sx, sy, 34, 0.9);
      const fl = 160, g = lctx.createRadialGradient(sx, sy, 6, sx, sy, fl);
      g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.65, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.beginPath(); lctx.moveTo(sx, sy); lctx.arc(sx, sy, fl, (q.ang || 0) - 0.42, (q.ang || 0) + 0.42); lctx.closePath(); lctx.fill();
    }
    for (const s of G.structs.values()){
      if (s.k === 'fire') hole(s.x * TS + 8 - cx, s.y * TS + 8 - cy, 80 + Math.sin(G.time * 13 + s.x) * 4, 1);
      else if (s.k === 'lamp') hole(s.x * TS + 8 - cx, s.y * TS + 8 - cy, 115, 0.95);
      else if (ST[s.k].tur && s.data.ammo > 0) hole(s.x * TS + 8 - cx, s.y * TS + 8 - cy, 24, 0.6);
    }
    for (const c of G.dyn) if (!G.opened.has(c.id)) hole(c.x - cx, c.y - cy, 30, 0.7);
    for (const f of G.flames) hole(f.x - cx, f.y - cy, 22, 0.5);
    if (muzzleT > 0) hole(p.x - cx, p.y - cy, 80, 0.8);
    for (const f of flashes) hole(f.x - cx, f.y - cy, f.r, 1);
    ctx.drawImage(lcv, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of G.structs.values()) if (s.k === 'fire'){ const fx = s.x * TS + 8 - cx, fy = s.y * TS + 8 - cy; if (fx < -70 || fy < -70 || fx > VW + 70 || fy > VH + 70) continue;
      const gg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 60); gg.addColorStop(0, 'rgba(120,60,10,0.35)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gg; ctx.fillRect(fx - 60, fy - 60, 120, 120); }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (G.tod > 0.46 && G.tod < 0.62){ ctx.fillStyle = `rgba(255,110,40,${Math.sin((G.tod - 0.46) / 0.16 * Math.PI) * 0.16})`; ctx.fillRect(0, 0, VW, VH); }
  if (G.tod > 0.92){ ctx.fillStyle = `rgba(255,150,120,${Math.sin((G.tod - 0.92) / 0.08 * Math.PI) * 0.1})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.drawImage(vcv, 0, 0);
  if (hurtFlash > 0){ ctx.fillStyle = `rgba(160,0,0,${hurtFlash * 0.8})`; ctx.fillRect(0, 0, VW, VH); }
  if (p.dead){ ctx.fillStyle = 'rgba(60,0,0,.5)'; ctx.fillRect(0, 0, VW, VH); }
  else if (p.hp < maxHp(p) * 0.3){ ctx.fillStyle = `rgba(120,0,0,${(Math.sin(G.time * 5) * 0.5 + 0.5) * 0.18})`; ctx.fillRect(0, 0, VW, VH); }
  // 커서
  if (!touchMode && G.mode === 'play'){
    const mx = Math.round(mouse.x / SCALE), my = Math.round(mouse.y / SCALE);
    ctx.fillStyle = '#f0d890'; ctx.fillRect(mx - 4, my, 3, 1); ctx.fillRect(mx + 2, my, 3, 1); ctx.fillRect(mx, my - 4, 1, 3); ctx.fillRect(mx, my + 2, 1, 3);
  }
}

// ---------- 미니맵 / 큰 지도 ----------
const mmCv = $('mm'), mmCtx = mmCv.getContext('2d'), MM = 100, mmImg = mmCtx.createImageData(MM, MM);
function drawMinimap(){
  const p = G.me, ptx = Math.floor(p.x / TS), pty = Math.floor(p.y / TS);
  drawMapImage(mmImg, ptx, pty, MM); mmCtx.putImageData(mmImg, 0, 0);
  const o = (x, y) => [Math.floor(x / TS) - ptx + MM / 2, Math.floor(y / TS) - pty + MM / 2];
  mmCtx.fillStyle = '#e03a2a'; for (const z of G.zombies) if (dist(z.x, z.y, p.x, p.y) < 220){ const [x, y] = o(z.x, z.y); mmCtx.fillRect(x, y, 1, 1); }
  const blink = (G.time * 3 | 0) % 2;
  for (const c of G.dyn) if (!G.opened.has(c.id)){ let [x, y] = o(c.x, c.y); x = clamp(x, 1, MM - 2); y = clamp(y, 1, MM - 2); mmCtx.fillStyle = blink ? '#ffd860' : '#a08020'; mmCtx.fillRect(x - 1, y - 1, 3, 3); }
  if (p.spawn){ let [x, y] = o(p.spawn.x, p.spawn.y); x = clamp(x, 1, MM - 2); y = clamp(y, 1, MM - 2); mmCtx.fillStyle = '#7ad0ff'; mmCtx.fillRect(x - 1, y - 1, 3, 3); }
  for (const q of G.players.values()) if (q !== p && !q.dead){ let [x, y] = o(q.x, q.y); x = clamp(x, 1, MM - 2); y = clamp(y, 1, MM - 2); mmCtx.fillStyle = '#7ad04a'; mmCtx.fillRect(x - 1, y - 1, 2, 2); }
  mmCtx.fillStyle = '#fff'; mmCtx.fillRect(MM / 2 - 1, MM / 2 - 1, 2, 2);
}
const bigCv = $('bigmap'), bigCtx = bigCv.getContext('2d'), BIG = 260, bigImg = bigCtx.createImageData(BIG, BIG);
const POI_COL = {start:'#7ad0ff', shop:'#f0d890', hospital:'#ff6a6a', police:'#6a9aff', military:'#9aff6a', gas:'#ffaa40', farm:'#c8a870', cabin:'#c8a870', camp:'#c8a870', apart:'#d0c0a0', scrap:'#aaaaaa'};
function drawBigMap(){
  const p = G.me, ptx = Math.floor(p.x / TS), pty = Math.floor(p.y / TS);
  drawMapImage(bigImg, ptx, pty, BIG); bigCtx.putImageData(bigImg, 0, 0);
  const o = (tx, ty) => [tx - ptx + BIG / 2, ty - pty + BIG / 2];
  bigCtx.font = '7px sans-serif'; bigCtx.textAlign = 'center';
  for (const poi of G.pois.values()){
    const [x, y] = o(poi.x, poi.y); if (x < 0 || y < 0 || x > BIG || y > BIG) continue;
    const ch = chunks.get(chunkKey(poi.x >> 5, poi.y >> 5)); if (!ch || !ch.ex[(poi.y & 31) * CH + (poi.x & 31)]) continue;
    bigCtx.fillStyle = POI_COL[poi.kind] || '#fff'; bigCtx.fillRect(x - 2, y - 2, 4, 4);
    bigCtx.fillStyle = '#000'; bigCtx.fillText(POI_NAME[poi.kind], x + 1, y - 3); bigCtx.fillStyle = '#fff'; bigCtx.fillText(POI_NAME[poi.kind], x, y - 4);
  }
  for (const c of G.dyn) if (!G.opened.has(c.id)){ const [x, y] = o(Math.floor(c.x / TS), Math.floor(c.y / TS)); bigCtx.fillStyle = '#ffd860'; bigCtx.fillRect(clamp(x, 2, BIG - 3) - 2, clamp(y, 2, BIG - 3) - 2, 5, 5); }
  if (p.spawn){ const [x, y] = o(Math.floor(p.spawn.x / TS), Math.floor(p.spawn.y / TS)); bigCtx.fillStyle = '#7ad0ff'; bigCtx.fillRect(clamp(x, 2, BIG - 3) - 2, clamp(y, 2, BIG - 3) - 2, 4, 4); }
  for (const q of G.players.values()) if (q !== p){ const [x, y] = o(Math.floor(q.x / TS), Math.floor(q.y / TS)); bigCtx.fillStyle = '#7ad04a'; bigCtx.fillRect(clamp(x, 2, BIG - 3) - 1, clamp(y, 2, BIG - 3) - 1, 3, 3); }
  bigCtx.fillStyle = '#fff'; bigCtx.fillRect(BIG / 2 - 2, BIG / 2 - 2, 4, 4);
}

// HUD: DOM stat readouts, radar minimap, banners and screen effects.
import { $ , clamp } from './util.js';

export class HUD {
  constructor() {
    this.el = {
      score: $('score'), combo: $('combo'), wave: $('wave'), enemyCount: $('enemyCount'),
      shield: $('shieldBar').firstElementChild, hull: $('hullBar').firstElementChild,
      boostBar: $('boostBar'), boost: $('boostBar').firstElementChild,
      speed: $('speed'), alt: $('alt'), missiles: $('missiles'),
      throttle: $('throttleFill'),
      bossWrap: $('bossWrap'), bossBar: $('bossBar').firstElementChild,
      banner: $('banner'), bannerBig: $('bannerBig'), bannerSmall: $('bannerSmall'),
      vignette: $('vignette'), boostFx: $('boostFx'), hitmark: $('hitmark'),
    };
    this.radar = $('radar'); this.rctx = this.radar.getContext('2d');
    this._vig = 0; this._hit = 0;
  }

  update(g, player, dt) {
    const e = this.el;
    e.score.textContent = Math.floor(g.score).toLocaleString();
    e.combo.textContent = g.combo > 1 ? `x${g.combo} COMBO` : '';
    e.wave.textContent = g.wave;
    e.enemyCount.textContent = g.enemies.aliveCount - (g.enemies.bossActive ? 1 : 0);
    e.shield.style.width = player.shield + '%';
    e.hull.style.width = player.hull + '%';
    e.boost.style.width = player.boost + '%';
    e.boostBar.classList.toggle('low', player.boost < 20);
    e.speed.innerHTML = Math.round(player.speed * 3.6) + ' <small>km/h</small>';
    e.alt.innerHTML = Math.round(player.pos.y) + ' <small>m</small>';
    e.missiles.textContent = player.missiles;
    e.throttle.style.height = (player.throttle * 100) + '%';

    if (g.enemies.bossActive && !g.enemies.boss.dead) {
      e.bossWrap.classList.add('on');
      e.bossBar.style.width = clamp(g.enemies.boss.hp / g.enemies.boss.maxHp * 100, 0, 100) + '%';
    } else e.bossWrap.classList.remove('on');

    // vignette / boost fx
    if (this._vig > 0) { this._vig = Math.max(0, this._vig - dt * 2.4); e.vignette.style.opacity = this._vig; }
    e.boostFx.style.opacity = player.boosting ? 0.8 : 0;
    if (this._hit > 0) { this._hit = Math.max(0, this._hit - dt * 5); e.hitmark.style.opacity = this._hit; }

    this._radar(g, player);
  }

  damageFlash(amt = 0.7) { this._vig = clamp(amt, 0, 0.9); }
  hitMark() { this._hit = 1; }

  banner(big, small) {
    this.el.bannerBig.textContent = big;
    this.el.bannerSmall.textContent = small || '';
    this.el.banner.classList.remove('play'); void this.el.banner.offsetWidth;
    this.el.banner.classList.add('play');
  }

  _radar(g, player) {
    const ctx = this.rctx, W = 150, H = 150, cx = W / 2, cy = H / 2, R = 68, range = 1100;
    ctx.clearRect(0, 0, W, H);
    // frame
    ctx.strokeStyle = 'rgba(61,240,255,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(61,240,255,0.15)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();

    const f = player.forward();
    const heading = Math.atan2(f.x, -f.z);   // 0 = north(-z)
    const cos = Math.cos(-heading), sin = Math.sin(-heading);
    const plot = (obj, color, size) => {
      const dx = obj.x - player.pos.x, dz = obj.z - player.pos.z;
      let rx = dx * cos - dz * sin;
      let rz = dx * sin + dz * cos;
      let px = rx / range * R, py = rz / range * R;
      const dd = Math.hypot(px, py);
      if (dd > R) { px = px / dd * R; py = py / dd * R; }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(cx + px, cy + py, size, 0, Math.PI * 2); ctx.fill();
    };
    for (const g2 of g.pickups.rings) plot(g2.position, 'rgba(61,240,255,0.7)', 1.6);
    for (const o of g.pickups.orbs) plot(o.position, 'rgba(255,200,80,0.8)', 1.4);
    for (const en of g.enemies.list) if (!en.dead) plot(en.pos, en.isBoss ? '#ff3d7f' : '#ff5a6a', en.isBoss ? 3.5 : 2.2);
    // player
    ctx.fillStyle = '#eaffff';
    ctx.save(); ctx.translate(cx, cy);
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3.5, 4); ctx.lineTo(0, 1.5); ctx.lineTo(-3.5, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

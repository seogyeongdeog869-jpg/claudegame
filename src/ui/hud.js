// ============================================================
//  hud.js — 화면 UI (체력/주력, 재화, 미니맵, 데미지, 보스 체력바, 상호작용)
// ============================================================
JJK.HUD = class {
  constructor() {
    this.hpFill = document.getElementById('hp-fill');
    this.ceFill = document.getElementById('ce-fill');
    this.hpLabel = document.getElementById('hp-label');
    this.ceLabel = document.getElementById('ce-label');
    this.gradeLine = document.getElementById('grade-line');
    this.currencyEl = document.getElementById('currency');
    this.noticeEl = document.getElementById('notice');
    this.vignetteEl = document.getElementById('vignette');
    this.hudEl = document.getElementById('hud');
    this.interactEl = document.getElementById('interact-prompt');
    this.bossBar = document.getElementById('boss-bar');
    this.bossName = document.getElementById('boss-name');
    this.bossFill = document.getElementById('boss-fill');
    this.minimap = document.getElementById('minimap');
    this.mctx = this.minimap.getContext('2d');

    this.damageNumbers = [];
    this.noticeTimer = 0;
    this.vignetteAlpha = 0;
  }

  update(dt, game) {
    const p = game.player;

    this.hpFill.style.transform = 'scaleX(' + (p.hp / p.maxHp) + ')';
    this.ceFill.style.transform = 'scaleX(' + (p.ce / p.maxCe) + ')';
    this.hpLabel.textContent = 'HP ' + Math.ceil(p.hp) + ' / ' + p.maxHp;
    this.ceLabel.textContent = '주력 ' + Math.floor(p.ce) + ' / ' + p.maxCe;
    this.gradeLine.textContent = this._rankTitle(p.kills) + ' | 제령 ' + p.kills;
    this.currencyEl.textContent = '◈ 주력 결정 ' + game.progress.crystals;

    // 상호작용 프롬프트
    if (game._nearNpc) {
      this.interactEl.style.opacity = 1;
      this.interactEl.innerHTML = '<b>[F]</b> ' + game._nearNpc.name;
    } else {
      this.interactEl.style.opacity = 0;
    }

    // 보스 체력바
    const boss = game.bosses.activeBoss;
    if (boss && boss.state === 'active') {
      this.bossBar.style.opacity = 1;
      this.bossName.textContent = boss.name + ' — ' + boss.def.title;
      this.bossFill.style.transform = 'scaleX(' + Math.max(0, boss.hp / boss.maxHp) + ')';
    } else {
      this.bossBar.style.opacity = 0;
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeEl.style.opacity = 0;
    }
    if (this.vignetteAlpha > 0) {
      this.vignetteAlpha = Math.max(0, this.vignetteAlpha - dt * 2);
      this.vignetteEl.style.opacity = this.vignetteAlpha;
    }

    this._updateDamageNumbers(dt, game.camera);
    this._drawMinimap(game);
  }

  _rankTitle(kills) {
    const ranks = JJK.CONFIG.RANKS;
    let title = ranks[0].title;
    for (const r of ranks) if (kills >= r.kills) title = r.title;
    return title;
  }

  spawnDamageNumber(worldPos, amount, isBlackFlash) {
    const el = document.createElement('div');
    el.className = 'dmg-num' + (isBlackFlash ? ' black-flash' : '');
    el.textContent = isBlackFlash ? amount + '!!' : amount;
    this.hudEl.appendChild(el);
    this.damageNumbers.push({ el: el, worldPos: worldPos.clone(), life: 0.9 });
  }

  _updateDamageNumbers(dt, camera) {
    const v = new THREE.Vector3();
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.life -= dt;
      if (d.life <= 0) { d.el.remove(); this.damageNumbers.splice(i, 1); continue; }
      d.worldPos.y += dt * 2;
      v.copy(d.worldPos).project(camera);
      if (v.z > 1) { d.el.style.display = 'none'; continue; }
      d.el.style.display = '';
      d.el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      d.el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      d.el.style.opacity = Math.min(1, d.life / 0.3);
    }
  }

  showNotice(text) {
    this.noticeEl.textContent = text;
    this.noticeEl.style.opacity = 1;
    this.noticeTimer = 1.8;
  }

  flashDamage() {
    this.vignetteAlpha = 1;
    this.vignetteEl.style.opacity = 1;
  }

  _drawMinimap(game) {
    const ctx = this.mctx;
    const S = this.minimap.width;
    const half = S / 2;
    const range = 90;
    const yaw = game.cameraCtl.yaw;

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(10, 20, 12, 0.75)';
    ctx.fillRect(0, 0, S, S);

    const px = game.player.position.x, pz = game.player.position.z;
    const toMap = (wx, wz) => {
      const dx = wx - px, dz = wz - pz;
      const rx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const rz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      return { x: half - rx / range * half, y: half - rz / range * half };
    };
    const clampEdge = (m, margin) => {
      const od = Math.hypot(m.x - half, m.y - half);
      if (od > half - margin) { const t = (half - margin) / od; m.x = half + (m.x - half) * t; m.y = half + (m.y - half) * t; m.edge = true; }
      return m;
    };

    // 보스 아레나 (다이아몬드, 격파 시 회색)
    for (const b of JJK.BOSSES) {
      const m = clampEdge(toMap(b.arena.x, b.arena.z), 9);
      const defeated = game.progress.isBossDefeated(b.id);
      ctx.fillStyle = defeated ? '#777' : ('#' + b.accent.toString(16).padStart(6, '0'));
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(Math.PI / 4);
      const s = m.edge ? 3.5 : 4.5;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }

    // 활성 보스 (크고 붉은 표식)
    const boss = game.bosses.activeBoss;
    if (boss && boss.state === 'active') {
      const m = toMap(boss.position.x, boss.position.z);
      ctx.fillStyle = '#ff2222';
      ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    // 저주
    for (const c of game.curses.curses) {
      if (c.state === 'dead') continue;
      const m = toMap(c.position.x, c.position.z);
      ctx.fillStyle = '#ff6644';
      ctx.beginPath(); ctx.arc(m.x, m.y, 2 + c.gradeIndex, 0, Math.PI * 2); ctx.fill();
    }

    // 마을(원점) — 집 모양 노란 표식
    const home = clampEdge(toMap(0, 0), 8);
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath(); ctx.arc(home.x, home.y, 3.5, 0, Math.PI * 2); ctx.fill();

    // 플레이어 (중앙, 시선=위)
    ctx.fillStyle = '#66ccff';
    ctx.beginPath();
    ctx.moveTo(half, half - 6); ctx.lineTo(half - 4, half + 4); ctx.lineTo(half + 4, half + 4);
    ctx.closePath(); ctx.fill();

    ctx.restore();
  }
};

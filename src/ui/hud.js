// ============================================================
//  hud.js — 화면 UI (체력/주력 바, 미니맵, 데미지 숫자, 알림)
//  DOM 기반이라 CSS(index.html)만 고쳐도 모양을 바꿀 수 있다.
// ============================================================
JJK.HUD = class {
  constructor() {
    this.hpFill = document.getElementById('hp-fill');
    this.ceFill = document.getElementById('ce-fill');
    this.hpLabel = document.getElementById('hp-label');
    this.ceLabel = document.getElementById('ce-label');
    this.gradeLine = document.getElementById('grade-line');
    this.noticeEl = document.getElementById('notice');
    this.vignetteEl = document.getElementById('vignette');
    this.hudEl = document.getElementById('hud');
    this.minimap = document.getElementById('minimap');
    this.mctx = this.minimap.getContext('2d');

    this.damageNumbers = []; // { el, worldPos, life }
    this.noticeTimer = 0;
    this.vignetteAlpha = 0;
  }

  update(dt, game) {
    const p = game.player;

    // ----- 바 & 텍스트 -----
    this.hpFill.style.transform = 'scaleX(' + (p.hp / p.maxHp) + ')';
    this.ceFill.style.transform = 'scaleX(' + (p.ce / p.maxCe) + ')';
    this.hpLabel.textContent = 'HP ' + Math.ceil(p.hp) + ' / ' + p.maxHp;
    this.ceLabel.textContent = '주력 ' + Math.floor(p.ce) + ' / ' + p.maxCe;
    this.gradeLine.textContent = this._rankTitle(p.kills) + ' | 제령 ' + p.kills;

    // ----- 알림 페이드 -----
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeEl.style.opacity = 0;
    }

    // ----- 피격 비네트 감쇠 -----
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

  // ----- 데미지 숫자: 월드 좌표를 화면에 투영해 띄운다 -----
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
      if (d.life <= 0) {
        d.el.remove();
        this.damageNumbers.splice(i, 1);
        continue;
      }
      d.worldPos.y += dt * 2; // 떠오른다
      v.copy(d.worldPos).project(camera);
      if (v.z > 1) { d.el.style.display = 'none'; continue; } // 카메라 뒤
      d.el.style.display = '';
      d.el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      d.el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      d.el.style.opacity = Math.min(1, d.life / 0.3);
    }
  }

  showNotice(text) {
    this.noticeEl.textContent = text;
    this.noticeEl.style.opacity = 1;
    this.noticeTimer = 1.6;
  }

  flashDamage() {
    this.vignetteAlpha = 1;
    this.vignetteEl.style.opacity = 1;
  }

  // ----- 미니맵: 플레이어 중심, 위쪽 = 바라보는 방향 -----
  _drawMinimap(game) {
    const ctx = this.mctx;
    const S = this.minimap.width;
    const half = S / 2;
    const range = 80; // 미니맵이 보여주는 반경 (미터)
    const yaw = game.cameraCtl.yaw;

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(10, 20, 12, 0.75)';
    ctx.fillRect(0, 0, S, S);

    // 월드 → 미니맵 좌표 (카메라 방향이 위가 되도록 회전)
    const px = game.player.position.x, pz = game.player.position.z;
    const toMap = (wx, wz) => {
      const dx = wx - px, dz = wz - pz;
      const rx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const rz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      return { x: half - rx / range * half, y: half - rz / range * half };
    };

    // 저주 (빨간 점, 등급이 높을수록 크다)
    for (const c of game.curses.curses) {
      if (c.state === 'dead') continue;
      const m = toMap(c.position.x, c.position.z);
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 2 + c.gradeIndex, 0, Math.PI * 2);
      ctx.fill();
    }

    // 플레이어 (중앙 화살표, 항상 위를 향함 = 시선 방향)
    ctx.fillStyle = '#66ccff';
    ctx.beginPath();
    ctx.moveTo(half, half - 6);
    ctx.lineTo(half - 4, half + 4);
    ctx.lineTo(half + 4, half + 4);
    ctx.closePath();
    ctx.fill();

    // 원점(스폰 지점) 방향 표시
    const o = toMap(0, 0);
    const od = Math.hypot(o.x - half, o.y - half);
    if (od > half - 8) { // 범위 밖이면 가장자리에 고정
      const t = (half - 8) / od;
      o.x = half + (o.x - half) * t;
      o.y = half + (o.y - half) * t;
    }
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
};

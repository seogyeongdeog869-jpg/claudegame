// ============================================================
//  hud.js — 화면 UI
//  체력/주력/숙련도, 재화, 스킬바(1·2·3·Q·R), 미니맵, 보스바, 데미지 숫자
// ============================================================
JJK.HUD = class {
  constructor() {
    this.hpFill = document.getElementById('hp-fill');
    this.ceFill = document.getElementById('ce-fill');
    this.hpLabel = document.getElementById('hp-label');
    this.ceLabel = document.getElementById('ce-label');
    this.gradeLine = document.getElementById('grade-line');
    this.masteryFill = document.getElementById('mastery-fill');
    this.masteryLabel = document.getElementById('mastery-label');
    this.currencyEl = document.getElementById('currency');
    this.noticeEl = document.getElementById('notice');
    this.vignetteEl = document.getElementById('vignette');
    this.hudEl = document.getElementById('hud');
    this.interactEl = document.getElementById('interact-prompt');
    this.bossBar = document.getElementById('boss-bar');
    this.bossName = document.getElementById('boss-name');
    this.bossFill = document.getElementById('boss-fill');
    this.skillBarEl = document.getElementById('skill-bar');
    this.minimap = document.getElementById('minimap');
    this.mctx = this.minimap.getContext('2d');

    this.damageNumbers = [];
    this.noticeTimer = 0;
    this.vignetteAlpha = 0;
    this.slots = []; // 스킬바 DOM 참조
  }

  // ----- 스킬바 구성 (캐릭터/숙련도 변경 시 재생성) -----
  buildSkillBar(game) {
    const char = game.player.charDef;
    const prog = game.progress;
    this.skillBarEl.innerHTML = '';
    this.slots = [];

    const mkSlot = (keyLabel, name, locked, lockText) => {
      const el = document.createElement('div');
      el.className = 'skill-slot' + (locked ? ' locked' : '');
      el.innerHTML =
        '<div class="ss-cd"></div>' +
        '<div class="ss-key">' + keyLabel + '</div>' +
        '<div class="ss-name">' + name + '</div>' +
        (locked ? '<div class="ss-lock">' + lockText + '</div>' : '');
      this.skillBarEl.appendChild(el);
      return { el: el, cd: el.querySelector('.ss-cd'), locked: locked };
    };

    // 스킬 1~3
    const needLv = [JJK.UNLOCK_LV.s1, JJK.UNLOCK_LV.s2, JJK.UNLOCK_LV.s3];
    for (let i = 0; i < 3; i++) {
      const sk = char.skills[i];
      const unlocked = prog.skillUnlocked(char.id, i);
      this.slots.push(mkSlot(String(i + 1), sk ? sk.name.replace(/[「」]/g, '') : '-', !unlocked, 'Lv.' + needLv[i]));
    }
    // Q: 영역전개
    const dUnlocked = prog.domainUnlocked(char.id);
    this.slots.push(mkSlot('Q', char.domain.name.split('(')[0], !dUnlocked, 'Lv.' + JJK.UNLOCK_LV.domain));
    // R: 반전술식
    this.slots.push(mkSlot('R', '반전술식', !prog.reverseUnlocked, '비전서'));
  }

  update(dt, game) {
    const p = game.player;
    const prog = game.progress;

    this.hpFill.style.transform = 'scaleX(' + (p.hp / p.maxHp) + ')';
    this.ceFill.style.transform = 'scaleX(' + (p.ce / p.maxCe) + ')';
    this.hpLabel.textContent = 'HP ' + Math.ceil(p.hp) + ' / ' + p.maxHp;
    this.ceLabel.textContent = '주력 ' + Math.floor(p.ce) + ' / ' + p.maxCe;

    // 숙련도
    const xp = prog.masteryXp(prog.equippedChar);
    const lv = JJK.masteryLevel(xp);
    this.masteryFill.style.transform = 'scaleX(' + JJK.masteryProgress(xp) + ')';
    this.masteryLabel.textContent = '숙련도 Lv.' + lv + (lv >= 8 ? ' (MAX)' : '');
    this.gradeLine.textContent = this._rankTitle(p.kills) + ' | 제령 ' + p.kills;
    this.currencyEl.textContent = '◈ 주력 결정 ' + prog.crystals;

    // 스킬바 상태 (쿨타임/주력 부족 표시)
    const char = p.charDef;
    for (let i = 0; i < 3; i++) {
      const slot = this.slots[i];
      if (!slot || slot.locked) continue;
      const sk = char.skills[i];
      const cd = Math.max(0, game.techniques.cooldowns[i]);
      slot.cd.style.transform = 'scaleY(' + (cd > 0 ? cd / sk.cd : 0) + ')';
      slot.el.classList.toggle('noce', p.ce < sk.cost);
    }
    const qSlot = this.slots[3];
    if (qSlot && !qSlot.locked) {
      qSlot.el.classList.toggle('active', game.techniques.domainActive);
      qSlot.el.classList.toggle('noce', !game.techniques.domainActive && p.ce < JJK.CONFIG.TECHNIQUES.DOMAIN.COST);
    }

    // 상호작용/보스/알림/비네트
    if (game._nearNpc) {
      this.interactEl.style.opacity = 1;
      this.interactEl.innerHTML = '<b>[F]</b> ' + game._nearNpc.name;
    } else this.interactEl.style.opacity = 0;

    const boss = game.bosses.activeBoss;
    if (boss && boss.state === 'active') {
      this.bossBar.style.opacity = 1;
      this.bossName.textContent = boss.name + ' — ' + boss.def.title;
      this.bossFill.style.transform = 'scaleX(' + Math.max(0, boss.hp / boss.maxHp) + ')';
    } else this.bossBar.style.opacity = 0;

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
    this.noticeTimer = 2.0;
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

    for (const b of JJK.BOSSES) {
      const m = clampEdge(toMap(b.arena.x, b.arena.z), 9);
      const defeated = game.progress.isBossDefeated(b.id);
      ctx.fillStyle = defeated ? '#777' : ('#' + b.accent.toString(16).padStart(6, '0'));
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(Math.PI / 4);
      const s = m.edge ? 3.5 : 4.5;
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }

    const boss = game.bosses.activeBoss;
    if (boss && boss.state === 'active') {
      const m = toMap(boss.position.x, boss.position.z);
      ctx.fillStyle = '#ff2222';
      ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    for (const c of game.curses.curses) {
      if (c.state === 'dead') continue;
      const m = toMap(c.position.x, c.position.z);
      ctx.fillStyle = '#ff6644';
      ctx.beginPath(); ctx.arc(m.x, m.y, 2 + c.gradeIndex, 0, Math.PI * 2); ctx.fill();
    }

    // 장비 드랍 (반짝이는 점)
    for (const d of game.loot.drops) {
      const m = toMap(d.mesh.position.x, d.mesh.position.z);
      ctx.fillStyle = '#' + game.loot.RARITY_COLOR[d.item.rarity].toString(16).padStart(6, '0');
      ctx.fillRect(m.x - 2, m.y - 2, 4, 4);
    }

    const home = clampEdge(toMap(0, 0), 8);
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath(); ctx.arc(home.x, home.y, 3.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#66ccff';
    ctx.beginPath();
    ctx.moveTo(half, half - 6); ctx.lineTo(half - 4, half + 4); ctx.lineTo(half + 4, half + 4);
    ctx.closePath(); ctx.fill();

    ctx.restore();
  }
};

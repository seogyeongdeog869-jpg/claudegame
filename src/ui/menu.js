// ============================================================
//  ui/menu.js — 대화 / 가챠(계약·술식) / 인벤토리 UI
//  메뉴가 열리면 포인터 락을 풀어 커서로 조작하고 게임은 일시정지된다.
//  닫으면 다시 포인터 락을 요청해 플레이로 복귀한다.
// ============================================================
JJK.Menu = class {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('menu-root');
    this.mode = null;         // null | 'dialogue' | 'gacha' | 'inventory'
    this.revealEl = null;

    // Esc: 리빌 스킵 → 메뉴 닫기
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.isOpen()) {
        e.preventDefault();
        if (this.revealEl) this._clearReveal();
        else this.close();
      }
    });
  }

  isOpen() { return this.mode !== null; }

  _show(html) {
    this.root.innerHTML = '<div class="menu-card">' + html + '</div>';
    this.root.classList.add('show');
  }

  _open(mode) {
    const first = !this.isOpen();
    this.mode = mode;
    if (first && this.game.input.pointerLocked) document.exitPointerLock();
  }

  close() {
    this.mode = null;
    this.revealEl = null;
    this.root.classList.remove('show');
    this.root.innerHTML = '';
    this.game.input.requestLock();
  }

  _crystalBar() {
    return '<div class="crystal-tag">주력 결정 <b>' + this.game.progress.crystals + '</b></div>';
  }

  // ============================================================
  //  대화
  // ============================================================
  openDialogue(npc) {
    this._open('dialogue');
    const lines = npc.def.lines.map((l) => '<p>' + l + '</p>').join('');
    let actionBtn = '';
    if (npc.action === 'gacha_char') actionBtn = '<button class="mbtn primary" data-act="gacha_char">계약 뽑기 열기</button>';
    else if (npc.action === 'gacha_skill') actionBtn = '<button class="mbtn primary" data-act="gacha_skill">술식 뽑기 열기</button>';
    else if (npc.action === 'inventory') actionBtn = '<button class="mbtn primary" data-act="inventory">동료·술식 관리</button>';

    this._show(
      '<div class="dlg-name">' + npc.name + '</div>' +
      '<div class="dlg-body">' + lines + '</div>' +
      '<div class="menu-actions">' + actionBtn +
      '<button class="mbtn" data-act="close">닫기</button></div>'
    );

    this.root.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = () => {
        const a = b.getAttribute('data-act');
        if (a === 'close') this.close();
        else if (a === 'gacha_char') this.openGacha('char');
        else if (a === 'gacha_skill') this.openGacha('skill');
        else if (a === 'inventory') this.openInventory();
      };
    });
  }

  // ============================================================
  //  가챠 (계약 / 술식)
  // ============================================================
  openGacha(banner) {
    this._open('gacha');
    const isChar = banner === 'char';
    const g = this.game.gacha;
    const rates = '특급 ' + (g.RATES[5] * 100) + '% · 준특급 ' + (g.RATES[4] * 100) + '% · 하급 ' + (g.RATES[3] * 100) + '%';

    this._show(
      '<div class="menu-head">' +
        '<div class="tabs">' +
          '<button class="tab ' + (isChar ? 'on' : '') + '" data-banner="char">동료 계약</button>' +
          '<button class="tab ' + (!isChar ? 'on' : '') + '" data-banner="skill">술식 뽑기</button>' +
        '</div>' + this._crystalBar() +
      '</div>' +
      '<div class="gacha-banner">' +
        '<div class="gb-title">' + (isChar ? '주술사 계약' : '술식 습득') + '</div>' +
        '<div class="gb-sub">' + (isChar ? '새로운 동료와 계약해 전투에 투입하세요.' : '익히면 영구히 강해지는 패시브 술식.') + '</div>' +
        '<div class="gb-rates">' + rates + '</div>' +
      '</div>' +
      '<div class="menu-actions">' +
        '<button class="mbtn" data-pull="1">1회 · ' + g.COST_SINGLE + '</button>' +
        '<button class="mbtn primary" data-pull="10">10연 · ' + g.COST_MULTI + '</button>' +
        '<button class="mbtn" data-act="inv">보유 목록</button>' +
        '<button class="mbtn" data-act="close">닫기</button>' +
      '</div>' +
      '<div class="gacha-hint" id="gacha-hint"></div>'
    );

    this.root.querySelectorAll('[data-banner]').forEach((t) => {
      t.onclick = () => this.openGacha(t.getAttribute('data-banner'));
    });
    this.root.querySelectorAll('[data-pull]').forEach((b) => {
      b.onclick = () => this._doPull(banner, parseInt(b.getAttribute('data-pull'), 10));
    });
    this.root.querySelector('[data-act="inv"]').onclick = () => this.openInventory();
    this.root.querySelector('[data-act="close"]').onclick = () => this.close();
  }

  _doPull(banner, count) {
    const res = this.game.gacha.pull(banner, count);
    if (!res.ok) {
      const hint = document.getElementById('gacha-hint');
      if (hint) hint.textContent = res.reason;
      return;
    }
    this.game.applyLoadout(false); // 스킬 획득 등 반영
    this._showReveal(res.results, banner);
  }

  _showReveal(results, banner) {
    const cards = results.map((r, i) => {
      const rar = JJK.RARITY[r.rarity];
      const color = banner === 'char'
        ? '#' + (r.item.colors.aura).toString(16).padStart(6, '0')
        : '#' + (r.item.icon).toString(16).padStart(6, '0');
      let sub;
      if (banner === 'char') sub = r.isNew ? 'NEW' : ('중복 +' + r.refund);
      else sub = r.maxed ? ('MAX +' + r.refund) : (r.isNew ? 'NEW' : ('Lv.' + r.level));
      return '<div class="gacha-card r' + r.rarity + '" style="animation-delay:' + (i * 0.12) + 's">' +
        '<div class="gc-glow" style="box-shadow:0 0 24px ' + rar.glow + '"></div>' +
        '<div class="gc-icon" style="background:' + color + '"></div>' +
        '<div class="gc-tag" style="color:' + rar.color + '">' + rar.tag + '</div>' +
        '<div class="gc-name">' + r.item.name + '</div>' +
        '<div class="gc-sub">' + sub + '</div>' +
      '</div>';
    }).join('');

    const best = Math.max.apply(null, results.map((r) => r.rarity));
    const flash = best === 5 ? '<div class="reveal-flash ssr"></div>' : (best === 4 ? '<div class="reveal-flash sr"></div>' : '');

    const el = document.createElement('div');
    el.className = 'gacha-reveal';
    el.innerHTML = flash +
      '<div class="reveal-grid">' + cards + '</div>' +
      '<button class="mbtn primary reveal-ok">확인</button>';
    this.root.appendChild(el);
    this.revealEl = el;
    el.querySelector('.reveal-ok').onclick = () => this._clearReveal();
  }

  _clearReveal() {
    if (this.revealEl) { this.revealEl.remove(); this.revealEl = null; }
    // 현재 가챠 화면의 재화 표시 갱신
    if (this.mode === 'gacha') {
      const tag = this.root.querySelector('.crystal-tag b');
      if (tag) tag.textContent = this.game.progress.crystals;
    }
  }

  // ============================================================
  //  인벤토리 (동료 / 술식 / 장착)
  // ============================================================
  openInventory() {
    this._open('inventory');
    const prog = this.game.progress;

    // 캐릭터 카드
    const charCards = JJK.CHARACTERS.map((c) => {
      const owned = prog.hasChar(c.id);
      const equipped = prog.equippedChar === c.id;
      const rar = JJK.RARITY[c.rarity];
      const aura = '#' + c.colors.aura.toString(16).padStart(6, '0');
      return '<div class="inv-char r' + c.rarity + (owned ? '' : ' locked') + (equipped ? ' equipped' : '') + '" ' +
        (owned ? 'data-equip="' + c.id + '"' : '') + '>' +
        '<div class="ic-icon" style="background:' + aura + '"></div>' +
        '<div class="ic-tag" style="color:' + rar.color + '">' + rar.tag + '</div>' +
        '<div class="ic-name">' + (owned ? c.name : '???') + '</div>' +
        '<div class="ic-sub">' + (equipped ? '장착 중' : (owned ? c.title : '미보유')) + '</div>' +
      '</div>';
    }).join('');

    // 스킬 목록
    const ownedSkillIds = Object.keys(prog.ownedSkills);
    const skillRows = ownedSkillIds.length === 0
      ? '<div class="inv-empty">아직 익힌 술식이 없습니다. 술식상에서 뽑아보세요.</div>'
      : ownedSkillIds.map((id) => {
          const s = JJK.getSkill(id); if (!s) return '';
          const lv = prog.ownedSkills[id];
          const rar = JJK.RARITY[s.rarity];
          const color = '#' + s.icon.toString(16).padStart(6, '0');
          return '<div class="inv-skill">' +
            '<span class="is-dot" style="background:' + color + '"></span>' +
            '<span class="is-name" style="color:' + rar.color + '">' + s.name + '</span>' +
            '<span class="is-lv">Lv.' + lv + '</span>' +
            '<span class="is-desc">' + s.desc + '</span>' +
          '</div>';
        }).join('');

    const cur = JJK.getCharacter(prog.equippedChar);
    const m = prog.mods;
    const summary =
      '장착: <b>' + cur.name + '</b> · ' +
      'HP ×' + m.hpMult.toFixed(2) + ' · 주력 ×' + m.ceMult.toFixed(2) +
      ' · 속도 ×' + m.speedMult.toFixed(2) + ' · 근접 ×' + m.dmgMult.toFixed(2);

    this._show(
      '<div class="menu-head"><div class="tabs"><button class="tab on">동료 · 술식 관리</button></div>' + this._crystalBar() + '</div>' +
      '<div class="inv-section-title">동료 (' + Object.keys(prog.ownedChars).length + '/' + JJK.CHARACTERS.length + ')</div>' +
      '<div class="inv-char-grid">' + charCards + '</div>' +
      '<div class="inv-section-title">술식</div>' +
      '<div class="inv-skill-list">' + skillRows + '</div>' +
      '<div class="inv-summary">' + summary + '</div>' +
      '<div class="menu-actions">' +
        '<button class="mbtn" data-act="reset">기록 초기화</button>' +
        '<button class="mbtn" data-act="close">닫기</button>' +
      '</div>'
    );

    this.root.querySelectorAll('[data-equip]').forEach((el) => {
      el.onclick = () => {
        prog.equipChar(el.getAttribute('data-equip'));
        this.game.applyLoadout(true); // 모델까지 교체
        this.openInventory();          // 새로고침
      };
    });
    this.root.querySelector('[data-act="close"]').onclick = () => this.close();
    this.root.querySelector('[data-act="reset"]').onclick = () => {
      if (this._confirmReset) {
        prog.reset();
        this.game.applyLoadout(true);
        this.openInventory();
        this._confirmReset = false;
      } else {
        this._confirmReset = true;
        this.root.querySelector('[data-act="reset"]').textContent = '정말 초기화? (다시 클릭)';
      }
    };
  }
};

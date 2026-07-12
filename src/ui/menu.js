// ============================================================
//  ui/menu.js — 대화 / 뽑기(동료·주구상자) / 인벤토리(동료·장비)
//  메뉴가 열리면 포인터 락을 풀고 게임은 일시정지, 닫으면 복귀.
// ============================================================
JJK.Menu = class {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('menu-root');
    this.mode = null;
    this.revealEl = null;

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
    if (npc.action === 'gacha_char') actionBtn = '<button class="mbtn primary" data-act="gacha_char">동료 계약 열기</button>';
    else if (npc.action === 'gacha_equip') actionBtn = '<button class="mbtn primary" data-act="gacha_equip">주구 상자 열기</button>';
    else if (npc.action === 'inventory') actionBtn = '<button class="mbtn primary" data-act="inventory">동료·장비 관리</button>';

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
        else if (a === 'gacha_equip') this.openGacha('equip');
        else if (a === 'inventory') this.openInventory();
      };
    });
  }

  // ============================================================
  //  뽑기 (동료 계약 / 주구 상자)
  // ============================================================
  openGacha(banner) {
    this._open('gacha');
    const isChar = banner === 'char';
    const g = this.game.gacha;
    const cost = g.COST[banner];
    const rates = '특급 ' + (g.RATES[5] * 100) + '% · 준특급 ' + (g.RATES[4] * 100) + '% · 1급 ' + Math.round(g.RATES[3] * 100) + '%';

    this._show(
      '<div class="menu-head">' +
        '<div class="tabs">' +
          '<button class="tab ' + (isChar ? 'on' : '') + '" data-banner="char">동료 계약</button>' +
          '<button class="tab ' + (!isChar ? 'on' : '') + '" data-banner="equip">주구 상자</button>' +
        '</div>' + this._crystalBar() +
      '</div>' +
      '<div class="gacha-banner">' +
        '<div class="gb-title">' + (isChar ? '주술사 계약' : '주구(장비) 상자') + '</div>' +
        '<div class="gb-sub">' + (isChar
          ? '고유 술식과 영역전개를 지닌 주술사와 계약한다. 중복 시 결정 환급 + 숙련도 XP.'
          : '무기·의복·부적이 무작위로 나온다. 장비는 저주 사냥으로도 드랍된다.') + '</div>' +
        '<div class="gb-rates">' + rates + '</div>' +
      '</div>' +
      '<div class="menu-actions">' +
        '<button class="mbtn" data-pull="1">1회 · ' + cost.single + '</button>' +
        '<button class="mbtn primary" data-pull="10">10연 · ' + cost.multi + '</button>' +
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
    this.game.applyLoadout(false);
    this._showReveal(res.results, banner);
  }

  _showReveal(results, banner) {
    const cards = results.map((r, i) => {
      const rar = JJK.RARITY[r.rarity];
      let color, name, sub;
      if (banner === 'char') {
        color = '#' + r.item.colors.aura.toString(16).padStart(6, '0');
        name = r.item.name;
        sub = r.isNew ? 'NEW!' : ('중복 +' + r.refund + '◈ +XP');
      } else {
        color = '#' + this.game.loot.RARITY_COLOR[r.rarity].toString(16).padStart(6, '0');
        name = r.item.name;
        sub = r.full ? ('가방 가득 +' + r.refund + '◈') : JJK.EQUIP_SLOT_NAME[r.item.slot];
      }
      return '<div class="gacha-card r' + r.rarity + '" style="animation-delay:' + (i * 0.12) + 's">' +
        '<div class="gc-glow" style="box-shadow:0 0 24px ' + rar.glow + '"></div>' +
        '<div class="gc-icon" style="background:' + color + '"></div>' +
        '<div class="gc-tag" style="color:' + rar.color + '">' + rar.tag + '</div>' +
        '<div class="gc-name">' + name + '</div>' +
        '<div class="gc-sub">' + sub + '</div>' +
      '</div>';
    }).join('');

    const best = Math.max.apply(null, results.map((r) => r.rarity));
    const flash = best === 5 ? '<div class="reveal-flash ssr"></div>' : (best === 4 ? '<div class="reveal-flash sr"></div>' : '');

    const el = document.createElement('div');
    el.className = 'gacha-reveal';
    el.innerHTML = flash + '<div class="reveal-grid">' + cards + '</div>' +
      '<button class="mbtn primary reveal-ok">확인</button>';
    this.root.appendChild(el);
    this.revealEl = el;
    el.querySelector('.reveal-ok').onclick = () => this._clearReveal();
  }

  _clearReveal() {
    if (this.revealEl) { this.revealEl.remove(); this.revealEl = null; }
    if (this.mode === 'gacha') {
      const tag = this.root.querySelector('.crystal-tag b');
      if (tag) tag.textContent = this.game.progress.crystals;
    }
  }

  // ============================================================
  //  인벤토리 (동료 + 장비)
  // ============================================================
  openInventory() {
    this._open('inventory');
    const prog = this.game.progress;

    // ----- 동료 카드 (숙련도/스킬 해금 표시) -----
    const charCards = JJK.CHARACTERS.map((c) => {
      const owned = prog.hasChar(c.id);
      const equipped = prog.equippedChar === c.id;
      const rar = JJK.RARITY[c.rarity];
      const aura = '#' + c.colors.aura.toString(16).padStart(6, '0');
      const lv = prog.masteryLv(c.id);
      return '<div class="inv-char r' + c.rarity + (owned ? '' : ' locked') + (equipped ? ' equipped' : '') + '" ' +
        (owned ? 'data-char="' + c.id + '"' : '') + '>' +
        '<div class="ic-icon" style="background:' + aura + '"></div>' +
        '<div class="ic-tag" style="color:' + rar.color + '">' + rar.tag + (owned ? ' · Lv.' + lv : '') + '</div>' +
        '<div class="ic-name">' + (owned ? c.name : '???') + '</div>' +
        '<div class="ic-sub">' + (equipped ? '장착 중' : (owned ? c.title : '미보유')) + '</div>' +
      '</div>';
    }).join('');

    // ----- 선택된 캐릭터 상세 (장착 중인 캐릭터) -----
    const cur = JJK.getCharacter(prog.equippedChar);
    const curLv = prog.masteryLv(cur.id);
    const needLv = [JJK.UNLOCK_LV.s1, JJK.UNLOCK_LV.s2, JJK.UNLOCK_LV.s3];
    const skillRows = cur.skills.map((s, i) => {
      const ok = curLv >= needLv[i];
      return '<div class="inv-skill' + (ok ? '' : ' dim') + '">' +
        '<span class="is-key">' + (i + 1) + '</span>' +
        '<span class="is-name">' + s.name + '</span>' +
        '<span class="is-lv">' + (ok ? '해금' : 'Lv.' + needLv[i]) + '</span>' +
        '<span class="is-desc">' + s.desc + '</span></div>';
    }).join('') +
    '<div class="inv-skill' + (curLv >= JJK.UNLOCK_LV.domain ? '' : ' dim') + '">' +
      '<span class="is-key">Q</span><span class="is-name">' + cur.domain.name + '</span>' +
      '<span class="is-lv">' + (curLv >= JJK.UNLOCK_LV.domain ? '해금' : 'Lv.' + JJK.UNLOCK_LV.domain) + '</span>' +
      '<span class="is-desc">전용 영역전개</span></div>';

    // ----- 장비 목록 -----
    const eqRows = prog.inventory.length === 0
      ? '<div class="inv-empty">보유 장비가 없습니다. 저주를 사냥하거나 주구 상자를 열어보세요.</div>'
      : prog.inventory.map((it) => {
          const rar = JJK.RARITY[it.rarity];
          const isEq = prog.equipped[it.slot] === it.uid;
          return '<div class="inv-eq' + (isEq ? ' on' : '') + '">' +
            '<span class="ie-tag" style="color:' + rar.color + '">[' + rar.tag + ']</span>' +
            '<span class="ie-name">' + it.name + '</span>' +
            '<span class="ie-slot">' + JJK.EQUIP_SLOT_NAME[it.slot] + '</span>' +
            '<span class="ie-stats">' + JJK.equipStatText(it) + '</span>' +
            '<button class="mbtn tiny" data-eq="' + it.uid + '">' + (isEq ? '해제' : '장착') + '</button>' +
            '<button class="mbtn tiny" data-sell="' + it.uid + '">분해 +' + JJK.EQUIP_RARITY[it.rarity].sell + '</button>' +
          '</div>';
        }).join('');

    const m = prog.mods;
    const summary =
      '장착: <b>' + cur.name + '</b> (숙련도 Lv.' + curLv + ') · HP ×' + m.hpMult.toFixed(2) +
      ' · 주력 ×' + m.ceMult.toFixed(2) + ' · 근접 ×' + m.dmgMult.toFixed(2) +
      ' · 스킬 ×' + m.skillPowerMult.toFixed(2) + ' · 받는 피해 ×' + m.dmgTakenMult.toFixed(2);

    this._show(
      '<div class="menu-head"><div class="tabs"><button class="tab on">동료 · 장비 관리</button></div>' + this._crystalBar() + '</div>' +
      '<div class="inv-section-title">동료 (' + Object.keys(prog.ownedChars).length + '/' + JJK.CHARACTERS.length + ') — 클릭해서 장착</div>' +
      '<div class="inv-char-grid">' + charCards + '</div>' +
      '<div class="inv-section-title">' + cur.name + '의 술식 (숙련도로 해금)</div>' +
      '<div class="inv-skill-list">' + skillRows + '</div>' +
      '<div class="inv-section-title">장비 (' + prog.inventory.length + '/' + prog.INV_CAP + ')</div>' +
      '<div class="inv-eq-list">' + eqRows + '</div>' +
      '<div class="inv-summary">' + summary + '</div>' +
      '<div class="menu-actions">' +
        '<button class="mbtn" data-act="reset">기록 초기화</button>' +
        '<button class="mbtn" data-act="close">닫기</button>' +
      '</div>'
    );

    this.root.querySelectorAll('[data-char]').forEach((el) => {
      el.onclick = () => {
        prog.equipChar(el.getAttribute('data-char'));
        this.game.applyLoadout(true);
        this.openInventory();
      };
    });
    this.root.querySelectorAll('[data-eq]').forEach((el) => {
      el.onclick = () => {
        const uid = el.getAttribute('data-eq');
        const item = prog.getItem(uid);
        if (item) {
          if (prog.equipped[item.slot] === uid) prog.unequipSlot(item.slot);
          else prog.equipItem(uid);
          this.game.applyLoadout(false);
          this.openInventory();
        }
      };
    });
    this.root.querySelectorAll('[data-sell]').forEach((el) => {
      el.onclick = () => {
        prog.sellItem(el.getAttribute('data-sell'));
        this.game.applyLoadout(false);
        this.openInventory();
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

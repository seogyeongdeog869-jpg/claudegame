// ============================================================
//  systems/progress.js — 저장/인벤토리/능력치 합산
//  보유 캐릭터·스킬·주력 결정(재화)·격파한 보스를 관리하고
//  localStorage에 저장한다. 장착 캐릭터 + 보유 스킬로 mods(배율)를 계산.
// ============================================================
JJK.Progress = class {
  constructor() {
    this.SAVE_KEY = 'jjk_save_v1';

    // 기본값
    this.crystals = 0;              // 주력 결정 (뽑기 재화)
    this.ownedChars = {};           // id -> true
    this.ownedSkills = {};          // id -> level(1..MAX)
    this.equippedChar = 'hayato';
    this.defeatedBosses = {};       // id -> true

    this.mods = this._identityMods();

    if (!this.load()) {
      // 첫 실행: 스타터 지급 + 뽑기 밑천
      this.ownedChars['hayato'] = true;
      this.crystals = 1000;
      this.save();
    }
    this.recompute();
  }

  _identityMods() {
    return {
      hpMult: 1, ceMult: 1, speedMult: 1, dmgMult: 1, ceRegenMult: 1,
      dashCdMult: 1, blackFlashAdd: 0, lifesteal: 0, boltCountAdd: 0,
      boltDmgMult: 1, domainRadiusMult: 1, domainDpsMult: 1, healMult: 1,
    };
  }

  // ----- 재화 -----
  addCrystals(n) { this.crystals += n; this.save(); }
  spend(n) {
    if (this.crystals < n) return false;
    this.crystals -= n; this.save(); return true;
  }

  // ----- 보유 처리 -----
  hasChar(id) { return !!this.ownedChars[id]; }
  grantChar(id) { this.ownedChars[id] = true; this.save(); }

  skillLevel(id) { return this.ownedSkills[id] || 0; }
  grantSkill(id) {
    const cur = this.ownedSkills[id] || 0;
    if (cur >= JJK.SKILL_MAX_LEVEL) return false; // 이미 만렙
    this.ownedSkills[id] = cur + 1;
    this.save();
    this.recompute();
    return true;
  }

  equipChar(id) {
    if (!this.hasChar(id)) return;
    this.equippedChar = id;
    this.save();
    this.recompute();
  }

  markBossDefeated(id) { this.defeatedBosses[id] = true; this.save(); }
  isBossDefeated(id) { return !!this.defeatedBosses[id]; }

  // ----- 장착 캐릭터 + 보유 스킬 → mods 계산 -----
  recompute() {
    const A = { // 가산 델타 누적
      hpMult: 0, ceMult: 0, speedMult: 0, dmgMult: 0, ceRegenMult: 0,
      dashCd: 0, blackFlashAdd: 0, lifesteal: 0, boltCountAdd: 0,
      boltDmgMult: 0, domainRadiusMult: 0, domainDpsMult: 0, healMult: 0,
    };
    const addMods = (m, mult) => {
      if (!m) return;
      for (const k in m) if (k in A) A[k] += m[k] * mult;
    };

    // 보유 스킬(레벨만큼 누적)
    for (const id in this.ownedSkills) {
      const def = JJK.getSkill(id);
      if (def) addMods(def.mods, this.ownedSkills[id]);
    }

    // 장착 캐릭터 패시브
    const char = JJK.getCharacter(this.equippedChar);
    addMods(char.passive && char.passive.mods, 1);

    // 캐릭터 스탯(곱연산 베이스) + 누적 델타 → 최종 mods
    const st = char.stats;
    this.mods = {
      hpMult: st.hp * (1 + A.hpMult),
      ceMult: st.ce * (1 + A.ceMult),
      speedMult: st.speed * (1 + A.speedMult),
      dmgMult: st.dmg * (1 + A.dmgMult),
      ceRegenMult: 1 + A.ceRegenMult,
      dashCdMult: 1 / (1 + A.dashCd),
      blackFlashAdd: A.blackFlashAdd,
      lifesteal: A.lifesteal,
      boltCountAdd: Math.round(A.boltCountAdd),
      boltDmgMult: 1 + A.boltDmgMult,
      domainRadiusMult: 1 + A.domainRadiusMult,
      domainDpsMult: 1 + A.domainDpsMult,
      healMult: 1 + A.healMult,
    };
    return this.mods;
  }

  // ----- 저장/로드 -----
  save() {
    try {
      localStorage.setItem(this.SAVE_KEY, JSON.stringify({
        crystals: this.crystals,
        ownedChars: this.ownedChars,
        ownedSkills: this.ownedSkills,
        equippedChar: this.equippedChar,
        defeatedBosses: this.defeatedBosses,
      }));
    } catch (e) { /* localStorage 불가 환경이면 무시 */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      this.crystals = d.crystals || 0;
      this.ownedChars = d.ownedChars || { hayato: true };
      this.ownedSkills = d.ownedSkills || {};
      this.equippedChar = d.equippedChar || 'hayato';
      this.defeatedBosses = d.defeatedBosses || {};
      if (!this.ownedChars[this.equippedChar]) this.equippedChar = 'hayato';
      if (!this.ownedChars['hayato']) this.ownedChars['hayato'] = true;
      return true;
    } catch (e) { return false; }
  }

  reset() {
    try { localStorage.removeItem(this.SAVE_KEY); } catch (e) {}
    this.crystals = 1000;
    this.ownedChars = { hayato: true };
    this.ownedSkills = {};
    this.equippedChar = 'hayato';
    this.defeatedBosses = {};
    this.save();
    this.recompute();
  }
};

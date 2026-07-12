// ============================================================
//  systems/progress.js — 저장/인벤토리/능력치 합산 (v2)
//  보유 캐릭터·숙련도(XP)·장비·재화·반전술식 해금·격파 보스를 관리.
//  mods = 캐릭터 스탯 × (패시브 + 장착 장비의 가산 델타)
// ============================================================
JJK.Progress = class {
  constructor() {
    this.SAVE_KEY = 'jjk_save_v2';
    this.INV_CAP = 40;

    this.crystals = 0;
    this.ownedChars = {};        // id -> true
    this.mastery = {};           // id -> 누적 XP
    this.equippedChar = 'yuji';
    this.inventory = [];         // 장비 아이템 배열
    this.equipped = { weapon: null, armor: null, talisman: null }; // uid
    this.reverseUnlocked = false;// 반전술식 해금 여부
    this.defeatedBosses = {};

    this.mods = this._identityMods();

    if (!this.load()) {
      this.ownedChars['yuji'] = true;
      this.crystals = 1200;
      this.save();
    }
    this.recompute();
  }

  _identityMods() {
    return {
      hpMult: 1, ceMult: 1, speedMult: 1, dmgMult: 1, ceRegenMult: 1,
      blackFlashAdd: 0, lifesteal: 0, skillPowerMult: 1, dmgTakenMult: 1, healMult: 1,
    };
  }

  // ----- 재화 -----
  addCrystals(n) { this.crystals += n; this.save(); }
  spend(n) { if (this.crystals < n) return false; this.crystals -= n; this.save(); return true; }

  // ----- 캐릭터 -----
  hasChar(id) { return !!this.ownedChars[id]; }
  grantChar(id) {
    this.ownedChars[id] = true;
    if (this.mastery[id] == null) this.mastery[id] = 0;
    this.save();
  }
  equipChar(id) {
    if (!this.hasChar(id)) return;
    this.equippedChar = id;
    this.save();
    this.recompute();
  }

  // ----- 숙련도: XP를 더하고 레벨업/해금 정보를 반환 -----
  masteryXp(id) { return this.mastery[id] || 0; }
  masteryLv(id) { return JJK.masteryLevel(this.masteryXp(id)); }

  addMastery(id, xp) {
    const before = this.masteryLv(id);
    this.mastery[id] = (this.mastery[id] || 0) + xp;
    const after = this.masteryLv(id);
    this.save();
    if (after <= before) return null;

    // 이번 레벨업으로 해금된 것 찾기
    const char = JJK.getCharacter(id);
    const U = JJK.UNLOCK_LV;
    let unlockName = null;
    if (after >= U.domain && before < U.domain) unlockName = '영역전개 「' + char.domain.name + '」';
    else if (after >= U.s3 && before < U.s3) unlockName = char.skills[2].name;
    else if (after >= U.s2 && before < U.s2) unlockName = char.skills[1].name;
    return { level: after, unlockName: unlockName };
  }

  // 스킬 슬롯(0~2)/영역 해금 여부
  skillUnlocked(id, slot) {
    const lv = this.masteryLv(id);
    return lv >= [JJK.UNLOCK_LV.s1, JJK.UNLOCK_LV.s2, JJK.UNLOCK_LV.s3][slot];
  }
  domainUnlocked(id) { return this.masteryLv(id) >= JJK.UNLOCK_LV.domain; }

  // ----- 장비 -----
  addEquipment(item) {
    if (this.inventory.length >= this.INV_CAP) return false; // 가득 참 (호출측에서 환급)
    this.inventory.push(item);
    this.save();
    return true;
  }
  getItem(uid) { return this.inventory.find((i) => i.uid === uid) || null; }

  equipItem(uid) {
    const item = this.getItem(uid);
    if (!item) return;
    this.equipped[item.slot] = uid;
    this.save();
    this.recompute();
  }
  unequipSlot(slot) { this.equipped[slot] = null; this.save(); this.recompute(); }

  sellItem(uid) {
    const idx = this.inventory.findIndex((i) => i.uid === uid);
    if (idx < 0) return 0;
    const item = this.inventory[idx];
    for (const s in this.equipped) if (this.equipped[s] === uid) this.equipped[s] = null;
    this.inventory.splice(idx, 1);
    const value = JJK.EQUIP_RARITY[item.rarity].sell;
    this.crystals += value;
    this.save();
    this.recompute();
    return value;
  }

  // ----- 반전술식 / 보스 -----
  unlockReverse() { this.reverseUnlocked = true; this.save(); }
  markBossDefeated(id) { this.defeatedBosses[id] = true; this.save(); }
  isBossDefeated(id) { return !!this.defeatedBosses[id]; }

  // ----- mods 합산 -----
  recompute() {
    const A = { hpMult: 0, ceMult: 0, speedMult: 0, dmgMult: 0, ceRegenMult: 0,
      blackFlashAdd: 0, lifesteal: 0, skillPowerMult: 0, dmgTakenCut: 0, healMult: 0 };
    const addMods = (m) => { if (m) for (const k in m) if (k in A) A[k] += m[k]; };

    const char = JJK.getCharacter(this.equippedChar);
    addMods(char.passive && char.passive.mods);
    for (const slot in this.equipped) {
      const item = this.getItem(this.equipped[slot]);
      if (item) addMods(item.stats);
    }

    const st = char.stats;
    this.mods = {
      hpMult: st.hp * (1 + A.hpMult),
      ceMult: st.ce * (1 + A.ceMult),
      speedMult: st.speed * (1 + A.speedMult),
      dmgMult: st.dmg * (1 + A.dmgMult),
      ceRegenMult: 1 + A.ceRegenMult,
      blackFlashAdd: A.blackFlashAdd,
      lifesteal: A.lifesteal,
      skillPowerMult: 1 + A.skillPowerMult,
      dmgTakenMult: Math.max(0.2, 1 - A.dmgTakenCut),
      healMult: 1 + A.healMult,
    };
    return this.mods;
  }

  // ----- 저장/로드 -----
  save() {
    try {
      localStorage.setItem(this.SAVE_KEY, JSON.stringify({
        crystals: this.crystals, ownedChars: this.ownedChars, mastery: this.mastery,
        equippedChar: this.equippedChar, inventory: this.inventory, equipped: this.equipped,
        reverseUnlocked: this.reverseUnlocked, defeatedBosses: this.defeatedBosses,
      }));
    } catch (e) { /* localStorage 불가 환경 무시 */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      this.crystals = d.crystals || 0;
      this.ownedChars = d.ownedChars || { yuji: true };
      this.mastery = d.mastery || {};
      this.equippedChar = d.equippedChar || 'yuji';
      this.inventory = d.inventory || [];
      this.equipped = d.equipped || { weapon: null, armor: null, talisman: null };
      this.reverseUnlocked = !!d.reverseUnlocked;
      this.defeatedBosses = d.defeatedBosses || {};
      if (!this.ownedChars[this.equippedChar]) this.equippedChar = 'yuji';
      if (!this.ownedChars['yuji']) this.ownedChars['yuji'] = true;
      return true;
    } catch (e) { return false; }
  }

  reset() {
    try { localStorage.removeItem(this.SAVE_KEY); } catch (e) {}
    this.crystals = 1200;
    this.ownedChars = { yuji: true };
    this.mastery = {};
    this.equippedChar = 'yuji';
    this.inventory = [];
    this.equipped = { weapon: null, armor: null, talisman: null };
    this.reverseUnlocked = false;
    this.defeatedBosses = {};
    this.save();
    this.recompute();
  }
};

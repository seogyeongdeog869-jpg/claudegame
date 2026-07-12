// ============================================================
//  systems/gacha.js — 뽑기 로직
//  배너 2종: 'char' 동료 계약(인물) / 'equip' 주구 상자(장비)
//  캐릭터 중복은 결정 환급 + 해당 캐릭터 숙련도 XP 보너스.
// ============================================================
JJK.Gacha = class {
  constructor(progress) {
    this.progress = progress;

    this.COST = { char: { single: 120, multi: 1080 }, equip: { single: 60, multi: 540 } };
    this.RATES = { 5: 0.03, 4: 0.13, 3: 0.84 };

    this.DUP_REFUND = { 3: 40, 4: 150, 5: 500 };
    this.DUP_XP = 10; // 중복 캐릭터 → 숙련도 XP 보너스
  }

  _rollRarity() {
    const r = Math.random();
    if (r < this.RATES[5]) return 5;
    if (r < this.RATES[5] + this.RATES[4]) return 4;
    return 3;
  }

  _pickChar(rarity) {
    let pool = JJK.CHARACTERS.filter((c) => c.rarity === rarity);
    if (!pool.length) pool = JJK.CHARACTERS.filter((c) => c.rarity === 3);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _grantChar(item) {
    const isNew = !this.progress.hasChar(item.id);
    if (isNew) {
      this.progress.grantChar(item.id);
      return { banner: 'char', item: item, rarity: item.rarity, isNew: true, refund: 0 };
    }
    const refund = this.DUP_REFUND[item.rarity] || 40;
    this.progress.addCrystals(refund);
    this.progress.addMastery(item.id, this.DUP_XP);
    return { banner: 'char', item: item, rarity: item.rarity, isNew: false, refund: refund, xp: this.DUP_XP };
  }

  _grantEquip(rarity) {
    const item = JJK.rollEquipment(rarity);
    const stored = this.progress.addEquipment(item);
    if (!stored) { // 인벤토리 가득 → 자동 분해
      const refund = JJK.EQUIP_RARITY[rarity].sell;
      this.progress.addCrystals(refund);
      return { banner: 'equip', item: item, rarity: rarity, isNew: false, refund: refund, full: true };
    }
    return { banner: 'equip', item: item, rarity: rarity, isNew: true, refund: 0 };
  }

  // banner: 'char' | 'equip', count: 1 | 10
  pull(banner, count) {
    const c = this.COST[banner];
    const cost = count === 10 ? c.multi : c.single * count;
    if (!this.progress.spend(cost)) return { ok: false, reason: '주력 결정이 부족합니다.' };

    const rarities = [];
    for (let i = 0; i < count; i++) rarities.push(this._rollRarity());
    if (count === 10 && !rarities.some((r) => r >= 4)) {
      rarities[Math.floor(Math.random() * 10)] = 4; // 10연 준특급 보장
    }

    const results = rarities.map((r) =>
      banner === 'char' ? this._grantChar(this._pickChar(r)) : this._grantEquip(r)
    );
    return { ok: true, results: results, cost: cost };
  }
};

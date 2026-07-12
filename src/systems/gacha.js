// ============================================================
//  systems/gacha.js — 뽑기(계약) 로직
//  캐릭터 배너 / 스킬 배너. 단챠(1회)·연챠(10회).
//  등급 확률로 레어도를 먼저 뽑고, 그 등급 풀에서 무작위 항목을 선택.
//  중복: 캐릭터는 결정 환급, 스킬은 레벨업(만렙이면 소액 환급).
// ============================================================
JJK.Gacha = class {
  constructor(progress) {
    this.progress = progress;

    // 비용 (주력 결정)
    this.COST_SINGLE = 100;
    this.COST_MULTI = 900;   // 10연 (1회 할인)

    // 등급 확률 (단일 뽑기 기준)
    this.RATES = { 5: 0.03, 4: 0.12, 3: 0.85 };

    // 중복 캐릭터 환급량
    this.DUP_REFUND = { 3: 40, 4: 120, 5: 400 };
    // 만렙 스킬 중복 환급량
    this.SKILL_MAXED_REFUND = { 3: 20, 4: 60, 5: 150 };
  }

  _rollRarity() {
    const r = Math.random();
    if (r < this.RATES[5]) return 5;
    if (r < this.RATES[5] + this.RATES[4]) return 4;
    return 3;
  }

  _poolByRarity(banner, rarity) {
    const src = banner === 'char' ? JJK.CHARACTERS : JJK.SKILLS;
    return src.filter((x) => x.rarity === rarity);
  }

  _pickOne(banner, rarity) {
    let pool = this._poolByRarity(banner, rarity);
    if (pool.length === 0) pool = this._poolByRarity(banner, 3); // 안전장치
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // 항목 하나를 인벤토리에 반영하고 결과 객체를 반환
  _grant(banner, item) {
    if (banner === 'char') {
      const isNew = !this.progress.hasChar(item.id);
      if (isNew) {
        this.progress.grantChar(item.id);
        return { banner, item, rarity: item.rarity, isNew: true, refund: 0 };
      }
      const refund = this.DUP_REFUND[item.rarity] || 40;
      this.progress.addCrystals(refund);
      return { banner, item, rarity: item.rarity, isNew: false, refund: refund };
    } else {
      const before = this.progress.skillLevel(item.id);
      const leveled = this.progress.grantSkill(item.id);
      if (leveled) {
        return { banner, item, rarity: item.rarity, isNew: before === 0, refund: 0, level: before + 1 };
      }
      // 만렙 → 환급
      const refund = this.SKILL_MAXED_REFUND[item.rarity] || 20;
      this.progress.addCrystals(refund);
      return { banner, item, rarity: item.rarity, isNew: false, refund: refund, level: JJK.SKILL_MAX_LEVEL, maxed: true };
    }
  }

  // banner: 'char' | 'skill', count: 1 | 10
  // 반환: { ok, results[] } 또는 { ok:false, reason }
  pull(banner, count) {
    const cost = count === 10 ? this.COST_MULTI : this.COST_SINGLE * count;
    if (!this.progress.spend(cost)) return { ok: false, reason: '주력 결정이 부족합니다.' };

    const rarities = [];
    for (let i = 0; i < count; i++) rarities.push(this._rollRarity());

    // 10연 최소 4급 이상 1개 보장
    if (count === 10 && !rarities.some((r) => r >= 4)) {
      rarities[Math.floor(Math.random() * 10)] = 4;
    }

    const results = rarities.map((r) => this._grant(banner, this._pickOne(banner, r)));
    return { ok: true, results: results, cost: cost };
  }
};

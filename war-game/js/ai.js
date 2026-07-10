'use strict';
/* 🤖 AI 상대 — 'e' 진영을 조종한다 */

const AI = {
  CONFIG: {
    easy:   { mul: 0.75, interval: 2.4, reserve: 150, trainChance: 0.55 },
    normal: { mul: 1.0,  interval: 1.6, reserve: 70,  trainChance: 0.85 },
    hard:   { mul: 1.3,  interval: 1.0, reserve: 30,  trainChance: 1.0 },
  },

  diff: 'normal',
  cfg: null,
  timer: 0,
  tauntT: 20,
  saidHalf: false,

  reset(diff) {
    this.diff = diff;
    this.cfg = this.CONFIG[diff];
    this.timer = 1.5;
    this.tauntT = 25 + Math.random() * 30;
    this.saidHalf = false;
  },

  tick(dt) {
    this.timer -= dt;
    this.tauntT -= dt;
    if (this.tauntT <= 0) {
      showEmote('e', ['😀', '😡', '💰', '☠️'][(Math.random() * 4) | 0]);
      this.tauntT = 45 + Math.random() * 60;
    }
    if (!this.saidHalf && game.sides.e.hq < HQ_HP / 2) {
      this.saidHalf = true;
      showEmote('e', '😡');
    }
    if (this.timer > 0) return;
    this.timer = this.cfg.interval;
    this.think();
  },

  think() {
    const s = game.sides.e;

    // 1) 건설
    const slot = s.plots.indexOf(null);
    if (slot >= 0) {
      const want = this.pickBuilding(s);
      if (want && s.money >= BUILDINGS[want].cost + (want === 'farm' ? 0 : 30)) {
        tryBuild('e', slot, want);
      }
    }

    // 2) 생산
    if (Math.random() < this.cfg.trainChance) {
      const u = this.pickUnit(s);
      if (u && s.money >= UNITS[u].cost + this.cfg.reserve) {
        tryTrain('e', u);
      }
    }
  },

  pickBuilding(s) {
    const n = b => countBuilding('e', b);
    const eco = n('farm') + n('market') + n('mine') + n('bank');
    const t = game.time;

    // 필수 빌드 순서
    if (n('farm') < 2) return 'farm';
    if (n('barracks') < 1) return 'barracks';
    if (n('house') < 1 && popCap('e') - popUsed('e') < 4) return 'house';
    if (n('farm') < 3) return 'farm';

    // 위협 대응: 상대 군세가 크면 방어탑
    const myPow = this.power('e'), foePow = this.power('p');
    if (foePow > myPow * 1.2 && foePow > 200 && n('tower') < 3) return 'tower';

    // 경제/군사 균형 확장
    if (n('market') < 2 && s.money > 320) return 'market';
    if (t > 50 && n('archery') < 1 && s.money > 400) return 'archery';
    if (popCap('e') - popUsed('e') < 3 && n('house') < 3) return 'house';
    if (n('mine') < 2 && s.money > 750) return 'mine';
    if (t > 110 && n('factory') < 1 && s.money > 1100) return 'factory';
    if (n('tower') < 1 && s.money > 500) return 'tower';
    if (this.diff !== 'easy' && n('lab') < 2 && s.money > 1000 && eco >= 5) return 'lab';
    if (n('bank') < 2 && s.money > 1800) return 'bank';
    if (n('market') < 3 && s.money > 450) return 'market';
    if (n('tower') < 2 && s.money > 700) return 'tower';
    return s.money > 900 ? 'mine' : null;
  },

  pickUnit(s) {
    const opts = [];
    if (hasBuilding('e', 'barracks')) opts.push(['soldier', 5]);
    if (hasBuilding('e', 'archery')) opts.push(['archer', 3]);
    if (hasBuilding('e', 'factory') && s.money > 500) opts.push(['robot', 3]);
    if (!opts.length) return null;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; }
    return opts[0][0];
  },

  // 진영의 대략적인 전투력 (살아있는 유닛 가격 합)
  power(sd) {
    let p = 0;
    for (const u of game.units) {
      if (u.side === sd) p += UNITS[u.type].cost * (u.hp / u.maxHp);
    }
    return p;
  },
};

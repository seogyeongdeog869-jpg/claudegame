'use strict';
/* 🤖 AI 상대 — 'e' 진영을 조종한다 */

const AI = {
  CONFIG: {
    easy:   { mul: 0.75, interval: 2.4, reserve: 150, trainChance: 0.55, nukeAt: Infinity },
    normal: { mul: 1.0,  interval: 1.6, reserve: 70,  trainChance: 0.85, nukeAt: 420 },
    hard:   { mul: 1.3,  interval: 1.0, reserve: 30,  trainChance: 1.0,  nukeAt: 260 },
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
    let slot = s.plots.indexOf(null);
    // 핵 시대: 자리가 없으면 상점 하나를 팔아 사일로 자리를 만든다
    if (slot < 0 && game.time > this.cfg.nukeAt && !hasBuilding('e', 'silo')
        && s.money > BUILDINGS.silo.cost + 200) {
      const i = s.plots.findIndex(t => t && t.b === 'shop');
      if (i >= 0) { trySell('e', i); slot = i; }
    }
    let want = null;
    if (slot >= 0) {
      want = this.pickBuilding(s);
      if (want && s.money >= BUILDINGS[want].cost + (want === 'shop' ? 0 : 30)) {
        tryBuild('e', slot, want);
        want = null;
      }
    }

    // 2) 핵 프로그램 (어려움 위주)
    if (game.time > this.cfg.nukeAt && hasBuilding('e', 'silo')) {
      if (!s.nukeResearched && !s.nukeResearching && s.money > NUKE_RESEARCH_COST + 500) {
        tryResearch('e');
      } else if (s.nukeResearched && s.nukeCd <= 0 && s.money > NUKE_COST + 400) {
        tryNuke('e');
        showEmote('e', '☠️');
      }
    }

    // 3) 생산 — 짓고 싶은 건물이 있으면 저축을 위해 생산을 멈춘다
    // (단, 상대 군세가 훨씬 크거나 목표 건물이 너무 비싸면 생산 유지)
    let chance = this.cfg.trainChance;
    if (want) {
      const threatened = this.power('p') > this.power('e') * 1.5 + 100;
      if (!threatened) {
        const netInc = Math.max(1, incomeOf('e') - upkeepOf('e'));
        const wait = (BUILDINGS[want].cost - s.money) / netInc;
        chance = wait < 30 ? 0 : this.cfg.trainChance * 0.3;
      }
    }
    if (Math.random() < chance) {
      const u = this.pickUnit(s);
      if (u && s.money >= UNITS[u].cost + this.cfg.reserve) {
        tryTrain('e', u);
      }
    }
  },

  // 잔고와 무관하게 "다음에 짓고 싶은 건물"을 정한다 (저축은 think()가 담당)
  pickBuilding(s) {
    const n = b => countBuilding('e', b);
    const eco = n('shop') + n('office') + n('oil') + n('bank');
    const t = game.time;

    // 핵 시대에는 사일로가 최우선
    if (t > this.cfg.nukeAt && n('silo') < 1) return 'silo';

    // 필수 빌드 순서
    if (n('shop') < 2) return 'shop';
    if (n('barracks') < 1) return 'barracks';
    if (n('house') < 1 && popCap('e') - popUsed('e') < 4) return 'house';
    if (n('shop') < 3) return 'shop';

    // 위협 대응: 상대 공군이 있으면 대공포부터
    const foeAir = this.airPower('p');
    if (foeAir > 0 && n('aa') < Math.min(3, 1 + Math.floor(foeAir / 700))) return 'aa';

    // 위협 대응: 상대 군세가 크면 기관총탑
    const myPow = this.power('e'), foePow = this.power('p');
    if (foePow > myPow * 1.2 && foePow > 200 && n('mg') < 3) return 'mg';

    // 경제/군사 균형 확장
    if (n('office') < 2) return 'office';
    if (popCap('e') - popUsed('e') < 3 && n('house') < 3) return 'house';
    if (t > 60 && n('depot') < 1) return 'depot';
    if (n('oil') < 1) return 'oil';
    if (n('mg') < 1) return 'mg';
    if (t > 130 && n('airbase') < 1) return 'airbase';
    if (this.diff !== 'easy' && n('lab') < 1 && eco >= 4) return 'lab';
    if (n('oil') < 2) return 'oil';
    if (n('bank') < 1) return 'bank';
    if (t > this.cfg.nukeAt - 60 && n('silo') < 1) return 'silo';
    if (n('office') < 3) return 'office';
    if (n('mg') < 2) return 'mg';
    if (this.diff !== 'easy' && n('lab') < 2) return 'lab';
    if (n('bank') < 2) return 'bank';
    return null;
  },

  pickUnit(s) {
    const opts = [];
    const foeAir = this.airPower('p');
    if (hasBuilding('e', 'barracks')) {
      opts.push(['rifle', 5], ['sniper', 2]);
      if (this.myUnitCount() >= 4) opts.push(['medic', 1.2]);
    }
    if (hasBuilding('e', 'depot')) {
      opts.push(['humvee', 2.5]);
      if (s.money > 600) opts.push(['tank', 2.5]);
    }
    if (hasBuilding('e', 'airbase')) {
      if (s.money > 800) opts.push(['jet', foeAir > 500 ? 4 : 2]);
      if (s.money > 1200) opts.push(['bomber', 1.2]);
    }
    if (!opts.length) return null;
    let sum = 0;
    for (const o of opts) sum += o[1];
    let r = Math.random() * sum;
    for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; }
    return opts[0][0];
  },

  myUnitCount() {
    let n = 0;
    for (const u of game.units) if (u.side === 'e') n++;
    return n;
  },

  // 진영의 대략적인 전투력 (살아있는 유닛 가격 합)
  power(sd) {
    let p = 0;
    for (const u of game.units) {
      if (u.side === sd) p += UNITS[u.type].cost * (u.hp / u.maxHp);
    }
    return p;
  },

  airPower(sd) {
    let p = 0;
    for (const u of game.units) {
      if (u.side === sd && UNITS[u.type].air) p += UNITS[u.type].cost * (u.hp / u.maxHp);
    }
    return p;
  },
};

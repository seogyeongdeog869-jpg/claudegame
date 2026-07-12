// ============================================================
//  data/equipment.js — 장비(주구) 정의 & 랜덤 생성
//  슬롯 3종: 무기 / 의복 / 부적. 저주·보스가 드랍하고 상점 상자로도 획득.
//  등급(R/SR/SSR)에 따라 스탯 수와 수치가 커진다.
// ============================================================

JJK.EQUIP_SLOTS = ['weapon', 'armor', 'talisman'];
JJK.EQUIP_SLOT_NAME = { weapon: '무기', armor: '의복', talisman: '부적' };

// 슬롯별 이름 재료
JJK.EQUIP_BASES = {
  weapon: ['주구 단도', '흑철 너클', '파마의 도', '주박의 창', '유운 곤'],
  armor: ['주술고교 교복', '주직물 도복', '호신 장속', '결계사 외투'],
  talisman: ['호신 부적', '주력 염주', '결계 부적', '저주 봉인구'],
};
JJK.EQUIP_PREFIX = { 3: '단련된', 4: '상급', 5: '특급' };

// 슬롯별 스탯 풀: [키, 최소, 최대, 표기]
JJK.EQUIP_STATS = {
  weapon: [
    ['dmgMult', 0.08, 0.22, '근접 데미지'],
    ['blackFlashAdd', 0.02, 0.07, '흑섬 확률'],
    ['skillPowerMult', 0.05, 0.15, '스킬 위력'],
    ['lifesteal', 0.03, 0.08, '흡혈'],
  ],
  armor: [
    ['hpMult', 0.10, 0.28, '최대 체력'],
    ['dmgTakenCut', 0.05, 0.15, '피해 감소'],
    ['speedMult', 0.03, 0.10, '이동 속도'],
  ],
  talisman: [
    ['ceMult', 0.10, 0.30, '최대 주력'],
    ['ceRegenMult', 0.10, 0.35, '주력 회복'],
    ['skillPowerMult', 0.06, 0.18, '스킬 위력'],
    ['healMult', 0.15, 0.40, '회복술 효율'],
  ],
};

// 등급별 붙는 스탯 개수 / 수치 배율 / 분해 값
JJK.EQUIP_RARITY = {
  3: { statCount: 1, mult: 1.0, sell: 25 },
  4: { statCount: 2, mult: 1.35, sell: 80 },
  5: { statCount: 3, mult: 1.8, sell: 250 },
};

let _equipSeq = 1;

// 랜덤 장비 생성
JJK.rollEquipment = function (rarity) {
  const slot = JJK.EQUIP_SLOTS[Math.floor(Math.random() * JJK.EQUIP_SLOTS.length)];
  const conf = JJK.EQUIP_RARITY[rarity];
  const pool = JJK.EQUIP_STATS[slot].slice();
  const stats = {};
  let score = 0;

  for (let i = 0; i < conf.statCount && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const st = pool.splice(idx, 1)[0];
    const val = (st[1] + Math.random() * (st[2] - st[1])) * conf.mult;
    stats[st[0]] = Math.round(val * 100) / 100;
    score += val * 100;
  }

  const bases = JJK.EQUIP_BASES[slot];
  const name = JJK.EQUIP_PREFIX[rarity] + ' ' + bases[Math.floor(Math.random() * bases.length)];

  return {
    uid: 'eq' + (_equipSeq++) + '_' + Math.floor(Math.random() * 1e6),
    slot: slot, rarity: rarity, name: name,
    stats: stats, score: Math.round(score),
  };
};

// 장비 스탯 → 사람이 읽는 문자열
JJK.equipStatText = function (item) {
  const label = {};
  for (const slot in JJK.EQUIP_STATS) for (const s of JJK.EQUIP_STATS[slot]) label[s[0]] = s[3];
  const parts = [];
  for (const k in item.stats) {
    parts.push((label[k] || k) + ' +' + Math.round(item.stats[k] * 100) + '%');
  }
  return parts.join(' · ');
};

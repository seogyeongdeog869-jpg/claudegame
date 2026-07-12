// ============================================================
//  data/skills.js — 뽑기 가능한 술식/스킬 (모두 패시브 강화)
//  보유하면 자동 적용되며, 중복 뽑기 시 레벨이 올라 효과가 누적된다.
//  mods 값은 "레벨당 가산 델타"다 (progress.js에서 합산 → 배율로 환산).
// ============================================================
JJK.SKILL_MAX_LEVEL = 5;

JJK.SKILLS = [
  // ---------------- 3급 ----------------
  { id: 'fist',    name: '강화 주먹',   rarity: 3, icon: 0xff8844, desc: '근접 데미지 +12%', mods: { dmgMult: 0.12 } },
  { id: 'swift',   name: '신속',       rarity: 3, icon: 0x33ffcc, desc: '이동 속도 +8%',   mods: { speedMult: 0.08 } },
  { id: 'flow',    name: '주력 순환',   rarity: 3, icon: 0x58c8ff, desc: '주력 회복 +25%', mods: { ceRegenMult: 0.25 } },
  { id: 'lightfoot', name: '경신술',    rarity: 3, icon: 0x88ffaa, desc: '대시 쿨타임 -18%', mods: { dashCd: 0.18 } },
  { id: 'vessel',  name: '주력 증폭',   rarity: 3, icon: 0x6688ff, desc: '최대 주력 +18%', mods: { ceMult: 0.18 } },

  // ---------------- 4급 ----------------
  { id: 'drain',   name: '흡혈술',      rarity: 4, icon: 0xff4477, desc: '준 데미지의 8%만큼 체력 회복', mods: { lifesteal: 0.08 } },
  { id: 'blackawaken', name: '흑섬 각성', rarity: 4, icon: 0xff2244, desc: '흑섬 확률 +8%p', mods: { blackFlashAdd: 0.08 } },
  { id: 'twinbolt', name: '이중 주력탄', rarity: 4, icon: 0x55ccff, desc: '주력탄 발사 수 +1', mods: { boltCountAdd: 1 } },
  { id: 'bulwark', name: '강막(剛膜)',   rarity: 4, icon: 0xffaa33, desc: '최대 체력 +15%', mods: { hpMult: 0.15 } },
  { id: 'burst',   name: '파열탄',      rarity: 4, icon: 0x66ddff, desc: '주력탄 위력 +30%', mods: { boltDmgMult: 0.30 } },
  { id: 'expand',  name: '확장 영역',   rarity: 4, icon: 0xaa66ff, desc: '영역전개 범위 +22%', mods: { domainRadiusMult: 0.22 } },

  // ---------------- 5급 ----------------
  { id: 'abyss',   name: '심연 영역',   rarity: 5, icon: 0x8a2be2, desc: '영역전개 초당 피해 +45%', mods: { domainDpsMult: 0.45 } },
  { id: 'binding', name: '천여주박',    rarity: 5, icon: 0xffcc33, desc: '근접 데미지 +22%, 속도 +8%', mods: { dmgMult: 0.22, speedMult: 0.08 } },
  { id: 'sixeyes', name: '육안(六眼)',   rarity: 5, icon: 0x99e6ff, desc: '흑섬 +12%p, 데미지 +10%, 주력회복 +20%', mods: { blackFlashAdd: 0.12, dmgMult: 0.10, ceRegenMult: 0.20 } },
];

JJK.getSkill = function (id) {
  return JJK.SKILLS.find((s) => s.id === id) || null;
};

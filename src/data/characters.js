// ============================================================
//  data/characters.js — 뽑기(계약) 가능한 주술사 10종 + 등급 정의
//  각 캐릭터는 고유 외형(머리/의상/오라/무기)과 스탯 배율, 패시브를 가진다.
//  stats: 곱연산 배율(기본 1.0) / passive.mods: 스킬과 같은 가산 델타
// ============================================================

// 등급(레어도) 정의 — UI 색상/이펙트에 공용으로 쓰인다
JJK.RARITY = {
  3: { key: 3, tag: 'R',   name: '3급',   color: '#5b9bd5', glow: 'rgba(91,155,213,.8)' },
  4: { key: 4, tag: 'SR',  name: '준특급', color: '#c77dff', glow: 'rgba(199,125,255,.85)' },
  5: { key: 5, tag: 'SSR', name: '특급',   color: '#ffd166', glow: 'rgba(255,209,102,.9)' },
};

JJK.CHARACTERS = [
  // ---------------- 3급 (기본/입문) ----------------
  {
    id: 'hayato', name: '하야토', title: '무명의 주술사', rarity: 3, starter: true,
    colors: { uniform: 0x1a1a2e, hair: 0x18120e, skin: 0xe8b890, aura: 0x66ccff },
    hairStyle: 'spiky', accessory: 'none',
    stats: { hp: 1.0, ce: 1.0, speed: 1.0, dmg: 1.0 },
    passive: { text: '균형 잡힌 기본기. 모든 능력치 표준.', mods: {} },
  },
  {
    id: 'rin', name: '린', title: '질풍의 신인', rarity: 3,
    colors: { uniform: 0x14323a, hair: 0x3a2a1a, skin: 0xf0c4a0, aura: 0x33ffcc },
    hairStyle: 'ponytail', accessory: 'none',
    stats: { hp: 0.92, ce: 1.0, speed: 1.18, dmg: 0.98 },
    passive: { text: '경신(輕身): 이동 속도가 빠르고 대시 회전이 빠르다.', mods: { dashCd: 0.15 } },
  },
  {
    id: 'kai', name: '카이', title: '완력의 씨름꾼', rarity: 3,
    colors: { uniform: 0x3a1a1a, hair: 0x0e0e0e, skin: 0xd9a884, aura: 0xff7744 },
    hairStyle: 'buzz', accessory: 'none',
    stats: { hp: 1.15, ce: 0.9, speed: 0.92, dmg: 1.12 },
    passive: { text: '강완(剛腕): 체력과 근접 위력이 높지만 다소 둔하다.', mods: {} },
  },

  // ---------------- 4급 (준특급) ----------------
  {
    id: 'yuki', name: '유키', title: '주력 순환술사', rarity: 4,
    colors: { uniform: 0x1a2e4a, hair: 0xdfe6ff, skin: 0xf0d0b0, aura: 0x58c8ff },
    hairStyle: 'bob', accessory: 'glasses',
    stats: { hp: 1.0, ce: 1.28, speed: 1.02, dmg: 1.05 },
    passive: { text: '주력 순환: 최대 주력이 크고 회복이 빠르다.', mods: { ceRegenMult: 0.35 } },
  },
  {
    id: 'ren', name: '렌', title: '발도(拔刀)의 검사', rarity: 4,
    colors: { uniform: 0x22201a, hair: 0x120e0a, skin: 0xe6b896, aura: 0xff3344 },
    hairStyle: 'long', accessory: 'katana',
    stats: { hp: 1.05, ce: 0.95, speed: 1.08, dmg: 1.2 },
    passive: { text: '발도술: 근접 위력이 높고 흑섬 확률이 오른다.', mods: { blackFlashAdd: 0.06 } },
  },
  {
    id: 'sora', name: '소라', title: '반전술의 치유사', rarity: 4,
    colors: { uniform: 0x1f3a2a, hair: 0x2a1f14, skin: 0xf2d2b6, aura: 0x66ff99 },
    hairStyle: 'bun', accessory: 'none',
    stats: { hp: 1.12, ce: 1.1, speed: 1.0, dmg: 0.95 },
    passive: { text: '반전술식 숙련: 회복 효율이 크게 오른다.', mods: { healMult: 0.6, ceRegenMult: 0.15 } },
  },
  {
    id: 'miku', name: '미쿠', title: '원사(遠射)의 술사', rarity: 4,
    colors: { uniform: 0x2a1a3a, hair: 0x5a3aa0, skin: 0xf0c8b0, aura: 0x9b6bff },
    hairStyle: 'ponytail', accessory: 'staff',
    stats: { hp: 0.95, ce: 1.15, speed: 1.05, dmg: 1.0 },
    passive: { text: '원사술: 주력탄 위력이 강하다.', mods: { boltDmgMult: 0.35 } },
  },

  // ---------------- 5급 (특급) ----------------
  {
    id: 'zero', name: '제로', title: '결계의 특급', rarity: 5,
    colors: { uniform: 0x0e0e1a, hair: 0xbfc4ff, skin: 0xe0c8d8, aura: 0xaa44ff },
    hairStyle: 'hood', accessory: 'cloak',
    stats: { hp: 1.18, ce: 1.35, speed: 1.05, dmg: 1.12 },
    passive: { text: '영역 지배: 영역전개 범위와 위력이 대폭 상승.', mods: { domainRadiusMult: 0.4, domainDpsMult: 0.5, ceRegenMult: 0.2 } },
  },
  {
    id: 'akari', name: '아카리', title: '흑섬의 특급', rarity: 5,
    colors: { uniform: 0x2a0a1a, hair: 0xd01a4a, skin: 0xf0c0a8, aura: 0xff1a4a },
    hairStyle: 'long', accessory: 'katana',
    stats: { hp: 1.1, ce: 1.05, speed: 1.15, dmg: 1.32 },
    passive: { text: '흑섬 각성: 흑섬 확률이 크게 오르고 위력이 높다.', mods: { blackFlashAdd: 0.14, dmgMult: 0.08 } },
  },
  {
    id: 'onimaru', name: '오니마루', title: '양의 특급주술사', rarity: 5,
    colors: { uniform: 0x1a1410, hair: 0xf0f0f0, skin: 0xe8c0a0, aura: 0xffd166 },
    hairStyle: 'spiky', accessory: 'aura_king',
    stats: { hp: 1.3, ce: 1.3, speed: 1.18, dmg: 1.3 },
    passive: { text: '양(兩): 모든 능력이 최상급인 완성형 주술사.', mods: { blackFlashAdd: 0.06, ceRegenMult: 0.2 } },
  },
];

// id로 캐릭터 정의 찾기
JJK.getCharacter = function (id) {
  return JJK.CHARACTERS.find((c) => c.id === id) || JJK.CHARACTERS[0];
};

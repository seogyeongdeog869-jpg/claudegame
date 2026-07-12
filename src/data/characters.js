// ============================================================
//  data/characters.js — 뽑기(계약) 캐릭터 10인
//  각 캐릭터는 "고유 스킬 3개 + 전용 영역전개"를 가지며,
//  숙련도(마스터리) 레벨이 오를수록 순차적으로 해금된다.
//    스킬1: Lv.1  /  스킬2: Lv.3  /  스킬3: Lv.5  /  영역전개: Lv.7
//  해금 전에는 주먹질(좌클릭)밖에 못 한다.
//
//  skill.type 종류 (techniques.js가 해석):
//   strike     전방 강타 (hits로 연타)      projectile 투사체 (count/pierce/homing)
//   pull       전방 한 점으로 끌어당김       repel      주변 밀쳐내기 폭발
//   beam       관통 광선                    stun       범위 정지
//   summon     유도 식신 소환               buff       일시 자기 강화
//   swap       적과 위치 교환               explosion  조준 지점 폭발
// ============================================================

JJK.RARITY = {
  3: { key: 3, tag: 'R',   name: '1급',   color: '#5b9bd5', glow: 'rgba(91,155,213,.8)' },
  4: { key: 4, tag: 'SR',  name: '준특급', color: '#c77dff', glow: 'rgba(199,125,255,.85)' },
  5: { key: 5, tag: 'SSR', name: '특급',   color: '#ffd166', glow: 'rgba(255,209,102,.9)' },
};

// 숙련도 레벨 임계값 (누적 XP → Lv.1~8)  /  해금 레벨
JJK.MASTERY_XP = [0, 15, 40, 80, 140, 220, 320];   // index i => Lv.(i+1)
JJK.UNLOCK_LV = { s1: 1, s2: 3, s3: 5, domain: 7 };

JJK.CHARACTERS = [
  // ================= R (1급) =================
  {
    id: 'yuji', name: '이타도리 유지', title: '흑섬의 신동', rarity: 3, starter: true,
    colors: { uniform: 0x1a1a2e, hair: 0xd87a8a, skin: 0xe8b890, aura: 0xff6655 },
    hairStyle: 'spiky', accessory: 'none',
    stats: { hp: 1.08, ce: 0.9, speed: 1.06, dmg: 1.1 },
    passive: { text: '타고난 육체: 흑섬 확률 +4%p', mods: { blackFlashAdd: 0.04 } },
    skills: [
      { name: '발경(發勁)', type: 'strike', cost: 10, cd: 3, dmg: 36, range: 3.8, arc: 1.6, knock: 14, desc: '주력이 뒤늦게 터지는 강권' },
      { name: '연속 발경', type: 'strike', cost: 18, cd: 6, dmg: 15, hits: 4, interval: 0.12, range: 3.8, arc: 1.4, knock: 5, desc: '전방 4연타 러시' },
      { name: '흑섬 집중', type: 'buff', cost: 24, cd: 18, duration: 8, bfAdd: 0.30, dmgMult: 0.2, desc: '8초간 흑섬 +30%p, 근접 +20%' },
    ],
    domain: { name: '주저(呪詛)의 잔향', color: 0x5a1020, radius: 24, dps: 24, slow: 0.5 },
  },
  {
    id: 'maki', name: '젠인 마키', title: '주구의 달인', rarity: 3,
    colors: { uniform: 0x14323a, hair: 0x1e3a2a, skin: 0xf0c4a0, aura: 0x33ffcc },
    hairStyle: 'ponytail', accessory: 'spear',
    stats: { hp: 1.0, ce: 0.85, speed: 1.15, dmg: 1.15 },
    passive: { text: '천여주박: 이동/근접이 강하다', mods: { speedMult: 0.05 } },
    skills: [
      { name: '유운 찌르기', type: 'strike', cost: 8, cd: 2.5, dmg: 30, range: 5.5, arc: 0.8, knock: 10, desc: '창으로 먼 거리를 꿰뚫는다' },
      { name: '비도 투척', type: 'projectile', cost: 14, cd: 5, dmg: 22, count: 3, spread: 0.22, speed: 40, size: 0.22, color: 0xbfd8e0, desc: '단도 3자루 투척' },
      { name: '주구 해방', type: 'buff', cost: 22, cd: 16, duration: 10, dmgMult: 0.4, desc: '10초간 근접 +40%' },
    ],
    domain: { name: '무주계(無呪界)', color: 0x0a3a2a, radius: 24, dps: 22, slow: 0.45 },
  },
  {
    id: 'panda', name: '판다', title: '돌연변이 주해', rarity: 3,
    colors: { uniform: 0x22252a, hair: 0x111111, skin: 0xf2f2f2, aura: 0xffffff },
    hairStyle: 'ears', accessory: 'none',
    stats: { hp: 1.25, ce: 0.8, speed: 0.95, dmg: 1.1 },
    passive: { text: '단단한 몸: 받는 피해 -10%', mods: { dmgTakenCut: 0.10 } },
    skills: [
      { name: '철퇴 아암', type: 'strike', cost: 10, cd: 3.5, dmg: 42, range: 3.4, arc: 1.8, knock: 20, desc: '묵직한 일격' },
      { name: '드러밍 비트', type: 'repel', cost: 20, cd: 8, dmg: 26, radius: 8, knock: 24, desc: '주변을 밀쳐내는 충격파' },
      { name: '고릴라 모드', type: 'buff', cost: 26, cd: 18, duration: 8, dmgMult: 0.5, desc: '8초간 근접 +50%' },
    ],
    domain: { name: '철혈(鐵血)의 영역', color: 0x2a2a30, radius: 22, dps: 24, slow: 0.5 },
  },

  // ================= SR (준특급) =================
  {
    id: 'megumi', name: '후시구로 메구미', title: '십종영법술사', rarity: 4,
    colors: { uniform: 0x101828, hair: 0x0e1420, skin: 0xe8c0a0, aura: 0x3a6bff },
    hairStyle: 'spiky', accessory: 'none',
    stats: { hp: 1.0, ce: 1.15, speed: 1.05, dmg: 0.95 },
    passive: { text: '그림자의 축복: 주력 회복 +20%', mods: { ceRegenMult: 0.20 } },
    skills: [
      { name: '옥견(玉犬)', type: 'summon', cost: 16, cd: 6, dmg: 26, count: 2, speed: 18, color: 0x222630, desc: '유도 식신 늑대 2마리' },
      { name: '누에(鵺)', type: 'summon', cost: 26, cd: 10, dmg: 55, count: 1, speed: 22, size: 0.6, color: 0x4a3aff, desc: '뇌격을 두른 대형 식신' },
      { name: '그림자 잠행', type: 'buff', cost: 18, cd: 14, duration: 6, speedMult: 0.5, desc: '6초간 이동 +50%' },
    ],
    domain: { name: '감할저성(嵌合暗翳庭)', color: 0x060a18, radius: 26, dps: 26, slow: 0.4 },
  },
  {
    id: 'nobara', name: '쿠기사키 노바라', title: '추심(追心)의 주술사', rarity: 4,
    colors: { uniform: 0x2a1626, hair: 0xc46a3a, skin: 0xf0c8b0, aura: 0xff8a4a },
    hairStyle: 'bob', accessory: 'hammer',
    stats: { hp: 0.95, ce: 1.1, speed: 1.05, dmg: 1.0 },
    passive: { text: '못과 망치: 투사체 위력 +10%', mods: { skillPowerMult: 0.10 } },
    skills: [
      { name: '못 발사', type: 'projectile', cost: 10, cd: 2.5, dmg: 28, count: 1, speed: 55, pierce: true, size: 0.18, color: 0xd0d0d0, desc: '관통하는 주력 못' },
      { name: '못 세례', type: 'projectile', cost: 22, cd: 7, dmg: 18, count: 5, spread: 0.35, speed: 45, size: 0.18, color: 0xd0d0d0, desc: '부채꼴 5연발' },
      { name: '공명(共鳴)', type: 'explosion', cost: 30, cd: 10, dmg: 70, range: 30, radius: 6, color: 0xff8a4a, desc: '조준 지점을 저주로 꿰뚫는다' },
    ],
    domain: { name: '추심의 영역', color: 0x3a1408, radius: 24, dps: 26, slow: 0.45 },
  },
  {
    id: 'inumaki', name: '이누마키 토게', title: '언령사(言靈師)', rarity: 4,
    colors: { uniform: 0x1c1c26, hair: 0xe8e2da, skin: 0xecc8a8, aura: 0xbfa0ff },
    hairStyle: 'bob', accessory: 'collar',
    stats: { hp: 0.9, ce: 1.2, speed: 1.05, dmg: 0.9 },
    passive: { text: '언령의 목: 최대 주력 +10%', mods: { ceMult: 0.10 } },
    skills: [
      { name: '「멈춰라」', type: 'stun', cost: 18, cd: 8, dmg: 8, radius: 12, duration: 2.5, desc: '주변의 저주를 정지시킨다' },
      { name: '「날아가라」', type: 'repel', cost: 22, cd: 8, dmg: 24, radius: 10, knock: 34, desc: '언령으로 날려버린다' },
      { name: '「터져라」', type: 'explosion', cost: 32, cd: 11, dmg: 80, range: 26, radius: 8, color: 0xbfa0ff, desc: '조준 지점 대폭발' },
    ],
    domain: { name: '언령만뢰(言靈萬雷)', color: 0x201040, radius: 25, dps: 26, slow: 0.4 },
  },
  {
    id: 'todo', name: '토도 아오이', title: '부기우기', rarity: 4,
    colors: { uniform: 0x241c14, hair: 0x14100c, skin: 0xd9a884, aura: 0xffca3a },
    hairStyle: 'buzz', accessory: 'none',
    stats: { hp: 1.15, ce: 1.0, speed: 1.1, dmg: 1.15 },
    passive: { text: '전투광: 흑섬 확률 +5%p', mods: { blackFlashAdd: 0.05 } },
    skills: [
      { name: '열혈권', type: 'strike', cost: 10, cd: 3, dmg: 36, range: 3.6, arc: 1.5, knock: 14, desc: '기백이 실린 정권' },
      { name: '부기우기', type: 'swap', cost: 16, cd: 7, dmg: 12, range: 16, stunSec: 1.0, desc: '손뼉 — 적과 위치 교환' },
      { name: '최량의 브라더', type: 'buff', cost: 26, cd: 18, duration: 9, dmgMult: 0.35, bfAdd: 0.10, desc: '9초간 근접 +35%, 흑섬 +10%p' },
    ],
    domain: { name: '위풍당당(威風堂堂)', color: 0x3a2a08, radius: 24, dps: 26, slow: 0.45 },
  },

  // ================= SSR (특급) =================
  {
    id: 'gojo', name: '고죠 사토루', title: '최강의 주술사', rarity: 5,
    colors: { uniform: 0x101018, hair: 0xf0f6ff, skin: 0xf0d0b8, aura: 0x66d0ff },
    hairStyle: 'spiky', accessory: 'blindfold',
    stats: { hp: 1.05, ce: 1.4, speed: 1.15, dmg: 1.05 },
    passive: { text: '무하한 주술: 받는 피해 -30%, 주력 회복 +25%', mods: { dmgTakenCut: 0.30, ceRegenMult: 0.25 } },
    skills: [
      { name: '술식 순전 「아오(蒼)」', type: 'pull', cost: 16, cd: 5, dmg: 14, dist: 12, radius: 10, strength: 30, color: 0x2255ff, desc: '허공의 한 점으로 끌어당긴다' },
      { name: '술식 반전 「아카(赫)」', type: 'repel', cost: 28, cd: 8, dmg: 50, radius: 11, knock: 36, color: 0xff3a3a, desc: '발산하는 붉은 충격' },
      { name: '허식 「무라사키(茈)」', type: 'beam', cost: 55, cd: 16, dmg: 170, range: 46, width: 4.5, color: 0xc060ff, desc: '가상의 질량을 쏘아낸다' },
    ],
    domain: { name: '무량공처(無量空処)', color: 0x0a1030, radius: 30, dps: 30, slow: 0, stun: true },
  },
  {
    id: 'yuta', name: '옷코츠 유타', title: '리카의 계약자', rarity: 5,
    colors: { uniform: 0x14141e, hair: 0x1a1a22, skin: 0xf0d0b8, aura: 0xa0b8ff },
    hairStyle: 'bob', accessory: 'katana',
    stats: { hp: 1.15, ce: 1.3, speed: 1.1, dmg: 1.2 },
    passive: { text: '막대한 주력: 최대 주력 +15%, 회복술 +40%', mods: { ceMult: 0.15, healMult: 0.4 } },
    skills: [
      { name: '리카의 일격', type: 'strike', cost: 14, cd: 4, dmg: 55, range: 4.5, arc: 1.6, knock: 22, desc: '이형의 팔이 후려친다' },
      { name: '순애의 검', type: 'projectile', cost: 24, cd: 7, dmg: 60, count: 1, speed: 38, pierce: true, size: 0.5, color: 0xa0b8ff, desc: '주력을 두른 참격파' },
      { name: '리카 현현', type: 'buff', cost: 36, cd: 20, duration: 10, dmgMult: 0.6, desc: '10초간 근접 +60%' },
    ],
    domain: { name: '진애상전(眞愛相傳)', color: 0x101a3a, radius: 28, dps: 32, slow: 0.35 },
  },
  {
    id: 'sukuna', name: '료멘 스쿠나', title: '주술의 왕', rarity: 5,
    colors: { uniform: 0x1a0c0c, hair: 0xd88a8a, skin: 0xe0b090, aura: 0xff2222 },
    hairStyle: 'spiky', accessory: 'tattoo',
    stats: { hp: 1.2, ce: 1.3, speed: 1.15, dmg: 1.3 },
    passive: { text: '주왕의 격: 근접 +15%, 흑섬 +6%p', mods: { dmgMult: 0.15, blackFlashAdd: 0.06 } },
    skills: [
      { name: '참격 「해(解)」', type: 'projectile', cost: 14, cd: 3, dmg: 34, count: 1, speed: 50, pierce: true, size: 0.45, color: 0xff4444, desc: '보이지 않는 참격' },
      { name: '주촉 「첩(捷)」', type: 'strike', cost: 20, cd: 6, dmg: 14, hits: 5, interval: 0.1, range: 4.0, arc: 1.5, knock: 4, desc: '난도질 5연격' },
      { name: '개(開) 「화염시」', type: 'explosion', cost: 40, cd: 14, dmg: 120, range: 32, radius: 9, color: 0xff6a1a, desc: '업화의 화살' },
    ],
    domain: { name: '복마어주자(伏魔御廚子)', color: 0x2a0505, radius: 42, dps: 42, slow: 1 },
  },
];

JJK.getCharacter = function (id) {
  return JJK.CHARACTERS.find((c) => c.id === id) || JJK.CHARACTERS[0];
};

// 누적 XP → 숙련도 레벨 (1~8)
JJK.masteryLevel = function (xp) {
  let lv = 1;
  for (let i = 1; i < JJK.MASTERY_XP.length; i++) if (xp >= JJK.MASTERY_XP[i]) lv = i + 1;
  return Math.min(lv, 8);
};
// 다음 레벨까지 진행률 0~1 (만렙이면 1)
JJK.masteryProgress = function (xp) {
  const lv = JJK.masteryLevel(xp);
  if (lv >= JJK.MASTERY_XP.length + 1) return 1;
  const cur = JJK.MASTERY_XP[lv - 1];
  const next = JJK.MASTERY_XP[lv];
  if (next == null) return 1;
  return JJK.Utils.clamp((xp - cur) / (next - cur), 0, 1);
};

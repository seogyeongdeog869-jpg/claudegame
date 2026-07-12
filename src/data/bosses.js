// ============================================================
//  data/bosses.js — 특급 저주(보스) 5종 + 전용 지역(아레나) 좌표
//  보스는 오직 arena 좌표 부근의 특별 지역에서만 출현한다.
//  patterns: 그 보스가 사용하는 공격 패턴 목록 (boss.js가 해석)
//  style:  모델 외형 변형 키
// ============================================================
JJK.BOSS_TRIGGER = 46;   // 아레나 중심에서 이 거리 안에 들면 보스 출현
JJK.BOSS_LEAVE = 95;     // 이 거리보다 멀어지면 전투 취소(보스 리셋)

JJK.BOSSES = [
  {
    id: 'executioner', name: '참수귀', title: '단두(斷頭)의 특급저주',
    style: 'brute', color: 0x7a1f1f, accent: 0xffca3a,
    scale: 3.4, hp: 2600, contactDamage: 24, moveSpeed: 6.0, reward: 900,
    arena: { x: 250, z: 10 },
    patterns: ['charge', 'slam', 'slam'],
    desc: '거대한 낫을 휘두르는 완력형. 돌진과 내려찍기로 압박한다.',
  },
  {
    id: 'plague', name: '역병모', title: '창궐(猖獗)의 특급저주',
    style: 'plague', color: 0x2f5a2a, accent: 0x9bff5a,
    scale: 3.0, hp: 2200, contactDamage: 16, moveSpeed: 4.6, reward: 950,
    arena: { x: -260, z: 40 },
    patterns: ['summon', 'volley', 'summon'],
    desc: '하급 저주를 끝없이 소환하고 독 주력탄을 뿌린다.',
  },
  {
    id: 'spiral', name: '나선귀', title: '나선(螺旋)의 특급저주',
    style: 'spiral', color: 0x4a2a7a, accent: 0xc77dff,
    scale: 2.8, hp: 2400, contactDamage: 18, moveSpeed: 5.2, reward: 1000,
    arena: { x: 70, z: 285 },
    patterns: ['volley', 'charge', 'volley'],
    desc: '나선형 주력탄을 난사하며 순간적으로 파고든다.',
  },
  {
    id: 'inferno', name: '화염귀', title: '업화(業火)의 특급저주',
    style: 'inferno', color: 0x8a2a10, accent: 0xff7a1a,
    scale: 3.2, hp: 2800, contactDamage: 22, moveSpeed: 4.8, reward: 1100,
    arena: { x: -210, z: -240 },
    patterns: ['novapulse', 'slam', 'volley'],
    desc: '업화의 파동을 방출한다. 폭발 반경 밖으로 피해야 한다.',
  },
  {
    id: 'onigami', name: '오니가미', title: '왕(王)의 특급저주',
    style: 'king', color: 0x1a1420, accent: 0xffd166,
    scale: 4.2, hp: 4200, contactDamage: 30, moveSpeed: 5.6, reward: 2000,
    arena: { x: 300, z: -300 },
    patterns: ['charge', 'volley', 'slam', 'summon', 'novapulse'],
    desc: '모든 패턴을 구사하는 저주의 왕. 최강의 시험.',
  },
];

JJK.getBoss = function (id) {
  return JJK.BOSSES.find((b) => b.id === id) || null;
};

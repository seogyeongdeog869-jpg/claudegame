/* 운빨존망겜 — core/data.js
 * Every content table + balance constant (all magic numbers live here). DOM-free.
 * Ids are contracts shared with SPRITES / RENDER / UI / AUDIO — never rename them. */
(function (UB) {
  'use strict';

  // ── Rarities ────────────────────────────────────────────────
  var RARITY = [
    { r: 0, key: 'common', name: '일반', color: '#c9d1d9', glow: '#ffffff' },
    { r: 1, key: 'rare',   name: '희귀', color: '#4da3ff', glow: '#8fd0ff' },
    { r: 2, key: 'epic',   name: '영웅', color: '#b46bff', glow: '#e0b8ff' },
    { r: 3, key: 'legend', name: '전설', color: '#ffb526', glow: '#ffe9a8' },
    { r: 4, key: 'myth',   name: '신화', color: '#ff4d6d', glow: '#ffb3c1' }
  ];

  // ── Unit lines ──────────────────────────────────────────────
  var LINES = {
    A: { name: '사수', color: '#5ad16a' },
    B: { name: '폭발', color: '#ff7b39' },
    C: { name: '냉기', color: '#4fd2ff' },
    D: { name: '번개', color: '#ffd640' },
    E: { name: '행운', color: '#ff8ad8' },
    M: { name: '신화', color: '#ff4d6d' }
  };

  // ── Units ───────────────────────────────────────────────────
  // Core fields: id, name, r, line, atk, aspd (attacks/s), range (field units from slot centre),
  //   dmg: 'phys'|'magic'|'true', fx (projectile key), role (short tag), desc (one sentence), look (art brief).
  // Specials (all optional):
  //   splash r · splashMul · aoeFx           — damage everything within r of the target
  //   slow p · slowT s                       — movement slow (strongest wins)
  //   stun chance · stunT s
  //   burn dps-fraction-of-hit · burnT s     — magic DoT   |  poison … · poisonT — true DoT
  //   shred armour/hit · shredMax cap         — armour shred (stacks up to cap; strongest wins)
  //   crit chance · critMul
  //   coinHit chance · coinHitV               — coins per attack   |  coinKill chance · coinKillV — on kill
  //   multi n                                 — n separate targets per attack
  //   chain n · chainFall · chainR            — n hits total, ×chainFall per jump, jump range
  //   target 'hp'                             — highest current HP instead of furthest along the path
  //   every N · everyKind 'meteor'|'freeze'|'smite' · everyMul · everyR · everyFx · freezeT
  //   auraNb aspd bonus (8 neighbour slots)   |  auraAspd · auraDmg — every own unit (does not stack)
  //   auraSlow p (whole own field)            |  tstopCd · tstopT — periodic TIME STOP (stun all)
  //   bhCd · bhMul · bhR · bhPull             — periodic black hole at the densest spot
  //   dice true · dice6Coin · dice6R          — ×1–6 damage per hit; a 6 = coins + splash
  //   luckBonus n                             — +n luck level while on board (does not stack)
  //   execute hp-fraction                      — instantly kills non-boss targets under that HP fraction
  var UNIT_DEFS = [
    // ── 일반 (common)
    { id: 'archer', name: '꼬마 궁수', r: 0, line: 'A', atk: 11, aspd: 1.2, range: 260, dmg: 'phys', fx: 'arrow',
      role: '단일 딜러', desc: '작은 활로 가장 앞선 몬스터를 콕콕 쏘는 든든한 막내예요.',
      look: 'small kid, green hood, wooden bow' },
    { id: 'bomber', name: '폭탄병', r: 0, line: 'B', atk: 11, aspd: 0.7, range: 240, dmg: 'phys', fx: 'bomb',
      splash: 55, aoeFx: 'explode',
      role: '광역', desc: '불붙은 폭탄을 던져 주변 몬스터까지 한꺼번에 날려버려요.',
      look: 'round tin helmet, holds black bomb w/ lit fuse' },
    { id: 'frost', name: '눈꽃요정', r: 0, line: 'C', atk: 7, aspd: 1.0, range: 250, dmg: 'magic', fx: 'ice',
      slow: 0.25, slowT: 1.5,
      role: '감속', desc: '눈꽃 마법으로 맞은 몬스터를 1.5초 동안 25% 느리게 해요.',
      look: 'tiny fairy, ice-blue, wings, snowflake wand' },
    { id: 'hammer', name: '망치돌이', r: 0, line: 'D', atk: 17, aspd: 0.75, range: 235, dmg: 'phys', fx: 'hammer',
      stun: 0.10, stunT: 0.4,
      role: '기절', desc: '커다란 나무망치로 내려쳐 10% 확률로 몬스터를 기절시켜요.',
      look: 'stocky kid, orange cap, huge wooden mallet' },
    { id: 'luckycat', name: '복냥이', r: 0, line: 'E', atk: 8, aspd: 1.0, range: 245, dmg: 'magic', fx: 'coin',
      coinHit: 0.08, coinHitV: 1,
      role: '재화', desc: '공격할 때마다 8% 확률로 코인 1개를 물어와요. 냥!',
      look: 'white beckoning cat, red collar, gold bell, raised paw' },

    // ── 희귀 (rare)
    { id: 'crossbow', name: '석궁 사수', r: 1, line: 'A', atk: 24, aspd: 1.6, range: 280, dmg: 'phys', fx: 'bolt',
      role: '단일 딜러', desc: '빠른 연사로 강철 볼트를 쏟아붓는 정예 사수예요.',
      look: 'steel helmet, crossbow, blue tabard' },
    { id: 'pyro', name: '화염술사', r: 1, line: 'B', atk: 24, aspd: 0.8, range: 255, dmg: 'magic', fx: 'fire',
      splash: 65, aoeFx: 'explode', burn: 0.3, burnT: 3,
      role: '광역·화상', desc: '불덩이를 터뜨려 범위 피해를 주고 3초간 타오르는 화상을 남겨요.',
      look: 'red robe, flame-tipped staff' },
    { id: 'witch', name: '서리마녀', r: 1, line: 'C', atk: 12, aspd: 1.0, range: 265, dmg: 'magic', fx: 'frostorb',
      splash: 50, aoeFx: 'frostnova', slow: 0.35, slowT: 2,
      role: '광역 감속', desc: '얼음 구슬을 던져 주변 몬스터를 2초 동안 35% 느리게 해요.',
      look: 'pointy blue hat, ice orb' },
    { id: 'knight', name: '철퇴기사', r: 1, line: 'D', atk: 42, aspd: 0.8, range: 240, dmg: 'phys', fx: 'mace',
      stun: 0.15, stunT: 0.6,
      role: '기절', desc: '묵직한 철퇴 한 방! 15% 확률로 0.6초 동안 기절시켜요.',
      look: 'armored knight, spiked mace, blue plume' },
    { id: 'gambler', name: '타짜냥', r: 1, line: 'E', atk: 19, aspd: 1.2, range: 265, dmg: 'phys', fx: 'card',
      crit: 0.25, critMul: 3, coinKill: 0.2, coinKillV: 2,
      role: '치명·재화', desc: '25% 확률로 3배 치명타! 처치하면 20% 확률로 코인 2개를 챙겨요.',
      look: 'cat in black fedora + vest, fan of cards' },

    // ── 영웅 (epic)
    { id: 'sniper', name: '저격수', r: 2, line: 'A', atk: 230, aspd: 0.45, range: 600, dmg: 'phys', fx: 'snipe',
      target: 'hp', crit: 0.2, critMul: 2,
      role: '보스 저격', desc: '맵 끝까지 닿는 사거리로 체력이 가장 높은 적을 노려 저격해요.',
      look: 'ghillie hood, long rifle, scope glint' },
    { id: 'cannon', name: '대포장군', r: 2, line: 'B', atk: 90, aspd: 0.6, range: 300, dmg: 'phys', fx: 'cannon',
      splash: 90, aoeFx: 'explode',
      role: '광역', desc: '대포알 한 방으로 넓은 범위를 쑥대밭으로 만들어요.',
      look: 'mustached general riding a small cannon' },
    { id: 'blizzard', name: '눈보라 정령', r: 2, line: 'C', atk: 32, aspd: 1.0, range: 285, dmg: 'magic', fx: 'frostnova',
      splash: 100, aoeFx: 'frostnova', slow: 0.4, slowT: 2,
      role: '광역 감속', desc: '눈보라를 일으켜 넓은 범위에 피해를 주고 40% 감속시켜요.',
      look: 'swirling ice elemental with crystal core' },
    { id: 'thunder', name: '천둥술사', r: 2, line: 'D', atk: 72, aspd: 0.9, range: 300, dmg: 'magic', fx: 'lightning',
      chain: 4, chainFall: 0.85, chainR: 170, stun: 0.2, stunT: 0.5,
      role: '연쇄·기절', desc: '번개가 4마리에게 튕기며 20% 확률로 기절시켜요.',
      look: 'wizard, spiky yellow hair, lightning staff' },
    { id: 'toad', name: '황금두꺼비', r: 2, line: 'E', atk: 52, aspd: 1.0, range: 275, dmg: 'magic', fx: 'poison',
      poison: 0.5, poisonT: 3, shred: 15, shredMax: 45, coinKill: 1, coinKillV: 1,
      role: '방깎·독', desc: '독침으로 방어력을 깎고(최대 −45) 처치할 때마다 코인을 뱉어요.',
      look: 'fat golden toad, coin in mouth' },

    // ── 전설 (legend)
    { id: 'windarcher', name: '바람의 궁수', r: 3, line: 'A', atk: 170, aspd: 1.5, range: 340, dmg: 'phys', fx: 'windarrow',
      multi: 3,
      role: '다중 사격', desc: '바람을 실은 화살을 한 번에 3마리에게 날려요.',
      look: 'elf archer, flowing green cape, glowing bow' },
    { id: 'meteor', name: '메테오 마법사', r: 3, line: 'B', atk: 140, aspd: 0.8, range: 330, dmg: 'magic', fx: 'fireball',
      splash: 70, aoeFx: 'explode', every: 3, everyKind: 'meteor', everyMul: 4, everyR: 140, everyFx: 'meteor',
      role: '광역 폭딜', desc: '3번째 공격마다 하늘에서 4배 위력의 거대한 메테오를 떨어뜨려요!',
      look: 'archmage, star-spangled purple hat, orange robe' },
    { id: 'icequeen', name: '빙결여왕', r: 3, line: 'C', atk: 115, aspd: 1.0, range: 320, dmg: 'magic', fx: 'icebeam',
      slow: 0.5, slowT: 2, every: 4, everyKind: 'freeze', everyMul: 1, everyR: 120, everyFx: 'freeze', freezeT: 1,
      role: '빙결', desc: '50% 감속에, 4번째 공격마다 주변을 1초 동안 통째로 얼려버려요.',
      look: 'queen, ice crown, white-blue gown' },
    { id: 'stormlord', name: '폭풍군주', r: 3, line: 'D', atk: 165, aspd: 1.0, range: 340, dmg: 'magic', fx: 'storm',
      chain: 6, chainFall: 0.88, chainR: 180, stun: 0.25, stunT: 0.6,
      role: '연쇄·기절', desc: '폭풍 번개가 6마리에게 튕기며 25% 확률로 기절시켜요.',
      look: 'armored lord, storm cloud floating above' },
    { id: 'fortune', name: '행운의 여신', r: 3, line: 'E', atk: 120, aspd: 1.0, range: 320, dmg: 'magic', fx: 'star',
      auraNb: 0.2, coinHit: 0.1, coinHitV: 3,
      role: '버프·재화', desc: '주변 8칸 아군의 공격 속도를 20% 올리고, 공격 시 10% 확률로 코인 3개!',
      look: 'goddess with golden halo + fortune wheel' },

    // ── 신화 (myth)
    { id: 'dragon', name: '드래곤 로드', r: 4, line: 'M', atk: 700, aspd: 0.7, range: 380, dmg: 'magic', fx: 'dragonfire',
      splash: 160, aoeFx: 'dragonfire', burn: 0.5, burnT: 4,
      role: '광역 화염', desc: '거대한 화염 숨결로 넓은 범위를 불바다로 만들고 강한 화상을 남겨요.',
      look: 'baby red dragon w/ knight helmet rider, horns, wings' },
    { id: 'chrono', name: '시간술사', r: 4, line: 'M', atk: 800, aspd: 1.0, range: 400, dmg: 'magic', fx: 'clock',
      auraSlow: 0.25, tstopCd: 8, tstopT: 1.5,
      role: '시간 정지', desc: '필드의 모든 몬스터를 25% 느리게 하고, 8초마다 1.5초간 시간을 멈춰요.',
      look: 'hooded mage with giant golden clock behind' },
    { id: 'zeus', name: '천둥신', r: 4, line: 'M', atk: 420, aspd: 0.9, range: 420, dmg: 'magic', fx: 'zeus',
      chain: 12, chainFall: 0.92, chainR: 200, stun: 0.3, stunT: 0.7,
      role: '연쇄 번개', desc: '12마리에게 튕기는 신의 번개로 몬스터 떼를 쓸어버려요.',
      look: 'bearded sky god, white toga, golden bolt' },
    { id: 'assassin', name: '그림자 암살자', r: 4, line: 'M', atk: 650, aspd: 1.3, range: 360, dmg: 'true', fx: 'slash',
      crit: 0.4, critMul: 4, execute: 0.12,
      role: '처형', desc: '방어 무시 치명타 연타! 체력 12% 미만인 일반 몬스터는 즉시 처형해요.',
      look: 'ninja, purple scarf, twin daggers, glowing eyes' },
    { id: 'casinoking', name: '카지노 킹', r: 4, line: 'M', atk: 400, aspd: 1.0, range: 360, dmg: 'magic', fx: 'dice',
      dice: true, dice6Coin: 5, dice6R: 100, luckBonus: 1, aoeFx: 'dice6',
      role: '주사위', desc: '공격마다 주사위 배율 ×1~6! 6이 나오면 코인과 대폭발, 소환 운도 +1.',
      look: 'portly king, gold suit, crown, giant dice' },
    { id: 'plague', name: '역병 박사', r: 4, line: 'M', atk: 150, aspd: 1.0, range: 360, dmg: 'magic', fx: 'plague',
      splash: 110, aoeFx: 'poison', poison: 0.6, poisonT: 4, shred: 60, shredMax: 60,
      role: '방깎·독구름', desc: '독구름으로 주변 몬스터의 방어력을 60 깎고 강한 독 피해를 줘요.',
      look: 'plague-doctor beak mask, green lantern' },
    { id: 'paladin', name: '성기사', r: 4, line: 'M', atk: 200, aspd: 1.0, range: 350, dmg: 'phys', fx: 'holy',
      auraAspd: 0.15, auraDmg: 0.15, every: 5, everyKind: 'smite', everyMul: 2.5, everyR: 130, everyFx: 'smite',
      role: '전체 버프', desc: '모든 아군의 공격력·공격 속도 +15%! 5번째 공격마다 신성 강타.',
      look: 'golden armored paladin, shield + glowing sword' },
    { id: 'voidmage', name: '공허술사', r: 4, line: 'M', atk: 500, aspd: 0.8, range: 400, dmg: 'magic', fx: 'void',
      bhCd: 6, bhMul: 7, bhR: 150, bhPull: 150,
      role: '블랙홀', desc: '6초마다 몬스터가 가장 많은 곳에 블랙홀을 열어 큰 피해를 주고 뒤로 끌어당겨요.',
      look: 'dark-violet robed mage, swirling void orb, starry cloak' }
  ];

  var UNITS = {}, UNIT_LIST = [], BY_RARITY = [[], [], [], [], []], UNIT_INDEX = {};
  UNIT_DEFS.forEach(function (u) { UNITS[u.id] = u; });
  UNIT_DEFS.slice().sort(function (a, b) {
    return a.r - b.r || ('ABCDEM'.indexOf(a.line) - 'ABCDEM'.indexOf(b.line));
  }).forEach(function (u, i) {
    UNIT_LIST.push(u);
    UNIT_INDEX[u.id] = i;
    BY_RARITY[u.r].push(u.id);
  });

  // ── Myth recipes (1 copy of each ingredient is consumed) ─────
  // Every recipe needs a 전설 (first myth lands ≈ W20–30, DESIGN §4). 역병 박사: the wind (바람의 궁수) carries the
  // toad's poison cloud; 성기사: the goddess (행운의 여신) blesses a knight. Each 전설 now feeds two recipes except
  // 빙결여왕 (chrono only) and each 영웅 feeds one or two — sharing makes "which myth?" a real choice.
  var RECIPES = {
    dragon:     ['meteor', 'cannon', 'pyro', 'bomber'],
    chrono:     ['icequeen', 'blizzard', 'witch', 'frost'],
    zeus:       ['stormlord', 'thunder', 'knight', 'hammer'],
    assassin:   ['windarcher', 'sniper', 'crossbow', 'archer'],
    casinoking: ['fortune', 'toad', 'gambler', 'luckycat'],
    plague:     ['windarcher', 'toad', 'pyro', 'frost'],
    paladin:    ['fortune', 'thunder', 'knight', 'luckycat'],
    voidmage:   ['meteor', 'stormlord', 'blizzard']
  };
  var MYTH_LIST = ['dragon', 'chrono', 'zeus', 'assassin', 'casinoking', 'plague', 'paladin', 'voidmage'];
  // unitId → [mythIds that use it]   (UI "신화 재료" tags)
  var USED_IN = {};
  MYTH_LIST.forEach(function (m) {
    RECIPES[m].forEach(function (id) { (USED_IN[id] = USED_IN[id] || []).push(m); });
  });

  // ── Monsters ────────────────────────────────────────────────
  // hpMul is relative to the wave's normal HP (bosses/hunts: large multipliers).
  var MONSTER_DEFS = [
    { id: 'slime', name: '슬라임', hpMul: 1.0, speed: 100, armor: 0, size: 16,
      desc: '말랑말랑 기본 몬스터. 귀엽다고 봐주면 안 돼요!', look: 'green jelly blob, shiny highlight, cute eyes' },
    { id: 'bat', name: '박쥐', hpMul: 0.6, speed: 170, armor: 0, size: 14,
      desc: '파닥파닥 빠르게 날아다니는 박쥐. 체력은 약해요.', look: 'purple bat, flapping wings' },
    { id: 'goblin', name: '고블린', hpMul: 1.1, speed: 115, armor: 5, size: 17,
      desc: '단검을 든 장난꾸러기. 살짝 단단해요.', look: 'green goblin, pointy ears, tiny dagger' },
    { id: 'turtle', name: '거북기사', hpMul: 1.6, speed: 70, armor: 30, size: 19,
      desc: '강철 등껍질로 물리 공격을 튕겨내는 느림보 기사.', look: 'turtle with steel shell/helmet' },
    { id: 'ghost', name: '유령', hpMul: 0.9, speed: 110, armor: 0, size: 17, slowImmune: true,
      desc: '감속이 전혀 통하지 않는 반투명 유령이에요.', look: 'white sheet ghost, wavy bottom' },
    { id: 'mushroom', name: '독버섯', hpMul: 1.2, speed: 90, armor: 0, size: 18, deathSplit: 'sporeling', deathN: 2,
      desc: '쓰러지면 작은 포자 2마리로 갈라져요.', look: 'red-cap mushroom with white dots' },
    { id: 'sporeling', name: '포자', hpMul: 0.35, speed: 140, armor: 0, size: 12,
      desc: '독버섯에서 튀어나온 작고 재빠른 포자.', look: 'tiny pink spore puff' },
    { id: 'imp', name: '꼬마악마', hpMul: 0.9, speed: 150, armor: 15, size: 16,
      desc: '빠르고 단단한 꼬마 악마. 얕보면 큰코다쳐요.', look: 'red imp, horns, little trident' },
    { id: 'golemite', name: '바위돌이', hpMul: 2.2, speed: 60, armor: 60, size: 22,
      desc: '바위 갑옷을 두른 단단한 녀석. 방어력 감소가 필요해요.', look: 'grey rock creature with moss' },
    { id: 'skeleton', name: '해골병사', hpMul: 0.8, speed: 120, armor: 10, size: 17,
      desc: '리치가 불러낸 뼈다귀 병사. 덜그럭덜그럭.', look: 'skull soldier, bone shield' },

    // hunts (hunt tier 0..2)
    { id: 'goldgoblin', name: '황금 고블린', hpMul: 16, speed: 120, armor: 0, size: 24, hunt: 0,
      desc: '보물 자루를 멘 고블린! 30초 안에 잡으면 행운석과 코인을 줘요.', look: 'gold-skinned goblin with loot sack' },
    { id: 'mimic', name: '미믹', hpMul: 30, speed: 80, armor: 20, size: 28, hunt: 1,
      desc: '보물상자인 척하는 괴물. 잡으면 행운석과 코인이 와르르!', look: 'treasure chest with teeth + tongue' },
    { id: 'luckydragon', name: '행운룡', hpMul: 60, speed: 90, armor: 30, size: 32, hunt: 2,
      desc: '행운을 부르는 전설의 용. 잡으면 행운석 대박!', look: 'golden-green eastern dragon w/ coin' },

    // bosses
    { id: 'kingslime', name: '킹슬라임', hpMul: 3.5, speed: 70, armor: 10, size: 44, boss: true,
      splitAt: 0.5, splitType: 'slime', splitN: 6,
      desc: '체력이 절반이 되면 슬라임 6마리를 쏟아내요.', look: 'giant slime with golden crown' },
    { id: 'stonegolem', name: '스톤 골렘', hpMul: 2.6, speed: 55, armor: 120, size: 52, boss: true,
      desc: '엄청난 방어력! 방어력 감소나 고정 피해로 뚫어야 해요.', look: 'big rock golem with glowing runes' },
    { id: 'vampire', name: '뱀파이어 백작', hpMul: 2.0, speed: 85, armor: 30, size: 46, boss: true,
      regen: 0.01, minion: 'bat', minionCd: 7, minionN: 2,
      desc: '초당 체력 1%를 회복하며 7초마다 박쥐를 불러내요.', look: 'count with cape, fangs' },
    { id: 'lich', name: '리치', hpMul: 3.4, speed: 65, armor: 40, size: 48, boss: true, stunRes: 0.25,
      minion: 'skeleton', minionCd: 8, minionN: 3,
      desc: '8초마다 해골병사 3마리를 소환하고 기절에 아주 강해요.', look: 'robed skeleton mage with green flame' },
    { id: 'demonlord', name: '마왕', hpMul: 3.8, speed: 80, armor: 60, size: 52, boss: true,
      enrageAt: 0.3, enrageMul: 1.8,
      desc: '체력이 30% 이하가 되면 광폭화해 80% 빨라져요.', look: 'horned demon king, dark armor' },
    { id: 'dicegod', name: '운명의 주사위신', hpMul: 1.8, speed: 60, armor: 50, size: 55, boss: true,
      diceCd: 5, minion: 'imp', minionN: 4,
      desc: '5초마다 주사위를 굴려 회복·보호막·가속·소환… 운명을 시험해요.',
      look: 'floating giant dice with a face and crown' }
  ];
  var MONSTERS = {}, MON_LIST = [], MON_INDEX = {};
  MONSTER_DEFS.forEach(function (m, i) {
    if (m.boss == null) m.boss = false;
    if (m.hunt == null) m.hunt = -1;
    if (m.slowImmune == null) m.slowImmune = false;
    MONSTERS[m.id] = m; MON_LIST.push(m); MON_INDEX[m.id] = i;
  });
  var BOSS_ORDER = ['kingslime', 'stonegolem', 'vampire', 'lich', 'demonlord', 'dicegod'];

  // ── Hunts ───────────────────────────────────────────────────
  // coin reward = coins + coinsW × current wave (Sim.huntInfo reports the live value)
  var HUNTS = [
    { tier: 0, id: 'goldgoblin',  name: '황금 고블린', cd: 40, stones: 1, coins: 20, coinsW: 2, color: '#ffd84a',
      desc: '쉬운 사냥감. 처치 시 💎1 + 코인 (웨이브마다 증가)' },
    { tier: 1, id: 'mimic',       name: '미믹',       cd: 60, stones: 2, coins: 60, coinsW: 3, color: '#c98b4a',
      desc: '단단한 보물상자. 처치 시 💎2 + 코인 듬뿍 (웨이브마다 증가)' },
    { tier: 2, id: 'luckydragon', name: '행운룡',     cd: 90, stones: 5, coins: 0,  coinsW: 0, color: '#5fe0a0',
      desc: '최강의 사냥감. 처치 시 💎5' }
  ];

  // ── Difficulties ────────────────────────────────────────────
  // final: last wave (its boss is the final boss); 0 = endless. hpRamp: waves over which hpMul eases in from ×1.
  var DIFFICULTY = {
    easy:   { id: 'easy',   name: '쉬움',   final: 40, endless: false, hpMul: 0.9, startCoins: 140, startStones: 2,
              color: '#5be37d', desc: '처음이라면 여기서! 몬스터가 약해요. 40웨이브 생존.' },
    normal: { id: 'normal', name: '보통',   final: 60, endless: false, hpMul: 1.0, startCoins: 120, startStones: 0,
              color: '#4da3ff', desc: '운빨과 실력의 균형. 60웨이브의 주사위신을 쓰러뜨려라!' },
    hard:   { id: 'hard',   name: '어려움', final: 80, endless: false, hpMul: 1.6, hpRamp: 40, startCoins: 120, startStones: 0,
              color: '#ff9a1f', desc: '고수 전용. 단단한 몬스터 80웨이브를 버틸 수 있을까?' },
    hell:   { id: 'hell',   name: '지옥',   final: 0,  endless: true,  hpMul: 2.2, hpRamp: 25, startCoins: 120, startStones: 0,
              color: '#ff4d6d', desc: '끝없는 지옥. 갈수록 강해지는 몬스터… 어디까지 버틸 수 있나요?' }
  };
  var DIFF_LIST = ['easy', 'normal', 'hard', 'hell'];

  // ── Wave templates ──────────────────────────────────────────
  // pool entries: [monsterId, weight, minWave?]. count/hp multiply the base wave count and HP.
  var WAVES = [
    { id: 'basic',   name: '슬라임 행진', w: 0, min: 1,  count: 1.0,  hp: 1.0,  pool: [['slime', 1]] },
    { id: 'goblin',  name: '고블린 습격', w: 2, min: 3,  count: 1.0,  hp: 1.0,  pool: [['slime', 1], ['goblin', 2]] },
    { id: 'mixed',   name: '혼합 부대',   w: 4, min: 4,  count: 1.0,  hp: 1.0,
      pool: [['slime', 3], ['goblin', 3], ['bat', 2], ['turtle', 1, 7], ['ghost', 1, 9], ['mushroom', 1, 8],
             ['imp', 2, 15], ['golemite', 1, 32]] },
    { id: 'rush',    name: '돌진!',       w: 3, min: 5,  count: 1.25, hp: 0.75, pool: [['bat', 3], ['imp', 2, 13]] },
    { id: 'armored', name: '철갑 부대',   w: 3, min: 7,  count: 0.75, hp: 1.0,
      pool: [['turtle', 3], ['goblin', 1], ['golemite', 2, 28]] },
    { id: 'split',   name: '포자 폭발',   w: 2, min: 8,  count: 0.6,  hp: 1.0,  pool: [['mushroom', 3], ['slime', 1]] },
    { id: 'ghost',   name: '유령 행렬',   w: 2, min: 9,  count: 1.0,  hp: 1.0,  pool: [['ghost', 4], ['bat', 1]] },
    { id: 'swarm',   name: '떼거리',      w: 2, min: 11, count: 1.7,  hp: 0.5,
      pool: [['slime', 2], ['bat', 2], ['goblin', 1]] },
    { id: 'imp',     name: '악마 소굴',   w: 2, min: 15, count: 0.9,  hp: 1.0,  pool: [['imp', 3], ['bat', 1], ['goblin', 1]] },
    { id: 'heavy',   name: '거인의 진격', w: 2, min: 25, count: 0.5,  hp: 1.0,  pool: [['golemite', 2], ['turtle', 2]] }
  ];
  var WAVE_BY_ID = {};
  WAVES.forEach(function (w) { WAVE_BY_ID[w.id] = w; });
  // Fixed early-game introduction of mechanics; afterwards templates are rolled (never twice in a row).
  var WAVE_SCRIPT = { 1: 'basic', 2: 'basic', 3: 'goblin', 4: 'mixed', 5: 'rush', 6: 'mixed', 7: 'armored',
                      8: 'split', 9: 'ghost' };

  // ── Geometry ────────────────────────────────────────────────
  var GEOM = {
    W: 760, H: 460,
    GX: 80, GY: 80, CELL: 100, COLS: 6, ROWS: 3, SLOTS: 18,
    PATH: [[30, 30], [730, 30], [730, 430], [30, 430]],   // closed loop, clockwise (y down)
    PATH_LEN: 2200,
    STACK: [[], [[0, 0]], [[-20, 4], [20, 4]], [[0, -16], [-22, 16], [22, 16]]],
    // empty-slot scan order for placement: middle row, then top, then bottom
    PLACE_ORDER: [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17]
  };

  // ── Balance constants ───────────────────────────────────────
  var BAL = {
    MONSTER_LIMIT: 100,
    WARN_LEVELS: [70, 90],
    WARN_REARM: 6,              // a warn level re-arms after dropping this many below it

    READY_TIME: 3,
    WAVE_TIME: 20,
    BOSS_TIME: 60,
    BOSS_DEAD_TIME: 3,          // remaining boss-wave timer once every boss is dead
    BOSS_WARN: 3,
    BOSS_FOCUS_T: 15,           // last N s of a boss wave: every unit with the boss in range shoots the boss ('보스 집중')
    SPAWN_WINDOW: 13,
    WAVE_COUNT: 30,
    // opening waves are shorter (same monsters & income per wave, less waiting while the board is tiny)
    EARLY_WAVES: 3, EARLY_WAVE_TIME: 16, EARLY_SPAWN_WINDOW: 12,

    // normal-monster HP at wave w (see Sim.waveHP): HP_BASE × Π growth(i<w); growth per wave interpolated
    // between knots [wave, growth]; after the last knot ×LATE_GROWTH per wave (hell: HELL_LATE_GROWTH).
    // Shape: brisk early ramp, a breather W18–30 (boards without a myth yet can hold — every recipe needs a 전설
    // now), then a steeper climb W30–45 where myths are the answer, flattening towards the W60 finale.
    HP_BASE: 55,
    HP_KNOTS: [[1, 1.24], [10, 1.19], [18, 1.125], [24, 1.10], [34, 1.12], [45, 1.115], [60, 1.075]],
    LATE_GROWTH: 1.075,
    HELL_LATE_GROWTH: 1.085,
    COOP_HP_MUL: 0.88,          // monster HP in 2-field modes (either field failing loses the run)
    LATE_BOSS_CYCLE_MUL: 1.25,  // bosses beyond the first cycle get this extra multiplier per cycle
    MINION_HP: 0.5,             // boss minions (split slimes, bats, skeletons, imps) vs. a normal monster

    KILL_COIN_BASE: 1,
    KILL_COIN_EVERY: 10,        // +1 coin per kill every N waves
    WAVE_BONUS_BASE: 8,
    WAVE_BONUS_STEP: 2,
    BOSS_COINS_BASE: 60,
    BOSS_COINS_STEP: 6,         // × wave
    BOSS_STONES: [2, 3, 3, 4, 4, 5],

    SUMMON_BASE: 20,
    SUMMON_STEP: 1,
    LUCKY_DOUBLE: 0.01,
    // summon odds by luck level 0..7 (level 7 needs 카지노 킹): [common, rare, epic, legend, myth]
    SUMMON_ODDS: [
      [0.800, 0.175, 0.022, 0.003, 0.000],
      [0.765, 0.197, 0.032, 0.006, 0.000],
      [0.728, 0.218, 0.044, 0.009, 0.001],
      [0.690, 0.238, 0.058, 0.013, 0.001],
      [0.650, 0.256, 0.074, 0.018, 0.002],
      [0.610, 0.272, 0.091, 0.024, 0.003],
      [0.570, 0.285, 0.110, 0.031, 0.004],
      [0.530, 0.297, 0.130, 0.038, 0.005]
    ],
    SELL: [{ coins: 8, stones: 0 }, { coins: 20, stones: 0 }, { coins: 0, stones: 1 }, { coins: 0, stones: 2 },
           { coins: 0, stones: 4 }],

    // ceil (천장): after this many consecutive failures on a tier the next try is a guaranteed success
    GAMBLE: {
      epic:   { r: 2, cost: 1, chance: 0.50, name: '영웅 도박', ceil: 4 },
      legend: { r: 3, cost: 2, chance: 0.20, name: '전설 도박', ceil: 8 },
      myth:   { r: 4, cost: 3, chance: 0.07, name: '신화 도박', ceil: 12 }
    },
    GAMBLE_TIERS: ['epic', 'legend', 'myth'],
    PITY_STEP: 0.02,

    UPGRADES: {
      basic:  { name: '일반·희귀 공격력', currency: 'coins', max: 40, per: 0.12, cost: 30, costStep: 20, rarities: [0, 1] },
      epic:   { name: '영웅 공격력',      currency: 'coins', max: 40, per: 0.12, cost: 60, costStep: 30, rarities: [2] },
      legend: { name: '전설·신화 공격력', currency: 'coins', max: 40, per: 0.12, cost: 100, costStep: 45, rarities: [3, 4] },
      luck:   { name: '소환 확률',        currency: 'stones', max: 6, costs: [1, 2, 3, 4, 5, 6] }
    },
    UPGRADE_KEYS: ['basic', 'epic', 'legend', 'luck'],
    TRACK_OF_RARITY: ['basic', 'basic', 'epic', 'legend', 'legend'],

    HUNT_TIME: 30,

    BOX_MIN: 3, BOX_MAX: 5, BOX_TIME: 8, BOX_FIRST: 3,   // first box on wave 3, then every 3–5 normal waves
    BOX_REWARDS: [
      { k: 'coins', w: 50, min: 30, max: 100 },
      { k: 'stones', w: 25, v: 1 },
      { k: 'summon', w: 15, v: 1 },
      { k: 'trap', w: 10, v: 5 }
    ],
    BOX_COIN_WAVE: 0.04,        // coin reward × (1 + wave·this)

    EMOTE_TIME: 3,
    EMOTE_CD: 1,

    DOT_INTERVAL: 0.25,         // burn/poison tick period (4×/s)
    BOSS_SLOW_MUL: 0.5,         // bosses take half slow
    BOSS_STUN_MUL: 0.5,         // bosses take half stun/freeze duration
    SLOW_CAP: 0.75,             // total movement slow never exceeds this
    SHRED_TIME: 4,
    HASTE_MUL: 1.5, HASTE_T: 4, // dice god face 3
    DICE_HEAL: 0.10, DICE_SHIELD: 0.15, DICE_SELF: 0.05, DICE_SHIELD_T: 8,
    REGEN_PULSE: 2,             // vampire 'regen' event period (s)
    SPEEDS: [1, 2, 3]
  };

  var EMOTES = ['ㅋㅋㅋ', '살려줘!', '나이스!', '운빨ㅠㅠ', 'GG', '고마워!'];

  UB.Data = {
    RARITY: RARITY, LINES: LINES,
    UNITS: UNITS, UNIT_LIST: UNIT_LIST, UNIT_INDEX: UNIT_INDEX, BY_RARITY: BY_RARITY,
    RECIPES: RECIPES, MYTH_LIST: MYTH_LIST, USED_IN: USED_IN,
    MONSTERS: MONSTERS, MON_LIST: MON_LIST, MON_INDEX: MON_INDEX, BOSS_ORDER: BOSS_ORDER,
    HUNTS: HUNTS, DIFFICULTY: DIFFICULTY, DIFF_LIST: DIFF_LIST,
    WAVES: WAVES, WAVE_BY_ID: WAVE_BY_ID, WAVE_SCRIPT: WAVE_SCRIPT,
    GEOM: GEOM, BAL: BAL, EMOTES: EMOTES
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

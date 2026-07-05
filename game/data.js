/* =====================================================================
   ETHERGARD — game data: items, enemies, skills, quests, dialogue
   ===================================================================== */
"use strict";

const ITEMS = {
  /* ---- weapons (slot: weapon) ---- */
  rusty_sword:   { name: "녹슨 검",       type: "weapon", icon: "i_sword",       atk: 3,  price: 0,   desc: "낡았지만 손에 익은 검." },
  iron_sword:    { name: "강철 검",       type: "weapon", icon: "i_sword",       atk: 8,  price: 120, desc: "잘 벼려진 강철 검." },
  knight_sword:  { name: "기사의 장검",   type: "weapon", icon: "i_sword",       atk: 14, price: 340, desc: "왕국 기사단의 제식 검." },
  flame_blade:   { name: "화염의 검",     type: "weapon", icon: "i_greatsword",  atk: 21, price: 720, desc: "베는 곳마다 불꽃이 인다.", element: "fire" },
  abyss_edge:    { name: "심연의 대검",   type: "weapon", icon: "i_greatsword",  atk: 30, price: 1500,desc: "군주를 벤 자만이 다룰 수 있다.", element: "dark" },
  /* ---- armor (slot: armor) ---- */
  cloth_armor:   { name: "천 갑옷",       type: "armor",  icon: "i_armor",       def: 2,  price: 60,  desc: "가벼운 여행자용 옷." },
  leather_armor: { name: "가죽 갑옷",     type: "armor",  icon: "i_armor",       def: 5,  price: 180, desc: "질긴 가죽으로 만든 갑옷." },
  chain_armor:   { name: "사슬 갑옷",     type: "armor",  icon: "i_armor",       def: 9,  price: 420, desc: "촘촘한 사슬 갑옷." },
  plate_armor:   { name: "판금 갑옷",     type: "armor",  icon: "i_armor",       def: 15, price: 900, desc: "묵직한 판금 갑옷.", hp: 20 },
  dragon_armor:  { name: "용린 갑옷",     type: "armor",  icon: "i_armor",       def: 22, price: 1800,desc: "용의 비늘로 만든 갑옷.", hp: 40 },
  /* ---- shields (slot: shield) ---- */
  wood_shield:   { name: "나무 방패",     type: "shield", icon: "i_shield",      def: 2,  price: 50,  desc: "튼튼한 참나무 방패." },
  iron_shield:   { name: "강철 방패",     type: "shield", icon: "i_shield",      def: 6,  price: 240, desc: "강철로 두른 방패." },
  tower_shield:  { name: "타워 실드",     type: "shield", icon: "i_shield",      def: 12, price: 640, desc: "몸을 다 가리는 큰 방패.", hp: 20 },
  /* ---- accessories (slot: acc) ---- */
  power_ring:    { name: "힘의 반지",     type: "acc",    icon: "i_ring",        atk: 6,  price: 400, desc: "공격력을 높여주는 반지." },
  guard_ring:    { name: "수호의 반지",   type: "acc",    icon: "i_ring",        def: 6,  price: 400, desc: "방어력을 높여주는 반지." },
  vitality_amulet:{name: "생명의 부적",   type: "acc",    icon: "i_gem",         hp: 50,  price: 500, desc: "최대 체력을 늘려준다." },
  mana_amulet:   { name: "마나의 부적",   type: "acc",    icon: "i_gem",         mp: 30,  price: 500, desc: "최대 마나를 늘려준다." },
  swift_boots:   { name: "신속의 장화",   type: "acc",    icon: "i_ring",        spd: 40, price: 600, desc: "이동 속도를 높여준다." },
  /* ---- consumables ---- */
  potion_hp:     { name: "체력 물약",     type: "consumable", icon: "i_potion_hp", heal: 45,  price: 30,  desc: "체력을 45 회복한다.", stack: true, sfx: "potion" },
  potion_mp:     { name: "마나 물약",     type: "consumable", icon: "i_potion_mp", mp: 30,    price: 40,  desc: "마나를 30 회복한다.", stack: true, sfx: "potion" },
  potion_big:    { name: "대형 물약",     type: "consumable", icon: "i_potion_big",heal: 120, mp: 60, price: 120, desc: "체력과 마나를 크게 회복.", stack: true, sfx: "potion" },
  meat:          { name: "구운 고기",     type: "consumable", icon: "i_meat",      heal: 70,  price: 45,  desc: "든든하게 체력을 회복.", stack: true, sfx: "heal" },
  elixir:        { name: "엘릭서",        type: "consumable", icon: "i_potion_big",heal: 999, mp: 999, price: 400, desc: "모든 체력과 마나를 회복.", stack: true, sfx: "heal" },
  /* ---- key items ---- */
  dungeon_key:   { name: "던전 열쇠",     type: "key",    icon: "i_key",         price: 0, desc: "봉인된 던전의 문을 여는 열쇠.", quest: true },
  ancient_gem:   { name: "고대의 보석",   type: "key",    icon: "i_gem",         price: 0, desc: "숲의 제단에서 얻은 보석.", quest: true },
  soul_scroll:   { name: "봉인의 두루마리",type:"key",    icon: "i_scroll",      price: 0, desc: "군주를 봉인하는 고대의 주문.", quest: true },
};

/* item rarity color for icon frame */
function itemColor(id) {
  const it = ITEMS[id]; if (!it) return "#888";
  if (it.type === "key") return "#ffd24a";
  if (it.type === "consumable") return "#6fcf7a";
  const power = (it.atk || 0) + (it.def || 0) + (it.hp || 0) / 4 + (it.mp || 0) / 4;
  if (power >= 20) return "#ff7ad2";   // legendary
  if (power >= 10) return "#8a7dff";   // rare
  if (power >= 5) return "#5fb4ff";    // uncommon
  return "#cfcfcf";
}

/* ------------------------------------------------------------------ */
/* skills (magic)                                                     */
/* ------------------------------------------------------------------ */
const SKILLS = {
  fireball: { name: "화염구", mp: 8,  cd: 0.45, type: "projectile", dmg: 14, color: "#ff7a2a",
              desc: "불덩이를 발사한다.", element: "fire", speed: 480, radius: 10, sfx: "cast" },
  frost:    { name: "빙결 폭발", mp: 16, cd: 1.2, type: "nova", dmg: 22, color: "#7ad2ff",
              range: 150, desc: "주변에 얼음 폭발을 일으켜 적을 둔화.", slow: 2.0, sfx: "cast" },
  heal:     { name: "치유", mp: 14, cd: 1.5, type: "heal", amount: 40, color: "#8fffa8",
              desc: "체력을 회복한다.", sfx: "heal" },
  bolt:     { name: "번개 창", mp: 22, cd: 0.9, type: "projectile", dmg: 30, color: "#e6ff5a",
              desc: "관통하는 번개를 발사한다.", element: "thunder", speed: 700, radius: 8, pierce: 3, sfx: "cast" },
};
const SKILL_ORDER = ["fireball", "frost", "heal", "bolt"];

/* ------------------------------------------------------------------ */
/* enemies                                                            */
/* ------------------------------------------------------------------ */
const ENEMIES = {
  slime:   { name: "슬라임", hp: 20, atk: 5, def: 0, spd: 42, xp: 6, gold: 3, r: 15, h: 26,
             behavior: "hop", palette: ["#5fd06a", "#3fa84f", "#2c7d3a"], attack: "contact",
             loot: [["potion_hp", 0.10], ["coin", 0.6]] },
  goblin:  { name: "고블린", hp: 34, atk: 9, def: 2, spd: 92, xp: 13, gold: 9, r: 15, h: 34,
             behavior: "chase", palette: ["#7fb04a", "#5c8a34", "#3f5f22"], attack: "melee",
             loot: [["potion_hp", 0.12], ["coin", 0.7], ["iron_sword", 0.03]] },
  bat:     { name: "동굴 박쥐", hp: 16, atk: 7, def: 0, spd: 120, xp: 10, gold: 5, r: 13, h: 22,
             behavior: "flit", palette: ["#5a4a6a", "#3a2f48", "#241d2e"], attack: "contact",
             loot: [["coin", 0.5]] },
  skeleton:{ name: "해골 병사", hp: 58, atk: 13, def: 5, spd: 74, xp: 24, gold: 16, r: 16, h: 38,
             behavior: "chase", palette: ["#e8e6da", "#b8b4a4", "#8a8676"], attack: "melee",
             loot: [["potion_hp", 0.15], ["coin", 0.8], ["bone_note", 0.0]] },
  mage:    { name: "암흑 마도사", hp: 44, atk: 11, def: 2, spd: 58, xp: 28, gold: 22, r: 15, h: 36,
             behavior: "ranged", palette: ["#6a3fa8", "#472a70", "#2c1a48"], attack: "cast",
             projColor: "#c86aff", loot: [["potion_mp", 0.2], ["coin", 0.8], ["mana_amulet", 0.03]] },
  orc:     { name: "오크 전사", hp: 100, atk: 20, def: 7, spd: 62, xp: 46, gold: 34, r: 19, h: 44,
             behavior: "brute", palette: ["#6f8a4a", "#4f6234", "#33421f"], attack: "slam",
             loot: [["potion_hp", 0.25], ["coin", 1.0], ["meat", 0.2], ["chain_armor", 0.04]] },
  wraith:  { name: "망령", hp: 50, atk: 16, def: 4, spd: 98, xp: 34, gold: 24, r: 15, h: 40,
             behavior: "flit", palette: ["#8ad6ff", "#4f9fd6", "#2c6a9c"], attack: "contact",
             ghost: true, loot: [["potion_mp", 0.2], ["coin", 0.7]] },
  /* ---- boss ---- */
  abyss_lord:{ name: "심연의 군주", hp: 640, atk: 26, def: 8, spd: 70, xp: 500, gold: 500, r: 40, h: 92,
             behavior: "boss", palette: ["#b23cff", "#6a1fa8", "#2c0a48"], attack: "boss",
             boss: true, loot: [] },
};

/* ------------------------------------------------------------------ */
/* quests                                                             */
/* ------------------------------------------------------------------ */
const QUESTS = {
  q_intro:  { title: "잊혀진 왕국", objective: "마을 촌장 '에런'과 대화하기" },
  q_forest: { title: "저주받은 숲", objective: "숲의 마물 6마리를 처치하고 제단을 찾기" },
  q_key:    { title: "봉인된 문", objective: "숲 깊은 곳의 상자에서 던전 열쇠를 찾기" },
  q_boss:   { title: "심연의 군주", objective: "던전 최심부로 내려가 군주를 처치하기" },
  q_end:    { title: "귀환", objective: "마을로 돌아가 에런에게 승리를 알리기" },
};
const QUEST_ORDER = ["q_intro", "q_forest", "q_key", "q_boss", "q_end"];

/* ------------------------------------------------------------------ */
/* dialogue — keyed by npc id, chosen by quest state in game.js       */
/* each line: {name, portrait, text}                                  */
/* ------------------------------------------------------------------ */
const DIALOGUE = {
  elder_intro: [
    { name: "촌장 에런", portrait: "elder", text: "오, 드디어 왔군 젊은 방랑자여. 자네가 온다는 소식은 바람에 실려 들었네." },
    { name: "촌장 에런", portrait: "elder", text: "이곳은 알데미어. 한때 찬란했던 에테르가드 왕국의 마지막 마을이라네." },
    { name: "촌장 에런", portrait: "elder", text: "동쪽 숲이 검은 안개에 삼켜지고, 마물들이 쏟아져 나오고 있어. 원흉은 옛 던전에 봉인됐던 '심연의 군주'일세." },
    { name: "촌장 에런", portrait: "elder", text: "부탁하네. 먼저 저주받은 숲으로 가 마물들을 처치하고, 숲 깊은 곳의 오래된 제단을 조사해 주게." },
    { name: "촌장 에런", portrait: "elder", text: "상점에서 물약과 장비를 갖추는 걸 잊지 말게. 자네만이 이 왕국의 마지막 희망일세." },
  ],
  elder_forest: [
    { name: "촌장 에런", portrait: "elder", text: "숲은 위험하네. 마을 상인에게서 물약을 넉넉히 사 두게." },
    { name: "촌장 에런", portrait: "elder", text: "제단을 찾거든 그곳의 기운을 잘 살피게. 군주에게 이르는 길이 열릴 걸세." },
  ],
  elder_key: [
    { name: "촌장 에런", portrait: "elder", text: "고대의 보석을 얻었군! 그렇다면 던전의 봉인이 약해지고 있다는 뜻이야." },
    { name: "촌장 에런", portrait: "elder", text: "숲 깊은 곳 어딘가에 던전 열쇠가 숨겨진 상자가 있을 걸세. 그것을 찾게." },
  ],
  elder_boss: [
    { name: "촌장 에런", portrait: "elder", text: "열쇠를 손에 넣었군. 이제 던전으로 내려가 군주와 맞설 시간이야." },
    { name: "촌장 에런", portrait: "elder", text: "이 봉인의 두루마리를 가져가게. 군주를 쓰러뜨린 뒤 사용하면 그를 영원히 봉인할 수 있네." },
    { name: "촌장 에런", portrait: "elder", text: "신들의 가호가 자네와 함께하기를." },
  ],
  elder_end: [
    { name: "촌장 에런", portrait: "elder", text: "해냈군... 정말로 해냈어! 검은 안개가 걷히고 있네!" },
    { name: "촌장 에런", portrait: "elder", text: "자네는 에테르가드의 영웅일세. 이 왕국은 자네의 이름을 영원히 기억할 것이야." },
    { name: "촌장 에런", portrait: "elder", text: "고맙네, 진심으로. 이제 이 땅에도 평화가 찾아오겠지." },
  ],
  merchant: [
    { name: "상인 보로", portrait: "merchant", text: "어서 오게! 좋은 물건 많으니 천천히 둘러보라고. 살아남으려면 물약은 필수지!" },
  ],
  guard: [
    { name: "경비병", portrait: "guard", text: "마을 밖은 위험하오. 준비 없이 나가면 목숨을 부지하기 어려울 거요." },
    { name: "경비병", portrait: "guard", text: "동쪽으로 가면 숲, 그 너머에 봉인된 던전이 있소. 부디 조심하시오." },
  ],
  villager1: [
    { name: "마을 사람", portrait: "villager", text: "밤마다 숲에서 이상한 울음소리가 들려요... 무서워서 잠을 못 자겠어요." },
  ],
  villager2: [
    { name: "소녀 리나", portrait: "girl", text: "언니, 영웅이죠? 우리 마을을 구해줄 거죠? 저는 믿어요!" },
  ],
  sage: [
    { name: "현자 미라", portrait: "sage", text: "군주는 세 가지 힘으로 싸운다네. 돌진, 그림자 창, 그리고 소환." },
    { name: "현자 미라", portrait: "sage", text: "빙결 마법으로 그의 움직임을 늦추고, 돌진할 때는 옆으로 구르게(대시). 행운을 비네." },
  ],
  shrine: [
    { name: "고대의 제단", portrait: "shrine", text: "제단에 손을 대자 차가운 기운이 흐른다..." },
    { name: "고대의 제단", portrait: "shrine", text: "제단 중앙에서 '고대의 보석'이 떠올랐다! 던전으로 향하는 길이 밝혀지는 듯하다." },
  ],
  boss_intro: [
    { name: "심연의 군주", portrait: "boss", text: "어리석은 인간이여... 봉인을 풀러 온 것이냐, 아니면 죽으러 온 것이냐?" },
    { name: "심연의 군주", portrait: "boss", text: "이 심연 앞에서 네 알량한 용기가 무슨 소용이란 말이냐. 사라져라!" },
  ],
  sign_town: [ { name: "표지판", portrait: "sign", text: "▶ 알데미어 마을. 동쪽 문으로 나가면 들판과 숲으로 이어집니다." } ],
  sign_forest:[ { name: "표지판", portrait: "sign", text: "▶ 저주받은 숲. 제단은 북동쪽 깊은 곳에. 위험하니 주의하십시오." } ],
};

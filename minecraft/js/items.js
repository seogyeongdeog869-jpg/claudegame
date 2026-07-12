'use strict';
// ===== 아이템 (블록이 아닌 것들: id 100+) =====
const IT = {
  STICK: 100, COAL: 101, CHARCOAL: 102, IRON_INGOT: 103, GOLD_INGOT: 104,
  DIAMOND: 105, APPLE: 106, BERRY: 107, CLAY_BALL: 108, BRICK: 109,
  STRING: 160, WHEAT: 161, SEEDS: 162, BREAD: 163, GOLDEN_APPLE: 164,
  BUCKET: 165, WATER_BUCKET: 166, LAVA_BUCKET: 167, SHEARS: 168,
  LAPIS: 169, REDSTONE: 170, COOKED_MUSH: 171,
  FLINT: 172, IGNITER: 173, GLOWDUST: 174, ENDER_PEARL: 175,
  PORK_RAW: 176, PORK_COOKED: 177, BEEF_RAW: 178, BEEF_COOKED: 179,
  CHICKEN_RAW: 180, CHICKEN_COOKED: 181,
};
const ITEMS = []; // id → def
function defItem(id, name, tile, opt){
  ITEMS[id] = Object.assign({ id, name, tile, stack: 64, tool: null, food: 0 }, opt || {});
}
defItem(IT.STICK, '막대기', 'i_stick');
defItem(IT.COAL, '석탄', 'i_coal');
defItem(IT.CHARCOAL, '숯', 'i_charcoal');
defItem(IT.IRON_INGOT, '철괴', 'i_iron');
defItem(IT.GOLD_INGOT, '금괴', 'i_gold');
defItem(IT.DIAMOND, '다이아몬드', 'i_diamond');
defItem(IT.APPLE, '사과', 'i_apple', { food: 4 });
defItem(IT.BERRY, '달콤한 열매', 'i_berry', { food: 2 });
defItem(IT.CLAY_BALL, '점토 덩이', 'i_clay');
defItem(IT.BRICK, '벽돌 조각', 'i_brick');
defItem(IT.STRING, '실', 'i_string');
defItem(IT.WHEAT, '밀', 'i_wheat');
defItem(IT.SEEDS, '씨앗', 'i_seeds');
defItem(IT.BREAD, '빵', 'i_bread', { food: 5 });
defItem(IT.GOLDEN_APPLE, '황금 사과', 'i_gapple', { food: 8, heal: 6 });
defItem(IT.BUCKET, '양동이', 'i_bucket', { stack: 1 });
defItem(IT.WATER_BUCKET, '물 양동이', 'i_bucket_w', { stack: 1 });
defItem(IT.LAVA_BUCKET, '용암 양동이', 'i_bucket_l', { stack: 1 });
defItem(IT.SHEARS, '가위', 'i_shears', { stack: 1, tool: { cls: 'shears', tier: 1, speed: 6, dur: 238 } });
defItem(IT.LAPIS, '청금석', 'i_lapis');
defItem(IT.REDSTONE, '레드스톤 가루', 'i_redstone');
defItem(IT.COOKED_MUSH, '구운 버섯', 'i_cooked_mush', { food: 3 });
defItem(IT.FLINT, '부싯돌', 'i_flint');
defItem(IT.IGNITER, '점화기', 'i_igniter', { stack: 1 });
defItem(IT.GLOWDUST, '발광석 가루', 'i_glowdust');
defItem(IT.ENDER_PEARL, '엔더 진주', 'i_pearl', { stack: 16 });
defItem(IT.PORK_RAW, '생돼지고기', 'i_pork_raw', { food: 3 });
defItem(IT.PORK_COOKED, '구운 돼지고기', 'i_pork_cooked', { food: 8 });
defItem(IT.BEEF_RAW, '생소고기', 'i_beef_raw', { food: 3 });
defItem(IT.BEEF_COOKED, '스테이크', 'i_beef_cooked', { food: 8 });
defItem(IT.CHICKEN_RAW, '생닭고기', 'i_chicken_raw', { food: 2 });
defItem(IT.CHICKEN_COOKED, '구운 닭고기', 'i_chicken_cooked', { food: 6 });

// 도구: 재질 × 종류 를 절차 생성. id = 110 + 종류*10 + 재질
const TOOL_MATS = [
  { key: 'wood', name: '나무', tier: 1, speed: 2, dur: 60, ingredient: () => B.PLANKS },
  { key: 'stone', name: '돌', tier: 2, speed: 4, dur: 132, ingredient: () => B.COBBLE },
  { key: 'iron', name: '철', tier: 3, speed: 6, dur: 251, ingredient: () => IT.IRON_INGOT },
  { key: 'gold', name: '금', tier: 1, speed: 12, dur: 33, ingredient: () => IT.GOLD_INGOT },
  { key: 'diamond', name: '다이아몬드', tier: 4, speed: 8, dur: 1562, ingredient: () => IT.DIAMOND },
];
const TOOL_KINDS = [
  { key: 'pick', name: '곡괭이' },
  { key: 'axe', name: '도끼' },
  { key: 'shovel', name: '삽' },
  { key: 'sword', name: '검' },
  { key: 'hoe', name: '괭이' },
];
TOOL_KINDS.forEach((kind, k) => TOOL_MATS.forEach((m, i) => {
  defItem(110 + k * 10 + i, m.name + ' ' + kind.name, `t_${kind.key}_${m.key}`, {
    stack: 1,
    tool: { cls: kind.key, tier: m.tier, speed: m.speed, dur: m.dur },
  });
}));
const toolId = (kindKey, matKey) =>
  110 + TOOL_KINDS.findIndex(k => k.key === kindKey) * 10 + TOOL_MATS.findIndex(m => m.key === matKey);

// 블록/아이템 공용 정의 조회
function defOf(id){ return id < 100 ? BLOCKS[id] : ITEMS[id]; }
function stackOf(id){ return id < 100 ? 64 : ITEMS[id].stack; }

// ===== 블록 드롭 (survival) =====
BLOCKS[B.COAL_ORE].drop = IT.COAL;
BLOCKS[B.DIAMOND_ORE].drop = IT.DIAMOND;
BLOCKS[B.CLAY].drop = () => [[IT.CLAY_BALL, 4]];
BLOCKS[B.GRAVEL].drop = () => Math.random() < 0.25 ? [[IT.FLINT, 1]] : [[B.GRAVEL, 1]];
BLOCKS[B.GLOWSTONE].drop = () => [[IT.GLOWDUST, 2 + (Math.random() * 3 | 0)]];
BLOCKS[B.LAPIS_ORE].drop = () => [[IT.LAPIS, 4 + (Math.random() * 4 | 0)]];
BLOCKS[B.REDSTONE_ORE].drop = () => [[IT.REDSTONE, 4 + (Math.random() * 2 | 0)]];
BLOCKS[B.LEAVES].drop = () => {
  const r = Math.random();
  if (r < 0.08) return [[B.SAPLING, 1]];
  if (r < 0.13) return [[IT.APPLE, 1]];
  return [];
};
BLOCKS[B.TALLGRASS].drop = () => {
  const r = Math.random();
  if (r < 0.2) return [[IT.SEEDS, 1]];
  if (r < 0.4) return [[IT.BERRY, 1]];
  if (r < 0.5) return [[IT.STRING, 1]];
  return [];
};
BLOCKS[B.WHEAT0].drop = () => [[IT.SEEDS, 1]];
BLOCKS[B.WHEAT1].drop = () => [[IT.SEEDS, 1]];
BLOCKS[B.WHEAT2].drop = () => [[IT.WHEAT, 1], [IT.SEEDS, 1 + (Math.random() * 2 | 0)]];

// ===== 채굴 시간 =====
// 반환: 초 단위. Infinity = 부술 수 없음
function miningTime(blockId, heldItem){
  const b = BLOCKS[blockId];
  if (b.hardness < 0) return Infinity;
  if (b.hardness === 0) return 0.05;
  const tool = heldItem && heldItem.id >= 100 ? ITEMS[heldItem.id].tool : null;
  const rightClass = tool && b.tool && tool.cls === b.tool;
  const tier = rightClass ? tool.tier : 0;
  if (b.minTier > tier) return b.hardness * 5;          // 부적합 — 느리고 드롭 없음
  const speed = rightClass ? tool.speed : 1;
  return b.hardness * 1.5 / speed;
}
function willDrop(blockId, heldItem){
  const b = BLOCKS[blockId];
  const tool = heldItem && heldItem.id >= 100 ? ITEMS[heldItem.id].tool : null;
  const tier = (tool && b.tool && tool.cls === b.tool) ? tool.tier : 0;
  return b.minTier <= tier;
}
// 드롭 목록 계산 → [[id, count], ...]
function dropsOf(blockId, heldItem){
  const b = BLOCKS[blockId];
  // 가위: 잎/풀을 원형 그대로 수집
  const tool = heldItem && heldItem.id >= 100 ? ITEMS[heldItem.id].tool : null;
  if (tool && tool.cls === 'shears' && (blockId === B.LEAVES || blockId === B.TALLGRASS))
    return [[blockId, 1]];
  if (!willDrop(blockId, heldItem)) return [];
  if (b.drop === null) return [];
  if (typeof b.drop === 'function') return b.drop();
  return [[b.drop === undefined ? blockId : b.drop, 1]];
}

// ===== 제작 레시피 =====
// shape: 문자열 행 배열, key: 문자 → 허용 id 배열. shapeless: ing 배열.
const RECIPES = [];
function recipe(out, count, def){ RECIPES.push(Object.assign({ out, count }, def)); }
recipe(B.PLANKS, 4, { ing: [B.LOG] });
recipe(IT.STICK, 4, { shape: ['P', 'P'], key: { P: [B.PLANKS] } });
recipe(B.CRAFTING_TABLE, 1, { shape: ['PP', 'PP'], key: { P: [B.PLANKS] } });
recipe(B.FURNACE, 1, { shape: ['CCC', 'C C', 'CCC'], key: { C: [B.COBBLE] } });
recipe(B.CHEST, 1, { shape: ['PPP', 'P P', 'PPP'], key: { P: [B.PLANKS] } });
recipe(B.TORCH, 4, { shape: ['C', 'S'], key: { C: [IT.COAL, IT.CHARCOAL], S: [IT.STICK] } });
recipe(B.STONE_BRICK, 4, { shape: ['SS', 'SS'], key: { S: [B.STONE] } });
recipe(B.SANDSTONE, 1, { shape: ['SS', 'SS'], key: { S: [B.SAND] } });
recipe(B.BRICK, 1, { shape: ['BB', 'BB'], key: { B: [IT.BRICK] } });
for (const m of TOOL_MATS){
  const M = [m.ingredient()], S = [IT.STICK];
  recipe(toolId('pick', m.key), 1, { shape: ['MMM', ' S ', ' S '], key: { M, S } });
  recipe(toolId('axe', m.key), 1, { shape: ['MM', 'MS', ' S'], key: { M, S }, mirror: true });
  recipe(toolId('shovel', m.key), 1, { shape: ['M', 'S', 'S'], key: { M, S } });
  recipe(toolId('sword', m.key), 1, { shape: ['M', 'M', 'S'], key: { M, S } });
  recipe(toolId('hoe', m.key), 1, { shape: ['MM', ' S', ' S'], key: { M, S }, mirror: true });
}
recipe(IT.SHEARS, 1, { shape: [' I', 'I '], key: { I: [IT.IRON_INGOT] }, mirror: true });
recipe(IT.BUCKET, 1, { shape: ['I I', ' I '], key: { I: [IT.IRON_INGOT] } });
recipe(IT.BREAD, 1, { shape: ['WWW'], key: { W: [IT.WHEAT] } });
recipe(IT.GOLDEN_APPLE, 1, { shape: ['GGG', 'GAG', 'GGG'], key: { G: [IT.GOLD_INGOT], A: [IT.APPLE] } });
recipe(B.WOOL_WHITE, 1, { shape: ['SS', 'SS'], key: { S: [IT.STRING] } });
recipe(B.BED, 1, { shape: ['WWW', 'PPP'], key: { W: [B.WOOL_WHITE, B.WOOL_BLACK, B.WOOL_RED, B.WOOL_ORANGE, B.WOOL_YELLOW, B.WOOL_GREEN, B.WOOL_BLUE, B.WOOL_PURPLE], P: [B.PLANKS] } });
recipe(B.LADDER, 3, { shape: ['S S', 'SSS', 'S S'], key: { S: [IT.STICK] } });
recipe(B.SLAB_OAK, 6, { shape: ['PPP'], key: { P: [B.PLANKS] } });
recipe(B.SLAB_STONE, 6, { shape: ['PPP'], key: { P: [B.STONE] } });
recipe(B.SLAB_COBBLE, 6, { shape: ['PPP'], key: { P: [B.COBBLE] } });
recipe(B.BOOKSHELF, 1, { shape: ['PPP', 'WWW', 'PPP'], key: { P: [B.PLANKS], W: [IT.WHEAT] } });
recipe(B.TNT, 1, { shape: ['SCS', 'CSC', 'SCS'], key: { S: [B.SAND], C: [IT.COAL, IT.CHARCOAL] } }); // 화약 대신 석탄
recipe(B.JACK_O_LANTERN, 1, { shape: ['P', 'T'], key: { P: [B.PUMPKIN], T: [B.TORCH] } });
recipe(B.LAPIS_BLOCK, 1, { shape: ['LLL', 'LLL', 'LLL'], key: { L: [IT.LAPIS] } });
recipe(B.REDSTONE_BLOCK, 1, { shape: ['RRR', 'RRR', 'RRR'], key: { R: [IT.REDSTONE] } });
recipe(IT.LAPIS, 9, { ing: [B.LAPIS_BLOCK] });
recipe(IT.REDSTONE, 9, { ing: [B.REDSTONE_BLOCK] });
recipe(IT.IGNITER, 1, { ing: [IT.FLINT, IT.IRON_INGOT] });          // 포털 점화기
recipe(B.GLOWSTONE, 1, { shape: ['DD', 'DD'], key: { D: [IT.GLOWDUST] } });
recipe(B.NETHER_BRICK, 1, { shape: ['NN', 'NN'], key: { N: [B.NETHERRACK] } });
recipe(B.END_FRAME, 1, { ing: [B.OBSIDIAN, B.OBSIDIAN, IT.ENDER_PEARL] }); // 8개로 링을 만든다
recipe(B.IRON_BLOCK, 1, { shape: ['III', 'III', 'III'], key: { I: [IT.IRON_INGOT] } });
recipe(B.GOLD_BLOCK, 1, { shape: ['III', 'III', 'III'], key: { I: [IT.GOLD_INGOT] } });
recipe(B.DIAMOND_BLOCK, 1, { shape: ['III', 'III', 'III'], key: { I: [IT.DIAMOND] } });
recipe(IT.IRON_INGOT, 9, { ing: [B.IRON_BLOCK] });
recipe(IT.GOLD_INGOT, 9, { ing: [B.GOLD_BLOCK] });
recipe(IT.DIAMOND, 9, { ing: [B.DIAMOND_BLOCK] });

// 그리드(slot 배열, null 포함) → 결과 {id, count} | null
function matchRecipes(grid, w){
  // 재료 경계 상자 추출
  let x0 = 9, x1 = -1, y0 = 9, y1 = -1;
  const h = grid.length / w;
  const ids = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const it = grid[y * w + x];
    if (it){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); ids.push(it.id); }
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  outer:
  for (const r of RECIPES){
    if (r.ing){ // 순서 없는 조합
      if (ids.length !== r.ing.length) continue;
      const pool = [...r.ing];
      for (const id of ids){
        const k = pool.indexOf(id);
        if (k < 0) continue outer;
        pool.splice(k, 1);
      }
      return { id: r.out, count: r.count };
    }
    const rh = r.shape.length, rw = r.shape[0].length;
    if (rw !== bw || rh !== bh) continue;
    for (const flip of r.mirror ? [false, true] : [false]){
      let ok = true;
      for (let y = 0; y < rh && ok; y++) for (let x = 0; x < rw && ok; x++){
        const ch = r.shape[y][flip ? rw - 1 - x : x];
        const it = grid[(y0 + y) * w + (x0 + x)];
        if (ch === ' '){ if (it) ok = false; }
        else { if (!it || !r.key[ch].includes(it.id)) ok = false; }
      }
      if (ok) return { id: r.out, count: r.count };
    }
  }
  return null;
}

// ===== 화로 =====
const SMELT = new Map([
  [B.IRON_ORE, IT.IRON_INGOT],
  [B.GOLD_ORE, IT.GOLD_INGOT],
  [B.SAND, B.GLASS],
  [B.COBBLE, B.STONE],
  [B.LOG, IT.CHARCOAL],
  [IT.CLAY_BALL, IT.BRICK],
  [B.MUSHROOM_R, IT.COOKED_MUSH],
  [B.MUSHROOM_B, IT.COOKED_MUSH],
  [IT.PORK_RAW, IT.PORK_COOKED],
  [IT.BEEF_RAW, IT.BEEF_COOKED],
  [IT.CHICKEN_RAW, IT.CHICKEN_COOKED],
]);
const FUEL = new Map([ // 연소 시간(초)
  [IT.COAL, 80], [IT.CHARCOAL, 80], [IT.LAVA_BUCKET, 200],
  [B.LOG, 15], [B.PLANKS, 15], [B.CRAFTING_TABLE, 15], [B.CHEST, 15], [B.BOOKSHELF, 15],
  [IT.STICK, 5], [B.SAPLING, 5], [B.SLAB_OAK, 8], [B.LADDER, 8],
]);
const SMELT_TIME = 10; // 아이템당 초

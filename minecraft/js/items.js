'use strict';
// ===== 아이템 (블록이 아닌 것들: id 100+) =====
const IT = {
  STICK: 100, COAL: 101, CHARCOAL: 102, IRON_INGOT: 103, GOLD_INGOT: 104,
  DIAMOND: 105, APPLE: 106, BERRY: 107,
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
BLOCKS[B.LEAVES].drop = () => {
  const r = Math.random();
  if (r < 0.08) return [[B.SAPLING, 1]];
  if (r < 0.13) return [[IT.APPLE, 1]];
  return [];
};
BLOCKS[B.TALLGRASS].drop = () => Math.random() < 0.25 ? [[IT.BERRY, 1]] : [];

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
recipe(B.BRICK, 1, { shape: ['CC', 'CC'], key: { C: [B.COBBLE] } }); // 간이 벽돌
for (const m of TOOL_MATS){
  const M = [m.ingredient()], S = [IT.STICK];
  recipe(toolId('pick', m.key), 1, { shape: ['MMM', ' S ', ' S '], key: { M, S } });
  recipe(toolId('axe', m.key), 1, { shape: ['MM', 'MS', ' S'], key: { M, S }, mirror: true });
  recipe(toolId('shovel', m.key), 1, { shape: ['M', 'S', 'S'], key: { M, S } });
}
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
]);
const FUEL = new Map([ // 연소 시간(초)
  [IT.COAL, 80], [IT.CHARCOAL, 80],
  [B.LOG, 15], [B.PLANKS, 15], [B.CRAFTING_TABLE, 15], [B.CHEST, 15],
  [IT.STICK, 5], [B.SAPLING, 5],
]);
const SMELT_TIME = 10; // 아이템당 초

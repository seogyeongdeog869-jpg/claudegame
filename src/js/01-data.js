// ================= DATA: items, recipes, buildings, techs =================
'use strict';

// item definitions
const ITEMS = {
  wood:        { name: '원목',        stack: 100, fuel: 8 },
  stone:       { name: '돌',          stack: 100 },
  coal:        { name: '석탄',        stack: 100, fuel: 30 },
  iron_ore:    { name: '철광석',      stack: 100 },
  copper_ore:  { name: '구리 광석',   stack: 100 },
  iron_plate:  { name: '철판',        stack: 100 },
  copper_plate:{ name: '구리판',      stack: 100 },
  brick:       { name: '석재 벽돌',   stack: 100 },
  gear:        { name: '철 기어',     stack: 100 },
  cable:       { name: '구리 전선',   stack: 200 },
  circuit:     { name: '전자 회로',   stack: 100 },
  science:     { name: '자동화 과학팩', stack: 100 },
  ammo:        { name: '탄약',        stack: 100 },
  belt:        { name: '운송 벨트',   stack: 50, place: 'belt' },
  inserter:    { name: '삽입기',      stack: 50, place: 'inserter' },
  drill:       { name: '화력 채굴기', stack: 20, place: 'drill' },
  furnace:     { name: '돌 용광로',   stack: 20, place: 'furnace' },
  chest:       { name: '나무 상자',   stack: 20, place: 'chest' },
  asm:         { name: '조립 기계',   stack: 10, place: 'asm' },
  lab:         { name: '연구소',      stack: 10, place: 'lab' },
  turret:      { name: '기관총 포탑', stack: 10, place: 'turret' },
  wall:        { name: '방어벽',      stack: 50, place: 'wall' },
};

// hand / assembler recipes
const RECIPES = [
  { id: 'gear',     out: 'gear',     n: 1, time: 0.5, ing: [['iron_plate', 2]] },
  { id: 'cable',    out: 'cable',    n: 2, time: 0.5, ing: [['copper_plate', 1]] },
  { id: 'circuit',  out: 'circuit',  n: 1, time: 1.0, ing: [['iron_plate', 1], ['cable', 3]] },
  { id: 'science',  out: 'science',  n: 1, time: 4.0, ing: [['copper_plate', 1], ['gear', 1]] },
  { id: 'ammo',     out: 'ammo',     n: 1, time: 1.0, ing: [['iron_plate', 4]] },
  { id: 'belt',     out: 'belt',     n: 2, time: 0.5, ing: [['iron_plate', 1], ['gear', 1]] },
  { id: 'inserter', out: 'inserter', n: 1, time: 0.5, ing: [['iron_plate', 1], ['gear', 1], ['circuit', 1]] },
  { id: 'drill',    out: 'drill',    n: 1, time: 2.0, ing: [['iron_plate', 3], ['gear', 3], ['furnace', 1]] },
  { id: 'furnace',  out: 'furnace',  n: 1, time: 0.5, ing: [['stone', 5]] },
  { id: 'chest',    out: 'chest',    n: 1, time: 0.5, ing: [['wood', 4]] },
  { id: 'asm',      out: 'asm',      n: 1, time: 3.0, ing: [['iron_plate', 9], ['gear', 5], ['circuit', 3]], need: 't_auto' },
  { id: 'lab',      out: 'lab',      n: 1, time: 3.0, ing: [['gear', 5], ['circuit', 5], ['belt', 2]] },
  { id: 'turret',   out: 'turret',   n: 1, time: 4.0, ing: [['iron_plate', 10], ['copper_plate', 5], ['gear', 10]], need: 't_mil' },
  { id: 'wall',     out: 'wall',     n: 1, time: 0.5, ing: [['brick', 5]], need: 't_mil' },
];
const RECIPE_BY_ID = {};
for (const r of RECIPES) RECIPE_BY_ID[r.id] = r;

// furnace smelting: input item -> result
const SMELT = {
  iron_ore:   { out: 'iron_plate',   inN: 1, outN: 1, time: 2.2 },
  copper_ore: { out: 'copper_plate', inN: 1, outN: 1, time: 2.2 },
  stone:      { out: 'brick',        inN: 2, outN: 1, time: 2.2 },
};

// buildings
const BUILDINGS = {
  belt:     { name: '운송 벨트',   w: 1, h: 1, hp: 90,  rot: true },
  inserter: { name: '삽입기',      w: 1, h: 1, hp: 80,  rot: true },
  drill:    { name: '화력 채굴기', w: 2, h: 2, hp: 200, rot: true },
  furnace:  { name: '돌 용광로',   w: 2, h: 2, hp: 220 },
  chest:    { name: '나무 상자',   w: 1, h: 1, hp: 100 },
  asm:      { name: '조립 기계',   w: 2, h: 2, hp: 250 },
  lab:      { name: '연구소',      w: 2, h: 2, hp: 180 },
  turret:   { name: '기관총 포탑', w: 2, h: 2, hp: 380 },
  wall:     { name: '방어벽',      w: 1, h: 1, hp: 350 },
};

// research tree
const TECHS = [
  { id: 't_auto', name: '자동화',       cost: 10, pre: [],         desc: '조립 기계를 제작할 수 있습니다. 조립 기계는 레시피를 자동으로 생산합니다.' },
  { id: 't_mil',  name: '군사',         cost: 15, pre: [],         desc: '기관총 포탑과 방어벽을 제작할 수 있습니다.' },
  { id: 't_log',  name: '물류학',       cost: 20, pre: ['t_auto'], desc: '운송 벨트 속도 +50%' },
  { id: 't_mine', name: '채굴 효율',    cost: 20, pre: [],         desc: '채굴 속도 +50% (수동 채굴, 채굴기 모두)' },
  { id: 't_ins',  name: '고속 삽입기',  cost: 20, pre: ['t_auto'], desc: '삽입기 동작 속도 2배' },
  { id: 't_hp',   name: '체력 강화',    cost: 15, pre: [],         desc: '최대 체력 100 → 160' },
  { id: 't_dmg1', name: '사격 훈련 1',  cost: 25, pre: ['t_mil'],  desc: '포탑/플레이어 공격력 +40%' },
  { id: 't_dmg2', name: '사격 훈련 2',  cost: 40, pre: ['t_dmg1'], desc: '포탑/플레이어 공격력 추가 +40%' },
  { id: 't_lab',  name: '연구 효율',    cost: 30, pre: ['t_auto'], desc: '연구소 연구 속도 +50%' },
];
const TECH_BY_ID = {};
for (const t of TECHS) TECH_BY_ID[t.id] = t;

function applyTechEffects() {
  const d = G.research.done, m = G.mods;
  m.beltSpeed = d.t_log ? 1.5 : 1;
  m.mineSpeed = d.t_mine ? 1.5 : 1;
  m.insSpeed = d.t_ins ? 2 : 1;
  m.labSpeed = d.t_lab ? 1.5 : 1;
  m.dmg = (d.t_dmg1 ? 1.4 : 1) * (d.t_dmg2 ? 1.4 : 1);
  m.maxhp = d.t_hp ? 160 : 100;
}
function allResearchDone() {
  return TECHS.every(t => G.research.done[t.id]);
}
function recipeUnlocked(r) {
  return !r.need || G.research.done[r.need];
}

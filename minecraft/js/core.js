'use strict';
// ===== 상수 =====
const CHUNK = 16;            // 청크 한 변(블록)
const WORLD_H = 80;          // 월드 높이
const SEA = 30;              // 해수면
const DAY_LEN = 600;         // 하루 길이(초)
const CLOUD_Y = 96;          // 구름 고도

const CFG = {
  renderDist: 6,
  fov: 70 * Math.PI / 180,
  mouseSens: 0.0024,
  sound: true,
};

// ===== 수학 =====
function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
function lerp(a, b, t){ return a + (b - a) * t; }

function mat4Identity(){
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}
function mat4Perspective(out, fovY, aspect, near, far){
  const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect; out[5] = f;
  out[10] = (far + near) * nf; out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}
function mat4Mul(out, a, b){ // out = a * b (열 우선)
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++){
    const b0 = b[c*4], b1 = b[c*4+1], b2 = b[c*4+2], b3 = b[c*4+3];
    r[c*4]   = a[0]*b0 + a[4]*b1 + a[8]*b2  + a[12]*b3;
    r[c*4+1] = a[1]*b0 + a[5]*b1 + a[9]*b2  + a[13]*b3;
    r[c*4+2] = a[2]*b0 + a[6]*b1 + a[10]*b2 + a[14]*b3;
    r[c*4+3] = a[3]*b0 + a[7]*b1 + a[11]*b2 + a[15]*b3;
  }
  out.set(r);
  return out;
}
// FPS 카메라 뷰 행렬 (yaw=0 → -z 방향, yaw 증가 → 우회전, pitch 위가 +)
function mat4View(out, ex, ey, ez, yaw, pitch){
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fx = sy * cp, fy = sp, fz = -cy * cp;   // 시선
  const rx = cy, ry = 0, rz = sy;               // 오른쪽
  const ux = ry*fz - rz*fy, uy = rz*fx - rx*fz, uz = rx*fy - ry*fx; // 위 = r × f
  out[0] = rx; out[1] = ux; out[2] = -fx; out[3] = 0;
  out[4] = ry; out[5] = uy; out[6] = -fy; out[7] = 0;
  out[8] = rz; out[9] = uz; out[10] = -fz; out[11] = 0;
  out[12] = -(rx*ex + ry*ey + rz*ez);
  out[13] = -(ux*ex + uy*ey + uz*ez);
  out[14] = fx*ex + fy*ey + fz*ez;
  out[15] = 1;
  return out;
}
function mat4Translate(out, m, x, y, z){
  const t = mat4Identity();
  t[12] = x; t[13] = y; t[14] = z;
  return mat4Mul(out, m, t);
}
function mat4RotateX(out, m, a){
  const t = mat4Identity(), c = Math.cos(a), s = Math.sin(a);
  t[5] = c; t[6] = s; t[9] = -s; t[10] = c;
  return mat4Mul(out, m, t);
}
function mat4RotateY(out, m, a){
  const t = mat4Identity(), c = Math.cos(a), s = Math.sin(a);
  t[0] = c; t[2] = -s; t[8] = s; t[10] = c;
  return mat4Mul(out, m, t);
}
// 절두체 평면 추출 (Gribb-Hartmann)
function frustumPlanes(m){
  const pl = [];
  for (let i = 0; i < 3; i++){
    for (const s of [1, -1]){
      const p = [m[3] + s*m[i], m[7] + s*m[4+i], m[11] + s*m[8+i], m[15] + s*m[12+i]];
      const len = Math.hypot(p[0], p[1], p[2]) || 1;
      pl.push([p[0]/len, p[1]/len, p[2]/len, p[3]/len]);
    }
  }
  return pl;
}
function aabbVisible(planes, x0, y0, z0, x1, y1, z1){
  for (const p of planes){
    const x = p[0] > 0 ? x1 : x0, y = p[1] > 0 ? y1 : y0, z = p[2] > 0 ? z1 : z0;
    if (p[0]*x + p[1]*y + p[2]*z + p[3] < 0) return false;
  }
  return true;
}

// ===== 난수/해시 =====
function mulberry32(seed){
  let a = seed | 0;
  return function(){
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, z, seed){
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ h >>> 15, 0x85ebca6b);
  h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function hash3(x, y, z, seed){
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x85ebca77) ^ Math.imul(z, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9);
  h = Math.imul(h ^ h >>> 15, 0x85ebca6b);
  h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}

// ===== 펄린 노이즈 =====
function makeNoise(seed){
  const rand = mulberry32(seed), p = new Uint8Array(512), src = new Uint8Array(256);
  for (let i = 0; i < 256; i++) src[i] = i;
  for (let i = 255; i > 0; i--){
    const j = (rand() * (i + 1)) | 0;
    const t = src[i]; src[i] = src[j]; src[j] = t;
  }
  for (let i = 0; i < 512; i++) p[i] = src[i & 255];
  return p;
}
function fade(t){ return t*t*t*(t*(t*6-15)+10); }
function grad2(h, x, y){
  switch (h & 7){
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
    case 4: return x; case 5: return -x; case 6: return y; default: return -y;
  }
}
function grad3(h, x, y, z){
  switch (h % 12){
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
    case 4: return x + z; case 5: return -x + z; case 6: return x - z; case 7: return -x - z;
    case 8: return y + z; case 9: return -y + z; case 10: return y - z; default: return -y - z;
  }
}
function noise2(p, x, y){
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
  x -= Math.floor(x); y -= Math.floor(y);
  const u = fade(x), v = fade(y);
  const A = p[X] + Y, B = p[X + 1] + Y;
  return lerp(
    lerp(grad2(p[A], x, y), grad2(p[B], x - 1, y), u),
    lerp(grad2(p[A + 1], x, y - 1), grad2(p[B + 1], x - 1, y - 1), u), v) / 1.4;
}
function noise3(p, x, y, z){
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z;
  const B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
  return lerp(
    lerp(lerp(grad3(p[AA], x, y, z), grad3(p[BA], x - 1, y, z), u),
         lerp(grad3(p[AB], x, y - 1, z), grad3(p[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad3(p[AA + 1], x, y, z - 1), grad3(p[BA + 1], x - 1, y, z - 1), u),
         lerp(grad3(p[AB + 1], x, y - 1, z - 1), grad3(p[BB + 1], x - 1, y - 1, z - 1), u), v),
    w);
}
function fbm2(p, x, y, oct){
  let sum = 0, amp = 1, tot = 0;
  for (let i = 0; i < oct; i++){
    sum += noise2(p, x, y) * amp;
    tot += amp; amp *= 0.5; x *= 2; y *= 2;
  }
  return sum / tot;
}

// ===== 블록 정의 =====
const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, COBBLE: 4, BEDROCK: 5, SAND: 6, LOG: 7,
  LEAVES: 8, PLANKS: 9, GLASS: 10, WATER: 11, SNOWY_GRASS: 12, COAL_ORE: 13,
  IRON_ORE: 14, GOLD_ORE: 15, DIAMOND_ORE: 16, GRAVEL: 17, BRICK: 18,
  TALLGRASS: 19, DANDELION: 20, ROSE: 21, SNOW: 22,
  TORCH: 23, CRAFTING_TABLE: 24, FURNACE: 25, FURNACE_LIT: 26, CHEST: 27,
  LAVA: 28, SAPLING: 29, IRON_BLOCK: 30, GOLD_BLOCK: 31, DIAMOND_BLOCK: 32,
  STONE_BRICK: 33,
  // 흐르는 액체 (레벨별 id)
  WATER_F1: 34, WATER_F2: 35, WATER_F3: 36, WATER_F4: 37, WATER_F5: 38, WATER_F6: 39, WATER_F7: 40,
  LAVA_F1: 41, LAVA_F2: 42, LAVA_F3: 43,
  SANDSTONE: 44, OBSIDIAN: 45, ICE: 46, CLAY: 47, PUMPKIN: 48, JACK_O_LANTERN: 49,
  CACTUS: 50, MUSHROOM_R: 51, MUSHROOM_B: 52, BOOKSHELF: 53, TNT: 54, BED: 55,
  LADDER: 56, SLAB_OAK: 57, SLAB_STONE: 58, SLAB_COBBLE: 59,
  FARMLAND: 60, WHEAT0: 61, WHEAT1: 62, WHEAT2: 63,
  LAPIS_ORE: 64, LAPIS_BLOCK: 65, REDSTONE_ORE: 66, REDSTONE_BLOCK: 67,
  WOOL_WHITE: 68, WOOL_BLACK: 69, WOOL_RED: 70, WOOL_ORANGE: 71,
  WOOL_YELLOW: 72, WOOL_GREEN: 73, WOOL_BLUE: 74, WOOL_PURPLE: 75,
  // 차원 블록
  NETHERRACK: 76, SOUL_SAND: 77, GLOWSTONE: 78, NETHER_BRICK: 79, PORTAL: 80,
  END_STONE: 81, END_FRAME: 82, END_PORTAL: 83, DRAGON_EGG: 84,
  SPAWNER: 85,
};
const BLOCKS = [];
function defBlock(id, name, tiles, opt){
  const d = Object.assign({
    id, name, tiles,
    solid: true, opaque: true, cross: false, liquid: false, torchModel: false,
    cullSame: false, replaceable: false, mat: 'stone', inPalette: true,
    hardness: 1,      // 기본 채굴 시간(초 단위 기준값), -1 = 부술 수 없음
    tool: null,       // 'pick' | 'axe' | 'shovel' — 효율 도구
    minTier: 0,       // 드롭에 필요한 최소 도구 등급 (0=맨손 가능)
    drop: undefined,  // undefined=자기 자신, null=없음, 숫자=해당 id, 함수=동적
    light: 0,         // 발광 레벨 (0~14)
    interactive: false, // 우클릭 시 UI가 열리는 블록
    boxH: 1,          // 충돌 상자 높이 (반블록 = 0.5)
    fam: null,        // 액체 계열 'w'|'l'
    flowLvl: 0,       // 액체 레벨 (소스=8)
    ladder: false, slippery: false, slow: false, touchDamage: 0, portal: 0,
    becomes: 0,       // 부수면 이 블록으로 변함 (얼음 → 물)
    tileIdx: null,    // [top, side, bottom] — 아틀라스 생성 후 채움
  }, opt || {});
  d.occludes = d.opaque || id === B.LEAVES; // 잎도 AO에 기여
  BLOCKS[id] = d;
}
defBlock(B.AIR, '공기', null, { solid: false, opaque: false, replaceable: true, inPalette: false });
defBlock(B.GRASS, '잔디 블록', ['grass_top', 'grass_side', 'dirt'], { mat: 'grass', hardness: 0.6, tool: 'shovel', drop: B.DIRT });
defBlock(B.DIRT, '흙', ['dirt', 'dirt', 'dirt'], { mat: 'dirt', hardness: 0.5, tool: 'shovel' });
defBlock(B.STONE, '돌', ['stone', 'stone', 'stone'], { hardness: 1.5, tool: 'pick', minTier: 1, drop: B.COBBLE });
defBlock(B.COBBLE, '조약돌', ['cobble', 'cobble', 'cobble'], { hardness: 2, tool: 'pick', minTier: 1 });
defBlock(B.BEDROCK, '기반암', ['bedrock', 'bedrock', 'bedrock'], { hardness: -1 });
defBlock(B.SAND, '모래', ['sand', 'sand', 'sand'], { mat: 'sand', hardness: 0.5, tool: 'shovel' });
defBlock(B.LOG, '참나무 원목', ['log_top', 'log_side', 'log_top'], { mat: 'wood', hardness: 2, tool: 'axe' });
defBlock(B.LEAVES, '참나무 잎', ['leaves', 'leaves', 'leaves'], { opaque: false, cullSame: true, mat: 'leaf', hardness: 0.2 });
defBlock(B.PLANKS, '참나무 판자', ['planks', 'planks', 'planks'], { mat: 'wood', hardness: 2, tool: 'axe' });
defBlock(B.GLASS, '유리', ['glass', 'glass', 'glass'], { opaque: false, cullSame: true, mat: 'glass', hardness: 0.3, drop: null });
defBlock(B.WATER, '물', ['water0', 'water0', 'water0'], { solid: false, opaque: false, liquid: true, cullSame: true, replaceable: true, mat: 'water', hardness: -1, fam: 'w', flowLvl: 8 });
defBlock(B.SNOWY_GRASS, '눈 덮인 잔디', ['snow', 'snow_side', 'dirt'], { mat: 'snow', inPalette: false, hardness: 0.6, tool: 'shovel', drop: B.DIRT });
defBlock(B.COAL_ORE, '석탄 광석', ['coal_ore', 'coal_ore', 'coal_ore'], { hardness: 3, tool: 'pick', minTier: 1 });
defBlock(B.IRON_ORE, '철 광석', ['iron_ore', 'iron_ore', 'iron_ore'], { hardness: 3, tool: 'pick', minTier: 2 });
defBlock(B.GOLD_ORE, '금 광석', ['gold_ore', 'gold_ore', 'gold_ore'], { hardness: 3, tool: 'pick', minTier: 3 });
defBlock(B.DIAMOND_ORE, '다이아몬드 광석', ['diamond_ore', 'diamond_ore', 'diamond_ore'], { hardness: 3, tool: 'pick', minTier: 3 });
defBlock(B.GRAVEL, '자갈', ['gravel', 'gravel', 'gravel'], { mat: 'dirt', hardness: 0.6, tool: 'shovel' });
defBlock(B.BRICK, '벽돌', ['brick', 'brick', 'brick'], { hardness: 2, tool: 'pick', minTier: 1 });
defBlock(B.TALLGRASS, '풀', ['tallgrass', 'tallgrass', 'tallgrass'], { solid: false, opaque: false, cross: true, replaceable: true, mat: 'grass', hardness: 0 });
defBlock(B.DANDELION, '민들레', ['dandelion', 'dandelion', 'dandelion'], { solid: false, opaque: false, cross: true, mat: 'grass', hardness: 0 });
defBlock(B.ROSE, '장미', ['rose', 'rose', 'rose'], { solid: false, opaque: false, cross: true, mat: 'grass', hardness: 0 });
defBlock(B.SNOW, '눈 블록', ['snow', 'snow', 'snow'], { mat: 'snow', hardness: 0.2, tool: 'shovel' });
defBlock(B.TORCH, '횃불', ['torch', 'torch', 'torch'], { solid: false, opaque: false, torchModel: true, mat: 'wood', hardness: 0, light: 14 });
defBlock(B.CRAFTING_TABLE, '제작대', ['table_top', 'table_side', 'planks'], { mat: 'wood', hardness: 2.5, tool: 'axe', interactive: true });
defBlock(B.FURNACE, '화로', ['furnace_top', 'furnace_side', 'furnace_top'], { hardness: 3.5, tool: 'pick', minTier: 1, interactive: true });
defBlock(B.FURNACE_LIT, '화로(가동)', ['furnace_top', 'furnace_lit', 'furnace_top'], { hardness: 3.5, tool: 'pick', minTier: 1, interactive: true, light: 13, drop: B.FURNACE, inPalette: false });
defBlock(B.CHEST, '상자', ['chest_top', 'chest_side', 'chest_top'], { mat: 'wood', hardness: 2.5, tool: 'axe', interactive: true });
defBlock(B.LAVA, '용암', ['lava0', 'lava0', 'lava0'], { solid: false, opaque: false, liquid: true, cullSame: true, replaceable: true, mat: 'water', hardness: -1, light: 13, fam: 'l', flowLvl: 8 });
defBlock(B.SAPLING, '참나무 묘목', ['sapling', 'sapling', 'sapling'], { solid: false, opaque: false, cross: true, mat: 'grass', hardness: 0 });
defBlock(B.IRON_BLOCK, '철 블록', ['iron_block', 'iron_block', 'iron_block'], { hardness: 5, tool: 'pick', minTier: 2 });
defBlock(B.GOLD_BLOCK, '금 블록', ['gold_block', 'gold_block', 'gold_block'], { hardness: 5, tool: 'pick', minTier: 3 });
defBlock(B.DIAMOND_BLOCK, '다이아몬드 블록', ['diamond_block', 'diamond_block', 'diamond_block'], { hardness: 5, tool: 'pick', minTier: 3 });
defBlock(B.STONE_BRICK, '석재 벽돌', ['stone_brick', 'stone_brick', 'stone_brick'], { hardness: 1.5, tool: 'pick', minTier: 1 });
// 흐르는 액체 (설치 불가, 시뮬레이션 전용)
for (let l = 1; l <= 7; l++)
  defBlock(B.WATER_F1 + l - 1, '물(흐름)', ['water0', 'water0', 'water0'],
    { solid: false, opaque: false, liquid: true, replaceable: true, mat: 'water', hardness: -1, fam: 'w', flowLvl: l, inPalette: false, drop: null });
for (let l = 1; l <= 3; l++)
  defBlock(B.LAVA_F1 + l - 1, '용암(흐름)', ['lava0', 'lava0', 'lava0'],
    { solid: false, opaque: false, liquid: true, replaceable: true, mat: 'water', hardness: -1, light: 11, fam: 'l', flowLvl: l * 2, inPalette: false, drop: null });
defBlock(B.SANDSTONE, '사암', ['sandstone_top', 'sandstone', 'sandstone_top'], { hardness: 0.8, tool: 'pick', minTier: 1, mat: 'sand' });
defBlock(B.OBSIDIAN, '흑요석', ['obsidian', 'obsidian', 'obsidian'], { hardness: 15, tool: 'pick', minTier: 4 });
defBlock(B.ICE, '얼음', ['ice', 'ice', 'ice'], { hardness: 0.5, tool: 'pick', drop: null, becomes: B.WATER, slippery: true, mat: 'glass' });
defBlock(B.CLAY, '점토', ['clay', 'clay', 'clay'], { hardness: 0.6, tool: 'shovel', mat: 'dirt' });
defBlock(B.PUMPKIN, '호박', ['pumpkin_top', 'pumpkin_side', 'pumpkin_top'], { hardness: 1, tool: 'axe', mat: 'wood' });
defBlock(B.JACK_O_LANTERN, '잭오랜턴', ['pumpkin_top', 'jack_face', 'pumpkin_top'], { hardness: 1, tool: 'axe', mat: 'wood', light: 14 });
defBlock(B.CACTUS, '선인장', ['cactus_top', 'cactus_side', 'cactus_top'], { hardness: 0.4, mat: 'leaf', touchDamage: 1 });
defBlock(B.MUSHROOM_R, '빨간 버섯', ['mush_r', 'mush_r', 'mush_r'], { solid: false, opaque: false, cross: true, mat: 'grass', hardness: 0 });
defBlock(B.MUSHROOM_B, '갈색 버섯', ['mush_b', 'mush_b', 'mush_b'], { solid: false, opaque: false, cross: true, mat: 'grass', hardness: 0 });
defBlock(B.BOOKSHELF, '책장', ['planks', 'bookshelf', 'planks'], { hardness: 1.5, tool: 'axe', mat: 'wood' });
defBlock(B.TNT, 'TNT', ['tnt_top', 'tnt_side', 'tnt_top'], { hardness: 0.1, mat: 'grass' });
defBlock(B.BED, '침대', ['bed_top', 'bed_side', 'planks'], { hardness: 0.3, mat: 'wood', boxH: 0.5, opaque: false });
defBlock(B.LADDER, '사다리', ['ladder', 'ladder', 'ladder'], { solid: false, opaque: false, ladder: true, mat: 'wood', hardness: 0.4, tool: 'axe' });
defBlock(B.SLAB_OAK, '참나무 반블록', ['planks', 'planks', 'planks'], { hardness: 2, tool: 'axe', mat: 'wood', boxH: 0.5, opaque: false });
defBlock(B.SLAB_STONE, '돌 반블록', ['stone', 'stone', 'stone'], { hardness: 2, tool: 'pick', minTier: 1, boxH: 0.5, opaque: false });
defBlock(B.SLAB_COBBLE, '조약돌 반블록', ['cobble', 'cobble', 'cobble'], { hardness: 2, tool: 'pick', minTier: 1, boxH: 0.5, opaque: false });
defBlock(B.FARMLAND, '경작지', ['farmland', 'dirt', 'dirt'], { hardness: 0.6, tool: 'shovel', drop: B.DIRT, mat: 'dirt', inPalette: false });
defBlock(B.WHEAT0, '밀(새싹)', ['wheat0', 'wheat0', 'wheat0'], { solid: false, opaque: false, cross: true, hardness: 0, mat: 'grass', inPalette: false });
defBlock(B.WHEAT1, '밀(성장)', ['wheat1', 'wheat1', 'wheat1'], { solid: false, opaque: false, cross: true, hardness: 0, mat: 'grass', inPalette: false });
defBlock(B.WHEAT2, '밀(다 자람)', ['wheat2', 'wheat2', 'wheat2'], { solid: false, opaque: false, cross: true, hardness: 0, mat: 'grass', inPalette: false });
defBlock(B.LAPIS_ORE, '청금석 광석', ['lapis_ore', 'lapis_ore', 'lapis_ore'], { hardness: 3, tool: 'pick', minTier: 2 });
defBlock(B.LAPIS_BLOCK, '청금석 블록', ['lapis_block', 'lapis_block', 'lapis_block'], { hardness: 3, tool: 'pick', minTier: 2 });
defBlock(B.REDSTONE_ORE, '레드스톤 광석', ['redstone_ore', 'redstone_ore', 'redstone_ore'], { hardness: 3, tool: 'pick', minTier: 3 });
defBlock(B.REDSTONE_BLOCK, '레드스톤 블록', ['redstone_block', 'redstone_block', 'redstone_block'], { hardness: 3, tool: 'pick', minTier: 1 });
defBlock(B.NETHERRACK, '지옥암', ['netherrack', 'netherrack', 'netherrack'], { hardness: 0.5, tool: 'pick', minTier: 1 });
defBlock(B.SOUL_SAND, '영혼 모래', ['soul_sand', 'soul_sand', 'soul_sand'], { hardness: 0.5, tool: 'shovel', mat: 'sand', slow: true });
defBlock(B.GLOWSTONE, '발광석', ['glowstone', 'glowstone', 'glowstone'], { hardness: 0.3, light: 14, mat: 'glass' });
defBlock(B.NETHER_BRICK, '지옥 벽돌', ['nether_brick', 'nether_brick', 'nether_brick'], { hardness: 2, tool: 'pick', minTier: 1 });
defBlock(B.PORTAL, '지옥 포털', ['portal', 'portal', 'portal'], { solid: false, opaque: false, cullSame: true, hardness: 0, drop: null, light: 11, portal: 1, inPalette: false, mat: 'glass' });
defBlock(B.END_STONE, '엔드 돌', ['end_stone', 'end_stone', 'end_stone'], { hardness: 2, tool: 'pick', minTier: 1 });
defBlock(B.END_FRAME, '엔드 포털 프레임', ['end_frame_top', 'end_frame', 'end_stone'], { hardness: 3, tool: 'pick', minTier: 3, light: 4 });
defBlock(B.END_PORTAL, '엔드 포털', ['end_portal', 'end_portal', 'end_portal'], { solid: false, opaque: false, cullSame: true, hardness: -1, drop: null, light: 14, portal: 2, inPalette: false, boxH: 0.2, mat: 'glass' });
defBlock(B.DRAGON_EGG, '드래곤 알', ['dragon_egg', 'dragon_egg', 'dragon_egg'], { hardness: 1, light: 3 });
defBlock(B.SPAWNER, '몹 스포너', ['spawner', 'spawner', 'spawner'], { opaque: false, cullSame: true, hardness: 5, tool: 'pick', minTier: 1, drop: null, interactive: true, light: 2 });
const WOOL_DEFS = [
  [B.WOOL_WHITE, '하얀 양털', 'wool_white'], [B.WOOL_BLACK, '검은 양털', 'wool_black'],
  [B.WOOL_RED, '빨간 양털', 'wool_red'], [B.WOOL_ORANGE, '주황 양털', 'wool_orange'],
  [B.WOOL_YELLOW, '노란 양털', 'wool_yellow'], [B.WOOL_GREEN, '초록 양털', 'wool_green'],
  [B.WOOL_BLUE, '파란 양털', 'wool_blue'], [B.WOOL_PURPLE, '보라 양털', 'wool_purple'],
];
for (const [id, name, tile] of WOOL_DEFS)
  defBlock(id, name, [tile, tile, tile], { hardness: 0.8, mat: 'snow' });

// 크리에이티브 팔레트 순서
const PALETTE = [
  B.GRASS, B.DIRT, B.FARMLAND, B.STONE, B.COBBLE, B.STONE_BRICK, B.SANDSTONE, B.OBSIDIAN, B.BEDROCK,
  B.PLANKS, B.LOG, B.LEAVES, B.SAPLING, B.SLAB_OAK, B.SLAB_STONE, B.SLAB_COBBLE, B.LADDER, B.BOOKSHELF,
  B.SAND, B.GRAVEL, B.CLAY, B.GLASS, B.ICE, B.BRICK, B.SNOW, B.PUMPKIN, B.JACK_O_LANTERN,
  B.TORCH, B.CRAFTING_TABLE, B.FURNACE, B.CHEST, B.BED, B.TNT, B.CACTUS, B.MUSHROOM_R, B.MUSHROOM_B,
  B.COAL_ORE, B.IRON_ORE, B.GOLD_ORE, B.DIAMOND_ORE, B.LAPIS_ORE, B.REDSTONE_ORE,
  B.IRON_BLOCK, B.GOLD_BLOCK, B.DIAMOND_BLOCK, B.LAPIS_BLOCK, B.REDSTONE_BLOCK,
  B.WOOL_WHITE, B.WOOL_BLACK, B.WOOL_RED, B.WOOL_ORANGE, B.WOOL_YELLOW, B.WOOL_GREEN, B.WOOL_BLUE, B.WOOL_PURPLE,
  B.NETHERRACK, B.SOUL_SAND, B.GLOWSTONE, B.NETHER_BRICK, B.END_STONE, B.END_FRAME, B.DRAGON_EGG, B.SPAWNER,
  B.TALLGRASS, B.DANDELION, B.ROSE, B.WATER, B.LAVA,
];

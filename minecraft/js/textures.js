'use strict';
// 모든 텍스처를 코드로 생성한다 (16×16 픽셀 타일, 256×256 아틀라스)
const ATLAS_TILES = 16, TILE_PX = 16;
const TILE = {};      // 타일 이름 → 인덱스
const TILE_AVG = [];  // 타일 인덱스 → 평균색 [r,g,b] (파티클용)
let atlasCanvas = null;

function buildAtlas(){
  atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = atlasCanvas.height = ATLAS_TILES * TILE_PX;
  const ctx = atlasCanvas.getContext('2d');
  let next = 0;

  function tile(name, draw){
    const idx = next++;
    TILE[name] = idx;
    const img = ctx.createImageData(TILE_PX, TILE_PX);
    const put = (x, y, c, a) => {
      if (x < 0 || x > 15 || y < 0 || y > 15) return;
      const i = (y * TILE_PX + x) * 4;
      img.data[i] = c[0]; img.data[i+1] = c[1]; img.data[i+2] = c[2];
      img.data[i+3] = a === undefined ? 255 : a;
    };
    const r = mulberry32(0xC0FFEE ^ (idx * 2654435761));
    draw(put, r);
    ctx.putImageData(img, (idx & 15) * TILE_PX, (idx >> 4) * TILE_PX);
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let i = 0; i < img.data.length; i += 4){
      if (img.data[i+3] > 0){ sr += img.data[i]; sg += img.data[i+1]; sb += img.data[i+2]; n++; }
    }
    TILE_AVG[idx] = n ? [sr/n | 0, sg/n | 0, sb/n | 0] : [128, 128, 128];
  }

  const vary = (base, amt, r) => [
    clamp(Math.round(base[0] + (r()*2-1) * amt), 0, 255),
    clamp(Math.round(base[1] + (r()*2-1) * amt), 0, 255),
    clamp(Math.round(base[2] + (r()*2-1) * amt), 0, 255),
  ];
  const shade = (c, f) => [c[0]*f | 0, c[1]*f | 0, c[2]*f | 0];
  // 굵은 얼룩 + 잔노이즈
  function blotch(put, r, base, coarseAmt, fineAmt){
    const g = [];
    for (let i = 0; i < 25; i++) g.push(r()*2-1);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const gx = x/4, gy = y/4, x0 = gx|0, y0 = gy|0, fx = gx-x0, fy = gy-y0;
      const c00 = g[y0*5+x0], c10 = g[y0*5+x0+1], c01 = g[(y0+1)*5+x0], c11 = g[(y0+1)*5+x0+1];
      const v = lerp(lerp(c00, c10, fx), lerp(c01, c11, fx), fy) * coarseAmt + (r()*2-1) * fineAmt;
      put(x, y, [clamp(base[0]+v|0,0,255), clamp(base[1]+v|0,0,255), clamp(base[2]+v|0,0,255)]);
    }
  }

  const GRASS = [106, 166, 66], DIRT = [134, 96, 67], STONE = [127, 127, 127];
  const WOOD = [162, 131, 79], BARK = [104, 82, 50], SNOWC = [238, 244, 250];

  // 물 4프레임 애니메이션 — 반드시 인덱스 0~3 (렌더러가 u 오프셋으로 프레임 전환)
  const wg = [];
  { const wr = mulberry32(0xAA11); for (let i = 0; i < 32*32; i++) wg.push(wr()); }
  for (let f = 0; f < 4; f++){
    tile('water' + f, (put, r) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
        const n = wg[((y + f*5) & 31) * 32 + ((x + f*3) & 31)];
        const w = Math.sin((x + f*4) * 0.7 + y * 0.55 + n * 3) * 6 + n * 7;
        put(x, y, [clamp(48+w|0,0,255), clamp(98+w|0,0,255), clamp(214+w|0,0,255)], 172);
      }
    });
  }

  tile('grass_top', (put, r) => blotch(put, r, GRASS, 11, 13));
  tile('dirt', (put, r) => {
    blotch(put, r, DIRT, 8, 15);
    for (let i = 0; i < 9; i++) put(r()*16|0, r()*16|0, vary([100, 68, 46], 12, r));
  });
  tile('grass_side', (put, r) => {
    blotch(put, r, DIRT, 8, 15);
    for (let x = 0; x < 16; x++){
      const d = 2 + (r() < 0.55 ? 1 : 0);
      for (let y = 0; y <= d; y++) put(x, y, vary(shade(GRASS, 0.92), 12, r));
    }
  });
  tile('stone', (put, r) => {
    blotch(put, r, STONE, 9, 7);
    for (let i = 0; i < 4; i++){ // 갈라진 결
      let x = r()*13|0, y = r()*16|0;
      for (let j = 0, len = 3 + r()*4|0; j < len; j++) put(x+j, y, vary([100,100,100], 6, r));
    }
  });
  tile('cobble', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, vary([74, 74, 74], 6, r));
    for (let i = 0; i < 10; i++){ // 돌덩이들
      const cx = r()*16|0, cy = r()*16|0, rad = 1.6 + r()*1.6, g = 105 + r()*50|0;
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++){
        if (x*x + y*y <= rad*rad) put(cx+x, cy+y, vary([g, g, g], 9, r));
      }
      put(cx - 1, cy - 1, [clamp(g+28,0,255), clamp(g+28,0,255), clamp(g+28,0,255)]);
    }
  });
  tile('bedrock', (put, r) => blotch(put, r, [64, 64, 64], 38, 22));
  tile('sand', (put, r) => {
    blotch(put, r, [219, 207, 163], 7, 9);
    for (let i = 0; i < 7; i++) put(r()*16|0, r()*16|0, vary([190, 174, 130], 10, r));
  });
  tile('gravel', (put, r) => {
    blotch(put, r, [131, 127, 125], 6, 10);
    for (let i = 0; i < 14; i++){ // 자갈알
      const x = r()*15|0, y = r()*15|0, g = 96 + r()*64|0;
      const c = r() < 0.3 ? vary([122, 102, 86], 12, r) : [g, g, g];
      put(x, y, c); put(x+1, y, shade(c, 0.85)); put(x, y+1, shade(c, 0.9));
    }
  });
  tile('log_side', (put, r) => {
    const colShade = [];
    for (let x = 0; x < 16; x++) colShade.push(r() < 0.3 ? 0.78 : 0.95 + r()*0.15);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++)
      put(x, y, vary(shade(BARK, colShade[x]), 7, r));
    for (let i = 0; i < 3; i++){ // 옹이
      const x = r()*16|0, y = r()*14|0;
      put(x, y, shade(BARK, 0.6)); put(x, y+1, shade(BARK, 0.65));
    }
  });
  tile('log_top', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (d > 6.5){ put(x, y, vary(BARK, 8, r)); continue; }
      put(x, y, vary((d|0) % 2 ? [146, 114, 70] : [172, 140, 90], 6, r));
    }
  });
  tile('leaves', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      if (r() < 0.12){ put(x, y, [0,0,0], 0); continue; }
      const c = r() < 0.25 ? [44, 102, 32] : [58, 132, 42];
      put(x, y, vary(c, 12, r));
    }
  });
  tile('planks', (put, r) => {
    const boardShade = [1, 0.93, 1.04, 0.9].map(s => s * (0.97 + r()*0.06));
    const joint = [3 + r()*10|0, 3 + r()*10|0, 3 + r()*10|0, 3 + r()*10|0];
    for (let y = 0; y < 16; y++){
      const b = y >> 2;
      const rowShade = 0.94 + hash2(b, y, 7) * 0.12; // 나뭇결(가로 줄)
      for (let x = 0; x < 16; x++){
        let c = vary(shade(WOOD, boardShade[b] * rowShade), 5, r);
        if ((y & 3) === 3) c = shade(WOOD, 0.62);        // 판자 사이 홈
        else if (x === joint[b]) c = shade(WOOD, 0.72);  // 세로 이음매
        put(x, y, c);
      }
    }
  });
  tile('glass', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      if (x === 0 || x === 15 || y === 0 || y === 15){ put(x, y, [214, 230, 235]); continue; }
      put(x, y, [0, 0, 0], 0);
    }
    for (let i = 0; i < 5; i++){ // 대각선 광택
      const x = 3 + i, y = 8 - i;
      put(x, y, [225, 240, 245], 110); put(x + 4, y + 6, [225, 240, 245], 80);
    }
  });
  tile('snow', (put, r) => blotch(put, r, SNOWC, 4, 6));
  tile('snow_side', (put, r) => {
    blotch(put, r, DIRT, 8, 15);
    for (let x = 0; x < 16; x++){
      const d = 3 + (r() < 0.5 ? 1 : 0);
      for (let y = 0; y <= d; y++) put(x, y, vary(SNOWC, 6, r));
    }
  });
  function ore(name, col, hi){
    tile(name, (put, r) => {
      blotch(put, r, STONE, 9, 7);
      for (let i = 0; i < 5; i++){ // 광맥 알갱이
        const x = 1 + r()*13|0, y = 1 + r()*13|0;
        put(x, y, vary(col, 10, r)); put(x+1, y, vary(col, 10, r));
        if (r() < 0.7) put(x, y+1, vary(col, 10, r));
        put(x, y, hi); // 반짝임
      }
    });
  }
  ore('coal_ore', [52, 52, 52], [88, 88, 88]);
  ore('iron_ore', [206, 166, 140], [235, 205, 185]);
  ore('gold_ore', [250, 220, 96], [255, 245, 180]);
  ore('diamond_ore', [90, 222, 216], [180, 250, 248]);
  tile('brick', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const row = y >> 2, mortar = (y & 3) === 3 || ((x + (row & 1 ? 4 : 0)) & 7) === 7;
      put(x, y, mortar ? vary([150, 150, 150], 7, r) : vary([148, 66, 54], 9, r));
    }
  });
  tile('tallgrass', (put, r) => {
    for (let i = 0; i < 8; i++){ // 풀잎
      let x = 1 + r()*13|0;
      const top = 3 + r()*6|0;
      for (let y = 15; y >= top; y--){
        put(x, y, vary(shade(GRASS, 0.85 + (15-y)*0.02), 14, r));
        if (r() < 0.3) x += r() < 0.5 ? -1 : 1;
        x = clamp(x, 0, 15);
      }
    }
  });
  function flower(name, petal, center){
    tile(name, (put, r) => {
      for (let y = 9; y <= 15; y++) put(7, y, vary([62, 120, 40], 10, r)); // 줄기
      put(6, 12, [62, 120, 40]); put(8, 11, [70, 130, 45]);               // 잎
      for (let y = 4; y <= 7; y++) for (let x = 5; x <= 9; x++){
        const d = Math.abs(x - 7) + Math.abs(y - 5.5);
        if (d < 2.8) put(x, y, vary(petal, 12, r));
      }
      put(7, 5, center); put(7, 6, center);
    });
  }
  flower('dandelion', [244, 222, 62], [255, 176, 40]);
  flower('rose', [200, 44, 52], [120, 20, 24]);

  // 블록 → 타일 인덱스 연결
  for (const d of BLOCKS){
    if (!d || !d.tiles) continue;
    d.tileIdx = [TILE[d.tiles[0]], TILE[d.tiles[1]], TILE[d.tiles[2]]];
  }
  return atlasCanvas;
}

// 밝기를 낮춘 타일 사본 (아이콘 음영용)
function shadedTileCanvas(tileIdx, brightness){
  const c = document.createElement('canvas');
  c.width = c.height = TILE_PX;
  const ctx = c.getContext('2d');
  ctx.drawImage(atlasCanvas, (tileIdx & 15) * TILE_PX, (tileIdx >> 4) * TILE_PX, TILE_PX, TILE_PX, 0, 0, TILE_PX, TILE_PX);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = `rgba(0,0,0,${1 - brightness})`;
  ctx.fillRect(0, 0, TILE_PX, TILE_PX);
  return c;
}

// 핫바/인벤토리용 아이소메트릭 블록 아이콘
function drawBlockIcon(canvas, blockId){
  const s = canvas.width, ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, s, s);
  const def = BLOCKS[blockId];
  if (!def || !def.tileIdx) return;
  if (def.cross || def.liquid){ // 평면 아이콘
    ctx.drawImage(atlasCanvas, (def.tileIdx[1] & 15) * TILE_PX, (def.tileIdx[1] >> 4) * TILE_PX,
      TILE_PX, TILE_PX, s * 0.1, s * 0.1, s * 0.8, s * 0.8);
    return;
  }
  const k = s * 0.46 / TILE_PX, cx = s / 2, y0 = s * 0.06;
  const top = shadedTileCanvas(def.tileIdx[0], 1.0);
  const left = shadedTileCanvas(def.tileIdx[1], 0.76);
  const right = shadedTileCanvas(def.tileIdx[1], 0.58);
  ctx.setTransform(k, k * 0.5, -k, k * 0.5, cx, y0);
  ctx.drawImage(top, 0, 0);
  ctx.setTransform(k, k * 0.5, 0, k, cx - k * TILE_PX, y0 + k * TILE_PX * 0.5);
  ctx.drawImage(left, 0, 0);
  ctx.setTransform(k, -k * 0.5, 0, k, cx, y0 + k * TILE_PX);
  ctx.drawImage(right, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

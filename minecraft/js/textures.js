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

  // 물/용암 4프레임 애니메이션 — 물 0~3, 용암 4~7 고정 (렌더러가 u 오프셋으로 프레임 전환)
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
  for (let f = 0; f < 4; f++){
    tile('lava' + f, (put, r) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
        const n = wg[((y + f*7) & 31) * 32 + ((x + f*4) & 31)];
        const w = Math.sin((x - f*3) * 0.8 + y * 0.6 + n * 4) * 0.5 + n; // 0~1.5
        const hot = w > 1.05; // 밝은 균열
        put(x, y, hot ? [255, 216 + n*30 | 0, 90] : [200 + w*40 | 0, 60 + w*45 | 0, 18], 235);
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

  // ── 신규 블록 타일 ──
  tile('torch', (put, r) => { // 2px 막대 + 발광 머리 (모델이 x7~8, y6~15 영역 사용)
    for (let y = 8; y < 16; y++) for (let x = 7; x <= 8; x++) put(x, y, vary([146, 116, 70], 8, r));
    for (let x = 7; x <= 8; x++){ put(x, 6, [255, 235, 140]); put(x, 7, [255, 180, 60]); }
  });
  tile('table_top', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const border = x < 1 || x > 14 || y < 1 || y > 14;
      put(x, y, border ? vary([104, 80, 48], 6, r) : vary([172, 138, 84], 7, r));
    }
    for (let y = 2; y < 14; y++){ put(7, y, [120, 94, 56]); put(8, y, [120, 94, 56]); } // 십자 홈
    for (let x = 2; x < 14; x++){ put(x, 7, [120, 94, 56]); put(x, 8, [120, 94, 56]); }
  });
  tile('table_side', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++)
      put(x, y, y < 3 ? vary([172, 138, 84], 7, r) : vary(WOOD, 6, r));
    // 공구 무늬
    for (let y = 5; y <= 9; y++) put(4, y, [90, 68, 40]);
    for (let x = 3; x <= 5; x++) put(x, 5, [140, 140, 145]);
    for (let y = 5; y <= 9; y++) put(11, y, [90, 68, 40]);
    for (let x = 10; x <= 12; x++) put(x, 6, [150, 120, 60]);
  });
  tile('furnace_top', (put, r) => blotch(put, r, [110, 110, 110], 8, 7));
  tile('furnace_side', (put, r) => {
    blotch(put, r, [120, 120, 120], 8, 7);
    for (let y = 6; y <= 11; y++) for (let x = 4; x <= 11; x++) put(x, y, vary([52, 52, 52], 8, r)); // 아궁이
  });
  tile('furnace_lit', (put, r) => {
    blotch(put, r, [120, 120, 120], 8, 7);
    for (let y = 6; y <= 11; y++) for (let x = 4; x <= 11; x++){
      const fire = y > 8 || (y === 8 && r() < 0.5);
      put(x, y, fire ? (r() < 0.4 ? [255, 220, 90] : [255, 140, 30]) : vary([52, 52, 52], 8, r));
    }
  });
  tile('chest_top', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const border = x < 1 || x > 14 || y < 1 || y > 14;
      put(x, y, border ? vary([96, 72, 40], 5, r) : vary([158, 116, 60], 7, r));
    }
  });
  tile('chest_side', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const border = x < 1 || x > 14 || y < 1 || y > 14 || y === 6;
      put(x, y, border ? vary([96, 72, 40], 5, r) : vary([158, 116, 60], 7, r));
    }
    for (let y = 5; y <= 8; y++) for (let x = 7; x <= 8; x++) put(x, y, [190, 190, 200]); // 자물쇠
  });
  tile('sapling', (put, r) => {
    for (let y = 9; y <= 15; y++) put(7, y, vary([110, 84, 50], 8, r)); // 줄기
    for (let y = 2; y <= 9; y++) for (let x = 3; x <= 12; x++){
      const d = Math.abs(x - 7.5) + Math.abs(y - 5.5);
      if (d < 5 && r() < 0.75) put(x, y, vary([56, 138, 48], 16, r));
    }
  });
  tile('stone_brick', (put, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const row = y >> 2, mortar = (y & 3) === 3 || ((x + (row & 1 ? 4 : 0)) & 7) === 7;
      put(x, y, mortar ? vary([88, 88, 88], 5, r) : vary([132, 132, 132], 8, r));
    }
  });
  function metalBlock(name, base, dark){
    tile(name, (put, r) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
        const edge = x === 0 || y === 0 ? 1.12 : x === 15 || y === 15 ? 0.8 : 1;
        put(x, y, vary(shade(base, edge), 5, r));
      }
      put(3, 3, shade(base, 1.25)); put(4, 3, shade(base, 1.2)); // 광택
      for (let i = 0; i < 4; i++) put(2 + r()*12 | 0, 2 + r()*12 | 0, dark);
    });
  }
  metalBlock('iron_block', [222, 222, 222], [170, 170, 175]);
  metalBlock('gold_block', [250, 216, 78], [200, 160, 40]);
  metalBlock('diamond_block', [110, 226, 220], [70, 175, 170]);

  // ── 파괴 크랙 5단계 (검은 균열, 알파) ──
  for (let s = 0; s < 5; s++){
    tile('crack' + s, (put, r) => {
      const cr = mulberry32(0xCACC + s * 0); // 단계 간 균열이 이어지도록 같은 시드
      const branches = 3 + s * 2;
      for (let i = 0; i < branches; i++){
        let x = 2 + cr() * 12 | 0, y = 2 + cr() * 12 | 0;
        const len = 3 + s * 2 + cr() * 4;
        for (let j = 0; j < len; j++){
          put(x, y, [20, 20, 20], 150 + s * 20);
          x += cr() < 0.5 ? (cr() < 0.5 ? 1 : -1) : 0;
          y += cr() < 0.5 ? (cr() < 0.5 ? 1 : -1) : 0;
          x = clamp(x, 0, 15); y = clamp(y, 0, 15);
        }
      }
    });
  }

  // ── 아이템 아이콘 (평면) ──
  tile('i_stick', (put, r) => {
    for (let i = 0; i < 9; i++){ put(4 + i, 12 - i, vary([146, 116, 70], 8, r)); put(5 + i, 12 - i, vary([120, 94, 56], 8, r)); }
  });
  function lumpIcon(name, col, hi){
    tile(name, (put, r) => {
      for (let y = 5; y <= 12; y++) for (let x = 4; x <= 11; x++){
        const d = Math.hypot(x - 7.5, y - 8.5);
        if (d < 3.6 + r()) put(x, y, vary(col, 10, r));
      }
      put(6, 7, hi); put(7, 6, hi);
    });
  }
  lumpIcon('i_coal', [52, 52, 52], [100, 100, 100]);
  lumpIcon('i_charcoal', [66, 52, 40], [110, 90, 70]);
  function ingotIcon(name, col){
    tile(name, (put, r) => {
      for (let y = 0; y < 5; y++) for (let x = 0; x < 10; x++){ // 평행사변형 주괴
        const px = 3 + x + (4 - y) * 0.5 | 0, py = 6 + y;
        put(px, py, vary(shade(col, y === 0 ? 1.2 : y === 4 ? 0.75 : 1), 6, r));
      }
    });
  }
  ingotIcon('i_iron', [222, 222, 222]);
  ingotIcon('i_gold', [250, 216, 78]);
  tile('i_diamond', (put, r) => { // 위는 평평, 아래는 뾰족한 보석
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++){
      const dx = Math.abs(x - 5.5);
      if (y < 3 ? dx < 4 : dx < (8 - y) * 0.9)
        put(2 + x, 4 + y, vary(y < 2 ? [180, 250, 248] : [90, 222, 216], 12, r));
    }
  });
  tile('i_apple', (put, r) => {
    for (let y = 5; y <= 12; y++) for (let x = 4; x <= 11; x++){
      const d = Math.hypot(x - 7.5, y - 8.5);
      if (d < 3.8) put(x, y, vary(x < 7 ? [220, 40, 40] : [190, 30, 36], 10, r));
    }
    put(7, 4, [110, 84, 50]); put(8, 3, [70, 140, 50]); put(9, 3, [70, 140, 50]);
  });
  tile('i_berry', (put, r) => {
    const spots = [[5, 7], [9, 6], [7, 10], [10, 10]];
    for (const [bx, by] of spots){
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++)
        if (Math.abs(x) + Math.abs(y) < 2) put(bx + x, by + y, vary([210, 50, 70], 12, r));
      put(bx, by - 1, [90, 160, 60]);
    }
  });
  // 도구 아이콘: 재질 색으로 머리를, 막대로 손잡이를 그린다
  const MAT_COL = { wood: [162, 131, 79], stone: [130, 130, 130], iron: [222, 222, 222], gold: [250, 216, 78], diamond: [110, 226, 220] };
  function handle(put, r){
    for (let i = 0; i < 8; i++){ put(4 + i, 12 - i, vary([146, 116, 70], 8, r)); put(5 + i, 12 - i, vary([110, 86, 52], 8, r)); }
  }
  for (const m of Object.keys(MAT_COL)){
    const C = MAT_COL[m];
    tile(`t_pick_${m}`, (put, r) => {
      handle(put, r);
      for (let i = 0; i < 7; i++){ // 곡선 헤드
        put(5 + i, 3 + Math.round(Math.pow(i - 3, 2) * 0.22), vary(C, 8, r));
        put(5 + i, 4 + Math.round(Math.pow(i - 3, 2) * 0.22), vary(shade(C, 0.8), 8, r));
      }
    });
    tile(`t_axe_${m}`, (put, r) => {
      handle(put, r);
      for (let y = 2; y <= 7; y++) for (let x = 8; x <= 12; x++)
        if (x - 8 + Math.abs(y - 4.5) < 4.2) put(x, y, vary(y > 5 ? shade(C, 0.8) : C, 8, r));
    });
    tile(`t_shovel_${m}`, (put, r) => {
      handle(put, r);
      for (let y = 1; y <= 5; y++) for (let x = 10; x <= 13; x++)
        if (Math.abs(x - 11.5) + Math.abs(y - 3) < 3.4) put(x, y, vary(y > 3 ? shade(C, 0.8) : C, 8, r));
    });
  }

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

// 핫바/인벤토리용 아이콘 — 블록은 아이소메트릭, 아이템은 평면
function drawBlockIcon(canvas, id){
  const s = canvas.width, ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, s, s);
  if (id >= 100){ // 아이템
    const t = TILE[ITEMS[id].tile];
    ctx.drawImage(atlasCanvas, (t & 15) * TILE_PX, (t >> 4) * TILE_PX,
      TILE_PX, TILE_PX, s * 0.08, s * 0.08, s * 0.84, s * 0.84);
    return;
  }
  const def = BLOCKS[id];
  if (!def || !def.tileIdx) return;
  if (def.cross || def.liquid || def.torchModel){ // 평면 아이콘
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

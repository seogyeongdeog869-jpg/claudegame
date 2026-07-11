// ============================================================
//  utils.js — 수학/노이즈 유틸리티
//  지형 생성과 배치가 모두 시드 기반이라 항상 같은 월드가 나온다.
// ============================================================
JJK.Utils = (function () {

  // 정수 좌표 → 0~1 의사난수 (시드 기반, 결정적)
  function hash2(x, y, seed) {
    let h = (seed | 0) ^ Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // 밸류 노이즈: 연속적인 2D 노이즈 (지형 높이의 기본 재료)
  function valueNoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = smoothstep(xf), v = smoothstep(yf);
    const a = hash2(xi, yi, seed);
    const b = hash2(xi + 1, yi, seed);
    const c = hash2(xi, yi + 1, seed);
    const d = hash2(xi + 1, yi + 1, seed);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }

  // 여러 옥타브를 겹친 노이즈 (자연스러운 언덕)
  function fbm(x, y, seed, octaves) {
    let total = 0, amp = 1, freq = 1, max = 0;
    for (let i = 0; i < (octaves || 4); i++) {
      total += valueNoise(x * freq, y * freq, seed + i * 1013) * amp;
      max += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return total / max; // 0~1
  }

  return {
    hash2: hash2,
    lerp: lerp,
    fbm: fbm,
    clamp: function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
    // 각도 차이를 -PI~PI 로 정규화
    angleDiff: function (a, b) {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
    randRange: function (min, max) { return min + Math.random() * (max - min); },
  };
})();

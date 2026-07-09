// ================= BELTS: item transport =================
'use strict';
const BELT_SPACING = 0.28;
const BELT_SPEED = 1.6; // tiles/sec base

// items on a belt: e.items = [{id, pos}], sorted by pos DESC (front first)
function beltHasRoom(e, atPos) {
  for (const it of e.items) if (Math.abs(it.pos - atPos) < BELT_SPACING) return false;
  return true;
}
function beltInsert(e, id, atPos) {
  if (!beltHasRoom(e, atPos)) return false;
  e.items.push({ id, pos: atPos });
  e.items.sort((a, b) => b.pos - a.pos);
  return true;
}
// take item near the middle/front that satisfies pred (inserter pickup)
function beltTakeNear(e, pred) {
  for (let i = 0; i < e.items.length; i++) {
    const it = e.items[i];
    if (it.pos > 0.25 && pred(it.id)) {
      e.items.splice(i, 1);
      return it.id;
    }
  }
  return null;
}

function updateBelt(e, dt) {
  if (!e.items.length) return;
  const speed = BELT_SPEED * G.mods.beltSpeed * dt;
  const [dx, dy] = DIRS[e.dir];
  const nx = e.x + dx, ny = e.y + dy;
  const next = entAt(nx, ny);
  // front item first (sorted desc)
  for (let i = 0; i < e.items.length; i++) {
    const it = e.items[i];
    let maxPos;
    if (i === 0) maxPos = 1.0; else maxPos = e.items[i - 1].pos - BELT_SPACING;
    it.pos = Math.min(it.pos + speed, Math.max(it.pos, maxPos));
    if (i === 0 && it.pos >= 1.0 - 1e-6) {
      // transfer to next
      if (next && next.type === 'belt') {
        // entry position depends on relative direction:
        let entry = 0;
        if (next.dir === (e.dir + 2) % 4) entry = -1; // facing each other: blocked
        if (entry >= 0 && beltHasRoom(next, entry)) {
          e.items.shift();
          next.items.push({ id: it.id, pos: entry });
          next.items.sort((a, b) => b.pos - a.pos);
          i--;
          continue;
        }
      } else if (next && next.type !== 'belt' && entCanAccept(next, it.id) && next.type === 'chest') {
        // belts feed directly only into chests (other machines need inserters)
        if (entGive(next, it.id)) { e.items.shift(); i--; continue; }
      }
      it.pos = 1.0;
    }
  }
}

// world position of an item on a belt
function beltItemXY(e, it) {
  const [dx, dy] = DIRS[e.dir];
  const t = it.pos - 0.5;
  return [e.x + 0.5 + dx * t, e.y + 0.5 + dy * t];
}

/* 운빨존망겜 — ui/input.js  (UI module)
 * Canvas pointer input (mouse + touch + pen, pointer capture): tap = select / deselect, drag a unit (8 px threshold)
 * onto another own slot = 'move' (UB.Render.setDrag ghost), long-press = select, tap partner slot = read-only panel,
 * tap lucky box = {c:'box'}. Keyboard shortcuts (DESIGN §6.4): Space/S 소환, Q 도박, W 강화, E 신화, R 사냥,
 * F or 1/2/3 배속, M 합성, X 판매, G 선물, P 일시정지 (Esc is handled by UB.UI.back()). No key acts behind a confirm
 * dialog; behind the pause menu only P. A move / M merge tells UB.UI first (expectMove / expectMerge) so the unit panel
 * follows the unit — also on a P2P guest, whose board only changes when the host's snapshot arrives. */
(function (UB) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    UB.Input = { init: function () {}, setEnabled: function () {}, cancel: function () {}, destroy: function () {} };
    return;
  }

  var DRAG_PX = 8, LONG_MS = 430, SUMMON_KEY_GAP = 120;
  var canvas = null, hooks = {}, enabled = true, bound = false;
  var down = null;       // active pointer gesture
  var hoverRaf = 0, hoverEv = null;
  var lastKeySummon = 0;
  var ownSel = null;     // fallback selection tracking when UB.UI is absent

  function rep(e, w) { if (UB.reportError) UB.reportError(e, w); }
  function game() { try { return hooks.getGame ? hooks.getGame() : null; } catch (e) { rep(e, 'input.getGame'); return null; } }
  function me() { try { return hooks.myIdx ? (hooks.myIdx() | 0) : 0; } catch (e) { return 0; } }
  function send(cmd) { try { return hooks.command ? hooks.command(cmd) : null; } catch (e) { rep(e, 'input.command'); return null; } }
  function sfx(n) { try { if (UB.Audio && UB.Audio.play) UB.Audio.play(n); } catch (e) { /* optional */ } }
  function select(sel) {
    ownSel = sel ? { p: sel.p, slot: sel.slot } : null;
    try {
      if (hooks.select) hooks.select(sel);
      else {
        if (UB.UI && UB.UI.select) UB.UI.select(sel);
        else if (UB.Render && UB.Render.setSelection) UB.Render.setSelection(sel);
      }
    } catch (e) { rep(e, 'input.select'); }
  }
  function curSel() {
    try { if (UB.UI && UB.UI.selection) return UB.UI.selection(); } catch (e) { /* fallthrough */ }
    return ownSel;
  }
  function inGame() {
    if (!enabled) return false;
    try { if (UB.UI && UB.UI.current && UB.UI.current() !== 'game') return false; } catch (e) { /* ignore */ }
    var g = game();
    return !!(g && g.players && g.phase !== 'won' && g.phase !== 'lost');
  }
  function local(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function hit(x, y) {
    try { return UB.Render && UB.Render.hitTest ? UB.Render.hitTest(x, y) : null; } catch (e) { rep(e, 'input.hitTest'); return null; }
  }
  function slotOf(g, h) {
    if (!h || typeof h.slot !== 'number' || !g || !g.players[h.p]) return null;
    return g.players[h.p].slots[h.slot] || null;
  }
  function setDrag(d) { try { if (UB.Render && UB.Render.setDrag) UB.Render.setDrag(d); } catch (e) { rep(e, 'input.setDrag'); } }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  // ── pointer gesture ──────────────────────────────────────────
  function onDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    if (down) {                       // second finger → cancel current gesture (no accidental drags while pinching)
      if (e.pointerId !== down.id) cancel();
      return;
    }
    if (!inGame()) return;
    var p = local(e), g = game(), h = hit(p.x, p.y), my = me();
    var sl = slotOf(g, h);
    down = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), hit: h, drag: false, long: false,
             canDrag: !!(h && h.p === my && sl && sl.u && !g.paused), lt: 0, over: -1, type: e.pointerType };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (h && typeof h.slot === 'number' && sl && sl.u) {
      down.lt = setTimeout(function () {
        if (!down || down.drag) return;
        down.long = true;
        vibrate(12);
        var s = curSel();
        if (!(s && s.p === h.p && s.slot === h.slot)) select({ p: h.p, slot: h.slot });
      }, LONG_MS);
    }
    if (e.pointerType !== 'mouse') e.preventDefault();
  }
  function onMove(e) {
    if (!down) { hover(e); return; }
    if (e.pointerId !== down.id) return;
    var p = local(e);
    down.x = p.x; down.y = p.y;
    var dx = p.x - down.x0, dy = p.y - down.y0;
    if (!down.drag && down.canDrag && dx * dx + dy * dy > DRAG_PX * DRAG_PX) {
      down.drag = true;
      clearTimeout(down.lt);
      canvas.style.cursor = 'grabbing';
      sfx('select');
      vibrate(8);
    }
    if (down.drag) {
      var h = hit(p.x, p.y), my = me();
      var over = h && h.p === my && typeof h.slot === 'number' ? h.slot : -1;
      if (over !== down.over && over >= 0 && over !== down.hit.slot) vibrate(5);
      down.over = over;
      setDrag({ p: my, from: down.hit.slot, sx: p.x, sy: p.y, over: over });
      e.preventDefault();
    }
  }
  function onUp(e) {
    if (!down || e.pointerId !== down.id) return;
    var d = down;
    down = null;
    clearTimeout(d.lt);
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    canvas.style.cursor = '';
    if (d.drag) {
      setDrag(null);
      var to = d.over, from = d.hit.slot;
      if (to >= 0 && to !== from && inGame()) {
        // the unit panel follows the moved unit: UB.UI handles it from the sim's 'move' event (synchronous on the
        // host, later on a P2P guest — re-selecting from the guest's stale board here picked the wrong unit)
        var ui = UB.UI;
        if (ui && ui.expectMove) { try { ui.expectMove(from, to); } catch (err) { rep(err, 'input.expectMove'); } }
        var res = send({ c: 'move', from: from, to: to });
        sfx('drop');
        if (!ui || !ui.expectMove) {                         // standalone (no UB.UI): keep the fallback selection
          var s = curSel(), g = game(), my = me();
          if (s && s.p === my && s.slot === from && !(res && res.pending)) {
            var t = g && g.players[my] && g.players[my].slots[to];
            select(t && t.u ? { p: my, slot: to } : null);
          }
        }
      }
      return;
    }
    if (d.long) return;
    tap(d.hit);
  }
  function cancel() {
    if (!down) return;
    clearTimeout(down.lt);
    if (down.drag) setDrag(null);
    try { canvas.releasePointerCapture(down.id); } catch (err) { /* ignore */ }
    down = null;
    if (canvas) canvas.style.cursor = '';
  }
  function tap(h) {
    if (!inGame()) return;
    var g = game(), my = me();
    if (!h) { if (curSel()) select(null); return; }
    if (h.box) {
      if (h.p === my) { send({ c: 'box' }); sfx('click'); }
      return;
    }
    if (typeof h.slot === 'number') {
      var sl = slotOf(g, h), s = curSel();
      if (sl && sl.u) {
        if (s && s.p === h.p && s.slot === h.slot) select(null);
        else select({ p: h.p, slot: h.slot });
      } else if (s) select(null);
      return;
    }
    if (curSel()) select(null);
  }
  function hover(e) {
    if (e.pointerType !== 'mouse') return;
    hoverEv = e;
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(function () {
      hoverRaf = 0;
      if (!hoverEv || down || !canvas) return;
      if (!inGame()) { canvas.style.cursor = ''; return; }
      var p = local(hoverEv), h = hit(p.x, p.y), g = game(), sl = slotOf(g, h);
      canvas.style.cursor = (h && h.box && h.p === me()) ? 'pointer' : (sl && sl.u ? (h.p === me() ? 'grab' : 'pointer') : '');
    });
  }

  // ── keyboard ─────────────────────────────────────────────────
  function typing(t) {
    if (UB.UI && UB.UI.isTyping) { try { return UB.UI.isTyping(); } catch (e) { /* fallthrough */ } }
    t = t || document.activeElement;
    return !!t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable);
  }
  function onKey(e) {
    if (!enabled || e.ctrlKey || e.metaKey || e.altKey) return;
    if (typing(e.target)) return;
    if (!inGame()) return;
    var g = game(), my = me(), code = e.code || '', k = (e.key || '').toLowerCase();
    var s = curSel(), handled = true;
    var ui = UB.UI || {};
    // nothing acts behind a confirm dialog (Esc / its buttons answer it), and behind the pause menu only P works
    try {
      if (ui.modalOpen && ui.modalOpen()) { if (code === 'Space' || k === ' ') e.preventDefault(); return; }
      if (ui.pauseMenuOpen && ui.pauseMenuOpen() && code !== 'KeyP') { if (code === 'Space' || k === ' ') e.preventDefault(); return; }
    } catch (err) { rep(err, 'input.onKey'); }
    switch (code) {
      case 'Space': case 'KeyS': {
        var t = performance.now();
        if (t - lastKeySummon < SUMMON_KEY_GAP) break;
        lastKeySummon = t;
        // a held key repeats only while summons can land; the first press alone explains a refusal (err toast)
        if (ui.summon) ui.summon(e.repeat); else if (!e.repeat) send({ c: 'summon' });
        break;
      }
      case 'KeyQ': if (!e.repeat && ui.togglePanel) ui.togglePanel('gamble'); break;
      case 'KeyW': if (!e.repeat && ui.togglePanel) ui.togglePanel('upgrade'); break;
      case 'KeyE': if (!e.repeat && ui.togglePanel) ui.togglePanel('myth'); break;
      case 'KeyR': if (!e.repeat && ui.togglePanel) ui.togglePanel('hunt'); break;
      case 'KeyF': if (!e.repeat) { send({ c: 'speed', v: ((g.speed || 1) % 3) + 1 }); sfx('toggle'); } break;
      case 'Digit1': case 'Numpad1': if (!e.repeat) { send({ c: 'speed', v: 1 }); sfx('toggle'); } break;
      case 'Digit2': case 'Numpad2': if (!e.repeat) { send({ c: 'speed', v: 2 }); sfx('toggle'); } break;
      case 'Digit3': case 'Numpad3': if (!e.repeat) { send({ c: 'speed', v: 3 }); sfx('toggle'); } break;
      case 'KeyM':
        if (!e.repeat && s && s.p === my) {
          if (ui.expectMerge) ui.expectMerge(s.slot);          // the panel follows to the merge result
          send({ c: 'merge', s: s.slot }); sfx('click');
        }
        break;
      case 'KeyX': if (s && s.p === my) { send({ c: 'sell', s: s.slot }); sfx('click'); } break;
      case 'KeyG': if (!e.repeat && s && s.p === my && g.players.length > 1) { send({ c: 'gift', s: s.slot }); sfx('click'); } break;
      case 'KeyP': if (!e.repeat && ui.requestPause) ui.requestPause(!(g.mode === 'p2p' && !g.offline ? ui.pauseMenuOpen && ui.pauseMenuOpen() : g.paused)); break;
      default:
        handled = false;
        if (k === ' ') handled = true;
    }
    if (handled) e.preventDefault();
  }

  function init(cv, h) {
    hooks = h || {};
    if (bound && canvas === cv) return;
    if (bound) destroy();
    canvas = cv;
    if (!canvas) return;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', onDown, { passive: false });
    canvas.addEventListener('pointermove', onMove, { passive: false });
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('lostpointercapture', function (e) { if (down && e.pointerId === down.id) cancel(); });
    canvas.addEventListener('pointerleave', function () { if (!down && canvas) canvas.style.cursor = ''; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', cancel);
    bound = true;
  }
  function destroy() {
    if (!canvas) return;
    cancel();
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('blur', cancel);
    bound = false;
    canvas = null;
  }

  UB.Input = {
    init: init,
    setEnabled: function (v) { enabled = !!v; if (!enabled) cancel(); },
    cancel: cancel,
    destroy: destroy,
    dragging: function () { return !!(down && down.drag); }
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

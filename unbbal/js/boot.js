/* 운빨존망겜 — boot: global namespace + tiny event bus.
 * Loaded first. Works in browsers (window.UB) and Node (globalThis.UB). */
(function (root) {
  'use strict';
  var UB = root.UB = root.UB || {};
  UB.VERSION = '1.0.0';
  UB.PROTOCOL = 1; // bump when the net message/snapshot format changes

  // ── Event bus ────────────────────────────────────────────────
  // UB.bus.on(type, fn) → unsubscribe fn;  UB.bus.emit(type, payload)
  // type '*' receives every emit as fn(type, payload).
  var handlers = {};
  UB.bus = {
    on: function (type, fn) {
      (handlers[type] = handlers[type] || []).push(fn);
      return function () { UB.bus.off(type, fn); };
    },
    off: function (type, fn) {
      var list = handlers[type];
      if (!list) return;
      var i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit: function (type, payload) {
      var list = handlers[type], i;
      if (list) {
        list = list.slice();
        for (i = 0; i < list.length; i++) {
          try { list[i](payload); } catch (e) { UB.reportError(e, 'bus:' + type); }
        }
      }
      var all = handlers['*'];
      if (all) {
        all = all.slice();
        for (i = 0; i < all.length; i++) {
          try { all[i](type, payload); } catch (e) { UB.reportError(e, 'bus:*'); }
        }
      }
    }
  };

  // ── Error reporting (never let one module crash the frame) ──
  UB.errors = [];
  UB.reportError = function (err, where) {
    UB.errors.push({ where: where || '?', msg: String(err && err.stack || err) });
    if (UB.errors.length > 50) UB.errors.shift();
    if (typeof console !== 'undefined') console.error('[UB]', where || '', err);
  };

  UB.isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
})(typeof window !== 'undefined' ? window : globalThis);

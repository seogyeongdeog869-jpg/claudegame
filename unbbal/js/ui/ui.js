/* 운빨존망겜 — ui/ui.js  (UI module)
 * DOM UI: title / difficulty / lobby / game HUD / result / codex / settings screens, bottom-sheet panels
 * (도박·강화·신화·사냥·유닛), center banners, toasts, pause menu — plus UB.Save (localStorage 'ubzm.v1').
 * The UI never touches the sim: it READS the game (or guest view) in update() and talks to the app only through
 * the init hooks { command(cmd), action(name, data) }. All per-frame DOM writes are diffed. */
(function (UB) {
  'use strict';

  var HAS_DOM = typeof window !== 'undefined' && typeof document !== 'undefined';

  // ═════════════════════════════════ UB.Save ═════════════════════════════════
  var SAVE_KEY = 'ubzm.v1';
  var DIFFS = ['easy', 'normal', 'hard', 'hell'];
  var METHODS = ['peer', 'manual', 'local'];

  function reducedMotion() {
    try { return HAS_DOM && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }
  function defaultSettings() {
    return { master: 0.8, music: 0.6, sfx: 0.85, muted: false, dmgNumbers: true, shake: !reducedMotion(),
             quality: 'high', lastDiff: 'normal', method: 'peer', tips: true, diffChosen: false };
  }
  function defaultName() { return '운빨러' + (1000 + Math.floor(Math.random() * 9000)); }
  function defaults() {
    return {
      v: 1, name: defaultName(), settings: defaultSettings(), best: {},
      codex: { units: {}, monsters: {} },
      stats: { games: 0, wins: 0, kills: 0, summons: 0, myths: 0, time: 0, gambles: 0 },
      tut: { seen: {} }      // first-play coach marks already shown (key → 1)
    };
  }
  var TUT_KEYS = ['summon', 'merge', 'myth', 'gamble', 'boss', 'speed'];
  function sanitizeName(v) {
    if (typeof v !== 'string') return '';
    return v.replace(/[\u0000-\u001f<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  }
  function num01(v, d) { return typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : d; }
  function nonNeg(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function validUnit(id) {
    if (typeof id !== 'string' || id.length > 24) return false;
    return !(UB.Data && UB.Data.UNITS) || Object.prototype.hasOwnProperty.call(UB.Data.UNITS, id);
  }
  function validMon(id) {
    if (typeof id !== 'string' || id.length > 24) return false;
    return !(UB.Data && UB.Data.MONSTERS) || Object.prototype.hasOwnProperty.call(UB.Data.MONSTERS, id);
  }
  function mergeSave(d, raw) {
    if (!raw || typeof raw !== 'object') return d;
    var n = sanitizeName(raw.name);
    if (n) d.name = n;
    var s = raw.settings || {}, S = d.settings;
    S.master = num01(s.master, S.master); S.music = num01(s.music, S.music); S.sfx = num01(s.sfx, S.sfx);
    if (typeof s.muted === 'boolean') S.muted = s.muted;
    if (typeof s.dmgNumbers === 'boolean') S.dmgNumbers = s.dmgNumbers;
    if (typeof s.shake === 'boolean') S.shake = s.shake;
    if (typeof s.tips === 'boolean') S.tips = s.tips;
    if (typeof s.diffChosen === 'boolean') S.diffChosen = s.diffChosen;
    if (s.quality === 'high' || s.quality === 'low') S.quality = s.quality;
    if (DIFFS.indexOf(s.lastDiff) >= 0) S.lastDiff = s.lastDiff;
    if (METHODS.indexOf(s.method) >= 0) S.method = s.method;
    var b = raw.best || {};
    DIFFS.forEach(function (k) {
      var e = b[k];
      if (!e || typeof e !== 'object') return;
      d.best[k] = { wave: nonNeg(e.wave), win: !!e.win, time: nonNeg(e.time), wins: nonNeg(e.wins), plays: nonNeg(e.plays) };
    });
    var c = raw.codex || {};
    if (c.units && typeof c.units === 'object') Object.keys(c.units).forEach(function (k) { if (validUnit(k)) d.codex.units[k] = 1; });
    if (c.monsters && typeof c.monsters === 'object') Object.keys(c.monsters).forEach(function (k) { if (validMon(k)) d.codex.monsters[k] = 1; });
    var st = raw.stats || {};
    Object.keys(d.stats).forEach(function (k) { d.stats[k] = nonNeg(st[k]); });
    var tu = raw.tut && typeof raw.tut === 'object' ? raw.tut : null;
    if (tu && tu.seen && typeof tu.seen === 'object') TUT_KEYS.forEach(function (k) { if (tu.seen[k]) d.tut.seen[k] = 1; });
    else if (!tu && d.stats.games > 0) TUT_KEYS.forEach(function (k) { d.tut.seen[k] = 1; });   // saves from before coach marks: not new
    return d;
  }
  var saveTimer = 0;
  // ── several tabs (incl. the 'local' P2P method = two tabs of one browser) share one save ──
  // Every tab remembers what it last read / wrote (`synced`). save() re-reads the stored save and folds this tab's
  // own changes since then into it: counters add their delta, best waves / wins / flags take the max / union,
  // name and settings take this tab's value only where this tab changed them. 'storage' events adopt the other
  // tab's writes the same way, so a long-lived tab never overwrites a result, best wave or codex entry.
  var synced = null;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function readStored() {
    var d = defaults();
    try {
      var raw = HAS_DOM && window.localStorage ? window.localStorage.getItem(SAVE_KEY) : null;
      if (raw) mergeSave(d, JSON.parse(raw));
      else return null;
    } catch (e) { return null; }
    return d;
  }
  /** fresh (stored) + this tab's changes since `base` → merged copy (fresh is not modified) */
  function foldSave(fresh, mine, base) {
    var out = clone(fresh), b = base || defaults(), k;
    var delta = function (m, bv) { return Math.max(0, (m | 0) - (bv | 0)); };
    if (mine.name !== b.name) out.name = mine.name;
    for (k in mine.settings) if (Object.prototype.hasOwnProperty.call(mine.settings, k) && mine.settings[k] !== b.settings[k]) out.settings[k] = mine.settings[k];
    for (k in out.stats) out.stats[k] = (out.stats[k] | 0) + delta(mine.stats[k], b.stats[k]);
    DIFFS.forEach(function (d) {
      var m = mine.best[d], f = out.best[d], bb = b.best[d] || { wave: 0, win: false, time: 0, wins: 0, plays: 0 };
      if (!m) return;
      if (!f) { out.best[d] = clone(m); return; }
      if (m.wave > f.wave) { f.wave = m.wave; f.time = m.time; }
      f.win = !!(f.win || m.win);
      f.wins += delta(m.wins, bb.wins);
      f.plays += delta(m.plays, bb.plays);
    });
    // sets (codex, seen tips): what this tab added is added, what it removed (초보 도움말 다시 보기) is removed
    var set3 = function (o, m, bs) {
      var id;
      for (id in m) if (!bs[id]) o[id] = 1;
      for (id in bs) if (!m[id]) delete o[id];
    };
    set3(out.codex.units, mine.codex.units, b.codex.units);
    set3(out.codex.monsters, mine.codex.monsters, b.codex.monsters);
    set3(out.tut.seen, mine.tut.seen, b.tut.seen);
    return out;
  }
  /** replace Save.data's contents in place (callers may hold Save.data / Save.data.settings) */
  function adopt(d) {
    var D0 = Save.data;
    D0.v = d.v; D0.name = d.name;
    ['settings', 'best', 'codex', 'stats', 'tut'].forEach(function (k) {
      var o = D0[k];
      if (!o || typeof o !== 'object') { D0[k] = d[k]; return; }
      Object.keys(o).forEach(function (x) { delete o[x]; });
      Object.keys(d[k]).forEach(function (x) { o[x] = d[k][x]; });
    });
  }
  var Save = {
    key: SAVE_KEY,
    data: defaults(),
    load: function () {
      var d = readStored() || defaults();
      Save.data = d;
      synced = clone(d);
      return d;
    },
    save: function () {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
      try {
        if (HAS_DOM && window.localStorage) {
          var fresh = readStored();
          if (fresh && synced) adopt(foldSave(fresh, Save.data, synced));
          window.localStorage.setItem(SAVE_KEY, JSON.stringify(Save.data));
          synced = clone(Save.data);
          return true;
        }
      } catch (e) { /* quota / private mode */ }
      return false;
    },
    /** another tab wrote the save ('storage' event): take its data plus this tab's unsaved changes */
    sync: function () {
      try {
        var fresh = readStored();
        if (!fresh) return false;
        var before = JSON.stringify(Save.data.settings) + Save.data.name;
        adopt(foldSave(fresh, Save.data, synced || defaults()));
        synced = fresh;
        return before !== JSON.stringify(Save.data.settings) + Save.data.name;
      } catch (e) { return false; }
    },
    saveSoon: function () {
      if (saveTimer || !HAS_DOM) return;
      saveTimer = setTimeout(function () { saveTimer = 0; Save.save(); }, 400);
    },
    discover: function (id) {
      try {
        if (!validUnit(id) || Save.data.codex.units[id]) return false;
        Save.data.codex.units[id] = 1; Save.saveSoon(); return true;
      } catch (e) { return false; }
    },
    discoverMonster: function (t) {
      try {
        if (!validMon(t) || Save.data.codex.monsters[t]) return false;
        Save.data.codex.monsters[t] = 1; Save.saveSoon(); return true;
      } catch (e) { return false; }
    },
    isDiscovered: function (id) { try { return !!Save.data.codex.units[id]; } catch (e) { return false; } },
    isMonsterSeen: function (t) { try { return !!Save.data.codex.monsters[t]; } catch (e) { return false; } },
    best: function (diff) {
      var b = Save.data.best && Save.data.best[diff];
      return b || { wave: 0, win: false, time: 0, wins: 0, plays: 0 };
    },
    /** r: {diff, wave, win, time, kills, summons, myths, gambles} → {newBest, prev, best} */
    recordResult: function (r) {
      var out = { newBest: false, prev: null, best: null };
      try {
        r = r || {};
        Save.sync();                                         // another tab may have played meanwhile (best / NEW 기록)
        var diff = DIFFS.indexOf(r.diff) >= 0 ? r.diff : 'normal';
        var b = Save.data.best[diff] || (Save.data.best[diff] = { wave: 0, win: false, time: 0, wins: 0, plays: 0 });
        out.prev = { wave: b.wave, win: b.win };
        var wave = nonNeg(r.wave), win = !!r.win;
        out.newBest = wave > b.wave || (win && !b.win);
        if (wave > b.wave) { b.wave = wave; b.time = nonNeg(r.time); }
        if (win) { b.win = true; b.wins++; }
        b.plays++;
        var st = Save.data.stats;
        st.games++; if (win) st.wins++;
        st.kills += nonNeg(r.kills); st.summons += nonNeg(r.summons); st.myths += nonNeg(r.myths);
        st.gambles += nonNeg(r.gambles); st.time += nonNeg(r.time);
        Save.save();
        out.best = Save.data.best[diff] || b;
      } catch (e) { if (UB.reportError) UB.reportError(e, 'Save.recordResult'); }
      return out;
    },
    setName: function (v) {
      var n = sanitizeName(v);
      if (n) { Save.data.name = n; Save.saveSoon(); }
      return Save.data.name;
    },
    tipSeen: function (k) { try { return !!Save.data.tut.seen[k]; } catch (e) { return true; } },
    markTip: function (k) {
      try { if (TUT_KEYS.indexOf(k) < 0 || Save.data.tut.seen[k]) return false; Save.data.tut.seen[k] = 1; Save.saveSoon(); return true; }
      catch (e) { return false; }
    },
    resetTips: function () { try { Save.data.tut.seen = {}; Save.saveSoon(); } catch (e) { /* ignore */ } },
    reset: function () {
      Save.data = defaults();
      synced = clone(Save.data);
      try { if (HAS_DOM && window.localStorage) window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
      return Save.data;
    }
  };
  UB.Save = Save;

  if (!HAS_DOM) {
    var noop = function () {};
    UB.UI = { init: noop, show: noop, update: noop, onEvent: noop, select: noop, lobby: noop, toast: noop,
              reserved: function () { return { top: 0, bottom: 0 }; }, current: function () { return null; },
              selection: function () { return null; }, panel: noop, togglePanel: noop, back: noop, setNet: noop,
              banner: noop, pulse: noop, applySettings: noop, isTyping: function () { return false; } };
    return;
  }

  // ═════════════════════════════════ helpers ═════════════════════════════════
  var D = function () { return UB.Data || {}; };
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var PERF = window.performance && performance.now ? performance : Date;
  function now() { return PERF.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtNum(n) {
    n = Math.round(n || 0);
    if (Math.abs(n) < 100000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return UB.Util && UB.Util.fmt ? UB.Util.fmt(n) : String(n);
  }
  function fmtBig(n) { return UB.Util && UB.Util.fmt ? UB.Util.fmt(n) : fmtNum(n); }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;   // 3:25:45 past an hour
  }
  /** Korean particle by the final consonant: josa('미믹','이','가') → '미믹이', josa('고블린 킹','은','는') … */
  function josa(word, withBatchim, without) {
    var w = String(word || ''), c = w.charCodeAt(w.length - 1);
    var has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[0-9lmnLMN]$/.test(w);
    return w + (has ? withBatchim : without);
  }
  function tpl(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function refs(rootEl) {
    var o = {};
    var list = rootEl.querySelectorAll('[data-ref]');
    for (var i = 0; i < list.length; i++) o[list[i].getAttribute('data-ref')] = list[i];
    if (rootEl.hasAttribute && rootEl.hasAttribute('data-ref')) o[rootEl.getAttribute('data-ref')] = rootEl;
    return o;
  }
  function setText(el, v) { if (el && el._t !== v) { el._t = v; el.textContent = v; } }
  function setHTML(el, v) { if (el && el._h !== v) { el._h = v; el.innerHTML = v; } }
  function setCls(el, c, on) {
    if (!el) return;
    on = !!on;
    var k = '_c' + c;
    if (el[k] !== on) { el[k] = on; el.classList.toggle(c, on); }
  }
  function setStyle(el, p, v) { if (el && el['_s' + p] !== v) { el['_s' + p] = v; el.style[p] = v; } }
  function setVar(el, p, v) { if (el && el['_v' + p] !== v) { el['_v' + p] = v; el.style.setProperty(p, v); } }
  function setAttr(el, a, v) { if (el && el['_a' + a] !== v) { el['_a' + a] = v; el.setAttribute(a, v); } }
  function setDis(el, v) { if (el && el._d !== !!v) { el._d = !!v; el.disabled = !!v; } }
  function setSrc(el, v) { if (el && v && el._src !== v) { el._src = v; el.src = v; } }
  function show_(el, v) { setCls(el, 'hide', !v); }
  function sfx(name) { try { if (UB.Audio && UB.Audio.play) UB.Audio.play(name); } catch (e) { /* audio optional */ } }
  function rep(e, where) { if (UB.reportError) UB.reportError(e, where); }
  function unitDef(id) { var U = D().UNITS; return U && U[id] || null; }
  function monDef(id) { var M = D().MONSTERS; return M && M[id] || null; }
  function rarity(r) {
    var R = D().RARITY;
    return (R && R[r]) || [{ name: '일반', color: '#c9d1d9' }, { name: '희귀', color: '#4da3ff' }, { name: '영웅', color: '#b46bff' },
      { name: '전설', color: '#ffb526' }, { name: '신화', color: '#ff4d6d' }][clamp(r | 0, 0, 4)];
  }
  function anim(el, frames, opts) {
    try { if (el && el.animate && !reducedMotion()) return el.animate(frames, opts); } catch (e) { /* ignore */ }
    return null;
  }

  // ── imagery (UB.Sprites dataURLs, HiDPI) ──
  function iconSrc(name, css) {
    try { return UB.Sprites && UB.Sprites.iconURL ? UB.Sprites.iconURL(name, Math.round(css * DPR)) : ''; }
    catch (e) { rep(e, 'ui.icon'); return ''; }
  }
  function porSrc(id, css, sil) {
    try { return UB.Sprites && UB.Sprites.portraitURL ? UB.Sprites.portraitURL(id, Math.round(css * DPR), sil ? { silhouette: true } : null) : ''; }
    catch (e) { rep(e, 'ui.portrait'); return ''; }
  }
  function monSrc(t, css) {
    try { return UB.Sprites && UB.Sprites.monsterPortraitURL ? UB.Sprites.monsterPortraitURL(t, Math.round(css * DPR)) : ''; }
    catch (e) { rep(e, 'ui.monPortrait'); return ''; }
  }
  function ico(name, css, cls) {
    var s = iconSrc(name, css);
    return '<img class="ico ' + (cls || '') + '" alt="" draggable="false" width="' + css + '" height="' + css + '"' +
      (s ? ' src="' + s + '"' : '') + '>';
  }
  function por(id, css, cls, sil) {
    var s = porSrc(id, css, sil), u = unitDef(id);
    if (!s) {
      var r = u ? u.r : 0;
      return '<span class="por-fb ' + (cls || '') + '" style="width:' + css + 'px;height:' + css + 'px;--rc:' + rarity(r).color + '">' +
        esc(sil ? '?' : (u ? u.name.charAt(0) : '?')) + '</span>';
    }
    return '<img class="por ' + (cls || '') + '" alt="' + esc(sil ? '???' : (u ? u.name : id)) + '" draggable="false" width="' + css +
      '" height="' + css + '" src="' + s + '">';
  }
  function mpor(t, css, cls) {
    var s = monSrc(t, css), m = monDef(t);
    if (!s) return '<span class="por-fb ' + (cls || '') + '" style="width:' + css + 'px;height:' + css + 'px">' + esc(m ? m.name.charAt(0) : '?') + '</span>';
    return '<img class="por ' + (cls || '') + '" alt="' + esc(m ? m.name : t) + '" draggable="false" width="' + css + '" height="' + css + '" src="' + s + '">';
  }

  // ── inline SVG glyphs (crisp, no emoji) ──
  var SVG = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5L7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.2 7.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h13M12.5 6.5L18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6L22.6 21H1.4z" fill="#ffd84a" stroke="#1b1030" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9.2v5.4" stroke="#1b1030" stroke-width="2.7" stroke-linecap="round"/><circle cx="12" cy="17.7" r="1.55" fill="#1b1030"/></svg>',
    bang: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="#ff4d6d" stroke="#1b1030" stroke-width="1.6"/><path d="M12 6.6v6.6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.7" fill="#fff"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5.5 15.5h-.6A1.9 1.9 0 0 1 3 13.6V4.9A1.9 1.9 0 0 1 4.9 3h8.7a1.9 1.9 0 0 1 1.9 1.9v.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.8" fill="currentColor"/><circle cx="6" cy="12" r="2.8" fill="currentColor"/><circle cx="18" cy="18.5" r="2.8" fill="currentColor"/><path d="M8.4 10.7l7.2-3.9M8.4 13.3l7.2 3.9" stroke="currentColor" stroke-width="2.2"/></svg>',
    paste: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="17" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8.5" y="2.5" width="7" height="4.4" rx="1.4" fill="currentColor"/><path d="M8.5 12h7M8.5 16h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.4 4.4 0 0 0 6.2 0l3.1-3.1a4.4 4.4 0 0 0-6.2-6.2l-1.2 1.2M14 10a4.4 4.4 0 0 0-6.2 0l-3.1 3.1a4.4 4.4 0 0 0 6.2 6.2l1.2-1.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.4" r="4.4" fill="currentColor"/><path d="M3.8 21c.6-4.6 4-7.2 8.2-7.2s7.6 2.6 8.2 7.2z" fill="currentColor"/></svg>',
    bot: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="16" height="12.5" rx="4" fill="currentColor"/><circle cx="9" cy="13" r="1.9" fill="#1b1030"/><circle cx="15" cy="13" r="1.9" fill="#1b1030"/><path d="M12 7V3.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="3" r="1.6" fill="currentColor"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C12.9 7.6 16.4 11.1 24 12 16.4 12.9 12.9 16.4 12 24 11.1 16.4 7.6 12.9 0 12 7.6 11.1 11.1 7.6 12 0Z" fill="currentColor"/></svg>',
    clover: '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ubclv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dff7a"/><stop offset=".55" stop-color="#3fcf5f"/><stop offset="1" stop-color="#1f8f45"/></linearGradient></defs>' +
      '<path d="M50 52 C 55 70, 62 82, 72 92" fill="none" stroke="#1b1030" stroke-width="9" stroke-linecap="round"/><path d="M50 52 C 55 70, 62 82, 72 92" fill="none" stroke="#2e9c58" stroke-width="5" stroke-linecap="round"/>' +
      [0, 90, 180, 270].map(function (a) {
        return '<g transform="translate(50 50) rotate(' + (a + 45) + ')"><path d="M0 2 C -15 -8, -23 -17, -19 -28 C -15.5 -37, -5 -37, 0 -29 C 5 -37, 15.5 -37, 19 -28 C 23 -17, 15 -8, 0 2Z" fill="url(#ubclv)" stroke="#1b1030" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<path d="M-12 -26 C -10 -31, -5 -31, -3 -27" fill="none" stroke="#e8ffd8" stroke-width="3.5" stroke-linecap="round" opacity=".85"/></g>';
      }).join('') + '<circle cx="50" cy="50" r="5" fill="#1f8f45" stroke="#1b1030" stroke-width="3"/></svg>',
    dice: '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="ubdice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1e8ff"/><stop offset="1" stop-color="#cdb8ff"/></linearGradient></defs>' +
      '<rect x="12" y="16" width="76" height="76" rx="18" fill="#7a4fd6" stroke="#1b1030" stroke-width="5"/>' +
      '<rect x="10" y="8" width="76" height="76" rx="18" fill="url(#ubdice)" stroke="#1b1030" stroke-width="5"/>' +
      '<path d="M22 18 h40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
      '<circle cx="30" cy="28" r="7" fill="#ff4d6d"/><circle cx="66" cy="28" r="7" fill="#3a2466"/><circle cx="48" cy="46" r="7" fill="#3a2466"/>' +
      '<circle cx="30" cy="64" r="7" fill="#3a2466"/><circle cx="66" cy="64" r="7" fill="#3a2466"/></svg>',
    sword: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3H21v6.5L10.5 20 4 13.5z" fill="currentColor"/></svg>',
    aim: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" fill="none" stroke="#1b1030" stroke-width="8"/>' +
      '<circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="4.5" fill="currentColor" stroke="#1b1030" stroke-width="2.5"/>' +
      '<path d="M24 2v11M24 35v11M2 24h11M35 24h11" stroke="#1b1030" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>'
  };

  // ═════════════════════════════════ state ═════════════════════════════════
  var root = null, hooks = {}, inited = false;
  var S = {};            // screen elements: S.title.el / S.title.r (refs)
  var cur = null;        // current main screen
  var over = null;       // 'settings' | 'codex' shown over the game
  var G = null, ME = 0;  // last game/view and my player index (from update)
  var sel = null;        // {p, slot}
  var panelName = null, panelOpts = null;
  var P_ = {};           // panels: name → {el, r, refresh}
  var lastPanelRefresh = 0;
  var netInfo = { rtt: null, unstable: false };
  var diffMode = 'solo', diffPick = 'normal';
  var lobbyM = null;
  var reservedCache = { top: 0, bottom: 0 };
  var H = null;          // HUD refs
  var coopShown = null;
  var counters = null;
  var sumHold = null;
  var banner = { cur: null, q: [] };
  var timeStopShown = false;
  var gameSeq = 0;
  var lastCmdBtn = null, lastCmdAt = 0;
  var lastResultKey = null;
  var baseFieldH = 0, lastPanelClose = -1e9, lastFieldSample = 0;   // unfocused field height (renderer), for sheet caps
  var dockSide = 0;      // > 0: vertical side dock (short landscape solo) — its width incl. margins
  var boxSummon = 0;     // pending "행운 상자 무료 소환" toast (waits for the unit's summon event)
  var sumBtnW = 0;       // 소환 button width (measure()) — narrow co-op docks get the short hint

  function cmd(c, btn) {
    if (btn) { lastCmdBtn = btn; lastCmdAt = now(); }
    try { return hooks.command ? hooks.command(c) : null; } catch (e) { rep(e, 'ui.command'); return null; }
  }
  function action(name, data) {
    try { if (hooks.action) hooks.action(name, data || {}); } catch (e) { rep(e, 'ui.action:' + name); }
    try { if (UB.bus) UB.bus.emit('ui:action', { name: name, data: data || {} }); } catch (e) { /* ignore */ }
  }
  function myP() { return G && G.players ? G.players[ME] || null : null; }
  function coop() { return !!(G && G.players && G.players.length > 1); }

  // ═════════════════════════════════ init ═════════════════════════════════
  function init(rootEl, h) {
    if (inited) { hooks = h || hooks; return; }
    root = rootEl || document.getElementById('ui');
    if (!root) { root = document.createElement('div'); root.id = 'ui'; document.body.appendChild(root); }
    hooks = h || {};
    if (!Save.data || !Save.data.settings) Save.load();
    root.classList.add('ub-root');
    if ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) document.documentElement.classList.add('ub-touch');
    if (reducedMotion()) document.documentElement.classList.add('ub-reduced');
    buildAll();
    bindGlobal();
    inited = true;
    applySettings(false);
    measure();
    setTimeout(measure, 300);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); }).catch(function () {});
  }

  function buildAll() {
    root.innerHTML = '';
    buildGameLayer();
    buildTitle();
    buildDifficulty();
    buildLobby();
    buildCodex();
    buildSettings();
    buildResult();
    buildModal();
  }

  // ═════════════════════════════════ title ═════════════════════════════════
  function buildTitle() {
    var letters = ['운', '빨', '존', '망', '겜'];
    var el = tpl(
      '<section class="scr scr-title menu-bg" data-screen="title">' +
      '<div class="stars s1"></div><div class="stars s2"></div><div class="bg-orbs"></div>' +
      '<div class="title-wrap">' +
        '<div class="logo" data-ref="logo">' +
          '<div class="logo-rays"></div><div class="logo-glow"></div>' +
          '<div class="logo-dice">' + SVG.dice + '</div>' +
          '<div class="logo-clover">' + SVG.clover + '</div>' +
          '<h1 class="logo-text" aria-label="운빨존망겜">' + letters.map(function (c, i) {
            return '<span class="lg-l" style="--i:' + i + '" data-t="' + c + '">' + c + '</span>';
          }).join('') + '</h1>' +
          '<div class="logo-sub"><span>랜덤 소환 · 합성 · 신화 디펜스</span></div>' +
          '<i class="spk k1">' + SVG.spark + '</i><i class="spk k2">' + SVG.spark + '</i><i class="spk k3">' + SVG.spark + '</i>' +
          '<i class="spk k4">' + SVG.spark + '</i><i class="spk k5">' + SVG.spark + '</i>' +
        '</div>' +
        '<div class="lineup"><canvas data-ref="lineup"></canvas></div>' +
        '<div class="title-menu">' +
          '<button class="btn btn-gold big tm-b" data-act="title-solo">' + ico('play', 30) + '<span>혼자 하기</span></button>' +
          '<button class="btn btn-cyan tm-b" data-act="title-ai">' + SVG.bot.replace('<svg', '<svg class="svg-ico"') + '<span>AI와 협동</span></button>' +
          '<button class="btn btn-pink tm-b" data-act="title-p2p">' + SVG.user.replace('<svg', '<svg class="svg-ico"') + '<span>친구와 협동</span><em class="tm-tag">P2P</em></button>' +
          '<div class="tm-row">' +
            '<button class="btn btn-purple tm-s" data-act="title-codex">' + ico('myth', 24) + '<span>도감</span></button>' +
            '<button class="btn btn-glass tm-s" data-act="title-settings">' + ico('gear', 24) + '<span>설정</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="title-foot" data-ref="foot"></div>' +
      '</div></section>');
    root.appendChild(el);
    S.title = { el: el, r: refs(el) };
  }
  function refreshTitleFoot() {
    var best = 0, bd = null;
    DIFFS.forEach(function (d) { var b = Save.best(d); if (b.wave > best) { best = b.wave; bd = d; } });
    var DF = D().DIFFICULTY || {};
    var txt = '<span class="tf-name">' + SVG.user.replace('<svg', '<svg class="svg-ico sm"') + esc(Save.data.name) + '</span>';
    if (bd) txt += '<span class="tf-best">' + ico('crown', 16) + ' 최고 기록 ' + esc((DF[bd] && DF[bd].name) || bd) + ' W' + best + '</span>';
    txt += '<span class="tf-ver">v' + esc(UB.VERSION || '1.0') + '</span>';
    setHTML(S.title.r.foot, txt);
  }

  // title hero lineup (live sprites)
  var lineup = { raf: 0, t0: 0, w: 0, h: 0 };
  var LINEUP = [
    { id: 'windarcher', x: -0.33, s: 0.78, ph: 0.2 }, { id: 'luckycat', x: -0.17, s: 0.7, ph: 1.3 },
    { id: 'dragon', x: 0, s: 1, ph: 0 }, { id: 'icequeen', x: 0.17, s: 0.76, ph: 2.1 }, { id: 'casinoking', x: 0.33, s: 0.78, ph: 0.9 }
  ];
  var PARADE = ['slime', 'bat', 'goblin', 'mushroom', 'slime', 'ghost', 'imp', 'turtle'];
  function lineupFrame() {
    lineup.raf = 0;
    if (cur !== 'title' || !S.title) return;
    var cv = S.title.r.lineup;
    try {
      var w = cv.clientWidth, hgt = cv.clientHeight;
      if (!w || !hgt) { lineup.raf = requestAnimationFrame(lineupFrame); return; }
      if (w !== lineup.w || hgt !== lineup.h) {
        lineup.w = w; lineup.h = hgt;
        cv.width = Math.round(w * DPR); cv.height = Math.round(hgt * DPR);
      }
      var c = cv.getContext('2d'), t = (now() - lineup.t0) / 1000;
      c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.clearRect(0, 0, w, hgt);
      // the group (dragon 1.3 units above the ground line, the parade ~0.8 below) is centred in the canvas
      var cx = w / 2, unit = Math.min(hgt * 0.4, w * 0.205), base = Math.min(hgt - unit * 0.95, hgt / 2 + unit * 0.3), py = base + unit * 0.52;
      // soft halo behind the hero
      var hg = c.createRadialGradient(cx, base - unit * 0.7, 2, cx, base - unit * 0.7, unit * 1.6);
      hg.addColorStop(0, 'rgba(255,190,90,.38)'); hg.addColorStop(0.5, 'rgba(255,77,141,.12)'); hg.addColorStop(1, 'rgba(255,77,141,0)');
      c.fillStyle = hg; c.fillRect(0, 0, w, hgt);
      // island
      var g = c.createRadialGradient(cx, base, 4, cx, base, w * 0.5);
      g.addColorStop(0, 'rgba(95,220,130,.6)'); g.addColorStop(0.6, 'rgba(46,156,88,.32)'); g.addColorStop(1, 'rgba(46,156,88,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, base + 4, w * 0.52, unit * 0.42, 0, 0, Math.PI * 2); c.fill();
      // sand path strip
      c.fillStyle = 'rgba(233,197,139,.2)';
      c.beginPath(); c.ellipse(cx, py, w * 0.54, unit * 0.16, 0, 0, Math.PI * 2); c.fill();
      if (UB.Sprites && UB.Sprites.drawUnit) {
        var span = w + 120, speed = 34;
        var drawParade = function () {
          for (var k = 0; k < PARADE.length; k++) {
            var mx = ((t * speed + k * (span / PARADE.length)) % span) - 60;
            var md = monDef(PARADE[k]), msz = (md ? md.size : 16) * unit / 30;
            UB.Sprites.drawMonster(c, PARADE[k], Math.round(mx), py - msz * 0.32, msz, { t: t, dir: 'r', id: k + 1 });
          }
        };
        for (var i = 0; i < LINEUP.length; i++) {
          var L = LINEUP[i], sz = unit * L.s * (L.id === 'dragon' ? 1.3 : 1);
          var atkPh = ((t + L.ph * 1.7) % 3.2);
          var atk = atkPh < 0.3 ? 1 - atkPh / 0.3 : 0;
          var ux = cx + L.x * Math.min(w * 1.08, unit * 5.2);
          UB.Sprites.drawUnit(c, L.id, ux, base - sz / 2 - (L.id === 'dragon' ? unit * 0.08 : 0), sz, { t: t + L.ph, atk: atk, flip: L.x > 0.01 });
        }
        drawParade();
      }
    } catch (e) { rep(e, 'ui.lineup'); return; }
    lineup.raf = requestAnimationFrame(lineupFrame);
  }
  function startLineup() {
    if (lineup.raf) return;
    if (!lineup.t0) lineup.t0 = now();
    lineup.raf = requestAnimationFrame(lineupFrame);
  }

  // ═════════════════════════════ difficulty picker ═════════════════════════════
  var DIFF_ICON = { easy: 'heart', normal: 'sword', hard: 'crown', hell: 'skull' };
  function buildDifficulty() {
    var DF = D().DIFFICULTY || {};
    var cards = DIFFS.map(function (k) {
      var d = DF[k] || { name: k, desc: '', final: 0, hpMul: 1 };
      return '<button class="df-card d-' + k + '" data-act="diff-pick" data-arg="' + k + '" style="--dc:' + (d.color || '#4da3ff') + '">' +
        '<span class="df-emb">' + ico(DIFF_ICON[k], 40) + '</span>' +
        '<span class="df-info"><b class="df-name">' + esc(d.name) + '</b><span class="df-desc">' + esc(d.desc) + '</span>' +
          '<span class="df-chips"><i>' + (d.final ? d.final + ' 웨이브' : '무한 웨이브') + '</i><i>몬스터 체력 ×' + d.hpMul + '</i>' +
          (d.startStones ? '<i>시작 행운석 ' + d.startStones + '</i>' : '') + '</span></span>' +
        '<span class="df-best" data-ref="best_' + k + '"></span>' +
        '<span class="df-check">' + SVG.check + '</span>' +
      '</button>';
    }).join('');
    var el = tpl(
      '<section class="scr scr-diff menu-bg" data-screen="difficulty">' +
      '<div class="stars s1"></div>' +
      '<header class="scr-head"><button class="hbtn" data-act="back" aria-label="뒤로">' + SVG.back + '</button>' +
        '<h2 data-ref="title">혼자 하기</h2><span class="sh-spacer"></span></header>' +
      '<div class="scr-body scroll"><p class="df-lead" data-ref="lead">난이도를 골라 주세요</p><div class="df-list">' + cards + '</div></div>' +
      '<footer class="scr-foot"><button class="btn btn-gold big df-start" data-act="diff-start" data-ref="start">' + ico('play', 28) + '<span>시작!</span></button></footer>' +
      '</section>');
    root.appendChild(el);
    S.difficulty = { el: el, r: refs(el) };
  }
  function refreshDifficulty() {
    var r = S.difficulty.r;
    setText(r.title, diffMode === 'ai' ? 'AI와 협동' : '혼자 하기');
    setText(r.lead, diffMode === 'ai' ? 'AI 냥이와 두 필드를 함께 지켜요. 난이도를 골라 주세요!' : '난이도를 골라 주세요. 최고 기록이 저장돼요!');
    var fresh = !(Save.data.stats && Save.data.stats.games > 0);
    DIFFS.forEach(function (k) {
      var b = Save.best(k), el = r['best_' + k], rec = !b.win && !b.wave && fresh && k === 'easy';
      var html = b.win ? '<em class="df-clear">' + ico('crown', 18) + 'CLEAR</em><small>최고 W' + b.wave + '</small>'
        : (b.wave ? '<small>최고 기록</small><b>W' + b.wave + '</b>' : (rec ? '<em class="df-rec">처음이라면 추천!</em>' : '<small>기록 없음</small>'));
      setHTML(el, html);
      setCls(el, 'rec', rec);                     // a sticker on the card's top edge: the text keeps the full width
    });
    var cards = S.difficulty.el.querySelectorAll('.df-card');
    for (var i = 0; i < cards.length; i++) setCls(cards[i], 'on', cards[i].getAttribute('data-arg') === diffPick);
  }

  // ═════════════════════════════════ lobby ═════════════════════════════════
  var METHOD_INFO = {
    peer: { name: '자동', desc: '방 코드 5자리로 간편하게 연결해요 (인터넷 필요)' },
    manual: { name: '수동', desc: '서버 없이 초대 코드·답장 코드를 직접 주고받아요' },
    local: { name: '같은 기기', desc: '같은 브라우저의 두 창(탭)끼리 연결해요' }
  };
  function lobbyDefaults(method) {
    return { role: null, method: method || Save.data.settings.method || 'peer', code: null, answer: null, status: '',
             peer: null, diff: 'normal', ready: { host: false, guest: false }, rtt: null, error: null, state: null };
  }
  function buildLobby() {
    var DF = D().DIFFICULTY || {};
    var tabs = METHODS.map(function (m) {
      return '<button class="seg-b" data-act="lb-method" data-arg="' + m + '">' + METHOD_INFO[m].name + '</button>';
    }).join('');
    var dchips = DIFFS.map(function (k) {
      return '<button class="chip-b" data-act="lb-diff" data-arg="' + k + '" style="--dc:' + ((DF[k] && DF[k].color) || '#4da3ff') + '">' + esc((DF[k] && DF[k].name) || k) + '</button>';
    }).join('');
    var el = tpl(
      '<section class="scr scr-lobby menu-bg" data-screen="lobby">' +
      '<div class="stars s1"></div>' +
      '<header class="scr-head"><button class="hbtn" data-act="back" aria-label="뒤로">' + SVG.back + '</button><h2>친구와 협동</h2><span class="sh-spacer"></span></header>' +
      '<div class="scr-body scroll"><div class="lb-wrap">' +
        '<div class="seg lb-tabs" data-ref="tabs">' + tabs + '</div>' +
        '<p class="lb-mdesc" data-ref="mdesc"></p>' +
        // choose
        '<div class="lb-choose" data-ref="choose">' +
          '<div class="card glass lb-card">' +
            '<div class="lbc-head">' + ico('crown', 30) + '<div><b>방 만들기</b><span>방을 만들고 친구를 초대해요</span></div></div>' +
            '<button class="btn btn-gold" data-act="lb-host">방 만들기</button>' +
          '</div>' +
          '<div class="card glass lb-card">' +
            '<div class="lbc-head">' + ico('gift', 30) + '<div><b>참가하기</b><span data-ref="joinHint">친구에게 받은 방 코드를 입력해요</span></div></div>' +
            '<div class="lb-join-code" data-ref="joinCodeWrap"><input class="code-in" data-ref="joinCode" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" inputmode="text">' +
              '<button class="btn btn-cyan" data-act="lb-join">참가</button></div>' +
            '<div class="lb-join-blob hide" data-ref="joinBlobWrap"><textarea class="blob-in" data-ref="joinBlob" spellcheck="false" placeholder="친구가 보낸 초대 코드(UBZ1.…)를 붙여넣어 주세요"></textarea>' +
              '<div class="lb-row"><button class="btn btn-glass sm" data-act="lb-paste" data-arg="joinBlob">' + SVG.paste + '<span>붙여넣기</span></button>' +
              '<button class="btn btn-cyan sm" data-act="lb-join">참가</button></div></div>' +
          '</div>' +
        '</div>' +
        // room
        '<div class="lb-room hide" data-ref="room">' +
          '<div class="card glass lb-codecard" data-ref="codeCard">' +
            '<div class="lb-label" data-ref="codeLabel">방 코드</div>' +
            '<div class="lb-code" data-ref="code"></div>' +
            '<div class="lb-row"><button class="btn btn-cyan sm" data-act="lb-copy" data-arg="code">' + SVG.copy + '<span>코드 복사</span></button>' +
            '<button class="btn btn-pink sm" data-act="lb-share">' + SVG.share + '<span>링크 공유</span></button></div>' +
          '</div>' +
          '<div class="card glass lb-blobcard hide" data-ref="offerCard">' +
            '<div class="lb-step"><i>1</i><b>초대 코드를 친구에게 보내세요</b></div>' +
            '<textarea class="blob-out" data-ref="offer" readonly spellcheck="false"></textarea>' +
            '<div class="lb-row"><button class="btn btn-cyan sm" data-act="lb-copy" data-arg="offer">' + SVG.copy + '<span>복사</span></button>' +
            '<button class="btn btn-pink sm" data-act="lb-share-blob" data-arg="offer">' + SVG.share + '<span>공유</span></button></div>' +
            '<div class="lb-step"><i>2</i><b>친구의 답장 코드를 붙여넣으세요</b></div>' +
            '<textarea class="blob-in" data-ref="answerIn" spellcheck="false" placeholder="답장 코드(UBZ1.…)"></textarea>' +
            '<div class="lb-row"><button class="btn btn-glass sm" data-act="lb-paste" data-arg="answerIn">' + SVG.paste + '<span>붙여넣기</span></button>' +
            '<button class="btn btn-gold sm" data-act="lb-accept">연결하기</button></div>' +
          '</div>' +
          '<div class="card glass lb-blobcard hide" data-ref="answerCard">' +
            '<div class="lb-step"><i>2</i><b>답장 코드를 호스트에게 보내세요</b></div>' +
            '<textarea class="blob-out" data-ref="answer" readonly spellcheck="false"></textarea>' +
            '<div class="lb-row"><button class="btn btn-cyan sm" data-act="lb-copy" data-arg="answer">' + SVG.copy + '<span>복사</span></button>' +
            '<button class="btn btn-pink sm" data-act="lb-share-blob" data-arg="answer">' + SVG.share + '<span>공유</span></button></div>' +
          '</div>' +
          '<div class="lb-status" data-ref="status"><i class="spin"></i><span data-ref="statusTxt"></span></div>' +
          '<div class="lb-error hide" data-ref="error">' + SVG.bang + '<span data-ref="errorTxt"></span></div>' +
          '<div class="card glass lb-party">' +
            '<div class="lb-players">' +
              '<div class="lb-pl" data-ref="plHost"><span class="lp-av">' + SVG.user + '</span><b data-ref="plHostName">호스트</b><em data-ref="plHostTag">방장</em><span class="lp-ready" data-ref="plHostReady"></span></div>' +
              '<div class="lb-vs">' + ico('heart', 28) + '</div>' +
              '<div class="lb-pl" data-ref="plGuest"><span class="lp-av">' + SVG.user + '</span><b data-ref="plGuestName">대기 중…</b><em data-ref="plGuestTag">친구</em><span class="lp-ready" data-ref="plGuestReady"></span></div>' +
            '</div>' +
            '<div class="lb-ping" data-ref="ping"></div>' +
            '<div class="lb-label">난이도</div>' +
            '<div class="lb-diffs" data-ref="diffs">' + dchips + '</div>' +
          '</div>' +
        '</div>' +
      '</div></div>' +
      '<footer class="scr-foot lb-foot hide" data-ref="foot">' +
        '<button class="btn btn-glass" data-act="lb-leave">나가기</button>' +
        '<button class="btn btn-gold big" data-act="lb-main" data-ref="mainBtn">게임 시작</button>' +
      '</footer>' +
      '</section>');
    root.appendChild(el);
    S.lobby = { el: el, r: refs(el) };
    lobbyM = lobbyDefaults();
    S.lobby.r.joinCode.addEventListener('input', function () {
      var v = S.lobby.r.joinCode.value, n = normCode(v);
      if (n && v !== n && v.length <= 8) S.lobby.r.joinCode.value = n;
    });
    S.lobby.r.joinCode.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); lobbyAct('lb-join'); } });
  }
  function normCode(v) {
    try { if (UB.Net && UB.Net.normalizeCode) return UB.Net.normalizeCode(v); } catch (e) { /* ignore */ }
    var m = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    var mm = /JOIN([A-Z0-9]{5})/.exec(m);
    if (mm) return mm[1];
    return m.length === 5 ? m : null;
  }
  function lobby(state) {
    if (!lobbyM) lobbyM = lobbyDefaults();
    if (state === null) { lobbyM = lobbyDefaults(lobbyM.method); renderLobby(); return lobbyM; }
    if (!state || typeof state !== 'object') return lobbyM;
    if ('role' in state && state.role !== lobbyM.role) {
      var keepMethod = state.method || lobbyM.method, keepDiff = lobbyM.diff;
      lobbyM = lobbyDefaults(keepMethod);
      lobbyM.diff = keepDiff;
    }
    Object.keys(state).forEach(function (k) {
      if (k === 'ready' && state.ready && typeof state.ready === 'object') {
        lobbyM.ready = { host: !!state.ready.host, guest: !!state.ready.guest };
      } else lobbyM[k] = state[k];
    });
    if (lobbyM.peer && lobbyM.error && state.peer) lobbyM.error = state.error || null;
    renderLobby();
    return lobbyM;
  }
  function available(m) {
    try { return !(UB.Net && UB.Net.available) || UB.Net.available(m); } catch (e) { return false; }
  }
  function renderLobby() {
    if (!S.lobby) return;
    var r = S.lobby.r, M = lobbyM, DF = D().DIFFICULTY || {};
    var role = M.role, method = M.method || 'peer', manual = method === 'manual';
    var tabsB = r.tabs.querySelectorAll('.seg-b');
    for (var i = 0; i < tabsB.length; i++) {
      var m = tabsB[i].getAttribute('data-arg');
      setCls(tabsB[i], 'on', m === method);
      setDis(tabsB[i], !!role || !available(m));
    }
    setText(r.mdesc, available(method) ? METHOD_INFO[method].desc : '이 브라우저에서는 사용할 수 없는 연결 방식이에요');
    show_(r.choose, !role);
    show_(r.room, !!role);
    show_(r.foot, !!role);
    // choose
    show_(r.joinCodeWrap, !manual);
    show_(r.joinBlobWrap, manual);
    setText(r.joinHint, manual ? '친구에게 받은 초대 코드를 붙여넣어요' : '친구에게 받은 방 코드 5자리를 입력해요');
    if (!role) return;
    var host = role === 'host', connected = !!M.peer;
    // code / blob cards
    show_(r.codeCard, !manual && host);
    show_(r.offerCard, manual && host && !connected);
    show_(r.answerCard, manual && !host && !!M.answer && !connected);
    if (!manual && host) {
      var code = M.code ? String(M.code) : '';
      var html = code ? code.split('').map(function (c, k) { return '<i style="--k:' + k + '">' + esc(c) + '</i>'; }).join('')
        : '<span class="lb-code-wait"><i class="spin"></i>방 만드는 중…</span>';
      setHTML(r.code, html);
      setCls(r.codeCard, 'ready', !!code);
    }
    if (manual && host && r.offer.value !== (M.code || '')) r.offer.value = M.code || '';
    if (manual && !host && r.answer.value !== (M.answer || '')) r.answer.value = M.answer || '';
    // status / error
    var statusTxt = M.status || (connected ? '연결됐어요!' : (host ? (M.code ? '친구를 기다리는 중…' : '방 만드는 중…') : '연결 중…'));
    setText(r.statusTxt, statusTxt);
    show_(r.status, !M.error || (M.status && M.status !== M.error));
    setCls(r.status, 'ok', connected && !M.error);
    setCls(r.status, 'idle', !!M.error);
    show_(r.error, !!M.error);
    setText(r.errorTxt, M.error || '');
    // players
    var myName = Save.data.name;
    setText(r.plHostName, host ? myName : (M.peer || '호스트'));
    setText(r.plGuestName, host ? (M.peer || '대기 중…') : myName);
    setText(r.plHostTag, host ? '나 · 방장' : '방장');
    setText(r.plGuestTag, host ? '친구' : '나');
    setCls(r.plGuest, 'empty', host && !connected);
    setCls(r.plHost, 'empty', !host && !connected);
    var rh = !!(M.ready && M.ready.host), rg = !!(M.ready && M.ready.guest);
    setHTML(r.plHostReady, connected ? (rh || host ? '<b class="rdy">' + SVG.check + '준비</b>' : '<b class="nrdy">대기</b>') : '');
    setHTML(r.plGuestReady, connected ? (rg ? '<b class="rdy">' + SVG.check + '준비 완료</b>' : '<b class="nrdy">준비 중</b>') : '');
    setCls(r.plGuest, 'ready', connected && rg);
    setCls(r.plHost, 'ready', connected && (rh || host));
    var rtt = typeof M.rtt === 'number' && isFinite(M.rtt) ? Math.round(M.rtt) : null;
    setHTML(r.ping, connected && rtt != null ? pingHTML(rtt) + '<span>' + rtt + 'ms</span>' : '');
    // diff chips
    var chips = r.diffs.querySelectorAll('.chip-b');
    for (i = 0; i < chips.length; i++) {
      var k = chips[i].getAttribute('data-arg');
      setCls(chips[i], 'on', k === (M.diff || 'normal'));
      setDis(chips[i], !host);
    }
    setCls(r.diffs, 'ro', !host);
    // main button
    var mb = r.mainBtn;
    if (host) {
      var can = connected && rg;
      setText(mb, connected ? (rg ? '게임 시작!' : '친구 준비 기다리는 중…') : '친구를 기다리는 중…');
      setDis(mb, !can);
      setCls(mb, 'btn-gold', true); setCls(mb, 'btn-green', false);
    } else {
      setText(mb, rg ? '준비 취소' : '준비 완료!');
      setDis(mb, !connected);
      setCls(mb, 'btn-gold', !rg); setCls(mb, 'btn-green', rg);
    }
    var dname = (DF[M.diff] && DF[M.diff].name) || '';
    mb.setAttribute('aria-label', mb.textContent + (dname ? ' · ' + dname : ''));
  }
  function pingHTML(ms) {
    var lvl = ms < 90 ? 3 : (ms < 200 ? 2 : 1);
    return '<span class="sig l' + lvl + '"><i></i><i></i><i></i></span>';
  }
  function lobbyAct(a, arg) {
    var r = S.lobby.r, M = lobbyM;
    if (a === 'lb-method') {
      if (M.role || !available(arg)) return;
      M.method = arg; Save.data.settings.method = arg; Save.saveSoon(); sfx('toggle'); renderLobby();
    } else if (a === 'lb-host') {
      if (!available(M.method)) { toast('이 연결 방식은 사용할 수 없어요', 'err'); return; }
      lobby({ role: 'host', method: M.method, status: '방 만드는 중…' });
      action('p2pHost', { method: M.method });
    } else if (a === 'lb-join') {
      var code;
      if (M.method === 'manual') {
        code = r.joinBlob.value.trim();
        if (code.length < 20) { toast('초대 코드를 붙여넣어 주세요', 'err'); shake(r.joinBlob); return; }
      } else {
        code = normCode(r.joinCode.value);
        if (!code) { toast('방 코드 5자리를 확인해 주세요', 'err'); shake(r.joinCode); return; }
      }
      lobby({ role: 'guest', method: M.method, code: code, status: '방에 연결하는 중…' });
      action('p2pJoin', { method: M.method, code: code });
    } else if (a === 'lb-copy') {
      var txt = arg === 'code' ? (M.code || '') : (arg === 'offer' ? (M.code || '') : (M.answer || ''));
      if (txt) copyText(txt, arg === 'code' ? '방 코드를 복사했어요!' : '코드를 복사했어요! 친구에게 보내 주세요');
    } else if (a === 'lb-share') {
      if (!M.code) return;
      var url = shareLink(M.code, M.method);
      shareOrCopy({ title: '운빨존망겜 같이 해요!', text: '운빨존망겜 협동 방 코드: ' + M.code, url: url }, url, '초대 링크를 복사했어요!');
    } else if (a === 'lb-share-blob') {
      var blob = arg === 'offer' ? M.code : M.answer;
      if (blob) shareOrCopy({ title: '운빨존망겜 연결 코드', text: blob }, blob, '코드를 복사했어요!');
    } else if (a === 'lb-paste') {
      var ta = r[arg];
      pasteInto(ta);
    } else if (a === 'lb-accept') {
      var b = r.answerIn.value.trim();
      if (b.length < 20) { toast('친구의 답장 코드를 붙여넣어 주세요', 'err'); shake(r.answerIn); return; }
      lobby({ status: '연결하는 중…', error: null });
      action('p2pAcceptAnswer', { blob: b });
    } else if (a === 'lb-diff') {
      if (M.role !== 'host') return;
      M.diff = arg; sfx('toggle'); renderLobby();
      action('lobbyDiff', { diff: arg });
    } else if (a === 'lb-main') {
      if (M.role === 'host') {
        if (!(M.peer && M.ready && M.ready.guest)) return;
        action('lobbyStart', {});
      } else {
        var v = !(M.ready && M.ready.guest);
        M.ready = { host: !!(M.ready && M.ready.host), guest: v }; renderLobby();
        action('lobbyReady', { v: v });
      }
    } else if (a === 'lb-leave') {
      leaveLobby();
    }
  }
  function leaveLobby() {
    if (lobbyM && lobbyM.role) action('lobbyLeave', {});
    var m = lobbyM ? lobbyM.method : null;
    lobbyM = lobbyDefaults(m);
    renderLobby();
  }
  function shareLink(code, method) {
    var base = location.href.split('#')[0].split('?')[0];
    return base + '?join=' + encodeURIComponent(code) + (method && method !== 'peer' ? '&m=' + method : '');
  }
  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg || '복사했어요!', 'good'); sfx('select'); };
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done(); else toast('길게 눌러 직접 복사해 주세요', 'info');
      } catch (e) { toast('길게 눌러 직접 복사해 주세요', 'info'); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
        navigator.clipboard.writeText(txt).then(done, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }
  function shareOrCopy(data, copyTxt, msg) {
    try {
      if (navigator.share && (UB.UI._forceShare || ('ontouchstart' in window))) {
        navigator.share(data).catch(function () { /* cancelled */ });
        return;
      }
    } catch (e) { /* fall through */ }
    copyText(copyTxt, msg);
  }
  function pasteInto(ta) {
    if (!ta) return;
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (t) {
          if (t) { ta.value = t.trim(); toast('붙여넣었어요!', 'good'); }
          else toast('클립보드가 비어 있어요', 'info');
        }, function () { ta.focus(); toast('칸을 길게 눌러 붙여넣어 주세요', 'info'); });
        return;
      }
    } catch (e) { /* fall through */ }
    ta.focus(); toast('칸을 길게 눌러 붙여넣어 주세요', 'info');
  }

  // ═════════════════════════════════ codex ═════════════════════════════════
  var codexTab = 'units', codexBuilt = false;
  function buildCodex() {
    var el = tpl(
      '<section class="scr scr-codex menu-bg" data-screen="codex">' +
      '<div class="stars s1"></div>' +
      '<header class="scr-head"><button class="hbtn" data-act="back" aria-label="뒤로">' + SVG.back + '</button><h2>도감</h2>' +
        '<span class="cx-prog" data-ref="prog"></span></header>' +
      '<div class="seg cx-tabs"><button class="seg-b on" data-act="cx-tab" data-arg="units">유닛</button>' +
        '<button class="seg-b" data-act="cx-tab" data-arg="myths">신화 레시피</button>' +
        '<button class="seg-b" data-act="cx-tab" data-arg="mons">몬스터</button></div>' +
      '<div class="scr-body scroll cx-body" data-ref="body"></div>' +
      '<div class="cx-detail hide" data-ref="detail"><div class="cxd-back" data-act="cx-close"></div><div class="cxd-card glass pop" data-ref="dcard"></div></div>' +
      '</section>');
    root.appendChild(el);
    S.codex = { el: el, r: refs(el) };
  }
  function renderCodex() {
    var r = S.codex.r, Dd = D();
    var U = Dd.UNIT_LIST || [];
    var found = U.filter(function (u) { return Save.isDiscovered(u.id); }).length;
    setHTML(r.prog, '<b>' + found + '</b>/' + U.length + ' 발견');
    var tabs = S.codex.el.querySelectorAll('.cx-tabs .seg-b');
    for (var i = 0; i < tabs.length; i++) setCls(tabs[i], 'on', tabs[i].getAttribute('data-arg') === codexTab);
    var html = '';
    if (codexTab === 'units') {
      for (var rr = 0; rr < 5; rr++) {
        var ids = (Dd.BY_RARITY && Dd.BY_RARITY[rr]) || [];
        var R = rarity(rr), nf = ids.filter(Save.isDiscovered).length;
        html += '<h3 class="cx-h" style="--rc:' + R.color + '"><span class="rar-dot"></span>' + R.name + '<small>' + nf + '/' + ids.length + '</small></h3><div class="cx-grid">';
        ids.forEach(function (id) {
          var u = unitDef(id), known = Save.isDiscovered(id);
          html += '<button class="cx-card r' + rr + (known ? '' : ' unk') + '" data-act="cx-unit" data-arg="' + id + '" style="--rc:' + R.color + '">' +
            '<span class="cx-img" data-por="' + id + '" data-sil="' + (known ? 0 : 1) + '"></span>' +
            '<b>' + (known ? esc(u.name) : '???') + '</b>' + (known ? '<small>' + esc(u.role) + '</small>' : '<small>미발견</small>') + '</button>';
        });
        html += '</div>';
      }
    } else if (codexTab === 'myths') {
      html += '<p class="cx-lead">재료 유닛을 필드에 모두 모으면 신화 버튼이 반짝여요. 재료는 1개씩만 사용돼요.</p>';
      (Dd.MYTH_LIST || []).forEach(function (m) {
        var u = unitDef(m), known = Save.isDiscovered(m), rec = Dd.RECIPES[m] || [];
        html += '<div class="cx-recipe' + (known ? '' : ' unk') + '">' +
          '<button class="cxr-myth" data-act="cx-unit" data-arg="' + m + '"><span class="cx-img" data-por="' + m + '" data-sil="' + (known ? 0 : 1) + '" data-sz="64"></span></button>' +
          '<div class="cxr-info"><b>' + (known ? esc(u.name) : '???') + '</b><span>' + esc(u.role) + '</span>' +
          '<div class="cxr-ing">' + rec.map(function (id, k) {
            var iu = unitDef(id), ik = Save.isDiscovered(id);
            return (k ? '<i class="plus">+</i>' : '') + '<button class="cxr-i" data-act="cx-unit" data-arg="' + id + '" title="' + esc(iu.name) + '" style="--rc:' + rarity(iu.r).color + '">' +
              '<span class="cx-img" data-por="' + id + '" data-sil="' + (ik ? 0 : 1) + '" data-sz="38"></span><small>' + esc(ik ? iu.name : '???') + '</small></button>';
          }).join('') + '</div></div></div>';
      });
    } else {
      var M = Dd.MON_LIST || [];
      var groups = [['일반 몬스터', M.filter(function (m) { return !m.boss && m.hunt < 0; })],
        ['사냥감', M.filter(function (m) { return m.hunt >= 0; })], ['보스', M.filter(function (m) { return m.boss; })]];
      groups.forEach(function (gp) {
        var nf = gp[1].filter(function (m) { return Save.isMonsterSeen(m.id); }).length;
        html += '<h3 class="cx-h mon"><span class="rar-dot"></span>' + gp[0] + '<small>' + nf + '/' + gp[1].length + '</small></h3><div class="cx-mgrid">';
        gp[1].forEach(function (m) {
          var seen = Save.isMonsterSeen(m.id);
          var bi = Dd.BOSS_ORDER ? Dd.BOSS_ORDER.indexOf(m.id) : -1;
          var tag = m.boss ? 'W' + ((bi + 1) * 10) + ' 보스' : (m.hunt >= 0 ? '사냥 ' + (m.hunt + 1) + '단계' : '');
          html += '<button class="cx-mcard' + (seen ? '' : ' unk') + (m.boss ? ' boss' : '') + (m.hunt >= 0 ? ' hunt' : '') + '" data-act="cx-mon" data-arg="' + m.id + '">' +
            '<span class="cx-img" data-mpor="' + m.id + '"></span><span class="cxm-info"><b>' + (seen ? esc(m.name) : '???') + '</b>' +
            (tag ? '<em>' + tag + '</em>' : '') + '<small>' + (seen ? esc(m.desc) : '아직 만나지 못한 몬스터예요') + '</small></span></button>';
        });
        html += '</div>';
      });
    }
    r.body.innerHTML = html;
    r.body.scrollTop = 0;
    fillImages(r.body);
  }
  // progressive image fill (portrait builds can take a few ms each)
  var fillQ = [], fillT = 0;
  function fillImages(scope) {
    var list = scope.querySelectorAll('[data-por],[data-mpor]');
    for (var i = 0; i < list.length; i++) fillQ.push(list[i]);
    if (!fillT) fillT = setTimeout(fillStep, 0);
  }
  function fillStep() {
    fillT = 0;
    var t0 = now();
    while (fillQ.length && now() - t0 < 10) {
      var e = fillQ.shift();
      if (!e.isConnected || e._filled) continue;
      e._filled = true;
      var sz = +(e.getAttribute('data-sz') || 62);
      if (e.hasAttribute('data-mpor')) e.innerHTML = mpor(e.getAttribute('data-mpor'), sz);
      else e.innerHTML = por(e.getAttribute('data-por'), sz, '', e.getAttribute('data-sil') === '1');
      e.classList.add('in');
    }
    if (fillQ.length) fillT = setTimeout(fillStep, 16);
  }
  var DMG_NAME = { phys: '물리', magic: '마법', 'true': '고정' };
  function codexDetail(kind, id) {
    var r = S.codex.r, Dd = D(), html;
    if (kind === 'unit') {
      var u = unitDef(id); if (!u) return;
      var known = Save.isDiscovered(id), R = rarity(u.r), line = Dd.LINES && Dd.LINES[u.line];
      var used = (Dd.USED_IN && Dd.USED_IN[id]) || [], rec = Dd.RECIPES && Dd.RECIPES[id];
      html = '<button class="cxd-x" data-act="cx-close" aria-label="닫기">' + SVG.x + '</button>' +
        '<div class="cxd-top" style="--rc:' + R.color + '"><div class="cxd-por r' + u.r + '">' + por(id, 112, '', !known) + '</div>' +
        '<div class="cxd-id"><div class="tags"><span class="tag rar r' + u.r + '">' + R.name + '</span>' +
        (known ? '<span class="tag role">' + esc(u.role) + '</span>' : '') + (line ? '<span class="tag line" style="--lc:' + line.color + '">' + esc(line.name) + '</span>' : '') + '</div>' +
        '<h3>' + (known ? esc(u.name) : '???') + '</h3></div></div>';
      if (known) {
        html += '<p class="cxd-desc">' + esc(u.desc) + '</p>' +
          '<div class="stat-grid"><div><span>공격력</span><b>' + fmtNum(u.atk) + '</b></div><div><span>공격 속도</span><b>' + u.aspd + '<small>/s</small></b></div>' +
          '<div><span>사거리</span><b>' + u.range + '</b></div><div><span>피해 유형</span><b>' + (DMG_NAME[u.dmg] || u.dmg) + '</b></div></div>';
      } else {
        html += '<p class="cxd-desc dim">아직 발견하지 못한 유닛이에요. ' + (u.r === 4 ? '신화 레시피의 재료를 모아 조합해 보세요!' : '소환·합성·도박으로 만날 수 있어요!') + '</p>';
      }
      if (rec) {
        html += '<div class="cxd-sec">조합 재료</div><div class="cxd-ings">' + rec.map(function (iid) {
          var iu = unitDef(iid), k = Save.isDiscovered(iid);
          return '<button class="cxd-ing" data-act="cx-unit" data-arg="' + iid + '" style="--rc:' + rarity(iu.r).color + '">' + por(iid, 44, '', !k) + '<small>' + esc(k ? iu.name : '???') + '</small></button>';
        }).join('') + '</div>';
      }
      if (used.length) {
        html += '<div class="cxd-sec">신화 재료</div><div class="cxd-ings">' + used.map(function (mid) {
          var mu = unitDef(mid), k = Save.isDiscovered(mid);
          return '<button class="cxd-ing" data-act="cx-unit" data-arg="' + mid + '" style="--rc:' + rarity(4).color + '">' + por(mid, 44, '', !k) + '<small>' + esc(k ? mu.name : '???') + '</small></button>';
        }).join('') + '</div>';
      }
    } else {
      var m = monDef(id); if (!m) return;
      var seen = Save.isMonsterSeen(id);
      html = '<button class="cxd-x" data-act="cx-close" aria-label="닫기">' + SVG.x + '</button>' +
        '<div class="cxd-top mon"><div class="cxd-por mon' + (seen ? '' : ' unk') + '">' + mpor(id, 112) + '</div>' +
        '<div class="cxd-id"><div class="tags">' + (m.boss ? '<span class="tag boss">보스</span>' : (m.hunt >= 0 ? '<span class="tag hunt">사냥감</span>' : '<span class="tag role">몬스터</span>')) +
        (m.slowImmune ? '<span class="tag line" style="--lc:#9fe8ff">감속 면역</span>' : '') + '</div><h3>' + (seen ? esc(m.name) : '???') + '</h3></div></div>' +
        '<p class="cxd-desc' + (seen ? '' : ' dim') + '">' + (seen ? esc(m.desc) : '아직 만나지 못한 몬스터예요. 웨이브를 진행하면 만날 수 있어요!') + '</p>';
      if (seen) {
        html += '<div class="stat-grid"><div><span>체력 배율</span><b>×' + m.hpMul + '</b></div><div><span>이동 속도</span><b>' + m.speed + '</b></div>' +
          '<div><span>방어력</span><b>' + m.armor + '</b></div><div><span>크기</span><b>' + (m.boss ? '거대' : (m.size >= 22 ? '큼' : (m.size <= 13 ? '작음' : '보통'))) + '</b></div></div>';
      }
    }
    setHTML(r.dcard, html);
    show_(r.detail, true);
    sfx('open');
    var c = r.dcard; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }

  // ═════════════════════════════════ settings ═════════════════════════════════
  function buildSettings() {
    function slider(k, label) {
      return '<label class="set-row"><span class="set-l">' + label + '</span><input type="range" min="0" max="100" step="1" data-set="' + k + '">' +
        '<b class="set-v" data-ref="v_' + k + '">0</b></label>';
    }
    function toggle(k, label, sub) {
      return '<label class="set-row tg"><span class="set-l">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
        '<input type="checkbox" data-set="' + k + '"><i class="sw"><i></i></i></label>';
    }
    var el = tpl(
      '<section class="scr scr-settings menu-bg" data-screen="settings">' +
      '<div class="stars s1"></div>' +
      '<header class="scr-head"><button class="hbtn" data-act="back" aria-label="뒤로">' + SVG.back + '</button><h2>설정</h2><span class="sh-spacer"></span></header>' +
      '<div class="scr-body scroll"><div class="set-wrap">' +
        '<section class="card glass set-card"><h3>' + ico('sound', 22) + '소리</h3>' +
          slider('master', '전체 음량') + slider('music', '배경 음악') + slider('sfx', '효과음') + toggle('muted', '음소거', '모든 소리를 꺼요') + '</section>' +
        '<section class="card glass set-card"><h3>' + ico('star', 22) + '화면</h3>' +
          toggle('dmgNumbers', '데미지 숫자', '몬스터에게 준 피해를 표시해요') + toggle('shake', '화면 흔들림', '보스·폭발 때 화면이 흔들려요') +
          toggle('tips', '초보 도움말', '버튼을 가리키는 짧은 팁 (켜면 처음부터 다시)') +
          '<div class="set-row"><span class="set-l">그래픽 품질<small>낮음은 파티클을 줄여 더 부드러워요</small></span>' +
            '<div class="seg mini" data-ref="quality"><button class="seg-b" data-act="set-quality" data-arg="high">높음</button><button class="seg-b" data-act="set-quality" data-arg="low">낮음</button></div></div>' +
        '</section>' +
        '<section class="card glass set-card"><h3>' + SVG.user.replace('<svg', '<svg class="svg-ico"') + '프로필</h3>' +
          '<label class="set-row name"><span class="set-l">닉네임<small>협동 친구에게 보이는 이름</small></span>' +
          '<input class="name-in" data-ref="name" maxlength="12" autocomplete="off" spellcheck="false"></label></section>' +
        '<section class="card glass set-card"><h3>' + ico('crown', 22) + '기록</h3><div class="set-stats" data-ref="stats"></div></section>' +
        '<p class="set-foot">운빨존망겜 v' + esc(UB.VERSION || '1.0') + ' · 모든 기록은 이 기기에만 저장돼요</p>' +
      '</div></div></section>');
    root.appendChild(el);
    S.settings = { el: el, r: refs(el) };
    var inputs = el.querySelectorAll('[data-set]');
    for (var i = 0; i < inputs.length; i++) {
      (function (inp) {
        var k = inp.getAttribute('data-set');
        var on = function (final) {
          var s = Save.data.settings;
          if (inp.type === 'range') { s[k] = clamp(+inp.value / 100, 0, 1); setText(S.settings.r['v_' + k], String(Math.round(s[k] * 100))); }
          else {
            s[k] = !!inp.checked; sfx('toggle');
            if (k === 'tips') { if (s.tips) Save.resetTips(); coachReset(); }
          }
          applySettings(true, final);
        };
        inp.addEventListener('input', function () { if (inp.type === 'range') on(false); });
        inp.addEventListener('change', function () { on(true); });
      })(inputs[i]);
    }
    var nm = S.settings.r.name;
    var commitName = function () {
      var v = Save.setName(nm.value);
      nm.value = v;
      applySettings(true, true);
      refreshTitleFoot();
    };
    nm.addEventListener('change', commitName);
    nm.addEventListener('blur', commitName);
    nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); } });
  }
  function refreshSettings() {
    var r = S.settings.r, s = Save.data.settings;
    var inputs = S.settings.el.querySelectorAll('[data-set]');
    for (var i = 0; i < inputs.length; i++) {
      var k = inputs[i].getAttribute('data-set');
      if (inputs[i].type === 'range') { inputs[i].value = String(Math.round(s[k] * 100)); setText(r['v_' + k], String(Math.round(s[k] * 100))); }
      else inputs[i].checked = !!s[k];
    }
    var qb = r.quality.querySelectorAll('.seg-b');
    for (i = 0; i < qb.length; i++) setCls(qb[i], 'on', qb[i].getAttribute('data-arg') === s.quality);
    r.name.value = Save.data.name;
    var st = Save.data.stats, DF = D().DIFFICULTY || {};
    var h = '<div class="ss-grid"><div><span>플레이</span><b>' + fmtNum(st.games) + '</b></div><div><span>승리</span><b>' + fmtNum(st.wins) + '</b></div>' +
      '<div><span>총 처치</span><b>' + fmtBig(st.kills) + '</b></div><div><span>총 소환</span><b>' + fmtBig(st.summons) + '</b></div></div><div class="ss-best">';
    DIFFS.forEach(function (k) {
      var b = Save.best(k);
      h += '<div class="ssb" style="--dc:' + ((DF[k] && DF[k].color) || '#fff') + '"><span>' + esc((DF[k] && DF[k].name) || k) + '</span><b>' +
        (b.wave ? 'W' + b.wave : '—') + '</b>' + (b.win ? ico('crown', 16) : '') + '</div>';
    });
    setHTML(r.stats, h + '</div>');
  }
  function applySettings(emit, final) {
    var s = Save.data.settings;
    try {
      if (UB.Audio) {
        if (UB.Audio.setVolumes) UB.Audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
        if (UB.Audio.setMuted) UB.Audio.setMuted(!!s.muted);
        if (UB.Audio.setQuality) UB.Audio.setQuality(s.quality === 'low' ? 'low' : 'auto');
      }
    } catch (e) { rep(e, 'ui.settings.audio'); }
    try {
      if (UB.Render && UB.Render.settings) {
        UB.Render.settings.dmgNumbers = !!s.dmgNumbers;
        UB.Render.settings.shake = !!s.shake;
        UB.Render.settings.quality = s.quality === 'low' ? 'low' : 'high';
      }
    } catch (e) { rep(e, 'ui.settings.render'); }
    document.documentElement.classList.toggle('ub-noshake', !s.shake);
    if (emit) {
      Save.saveSoon();
      if (final !== false) action('settings', { master: s.master, music: s.music, sfx: s.sfx, muted: s.muted, dmgNumbers: s.dmgNumbers,
        shake: s.shake, quality: s.quality, name: Save.data.name });
    }
  }

  // ═════════════════════════════════ game layer ═════════════════════════════════
  function buildGameLayer() {
    var el = tpl(
      '<section class="gl" data-screen="game">' +
      '<div class="hud" data-ref="hud">' +
        '<div class="hud-r1">' +
          '<button class="hbtn hud-pause" data-act="hud-pause" data-ref="pauseBtn" aria-label="일시정지">' + ico('pause', 24) + '</button>' +
          '<div class="hud-wave" data-ref="wave">' +
            '<div class="hw-top"><span class="hw-lbl" data-ref="waveLbl">WAVE</span><b class="hw-n" data-ref="waveN">1</b><span class="hw-f" data-ref="waveF">/60</span>' +
              '<span class="hw-name" data-ref="waveName"></span><span class="hw-aim">' + SVG.aim + '</span><span class="hw-sec" data-ref="waveSec"></span></div>' +
            '<div class="hw-bar"><i data-ref="waveBar"></i></div>' +
          '</div>' +
          '<button class="hbtn hud-speed" data-act="hud-speed" data-ref="speed" aria-label="배속">' +
            '<span class="sp-ico">' + ico('speed', 22) + '</span><b data-ref="speedTxt">1x</b><span class="sp-dots"><i></i><i></i><i></i></span><kbd>F</kbd></button>' +
        '</div>' +
        '<div class="hud-r2">' +
          '<div class="pill hud-mon" data-ref="mon">' + ico('monster', 26, 'pi') + '<div class="hm-bar"><i data-ref="monBar"></i></div>' +
            '<span class="hm-txt"><b data-ref="monTxt">0</b><small>/100</small></span></div>' +
          '<div class="pill hud-res coin" data-ref="coin">' + ico('coin', 26, 'pi') + '<b data-ref="coinTxt">0</b><span class="pops" data-ref="coinPops"></span></div>' +
          '<div class="pill hud-res stone" data-ref="stone">' + ico('stone', 26, 'pi') + '<b data-ref="stoneTxt">0</b><span class="pops" data-ref="stonePops"></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="banners" data-ref="banners"></div>' +
      '<div class="toasts" data-ref="toasts"></div>' +
      '<div class="sheet" data-ref="sheet" role="dialog">' +
        '<div class="sh-grab" data-ref="grab"><i></i></div>' +
        '<div class="sh-head" data-ref="shHead"><span class="sh-ico" data-ref="shIco"></span><b class="sh-title" data-ref="shTitle"></b>' +
          '<span class="sh-sub" data-ref="shSub"></span><button class="sh-x" data-act="sheet-close" aria-label="닫기">' + SVG.x + '</button></div>' +
        '<div class="sh-body scroll" data-ref="shBody"></div>' +
      '</div>' +
      '<div class="emotes hide" data-ref="emotes"></div>' +
      '<div class="coach hide" data-ref="coach" aria-live="polite">' +
        '<div class="co-ring" data-ref="coRing"></div>' +
        '<div class="co-bub" data-ref="coBub"><span class="co-mas">' + por('luckycat', 38, 'co-por') + '</span>' +
          '<span class="co-t"><b data-ref="coTxt"></b><small data-ref="coSub"></small></span>' +
          '<button class="co-x" data-act="coach-x" aria-label="팁 닫기">' + SVG.x + '</button><i class="co-arr" data-ref="coArr"></i></div>' +
      '</div>' +
      '<div class="dock" data-ref="dock">' +
        '<div class="dock-tray">' +
          '<button class="dk dk-gamble" data-act="dk" data-arg="gamble" data-ref="dkGamble">' + ico('gamble', 30) + '<span>도박</span><kbd>Q</kbd><i class="badge" data-ref="gbBadge"></i></button>' +
          '<button class="dk dk-upgrade" data-act="dk" data-arg="upgrade" data-ref="dkUpgrade">' + ico('upgrade', 30) + '<span>강화</span><kbd>W</kbd><i class="badge dot" data-ref="upBadge"></i></button>' +
          '<button class="dk-summon" data-ref="summon" aria-label="소환">' +
            '<span class="ds-shine"></span><span class="ds-charge" data-ref="sumCharge"></span>' +
            '<span class="ds-hint" data-ref="sumHint"></span>' +
            '<span class="ds-main">' + ico('summon', 38, 'ds-ico') + '<b class="ds-label" data-ref="sumLabel">소환</b></span>' +
            '<span class="ds-cost" data-ref="sumCostWrap">' + ico('coin', 18) + '<b data-ref="sumCost">20</b></span><kbd>Space</kbd></button>' +
          '<button class="dk dk-myth" data-act="dk" data-arg="myth" data-ref="dkMyth">' + ico('myth', 30) + '<span>신화</span><kbd>E</kbd><i class="badge" data-ref="mythBadge"></i></button>' +
          '<button class="dk dk-hunt" data-act="dk" data-arg="hunt" data-ref="dkHunt"><span class="dk-ic"><span class="ring" data-ref="huntRing"></span>' + ico('hunt', 30) + '</span><span data-ref="huntLbl">사냥</span><kbd>R</kbd><i class="badge dot" data-ref="huntBadge"></i></button>' +
          '<button class="dk dk-emote" data-act="dk-emote" data-ref="dkEmote" aria-label="이모트">' + ico('chat', 26) + '<span>이모트</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="overlay pause hide" data-ref="pause">' +
        '<div class="ov-card glass pop">' +
          '<div class="ov-ico">' + ico('pause', 44) + '</div>' +
          '<h2 class="ov-title" data-ref="pzTitle">일시정지</h2><p class="ov-sub" data-ref="pzSub"></p>' +
          '<button class="btn btn-gold big" data-act="pz-resume" data-ref="pzResume">' + ico('play', 26) + '<span>계속하기</span></button>' +
          '<button class="btn btn-cyan" data-act="pz-restart" data-ref="pzRestart">다시 시작</button>' +
          '<div class="ov-row"><button class="btn btn-purple" data-act="pz-codex">' + ico('myth', 22) + '<span>도감</span></button>' +
            '<button class="btn btn-glass" data-act="pz-settings">' + ico('gear', 22) + '<span>설정</span></button></div>' +
          '<button class="btn btn-red" data-act="pz-quit">나가기</button>' +
        '</div>' +
      '</div>' +
      '</section>');
    root.appendChild(el);
    S.game = { el: el, r: refs(el) };
    H = S.game.r;
    // emote chips
    var em = (D().EMOTES || ['ㅋㅋㅋ', '살려줘!', '나이스!', '운빨ㅠㅠ', 'GG', '고마워!']).map(function (e, i) {
      return '<button class="em-b" data-act="emote" data-arg="' + i + '">' + esc(e) + '</button>';
    }).join('');
    H.emotes.innerHTML = '<div class="em-card">' + em + '</div>';
    buildPanels();
    bindSummon();
    bindSheetSwipe();
    counters = { coins: newCounter(H.coinTxt, H.coinPops, H.coin), stones: newCounter(H.stoneTxt, H.stonePops, H.stone) };
  }

  // ── animated counters (count-up + "+N" pops) ──
  function newCounter(txt, pops, pill) {
    return { el: txt, pops: pops, pill: pill, shown: 0, target: 0, ready: false, pend: 0, pendT: 0, pool: [], pi: 0 };
  }
  function tickCounter(c, target, dt) {
    if (!c.ready) { c.ready = true; c.shown = c.target = target; setText(c.el, fmtNum(target)); return; }
    if (target !== c.target) {
      var d = target - c.target;
      c.target = target;
      // aggregate a burst into one pop (fires 0.3 s after the first change); a spend never nets against gains
      if (c.pend !== 0 && (c.pend > 0) !== (d > 0)) { spawnPop(c, c.pend); c.pend = 0; }
      if (c.pend === 0) c.pendT = d < 0 ? 0.05 : 0.3;
      c.pend += d;
      if (d > 0) { setCls(c.pill, 'gain', false); void c.pill.offsetWidth; setCls(c.pill, 'gain', true); }
    }
    if (c.pendT > 0) {
      c.pendT -= dt;
      if (c.pendT <= 0 && c.pend !== 0) { spawnPop(c, c.pend); c.pend = 0; }
    }
    if (c.shown !== c.target) {
      var diff = c.target - c.shown;
      var stp = Math.max(1, Math.abs(diff) * Math.min(1, dt * 9));
      c.shown = diff > 0 ? Math.min(c.target, c.shown + stp) : Math.max(c.target, c.shown - stp);
      setText(c.el, fmtNum(Math.round(c.shown)));
    }
  }
  function spawnPop(c, d) {
    var el = c.pool[c.pi];
    if (!el) { el = document.createElement('i'); c.pops.appendChild(el); c.pool[c.pi] = el; }
    c.pi = (c.pi + 1) % 4;
    el.textContent = (d > 0 ? '+' : '−') + fmtNum(Math.abs(d));
    el.className = d > 0 ? 'gain' : 'spend';
    var a = anim(el, [
      { transform: 'translate(-50%, -12px) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%, -2px) scale(1.15)', opacity: 1, offset: 0.22 },
      { transform: 'translate(-50%, 2px) scale(1)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%, 10px) scale(.95)', opacity: 0 }
    ], { duration: d > 0 ? 950 : 750, easing: 'ease-out' });
    if (!a) { el.style.opacity = '0'; }
  }

  // ── summon button: tap + long-press repeat ──
  // Summons in flight (P2P guest): the guest's view lags the host by RTT + the playout delay and a sent command
  // changes nothing locally ({ok, pending}), so repeats (hold / key repeat) project what is already on the way and
  // wait instead of overshooting into the host's "코인이 부족해요!" refusals. Exact on the host (nothing pending).
  var sumFly = { base: 0, sent: 0, t: 0, quiet: 0 };
  function flyReset(P) { sumFly.sent = 0; sumFly.base = P ? P.summons | 0 : 0; }
  function inFlight(P) {
    if (!sumFly.sent || !P) return 0;
    var n = sumFly.sent - ((P.summons | 0) - sumFly.base);
    if (n <= 0 || now() - sumFly.t > 2500) { flyReset(P); return 0; }   // confirmed (or lost on the way)
    return n;
  }
  function noteSummonSent(res) {
    if (!res || !res.pending) return;
    var P = myP();
    if (!sumFly.sent) sumFly.base = P ? P.summons | 0 : 0;
    sumFly.sent++; sumFly.t = now();
  }
  /** the next repeat may go out: the view allows it AND it still holds once the summons in flight have landed */
  function canSummonProjected() {
    if (!canSummonNow()) return false;
    var P = myP(), n = inFlight(P);
    if (!n) return true;
    var BAL = D().BAL || {}, step = BAL.SUMMON_STEP || 1, cost = P.summonCost | 0, spent = 0;
    for (var i = 0; i < n; i++) spent += cost + i * step;
    if (P.coins - spent < cost + n * step) return false;              // coins already promised
    var room = summonRoomOf(G, P);
    return room.empty - n > 0;                                         // assume each roll takes an empty slot
  }
  function sendSummon(btn) { var r = cmd({ c: 'summon' }, btn); noteSummonSent(r); return r; }
  function stopHold() {
    if (!sumHold) return;
    clearTimeout(sumHold.t); clearTimeout(sumHold.iv);
    if (H) { setCls(H.summon, 'press', false); setCls(H.summon, 'hold', false); }
    sumHold = null;
  }
  /** an explicit press the rules refuse: the sim's own err explains it (coins / no room) — once per press */
  function summonRefused(b) {
    if (summonBlockedByRules()) cmd({ c: 'summon' }, b);
    else { shake(b); sfx('error'); }
  }
  function bindSummon() {
    var b = H.summon;
    // true = sent · 'wait' = projected refusal while summons are in flight (guest) · false = refused
    var fire = function () {
      if (!canSummonNow()) return false;
      if (sumHold && sumHold.n > 0 && !canSummonProjected()) return 'wait';
      sendSummon(b);
      if (sumHold) sumHold.n++;
      return true;
    };
    b.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      stopHold();
      sumHold = { n: 0, t: 0, iv: 0, id: e.pointerId };
      setCls(b, 'press', true);
      if (!fire()) { summonRefused(b); return; }   // one explanatory toast per press, never spammed by holds
      sfx('click');
      sumHold.t = setTimeout(function () {
        if (!sumHold) return;
        setCls(b, 'hold', true);
        var gap = 170;
        var loop = function () {
          if (!sumHold) return;
          var f = fire();
          if (!f) { stopHold(); return; }          // holds stop quietly at the first refusal
          gap = f === 'wait' ? 60 : Math.max(85, gap * 0.9);
          sumHold.iv = setTimeout(loop, gap);
        };
        loop();
      }, 420);
    });
    b.addEventListener('pointerup', stopHold);
    b.addEventListener('pointercancel', stopHold);
    b.addEventListener('lostpointercapture', stopHold);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); summonPress(e.repeat); }
    });
  }
  function canSummonNow() {
    var P = myP();
    if (!P || !G || G.phase === 'won' || G.phase === 'lost' || G.paused) return false;
    if (UB.Sim && UB.Sim.canSummon) { try { return !!UB.Sim.canSummon(G, ME); } catch (e) { /* fallthrough */ } }
    return P.coins >= P.summonCost && summonRoomOf(G, P).chance > 0;
  }
  /** the game is running but coins / room say no → the sim explains why (err toast) */
  function summonBlockedByRules() {
    return !!(myP() && G && !G.paused && G.phase !== 'won' && G.phase !== 'lost');
  }
  /** {empty, stacks, chance, pending}: can the next summon land (empty slot or a same-unit partial stack)? */
  function summonRoomOf(g, P) {
    if (UB.Sim && UB.Sim.summonRoom) { try { var r = UB.Sim.summonRoom(g, ME); if (r) return r; } catch (e) { /* fallthrough */ } }
    var e = emptyCount(P);
    return { empty: e, stacks: 0, chance: e > 0 ? 1 : 0, pending: null };
  }
  function emptyCount(P) {
    if (UB.Sim && UB.Sim.emptyCount) { try { return UB.Sim.emptyCount(P); } catch (e) { /* fallthrough */ } }
    var c = 0; for (var i = 0; i < P.slots.length; i++) if (!P.slots[i].u) c++;
    return c;
  }
  /** keyboard / programmatic summon with button feedback. rep = auto-repeat of a held key: a repeat never sends a
   *  command the view (plus what is in flight) says will be refused — only the initial press explains a refusal */
  function summonPress(rep) {
    var b = H.summon;
    if (rep) {
      if (!canSummonProjected()) return;
    } else if (!canSummonNow()) {
      setCls(b, 'press', true);
      setTimeout(function () { if (!sumHold) setCls(b, 'press', false); }, 110);
      summonRefused(b);
      return;
    }
    setCls(b, 'press', true);
    setTimeout(function () { if (!sumHold) setCls(b, 'press', false); }, 110);
    sendSummon(b); sfx('click');
  }
  /** 합성 for the selected unit (panel button / M key): the panel then follows to the merge result */
  function mergeSel(b) {
    if (!sel || sel.p !== ME) return;
    var slot = sel.slot;
    expectFollow('merge', slot, -1);
    var r = cmd({ c: 'merge', s: slot }, b);
    if (r && r.ok === false && !r.pending) followDrop();
  }
  function isSummonErr(msg) { return typeof msg === 'string' && (msg.indexOf('코인이 부족') === 0 || msg.indexOf('자리가 없어요') === 0); }
  function shake(el) {
    if (!el) return;
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 450);
  }

  // ── bottom sheet ──
  var PANEL_META = {
    gamble: { title: '도박', sub: '행운석으로 한 방!', icon: 'gamble', color: '#a86bff' },
    upgrade: { title: '강화', sub: '공격력과 소환 확률', icon: 'upgrade', color: '#3ec5ff' },
    myth: { title: '신화 조합', sub: '재료를 모아 신화를 불러요', icon: 'myth', color: '#ff4d8d' },
    hunt: { title: '사냥', sub: '30초 안에 잡으면 보상!', icon: 'hunt', color: '#4fd36b' },
    unit: { title: '', sub: '', icon: null, color: '#c9d1d9' }
  };
  function openPanel(name, opts) {
    if (!PANEL_META[name] || !P_[name]) return;
    if (cur !== 'game' || over) return;
    if ((H.pause && H.pause._on) || modalOpen()) return;   // never behind the pause menu / a confirm dialog
    closeEmotes();
    if (name === 'gamble') coachDone('gamble');
    if (coach.k) coach.lastCheck = 0;
    var was = panelName;
    if (name !== 'unit' && sel) setSelection(null, true);
    panelName = name; panelOpts = opts || {};
    if (name === 'unit') P_.unit.key = '';
    var meta = PANEL_META[name], sh = H.sheet;
    if (was !== name) {
      H.shBody.innerHTML = '';
      H.shBody.appendChild(P_[name].el);
      H.shBody.scrollTop = 0;
    }
    setHTML(H.shIco, meta.icon ? ico(meta.icon, 28) : '');
    setText(H.shTitle, meta.title);
    setText(H.shSub, meta.sub);
    sh.setAttribute('data-panel', name);
    setVar(sh, '--pc', meta.color);
    setCls(H.shHead, 'compact', name === 'unit');
    sh.style.transform = '';
    refreshPanel(true);
    placeSheet(!was);
    setCls(sh, 'open', true);
    var btns = H.dock.querySelectorAll('.dk[data-arg]');
    for (var i = 0; i < btns.length; i++) setCls(btns[i], 'active', btns[i].getAttribute('data-arg') === name);
    if (!was) sfx('open');
    else if (was !== name) sfx('select');
    if (was !== name && name !== 'unit') {
      var b = P_[name].el; b.classList.remove('pn-in'); void b.offsetWidth; b.classList.add('pn-in');
    }
    if (name === 'myth' && panelOpts.focus) {
      setTimeout(function () {
        var row = P_.myth.el.querySelector('[data-myth="' + panelOpts.focus + '"]');
        if (row) {
          var bd = H.shBody, y = row.offsetTop - bd.offsetTop - 6;
          if (bd.scrollTo) bd.scrollTo({ top: y, behavior: 'smooth' }); else bd.scrollTop = y;
          row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
        }
      }, 60);
    }
  }
  /** Bottom sheet by default; flips to a top sheet when that hides less of the field it is about
   *  (co-op portrait: my field sits right above the dock). Also tells banners where the free space is. */
  function placeSheet(snap) {
    var sh = H.sheet, mode = 'bottom';
    try {
      var vw = window.innerWidth, vh = window.innerHeight;
      var dockH = parseFloat(getComputedStyle(root).getPropertyValue('--dock-h')) || reservedCache.bottom;
      var p = panelName === 'unit' && sel ? sel.p : ME;
      var f = UB.Render && UB.Render.fieldRect ? UB.Render.fieldRect(p) : null;
      var ok = f && f.h > 0 && f.w > 0;
      var ov = function (a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); };
      var sideOK = vw >= 640 && vw >= vh * 1.15, compact = vh <= 700;
      if (dockSide) {
        // a drawer sliding out of the side dock — on every screen that has one (also < 640 px wide landscape:
        // the bottom-sheet geometry below assumes a bottom dock and would slide under the side dock)
        mode = 'right';
      } else if (sideOK) {
        var pw = (vh < 560 ? Math.min(300, vw * 0.36) : Math.min(400, vw * 0.34)) + 16;
        mode = 'right';
        if (ok && ov(f.x, f.x + f.w, 0, pw) + 24 < ov(f.x, f.x + f.w, vw - pw, vw)) mode = 'left';
      } else {
        // phones: cap the sheet so the field above it keeps ≥ 74 % of its size (the renderer re-fits it into the
        // free band) — the sheet body scrolls (compact rows) instead of hiding the field's bottom rows. fh = the
        // field's unfocused height, sampled while no sheet is open (any board geometry the renderer picks; before the
        // first sample: the classic 760×460 board fitted to the width)
        var fh = baseFieldH > 0 ? baseFieldH * 1.13 : Math.min((vw - 6) * 522 / 792, vh - reservedCache.top - reservedCache.bottom);
        var cap = Math.floor(vh - dockH + 14 - reservedCache.top - 0.74 * fh - 6);
        var capped = !coop() && cap < vh * 0.47;           // short phone, or a tall (upright) board on any phone
        compact = compact || (capped && cap < 340);
        // measure in the phone layout: a side card left over from before a rotation has another width (taller rows)
        setCls(sh, 'side', false); setCls(sh, 'left', false); setCls(sh, 'narrow', false);
        setCls(sh, 'compact', compact);                    // before measuring heights
        if (capped) {
          // never below what the panel needs to stay usable: the unit panel's 합성/판매 row and the gamble cards must
          // be on screen (the field then shrinks further, down to the renderer's 62 % floor); lists just scroll
          var floor = vh < 700 ? 210 : 240;
          if (panelName === 'unit' || panelName === 'gamble') {
            sh.style.removeProperty('--sheet-max'); sh['_v--sheet-max'] = null;
            floor = Math.max(floor, Math.ceil(H.shBody.scrollHeight + sh.offsetHeight - H.shBody.clientHeight));
          }
          setVar(sh, '--sheet-max', Math.max(floor, cap) + 'px');
        } else { sh.style.removeProperty('--sheet-max'); sh['_v--sheet-max'] = null; }
        if (ok) {
          var hgt = sh.offsetHeight;
          var bot0 = vh - dockH + 14 - hgt, bot1 = vh - dockH + 14, top0 = reservedCache.top - 2, top1 = top0 + hgt;
          if (ov(top0, top1, f.y, f.y + f.h) + 24 < ov(bot0, bot1, f.y, f.y + f.h)) mode = 'top';
        }
      }
      setCls(sh, 'compact', compact);
      var side = mode === 'left' || mode === 'right';
      // a side card never uses the phone cap (a cap left over from a bottom sheet before a rotation must not survive)
      if (side) { sh.style.removeProperty('--sheet-max'); sh['_v--sheet-max'] = null; }
      if (snap || sh._mode !== mode) {
        if (snap) sh.classList.add('notrans');
        setCls(sh, 'top', mode === 'top');
        setCls(sh, 'side', side);
        setCls(sh, 'left', mode === 'left');
        sh._mode = mode; sh._top = mode === 'top';
        setCls(S.game.el, 'side-r', mode === 'right');
        setCls(S.game.el, 'side-l', mode === 'left');
        if (snap) { void sh.offsetWidth; sh.classList.remove('notrans'); }
      }
      // narrow side cards (short landscape phones, < 280 px): rows wrap, buttons get their own line (style.css)
      setCls(sh, 'narrow', side && sh.getBoundingClientRect().width < 280);
      ['--bn-top', '--bn-bot', '--bn-left', '--bn-right'].forEach(function (k) { root.style.removeProperty(k); });
      var rect = sh.getBoundingClientRect();
      // w = width covered from that screen edge — with the side dock the drawer sits next to it, so both count
      var cw = Math.round(rect.width + (mode === 'right' && dockSide ? dockSide - 2 : 0));
      try { if (UB.bus) UB.bus.emit('ui:sheet', { panel: panelName, mode: mode, h: Math.round(rect.height), w: cw }); } catch (e2) { /* ignore */ }
      if (mode === 'top') root.style.setProperty('--bn-top', Math.ceil(reservedCache.top - 2 + rect.height) + 'px');
      else if (mode === 'bottom') root.style.setProperty('--bn-bot', Math.ceil(dockH - 14 + rect.height) + 'px');
      else if (mode === 'right') root.style.setProperty('--bn-right', Math.ceil(cw + 16) + 'px');
      else root.style.setProperty('--bn-left', Math.ceil(rect.width + 16) + 'px');
    } catch (e) { rep(e, 'ui.placeSheet'); }
  }
  function closePanel(silent) {
    if (!panelName) return;
    var was = panelName;
    panelName = null; panelOpts = null;
    lastPanelClose = now();
    ['--bn-top', '--bn-bot', '--bn-left', '--bn-right'].forEach(function (k) { root.style.removeProperty(k); });
    try { if (UB.bus) UB.bus.emit('ui:sheet', null); } catch (e2) { /* ignore */ }
    setCls(S.game.el, 'side-r', false); setCls(S.game.el, 'side-l', false);
    setCls(H.sheet, 'open', false);
    H.sheet.style.transform = '';
    var btns = H.dock.querySelectorAll('.dk.active');
    for (var i = 0; i < btns.length; i++) setCls(btns[i], 'active', false);
    if (was === 'unit') { followDrop(); if (sel) setSelection(null, true); }
    if (was === 'gamble') reelReset();
    if (!silent) sfx('close');
  }
  function togglePanel(name) {
    if (panelName === name) closePanel(); else openPanel(name);
  }
  function bindSheetSwipe() {
    var sh = H.sheet, start = null;
    var down = function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var t = e.target;
      var inBody = H.shBody.contains(t);
      if (inBody && H.shBody.scrollTop > 0) return;
      if (t.closest && t.closest('button, input, textarea')) return;
      start = { x: e.clientX, y: e.clientY, t: now(), id: e.pointerId, dy: 0, drag: false, body: inBody };
    };
    var move = function (e) {
      if (!start || e.pointerId !== start.id) return;
      var md = sh._mode || 'bottom';
      var dy = md === 'right' ? e.clientX - start.x : (md === 'left' ? start.x - e.clientX : e.clientY - start.y);
      if (md === 'top') dy = -dy;
      if (!start.drag && dy > 8) {
        start.drag = true;
        try { sh.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        sh.classList.add('dragging');
      }
      if (start.drag) {
        start.dy = Math.max(0, dy);
        var m2 = sh._mode || 'bottom';
        sh.style.transform = m2 === 'right' ? 'translateX(' + start.dy + 'px)' : (m2 === 'left' ? 'translateX(' + (-start.dy) + 'px)' :
          'translateY(' + (m2 === 'top' ? -start.dy : start.dy) + 'px)');
        e.preventDefault();
      }
    };
    var up = function (e) {
      if (!start || (e && e.pointerId !== start.id)) return;
      var st = start; start = null;
      sh.classList.remove('dragging');
      if (!st.drag) return;
      var v = st.dy / Math.max(1, now() - st.t);
      if (st.dy > 70 || v > 0.6) closePanel();
      else sh.style.transform = '';
    };
    sh.addEventListener('pointerdown', down);
    sh.addEventListener('pointermove', move);
    sh.addEventListener('pointerup', up);
    sh.addEventListener('pointercancel', up);
  }

  // ═════════════════════════════════ panels ═════════════════════════════════
  var GTIERS = [
    { k: 'epic', r: 2, name: '영웅 도박' }, { k: 'legend', r: 3, name: '전설 도박' }, { k: 'myth', r: 4, name: '신화 도박' }
  ];
  var UPS = [
    { k: 'basic', icon: 'sword', rs: [0, 1] }, { k: 'epic', icon: 'sword', rs: [2] },
    { k: 'legend', icon: 'sword', rs: [3, 4] }, { k: 'luck', icon: null, rs: [] }
  ];
  function buildPanels() {
    // ── gamble
    var gb = tpl(
      '<div class="pn pn-gamble">' +
        '<div class="gb-machine" data-ref="machine">' +
          '<div class="gb-lights">' + new Array(14).join('<i></i>') + '</div>' +
          '<div class="gb-window" data-ref="win"><div class="gb-strip" data-ref="strip"></div>' +
            '<div class="gb-idle" data-ref="idle">' + ico('gamble', 46) + '<span data-ref="idleTxt">오늘의 운을 시험해 보세요!</span></div>' +
            '<div class="gb-line"></div></div>' +
          '<div class="gb-result" data-ref="res"></div>' +
        '</div>' +
        '<div class="gb-cards">' + GTIERS.map(function (T) {
          return '<button class="gb-card r' + T.r + '" style="--rc:' + rarity(T.r).color + '" data-act="gamble" data-arg="' + T.k + '" data-ref="gbtn_' + T.k + '">' +
            '<span class="gc-name">' + T.name + '</span>' +
            '<span class="gc-chance"><b data-ref="ch_' + T.k + '">0</b><small>%</small></span>' +
            '<span class="gc-pity"><span class="gp-bar"><i data-ref="pb_' + T.k + '"></i></span><span data-ref="pt_' + T.k + '">행운 게이지</span></span>' +
            '<span class="gc-cost">' + ico('stone', 18) + '<b data-ref="gc_' + T.k + '">1</b></span>' +
          '</button>';
        }).join('') + '</div>' +
        '<div class="pn-foot gb-foot"><span>' + gambleRuleText() + '</span><b class="hide" data-ref="stones">0</b></div>' +
      '</div>');
    P_.gamble = { el: gb, r: refs(gb), refresh: refreshGamble };
    reelInit();

    // ── upgrade
    var up = tpl(
      '<div class="pn pn-upgrade">' + UPS.map(function (U) {
        var c = U.k === 'luck' ? '#5be37d' : rarity(U.rs[U.rs.length - 1]).color;
        return '<div class="up-row" data-k="' + U.k + '" style="--uc:' + c + '" data-ref="row_' + U.k + '">' +
          '<div class="up-ico">' + (U.icon ? ico(U.icon, 30) : SVG.clover) + '</div>' +
          '<div class="up-info"><div class="up-name"><b data-ref="nm_' + U.k + '"></b><span class="up-lv" data-ref="lv_' + U.k + '">Lv.0</span></div>' +
            '<div class="up-eff"><span data-ref="ef_' + U.k + '"></span><i class="up-arr">' + SVG.arrow + '</i><b data-ref="nx_' + U.k + '"></b></div>' +
            '<div class="up-prog"><i data-ref="pg_' + U.k + '"></i></div></div>' +
          '<button class="btn btn-cyan up-btn" data-act="upgrade" data-arg="' + U.k + '" data-ref="ub_' + U.k + '"><span data-ref="uc_' + U.k + '"></span></button>' +
        '</div>';
      }).join('') +
        '<div class="up-odds"><div class="uo-bar" data-ref="oddsBar"></div><div class="uo-legend" data-ref="oddsLeg"></div></div>' +
      '</div>');
    P_.upgrade = { el: up, r: refs(up), refresh: refreshUpgrade };

    // ── myth
    var Dd = D(), myths = Dd.MYTH_LIST || [];
    var my = tpl(
      '<div class="pn pn-myth"><div class="my-sum" data-ref="sum"></div><div class="my-list" data-ref="list">' + myths.map(function (m) {
        var u = unitDef(m) || { name: m, role: '' }, rec = (Dd.RECIPES && Dd.RECIPES[m]) || [];
        return '<div class="my-row" data-myth="' + m + '" data-ref="row_' + m + '">' +
          '<div class="my-por">' + por(m, 54) + '</div>' +
          '<div class="my-info"><div class="my-name"><b>' + esc(u.name) + '</b><span class="my-cnt" data-ref="cnt_' + m + '"></span></div>' +
            '<div class="my-ings">' + rec.map(function (id) {
              var iu = unitDef(id) || { r: 0, name: id };
              return '<button class="my-ing" data-act="my-ing" data-arg="' + id + '" data-ing="' + id + '" style="--rc:' + rarity(iu.r).color + '" title="' + esc(iu.name) + '">' + por(id, 36) +
                '<i class="ok">' + SVG.check + '</i></button>';
            }).join('') + '</div></div>' +
          '<button class="btn btn-pink my-btn" data-act="myth" data-arg="' + m + '" data-ref="mb_' + m + '">조합</button>' +
        '</div>';
      }).join('') + '</div></div>');
    P_.myth = { el: my, r: refs(my), refresh: refreshMyth, order: '' };

    // ── hunt
    var HU = Dd.HUNTS || [];
    var hn = tpl(
      '<div class="pn pn-hunt">' +
        '<div class="hn-active hide" data-ref="active"><span class="hna-por" data-ref="aPor"></span><div class="hna-info"><b data-ref="aName"></b>' +
          '<div class="hna-bar"><i data-ref="aBar"></i></div></div><b class="hna-t" data-ref="aT"></b></div>' +
        HU.map(function (h, i) {
          return '<div class="hn-row t' + i + '" style="--hc:' + (h.color || '#4fd36b') + '">' +
            '<div class="hn-por">' + mpor(h.id, 48) + '<em>' + (i + 1) + '단계</em></div>' +
            '<div class="hn-info"><b>' + esc(h.name) + '</b><div class="hn-rew">' +
              '<span data-ref="rs_' + i + '">' + ico('stone', 18) + '<b data-ref="rsn_' + i + '">×' + (h.stones || 0) + '</b></span>' +
              '<span data-ref="rc_' + i + '">' + ico('coin', 18) + '<b data-ref="rcn_' + i + '">×' + (h.coins || 0) + '</b></span></div>' +
              '<small data-ref="hp_' + i + '"></small></div>' +
            '<button class="btn btn-green hn-btn" data-act="hunt" data-arg="' + i + '" data-ref="hb_' + i + '"><span class="hn-cd" data-ref="cd_' + i + '"></span><b data-ref="hl_' + i + '">사냥!</b></button>' +
          '</div>';
        }).join('') +
        '<div class="pn-foot"><span>사냥감도 몬스터 수에 포함돼요. 30초 안에 처치하지 못하면 도망가요!</span></div>' +
      '</div>');
    P_.hunt = { el: hn, r: refs(hn), refresh: refreshHunt };

    // ── unit
    var un = tpl(
      '<div class="pn pn-unit" data-ref="root">' +
        '<div class="un-top">' +
          '<div class="un-por" data-ref="por"></div>' +
          '<div class="un-id"><div class="tags"><span class="tag rar" data-ref="rar"></span><span class="tag role" data-ref="role"></span>' +
            '<span class="tag line" data-ref="line"></span><span class="tag ro hide" data-ref="roTag">친구 유닛</span></div>' +
            '<div class="un-name"><b data-ref="name"></b><span class="un-cnt" data-ref="cnt"></span></div>' +
            '<p class="un-desc" data-ref="desc"></p></div>' +
        '</div>' +
        '<div class="stat-grid un-stats">' +
          '<div><span>공격력</span><b data-ref="atk"></b></div><div><span>공격 속도</span><b data-ref="aspd"></b></div>' +
          '<div><span>사거리</span><b data-ref="range"></b></div><div class="dps"><span>DPS</span><b data-ref="dps"></b></div>' +
        '</div>' +
        '<div class="un-extra" data-ref="extra"></div>' +
        '<div class="un-used" data-ref="used"></div>' +
        '<div class="un-btns" data-ref="btns">' +
          '<button class="btn btn-purple un-b" data-act="un-merge" data-ref="bMerge">' + ico('merge', 24) + '<span class="ub-t"><b>합성</b><small data-ref="mergeHint"></small></span></button>' +
          '<button class="btn btn-gold un-b" data-act="un-sell" data-ref="bSell">' + ico('sell', 24) + '<span class="ub-t"><b>판매</b><small data-ref="sellHint"></small></span></button>' +
          '<button class="btn btn-pink un-b" data-act="un-gift" data-ref="bGift">' + ico('gift', 24) + '<span class="ub-t"><b>선물</b><small>친구에게 1개</small></span></button>' +
        '</div>' +
        '<p class="un-ro hide" data-ref="ro">친구 필드의 유닛이에요 · 보기 전용</p>' +
      '</div>');
    P_.unit = { el: un, r: refs(un), refresh: refreshUnit, key: '' };
  }

  function refreshPanel(force) {
    if (!panelName || !G) return;
    var t = now();
    if (!force && t - lastPanelRefresh < 90) return;
    lastPanelRefresh = t;
    try { P_[panelName].refresh(); } catch (e) { rep(e, 'ui.panel:' + panelName); }
  }

  // ── gamble ──
  var REEL_TILE = 64;
  var reel = null;
  function revealTime() { return (UB.Audio && UB.Audio.REVEAL) || 0.95; }
  function reelInit() {
    var r = P_.gamble.r;
    reel = { state: 'idle', tiles: [], pos: 0, v: 0, tier: null, r: 2, res: null, k0: 0, start: 0, land: null, raf: 0, t: 0, timeout: 0 };
    for (var i = 0; i < 5; i++) {
      var e = document.createElement('div');
      e.className = 'gb-tile';
      r.strip.appendChild(e);
      reel.tiles.push({ el: e, k: -999 });
    }
  }
  function reelContent(k) {
    if (reel.land && k === reel.land.k) return reel.res && reel.res.ok ? { u: reel.res.u } : { miss: true };
    var h = (k * 2654435761 + reel.seed) >>> 0;
    if (h % 5 < 2) return { miss: true };
    var ids = (D().BY_RARITY && D().BY_RARITY[reel.r]) || [];
    return ids.length ? { u: ids[(h >>> 4) % ids.length] } : { miss: true };
  }
  function tileHTML(c) {
    if (c.miss) return '<span class="gt-miss">' + ico('skull', 30) + '<b>꽝</b></span>';
    return por(c.u, REEL_TILE - 8, 'gt-por');
  }
  function reelRender() {
    var hgt = P_.gamble.r.win.clientHeight || 96;
    var center = hgt / 2;
    var base = Math.floor(reel.pos) - 2, th = reel.th || REEL_TILE;      // the real tile size (compact sheet: 54 px)
    for (var i = 0; i < reel.tiles.length; i++) {
      var k = base + i, T = reel.tiles[((k % 5) + 5) % 5];
      if (T.k !== k) { T.k = k; T.el.innerHTML = tileHTML(reelContent(k)); }
      var y = center + (k - reel.pos) * th - th / 2;
      T.el.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    }
  }
  function reelFrame() {
    reel.raf = 0;
    if (reel.state === 'idle' || reel.state === 'done') return;
    var t = now(), dt = Math.min(0.05, (t - reel.t) / 1000);
    reel.t = t;
    if (reel.state === 'spin') {
      reel.v = Math.min(16, reel.v + 60 * dt);
      reel.pos += reel.v * dt;
      if (t - reel.start > 2600) { reelAbort('결과를 받지 못했어요. 다시 시도해 주세요'); return; }
    } else if (reel.state === 'land') {
      var L = reel.land, f = clamp((t - L.t0) / L.dur, 0, 1);
      var e = 1 - Math.pow(1 - f, 2.2);
      var over = Math.sin(f * Math.PI) * 0.06 * (1 - f);
      reel.pos = L.p0 + (L.k - L.p0) * e + over;
      if (f >= 1) { reel.pos = L.k; reelRender(); reelReveal(); return; }
    }
    reelRender();
    reel.raf = requestAnimationFrame(reelFrame);
  }
  function reelStart(tier) {
    var T = GTIERS.filter(function (x) { return x.k === tier; })[0];
    if (!T) return;
    var r = P_.gamble.r;
    reel.state = 'spin'; reel.tier = tier; reel.r = T.r; reel.res = null; reel.land = null; reel.v = 6;
    reel.seed = (Math.random() * 1e9) >>> 0;
    reel.th = reel.tiles[0].el.offsetHeight || REEL_TILE;
    reel.start = reel.t = now();
    for (var i = 0; i < reel.tiles.length; i++) reel.tiles[i].k = -999;
    r.machine.className = 'gb-machine spinning r' + T.r;
    setVar(r.machine, '--rc', rarity(T.r).color);
    show_(r.idle, false);
    setHTML(r.res, '<span class="gr-wait">두근두근…</span>');
    if (!reel.raf) reel.raf = requestAnimationFrame(reelFrame);
    refreshGamble();
  }
  function reelResult(ev) {
    if (reel.state !== 'spin') { reelStart(ev.tier); }
    reel.res = { ok: !!ev.ok, u: ev.u, tier: ev.tier };
    var remain = Math.max(0.45, (reel.start / 1000 + revealTime()) - now() / 1000);
    remain = Math.min(remain, revealTime());
    var dist = Math.max(3, Math.round(reel.v * remain / 2.2));
    reel.land = { k: Math.ceil(reel.pos) + dist, p0: reel.pos, t0: now(), dur: remain * 1000 };
    for (var i = 0; i < reel.tiles.length; i++) if (reel.tiles[i].k >= reel.land.k - 3) reel.tiles[i].k = -999;
    reel.state = 'land';
    if (!reel.raf) reel.raf = requestAnimationFrame(reelFrame);
  }
  function reelReveal() {
    var r = P_.gamble.r, R = reel.res;
    reel.state = 'done';
    clearTimeout(reel.timeout);
    if (R && R.ok) {
      var u = unitDef(R.u), Rr = rarity(u ? u.r : reel.r);
      r.machine.className = 'gb-machine win r' + (u ? u.r : reel.r);
      setHTML(r.res, '<span class="gr-win" style="--rc:' + Rr.color + '"><em>성공!</em><b>' + esc(u ? u.name : '') + '</b><small>' + Rr.name + '</small></span>');
      sparkBurst(r.win, Rr.color);
      if (u && u.r >= 3 && panelName === 'gamble') showBanner(u.r === 4 ? 'myth-gamble' : 'legend', { u: R.u, title: u.r === 4 ? '신화 획득!' : '전설 획득!' });
    } else {
      r.machine.className = 'gb-machine lose';
      var od = gambleOddsOf(), o = od && od[reel.tier], step = Math.round(((D().BAL && D().BAL.PITY_STEP) || 0.02) * 1000) / 10;
      var after = o && o.sure ? '다음은 확정!' : (o && o.ceil ? '확률 +' + step + '%p · 확정까지 ' + o.left + '회' : '행운 게이지 +' + step + '%p');
      setHTML(r.res, '<span class="gr-lose' + (o && o.sure ? ' sure' : '') + '"><b>꽝!</b><small>' + esc(after) + '</small></span>');
      shake(r.win);
    }
    refreshGamble();
    reel.timeout = setTimeout(function () { if (reel.state === 'done') { reel.state = 'idle'; refreshGamble(); } }, 900);
  }
  function reelAbort(msg) {
    var r = P_.gamble.r;
    reel.state = 'idle'; reel.res = null; reel.land = null;
    if (reel.raf) { cancelAnimationFrame(reel.raf); reel.raf = 0; }
    r.machine.className = 'gb-machine';
    show_(r.idle, true);
    setText(r.idleTxt, msg || '오늘의 운을 시험해 보세요!');
    setHTML(r.res, '');
    for (var i = 0; i < reel.tiles.length; i++) { reel.tiles[i].k = -999; reel.tiles[i].el.innerHTML = ''; }
    refreshGamble();
  }
  function reelReset() {
    if (!reel) return;
    if (reel.state === 'spin' || reel.state === 'land') {
      // keep the outcome for a banner if the sheet was closed mid-spin
      var R = reel.res;
      if (R) gambleBanner(R);
      else reel.pendingBanner = true;
    }
    reelAbort();
  }
  function gambleBanner(R) {
    if (R.ok) {
      var u = unitDef(R.u);
      if (u && u.r >= 3) showBanner(u.r === 4 ? 'myth-gamble' : 'legend', { u: R.u, title: u.r === 4 ? '신화 획득!' : '전설 획득!' });
      else if (u) toast(rarity(u.r).name + ' 도박 성공! ' + u.name, 'good', { por: R.u });
    } else {
      var od = gambleOddsOf(), o = od && od[R.tier];
      showBanner('fail', { sub: o && o.sure ? '다음 ' + o.name + '은 확정!' : (o && o.ceil ? '확정까지 ' + o.left + '회 남았어요' : '') });
    }
  }
  /** "꽝마다 +2%p · 연속 꽝 4/8/12회 뒤엔 확정!" — straight from UB.Data.BAL */
  function gambleRuleText() {
    var B = D().BAL || {}, GB = B.GAMBLE || {}, step = Math.round((B.PITY_STEP || 0.02) * 1000) / 10;
    var ceils = GTIERS.map(function (T) { return GB[T.k] && GB[T.k].ceil; }).filter(Boolean);
    return '꽝마다 그 도박 확률 +' + step + '%p' + (ceils.length === GTIERS.length ? ' · 연속 꽝 ' + ceils.join('/') + '회면 다음은 확정!' : ' · 성공하면 초기화');
  }
  function gambleOddsOf() {
    try { return UB.Sim && UB.Sim.gambleOdds ? UB.Sim.gambleOdds(G, ME) : null; } catch (e) { return null; }
  }
  function refreshGamble() {
    var r = P_.gamble.r, P = myP();
    if (!P) return;
    var odds = gambleOddsOf(), GB = (D().BAL && D().BAL.GAMBLE) || {};
    var busy = reel && (reel.state === 'spin' || reel.state === 'land');
    var ended = G.phase === 'won' || G.phase === 'lost';
    setText(r.stones, fmtNum(P.stones));
    if (panelName === 'gamble') setHTML(H.shSub, '보유 ' + ico('stone', 16) + '<b>' + fmtNum(P.stones) + '</b>');
    GTIERS.forEach(function (T) {
      var dflt = GB[T.k] || { cost: T.r - 1, chance: [0.5, 0.2, 0.07][T.r - 2], ceil: 0 };
      var o = odds && odds[T.k] || { cost: dflt.cost, chance: dflt.chance, base: dflt.chance, pity: (P.pity && P.pity[T.k]) || 0,
                                       ceil: dflt.ceil || 0, left: -1, sure: false, room: true };
      var ch = Math.round(o.chance * 1000) / 10;
      setText(r['ch_' + T.k], String(ch % 1 ? ch.toFixed(1) : ch));
      setText(r['gc_' + T.k], String(o.cost));
      // 천장 gauge: progress toward the guaranteed win (pity / ceil), "확정 N회 남음" / "다음은 확정!"
      var ceil = o.ceil || 0, pity = o.pity || 0, sure = !!o.sure || (ceil > 0 && pity >= ceil);
      var left = typeof o.left === 'number' && o.left >= 0 ? o.left : Math.max(0, ceil - pity);
      var noRoom = o.room === false;
      var txt = noRoom ? '자리 없음' : (sure ? '다음은 확정!' : (ceil ? '확정까지 ' + left + '회' : (pity ? '행운 +' + Math.round((o.chance - o.base) * 100) + '%p' : '행운 게이지')));
      setText(r['pt_' + T.k], txt);
      setStyle(r['pb_' + T.k], 'transform', 'scaleX(' + clamp(ceil ? pity / ceil : pity / 10, 0, 1).toFixed(3) + ')');
      setCls(r['pt_' + T.k].parentNode, 'hot', pity > 0 && !noRoom);
      setCls(r['gbtn_' + T.k], 'sure', sure && !noRoom);
      setCls(r['gbtn_' + T.k], 'noroom', noRoom);
      // poor = soft-off: still tappable, the sim's err toast explains ("행운석이 부족해요!") — disabled only when it can't apply
      setDis(r['gbtn_' + T.k], busy || ended || noRoom);
      setCls(r['gbtn_' + T.k], 'soft-off', P.stones < o.cost);
      setCls(r['gbtn_' + T.k], 'poor', P.stones < o.cost);
      setAttr(r['gbtn_' + T.k], 'aria-label', T.name + ' · 확률 ' + ch + '% · 행운석 ' + o.cost + '개 · ' + txt);
    });
  }

  // ── upgrade ──
  function refreshUpgrade() {
    var r = P_.upgrade.r, P = myP();
    if (!P || !UB.Sim || !UB.Sim.upgradeInfo) return;
    UPS.forEach(function (U) {
      var info = UB.Sim.upgradeInfo(G, ME, U.k);
      if (!info) return;
      var max = info.lvl >= info.max;
      setText(r['nm_' + U.k], info.name);
      setText(r['lv_' + U.k], max ? 'MAX' : 'Lv.' + info.lvl);
      setCls(r['lv_' + U.k], 'max', max);
      setText(r['ef_' + U.k], info.effect);
      setText(r['nx_' + U.k], max ? '최대' : (info.next || ''));
      setStyle(r['pg_' + U.k], 'transform', 'scaleX(' + (info.lvl / info.max).toFixed(3) + ')');
      var have = info.currency === 'stones' ? P.stones : P.coins;
      var html = max ? '<b>MAX</b>' : ico(info.currency === 'stones' ? 'stone' : 'coin', 20) + '<b>' + fmtNum(info.cost) + '</b>';
      setHTML(r['uc_' + U.k], html);
      setDis(r['ub_' + U.k], max || G.phase === 'won' || G.phase === 'lost');
      setCls(r['ub_' + U.k], 'soft-off', !max && have < info.cost);
      setCls(r['ub_' + U.k], 'poor', !max && have < info.cost);
      setCls(r['row_' + U.k], 'maxed', max);
    });
    var odds = [0.8, 0.175, 0.022, 0.003, 0];
    try { if (UB.Sim.summonOdds) odds = UB.Sim.summonOdds(G, ME); } catch (e) { /* keep default */ }
    var key = odds.join(',');
    if (P_.upgrade.oddsKey !== key) {
      P_.upgrade.oddsKey = key;
      var bar = '', leg = '';
      odds.forEach(function (p, i) {
        var R = rarity(i), pc = Math.round(p * 1000) / 10;
        if (p > 0) bar += '<i style="flex:' + Math.max(p, 0.012) + ';--rc:' + R.color + '"></i>';
        leg += '<span style="--rc:' + R.color + '"><i></i><b>' + pc + '</b></span>';
      });
      r.oddsBar.innerHTML = bar; r.oddsLeg.innerHTML = '<em>소환 확률 %</em>' + leg;
    }
  }

  // ── myth ──
  function mythState(P) {
    var Dd = D(), out = [];
    (Dd.MYTH_LIST || []).forEach(function (m, i) {
      var rec = Dd.RECIPES[m] || [], have = 0, own = {};
      rec.forEach(function (id) { var n = ownedN(P, id); own[id] = n; if (n > 0) have++; });
      out.push({ id: m, i: i, rec: rec, have: have, n: rec.length, own: own, ok: have === rec.length });
    });
    return out;
  }
  function ownedN(P, id) {
    var c = 0;
    for (var s = 0; s < P.slots.length; s++) if (P.slots[s].u === id) c += P.slots[s].n;
    return c;
  }
  function refreshMyth() {
    var r = P_.myth.r, P = myP();
    if (!P) return;
    var st = mythState(P), nOk = 0;
    st.forEach(function (m) {
      if (m.ok) nOk++;
      var row = r['row_' + m.id];
      setCls(row, 'ok', m.ok);
      setText(r['cnt_' + m.id], m.have + '/' + m.n);
      setDis(r['mb_' + m.id], G.phase === 'won' || G.phase === 'lost');
      setCls(r['mb_' + m.id], 'soft-off', !m.ok);
      var ings = row._ings || (row._ings = row.querySelectorAll('.my-ing'));
      for (var i = 0; i < ings.length; i++) setCls(ings[i], 'have', m.own[ings[i].getAttribute('data-ing')] > 0);
    });
    var sorted = st.slice().sort(function (a, b) { return (b.ok - a.ok) || (b.have / b.n - a.have / a.n) || (a.i - b.i); });
    var order = sorted.map(function (m) { return m.id; }).join(',');
    if (order !== P_.myth.order) {
      P_.myth.order = order;
      sorted.forEach(function (m) { r.list.appendChild(r['row_' + m.id]); });
    }
    setHTML(r.sum, nOk ? '<b class="ok">' + SVG.check + '지금 조합 가능 ' + nOk + '개!</b>' : '<span>필드에 재료를 모두 모으면 조합할 수 있어요</span>');
  }

  // ── hunt ──
  function refreshHunt() {
    var r = P_.hunt.r, P = myP();
    if (!P || !UB.Sim || !UB.Sim.huntInfo) return;
    var info = UB.Sim.huntInfo(G, ME), A = P.hunt && P.hunt.active, Dd = D();
    var notYet = G.phase === 'ready';
    info.forEach(function (h, i) {
      // live rewards: coins scale with the wave (huntInfo().coins), the static table is only the base
      var coins = typeof h.coins === 'number' ? h.coins : (((Dd.HUNTS || [])[i] || {}).coins || 0);
      setText(r['rsn_' + i], '×' + (h.stones || 0));
      setText(r['rcn_' + i], '×' + fmtNum(coins));
      show_(r['rs_' + i], (h.stones || 0) > 0);
      show_(r['rc_' + i], coins > 0);
      setText(r['hp_' + i], '체력 ' + fmtBig(h.hp) + ' · 대기 ' + h.maxCd + '초');
      var cdOn = h.cd > 0;
      setDis(r['hb_' + i], G.phase === 'won' || G.phase === 'lost');
      setCls(r['hb_' + i], 'soft-off', !h.ready || notYet);
      setText(r['hl_' + i], cdOn ? Math.ceil(h.cd) + '초' : (A ? '사냥 중' : (notYet ? '대기' : '사냥!')));
      setVar(r['cd_' + i], '--p', cdOn ? (1 - h.cd / h.maxCd).toFixed(3) : '1');
      setCls(r['hb_' + i], 'cool', cdOn);
    });
    show_(r.active, !!A);
    if (A) {
      var HU = (Dd.HUNTS || [])[A.tier] || {};
      if (r.aPor._t !== HU.id) { r.aPor._t = HU.id; r.aPor.innerHTML = mpor(HU.id, 40); }
      setText(r.aName, (HU.name || '') + ' 사냥 중!');
      setText(r.aT, Math.ceil(A.t) + '초');
      setStyle(r.aBar, 'transform', 'scaleX(' + clamp(A.t / ((Dd.BAL && Dd.BAL.HUNT_TIME) || 30), 0, 1).toFixed(3) + ')');
    }
  }

  // ── unit ──
  function refreshUnit() {
    var r = P_.unit.r;
    if (!sel || !G) return;
    var P = G.players[sel.p];
    if (!P) { setSelection(null); return; }
    var sl = P.slots[sel.slot];
    if (!sl || !sl.u) {
      // emptied by the snapshot before the move / merge event arrived: keep showing the unit, lock its buttons
      if (followHolds()) { setDis(r.bMerge, true); setDis(r.bSell, true); setDis(r.bGift, true); return; }
      setSelection(null); return;
    }
    var u = unitDef(sl.u);
    if (!u) return;
    var mine = sel.p === ME, R = rarity(u.r), Dd = D();
    var key = sl.u + '|' + sel.p + '|' + sel.slot;
    if (P_.unit.key !== key) {
      P_.unit.key = key;
      r.por.innerHTML = por(u.id, 76);
      r.por.className = 'un-por r' + u.r;
      r.root.className = 'pn pn-unit r' + u.r;
      setVar(H.sheet, '--pc', R.color);
      setText(r.rar, R.name);
      r.rar.className = 'tag rar r' + u.r;
      setText(r.role, u.role || '');
      var line = Dd.LINES && Dd.LINES[u.line];
      setText(r.line, line ? line.name : '');
      setVar(r.line, '--lc', line ? line.color : '#fff');
      show_(r.line, !!line && u.line !== 'M');
      setText(r.name, u.name);
      setText(r.desc, u.desc || '');
      var used = (Dd.USED_IN && Dd.USED_IN[u.id]) || [];
      setHTML(r.used, used.length ? '<span class="uu-l">신화 재료</span>' + used.map(function (m) {
        var mu = unitDef(m);
        return '<button class="uu-chip" data-act="un-myth" data-arg="' + m + '">' + por(m, 22) + '<b>' + esc(mu ? mu.name : m) + '</b></button>';
      }).join('') : '');
      show_(r.used, used.length > 0);
      if (mine) { var a = anim(r.por, [{ transform: 'scale(.7) rotate(-6deg)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' }); void a; }
    }
    setText(r.cnt, '×' + sl.n);
    var stt = null;
    try { stt = UB.Sim && UB.Sim.unitStats ? UB.Sim.unitStats(G, sel.p, u.id, sel.slot) : null; } catch (e) { stt = null; }
    stt = stt || { atk: u.atk, aspd: u.aspd, range: u.range, dps: Math.round(u.atk * u.aspd), dmgMul: 1, aspdMul: 1, buffs: [] };
    // the bonus sits on its own line under the value ("3,703" / "+429%") so long values never spill out of the cell
    setHTML(r.atk, fmtNum(stt.atk) + (stt.dmgMul > 1.001 ? '<i class="up blk">+' + Math.round((stt.dmgMul - 1) * 100) + '%</i>' : ''));
    setHTML(r.aspd, stt.aspd + '<small>/s</small>' + (stt.aspdMul > 1.001 ? '<i class="up blk">+' + Math.round((stt.aspdMul - 1) * 100) + '%</i>' : ''));
    setText(r.range, String(stt.range));
    setText(r.dps, fmtNum(stt.dps * sl.n));             // same format as 공격력 (compact from 100,000)
    var ex = [];
    ex.push('<span class="dmg ' + (u.dmg || 'phys') + '">' + (DMG_NAME[u.dmg] || '물리') + ' 피해</span>');
    if (u.crit) ex.push('치명 ' + Math.round(u.crit * 100) + '% ×' + u.critMul);
    if (u.splash) ex.push('범위 ' + u.splash);
    if (u.chain) ex.push('연쇄 ' + u.chain);
    if (u.multi) ex.push(u.multi + '마리 동시');
    if (sl.n > 1) ex.push('DPS ×' + sl.n + '개');
    (stt.buffs || []).forEach(function (b) { ex.push('<span class="buff">' + esc(b) + '</span>'); });
    setHTML(r.extra, ex.map(function (x) { return x.charAt(0) === '<' ? x : '<span>' + x + '</span>'; }).join(''));
    // buttons
    show_(r.btns, mine);
    show_(r.ro, !mine);
    show_(r.roTag, !mine);
    if (mine) {
      var ended = G.phase === 'won' || G.phase === 'lost';
      var canMerge = u.r <= 2 && sl.n >= 3;
      setDis(r.bMerge, ended);
      setCls(r.bMerge, 'soft-off', !canMerge);
      setText(r.mergeHint, u.r >= 3 ? '합성 불가' : (canMerge ? rarity(u.r + 1).name + ' 1개' : sl.n + '/3'));
      setCls(r.bMerge, 'glow', canMerge);
      var sv = null;
      try { sv = UB.Sim && UB.Sim.sellValue ? UB.Sim.sellValue(u.id) : null; } catch (e) { sv = null; }
      sv = sv || { coins: [8, 20, 0, 0, 0][u.r], stones: [0, 0, 1, 2, 4][u.r] };
      setHTML(r.sellHint, sv.stones ? '+' + sv.stones + ico('stone', 14) : '+' + sv.coins + ico('coin', 14));
      setDis(r.bSell, ended);
      show_(r.bGift, coop());
      setDis(r.bGift, ended);
      setCls(r.btns, 'three', coop());
    }
  }

  // ═════════════════════════════════ selection ═════════════════════════════════
  // Selection follow: the unit panel stays on the unit across a move (drag) or a merge (panel button / M key). On the
  // host the sim's event arrives synchronously inside the command; on a P2P guest the board snapshot can land a few
  // frames before the event — so from the command until its event (≤ 1.5 s, or an err) the selection is protected
  // from the "slot emptied → close" checks and already follows the unit once the view shows it at its new slot.
  var follow = null;     // {kind:'move'|'merge', p, from, to, at, dest, u, t}
  function expectFollow(kind, from, to) {
    follow = null;
    var P = myP();
    if (!sel || sel.p !== ME || !P) return;
    var a = P.slots[from], b = to >= 0 ? P.slots[to] : null, dest = -1;
    if (kind === 'merge') { if (sel.slot !== from) return; }
    else if (!a || !a.u || !b) return;
    else if (sel.slot === from) dest = to;                                   // the dragged unit (also a stack pour)
    else if (sel.slot === to) dest = a.u === b.u ? to : from;                // the unit it swapped with
    else return;
    var at = P.slots[sel.slot];
    follow = { kind: kind, p: ME, from: from, to: to, at: sel.slot, dest: dest, u: at ? at.u : null, t: now() };
  }
  function followLive() { if (follow && now() - follow.t > 1500) follow = null; return follow; }
  function followDrop() { follow = null; }
  /** the selected slot is waiting for its follow event (don't close the panel if the view emptied it meanwhile) */
  function followHolds() {
    var f = followLive();
    return !!(f && sel && sel.p === f.p && (sel.slot === f.at || sel.slot === f.dest));
  }
  /** per frame: the view already shows the followed unit at its destination → move the selection there now */
  function followEarly() {
    var f = followLive();
    if (!f || f.dest < 0 || !sel || sel.p !== f.p || sel.slot !== f.at || f.dest === f.at || !G || !G.players[f.p]) return;
    var d = G.players[f.p].slots[f.dest];
    if (d && d.u && d.u === f.u) setSelection({ p: f.p, slot: f.dest }, true);
  }
  function setSelection(s, fromPanel) {
    if (s && (typeof s.p !== 'number' || typeof s.slot !== 'number')) s = null;
    var same = sel && s && sel.p === s.p && sel.slot === s.slot;
    sel = s ? { p: s.p, slot: s.slot } : null;
    try { if (UB.Render && UB.Render.setSelection) UB.Render.setSelection(sel ? { p: sel.p, slot: sel.slot } : null); } catch (e) { rep(e, 'ui.setSelection'); }
    if (!sel) {
      if (panelName === 'unit' && !fromPanel) closePanel();
      return;
    }
    if (!same) {
      P_.unit.key = '';
      if (panelName !== 'unit') openPanel('unit');
      else { refreshPanel(true); placeSheet(false); sfx('select'); var b = P_.unit.el; b.classList.remove('pn-in'); void b.offsetWidth; b.classList.add('pn-in'); }
    }
  }
  function select(s) {
    if (!inited) return;
    followDrop();                                            // the player picked something else
    if (s && G) {
      var P = G.players[s.p], sl = P && P.slots[s.slot];
      if (!sl || !sl.u) s = null;
    }
    if (s && (cur !== 'game' || over)) return;
    setSelection(s);
  }

  // ═════════════════════════════════ HUD update ═════════════════════════════════
  var MON_STOPS = [[0, [91, 227, 125]], [0.4, [255, 216, 74]], [0.7, [255, 154, 31]], [0.9, [255, 59, 92]], [1, [255, 40, 80]]];
  function monColor(f) {
    for (var i = 1; i < MON_STOPS.length; i++) {
      if (f <= MON_STOPS[i][0]) {
        var a = MON_STOPS[i - 1], b = MON_STOPS[i], t = (f - a[0]) / (b[0] - a[0]);
        return 'rgb(' + Math.round(a[1][0] + (b[1][0] - a[1][0]) * t) + ',' + Math.round(a[1][1] + (b[1][1] - a[1][1]) * t) + ',' + Math.round(a[1][2] + (b[1][2] - a[1][2]) * t) + ')';
      }
    }
    return 'rgb(255,40,80)';
  }
  function monCount(g, p) {
    try { if (UB.Sim && UB.Sim.monsterCount) return UB.Sim.monsterCount(g, p); } catch (e) { /* fallthrough */ }
    var P = g.players[p], c = 0;
    if (P) for (var i = 0; i < P.mons.length; i++) if (!P.mons[i].dead) c++;
    return c;
  }
  function update(g, myIdx, dt) {
    if (!inited || !g || !g.players) return;
    G = g; ME = myIdx | 0;
    var P = g.players[ME];
    if (!P) return;
    dt = typeof dt === 'number' && isFinite(dt) ? clamp(dt, 0, 0.25) : 0.016;
    try { updateHUD(g, P, dt); } catch (e) { rep(e, 'ui.update.hud'); }
    try { updateDock(g, P); } catch (e) { rep(e, 'ui.update.dock'); }
    try { refreshPanel(false); } catch (e) { rep(e, 'ui.update.panel'); }
    try { updatePause(g); } catch (e) { rep(e, 'ui.update.pause'); }
    try { updateCoach(g, P); } catch (e) { rep(e, 'ui.update.coach'); }
    try { checkViewport(); } catch (e) { rep(e, 'ui.update.viewport'); }
    try { sampleField(); } catch (e) { rep(e, 'ui.update.field'); }
  }
  /** rotation / window resize: an open sheet is re-placed for the new screen (side ↔ bottom ↔ top, caps, compact).
   *  Runs from update(), i.e. after main has already re-laid the renderer out for the new size in the same frame
   *  (measure() itself must not do this: reserved() calls it repeatedly). */
  var lastVK = '';
  function checkViewport() {
    var vk = window.innerWidth + 'x' + window.innerHeight;
    if (vk === lastVK) return;
    var first = !lastVK;
    lastVK = vk;
    if (!first) relayout();
  }
  function relayout() {
    baseFieldH = 0; lastFieldSample = 0;                  // the old orientation's unfocused field height is meaningless now
    if (!panelName) return;
    closeEmotes();
    if (!coop() && UB.Render && UB.Render.setFocus && UB.Render.fieldRect) {
      // measure the new unfocused field for the phone cap: snap it back for a moment — the 'ui:sheet' that
      // placeSheet emits makes main focus it into the new free area right away (animated from there)
      try {
        UB.Render.setFocus(null, true);
        var fr = UB.Render.fieldRect(ME);
        if (fr && fr.h > 0) baseFieldH = fr.h;
      } catch (e) { rep(e, 'ui.relayout'); }
    }
    placeSheet(true);
  }
  /** ~3×/s: remember the field's height while no sheet has been open for a moment (= not zoomed by a sheet) */
  function sampleField() {
    var t = now();
    if (panelName || t - lastPanelClose < 700 || t - lastFieldSample < 330 || !(UB.Render && UB.Render.fieldRect)) return;
    lastFieldSample = t;
    var fr = UB.Render.fieldRect(ME);
    if (fr && fr.h > 0) baseFieldH = fr.h;
  }
  function updateHUD(g, P, dt) {
    var W = g.wave || {}, co = g.players.length > 1;
    if (co !== coopShown) {
      coopShown = co;
      setCls(S.game.el, 'coop', co);
      measure();
    }
    var ready = g.phase === 'ready', boss = !!W.boss && !ready;
    setCls(H.wave, 'boss', boss);
    setCls(H.wave, 'ready', ready);
    setText(H.waveLbl, boss ? 'BOSS' : 'WAVE');
    setText(H.waveN, String(Math.max(1, W.n || 0)));
    setText(H.waveF, W.final ? '/' + W.final : '/∞');
    var name = ready ? '곧 시작!' : (W.name || '');
    var focus = boss && !!W.focus && !W.bossDown;           // 보스 집중: last BOSS_FOCUS_T s, every unit shoots the boss
    if (boss && W.bossDown) name = '격파!';
    else if (focus) name = '보스 집중!';
    setText(H.waveName, name);
    setCls(H.wave, 'focus', focus);
    var secs, frac;
    if (ready) { secs = Math.ceil(g.readyT || 0); frac = clamp((g.readyT || 0) / 3, 0, 1); }
    else { secs = Math.ceil(Math.max(0, W.t || 0)); frac = W.dur ? clamp(W.t / W.dur, 0, 1) : 0; }
    setText(H.waveSec, boss ? String(secs) : secs + '초');
    setCls(H.wave, 'urgent', boss && !W.bossDown && secs <= 10);
    setStyle(H.waveBar, 'transform', 'scaleX(' + (Math.round(frac * 400) / 400) + ')');
    // speed
    var sp = g.speed || 1, ended = g.phase === 'won' || g.phase === 'lost';
    setDis(H.pauseBtn, ended); setDis(H.speed, ended);      // nothing to pause / speed up once the game is over
    setText(H.speedTxt, sp + 'x');
    setCls(H.speed, 's1', sp === 1); setCls(H.speed, 's2', sp === 2); setCls(H.speed, 's3', sp === 3);
    // monsters
    var mc = monCount(g, ME), lim = (D().BAL && D().BAL.MONSTER_LIMIT) || 100, f = clamp(mc / lim, 0, 1);
    if (H.mon._mc !== mc) {
      H.mon._mc = mc;
      setText(H.monTxt, String(mc));
      setStyle(H.monBar, 'transform', 'scaleX(' + f.toFixed(3) + ')');
      setVar(H.mon, '--mc', monColor(f));
    }
    setCls(H.mon, 'warn', mc >= 70 && mc < 90);
    setCls(H.mon, 'danger', mc >= 90);
    // resources
    tickCounter(counters.coins, P.coins | 0, dt);
    tickCounter(counters.stones, P.stones | 0, dt);
    // the partner's name / ping / monster gauge live on the renderer's plate above the partner field
  }
  function updateDock(g, P) {
    var ended = g.phase === 'won' || g.phase === 'lost';
    var room = summonRoomOf(g, P), cost = P.summonCost | 0;
    var noRoom = !(room.chance > 0), full = room.empty === 0;
    var can = !ended && !g.paused && P.coins >= cost && !noRoom;
    setText(H.sumCost, fmtNum(cost));
    setText(H.sumLabel, noRoom ? '자리 없음' : '소환');
    // full board: the hint says what can still happen (stack onto a partial stack / the kept roll / nothing)
    var hint = '', pu = room.pending ? unitDef(room.pending) : null;
    if (pu) hint = noRoom ? pu.name : pu.name + ' 대기';         // label "자리 없음" + the kept unit's name
    else if (full && !noRoom) hint = '겹치기 ' + stackPct(room.chance) + '%';
    else if (noRoom) hint = sumBtnW && sumBtnW < 92 ? '합성·판매!' : '합성·판매 필요';   // co-op 360 px: an 83 px button
    setText(H.sumHint, hint);
    setCls(H.summon, 'hinted', !!hint);
    setCls(H.summon, 'off', !can);
    setCls(H.summon, 'full', full);
    setCls(H.summon, 'noroom', noRoom);
    setCls(H.summon, 'poor', P.coins < cost);
    setAttr(H.summon, 'aria-label', noRoom ? '소환 · 자리 없음' : '소환 · ' + cost + '코인' + (hint ? ' · ' + hint : ''));
    setDis(H.dkGamble, ended);
    setCls(H.dkGamble, 'dim', P.stones < 1);
    setText(H.gbBadge, P.stones > 0 ? String(P.stones > 99 ? '99+' : P.stones) : '');
    setCls(H.gbBadge, 'on', P.stones >= 1);
    // upgrade affordable?
    var upOk = false;
    if (UB.Sim && UB.Sim.upgradeInfo) {
      for (var i = 0; i < UPS.length && !upOk; i++) {
        var inf = UB.Sim.upgradeInfo(g, ME, UPS[i].k);
        if (inf && inf.lvl < inf.max && (inf.currency === 'stones' ? P.stones : P.coins) >= inf.cost) upOk = true;
      }
    }
    setDis(H.dkUpgrade, ended);
    setCls(H.dkUpgrade, 'dim', !upOk);
    // myth
    var nMyth = 0;
    try { nMyth = UB.Sim && UB.Sim.craftable ? UB.Sim.craftable(g, ME).length : 0; } catch (e) { nMyth = 0; }
    setCls(H.dkMyth, 'ready', nMyth > 0 && !ended);
    setText(H.mythBadge, nMyth ? String(nMyth) : '');
    setCls(H.mythBadge, 'on', nMyth > 0);
    setDis(H.dkMyth, ended);
    // hunt ring
    var A = P.hunt && P.hunt.active, ring = 0, lbl = '사냥', anyReady = false, HU = D().HUNTS || [];
    if (A) {
      ring = clamp(A.t / ((D().BAL && D().BAL.HUNT_TIME) || 30), 0, 1);
      lbl = Math.ceil(A.t) + '초';
    } else {
      var best = 0;
      for (var k = 0; k < 3; k++) {
        var cd = P.hunt ? P.hunt.cd[k] : 0, mx = (HU[k] && HU[k].cd) || 60;
        if (cd <= 0) anyReady = true;
        best = Math.max(best, cd <= 0 ? 1 : 1 - cd / mx);
      }
      ring = best;
    }
    if (g.phase === 'ready') anyReady = false;
    setVar(H.huntRing, '--p', (Math.round(ring * 100) / 100).toString());
    setCls(H.dkHunt, 'active-hunt', !!A);
    setCls(H.dkHunt, 'ready', anyReady && !A);
    setCls(H.huntBadge, 'on', anyReady && !A);
    setText(H.huntLbl, lbl);
    setDis(H.dkHunt, ended);
    setCls(H.dkEmote, 'hide', !(g.players.length > 1));
    setDis(H.dkEmote, ended);
    // selection validity (a pending move / merge follow keeps it while its event is on the way)
    followEarly();
    if (sel && G.players[sel.p]) {
      var ss = G.players[sel.p].slots[sel.slot];
      if ((!ss || !ss.u) && !followHolds()) setSelection(null);
    }
  }
  /** "겹치기 N%": never 100 % unless certain (a miss keeps a sticky roll), never "1 %" for a 0.2 % chance */
  function stackPct(ch) {
    if (ch >= 1) return '100';
    var pc = ch * 100;
    return pc >= 99 ? '99' : (pc < 1 ? '<1' : String(Math.round(pc)));
  }
  /** live online co-op: the game can't stop, ⏸ opens a menu only (a takeover game — guest replaced by the bot — pauses like solo) */
  function p2pLive(g) { return !!g && g.mode === 'p2p' && !g.offline; }
  function updatePause(g) {
    var p2p = p2pLive(g);
    if (!p2p) pauseMenuP2P = false;
    var showIt = !!g.paused || (p2p && pauseMenuP2P);
    if (g.phase === 'won' || g.phase === 'lost') showIt = false;
    if (over) showIt = false;
    if (H.pause._on !== showIt) {
      H.pause._on = showIt;
      show_(H.pause, showIt);
      if (showIt) {
        closePanel(true); closeEmotes();
        var DF = D().DIFFICULTY || {};
        setText(H.pzTitle, p2p ? '메뉴' : '일시정지');
        setHTML(H.pzSub, 'WAVE ' + Math.max(1, (g.wave && g.wave.n) || 1) + ' · ' + esc((DF[g.diff] && DF[g.diff].name) || '') +
          (p2p ? '<span class="ov-note">온라인 협동 중에는 게임이 멈추지 않아요</span>' : ''));
        setHTML(H.pzResume, ico('play', 26) + '<span>' + (p2p ? '돌아가기' : '계속하기') + '</span>');
        show_(H.pzRestart, g.mode !== 'p2p');
        var c = H.pause.querySelector('.ov-card'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
      }
    }
  }
  var pauseMenuP2P = false;
  function requestPause(v) {
    if (!G) return;
    if (modalOpen()) return;                                 // P / ⏸ under the quit / restart confirm: the dialog answers first
    if (G.phase === 'won' || G.phase === 'lost') return;     // the 1.3 s between the end and the result screen
    if (p2pLive(G)) { pauseMenuP2P = !!v; sfx(v ? 'open' : 'close'); updatePause(G); return; }
    action('pause', { v: !!v });
  }

  /** P2P game whose partner field is played by the AI now (the friend disconnected) */
  function botStandIn() { return !!(netInfo.ai && G && G.mode === 'p2p'); }
  function setNet(o) {
    if (!o || typeof o !== 'object') return;
    if ('rtt' in o) netInfo.rtt = o.rtt;
    if ('unstable' in o) netInfo.unstable = !!o.unstable;
    if ('ai' in o) netInfo.ai = !!o.ai;
  }

  // ═════════════════════════════════ emotes ═════════════════════════════════
  function toggleEmotes() {
    var open = H.emotes.classList.contains('hide');
    if (open) { closePanel(true); show_(H.emotes, true); sfx('open'); var c = H.emotes.firstChild; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    else closeEmotes(true);
  }
  function closeEmotes(snd) { if (H && !H.emotes.classList.contains('hide')) { show_(H.emotes, false); if (snd) sfx('close'); } }

  // ═════════════════════════════ first-play coach marks ═════════════════════════════
  // One short tip at a time, pointing at the real button / slot. Never blocks input (pointer-events: none except
  // the ✕), auto-dismissed by the action it teaches (or a timeout), each shown once per save (UB.Save.data.tut).
  var TIPS = {
    summon: { txt: '소환을 눌러 영웅을 뽑아요!', sub: '코인으로 몇 번이든 뽑을 수 있어요', pri: 6, ttl: 0 },
    merge: { txt: '같은 영웅 3개 → 합성!', sub: '반짝이는 칸을 눌러 합성해요', pri: 5, ttl: 22 },
    myth: { txt: '신화를 만들 수 있어요!', sub: '신화 버튼에서 조합해요', pri: 4, ttl: 18 },
    boss: { txt: '보스는 시간 안에 잡아야 해요!', sub: '타이머가 0이 되면 패배 · 마지막 15초엔 보스 집중!', pri: 3, ttl: 7 },
    gamble: { txt: '행운석이 생겼어요!', sub: '도박으로 영웅·전설·신화에 도전해요', pri: 2, ttl: 12 },
    speed: { txt: '답답하면 배속!', sub: '눌러서 2배·3배로 빨리 감아요', pri: 1, ttl: 8 }
  };
  var coach = { k: null, t0: 0, slot: -1, key: '', want: {}, lastCheck: 0, xCount: 0, boxRect: '' };
  function allTipsSeen() { for (var i = 0; i < TUT_KEYS.length; i++) if (!Save.tipSeen(TUT_KEYS[i])) return false; return true; }
  function tipsOn() { return !!(Save.data.settings && Save.data.settings.tips !== false); }
  function coachWant(k, slot) {
    if (!tipsOn() || Save.tipSeen(k) || coach.k === k) return;
    coach.want[k] = { at: now(), slot: slot };
  }
  function coachDone(k, keepHidden) {
    delete coach.want[k];
    Save.markTip(k);
    if (coach.k === k) { coach.k = null; coach.key = ''; if (!keepHidden) hideCoach(); }
  }
  function hideCoach() { if (H) { show_(H.coach, false); coach.key = ''; } }
  function coachReset() { coach.k = null; coach.want = {}; coach.key = ''; coach.xCount = 0; hideCoach(); }
  /** per-frame (≈ 6 Hz): fire triggers from the game state, pick the top tip, place it next to its target */
  function updateCoach(g, P) {
    if (!H) return;
    var t = now();
    if (t - coach.lastCheck < 160) return;
    if (!coach.k && allTipsSeen()) { if (coach.key) hideCoach(); coach.lastCheck = t; return; }
    coach.lastCheck = t;
    if (!tipsOn() || cur !== 'game' || over || g.phase === 'won' || g.phase === 'lost' || g.paused || (H.pause && H.pause._on)) { hideCoach(); return; }
    // big moments first: a tip waits while a centre banner (countdown, boss, legend, myth, …) is up
    var bigBanner = !!(banner.cur && banner.cur.pri >= 4 && banner.cur.kind !== 'countdown');
    if (bigBanner) coach.hold = t + 450;              // no flicker between back-to-back banners
    else if (coach.hold && t < coach.hold) bigBanner = true;
    // state triggers
    var units = 0, tri = -1, s;
    for (s = 0; s < P.slots.length; s++) {
      var sl = P.slots[s];
      if (!sl.u) continue;
      units++;
      var ud = unitDef(sl.u);
      if (tri < 0 && sl.n >= 3 && ud && ud.r <= 2) tri = s;
    }
    if (!units && !Save.tipSeen('summon')) coachWant('summon');
    if (units && !Save.tipSeen('summon') && coach.k !== 'summon') Save.markTip('summon');
    if (tri >= 0) { if (!Save.tipSeen('merge')) { if (coach.k === 'merge') coach.slot = tri; else coachWant('merge', tri); } }
    else if (coach.k === 'merge') { coach.k = null; hideCoach(); coachWant('merge'); }
    var nMyth = 0;
    try { nMyth = UB.Sim && UB.Sim.craftable ? UB.Sim.craftable(g, ME).length : 0; } catch (e) { nMyth = 0; }
    if (nMyth) coachWant('myth');
    if (P.stones >= 1 && g.phase === 'playing') coachWant('gamble');
    if (g.wave && g.wave.n >= 3 && (g.speed || 1) === 1 && g.phase === 'playing' && !g.wave.boss) coachWant('speed');
    // drop stale wants (merge no longer possible, …)
    if (coach.want.merge && tri < 0) delete coach.want.merge;
    if (coach.want.myth && !nMyth) delete coach.want.myth;
    if (coach.want.boss && now() - coach.want.boss.at > 9000) delete coach.want.boss;
    // current tip expiry
    if (coach.k) {
      var T = TIPS[coach.k];
      if (T.ttl && t - coach.t0 > T.ttl * 1000) { coachDone(coach.k); }
    }
    if (!coach.k) {
      var best = null;
      Object.keys(coach.want).forEach(function (k) { if (!best || TIPS[k].pri > TIPS[best].pri) best = k; });
      if (best) {
        coach.k = best; coach.t0 = t; coach.slot = coach.want[best].slot != null ? coach.want[best].slot : coach.slot;
        if (best === 'merge' && tri >= 0) coach.slot = tri;
        delete coach.want[best];
        coach.key = '';
      }
    }
    if (coach.k && !bigBanner) placeCoach(g, P); else hideCoach();
  }
  function coachTarget(g, P) {
    var k = coach.k, el = null, rect = null, txt = TIPS[k].txt, sub = TIPS[k].sub;
    if (k === 'summon') el = H.summon;
    else if (k === 'merge') {
      if (panelName === 'unit' && sel && sel.p === ME && sel.slot === coach.slot && P_.unit.r.bMerge && !P_.unit.r.bMerge.disabled && !P_.unit.r.bMerge.classList.contains('soft-off')) {
        el = P_.unit.r.bMerge; sub = '합성 버튼을 눌러요 → 다음 등급 영웅!';
      } else {
        try { rect = UB.Render && UB.Render.slotRect ? UB.Render.slotRect(ME, coach.slot) : null; } catch (e) { rect = null; }
      }
    } else if (k === 'myth') {
      if (panelName === 'myth') {
        var b = P_.myth.el.querySelector('.my-row.ok .my-btn');
        if (b) { el = b; sub = '조합을 눌러 신화를 불러요!'; }
      } else el = H.dkMyth;
    } else if (k === 'gamble') el = H.dkGamble;
    else if (k === 'boss') el = H.wave;
    else if (k === 'speed') el = H.speed;
    if (el) { var r = el.getBoundingClientRect(); rect = { x: r.left, y: r.top, w: r.width, h: r.height }; }
    return rect && rect.w > 0 && rect.h > 0 ? { r: rect, txt: txt, sub: sub, dom: !!el, dockBtn: !!el && H.dock.contains(el), inSheet: !!el && H.sheet.contains(el) } : null;
  }
  function overlapArea(a, b) {
    return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  }
  /** no free band beside the board (tall upright board on a phone): the bubble goes over the board at the height that
   *  hides the fewest units — never the slot it points at, never under the HUD. Returns the bubble's top y. */
  function coachInBoardY(P, x, bw, bh, y0, y1, R) {
    var slots = [], s, best = y0, bestScore = Infinity;
    for (s = 0; s < P.slots.length; s++) {
      var sr = null;
      try { sr = UB.Render.slotRect(ME, s); } catch (e) { sr = null; }
      // the target slot keeps a 6 px moat: the bubble's height is rounded (offsetHeight), its y is rounded and its
      // spring-in overshoots ~2 % — none of that may let its edge touch the slot it points at
      if (sr && s === coach.slot) sr = { x: sr.x - 6, y: sr.y - 6, w: sr.w + 12, h: sr.h + 12 };
      if (sr) slots.push({ r: sr, w: s === coach.slot ? 60 : (P.slots[s].u ? 1 : 0.15) });
    }
    var ty = R.y + R.h / 2;
    for (var y = y0; y <= Math.max(y0, y1); y += 4) {
      var b = { x: x, y: y, w: bw, h: bh }, score = 0;
      for (s = 0; s < slots.length; s++) score += overlapArea(b, slots[s].r) * slots[s].w;
      score += Math.abs(y + bh / 2 - ty) * 0.6;          // prefer close to the target
      if (score < bestScore) { bestScore = score; best = y; }
    }
    return best;
  }
  function placeCoach(g, P) {
    var T = coachTarget(g, P);
    // a dock tip waits while a sheet or the emote picker is open (its bubble would sit on them); tips inside the
    // sheet still show
    var emoOpen = !H.emotes.classList.contains('hide');
    if (!T || ((panelName || emoOpen) && T.dockBtn)) { hideCoach(); return; }
    var vw = window.innerWidth, vh = window.innerHeight, R = T.r;
    var inHud = T.dom && R.y < reservedCache.top;
    if (inHud && panelName && H.sheet._mode === 'top') { hideCoach(); return; }
    var sideCard = T.inSheet && (H.sheet._mode === 'right' || H.sheet._mode === 'left');
    var key = coach.k + '|' + T.sub + '|' + Math.round(R.x) + ',' + Math.round(R.y) + ',' + Math.round(R.w) + ',' + Math.round(R.h) + '|' + vw + 'x' + vh +
      '|' + (panelName || '') + (H.sheet._mode || '') + (emoOpen ? '|emo' : '');
    if (key === coach.key) return;
    var first = !coach.key || coach.key.split('|')[0] !== coach.k;
    coach.key = key;
    setText(H.coTxt, T.txt); setText(H.coSub, T.sub);
    show_(H.coach, true);
    var pad = T.dom ? 5 : 2;
    setStyle(H.coRing, 'transform', 'translate(' + Math.round(R.x - pad) + 'px,' + Math.round(R.y - pad) + 'px)');
    setStyle(H.coRing, 'width', Math.round(R.w + pad * 2) + 'px');
    setStyle(H.coRing, 'height', Math.round(R.h + pad * 2) + 'px');
    setCls(H.coRing, 'slot', !T.dom);
    // bubble: next to a DOM target (above / below / left of it in the side dock, beside a side card); for a slot it
    // stays OFF the field (above or below the island, in the side margin, over the partner field) — on boards that
    // leave no such band it sits over the board where it hides the fewest units, never over the target slot
    var bw = Math.min(300, vw - 24), gap = 14, x, y, side, narrow = false;
    var inDock = dockSide && R.x > vw - dockSide - 4;
    var f = null, sr0 = sideCard ? H.sheet.getBoundingClientRect() : null;
    if (!T.dom) { try { f = UB.Render && UB.Render.fieldRect ? UB.Render.fieldRect(ME) : null; } catch (e) { f = null; } }
    var free0 = reservedCache.top + 2, free1 = vh - reservedCache.bottom - 2;
    if (panelName && H.sheet._mode === 'bottom') free1 = Math.min(free1, H.sheet.getBoundingClientRect().top - 4);
    if (panelName && H.sheet._mode === 'top') free0 = Math.max(free0, H.sheet.getBoundingClientRect().bottom + 4);
    if (emoOpen) free1 = Math.min(free1, H.emotes.getBoundingClientRect().top - 4);
    var fy0 = 0, fy1 = 0, fx0 = 0;
    if (f) { fy0 = f.y - 18 * f.scale; fy1 = f.y + f.h + 50 * f.scale; fx0 = f.x - 16 * f.scale; }
    var boxed = f && fy0 - gap - 72 < free0 && fy1 + gap + 72 > free1;   // no band above / below the island
    if (inDock) { bw = Math.min(250, R.x - 24); narrow = bw < 230; }
    else if (sideCard) {
      var room = H.sheet._mode === 'right' ? sr0.left - gap - 10 : vw - sr0.right - gap - 10;
      bw = Math.max(150, Math.min(260, room)); narrow = bw < 230;
    }
    else if (boxed && fx0 - 16 >= 150) { bw = Math.min(260, fx0 - 16); narrow = bw < 230; }
    else if (boxed) { bw = Math.min(270, vw - 24); narrow = true; }                 // over the board: keep it small
    setCls(H.coBub, 'narrow', narrow);
    setStyle(H.coBub, 'width', bw + 'px');
    var bh = H.coBub.offsetHeight || 64;
    if (inDock) { side = 'left'; x = R.x - gap - bw; y = R.y + R.h / 2 - bh / 2; }
    else if (inHud) { side = 'down'; x = R.x + R.w / 2 - bw / 2; y = Math.max(R.y + R.h + gap, reservedCache.top + 10); }   // below the whole HUD: never hides the monster / coin pills
    else if (sideCard) {
      // a button inside a side card: the bubble sits beside the card (never over the card's own stats / rows)
      if (H.sheet._mode === 'right') { side = 'left'; x = sr0.left - gap - bw; } else { side = 'right'; x = sr0.right + gap; }
      y = R.y + R.h / 2 - bh / 2;
    }
    else if (f) {
      x = R.x + R.w / 2 - bw / 2;
      var pf = null;
      if (coop()) { try { pf = UB.Render.fieldRect(ME === 0 ? 1 : 0); } catch (e) { pf = null; } }
      if (fy0 - gap - bh >= free0) { side = 'up'; y = fy0 - gap - bh; }
      else if (fy1 + gap + bh <= free1) { side = 'down'; y = fy1 + gap; }
      else if (fx0 - 10 - bw >= 6) { side = 'left'; x = fx0 - 10 - bw; y = R.y + R.h / 2 - bh / 2; }
      else if (pf && pf.x > f.x + f.w * 0.5 && !panelName) { side = 'right'; x = f.x + f.w + 6; y = R.y + R.h / 2 - bh / 2; }   // over the partner's field
      else if (panelName) { show_(H.coach, false); return; }   // no spot that hides neither the board nor the sheet: wait (key kept → no churn)
      else {
        x = clamp(x, 10, vw - 10 - bw);
        y = coachInBoardY(P, x, bw, bh, free0, free1 - bh, R);
        side = y + bh / 2 < R.y + R.h / 2 ? 'up' : 'down';
      }
    }
    else if (R.y - gap - bh > reservedCache.top - 40 && R.y - gap - bh > 8) { side = 'up'; y = R.y - gap - bh; x = R.x + R.w / 2 - bw / 2; }
    else { side = 'down'; y = R.y + R.h + gap; x = R.x + R.w / 2 - bw / 2; }
    x = clamp(x, 10, vw - 10 - bw);
    // a slot tip stays in the free band (never under the HUD pills or the dock); DOM tips just stay on screen
    if (!T.dom) y = clamp(y, free0, Math.max(free0, free1 - bh));
    else y = clamp(y, inHud || T.inSheet ? 6 : Math.min(free0, R.y), vh - bh - 6);
    var ax = side === 'left' || side === 'right' ? clamp(R.y + R.h / 2 - y, 18, bh - 18) : clamp(R.x + R.w / 2 - x, 22, bw - 22);
    setStyle(H.coBub, 'transform', 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)');
    setVar(H.coBub, '--ax', Math.round(ax) + 'px');
    setAttr(H.coBub, 'data-side', side);
    if (first) {
      H.coBub.classList.remove('in'); void H.coBub.offsetWidth; H.coBub.classList.add('in');
      sfx('select');
    }
  }
  function coachX() {
    var k = coach.k;
    if (!k) return;
    coachDone(k);
    sfx('close');
    if (++coach.xCount === 1) toast('팁을 닫았어요 · 설정에서 초보 도움말을 끌 수 있어요', 'info', { dur: 2600 });
  }
  /** sim events that complete (or trigger) a tip */
  function coachEvent(ev) {
    if (!tipsOn()) return;
    var mine = ev.p === ME;
    if (ev.t === 'summon' && mine) coachDone('summon');
    else if (ev.t === 'merge' && mine) coachDone('merge');
    else if (ev.t === 'myth' && mine) coachDone('myth');
    else if (ev.t === 'gamble' && mine) coachDone('gamble');
    else if (ev.t === 'speed') coachDone('speed');
    else if (ev.t === 'wave' && ev.boss && !Save.tipSeen('boss')) {
      setTimeout(function () { if (cur === 'game') { coachWant('boss'); coach.lastCheck = 0; } }, 2300);   // after the BOSS banner
    } else if (ev.t === 'end') coachReset();
  }

  // ═════════════════════════════════ banners ═════════════════════════════════
  var BANNER_PRI = { countdown: 6, wave: 2, bossWave: 6, bossWarn: 8, legend: 7, myth: 10, 'myth-gamble': 9, 'myth-summon': 9,
                     double: 6, fail: 5, timestop: 4, bossKill: 7, trap: 5, info: 3, bossFocus: 8 };
  var BANNER_DUR = { countdown: 850, wave: 1500, bossWave: 2200, bossWarn: 2600, legend: 2100, myth: 2900, 'myth-gamble': 2600,
                     'myth-summon': 2700, double: 1700, fail: 1400, timestop: 1100, bossKill: 2000, trap: 1800, info: 1600, bossFocus: 1900 };
  var BANNER_MAX_WAIT = 4000;   // a queued banner older than this is dropped, whatever its priority
  /** how long a banner stays: real-time ms, except the boss WARNING, which must end when the boss wave starts —
   *  BOSS_WARN is sim time, so at 2x / 3x it is shorter */
  function bannerDur(b) {
    var ms = BANNER_DUR[b.kind] || 1500;
    if (b.kind === 'bossWarn') {
      var w = ((D().BAL && D().BAL.BOSS_WARN) || 3) * 1000 / ((G && G.speed) || 1);
      ms = Math.max(700, Math.min(ms, w - 150));
    }
    return ms;
  }
  /** is a (queued) banner still about the current game moment? */
  function bannerStale(b) {
    if (now() - b.at > BANNER_MAX_WAIT) return true;
    var W = G && G.wave;
    if (!W) return false;
    if (b.kind === 'bossWarn') return W.n + 1 !== b.d.n || !!W.boss;
    if (b.kind === 'bossWave') return W.n !== b.d.n || !!W.bossDown;
    if (b.kind === 'wave') return W.n !== b.d.n;
    if (b.kind === 'bossFocus') return W.n !== b.d.n || !!W.bossDown;
    return false;
  }
  function showBanner(kind, d) {
    if (!H || cur !== 'game') return;
    d = d || {};
    var b = { kind: kind, d: d, pri: BANNER_PRI[kind] || 3, at: now() };
    var c = banner.cur;
    // a higher-priority banner (or an equal one that has only just appeared) keeps the stage; this one waits
    var cRun = c ? (now() - c.at) / bannerDur(c) : 1;
    if (c && ((c.pri > b.pri && cRun < 0.75) || (c.pri === b.pri && cRun < 0.4))) {
      if (kind === 'wave') { banner.q = banner.q.filter(function (x) { return x.kind !== 'wave'; }); }
      banner.q.push(b);
      if (banner.q.length > 4) banner.q.shift();
      return;
    }
    renderBanner(b);
  }
  /** drop queued banners of these kinds (they would only play late) */
  function pruneBanners(kinds) { banner.q = banner.q.filter(function (x) { return kinds.indexOf(x.kind) < 0; }); }
  function renderBanner(b) {
    var c = banner.cur;
    if (c) { killBanner(c); }
    banner.cur = b;
    var d = b.d, html = '', cls = 'bn bn-' + b.kind;
    var u = d.u ? unitDef(d.u) : null;
    switch (b.kind) {
      case 'countdown':
        html = '<b class="bn-count' + (d.n === 0 ? ' go' : '') + '">' + (d.n === 0 ? 'GO!' : d.n) + '</b>'; break;
      case 'wave':
        html = '<div class="bn-band"><span class="bn-small">WAVE</span><b class="bn-big">' + d.n + '</b>' + (d.name ? '<span class="bn-sub">' + esc(d.name) + '</span>' : '') + '</div>'; break;
      case 'bossWave':
      case 'bossWarn':
        var bt = d.type, bm = monDef(bt);
        html = '<div class="bn-stripes top"></div><div class="bn-boss">' + (bt ? '<span class="bn-mpor">' + mpor(bt, 84) + '</span>' : '') +
          '<div class="bn-bt"><span class="bn-warn">' + SVG.warn + '<b>' + (b.kind === 'bossWarn' ? 'WARNING' : 'BOSS') + '</b>' + SVG.warn + '</span>' +
          '<b class="bn-big">' + esc(bm ? bm.name : '보스') + '</b><span class="bn-sub">' + (b.kind === 'bossWarn' ? '보스가 곧 나타나요! · WAVE ' + d.n : '제한 시간 안에 처치하세요!') + '</span></div></div>' +
          '<div class="bn-stripes bot"></div>'; break;
      case 'legend':
        html = '<div class="bn-rays"></div><div class="bn-card r3">' + (u ? '<span class="bn-por">' + por(d.u, 96) + '</span>' : '') +
          '<div class="bn-tline gold">' + SVG.spark + '<b class="bn-title gold">' + esc(d.title || '전설 소환!') + '</b>' + SVG.spark + '</div><span class="bn-name">' + esc(u ? u.name : '') + '</span></div>'; break;
      case 'myth':
      case 'myth-gamble':
      case 'myth-summon':
        html = '<div class="bn-rays rainbow"></div><div class="bn-card r4">' + (u ? '<span class="bn-por big">' + por(d.u, 128) + '</span>' : '') +
          '<div class="bn-tline rb">' + SVG.spark + '<b class="bn-title rainbow" data-t="' + esc(d.title || '신화 강림') + '">' + esc(d.title || '신화 강림') + '</b>' + SVG.spark + '</div><span class="bn-name">' + esc(u ? u.name : '') + '</span>' +
          (u && b.kind === 'myth' ? '<span class="bn-role">' + esc(u.role) + '</span>' : '') + '</div>'; break;
      case 'double':
        html = '<div class="bn-pop"><span class="bn-clover">' + SVG.clover + '</span><b class="bn-title lucky">럭키 더블!</b><span class="bn-sub">한 번에 두 마리 소환!</span></div>'; break;
      case 'fail':
        html = '<div class="bn-pop"><b class="bn-title fail">꽝!</b><span class="bn-sub">' + esc(d.sub || '다음엔 될 거예요… 아마도') + '</span></div>'; break;
      case 'trap':
        html = '<div class="bn-pop"><b class="bn-title fail">꽝!</b><span class="bn-sub">몬스터 ' + (d.v || 5) + '마리 추가!</span></div>'; break;
      case 'timestop':
        html = '<div class="bn-ts">' + ico('clock', 54) + '<b class="bn-title ts">TIME STOP</b></div>'; break;
      case 'bossFocus':
        html = '<div class="bn-focus"><span class="bn-aim">' + SVG.aim + '</span><div class="bn-ft"><b class="bn-title focus">보스 집중!</b>' +
          '<span class="bn-sub">' + (d.v ? '마지막 ' + d.v + '초 · ' : '') + '모든 영웅이 보스를 노려요</span></div></div>'; break;
      case 'bossKill':
        html = '<div class="bn-pop">' + ico('crown', 64) + '<b class="bn-title gold">보스 격파!</b>' + (d.g ? '<span class="bn-sub">' + ico('coin', 20) + '+' + fmtNum(d.g) + '</span>' : '') + '</div>'; break;
      default:
        html = '<div class="bn-pop"><b class="bn-title">' + esc(d.text || '') + '</b></div>';
    }
    var el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    H.banners.appendChild(el);
    b.el = el;
    if (b.kind === 'legend' || b.kind.indexOf('myth') === 0 || b.kind === 'double') sparkBurst(el, b.kind === 'legend' ? '#ffd84a' : (b.kind === 'double' ? '#7dff9a' : '#ff8ad8'), 14);
    b.timer = setTimeout(function () { endBanner(b); }, bannerDur(b));
  }
  function killBanner(b) {
    clearTimeout(b.timer);
    var el = b.el;
    if (!el) return;
    el.classList.add('out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    if (banner.cur === b) banner.cur = null;
  }
  function endBanner(b) {
    killBanner(b);
    if (banner.cur) return;
    while (banner.q.length) {
      var n = banner.q.shift();
      // stale ones (the boss is already dead, the wave has moved on, waited > 4 s) never play late
      if (bannerStale(n)) continue;
      if (now() - n.at < 2600 || n.pri >= 7) { renderBanner(n); return; }
    }
  }
  function clearBanners() {
    if (banner.cur) killBanner(banner.cur);
    banner.q = [];
    if (H) H.banners.innerHTML = '';
  }
  function sparkBurst(host, color, n) {
    if (!host || reducedMotion()) return;
    n = n || 10;
    var layer = document.createElement('div');
    layer.className = 'sparks';
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.4, dist = 60 + Math.random() * 70;
      s.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(0) + 'px');
      s.style.setProperty('--dy', (Math.sin(a) * dist * 0.7).toFixed(0) + 'px');
      s.style.setProperty('--sc', (0.5 + Math.random() * 0.8).toFixed(2));
      s.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      s.style.color = i % 3 === 0 ? '#ffffff' : color;
      s.innerHTML = SVG.spark;
      layer.appendChild(s);
    }
    host.appendChild(layer);
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1300);
  }

  // ═════════════════════════════════ toasts ═════════════════════════════════
  var TOAST_ICON = { err: SVG.bang, warn: SVG.warn };
  function toast(msg, kind, opts) {
    if (!inited || !msg) return;
    kind = kind || 'info'; opts = opts || {};
    var host = H.toasts;
    if (cur !== 'game' || over) host = ensureMenuToasts();
    var last = host.lastElementChild;
    if (last && last._msg === msg && !last.classList.contains('out')) {
      last._n = (last._n || 1) + 1;
      var cnt = last.querySelector('.t-n');
      if (cnt) cnt.textContent = '×' + last._n;
      clearTimeout(last._timer);
      last._timer = setTimeout(function () { dropToast(last); }, kind === 'err' ? 1800 : 2300);
      last.classList.remove('bump'); void last.offsetWidth; last.classList.add('bump');
      return;
    }
    var el = document.createElement('div');
    el.className = 'toast t-' + kind;
    var iconHtml = opts.por ? por(opts.por, 30, 't-por') : (opts.icon ? ico(opts.icon, 24) : (TOAST_ICON[kind] || ''));
    el.innerHTML = (iconHtml ? '<span class="t-ico">' + iconHtml + '</span>' : '') + '<span class="t-msg">' + esc(msg) + '</span><b class="t-n"></b>';
    el._msg = msg;
    host.appendChild(el);
    // INTEGRATION fix: count only live toasts — a toast already fading out stays in the DOM for 120 ms, so the old
    // `while (children > 3) drop(first)` spun forever when > 3 toasts arrived within that window (page freeze).
    var live = [];
    for (var ci = 0; ci < host.children.length; ci++) if (!host.children[ci]._gone) live.push(host.children[ci]);
    // portrait phones keep 2 (slim) toasts: the stack sits on the board's top edge and a third covered the first slot
    // row; the oldest non-error toast goes first (an error explains what the player just tried)
    var maxLive = host === H.toasts && window.innerWidth <= 520 && window.innerHeight > window.innerWidth ? 2 : 3;
    while (live.length > maxLive) {
      var di = 0;
      for (var dj = 0; dj < live.length - 1; dj++) if (!live[dj].classList.contains('t-err')) { di = dj; break; }
      dropToast(live.splice(di, 1)[0], true);
    }
    el._timer = setTimeout(function () { dropToast(el); }, opts.dur || (kind === 'err' ? 1800 : 2300));
  }
  function dropToast(el, fast) {
    if (!el || el._gone) return;
    el._gone = true;
    clearTimeout(el._timer);
    el.classList.add('out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, fast ? 120 : 260);
  }
  var menuToasts = null;
  function ensureMenuToasts() {
    if (!menuToasts) { menuToasts = document.createElement('div'); menuToasts.className = 'toasts menu-toasts'; root.appendChild(menuToasts); }
    return menuToasts;
  }

  // ═════════════════════════════════ events ═════════════════════════════════
  function onEvent(ev, myIdx) {
    if (!inited || !ev || typeof ev !== 'object') return;
    if (typeof myIdx === 'number') ME = myIdx;
    try { handleEvent(ev); } catch (e) { rep(e, 'ui.onEvent:' + ev.t); }
  }
  function handleEvent(ev) {
    var mine = ev.p === ME, u;
    try { coachEvent(ev); } catch (e) { rep(e, 'ui.coach'); }
    switch (ev.t) {
      case 'ready':
        if (cur === 'game') showBanner('countdown', { n: ev.n });
        if (ev.n === 3) warmImages();
        break;
      case 'wave':
        pruneBanners(['wave', 'bossWarn']);                  // an older wave's banner never plays after this one
        if (ev.boss) {
          var bt = G && G.wave && G.wave.bossType ? G.wave.bossType : bossType(ev.n);
          // the boss is here: its WARNING (still up at 2x / 3x, or queued) gives way at once
          if (banner.cur && banner.cur.kind === 'bossWarn') renderBanner({ kind: 'bossWave', d: { n: ev.n, type: bt }, pri: BANNER_PRI.bossWave, at: now() });
          else showBanner('bossWave', { n: ev.n, type: bt });
        } else showBanner('wave', { n: ev.n, name: G && G.wave && G.wave.n === ev.n ? G.wave.name : '' });
        break;
      case 'bossWarn':
        showBanner('bossWarn', { n: ev.n, type: bossType(ev.n) });
        break;
      case 'bossFocus':
        showBanner('bossFocus', { n: ev.n, v: ev.v });
        if (H) anim(H.wave, [{ transform: 'scale(1.12)' }, { transform: 'scale(.97)', offset: 0.55 }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
        break;
      case 'spawn':
        if (mine && ev.mt) Save.discoverMonster(ev.mt);
        break;
      case 'summon':
        if (!mine) break;
        Save.discover(ev.u);
        u = unitDef(ev.u);
        if (boxSummon) { clearTimeout(boxSummon); boxSummon = 0; toast('행운 상자 무료 소환! ' + (u ? u.name : ''), 'good', { por: ev.u }); }
        if (ev.dbl) showBanner('double', {});
        if (u && u.r === 4) showBanner('myth-summon', { u: ev.u, title: '신화 소환!' });
        else if (u && u.r === 3) showBanner('legend', { u: ev.u, title: '전설 소환!' });
        break;
      case 'merge':
        if (!mine) break;
        Save.discover(ev.u);
        u = unitDef(ev.u);
        if (u && u.r === 3) showBanner('legend', { u: ev.u, title: '전설 합성!' });
        var fm = followLive();
        if (fm && fm.kind === 'merge' && ev.p === fm.p && ev.from === fm.from) {
          follow = null;                                   // merged from the panel / M: show the new unit
          if (ev.s >= 0) setSelection({ p: ev.p, slot: ev.s }); else setSelection(null);
        } else if (sel && sel.p === ev.p && sel.slot === ev.from) setSelection(null);
        break;
      case 'myth':
        if (mine) {
          Save.discover(ev.u);
          closePanel(true);
          setSelection(null);
          showBanner('myth', { u: ev.u, title: '신화 강림' });
        } else {
          u = unitDef(ev.u);
          if (u) toast('친구가 신화를 불렀어요! ' + u.name, 'good', { por: ev.u });
        }
        break;
      case 'gamble':
        if (!mine) break;
        if (ev.ok && ev.u) Save.discover(ev.u);
        if (panelName === 'gamble' && reel && (reel.state === 'spin' || reel.tier === ev.tier)) reelResult(ev);
        else {
          var R = { ok: !!ev.ok, u: ev.u, tier: ev.tier };
          setTimeout(function () { gambleBanner(R); }, revealTime() * 1000);
        }
        break;
      case 'upgrade':
        if (mine && panelName === 'upgrade' && P_.upgrade.r['row_' + ev.k]) {
          var row = P_.upgrade.r['row_' + ev.k];
          row.classList.remove('lvup'); void row.offsetWidth; row.classList.add('lvup');
          refreshPanel(true);
        }
        break;
      case 'move': {
        var P = G && G.players[ev.p], fv = followLive();
        if (fv && fv.kind === 'move' && ev.p === fv.p && ev.from === fv.from && ev.to === fv.to) {
          // the move this panel expected (host: synchronous; guest: after the snapshot) — never the swap partner
          follow = null;
          var d = fv.dest >= 0 && P && P.slots[fv.dest] && P.slots[fv.dest].u ? fv.dest : (P && P.slots[fv.at] && P.slots[fv.at].u ? fv.at : -1);
          if (d >= 0) setSelection({ p: ev.p, slot: d }, true); else setSelection(null);
          P_.unit.key = '';
          refreshPanel(true);
        } else if (sel && sel.p === ev.p) {
          if (sel.slot === ev.from) setSelection({ p: ev.p, slot: P && P.slots[ev.to] && P.slots[ev.to].u ? ev.to : ev.from }, true);
          else if (sel.slot === ev.to && P && P.slots[ev.from] && P.slots[ev.from].u) setSelection({ p: ev.p, slot: ev.from }, true);
          P_.unit.key = '';
          refreshPanel(true);
        }
        break;
      }
      case 'gift':
        u = unitDef(ev.u);
        // after a P2P friend left, the AI that took over their field sends these (the field plate says "AI 대신")
        if (ev.to === ME && !mine) { Save.discover(ev.u); toast((botStandIn() ? 'AI가 선물을 보냈어요! ' : '친구가 선물을 보냈어요! ') + (u ? u.name : ''), 'gift', { por: ev.u }); }
        else if (mine) toast('선물을 보냈어요! ' + (u ? u.name : ''), 'good', { por: ev.u });
        break;
      case 'emote':
        if (!mine) {
          var E = D().EMOTES || [];
          var nm = G && G.players[ev.p] ? G.players[ev.p].name : '친구';
          if (botStandIn()) nm = 'AI 대신 · ' + nm;
          toast(nm + ': ' + (E[ev.e] || ''), 'emote', { icon: 'chat', dur: 2600 });
        }
        break;
      case 'err':
        if (ev.p === ME || ev.p === -1) {
          followDrop();
          // a refused summon while summons were in flight (guest): stop the hold; the first refusal explains it,
          // the rest of that burst stays quiet (no ×N toast, sfx and shakes)
          var quiet = false;
          if (ev.p === ME && sumFly.t && now() - sumFly.t < 2500 && isSummonErr(ev.msg)) {
            stopHold(); flyReset(myP());
            quiet = now() < sumFly.quiet;
            sumFly.quiet = now() + 2500;
          }
          if (!quiet) {
            toast(ev.msg || '할 수 없어요', 'err');
            sfx('error');
            if (lastCmdBtn && now() - lastCmdAt < 600) shake(lastCmdBtn);
          }
          if (reel && reel.state === 'spin') reelAbort(ev.msg);
        }
        break;
      case 'hunt':
        if (!mine) break;
        var HU = (D().HUNTS || [])[ev.tier] || {};
        if (ev.st === 'spawn') toast(HU.name + ' 등장! 30초 안에 잡아요', 'info', { icon: 'hunt' });
        else if (ev.st === 'win') {
          var hs = typeof ev.n === 'number' ? ev.n : (HU.stones || 0), hc = typeof ev.g === 'number' ? ev.g : (HU.coins || 0);
          toast('사냥 성공! ' + (hs ? '행운석 +' + hs : '') + (hs && hc ? ' · ' : '') + (hc ? '코인 +' + fmtNum(hc) : ''), 'good', { icon: hs ? 'stone' : 'coin' });
          Save.discoverMonster(HU.id);
        } else if (ev.st === 'fail') toast(josa(HU.name || '사냥감', '이', '가') + ' 도망갔어요…', 'warn', { icon: 'hunt' });
        refreshPanel(true);
        break;
      case 'box':
        if (!mine) break;
        if (ev.st === 'spawn') toast('행운 상자가 나타났어요! 터치해서 열어요', 'info', { icon: 'box' });
        else if (ev.st === 'open' && ev.reward) {
          var rw = ev.reward;
          if (rw.k === 'coins') toast('행운 상자! 코인 +' + rw.v, 'good', { icon: 'coin' });
          else if (rw.k === 'stones') toast('행운 상자! 행운석 +' + rw.v, 'good', { icon: 'stone' });
          else if (rw.k === 'summon') {
            // the free unit's 'summon' event follows in the same batch → name it with its portrait
            boxSummon = setTimeout(function () { boxSummon = 0; toast('행운 상자! 무료 소환!', 'good', { icon: 'summon' }); }, 0);
          }
          else if (rw.k === 'trap') showBanner('trap', { v: rw.v });
        } else if (ev.st === 'expire') toast('행운 상자가 사라졌어요…', 'info', { icon: 'box' });
        break;
      case 'skill':
        // TIME STOP: the centre banner introduces it once per game — after that the in-field clock says it
        // (시간술사 casts it every 8 sim-seconds; a banner each time buried the wave banners and blocked the tips)
        if (ev.k === 'timestop' && mine && !timeStopShown) { timeStopShown = true; showBanner('timestop', {}); }
        break;
      case 'kill':
        if (ev.boss && mine) {
          // the boss is down: its WARNING / BOSS banners (up or queued) are over — 보스 격파 plays right now
          pruneBanners(['bossWarn', 'bossWave', 'bossFocus']);
          var bc = banner.cur;
          if (bc && (bc.kind === 'bossWarn' || bc.kind === 'bossWave' || bc.kind === 'bossFocus')) renderBanner({ kind: 'bossKill', d: { g: ev.g }, pri: BANNER_PRI.bossKill, at: now() });
          else showBanner('bossKill', { g: ev.g });
        }
        break;
      case 'warn':
        if (mine) toast(ev.n >= 90 ? '위험! 몬스터가 ' + ev.n + '마리를 넘었어요!' : '몬스터가 ' + ev.n + '마리예요! 서둘러요', 'warn');
        break;
      case 'speed':
        if (H) { H.speed.classList.remove('bump'); void H.speed.offsetWidth; H.speed.classList.add('bump'); }
        break;
      case 'end':
        closePanel(true); closeEmotes(); setSelection(null); pauseMenuP2P = false;
        stopHold(); followDrop();
        break;
    }
  }
  function bossType(n) {
    try { if (UB.Sim && UB.Sim.bossFor && G) return UB.Sim.bossFor(n, G.diff); } catch (e) { /* ignore */ }
    var BO = D().BOSS_ORDER || [];
    return BO[(Math.floor(n / 10) - 1) % Math.max(1, BO.length)] || null;
  }

  // warm portrait dataURLs used by panels (sliced so the 3-2-1 countdown stays smooth)
  var warmed = false;
  function warmImages() {
    if (warmed || !UB.Sprites) return;
    warmed = true;
    var Dd = D(), jobs = [];
    (Dd.UNIT_LIST || []).forEach(function (u) {
      if (u.r < 4) jobs.push([u.id, 36]);
      if (u.r >= 2) jobs.push([u.id, REEL_TILE - 8]);
      jobs.push([u.id, 76]);
      if (u.r === 4) jobs.push([u.id, 22]);
    });
    var step = function () {
      var t0 = now();
      while (jobs.length && now() - t0 < 6) { var j = jobs.shift(); porSrc(j[0], j[1]); }
      if (jobs.length) setTimeout(step, 30);
    };
    setTimeout(step, 50);
  }

  // ═════════════════════════════════ result ═════════════════════════════════
  function buildResult() {
    var el = tpl(
      '<section class="scr scr-result" data-screen="result">' +
      '<div class="rs-fx" data-ref="fx"></div>' +
      '<div class="rs-wrap scroll"><div class="rs-card" data-ref="card"><div class="rs-col rs-ca">' +
        '<div class="rs-head" data-ref="head"><div class="rs-rays"></div><div class="rs-emb" data-ref="emb"></div>' +
          '<h2 class="rs-title" data-ref="title"></h2><p class="rs-reason" data-ref="reason"></p></div>' +
        '<div class="rs-best hide" data-ref="best"><b>NEW</b><span>최고 기록!</span></div>' +
        '<div class="rs-diff" data-ref="diff"></div>' +
        '<div class="rs-stats">' +
          '<div><span>' + ico('monster', 18) + '도달 웨이브</span><b data-ref="wave">0</b></div><div><span>' + ico('clock', 18) + '플레이 시간</span><b data-ref="time">0:00</b></div>' +
          '<div><span>' + ico('skull', 18) + '처치</span><b data-ref="kills">0</b></div><div><span>' + ico('summon', 18) + '소환</span><b data-ref="sums">0</b></div>' +
        '</div></div><div class="rs-col rs-cb">' +     // two columns on short landscape screens (style.css), one otherwise
        '<div class="rs-chips" data-ref="chips"></div>' +
        '<p class="rs-tip hide" data-ref="tip"></p>' +
        '<div class="rs-mvp hide" data-ref="mvp"><span class="rs-mvp-tag">MVP</span><span class="rs-mvp-por" data-ref="mvpPor"></span>' +
          '<div class="rs-mvp-info"><b data-ref="mvpName"></b><span data-ref="mvpDmg"></span><div class="rs-mvp-bar"><i data-ref="mvpBar"></i></div></div></div>' +
        '<div class="rs-team hide" data-ref="team"></div>' +
        '<div class="rs-btns"><button class="btn btn-glass" data-act="rs-menu">메인</button>' +
          '<button class="btn btn-gold big" data-act="rs-restart" data-ref="again">' + ico('play', 26) + '<span>다시하기</span></button></div>' +
      '</div></div></div></section>');
    root.appendChild(el);
    S.result = { el: el, r: refs(el) };
  }
  // one short "next time" hint on a defeat (by reason)
  var LOSE_TIPS = {
    overflow: ['광역(폭발)·감속(냉기) 영웅으로 몰려드는 몬스터를 묶어 보세요', '같은 영웅 3개를 모아 합성하면 훨씬 강해져요', '사냥으로 행운석을 모아 소환 확률을 강화해 보세요'],
    boss: ['보스 웨이브 전에 강화를 미리 해 두세요', '방깎(황금두꺼비·역병 박사)은 단단한 보스에게 특효예요', '마지막 15초 보스 집중 때 전 영웅이 보스를 노려요 — 그 전에 화력을 모아요']
  };
  var REASON_TXT = {
    overflow: '몬스터가 100마리를 넘어 버렸어요…', boss: '보스를 제한 시간 안에 쓰러뜨리지 못했어요…',
    final: '최종 보스를 쓰러뜨렸어요! 진정한 운빨 마스터!', quit: '게임을 포기했어요'
  };
  function renderResult(data) {
    var r = S.result.r, Dd = D(), DF = Dd.DIFFICULTY || {};
    data = data || {};
    var g = data.game || G, myIdx = typeof data.myIdx === 'number' ? data.myIdx : ME;
    var res = data.result || (g && g.result) || {};
    var win = 'win' in data ? !!data.win : !!res.win;
    var reason = data.reason || res.reason || (win ? 'final' : 'overflow');
    var wave = data.wave != null ? data.wave : (res.wave != null ? res.wave : (g && g.wave ? g.wave.n : 0));
    var time = data.time != null ? data.time : (res.time != null ? res.time : (g ? Math.round(g.time || 0) : 0));
    var diff = data.diff || (g && g.diff) || 'normal', mode = data.mode || (g && g.mode) || 'solo';
    var P = g && g.players ? g.players[myIdx] : null, st = (P && P.stats) || {};
    var kills = data.kills != null ? data.kills : (st.kills || 0);
    var sums = data.summons != null ? data.summons : (st.summons || 0);
    var dbu = data.dmgByUnit || st.dmgByUnit || {};
    // record once per game
    var key = data.key || ((g && g.seed) + ':' + diff + ':' + wave + ':' + time + ':' + mode);
    var rec = { newBest: false };
    if (!data.noRecord && key !== lastResultKey) {
      lastResultKey = key;
      rec = Save.recordResult({ diff: diff, wave: wave, win: win, time: time, kills: kills, summons: sums, myths: st.myths || 0, gambles: st.gambles || 0 });
      if (P) P.slots.forEach(function (s) { if (s.u) Save.discover(s.u); });
      S.result.lastRec = rec;
    } else if (S.result.lastRec) rec = S.result.lastRec;
    var card = r.card;
    card.className = 'rs-card ' + (win ? 'win' : 'lose') + ' pop';
    S.result.el.classList.toggle('win', win);
    S.result.el.classList.toggle('lose', !win);
    setHTML(r.emb, win ? ico('crown', 96) : ico('skull', 84));
    setText(r.title, win ? '승리!' : (reason === 'quit' ? '게임 종료' : '패배…'));
    setText(r.reason, REASON_TXT[reason] || '');
    show_(r.best, !!rec.newBest && reason !== 'quit');
    var d = DF[diff] || {};
    setHTML(r.diff, '<span style="--dc:' + (d.color || '#fff') + '">' + esc(d.name || diff) + '</span>' +
      '<span>' + (mode === 'solo' ? '혼자 하기' : (mode === 'ai' ? 'AI 협동' : '친구와 협동')) + '</span>' +
      (rec.best ? '<span>최고 W' + rec.best.wave + '</span>' : ''));
    countUp(r.wave, wave, function (v) { return d.final ? v + '<small>/' + d.final + '</small>' : String(v); });
    setText(r.time, fmtTime(time));
    countUp(r.kills, kills, fmtNum);
    countUp(r.sums, sums, fmtNum);
    var tips = !win && LOSE_TIPS[reason];
    setText(r.tip, tips ? '팁 · ' + tips[Math.floor(Math.random() * tips.length)] : '');
    show_(r.tip, !!tips);
    // extra chips: myths / merges / gamble luck
    var chips = [];
    if (st.myths) chips.push(ico('myth', 16) + '신화 ' + st.myths);
    if (st.merges) chips.push(ico('merge', 16) + '합성 ' + st.merges);
    if (st.gambles) chips.push(ico('gamble', 16) + '도박 ' + (st.gambleWins || 0) + '/' + st.gambles);
    setHTML(r.chips, chips.map(function (c) { return '<span>' + c + '</span>'; }).join(''));
    show_(r.chips, chips.length > 0);
    // MVP
    var mvp = null, total = 0;
    Object.keys(dbu).forEach(function (k) { total += dbu[k]; if (!mvp || dbu[k] > dbu[mvp]) mvp = k; });
    show_(r.mvp, !!mvp && dbu[mvp] > 0);
    if (mvp) {
      var mu = unitDef(mvp), share = total ? dbu[mvp] / total : 0;
      r.mvpPor.innerHTML = por(mvp, 84);
      setText(r.mvpName, mu ? mu.name : mvp);
      setText(r.mvpDmg, '피해량 ' + fmtBig(dbu[mvp]) + ' · ' + Math.round(share * 100) + '%');
      r.mvp.className = 'rs-mvp r' + (mu ? mu.r : 0);
      r.mvpBar.style.transform = 'scaleX(0)';
      setTimeout(function () { r.mvpBar.style.transform = 'scaleX(' + share.toFixed(3) + ')'; }, 350);
    }
    // co-op team line
    var Q = g && g.players && g.players.length > 1 ? g.players[myIdx === 0 ? 1 : 0] : null;
    show_(r.team, !!Q);
    if (Q) setHTML(r.team, '<span>' + (mode === 'ai' ? SVG.bot : SVG.user) + esc(Q.name) + '</span><b>처치 ' + fmtNum((Q.stats && Q.stats.kills) || 0) + '</b><b>신화 ' + ((Q.stats && Q.stats.myths) || 0) + '</b>');
    setHTML(r.again, ico('play', 26) + '<span>' + (mode === 'p2p' ? '대기실로' : '다시하기') + '</span>');
    // fx
    r.fx.innerHTML = '';
    if (!reducedMotion()) {
      var n = win ? 46 : 26, fx = '';
      var colors = win ? ['#ffd84a', '#ff9a1f', '#ff4d8d', '#3ec5ff', '#a86bff', '#5be37d'] : ['#8a88a8', '#5b5a78'];
      for (var i = 0; i < n; i++) {
        fx += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;--c:' + colors[i % colors.length] + ';animation-delay:' + (Math.random() * 2.4).toFixed(2) +
          's;animation-duration:' + (win ? 2.4 + Math.random() * 2 : 1.2 + Math.random() * 0.8).toFixed(2) + 's;--r:' + Math.round(Math.random() * 720 - 360) + 'deg"></i>';
      }
      r.fx.innerHTML = fx;
    }
  }
  function countUp(el, target, fmt) {
    target = Math.max(0, Math.round(target || 0));
    var t0 = now(), dur = 900 + Math.min(600, target * 2);
    var stepF = function () {
      var f = clamp((now() - t0) / dur, 0, 1), e = 1 - Math.pow(1 - f, 3);
      el.innerHTML = fmt(Math.round(target * e));
      if (f < 1 && el.isConnected) requestAnimationFrame(stepF);
    };
    if (reducedMotion()) el.innerHTML = fmt(target); else { el.innerHTML = fmt(0); setTimeout(stepF, 250); }
  }

  // ═════════════════════════════════ modal ═════════════════════════════════
  var modalCb = null, modalAlert = false;
  function buildModal() {
    var el = tpl('<div class="modal hide" data-ref="m"><div class="md-card glass" data-ref="card"><h3 data-ref="title"></h3><p data-ref="text"></p>' +
      '<div class="md-btns"><button class="btn btn-glass" data-act="md-cancel" data-ref="cancel">취소</button><button class="btn btn-red" data-act="md-ok" data-ref="ok">확인</button></div></div></div>');
    root.appendChild(el);
    S.modal = { el: el, r: refs(el) };
  }
  function confirmBox(title, text, okLabel, cb) {
    var r = S.modal.r;
    setText(r.title, title); setText(r.text, text); setText(r.ok, okLabel || '확인');
    modalCb = cb; modalAlert = false;
    show_(r.cancel, true); setCls(r.ok, 'btn-red', true); setCls(r.ok, 'btn-gold', false);
    show_(S.modal.el, true);
    r.card.classList.remove('pop'); void r.card.offsetWidth; r.card.classList.add('pop');
    sfx('open');
  }
  /** INTEGRATION: one-button notice (e.g. host disconnected); the callback runs however it is dismissed. */
  function alertBox(title, text, okLabel, cb) {
    confirmBox(title, text, okLabel || '확인', cb);
    var r = S.modal.r;
    modalAlert = true;
    show_(r.cancel, false); setCls(r.ok, 'btn-red', false); setCls(r.ok, 'btn-gold', true);
  }
  function modalOpen() { return !!(S.modal && !S.modal.el.classList.contains('hide')); }
  function closeModal(ok) {
    if (!S.modal || S.modal.el.classList.contains('hide')) return false;
    show_(S.modal.el, false);
    var cb = modalCb, al = modalAlert; modalCb = null; modalAlert = false;
    if ((ok || al) && cb) cb();
    return true;
  }

  // ═════════════════════════════════ navigation ═════════════════════════════════
  var MENU = ['title', 'difficulty', 'lobby', 'codex', 'settings'];
  function show(name, data) {
    if (!inited) return;
    data = data || {};
    if (['title', 'difficulty', 'lobby', 'game', 'result', 'codex', 'settings'].indexOf(name) < 0) return;
    closeModal(false);
    if ((name === 'settings' || name === 'codex') && (cur === 'game' || data.overGame)) {
      over = name;
      showScreenEl(name, true);
      if (name === 'settings') refreshSettings(); else renderCodex();
      setCls(S.game.el, 'covered', true);
      return;
    }
    over = null;
    setCls(S.game.el, 'covered', false);
    var prev = cur;
    cur = name;
    ['title', 'difficulty', 'lobby', 'codex', 'settings', 'result'].forEach(function (k) { if (k !== name) setCls(S[k].el, 'on', false); });
    if (name === 'game') {
      setCls(S.game.el, 'on', true);
      if (prev !== 'game' || data.reset !== false) resetGame(data);
      measure();
    } else if (name === 'result') {
      setCls(S.game.el, 'on', true);
      setCls(S.game.el, 'ended', true);
      closePanel(true); closeEmotes(); setSelection(null); clearBanners();
      showScreenEl('result');
      renderResult(data);
    } else {
      setCls(S.game.el, 'on', false);
      setCls(S.game.el, 'ended', false);
      closePanel(true); setSelection(null); clearBanners();
      if (name === 'difficulty') {
        if (data.mode) diffMode = data.mode === 'ai' ? 'ai' : 'solo';
        // a new player starts on 쉬움 (the card that says "처음이라면 추천!") until they pick one themselves
        var Ss = Save.data.settings, fresh = (Save.data.stats.games | 0) === 0 && !Ss.diffChosen;
        diffPick = DIFFS.indexOf(data.diff) >= 0 ? data.diff : (fresh ? 'easy' : (Ss.lastDiff || 'normal'));
        refreshDifficulty();
      } else if (name === 'lobby') {
        if (data.method && METHODS.indexOf(data.method) >= 0 && (!lobbyM || !lobbyM.role)) { lobbyM = lobbyDefaults(data.method); }
        if (!lobbyM) lobbyM = lobbyDefaults();
        if (data.join) { S.lobby.r.joinCode.value = data.join; S.lobby.r.joinBlob.value = data.join; }
        renderLobby();
      } else if (name === 'codex') renderCodex();
      else if (name === 'settings') refreshSettings();
      else if (name === 'title') refreshTitleFoot();
      showScreenEl(name);
      try { if (UB.Audio && UB.Audio.music && MENU.indexOf(name) >= 0) UB.Audio.music('menu'); } catch (e) { /* audio optional */ }
      if (name === 'title') startLineup();
    }
    try { if (UB.bus) UB.bus.emit('ui:screen', name); } catch (e) { /* ignore */ }
  }
  function showScreenEl(name, overlay) {
    var el = S[name].el;
    setCls(el, 'over-game', !!overlay);
    el.classList.remove('on'); void el.offsetWidth;
    el.classList.add('on');
    el._con = true;
  }
  function closeOver() {
    if (!over) return;
    setCls(S[over].el, 'on', false);
    setCls(S[over].el, 'over-game', false);
    over = null;
    setCls(S.game.el, 'covered', false);
    if (G) { H.pause._on = null; updatePause(G); }
    sfx('close');
  }
  function resetGame(data) {
    gameSeq++;
    G = data.game || G;
    if (typeof data.myIdx === 'number') ME = data.myIdx;
    closePanel(true); closeEmotes(); clearBanners();
    sel = null;
    try { if (UB.Render && UB.Render.setSelection) UB.Render.setSelection(null); } catch (e) { /* ignore */ }
    pauseMenuP2P = false;
    setCls(S.game.el, 'ended', false);
    H.pause._on = null; show_(H.pause, false);
    counters.coins.ready = false; counters.stones.ready = false;
    H.toasts.innerHTML = '';
    if (reel && reel.state !== 'idle') reelAbort();
    timeStopShown = false;
    follow = null; deferClose = null; stopHold(); sumFly.sent = 0; sumFly.t = 0; sumFly.quiet = 0;
    netInfo = { rtt: null, unstable: false, ai: false };
    var co = data.mode ? data.mode !== 'solo' : (data.game ? data.game.players.length > 1 : coopShown);
    if (co !== coopShown && co != null) { coopShown = !!co; setCls(S.game.el, 'coop', coopShown); }
    setCls(H.dkEmote, 'hide', !coopShown);   // INTEGRATION: before measure() — a 6th dock button wraps the solo tray
    P_.myth.order = ''; P_.unit.key = ''; P_.upgrade.oddsKey = '';
    lastResultKey = null;
    coachReset();
    baseFieldH = 0; lastFieldSample = 0;
    lastVK = window.innerWidth + 'x' + window.innerHeight;
    warmImages();
  }
  function current() { return over || cur; }

  /** Esc / hardware back: close the top-most thing. Returns true when something was closed. */
  function back() {
    if (!inited) return false;
    if (closeModal(false)) return true;
    if (cur === 'codex' || over === 'codex') {
      if (!S.codex.r.detail.classList.contains('hide')) { show_(S.codex.r.detail, false); sfx('close'); return true; }
    }
    if (over) { closeOver(); return true; }
    if (cur === 'game') {
      if (!H.emotes.classList.contains('hide')) { closeEmotes(true); return true; }
      if (panelName) { closePanel(); return true; }
      if (sel) { setSelection(null); sfx('close'); return true; }
      if (G && G.phase !== 'won' && G.phase !== 'lost') {
        var paused = p2pLive(G) ? pauseMenuP2P : G.paused;
        requestPause(!paused);
        return true;
      }
      return false;
    }
    if (cur === 'difficulty' || cur === 'codex' || cur === 'settings') { sfx('close'); show('title'); return true; }
    if (cur === 'lobby') {
      if (lobbyM && lobbyM.role) { leaveLobby(); sfx('close'); return true; }
      sfx('close'); show('title'); return true;
    }
    return false;
  }

  // ═════════════════════════════════ global binding ═════════════════════════════════
  function bindGlobal() {
    root.addEventListener('click', onClick);
    // tap outside a non-unit sheet / emote picker closes it (canvas taps still reach UB.Input)
    document.addEventListener('pointerdown', function (e) {
      if (cur !== 'game' || over) return;
      var t = e.target;
      if (!H.emotes.classList.contains('hide') && !H.emotes.contains(t) && !H.dkEmote.contains(t)) closeEmotes();
      if (panelName && panelName !== 'unit' && !H.sheet.contains(t) && !H.dock.contains(t) && !H.hud.contains(t) &&
          !(S.modal && S.modal.el.contains(t))) {
        // pressing one of my units may start a drag: closing now would re-zoom the board under the finger (the
        // unit would land in another slot than the one drawn) — close when the gesture ends instead (a tap opens
        // the unit panel, which replaces this sheet anyway)
        if (pressOnOwnUnit(e)) deferClose = { id: e.pointerId, panel: panelName };
        else closePanel();
      }
    }, true);
    var endPress = function (e) {
      if (!deferClose || e.pointerId !== deferClose.id) return;
      var dc = deferClose; deferClose = null;
      if (panelName === dc.panel) closePanel();              // still the sheet that was open (no tap → unit panel)
    };
    document.addEventListener('pointerup', endPress);       // bubble phase: after UB.Input handled the drop / tap
    document.addEventListener('pointercancel', endPress);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        // Esc in a text field only leaves the field (it must not also leave the room / the settings screen)
        if (isTyping(e.target)) { if (e.target.blur) e.target.blur(); e.preventDefault(); return; }
        if (back()) e.preventDefault();
      }
    });
    // another tab saved (two windows, or the 'local' P2P method): adopt its data, keep this tab's unsaved changes
    window.addEventListener('storage', function (e) {
      if (e.key !== SAVE_KEY && e.key !== null) return;
      if (!Save.sync()) return;
      applySettings(false);
      if ((cur === 'settings' || over === 'settings') && !isTyping()) refreshSettings();
      else if (cur === 'title') refreshTitleFoot();
    });
    window.addEventListener('resize', function () { measure(); });
    window.addEventListener('orientationchange', function () { setTimeout(measure, 250); });
    // no pinch / double-tap zoom, no context menu on UI chrome
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { if (!isTyping(e.target)) e.preventDefault(); }, { passive: false });
    root.addEventListener('contextmenu', function (e) { if (!isTyping(e.target)) e.preventDefault(); });
  }
  var deferClose = null;
  function pressOnOwnUnit(e) {
    try {
      var cv = e.target;
      if (!cv || cv.tagName !== 'CANVAS' || !UB.Render || !UB.Render.hitTest || !G) return false;
      var r = cv.getBoundingClientRect(), h = UB.Render.hitTest(e.clientX - r.left, e.clientY - r.top);
      var sl = h && typeof h.slot === 'number' && h.p === ME && G.players[ME] ? G.players[ME].slots[h.slot] : null;
      return !!(sl && sl.u && !G.paused);
    } catch (err) { return false; }
  }
  function isTyping(t) {
    t = t || document.activeElement;
    if (!t || !t.tagName) return false;
    var tag = t.tagName;
    return tag === 'TEXTAREA' || (tag === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox') || t.isContentEditable;
  }
  function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b || !root.contains(b) || b.disabled) return;
    var a = b.getAttribute('data-act'), arg = b.getAttribute('data-arg');
    try { handleAct(a, arg, b); } catch (err) { rep(err, 'ui.act:' + a); }
  }
  function handleAct(a, arg, b) {
    if (a.indexOf('lb-') === 0) { if (a !== 'lb-method' && a !== 'lb-diff') sfx('click'); lobbyAct(a, arg); return; }
    switch (a) {
      // title
      case 'title-solo': sfx('click'); show('difficulty', { mode: 'solo' }); break;
      case 'title-ai': sfx('click'); show('difficulty', { mode: 'ai' }); break;
      case 'title-p2p': sfx('click'); show('lobby'); break;
      case 'title-codex': sfx('click'); show('codex'); break;
      case 'title-settings': sfx('click'); show('settings'); break;
      case 'back': back(); break;
      // difficulty
      case 'diff-pick':
        if (diffPick === arg) { sfx('click'); startFromDiff(); break; }
        diffPick = arg; sfx('select'); refreshDifficulty();
        break;
      case 'diff-start': sfx('click'); startFromDiff(); break;
      // codex
      case 'cx-tab': if (codexTab !== arg) { codexTab = arg; sfx('toggle'); renderCodex(); } break;
      case 'cx-unit': codexDetail('unit', arg); break;
      case 'cx-mon': codexDetail('mon', arg); break;
      case 'cx-close': show_(S.codex.r.detail, false); sfx('close'); break;
      // settings
      case 'set-quality':
        Save.data.settings.quality = arg === 'low' ? 'low' : 'high'; sfx('toggle'); refreshSettings(); applySettings(true, true); break;
      // HUD
      case 'hud-pause': if (G && G.phase !== 'won' && G.phase !== 'lost') { sfx('click'); requestPause(true); } break;
      case 'hud-speed':
        if (!G || G.phase === 'won' || G.phase === 'lost') break;   // game over (result screen pending)
        var nv = ((G.speed || 1) % 3) + 1;
        cmd({ c: 'speed', v: nv }, b); sfx('toggle');
        break;
      case 'dk': togglePanel(arg); break;
      case 'dk-emote': toggleEmotes(); break;
      case 'emote': cmd({ c: 'emote', e: +arg }, b); closeEmotes(); sfx('click'); break;
      case 'sheet-close': closePanel(); break;
      case 'coach-x': coachX(); break;
      // panels
      case 'gamble':
        if (reel && (reel.state === 'spin' || reel.state === 'land')) break;
        if (b.classList.contains('soft-off')) { cmd({ c: 'gamble', tier: arg }, b); break; }   // not enough stones: just the err toast
        reelStart(arg);
        cmd({ c: 'gamble', tier: arg }, b);
        break;
      case 'upgrade': cmd({ c: 'upgrade', k: arg }, b); sfx('click'); break;
      case 'myth': cmd({ c: 'myth', id: arg }, b); sfx('click'); break;
      case 'hunt': cmd({ c: 'hunt', tier: +arg }, b); sfx('click'); break;
      case 'un-merge': if (sel && sel.p === ME) { mergeSel(b); sfx('click'); } break;
      case 'un-sell': if (sel && sel.p === ME) { cmd({ c: 'sell', s: sel.slot }, b); sfx('click'); } break;
      case 'un-gift': if (sel && sel.p === ME) { cmd({ c: 'gift', s: sel.slot }, b); sfx('click'); } break;
      case 'un-myth': openPanel('myth', { focus: arg }); break;
      case 'my-ing': {
        var iu = unitDef(arg), Pm = myP();
        if (iu && Pm) {
          var n = ownedN(Pm, arg);
          toast(iu.name + ' (' + rarity(iu.r).name + ') · ' + (n ? '필드에 ' + n + '개 있어요' : '아직 없어요'), n ? 'good' : 'info', { por: arg, dur: 1600 });
          sfx('select');
        }
        break;
      }
      // pause
      case 'pz-resume': sfx('click'); requestPause(false); break;
      case 'pz-restart':
        confirmBox('다시 시작할까요?', '지금 게임은 사라지고 처음부터 다시 시작해요.', '다시 시작', function () { action('restart', {}); });
        break;
      case 'pz-settings': sfx('click'); show('settings', { overGame: true }); break;
      case 'pz-codex': sfx('click'); show('codex', { overGame: true }); break;
      case 'pz-quit':
        confirmBox('정말 나갈까요?', p2pLive(G) ? (ME === 0 ? '방을 닫으면 친구의 게임도 끝나요.' : '게임에서 나가면 AI가 대신 플레이해요.') : '진행 중인 게임은 저장되지 않아요.', '나가기', function () {
          pauseMenuP2P = false; action('quit', {});
        });
        break;
      // result
      case 'rs-restart': sfx('click'); action('restart', {}); break;
      case 'rs-menu': sfx('click'); show('title'); action('menu', {}); break;
      // modal
      case 'md-ok': sfx('click'); closeModal(true); break;
      case 'md-cancel': sfx('close'); closeModal(false); break;
    }
  }
  function startFromDiff() {
    Save.data.settings.lastDiff = diffPick; Save.data.settings.diffChosen = true; Save.saveSoon();
    action(diffMode === 'ai' ? 'startAI' : 'startSolo', { diff: diffPick });
  }

  // ═════════════════════════════════ layout ═════════════════════════════════
  function measure() {
    if (!H) return reservedCache;
    try {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var hb = H.hud.getBoundingClientRect(), db = H.dock.getBoundingClientRect(), sb = H.summon.getBoundingClientRect();
      // INTEGRATION: use the dock's layout position (bottom-anchored), not its animated rect — measuring during the
      // 0.5 s dockIn entry (translateY 40px) used to under-reserve the bottom band by up to 40 px.
      var vw = window.innerWidth || document.documentElement.clientWidth;
      var top = Math.ceil(hb.bottom), bottom, dockH, dockW = 0;
      sumBtnW = sb.width;
      // short landscape phones (solo): the dock is a vertical side dock on the right (see style.css) — it reserves no
      // bottom band; instead the bottom band grows just enough that the centred field never slides under the dock.
      var side = db.width > 0 && db.width < vw * 0.45 && db.height > db.width;
      if (side) {
        dockW = Math.ceil(vw - H.dock.offsetLeft + 6);
        var sab = parseFloat(getComputedStyle(H.dock).bottom) || 8;
        bottom = Math.ceil(sab);
        var M = vw < 500 ? 3 : 10, sMax = (vw - 2 * dockW) / 792, ah = vh - top - bottom;
        if ((ah - 2 * M) / 522 > sMax) bottom = Math.max(bottom, Math.floor(vh - top - (522 * sMax + 2 * M)));
        dockH = bottom;
      } else {
        var dTop = H.dock.offsetHeight ? vh - H.dock.offsetHeight : db.top;
        bottom = Math.ceil(vh - (dTop + Math.min(0, (sb.top || db.top) - db.top)));
        dockH = Math.ceil(vh - dTop);
      }
      if (!(top > 0)) top = 0;
      if (!(bottom > 0)) bottom = 0;
      var changed = top !== reservedCache.top || bottom !== reservedCache.bottom;
      reservedCache = { top: top, bottom: bottom };
      dockSide = side ? dockW : 0;
      setCls(S.game.el, 'dock-side', side);
      root.style.setProperty('--res-top', top + 'px');
      root.style.setProperty('--res-bot', bottom + 'px');
      root.style.setProperty('--dock-h', dockH + 'px');
      root.style.setProperty('--dock-w', dockW + 'px');
      if (changed && UB.bus) UB.bus.emit('ui:layout', { top: top, bottom: bottom });
    } catch (e) { rep(e, 'ui.measure'); }
    return reservedCache;
  }
  function reserved() {
    if (!inited) return { top: 0, bottom: 0 };
    var r = measure();
    return { top: r.top, bottom: r.bottom };
  }
  function pulse(name) {
    if (!H) return;
    var el = name === 'summon' ? H.summon : (H['dk' + name.charAt(0).toUpperCase() + name.slice(1)] || null);
    if (!el) return;
    el.classList.remove('kpress'); void el.offsetWidth; el.classList.add('kpress');
  }

  UB.UI = {
    init: init,
    show: show,
    update: update,
    onEvent: onEvent,
    select: select,
    selection: function () { return sel ? { p: sel.p, slot: sel.slot } : null; },
    lobby: lobby,
    reserved: reserved,
    toast: function (msg, kind, opts) { toast(msg, kind, opts); },
    current: current,
    panel: function (name, opts) { if (name) openPanel(name, opts); else closePanel(); },
    openPanel: openPanel,
    togglePanel: togglePanel,
    panelOpen: function () { return panelName; },
    back: back,
    setNet: setNet,
    alert: function (title, text, okLabel, cb) { if (inited) alertBox(title, text, okLabel, cb); },
    banner: function (kind, data) { showBanner(kind, data); },
    pulse: pulse,
    summon: function (rep) { summonPress(!!rep); },
    /** Input: a drag move / M merge is about to be sent — the unit panel follows the unit (see expectFollow) */
    expectMove: function (from, to) { if (inited) expectFollow('move', from | 0, to | 0); },
    expectMerge: function (slot) { if (inited) expectFollow('merge', slot | 0, -1); },
    modalOpen: function () { return modalOpen(); },
    requestPause: function (v) { if (cur === 'game' && !over) requestPause(v); },
    pauseMenuOpen: function () { return !!(H && H.pause._on); },
    applySettings: function () { applySettings(false); },
    isTyping: function () { return isTyping(); },
    _forceShare: false
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

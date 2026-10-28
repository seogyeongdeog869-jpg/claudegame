/* 운빨존망겜 — main.js (INTEGRATION)
 * App state machine (title → difficulty/lobby → game → result), the rAF loop with a fixed-step accumulator,
 * event fan-out (Render → Audio → UI → bus), the AI partner, P2P host/guest plumbing (host-authoritative), the
 * ?join=CODE deep link, visibility handling and the ?debug=1 helpers (UB.debug).
 *
 * Wiring contracts: docs/DESIGN.md §6.6 and docs/modules/*.md. Every cross-module call is wrapped so that one
 * module's exception never kills the loop (errors go to UB.reportError). */
(function (UB) {
  'use strict';
  if (!UB.isBrowser) return;

  var Q = new URLSearchParams(location.search);
  var DEBUG = Q.get('debug') === '1';
  var TICK = 1 / 30, MAX_STEPS = 12, BOT_EVERY = 15;           // bot thinks every 15 ticks = 0.5 sim s
  var RESULT_DELAY = 1300;                                       // ms between the 'end' event and the result screen
  var AI_NAME = 'AI 냥이';

  // ── state ─────────────────────────────────────────────────
  var canvas = null, uiRoot = null;
  var app = 'boot';             // boot | menu | game | result
  var game = null;              // authoritative sim (solo / ai / p2p host)
  var view = null;              // guest: snapshot view (never simulated)
  var myIdx = 0;
  var cur = { mode: 'solo', diff: 'normal' };
  var acc = 0, lastTs = 0, raf = 0, bgTimer = 0, bgLast = 0;
  var bots = [null, null];      // UB.Bot memory per player index (AI partner / disconnect fallback)
  var endTimer = 0, endSeen = false, quitting = false;
  var needResize = true, lastSize = '', menuDrawUntil = 0;
  var netOut = [], netMark = -1; // host: drained events (+ tick markers) waiting for the next snapshot
  var net = {
    role: null, method: null, host: null, join: null, s: null, lobbyDiff: 'normal',
    statT: 0, takeover: false, raw: false, pack: 'mon', bw: { t0: 0, b0: 0, rate: 0, peak: 0, hist: [] }, unstableShown: false, joinSeq: 0,
    gameAt: 0                   // guest: when the current game started (the "불안정" hint before the first snapshot)
  };

  function now() { return performance.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function safe(fn, where) { try { return fn(); } catch (e) { UB.reportError(e, where); return undefined; } }
  function has(mod, fn) { return !!(UB[mod] && typeof UB[mod][fn] === 'function'); }
  function dpr() { return Math.min(2, window.devicePixelRatio || 1); }
  function myName() { return (UB.Save && UB.Save.data && UB.Save.data.name) || '나'; }
  function toast(msg, kind, opts) { safe(function () { UB.UI.toast(msg, kind || 'info', opts); }, 'main.toast'); }
  function lobbyUI(o) { return safe(function () { return UB.UI.lobby(o); }, 'main.lobby'); }
  function viewGame() { return game || (view && view.players.length ? view : null); }

  // ═══════════════════════════ layout / resize ═══════════════════════════
  var sheetRect = null;
  function doResize(force) {
    needResize = false;
    if (!has('Render', 'resize')) return;
    var w = window.innerWidth || document.documentElement.clientWidth || 390;
    var h = window.innerHeight || document.documentElement.clientHeight || 844;
    var res = safe(function () { return UB.UI.reserved(); }, 'main.reserved') || { top: 0, bottom: 0 };
    var key = w + 'x' + h + '@' + dpr() + ':' + res.top + ',' + res.bottom;
    if (!force && key === lastSize) return;
    lastSize = key;
    safe(function () { UB.Render.resize(w, h, dpr(), res); }, 'render.resize');
    applyFocus(true);
    menuDrawUntil = now() + 400;
  }
  function scheduleResize() { needResize = true; }

  /** 'ui:sheet' → let the renderer re-fit the (solo) field into the part of the screen the sheet leaves free. */
  function onSheet(info) {
    sheetRect = info && typeof info === 'object' ? info : null;
    applyFocus(false);
  }
  function cssVarPx(el, name, dflt) {
    try { var v = parseFloat(getComputedStyle(el).getPropertyValue(name)); return isFinite(v) ? v : dflt; } catch (e) { return dflt; }
  }
  function applyFocus(snap) {
    if (!has('Render', 'setFocus')) return;
    var g = viewGame();
    var solo = !!g && g.players.length === 1;
    if (!sheetRect || !solo || app !== 'game') { safe(function () { UB.Render.setFocus(null, snap); }, 'render.setFocus'); return; }
    var vw = window.innerWidth, vh = window.innerHeight, res = safe(function () { return UB.UI.reserved(); }) || { top: 0, bottom: 0 };
    var dockH = cssVarPx(uiRoot, '--dock-h', res.bottom), s = sheetRect, r;
    if (s.mode === 'bottom') r = { x: 0, y: res.top, w: vw, h: vh - dockH + 14 - s.h - res.top, edge: 'bottom' };
    else if (s.mode === 'top') { var y0 = res.top - 2 + s.h; r = { x: 0, y: y0, w: vw, h: vh - res.bottom - y0, edge: 'top' }; }
    else if (s.mode === 'right') r = { x: 0, y: res.top, w: vw - s.w - 16, h: vh - res.top - res.bottom, edge: 'right' };
    else if (s.mode === 'left') r = { x: s.w + 16, y: res.top, w: vw - s.w - 16, h: vh - res.top - res.bottom, edge: 'left' };
    else r = null;
    safe(function () { UB.Render.setFocus(r, snap); }, 'render.setFocus');
  }

  // ═══════════════════════════ event fan-out ═══════════════════════════
  var evCount = {};
  function dispatch(ev) {
    if (!ev || typeof ev !== 'object') return;
    if (DEBUG) evCount[ev.t] = (evCount[ev.t] || 0) + 1;
    try { UB.Render.onEvent(ev); } catch (e) { UB.reportError(e, 'render.onEvent:' + ev.t); }
    try { UB.Audio.onEvent(ev, myIdx); } catch (e) { UB.reportError(e, 'audio.onEvent:' + ev.t); }
    try { UB.UI.onEvent(ev, myIdx); } catch (e) { UB.reportError(e, 'ui.onEvent:' + ev.t); }
    UB.bus.emit('sim', ev);
    if (ev.t === 'end') onEndEvent(ev);
  }
  /** Drain the authoritative game's event queue (after every step / command). */
  function drain() {
    if (!game || !game.events.length) return;
    var evs = game.events;
    game.events = [];
    if (net.role === 'host' && net.s) {
      // tick marker (a bare number) before each tick's events: the guest plays every event back at its own tick
      if (game.tick !== netMark) { netMark = game.tick; netOut.push(game.tick); }
      var wire = net.pack === 'core' && UB.Sim.compactEvents ? UB.Sim.compactEvents(evs) : evs;
      for (var i = 0; i < wire.length; i++) netOut.push(wire[i]);
    }
    for (var j = 0; j < evs.length; j++) dispatch(evs[j]);
    if (endSeen && net.role === 'host' && net.s && net.s.state === 'game') {
      safe(function () { net.s.end(game.result, game); }, 'net.end');   // final snapshot (+ packed events) + end
    }
  }

  // ═══════════════════════════ commands ═══════════════════════════
  // Guest: one-shot commands still in flight. The guest's view only changes when a snapshot that includes the
  // command's result is applied (RTT + playout delay later), so a quick second tap on the lucky box / a hunt card
  // still sees the old view and would only earn the host's refusal (error toast + sfx + shake). Every snapshot acks
  // the last command the host handled (snap.a); until the applied snapshot covers the first command, repeats are
  // dropped silently — like solo, where the box vanishes / the hunt cards lock at once. (A summon refusal is kept:
  // it explains itself and happens in solo too.)
  var ONE_SHOT = { box: 1, hunt: 1 }, INFLIGHT_MS = 3000, inflight = {};
  function guestCommand(c) {
    if (c.c === 'pause') return { ok: false, err: '온라인 협동 중에는 일시정지할 수 없어요.' };
    var f = ONE_SHOT[c.c] === 1 ? inflight[c.c] : null;
    if (f && PO.ack < f.n && now() - f.at < INFLIGHT_MS) return { ok: true, pending: true, dup: true };
    var sent = !!(net.s && net.s.sendCmd(c));
    if (!sent) { toast('호스트와 연결이 끊겼어요', 'err'); return { ok: false, err: '연결이 끊겼어요' }; }
    if (ONE_SHOT[c.c] === 1) inflight[c.c] = { n: net.s.cmdN, at: now() };
    return { ok: true, pending: true };
  }
  /** UI / Input command hook: the local player's command. Guest → host over the wire. */
  function uiCommand(c) {
    if (!c || typeof c !== 'object') return { ok: false, err: '잘못된 명령이에요.' };
    if (view && net.role === 'guest') return guestCommand(c);
    if (!game) return { ok: false, err: '게임이 없어요.' };
    return runCommand(myIdx, c);
  }
  function runCommand(p, c) {
    if (!game) return { ok: false, err: '게임이 없어요.' };
    var r = safe(function () { return UB.Sim.command(game, p, c); }, 'sim.command') || { ok: false, err: '앗, 처리하지 못했어요.' };
    drain();
    return r;
  }
  function runBots() {
    for (var p = 0; p < game.players.length; p++) {
      var mem = bots[p];
      if (!mem) continue;
      var cmds = safe(function () { return UB.Bot.think(game, p, mem); }, 'bot.think') || [];
      for (var i = 0; i < cmds.length; i++) {
        var c = cmds[i];
        safe(function () { UB.Sim.command(game, p, c); }, 'bot.command');
      }
    }
  }

  // ═══════════════════════════ game lifecycle ═══════════════════════════
  function resetRun() {
    clearTimeout(endTimer); endTimer = 0;
    endSeen = false; quitting = false;
    acc = 0; netOut = []; netMark = -1; bots = [null, null]; sheetRect = null;
    sentIds[0].clear(); sentIds[1].clear();
    net.takeover = false; net.unstableShown = false; inflight = {};
    poReset();
    safe(function () { UB.Render.setFocus && UB.Render.setFocus(null, true); }, 'render.setFocus');
    safe(function () { UB.Render.setNet && UB.Render.setNet(null); }, 'render.setNet');
  }
  function enterGameScreen(g, mode) {
    app = 'game';
    safe(function () { UB.Render.setView({ myIdx: myIdx, mode: mode }); }, 'render.setView');
    safe(function () { UB.UI.show('game', { mode: mode, game: g, myIdx: myIdx }); }, 'ui.show.game');
    doResize(true);
    safe(function () { UB.Render.frame(g.players.length ? g : null, 1, 0); }, 'render.frame0');   // adopt the new game before its events
    safe(function () { if (UB.Audio.autoMusic === false || UB.Audio.currentMusic() === 'menu') UB.Audio.music('game'); }, 'audio.music');
    if (mode === 'ai') safe(function () { UB.UI.setNet({ ai: true }); UB.Render.setNet({ ai: true }); }, 'net.ai');
    warmSprites();
  }
  /** Solo / AI / P2P host: create the authoritative game and switch to the game screen. */
  function startGame(mode, diff, seed, names) {
    resetRun();
    view = null;
    myIdx = 0;
    cur = { mode: mode, diff: diff };
    var nm = names || [myName(), mode === 'ai' ? AI_NAME : '친구'];
    game = UB.Sim.create({ mode: mode, diff: diff, seed: seed != null ? seed : (Math.random() * 4294967296) >>> 0, names: nm });
    if (mode === 'ai') bots[1] = { skill: 0.75 };
    enterGameScreen(game, mode);
    drain();
  }
  /** P2P guest: never simulates — renders the host's snapshots. */
  function startGuestGame(st) {
    resetRun();
    game = null;
    view = UB.Sim.createView();
    myIdx = 1;
    cur = { mode: 'p2p', diff: st && st.diff || 'normal' };
    net.gameAt = now();
    enterGameScreen(view, 'p2p');
  }
  function onEndEvent(ev) {
    if (endSeen) return;
    endSeen = true;
    if (quitting || ev.reason === 'quit') return;
    clearTimeout(endTimer);
    endTimer = setTimeout(function () {
      endTimer = 0;
      var g = viewGame();
      if (!g || app !== 'game') return;
      app = 'result';
      sheetRect = null; applyFocus(true);
      safe(function () { UB.UI.show('result', { game: g, myIdx: myIdx }); }, 'ui.show.result');
      if (UB.Audio && UB.Audio.autoMusic === false) safe(function () { UB.Audio.music(ev.win ? 'victory' : 'defeat'); }, 'audio.music');
    }, DEBUG && UB.debug && UB.debug.fastEnd ? 60 : RESULT_DELAY);
  }
  function teardownGame() {
    clearTimeout(endTimer); endTimer = 0;
    game = null; view = null; bots = [null, null]; netOut = []; netMark = -1; acc = 0; sheetRect = null;
    poReset();
    safe(function () { UB.Render.setFocus && UB.Render.setFocus(null, true); }, 'render.setFocus');
    safe(function () { UB.Render.frame(null, 0, 0); }, 'render.clear');
  }
  function toMenu(screen) {
    teardownGame();
    app = 'menu';
    menuDrawUntil = now() + 600;
    if (screen) safe(function () { UB.UI.show(screen); }, 'ui.show.' + screen);
  }

  // ═══════════════════════════ UI actions ═══════════════════════════
  function onAction(name, data) {
    data = data || {};
    switch (name) {
      case 'startSolo': startGame('solo', data.diff || 'normal'); break;
      case 'startAI': startGame('ai', data.diff || 'normal'); break;
      case 'pause':
        if (offline()) runCommand(myIdx, { c: 'pause', v: !!data.v });
        break;
      case 'restart': onRestart(); break;
      case 'quit': onQuit(); break;
      case 'menu': onMenu(); break;
      case 'settings':
        safe(function () { if (UB.Audio.setQuality) UB.Audio.setQuality(data.quality === 'low' ? 'low' : 'auto'); }, 'audio.quality');
        break;
      case 'p2pHost': p2pHost(data.method || 'peer'); break;
      case 'p2pJoin': p2pJoin(data.method || 'peer', data.code); break;
      case 'p2pAcceptAnswer': p2pAcceptAnswer(data.blob); break;
      case 'lobbyDiff':
        net.lobbyDiff = data.diff || net.lobbyDiff;
        if (net.s && net.role === 'host') net.s.setDiff(net.lobbyDiff);
        break;
      case 'lobbyReady': lobbyReady(!!data.v); break;
      case 'lobbyStart': lobbyStart(); break;
      case 'lobbyLeave': netLeave(); break;
    }
  }
  function onRestart() {
    if (cur.mode === 'p2p') {                    // result "대기실로" / pause "다시 시작" in co-op → back to the lobby
      if (net.role === 'host') hostBackToLobby();
      else guestBackToLobby();
      return;
    }
    startGame(cur.mode, cur.diff);
  }
  function onQuit() {
    quitting = true;
    if (cur.mode === 'p2p') {
      netLeave();
      lobbyUI(null);                             // the next 친구와 협동 starts fresh (no dead room code / ghost peer)
      toMenu('title');
      return;
    }
    if (game) { safe(function () { UB.Sim.quit(game); }, 'sim.quit'); drain(); }
    toMenu('title');
  }
  function onMenu() {                            // result → 메인 (UI already shows the title)
    if (cur.mode === 'p2p') { netLeave(); lobbyUI(null); }
    toMenu(null);
  }

  // ═══════════════════════════ P2P ═══════════════════════════
  // netLeave() only closes the link; callers that leave the co-op flow for the title also reset the lobby view model
  // (lobbyUI(null)) — not inside netLeave, because p2pHost/p2pJoin call it first and keep the lobby's difficulty.
  function netReset() {
    net.role = null; net.method = null; net.host = null; net.join = null; net.s = null; net.takeover = false;
  }
  function netLeave() {
    var s = net.s, h = net.host, j = net.join;
    net.joinSeq++;
    netReset();
    safe(function () { if (s) s.leave(); }, 'net.leave');
    safe(function () { if (h) h.close(); }, 'net.hostClose');
    safe(function () { if (j) j.close(); }, 'net.joinClose');
  }
  function errMsg(e) { return (e && (e.msg || e.message)) || '연결에 실패했어요'; }

  // ── host ──
  function p2pHost(method) {
    netLeave();
    var seq = net.joinSeq;
    net.role = 'host'; net.method = method;
    var L = lobbyUI();
    net.lobbyDiff = (L && L.diff) || net.lobbyDiff || 'normal';
    lobbyUI({ role: 'host', method: method, code: null, answer: null, peer: null, error: null, status: '방 만드는 중…',
              ready: { host: false, guest: false }, diff: net.lobbyDiff });
    if (!has('Net', 'host')) { lobbyUI({ error: '네트워크 모듈을 불러오지 못했어요' }); return; }
    UB.Net.host(method, {
      onStatus: function (msg, state) {
        if (seq !== net.joinSeq) return;
        if (net.s && state !== 'error') return;                  // lobby status is owned by the session once connected
        lobbyUI({ status: msg, error: state === 'error' ? msg : null });
      }
    }).then(function (host) {
      if (seq !== net.joinSeq) { safe(function () { host.close(); }); return; }
      net.host = host;
      lobbyUI({ code: host.code, status: method === 'manual' ? '초대 코드를 친구에게 보내고 답장 코드를 기다려요' : '친구를 기다리는 중…' });
      host.onConnection(function (conn) { if (seq === net.joinSeq) hostSession(conn, seq); });
    }, function (e) {
      if (seq === net.joinSeq) lobbyUI({ error: errMsg(e), status: errMsg(e) });
    });
  }
  function hostSession(conn, seq) {
    if (net.s) { safe(function () { conn.close('local'); }); return; }
    var s = net.s = UB.Net.Session(conn, { role: 'host', name: myName(), diff: net.lobbyDiff, snapshot: hostSnapshot });
    s.on('peer', function (p) { lobbyUI({ peer: p.name, error: null, status: '친구가 들어왔어요! 준비를 기다리는 중…', rtt: s.rtt || null }); });
    s.on('lobby', function (L) {
      lobbyUI({ diff: L.diff, ready: L.ready });
      if (L.ready && L.ready.guest) lobbyUI({ status: '친구가 준비됐어요! 게임을 시작하세요' });
    });
    s.on('cmd', function (c) {
      if (!game || game.mode !== 'p2p' || net.takeover) return;
      if (c && c.c === 'pause') return;
      runCommand(1, c);
    });
    s.on('error', function (e) { if (seq === net.joinSeq) lobbyUI({ error: e.msg }); });
    s.on('close', function (e) {
      if (net.s !== s) return;
      net.s = null;
      if (e.reason === 'local') return;
      if (e.inGame && game && game.mode === 'p2p') {
        botTakesOver(1);
        toast('친구 연결이 끊겨 AI가 대신합니다', 'warn', { icon: 'chat', dur: 3200 });
        return;
      }
      if (app === 'game' || app === 'result') { toast(e.msg || '친구와 연결이 끊겼어요', 'warn'); }
      var verErr = e.reason === 'version' ? e.msg : null;
      lobbyUI({ peer: null, ready: { host: false, guest: false }, status: e.msg, error: verErr, rtt: null });
      reopenRoom(verErr);
    });
  }
  /** Guest left (lobby / result): accept the next guest. A manual offer is single-use → make a new one. */
  function reopenRoom(keepError) {
    if (net.role !== 'host') return;
    if (net.method === 'manual' || !net.host || net.host.closed) {
      if (app === 'menu') {
        var keepDiff = net.lobbyDiff, m = net.method || 'manual';
        p2pHost(m);
        net.lobbyDiff = keepDiff;
        if (keepError) lobbyUI({ error: keepError });
      }
      return;
    }
    safe(function () { net.host.setAccepting(true); }, 'net.accept');
  }
  function p2pAcceptAnswer(blob) {
    if (!net.host || !net.host.acceptAnswer) { lobbyUI({ error: '먼저 방을 만들어 주세요' }); return; }
    var seq = net.joinSeq;
    net.host.acceptAnswer(blob).catch(function (e) { if (seq === net.joinSeq) lobbyUI({ error: errMsg(e) }); });
  }
  function lobbyStart() {
    if (net.role !== 'host' || !net.s) return;
    var st = net.s.start();
    if (!st) { toast('친구가 준비되면 시작할 수 있어요', 'info'); return; }
    safe(function () { if (net.host) net.host.setAccepting(false); }, 'net.lock');   // lock the room
    startGame('p2p', st.diff, st.seed, st.names);
    hostNet();                                                  // first snapshot (+ the 'ready' countdown) right away
  }
  function botTakesOver(p) {
    if (!game) return;
    net.takeover = true;
    bots[p] = { skill: 0.75 };
    game.offline = true;                         // nobody left to serve: pause works, a hidden tab pauses like solo
    stopBg();
    safe(function () { UB.UI.setNet({ ai: true, unstable: false }); UB.Render.setNet({ ai: true, takeover: true }); }, 'net.takeover');
    if (document.hidden) hiddenPause();
  }
  function hostBackToLobby() {
    var s = net.s;
    teardownGame();
    app = 'menu';
    menuDrawUntil = now() + 600;
    safe(function () { UB.UI.show('lobby'); }, 'ui.show.lobby');
    if (s && s.state === 'lobby') {
      // a guest (re)joined the reopened room while this host was still on the result screen: keep it
      var L = s.lobby, rg = !!L.ready.guest;
      lobbyUI({ peer: s.peerName, ready: { host: false, guest: rg }, diff: L.diff, rtt: s.rtt || null, error: null,
                status: rg ? '친구가 준비됐어요! 게임을 시작하세요' : '친구가 들어왔어요! 준비를 기다리는 중…' });
    } else if (s && s.toLobby()) {
      lobbyUI({ ready: { host: false, guest: false }, status: '한 판 더! 친구의 준비를 기다리는 중…', error: null });
    } else {
      lobbyUI({ peer: null, ready: { host: false, guest: false }, status: '친구를 기다리는 중…', error: null });
      reopenRoom();
    }
  }

  // ── guest ──
  function p2pJoin(method, code) {
    netLeave();
    var seq = net.joinSeq;
    net.role = 'guest'; net.method = method;
    lobbyUI({ role: 'guest', method: method, code: code, error: null, status: '방에 연결하는 중…' });
    if (!has('Net', 'join')) { lobbyUI({ error: '네트워크 모듈을 불러오지 못했어요' }); return; }
    UB.Net.join(method, code, {
      onStatus: function (msg, state) {
        if (seq !== net.joinSeq || net.s) return;
        lobbyUI({ status: msg, error: state === 'error' ? msg : null });
      }
    }).then(function (j) {
      if (seq !== net.joinSeq) { safe(function () { j.close(); }); return null; }
      net.join = j;
      if (j.answer) lobbyUI({ answer: j.answer, status: '답장 코드를 호스트에게 보내 주세요' });
      return j.conn;
    }).then(function (conn) {
      if (!conn) return;
      if (seq !== net.joinSeq) { safe(function () { conn.close('local'); }); return; }
      guestSession(conn, seq);
    }).catch(function (e) {
      if (seq === net.joinSeq) lobbyUI({ error: errMsg(e), status: errMsg(e) });
    });
  }
  function guestSession(conn, seq) {
    var s = net.s = UB.Net.Session(conn, { role: 'guest', name: myName() });
    s.on('peer', function (p) { lobbyUI({ peer: p.name, error: null, status: '연결됐어요! 준비를 눌러 주세요', rtt: s.rtt || null }); });
    s.on('lobby', function (L) {
      lobbyUI({ diff: L.diff, ready: L.ready });
      if (app === 'game' || app === 'result') {               // host went back to the lobby (rematch)
        teardownGame();
        app = 'menu';
        safe(function () { UB.UI.show('lobby'); }, 'ui.show.lobby');
        lobbyUI({ status: '방장이 대기실로 돌아왔어요. 준비를 눌러 주세요', error: null });
      }
    });
    s.on('state', function (st, prev) {
      // the host came back to the lobby while this guest already waits there (it pressed 대기실로 first); in game /
      // on the result the 'lobby' handler below does it. ('state' fires before 'lobby'.)
      if (st === 'lobby' && (prev === 'ended' || prev === 'game') && app === 'menu') lobbyUI({ status: '방장이 대기실로 돌아왔어요. 준비를 눌러 주세요', error: null });
    });
    s.on('start', function (st) { startGuestGame(st); });
    s.on('snap', function (snap, events, info) { poPush(snap, events, info); });   // played back by poFrame()
    s.on('end', function (result) {
      if (!view || endSeen) return;
      PO.endRes = result || {};
      if (document.hidden) poCatchUp(); else poEnd();      // normally the final snapshot's own 'end' event plays first
    });
    s.on('error', function (e) { if (seq === net.joinSeq) lobbyUI({ error: e.msg, status: e.msg }); });
    s.on('close', function (e) {
      if (net.s !== s) return;
      net.s = null;
      if (e.reason === 'local') return;
      if (app === 'game' || app === 'result') {
        hostLostDialog(e.msg);
        return;
      }
      lobbyUI({ peer: null, ready: { host: false, guest: false }, error: e.msg, status: e.msg, rtt: null });
    });
  }
  function hostLostDialog(msg) {
    if (game) return;                                          // (the view simply stops updating behind the dialog)
    var title = msg && msg.indexOf('버전') >= 0 ? '버전이 달라요' : '호스트와 연결이 끊겼어요';
    var text = (msg && msg !== title ? msg + '. ' : '') + '메인 화면으로 돌아갈게요.';
    var go = function () { netLeave(); lobbyUI(null); toMenu('title'); };
    if (has('UI', 'alert')) safe(function () { UB.UI.alert(title, text, '메인으로', go); }, 'ui.alert');
    else { toast(title, 'err'); go(); }
  }
  function lobbyReady(v) {
    if (!net.s) return;
    if (net.role === 'guest' && net.s.state !== 'lobby') {
      lobbyUI({ ready: { host: false, guest: false }, status: '방장이 대기실로 돌아오면 준비할 수 있어요' });
      toast('방장이 아직 결과 화면에 있어요', 'info');
      return;
    }
    net.s.setReady(v);
  }
  function guestBackToLobby() {
    teardownGame();
    app = 'menu';
    safe(function () { UB.UI.show('lobby'); }, 'ui.show.lobby');
    if (net.s && net.s.open) lobbyUI({ ready: { host: false, guest: false }, status: net.s.state === 'lobby' ? '준비를 눌러 주세요' : '방장이 대기실로 돌아오기를 기다리는 중…' });
    else lobbyUI({ peer: null, ready: { host: false, guest: false }, error: '호스트와 연결이 끊겼어요' });
  }

  // ── host → guest traffic shaping ──
  // The host keeps full-fidelity events locally; the wire copy is slimmed when the snapshot is taken (session calls
  // our snapshot function right before it reads the event batch, so board state and events match exactly):
  //  · direct 'hit' events are coalesced per (monster, unit) per snapshot (damage summed, crit kept) — except on
  //    monsters that die in the same batch; a hit on a live monster becomes a bare number triple [m, d, code];
  //  · atk / hit / chain / aoe / kill / spawn are packed into short arrays: unit / monster / fx ids become table
  //    indices, positions of monsters alive in the snapshot are dropped (the guest reads them from its view), the
  //    shooter position of an 'atk' is dropped when it equals the stack position recomputed from the same snapshot
  //    (the sim's shooter rule) and the unit's default fx is dropped;
  //  · everything else passes through unchanged. unpackEvents() rebuilds §5.6 event objects on the guest.
  var R = Math.round, D_ = UB.Data || {}, GEO = D_.GEOM || {};
  var UIDS = (D_.UNIT_LIST || []).map(function (u) { return u.id; }), UIX = D_.UNIT_INDEX || {};
  var MIDS = (D_.MON_LIST || []).map(function (m) { return m.id; }), MIX = D_.MON_INDEX || {};
  var FXL = [], FXI = {};
  (function () {
    var add = function (f) { if (typeof f === 'string' && !(f in FXI)) { FXI[f] = FXL.length; FXL.push(f); } };
    UIDS.forEach(function (id) { add(D_.UNITS[id].fx); });
    ['meteor', 'holy', 'explode', 'frostnova', 'freeze', 'poison', 'smite', 'blackhole', 'dice6', 'dragonfire'].forEach(add);
  })();
  function encU(u) { return u in UIX ? UIX[u] : u; }
  function decU(v) { return typeof v === 'number' ? UIDS[v] : v; }
  function encF(f) { return f in FXI ? FXI[f] : f; }
  function decF(v) { return typeof v === 'number' ? FXL[v] : v; }
  var SXY = { x: 0, y: 0 };
  function stackXY(g, p, s, k) {                                // same rule as the sim's shooter position
    var P = g && g.players[p], sl = P && P.slots[s];
    if (!sl || !GEO.STACK) return null;
    var n = Math.min(3, sl.n || 1), off = GEO.STACK[n][Math.min(k, n - 1)];
    SXY.x = R(GEO.GX + GEO.CELL * (s % GEO.COLS + 0.5) + off[0]);
    SXY.y = R(GEO.GY + GEO.CELL * (Math.floor(s / GEO.COLS) + 0.5) + off[1]);
    return SXY;
  }
  // positions of monsters that are still alive in the snapshot are dropped (null): the guest reads them from the
  // view it just applied (the renderer only uses event positions as a fallback / for facing).
  // A monster the guest knows — alive in this snapshot, or in the previous one it received (it then still has the
  // object: as a ghost until its kill plays) — needs no coordinates on the wire.
  var alive = [new Set(), new Set()], sentIds = [new Set(), new Set()];
  function known(p, m) { return !!(alive[p] && (alive[p].has(m) || sentIds[p].has(m))); }
  function liveXY(e, x, y) { return known(e.p, e.m) ? null : [R(x), R(y)]; }
  var PACK = {
    atk: function (e, g) {
      var def = D_.UNITS[e.u], dfx = def && def.fx === e.fx, txy = liveXY(e, e.tx, e.ty), q = stackXY(g, e.p, e.s, e.k);
      var atSlot = q && q.x === R(e.x) && q.y === R(e.y), P = g && g.players[e.p], sl = P && P.slots[e.s];
      // the usual attack (the slot still holds that unit, default fx, known target) is a bare pair [−code, m]
      if (dfx && !txy && atSlot && sl && sl.u === e.u && e.k >= 0 && e.k < 3) return [-1 - (((e.s * 3 + e.k) << 1) | (e.p & 1)), e.m];
      var a = ['a', e.p, e.s, e.k, encU(e.u), dfx ? -1 : encF(e.fx), txy, e.m];
      if (!atSlot) a.push(R(e.x), R(e.y));
      return a;
    },
    hit: function (e) {
      var xy = liveXY(e, e.x, e.y), u = encU(e.u);
      // the bulk of late-game traffic: a hit on a live monster is a bare number triple [m, d, code]
      if (!xy && typeof u === 'number') return [e.m, e.d | 0, (u << 2) | (e.cr ? 2 : 0) | (e.p & 1)];
      return ['h', e.p, e.m, xy, e.d | 0, e.cr ? 1 : 0, u];
    },
    spawn: function (e) {
      if (known(e.p, e.m)) return ['S', e.p, e.m];               // type / boss / hunt come from the view's monster
      return ['s', e.p, e.m, e.mt in MIX ? MIX[e.mt] : e.mt, e.boss ? 1 : 0, e.hunt == null ? -1 : e.hunt];
    },
    chain: function (e) {
      var pts = [], i;
      for (i = 0; i < e.pts.length; i++) pts.push(R(e.pts[i][0]), R(e.pts[i][1]));
      return ['c', e.p, e.s, encU(e.u), pts];
    },
    aoe: function (e) { return ['o', e.p, R(e.x), R(e.y), R(e.r), encF(e.fx), encU(e.u)]; },
    kill: function (e) {
      if (known(e.p, e.m)) return ['K', e.p, e.m, e.g];          // position / type from the guest's (ghost) monster
      return ['k', e.p, e.m, e.mt in MIX ? MIX[e.mt] : e.mt, R(e.x), R(e.y), e.g, e.boss ? 1 : 0, e.hunt == null ? -1 : e.hunt];
    }
  };
  var unpackPrev = null;                                       // guest: the previous snapshot's id → monster maps
  function monObj(g, p, id) {
    var map = g && g._byId && g._byId[p], m = map && map.get(id);
    if (!m && unpackPrev && unpackPrev[p]) m = unpackPrev[p].get(id);
    return m || null;
  }
  function monXY(g, p, id, xy) {
    if (xy) return xy;
    var m = monObj(g, p, id);
    return m ? [R(m.x), R(m.y)] : [0, 0];
  }
  var UNPACK = {
    a: function (a, g) {
      var u = decU(a[4]), def = D_.UNITS[u], x = a[8], y = a[9], t = monXY(g, a[1], a[7], a[6]);
      if (x == null) { var q = stackXY(g, a[1], a[2], a[3]); x = q ? q.x : t[0]; y = q ? q.y : t[1]; }
      return { t: 'atk', p: a[1], s: a[2], k: a[3], u: u, fx: a[5] === -1 ? (def ? def.fx : 'arrow') : decF(a[5]), x: x, y: y, tx: t[0], ty: t[1], m: a[7] };
    },
    h: function (a, g) { var q = monXY(g, a[1], a[2], a[3]); return { t: 'hit', p: a[1], m: a[2], x: q[0], y: q[1], d: a[4], cr: !!a[5], u: decU(a[6]) }; },
    s: function (a) { return { t: 'spawn', p: a[1], m: a[2], mt: typeof a[3] === 'number' ? MIDS[a[3]] : a[3], boss: !!a[4], hunt: a[5] }; },
    S: function (a, g) {
      var o = monObj(g, a[1], a[2]);
      return o ? { t: 'spawn', p: a[1], m: a[2], mt: o.t, boss: !!o.boss, hunt: o.hunt == null ? -1 : o.hunt } : null;
    },
    K: function (a, g) {
      var o = monObj(g, a[1], a[2]);
      return o ? { t: 'kill', p: a[1], m: a[2], mt: o.t, x: R(o.x), y: R(o.y), g: a[3], boss: !!o.boss, hunt: o.hunt == null ? -1 : o.hunt } : null;
    },
    c: function (a) {
      var pts = [], q = a[4] || [];
      for (var i = 0; i + 1 < q.length; i += 2) pts.push([q[i], q[i + 1]]);
      return { t: 'chain', p: a[1], s: a[2], u: decU(a[3]), pts: pts };
    },
    o: function (a) { return { t: 'aoe', p: a[1], x: a[2], y: a[3], r: a[4], fx: decF(a[5]), u: decU(a[6]) }; },
    k: function (a, g) {
      var q = a[4] == null ? monXY(g, a[1], a[2], null) : null;
      return { t: 'kill', p: a[1], m: a[2], mt: typeof a[3] === 'number' ? MIDS[a[3]] : a[3], x: q ? q[0] : a[4], y: q ? q[1] : a[5], g: a[6], boss: !!a[7], hunt: a[8] };
    }
  };
  /** compact attack [−1 − ((s·3 + k) << 1 | p), m]: unit = the slot's unit, default fx, shooter = its stack spot */
  function unpackAtk(a, g) {
    var c = -1 - a[0], p = c & 1, sk = c >> 1, s = (sk / 3) | 0, k = sk % 3;
    var P = g && g.players[p], u = P && P.slots[s] ? P.slots[s].u : null, def = D_.UNITS[u];
    if (!def) return null;
    var t = monXY(g, p, a[1], null), q = stackXY(g, p, s, k);
    return { t: 'atk', p: p, s: s, k: k, u: u, fx: def.fx, x: q ? q.x : t[0], y: q ? q.y : t[1], tx: t[0], ty: t[1], m: a[1] };
  }
  var hitIdx = new Map(), killed = new Map();
  function packEvents(evs, g) {
    var out = [], i, e, mode = net.pack;
    hitIdx.clear(); killed.clear();
    for (i = 0; i < 2; i++) {
      alive[i].clear();
      var ms = g && g.players[i] ? g.players[i].mons : [];
      for (var k = 0; k < ms.length; k++) alive[i].add(ms[k].id);
    }
    // monsters that die in this batch → index of their last direct hit (the killing blow)
    for (i = 0; i < evs.length; i++) if (evs[i] && evs[i].t === 'kill') killed.set(evs[i].p * 1e9 + (evs[i].m | 0), -1);
    if (killed.size) for (i = 0; i < evs.length; i++) { e = evs[i]; if (e && e.t === 'hit') { var dk = e.p * 1e9 + (e.m | 0); if (killed.has(dk)) killed.set(dk, i); } }
    var k0 = g ? g.tick : 0;
    for (i = 0; i < evs.length; i++) {
      e = evs[i];
      if (typeof e === 'number') { out.push(e - k0); continue; }   // tick marker → relative to the snapshot tick (≤ 0)
      if (!e || typeof e !== 'object') continue;
      try {
        if (e.t === 'hit') {
          // live monster: one hit per (monster, unit) per batch. Dying monster: its killing blow stays exactly where it
          // is (the renderer ties the kill pop to that landing projectile), every earlier hit folds into the first one
          var mk = e.p * 1e9 + (e.m | 0), last = killed.get(mk), key;
          if (last === undefined) key = mode === 'mon' ? mk : mk + '|' + e.u;
          else key = mode === 'unit0' || last === i ? null : mk + '|pre';
          var j = key && hitIdx.get(key);
          if (j !== undefined && j !== null) {                // already hit in this batch → merge
            var h = out[j];
            if (typeof h[0] === 'number') { h[1] += e.d | 0; if (e.cr) h[2] |= 2; } else { h[4] += e.d | 0; if (e.cr) h[5] = 1; }
            continue;
          }
          if (key) hitIdx.set(key, out.length);
          out.push(PACK.hit(e));
        } else if (PACK[e.t]) out.push(PACK[e.t](e, g));
        else out.push(e);
      } catch (err) { out.push(e); }
    }
    return out;
  }
  /** Wire batch → §5.6 events (against view `g`, which must already hold the batch's snapshot). Tick markers (numbers
   *  relative to the snapshot tick `k0`) are consumed: when `ticks` is given, ticks[i] = sim tick of out[i]. */
  function unpackEvents(evs, g, k0, ticks) {
    if (!Array.isArray(evs)) return [];
    var out = [], tk = k0 || 0, n0;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      n0 = out.length;
      if (typeof e === 'number') { if (isFinite(e)) tk = (k0 || 0) + e; continue; }
      if (Array.isArray(e)) {
        if (typeof e[0] === 'number' && e[0] < 0) {             // compact attack [−code, m]
          var at = unpackAtk(e, g);
          if (at) out.push(at);
        } else if (typeof e[0] === 'number') {                  // compact hit on a known monster [m, d, code]
          var c = e[2] | 0, p = c & 1, q = monXY(g, p, e[0], null);
          out.push({ t: 'hit', p: p, m: e[0], x: q[0], y: q[1], d: e[1], cr: !!(c & 2), u: UIDS[c >> 2] });
        } else {
          var f = typeof e[0] === 'string' && Object.prototype.hasOwnProperty.call(UNPACK, e[0]) ? UNPACK[e[0]] : null, r;
          if (f) { try { r = f(e, g); if (r) out.push(r); } catch (err) { /* malformed → skip */ } }
        }
      }
      else if (e && typeof e === 'object' && typeof e.t === 'string') out.push(e);
      if (ticks && out.length > n0) ticks.push(tk);
    }
    return out;
  }
  var COSMETIC = { atk: 1, hit: 1, chain: 1, aoe: 1, coin: 1, stone: 1 };
  function capNetOut() {                                       // channel congested for long: keep gameplay events
    if (netOut.length <= 6000) return;
    var keep = [], drop = netOut.length - 4500;
    for (var i = 0; i < netOut.length; i++) { if (drop > 0 && COSMETIC[netOut[i].t]) { drop--; continue; } keep.push(netOut[i]); }
    netOut = keep;
  }
  function hostFlushEvents() {
    if (!net.s || !netOut.length) return;
    var packed = net.raw ? netOut.map(function (e) { return typeof e === 'number' ? e - game.tick : e; }) : packEvents(netOut, game);
    netOut = [];
    if (DEBUG && net.evProbe) {
      for (var i = 0; i < packed.length; i++) {
        var e = packed[i], k = typeof e === 'number' ? 'tick' : Array.isArray(e) ? (typeof e[0] === 'number' ? (e[0] < 0 ? 'a#' : 'h#') : e[0]) : e.t, L = JSON.stringify(e).length + 1;
        net.evProbe[k] = (net.evProbe[k] || 0) + L;
      }
    }
    safe(function () { net.s.pushEvents(packed); }, 'net.pushEvents');
  }
  /** Session snapshot hook: runs right before the session reads its event batch → pack against the same state. */
  function hostSnapshot(g) {
    hostFlushEvents();
    var snap = UB.Sim.snapshot(g);
    for (var i = 0; i < 2; i++) {                              // ids the guest will hold after this snapshot
      sentIds[i].clear();
      var ms = g && g.players[i] ? g.players[i].mons : [];
      for (var k = 0; k < ms.length; k++) sentIds[i].add(ms[k].id);
    }
    return snap;
  }
  /** Adaptive snapshot rate: big late-game snapshots go out less often (guest interpolation hides it). */
  function tuneSnapRate() {
    var cfg = UB.Net && UB.Net.sessionConfig;
    if (!cfg || !game) return;
    if (net.raw) { cfg.SNAP_HZ = 20; return; }
    var mons = 0;
    for (var i = 0; i < game.players.length; i++) mons += game.players[i].mons.length;
    var hz = mons > 220 ? 12 : (mons > 140 ? 15 : 20);
    if (cfg.SNAP_HZ !== hz) cfg.SNAP_HZ = hz;
  }
  function hostNet() {
    if (!net.s || net.s.state !== 'game' || !game) return;
    tuneSnapRate();
    capNetOut();
    safe(function () { net.s.hostFrame(game, null); }, 'net.hostFrame');
  }
  function netStats(dt) {
    net.statT += dt;
    if (net.statT < 1) return;
    net.statT = 0;
    var s = net.s;
    if (s && s.conn && s.conn.stats) {                         // bytes/s on the wire (host → guest when hosting)
      var b = s.conn.stats.bytesOut, t = now(), B = net.bw;
      if (B.t0 && t > B.t0) {
        B.rate = (b - B.b0) * 1000 / (t - B.t0);
        if (app === 'game') { B.hist.push(Math.round(B.rate)); if (B.hist.length > 120) B.hist.shift(); if (B.rate > B.peak) B.peak = B.rate; }
      }
      B.t0 = t; B.b0 = b;
    }
    if (app !== 'game' && app !== 'result') {
      if (s && s.state === 'lobby') lobbyUI({ rtt: s.rtt || null });
      return;
    }
    if (cur.mode !== 'p2p') return;
    if (net.takeover || !s) return;
    // guest hint, only while the game is live: after 'end' (result screen, the 1.3 s before it) the host sends no
    // more snapshots on purpose. Before a game's first snapshot the age counts from the game start (snapAge() is
    // Infinity then). Every other second pushes unstable:false, so the plate badge clears.
    var live = net.role === 'guest' && app === 'game' && s.state === 'game';
    var age = s.snaps && s.snaps.cur ? s.snapAge() : now() - net.gameAt;
    var unstable = live && age > 1500;
    var info = { rtt: s.rtt || null, unstable: unstable, ai: false };
    safe(function () { UB.UI.setNet(info); UB.Render.setNet(info); }, 'net.setNet');
    if (unstable && !net.unstableShown) { net.unstableShown = true; toast('연결이 불안정해요…', 'warn'); }
    if (!unstable) net.unstableShown = false;
  }

  // ═══════════════════════════ guest playout (jitter buffer) ═══════════════════════════
  // The guest never applies a snapshot when it arrives. Snapshots are queued and played back on a smooth clock `pt`
  // (sim ticks, float) that runs ~one snapshot interval + measured jitter behind the newest one:
  //  · positions: every monster walks its *path distance* from where the previous segment ended to the snapshot's
  //    value, linearly in pt (no corner cutting, black-hole pulls slide back). Each frame main writes x/y/dir and
  //    the renderer gets alpha = 1. A late snapshot is bridged by extrapolating along the path for ≤ EXTRA_S;
  //  · events: the host puts a tick marker before each tick's events; an event of tick t is dispatched when pt
  //    reaches t − 1 (the moment the host itself showed it), so projectiles leave when the monster is where the host
  //    saw it;
  //  · monsters killed (or escaped) inside a segment stay on screen as dead "ghosts" until their kill event plays
  //    (no vanish-then-pop); monsterCount() ignores them, so every HUD number is the snapshot's (= host's) number;
  //  · the clock speed follows the buffer level gently (±12 %), skips ahead after long stalls, and the playout delay
  //    adapts to the measured arrival jitter (EMA + decaying peak gap).
  var EXTRA_S = 0.15, PO_MAXQ = 40;
  var SEG = (function () {
    var P = GEO.PATH || [[30, 30], [730, 30], [730, 430], [30, 430]], out = [], s = 0;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      out.push({ s: s, len: len, x: a[0], y: a[1], ux: dx / len, uy: dy / len, dir: Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'r' : 'l') : (dy >= 0 ? 'd' : 'u') });
      s += len;
    }
    return out;
  })();
  var PLEN = GEO.PATH_LEN || (SEG.length ? SEG[SEG.length - 1].s + SEG[SEG.length - 1].len : 2200);
  function placeOnPath(o, d) {
    d %= PLEN; if (d < 0) d += PLEN;
    for (var i = 0; i < SEG.length; i++) {
      var sg = SEG[i];
      if (d < sg.s + sg.len || i === SEG.length - 1) { var t = d - sg.s; o.x = sg.x + sg.ux * t; o.y = sg.y + sg.uy * t; o.dir = sg.dir; return; }
    }
  }
  function wrapD(x) { x %= PLEN; if (x > PLEN / 2) x -= PLEN; else if (x < -PLEN / 2) x += PLEN; return x; }
  var MON_SPEED = {};
  (D_.MON_LIST || []).forEach(function (m) { MON_SPEED[m.id] = m.speed || 100; });

  var PO = null;
  function poReset() {
    PO = {
      on: false, nApplied: 0, q: [], pt: 0, a: 0, b: 0, newest: 0, ev: [], evk: [], ei: 0, ghosts: [[], []], ack: 0,
      iv: 50, jit: 0, gHi: 50, lastAt: 0, endRes: null, delayMs: 100,
      st: { snaps: 0, frames: 0, extrap: 0, starved: 0, jumps: 0, catchups: 0, maxQ: 0, disp: 0, dispErr: 0, dispLate: 0, ghosts: 0 }
    };
  }
  poReset();
  /** session 'snap' → queue (first one is applied at once so the field shows up) */
  function poPush(snap, events, info) {
    if (!view) return;
    var t = info && info.at ? info.at : now(), k = typeof snap.k === 'number' ? snap.k : 0;
    if (PO.lastAt) {
      var gap = Math.min(1000, t - PO.lastAt);
      PO.iv += (gap - PO.iv) * 0.08;
      PO.jit += (Math.abs(gap - PO.iv) - PO.jit) * 0.08;
      PO.gHi = Math.max(gap, PO.gHi - (PO.gHi - PO.iv) * Math.min(1, gap / 1000) * 0.35);
    }
    PO.lastAt = t;
    PO.st.snaps++;
    PO.newest = Math.max(PO.newest, k);
    if (!PO.on) {
      PO.on = true;
      poApply({ k: k, s: snap, ev: events, ack: info && info.a || 0 });
      PO.a = PO.b = k;
      PO.pt = k - poTargetTicks();
      return;
    }
    PO.q.push({ k: k, s: snap, ev: events, ack: info && info.a || 0 });
    if (PO.q.length > PO.st.maxQ) PO.st.maxQ = PO.q.length;
    if (PO.q.length > PO_MAXQ || document.hidden) poCatchUp();
  }
  function poTargetTicks() {
    var ms = Math.max(PO.iv + 2.5 * PO.jit, PO.gHi) + 12;
    PO.delayMs = ms = clamp(ms, 40, 400);
    return ms * 0.03 * ((view && view.speed) || 1);
  }
  /** apply one queued snapshot: view state, segment targets, ghosts, unpacked events with their ticks */
  function poApply(item) {
    var V = view, i, j;
    poFlushEvents();
    var oldMaps = [V._byId && V._byId[0], V._byId && V._byId[1]];
    var first = !V.players.length;
    for (i = 0; i < V.players.length; i++) poDropGhosts(i);
    if (!safe(function () { return UB.Sim.applySnapshot(V, item.s); }, 'sim.applySnapshot')) return;
    if (item.ack > PO.ack) PO.ack = item.ack;                // the view now shows every command ≤ ack (guestCommand)
    if (first && V.players.length) safe(function () { UB.Render.frame(V, 1, 0); }, 'render.adopt');   // adopt before the first events
    var k = item.k, a = PO.nApplied++ ? PO.b : k, span = Math.max(0, k - a);
    // events first (they need the snapshot's own positions), with their ticks
    unpackPrev = oldMaps;
    try { PO.ev = unpackEvents(item.ev, V, k, PO.evk = []); } finally { unpackPrev = null; }
    PO.ei = 0;
    var gone = null;
    for (j = 0; j < PO.ev.length; j++) {
      var e = PO.ev[j];
      if ((e.t === 'kill' || (e.t === 'hunt' && e.st === 'fail')) && typeof e.m === 'number' && (e.p === 0 || e.p === 1)) (gone || (gone = {}))[e.p * 1e9 + e.m] = 1;
    }
    for (i = 0; i < V.players.length; i++) {
      var ms = V.players[i].mons, map = V._byId[i], old = oldMaps[i];
      for (j = 0; j < ms.length; j++) poTrack(ms[j], k, span);
      if (gone && old) old.forEach(function (o, id) {        // killed inside this segment → ghost until the kill plays
        if (map.has(id) || !gone[i * 1e9 + id] || o._e === undefined) return;
        o._s = o._e; o._e = o._s + (o._v || 0) * span; o.dead = true;
        ms.push(o); PO.ghosts[i].push(o); PO.st.ghosts++;
      });
    }
    PO.a = a; PO.b = k;
  }
  /** Per-monster path tracker. Snapshots carry the path distance rounded to whole units (±0.5, i.e. ±15 % of a
   *  tick's walk at 1x), so a straight line through the raw samples wobbles. The display instead follows a
   *  predicted walk (velocity starts at the catalogue speed) and is corrected only by what falls outside the rounding
   *  band; corrections also retune the velocity (slows, haste, enrage). Stunned / frozen monsters stop at once,
   *  teleports (black-hole pulls, splits) snap. Result: segment [o._s → o._e] for the playout, o._v for extrapolation. */
  function poTrack(o, k, span) {
    var q = o.d, still = (o.fx & 34) !== 0;                  // 2 stun · 32 freeze
    if (o._e === undefined) {                                // new: walk out from a little behind its spot
      o._v = still ? 0 : (MON_SPEED[o.t] || 100) / 30;
      var s0 = q - o._v * span;
      if (s0 < 0 && q < PLEN / 2) s0 = 0;
      o._s = s0; o._f = q; o._e = q;
      return;
    }
    var pred = o._f + o._v * span, r = wrapD(q - pred), ar = Math.abs(r);
    if (still) { o._f = pred + r; o._v = 0; }
    else if (ar > 8 + Math.abs(o._v) * span * 0.5) { o._f = pred + r; if (!(o._v > 0)) o._v = (MON_SPEED[o.t] || 100) / 30; }
    else if (ar > 0.5) {
      var ex = r > 0 ? r - 0.5 : r + 0.5;
      o._f = pred + ex;
      if (span > 0) o._v = Math.max(0, o._v + 0.6 * ex / span);
    } else o._f = pred;
    o._s = o._e;
    o._e = o._s + wrapD(o._f - o._s);
    o._f = o._e;
  }
  function poDropGhosts(p) {
    var gl = PO.ghosts[p];
    if (!gl.length || !view.players[p]) { gl.length = 0; return; }
    var ms = view.players[p].mons;
    for (var i = 0; i < gl.length; i++) { var x = ms.indexOf(gl[i]); if (x >= 0) ms.splice(x, 1); }
    gl.length = 0;
  }
  function poRemoveGhost(p, id) {
    var gl = PO.ghosts[p];
    if (!gl || !gl.length) return;
    for (var i = 0; i < gl.length; i++) {
      if (gl[i].id !== id) continue;
      var ms = view.players[p] && view.players[p].mons, x = ms ? ms.indexOf(gl[i]) : -1;
      if (x >= 0) ms.splice(x, 1);
      gl.splice(i, 1);
      return;
    }
  }
  function poDispatch(e, k) {
    if (k !== undefined) {
      var err = PO.pt - (k - 1);
      PO.st.disp++; PO.st.dispErr += err;
      if (err > 1.5 * ((view && view.speed) || 1)) PO.st.dispLate++;
    }
    dispatch(e);
    if (!view) return;
    if ((e.t === 'kill' || (e.t === 'hunt' && e.st === 'fail')) && (e.p === 0 || e.p === 1)) poRemoveGhost(e.p, e.m);
  }
  function poFlushEvents() {
    while (PO.ei < PO.ev.length) { var i = PO.ei++; poDispatch(PO.ev[i], PO.evk[i]); if (!view) return; }
  }
  /** apply everything queued right now (hidden tab, huge backlog, game end) */
  function poCatchUp() {
    if (!view || !PO.on) return;
    PO.st.catchups++;
    while (PO.q.length && view) poApply(PO.q.shift());
    if (!view) return;
    poFlushEvents();
    PO.pt = PO.b;
    poPlace(PO.b);
    poEnd();
  }
  function poEnd() {
    if (PO.endRes && view && !PO.q.length && PO.ei >= PO.ev.length && !endSeen) {
      var r = PO.endRes;
      if (!view.result && r) view.result = r;
      dispatch({ t: 'end', win: !!r.win, reason: r.reason || 'overflow', wave: r.wave || 0 });
    }
  }
  function poPlace(pt) {
    var V = view, span = PO.b - PO.a, f = span > 0.001 ? (pt - PO.a) / span : 1, over = pt - PO.b;
    if (f < 0) f = 0;
    for (var i = 0; i < V.players.length; i++) {
      var ms = V.players[i].mons;
      for (var j = 0; j < ms.length; j++) {
        var o = ms[j];
        if (o._e === undefined) continue;
        // inside the segment: interpolate; past its end (late snapshot): keep walking at the tracked speed
        placeOnPath(o, over > 0 ? o._e + (o._v || 0) * over : o._s + (o._e - o._s) * f);
        o.px = o.x; o.py = o.y;
      }
    }
  }
  /** per frame (guest): advance the playout clock, apply due snapshots, dispatch due events, place monsters */
  function poFrame(dt) {
    if (!view || !PO.on) return;
    var sp = view.speed || 1, tps = 30 * sp, live = view.phase === 'playing' || view.phase === 'ready';
    var tgt = poTargetTicks(), lag = PO.newest - PO.pt, err = lag - tgt;
    if (err > tgt + tps) { PO.pt = PO.newest - tgt; PO.st.jumps++; }  // ≥ 1 s behind (stall / tab switch): skip ahead
    else PO.pt += dt * tps * (1 + clamp(err / (0.8 * tps), -0.12, 0.12));
    var cap = PO.newest + (live ? EXTRA_S * tps : 0);
    if (PO.pt > cap) { PO.pt = cap; PO.st.starved++; }
    PO.st.frames++;
    while (PO.pt >= PO.b && PO.q.length) { poApply(PO.q.shift()); if (!view) return; }   // (flushes the old segment's events)
    var ptd = Math.min(PO.pt, PO.b + (live ? EXTRA_S * tps : 0));
    if (ptd > PO.b + 0.01) PO.st.extrap++;
    poPlace(ptd);
    // events of tick t play when the display reaches t − 1 → t, exactly when the host showed them
    // (threshold centred on the frame: the host shows an event of tick t somewhere between t − 1 and t)
    var due = PO.pt + 0.5 + 0.5 * dt * tps;
    while (PO.ei < PO.ev.length && PO.evk[PO.ei] <= due) { var i = PO.ei++; poDispatch(PO.ev[i], PO.evk[i]); if (!view) return; }
    if (PO.trace) { PO.trace.push([Math.round(now()), +dt.toFixed(4), +PO.pt.toFixed(2), PO.a, PO.b, PO.newest, PO.q.length, +tgt.toFixed(1)]); if (PO.trace.length > 3000) PO.trace.shift(); }
    poEnd();
  }
  function poInfo() {
    var st = PO.st, sp = (view && view.speed) || 1;
    return { on: PO.on, q: PO.q.length, lagMs: Math.round((PO.newest - PO.pt) / (0.03 * sp)), delayMs: Math.round(PO.delayMs),
             ivMs: Math.round(PO.iv), jitMs: Math.round(PO.jit), gapHiMs: Math.round(PO.gHi), snaps: st.snaps, frames: st.frames,
             extrapPct: st.frames ? +(100 * st.extrap / st.frames).toFixed(2) : 0, starvedPct: st.frames ? +(100 * st.starved / st.frames).toFixed(2) : 0,
             jumps: st.jumps, catchups: st.catchups, maxQ: st.maxQ, ghosts: st.ghosts, ack: PO.ack,
             dispTicks: st.disp ? +(st.dispErr / st.disp).toFixed(2) : 0, dispLatePct: st.disp ? +(100 * st.dispLate / st.disp).toFixed(2) : 0 };
  }

  // ═══════════════════════════ main loop ═══════════════════════════
  function simulate(dt) {
    if (!game) return;
    if (game.paused || game.phase === 'won' || game.phase === 'lost') { acc = 0; return; }
    acc += dt * (game.speed || 1);
    var n = 0;
    while (acc >= TICK && n < MAX_STEPS) {
      safe(function () { UB.Sim.step(game); }, 'sim.step');
      acc -= TICK; n++;
      if (game.tick % BOT_EVERY === 0 && (bots[0] || bots[1])) runBots();
      drain();
      if (!game || game.phase === 'won' || game.phase === 'lost') { acc = 0; break; }
    }
    if (n >= MAX_STEPS && acc > TICK) acc = TICK * 0.99;       // can't keep up: drop the backlog instead of spiralling
  }
  function tick(dt, draw) {
    if (needResize) doResize(false);
    var g = null, alpha = 1;
    if (game) {
      simulate(dt);
      g = game;
      alpha = clamp(acc / TICK, 0, 1);
      if (net.role === 'host') hostNet();
    } else if (view && view.players.length) {
      safe(function () { poFrame(dt); }, 'net.playout');
      g = view && view.players.length ? view : null;
      alpha = 1;                                             // poFrame already placed every monster for this frame
    }
    netStats(dt);
    if (!draw) return;
    var inGame = app === 'game' || app === 'result';
    if (inGame || now() < menuDrawUntil) safe(function () { UB.Render.frame(inGame ? g : null, alpha == null ? 1 : alpha, dt); }, 'render.frame');
    if (inGame && g) {
      safe(function () { UB.UI.update(g, myIdx, dt); }, 'ui.update');
      // the music's danger layers follow MY field's exact monster count (also right after a guest catch-up)
      if (app === 'game' && has('Audio', 'setField')) safe(function () { UB.Audio.setField(UB.Sim.monsterCount(g, myIdx), myIdx); }, 'audio.field');
    }
  }
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (bgTimer && document.hidden) { lastTs = ts; return; }  // hidden P2P host: the background ticker owns the sim
    var dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    if (!(dt >= 0)) dt = 0;
    if (dt > 0.1) dt = 0.1;                                       // tab switch / long stall: never fast-forward
    tick(dt, true);
  }

  // ── visibility: auto-pause offline games; a hidden P2P host that serves a guest keeps simulating on a timer ──
  /** a local game nobody else depends on: solo / ai, or a P2P host whose guest was replaced by the bot */
  function offline() { return !!game && (game.mode !== 'p2p' || !!game.offline); }
  function hiddenPause() {
    if (offline() && !game.paused && (game.phase === 'playing' || game.phase === 'ready')) runCommand(myIdx, { c: 'pause', v: true });
  }
  function stopBg() { if (bgTimer) { clearInterval(bgTimer); bgTimer = 0; } }
  function onVisibility() {
    if (document.hidden) {
      hiddenPause();
      if (game && !offline() && net.role === 'host' && net.s && !net.takeover && !bgTimer) {
        bgLast = now();
        bgTimer = setInterval(function () {                     // background tabs throttle timers to ~1 Hz
          var t = now(), dt = Math.min(1, (t - bgLast) / 1000);
          bgLast = t;
          var keep = MAX_STEPS;
          MAX_STEPS = 90;
          try { tick(dt, false); } finally { MAX_STEPS = keep; }
        }, 200);
      }
    } else {
      stopBg();
      lastTs = 0;
    }
  }

  // ═══════════════════════════ sprites warm-up ═══════════════════════════
  function warmSprites() {
    if (!has('Sprites', 'warmAsync')) return;
    var Lay = safe(function () { return UB.Render.layout(); }, 'render.layout');
    var s = Lay && Lay.fields && Lay.fields[0] ? Lay.fields[0].scale : 0.5;
    var D = UB.Data, mons = {}, bosses = {}, i;
    for (i = 0; i < D.MON_LIST.length; i++) {
      var m = D.MON_LIST[i], css = Math.round(2 * m.size * s * 2) / 2;
      if (m.boss) bosses[css] = 1; else mons[css] = 1;
    }
    var spec = { units: [], monsters: Object.keys(mons).map(Number), bosses: Object.keys(bosses).map(Number), dpr: Lay ? Lay.dpr : dpr() };
    setTimeout(function () { safe(function () { UB.Sprites.warmAsync(spec).catch(function () {}); }, 'sprites.warm'); }, 120);
  }

  // ═══════════════════════════ debug (?debug=1) ═══════════════════════════
  function installDebug() {
    var S = UB.Sim, dbg = S.debug || {};
    function G() { if (!game) throw new Error('UB.debug: no local game (guest views cannot be modified)'); return game; }
    UB.debug = {
      fastEnd: false,
      game: function () { return game || view; },
      view: function () { return view; },
      app: function () { return app; },
      myIdx: function () { return myIdx; },
      cmd: function (c, p) { return game ? runCommand(p == null ? myIdx : p, c) : uiCommand(c); },
      coins: function (n, p) { dbg.coins(G(), p == null ? myIdx : p, n == null ? 1000 : n); },
      stones: function (n, p) { dbg.stones(G(), p == null ? myIdx : p, n == null ? 20 : n); },
      give: function (id, n, p) {
        var out = [];
        for (var i = 0; i < (n || 1); i++) out.push(dbg.give(G(), p == null ? myIdx : p, id));
        drain();
        return out;
      },
      wave: function (n) { dbg.wave(G(), n); drain(); },
      spawn: function (type, n, p) { dbg.spawn(G(), p == null ? myIdx : p, type || 'slime', n || 10); drain(); },
      win: function () { dbg.win(G()); drain(); },
      lose: function () { dbg.lose(G()); drain(); },
      speed: function (v) { return runCommand(myIdx, { c: 'speed', v: v }); },
      step: function (n) { for (var i = 0; i < (n || 1); i++) { S.step(G()); drain(); } },
      bot: function (p, on) { bots[p] = on === false ? null : { skill: 0.75 }; },
      net: function () {
        var s = net.s;
        return { role: net.role, method: net.method, state: s ? s.state : null, rtt: s ? s.rtt : null, takeover: net.takeover,
                 code: net.host ? net.host.code : null, stats: s ? s.stats : null, conn: s && s.conn ? s.conn.stats : null,
                 snapHz: UB.Net && UB.Net.sessionConfig ? UB.Net.sessionConfig.SNAP_HZ : null,
                 bw: { rate: Math.round(net.bw.rate), peak: Math.round(net.bw.peak), hist: net.bw.hist.slice() } };
      },
      resetBw: function () { net.bw.peak = 0; net.bw.hist = []; },
      netRaw: function (v) { net.raw = v !== false; },                // A/B: unshaped events + fixed 20 Hz
      netPack: function (m) { if (m) net.pack = m; return net.pack; }, // A/B: 'unit' | 'unit0' | 'mon' | 'core' hit folding
      evBytes: function () { var o = net.evProbe; net.evProbe = {}; return o; },   // wire bytes per event kind since last call
      evCount: function () { var o = evCount; evCount = {}; return o; },
      errors: function () { return UB.errors.slice(); },
      playout: function () { return poInfo(); },
      pt: function () { return PO.on ? PO.pt : (game ? game.tick : 0); },   // playout clock (guest) / sim tick (host)
      playoutTrace: function (on) { var t = PO.trace; PO.trace = on === false ? null : []; return t; },
      render: function () { return UB.Render.layout ? UB.Render.layout() : null; }
    };
  }

  // ═══════════════════════════ boot ═══════════════════════════
  function unlockAudio() { safe(function () { UB.Audio.unlock(); }, 'audio.unlock'); }
  function boot() {
    canvas = document.getElementById('game');
    uiRoot = document.getElementById('ui');
    safe(function () { UB.Save.load(); }, 'save.load');
    if (Q.get('mute') === '1') safe(function () { UB.Save.data.settings.muted = true; });
    safe(function () { UB.Render.init(canvas); }, 'render.init');
    safe(function () { UB.UI.init(uiRoot, { command: uiCommand, action: onAction }); }, 'ui.init');
    safe(function () {
      UB.Input.init(canvas, {
        getGame: function () { return viewGame(); },
        myIdx: function () { return myIdx; },
        command: uiCommand,
        select: function (sel) { UB.UI.select(sel); }
      });
    }, 'input.init');
    UB.bus.on('ui:layout', scheduleResize);
    UB.bus.on('ui:sheet', onSheet);
    UB.bus.on('ui:screen', function (name) {
      if (name === 'title' || name === 'difficulty' || name === 'codex' || name === 'settings' || name === 'lobby') {
        if (app === 'game' || app === 'result') return;          // settings / codex overlays over a running game
        app = app === 'boot' ? 'menu' : app;
        menuDrawUntil = now() + 500;
      }
    });
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', function () { scheduleResize(); setTimeout(scheduleResize, 300); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleResize);
    document.addEventListener('visibilitychange', onVisibility);
    ['pointerdown', 'touchend', 'keydown'].forEach(function (t) { document.addEventListener(t, unlockAudio, { capture: true, passive: true }); });
    if (DEBUG) installDebug();
    UB.App = {
      state: function () { return app; }, mode: function () { return cur.mode; }, myIdx: function () { return myIdx; },
      game: function () { return game || view; }, isGuest: function () { return !!view; }
    };
    doResize(true);
    app = 'menu';
    var join = Q.get('join');
    if (join) {
      var m = Q.get('m');
      var method = m === 'local' || m === 'manual' ? m : 'peer';
      var code = method === 'manual' ? join : safe(function () { return UB.Net.normalizeCode(join); }) || null;
      safe(function () { UB.UI.show('lobby', { join: method === 'manual' ? join : (code || join), method: method }); }, 'ui.show.lobby');
      if (code) p2pJoin(method, code);
      else lobbyUI({ error: '초대 링크의 방 코드가 올바르지 않아요' });
    } else {
      safe(function () { UB.UI.show('title'); }, 'ui.show.title');
    }
    raf = requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

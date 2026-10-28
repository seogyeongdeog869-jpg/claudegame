/* 운빨존망겜 — NET session: lobby + in-game protocol on top of a transport Conn (host-authoritative).
 *   var s = UB.Net.Session(conn, { role: 'host'|'guest', name: '나', diff: 'normal' });
 *   s.on('peer'|'lobby'|'start'|'cmd'|'snap'|'end'|'emote'|'state'|'error'|'close', fn)
 * Protocol (one JSON object per message, field t = type):
 *   guest→host  hello{ver,proto,name} · ready{v} · cmd{cmd,n} · emote{e}
 *   host→guest  welcome{idx:1,name,ver,proto} · reject{code,ver,proto} · lobby{diff,ready:{host,guest},names:{host,guest}}
 *               start{seed,diff,names:[host,guest]} · snap{n,s,ev,a} (~20 Hz; a = last guest cmd n handled) · end{r} · emote{e}
 *   both        ping/pong + bye live in the transport framing (Conn.rtt, onClose).
 * Inbound messages are validated; malformed input is counted in stats.bad and never throws. */
(function (UB) {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var Net = UB.Net = UB.Net || {};

  var SCFG = Net.sessionConfig = {
    SNAP_HZ: 20,                 // host → guest snapshot rate (real time)
    HANDSHAKE_MS: 10000,         // hello/welcome must complete within this
    BACKLOG_BYTES: 256 * 1024,   // channel congested → defer snapshots (events keep batching)
    MAX_PENDING_EV: 4000,        // event batch cap while deferred (cosmetic events are trimmed first)
    CMD_BURST: 60, CMD_RATE: 30, // guest command flood guard (token bucket)
    EMOTE_BURST: 6, EMOTE_RATE: 3,
    NAME_MAX: 12
  };
  var COSMETIC = { atk: 1, hit: 1, chain: 1, aoe: 1, coin: 1, stone: 1 };
  var COSMETIC_PACKED = { a: 1, h: 1, c: 1, o: 1 };   // main.js wire packing: atk / hit / chain / aoe arrays
  function cosmetic(e) {
    if (!e || typeof e !== 'object') return false;      // tick markers (numbers) and gameplay events are kept
    if (Array.isArray(e)) return typeof e[0] === 'number' || COSMETIC_PACKED[e[0]] === 1;
    return COSMETIC[e.t] === 1;
  }
  var STATES = ['handshake', 'lobby', 'game', 'ended', 'closed'];

  function noop() {}
  function now() { return root.performance && root.performance.now ? root.performance.now() : Date.now(); }
  function report(e, where) { if (UB.reportError) UB.reportError(e, where); }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function cleanName(n, dflt) {
    if (typeof n !== 'string') return dflt;
    var s = n.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!s) return dflt;
    return Array.from(s).slice(0, SCFG.NAME_MAX).join('');
  }
  function diffIds() {
    var D = UB.Data, out = [], i, d;
    if (D && D.DIFF_LIST && D.DIFF_LIST.length) {
      for (i = 0; i < D.DIFF_LIST.length; i++) { d = D.DIFF_LIST[i]; out.push(typeof d === 'string' ? d : d && d.id); }
    } else if (D && isObj(D.DIFFICULTY)) out = Object.keys(D.DIFFICULTY);
    return out.length ? out : ['easy', 'normal', 'hard', 'hell'];
  }
  function validDiff(d) { return typeof d === 'string' && diffIds().indexOf(d) >= 0 ? d : null; }
  function myVersion() { return String(UB.VERSION || '0'); }
  function myProto() { return UB.PROTOCOL == null ? 1 : UB.PROTOCOL; }

  function Bucket(burst, rate) { this.cap = burst; this.rate = rate; this.tok = burst; this.t = now(); }
  Bucket.prototype.take = function () {
    var t = now();
    this.tok = Math.min(this.cap, this.tok + (t - this.t) * this.rate / 1000);
    this.t = t;
    if (this.tok < 1) return false;
    this.tok -= 1;
    return true;
  };

  var CLOSE_TEXT = {
    host: { bye: '친구가 방을 나갔어요', timeout: '친구와 연결이 끊겼어요', closed: '친구와 연결이 끊겼어요', error: '친구와 연결이 끊겼어요' },
    guest: { bye: '호스트가 방을 닫았어요', timeout: '호스트와 연결이 끊겼어요', closed: '호스트와 연결이 끊겼어요', error: '호스트와 연결이 끊겼어요' }
  };
  var FATAL_TEXT = {
    handshake: '상대와 연결을 확인하지 못했어요. 다시 시도해 주세요',
    full: '이미 다른 친구가 들어와 있는 방이에요',
    locked: '이미 게임이 시작된 방이에요',
    rejected: '호스트가 참가를 거절했어요',
    local: '방에서 나왔어요'
  };
  function versionText(mine, theirs, myProto, theirProto) {
    // same version string but a different protocol (dev builds): name the protocol so the text isn't "1.0.0 vs 1.0.0"
    if (theirs && theirs === mine && theirProto != null && theirProto !== myProto) { mine += ' p' + myProto; theirs += ' p' + theirProto; }
    return '친구와 게임 버전이 달라요 (내 버전 ' + mine + ' · 상대 ' + (theirs || '알 수 없음') + '). 둘 다 새로고침해 주세요';
  }
  function protoOf(m) { return typeof m.proto === 'number' || typeof m.proto === 'string' ? String(m.proto).slice(0, 12) : null; }

  /**
   * new UB.Net.Session(conn, opts) — `new` optional.
   * opts: { role:'host'|'guest', name, diff (host: initial difficulty), ready (host: initial ready flag),
   *         snapshot: fn(game) → snap (host; default UB.Sim.snapshot), version/protocol (test overrides) }
   */
  function Session(conn, opts) {
    if (!(this instanceof Session)) return new Session(conn, opts);
    opts = opts || {};
    var s = this;
    s.conn = conn;
    s.role = opts.role === 'guest' ? 'guest' : 'host';
    s.myIdx = s.role === 'host' ? 0 : 1;
    s.method = conn && conn.method || null;
    s.name = cleanName(opts.name, s.role === 'host' ? '호스트' : '친구');
    s.peerName = null;
    s.state = 'handshake';
    s.version = opts.version != null ? String(opts.version) : myVersion();
    s.protocol = opts.protocol != null ? opts.protocol : myProto();
    s.lobby = {
      diff: validDiff(opts.diff) || 'normal',
      ready: { host: !!opts.ready && s.role === 'host', guest: false },
      names: { host: s.role === 'host' ? s.name : null, guest: s.role === 'guest' ? s.name : null }
    };
    s.startInfo = null;   // {seed, diff, names} once started
    s.result = null;      // guest: payload of the last 'end'
    s.error = null;       // {code, msg} of a fatal protocol error
    s.stats = {
      snapsSent: 0, snapsRecv: 0, snapsDeferred: 0, snapsStale: 0, evSent: 0, evRecv: 0, evTrimmed: 0,
      cmdsSent: 0, cmdsRecv: 0, cmdsDropped: 0, cmdsOutOfOrder: 0, emotes: 0, bad: 0
    };
    // guest snapshot buffer: two latest snapshots + arrival times (performance.now ms)
    s.snaps = { prev: null, cur: null, interval: 1000 / SCFG.SNAP_HZ };

    s._h = {};
    s._snapFn = typeof opts.snapshot === 'function' ? opts.snapshot : null;
    s._pend = [];
    s._snapN = 0;
    s._nextSnapAt = 0;
    s._cmdN = 0;
    s._lastCmdN = 0;
    s._lastSnapN = 0;
    s._cmdBucket = new Bucket(SCFG.CMD_BURST, SCFG.CMD_RATE);
    s._emoteBucket = new Bucket(SCFG.EMOTE_BURST, SCFG.EMOTE_RATE);
    s._fatal = null;
    s._hsTimer = null;

    if (!conn || typeof conn.send !== 'function' || typeof conn.onMessage !== 'function') {
      s.state = 'closed';
      setTimeout(function () { s._emit('close', { reason: 'error', msg: '연결이 없어요', remote: false, inGame: false }); }, 0);
      return;
    }
    conn.onMessage(function (m) { s._recv(m); });
    conn.onClose(function (r) { s._closed(r); });
    if (!conn.open) return; // already closed: onClose above fires asynchronously

    s._hsTimer = setTimeout(function () {
      if (s.state === 'handshake') s._fail('handshake');
    }, SCFG.HANDSHAKE_MS);
    if (s.role === 'guest') s._send({ t: 'hello', ver: s.version, proto: s.protocol, name: s.name });
  }

  var P = Session.prototype;

  Object.defineProperty(P, 'rtt', { get: function () { return this.conn && this.conn.rtt || 0; } });
  /** guest: number `n` of the last command sent this game (compare with a snapshot's ack `a`) */
  Object.defineProperty(P, 'cmdN', { get: function () { return this._cmdN; } });
  Object.defineProperty(P, 'open', { get: function () { return !!(this.conn && this.conn.open) && this.state !== 'closed'; } });

  // ── tiny event emitter ──
  /** on(type, fn) → unsubscribe(). Register handlers right after creating the session (same tick). */
  P.on = function (type, fn) {
    if (typeof fn !== 'function') return noop;
    var list = this._h[type] || (this._h[type] = []);
    list.push(fn);
    var self = this;
    return function () { self.off(type, fn); };
  };
  P.off = function (type, fn) {
    var list = this._h[type], i;
    if (!list) return;
    i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  };
  P.once = function (type, fn) {
    var off = this.on(type, function () { off(); fn.apply(null, arguments); });
    return off;
  };
  P._emit = function (type, a, b, c) {
    var list = this._h[type], i;
    if (!list || !list.length) return;
    list = list.slice();
    for (i = 0; i < list.length; i++) {
      try { list[i](a, b, c); } catch (e) { report(e, 'net:session:on:' + type); }
    }
  };
  P._setState = function (st) {
    if (this.state === st) return;
    var prev = this.state;
    this.state = st;
    this._emit('state', st, prev);
  };
  P._send = function (m) { return this.conn && this.conn.open ? this.conn.send(m) : false; };
  P._lobbyCopy = function () {
    var L = this.lobby;
    return { diff: L.diff, ready: { host: L.ready.host, guest: L.ready.guest }, names: { host: L.names.host, guest: L.names.guest } };
  };
  P._broadcastLobby = function () {
    var L = this._lobbyCopy();
    this._send({ t: 'lobby', diff: L.diff, ready: L.ready, names: L.names });
    this._emit('lobby', L);
  };
  P._fail = function (code, theirs, theirProto) {
    if (this._fatal) return;
    var msg = code === 'version' ? versionText(this.version, theirs, String(this.protocol), theirProto) : (FATAL_TEXT[code] || FATAL_TEXT.rejected);
    this._fatal = code;
    this.error = { code: code, msg: msg };
    this._emit('error', { code: code, msg: msg });
    if (this.conn) this.conn.close('local');
  };
  P._closed = function (reason) {
    if (this.state === 'closed') return;
    var prev = this.state;
    clearTimeout(this._hsTimer);
    this._setState('closed');
    var code = this._fatal || reason || 'closed';
    var msg = this._fatal ? this.error.msg
      : reason === 'local' ? FATAL_TEXT.local
      : (CLOSE_TEXT[this.role][reason] || CLOSE_TEXT[this.role].closed);
    this._emit('close', { reason: code, msg: msg, remote: !this._fatal && reason !== 'local', inGame: prev === 'game' });
  };

  // ── inbound ──
  P._recv = function (m) {
    if (!isObj(m) || typeof m.t !== 'string') { this.stats.bad++; return; }
    if (this.state === 'closed') return;
    var table = this.role === 'host' ? HOST_IN : GUEST_IN;
    var fn = Object.prototype.hasOwnProperty.call(table, m.t) ? table[m.t] : null;
    if (!fn) return; // unknown types are ignored (forward compatible; also lets apps share the conn)
    try { fn.call(this, m); } catch (e) { this.stats.bad++; report(e, 'net:session:' + m.t); }
  };

  var HOST_IN = {
    hello: function (m) {
      if (this.state !== 'handshake') return;
      var ver = typeof m.ver === 'string' ? m.ver.slice(0, 32) : null;
      if (m.proto !== this.protocol || ver !== this.version) {
        this._send({ t: 'reject', code: 'version', ver: this.version, proto: this.protocol });
        this._fail('version', ver, protoOf(m));
        return;
      }
      clearTimeout(this._hsTimer);
      var nm = cleanName(m.name, '친구');
      // two tabs of one browser profile ('같은 기기') share the saved nickname: label the guest "<name> 2P" so the
      // lobby plates, in-game names and emote toasts stay distinguishable (start{names} carries it to the guest)
      if (nm === this.name) nm = Array.from(nm).slice(0, SCFG.NAME_MAX - 3).join('') + ' 2P';
      this.peerName = nm;
      this.lobby.names.guest = this.peerName;
      this.lobby.ready.guest = false;
      this._send({ t: 'welcome', idx: 1, name: this.name, ver: this.version, proto: this.protocol });
      this._setState('lobby');
      this._emit('peer', { name: this.peerName, idx: 1 });
      this._broadcastLobby();
    },
    ready: function (m) {
      if (this.state !== 'lobby') return;
      var v = m.v === true;
      if (this.lobby.ready.guest === v) return;
      this.lobby.ready.guest = v;
      this._broadcastLobby();
    },
    cmd: function (m) {
      if (this.state !== 'game') return;
      var c = m.cmd, n = typeof m.n === 'number' && isFinite(m.n) ? m.n : 0;
      if (n && n <= this._lastCmdN) this.stats.cmdsOutOfOrder++;
      if (n > this._lastCmdN) this._lastCmdN = n;   // handled (run, refused, malformed or dropped) → acked by the next snap
      if (!isObj(c) || typeof c.c !== 'string' || !c.c || c.c.length > 24) { this.stats.bad++; return; }
      if (!this._cmdBucket.take()) { this.stats.cmdsDropped++; return; }
      this.stats.cmdsRecv++;
      this._emit('cmd', c, { n: n });
    },
    reject: function (m) { // guest refused our welcome (e.g. it runs a different build)
      this._fail(m.code === 'version' ? 'version' : 'rejected', typeof m.ver === 'string' ? m.ver.slice(0, 32) : null, protoOf(m));
    },
    emote: function (m) { this._inEmote(m); }
  };

  var GUEST_IN = {
    welcome: function (m) {
      if (this.state !== 'handshake') return;
      var ver = typeof m.ver === 'string' ? m.ver.slice(0, 32) : null;
      if (m.proto !== this.protocol || ver !== this.version) {
        this._send({ t: 'reject', code: 'version', ver: this.version, proto: this.protocol });
        this._fail('version', ver, protoOf(m));
        return;
      }
      clearTimeout(this._hsTimer);
      this.peerName = cleanName(m.name, '호스트');
      this.lobby.names.host = this.peerName;
      this._setState('lobby');
      this._emit('peer', { name: this.peerName, idx: 0 });
    },
    reject: function (m) {
      var code = m.code === 'version' || m.code === 'full' || m.code === 'locked' ? m.code : 'rejected';
      this._fail(code, typeof m.ver === 'string' ? m.ver.slice(0, 32) : null, protoOf(m));
    },
    lobby: function (m) {
      if (this.state === 'handshake') return;
      var L = this.lobby, r = isObj(m.ready) ? m.ready : {}, nm = isObj(m.names) ? m.names : {};
      L.diff = validDiff(m.diff) || L.diff;
      L.ready.host = r.host === true;
      L.ready.guest = r.guest === true;
      if (typeof nm.host === 'string') { L.names.host = cleanName(nm.host, L.names.host || '호스트'); this.peerName = L.names.host; }
      if (typeof nm.guest === 'string') L.names.guest = cleanName(nm.guest, L.names.guest || this.name);   // as the host labels me (e.g. "… 2P")
      if (this.state === 'game' || this.state === 'ended') { // host went back to the lobby (rematch)
        this._resetGame();
        this._setState('lobby');
      }
      this._emit('lobby', this._lobbyCopy());
    },
    start: function (m) {
      if (this.state !== 'lobby') return;
      var seed = typeof m.seed === 'number' && isFinite(m.seed) ? m.seed >>> 0 : null;
      var diff = validDiff(m.diff);
      if (seed === null || !diff) { this.stats.bad++; return; }
      var names = Array.isArray(m.names) ? m.names : [];
      var info = {
        seed: seed, diff: diff,
        names: [cleanName(names[0], this.lobby.names.host || '호스트'), cleanName(names[1], this.name)]
      };
      this.lobby.diff = diff;
      this.startInfo = info;
      this._resetGame();
      this._setState('game');
      this._emit('start', info);
    },
    snap: function (m) {
      if (this.state !== 'game') return;
      if (!isObj(m.s) || typeof m.n !== 'number') { this.stats.bad++; return; }
      if (m.n <= this._lastSnapN) { this.stats.snapsStale++; return; }
      this._lastSnapN = m.n;
      var ev = Array.isArray(m.ev) ? m.ev : [];
      var a = typeof m.a === 'number' && isFinite(m.a) && m.a > 0 ? m.a : 0;   // every cmd ≤ a is in this snapshot
      var t = now(), B = this.snaps;
      if (B.cur) B.interval += (clamp(t - B.cur.at, 10, 250) - B.interval) * 0.1;
      B.prev = B.cur;
      B.cur = { s: m.s, ev: ev, n: m.n, at: t, a: a };
      this.stats.snapsRecv++;
      this.stats.evRecv += ev.length;
      this._emit('snap', m.s, ev, { n: m.n, at: t, a: a });
    },
    end: function (m) {
      if (this.state !== 'game') return;
      this.result = isObj(m.r) ? m.r : {};
      this._setState('ended');
      this._emit('end', this.result);
    },
    emote: function (m) { this._inEmote(m); }
  };

  P._inEmote = function (m) {
    if (this.state === 'handshake') return;
    var e = m.e;
    if (typeof e !== 'number' || e !== (e | 0) || e < 0 || e > 63) { this.stats.bad++; return; }
    if (!this._emoteBucket.take()) return;
    this.stats.emotes++;
    this._emit('emote', { e: e, p: 1 - this.myIdx });
  };
  P._resetGame = function () {
    this._pend = [];
    this._snapN = 0;
    this._nextSnapAt = 0;
    this._lastSnapN = 0;
    this._lastCmdN = 0;
    this._cmdN = 0;
    this.result = null;
    this.snaps.prev = this.snaps.cur = null;
    this.snaps.interval = 1000 / SCFG.SNAP_HZ;
  };

  // ── lobby ──
  /** Host: set the difficulty (guest's ready flag resets so they confirm the change). */
  P.setDiff = function (diff) {
    if (this.role !== 'host' || this.state === 'closed' || this.state === 'game') return false;
    var d = validDiff(diff);
    if (!d) return false;
    if (d === this.lobby.diff) return true;
    this.lobby.diff = d;
    this.lobby.ready.guest = false;
    if (this.state === 'lobby') this._broadcastLobby(); else this._emit('lobby', this._lobbyCopy());
    return true;
  };
  /** Both: toggle my ready flag (guest → host is authoritative and echoes the lobby). */
  P.setReady = function (v) {
    v = v !== false;
    if (this.state !== 'lobby') return false;
    if (this.role === 'host') {
      if (this.lobby.ready.host === v) return true;
      this.lobby.ready.host = v;
      this._broadcastLobby();
      return true;
    }
    this.lobby.ready.guest = v;
    this._emit('lobby', this._lobbyCopy());
    return this._send({ t: 'ready', v: v });
  };
  /** Host: can the game start? (handshake done, guest ready, link open) */
  P.canStart = function () {
    return this.role === 'host' && this.state === 'lobby' && this.lobby.ready.guest && this.open;
  };
  /** Host: start the game → {seed, diff, names:[host, guest]} (also sent to the guest), or null.
   *  opts: { seed (uint32, default random), force (ignore guest ready) } */
  P.start = function (opts) {
    opts = opts || {};
    if (this.role !== 'host' || this.state !== 'lobby' || !this.open) return null;
    if (!this.lobby.ready.guest && !opts.force) return null;
    var seed = typeof opts.seed === 'number' && isFinite(opts.seed) ? opts.seed >>> 0 : Net.random32 ? Net.random32() : (Math.random() * 4294967296) >>> 0;
    var info = { seed: seed, diff: this.lobby.diff, names: [this.lobby.names.host || this.name, this.lobby.names.guest || '친구'] };
    if (!this._send({ t: 'start', seed: info.seed, diff: info.diff, names: info.names })) return null;
    this.lobby.ready.host = true;
    this.startInfo = info;
    this._resetGame();
    this._setState('game');
    return info;
  };
  /** Host: back to the lobby after a game (rematch). Both sides get 'lobby' with ready flags cleared. */
  P.toLobby = function () {
    if (this.role !== 'host' || (this.state !== 'game' && this.state !== 'ended')) return false;
    this._resetGame();
    this.lobby.ready.host = false;
    this.lobby.ready.guest = false;
    this._setState('lobby');
    this._broadcastLobby();
    return true;
  };

  // ── in game: host ──
  /** Host: queue sim events for the next snapshot (call with the events you drained from game.events). */
  P.pushEvents = function (evs) {
    if (this.role !== 'host' || this.state !== 'game' || !evs || !evs.length) return;
    var p = this._pend, i, e;
    // objects / packed arrays, plus bare finite numbers (the app's tick markers) pass through untouched
    for (i = 0; i < evs.length; i++) { e = evs[i]; if ((e && typeof e === 'object') || (typeof e === 'number' && isFinite(e))) p.push(e); }
    if (p.length > SCFG.MAX_PENDING_EV) this._trimEvents();
  };
  P._trimEvents = function () {
    var p = this._pend, target = Math.floor(SCFG.MAX_PENDING_EV * 0.75), drop = p.length - target, out = [], i;
    for (i = 0; i < p.length; i++) {
      if (drop > 0 && cosmetic(p[i])) { drop--; continue; }
      out.push(p[i]);
    }
    if (out.length > SCFG.MAX_PENDING_EV) out = out.slice(out.length - target);
    this.stats.evTrimmed += p.length - out.length;
    this._pend = out;
  };
  /** Host, once per frame: batches `events` and sends snap{s, ev} at most SNAP_HZ times per second.
   *  game → snapshot via opts.snapshot(game) or UB.Sim.snapshot(game). Returns true when a snapshot went out. */
  P.hostFrame = function (game, events, nowMs) {
    if (this.role !== 'host' || this.state !== 'game') return false;
    if (events) this.pushEvents(events);
    var t = typeof nowMs === 'number' ? nowMs : now();
    if (t < this._nextSnapAt) return false;
    return this.flush(game, false, t);
  };
  /** Host: send a snapshot + all batched events now (force = ignore congestion). */
  P.flush = function (game, force, nowMs) {
    if (this.role !== 'host' || this.state !== 'game' || !this.open) return false;
    var t = typeof nowMs === 'number' ? nowMs : now(), iv = 1000 / SCFG.SNAP_HZ;
    if (!force && this.conn.buffered > SCFG.BACKLOG_BYTES) {
      this.stats.snapsDeferred++;
      this._nextSnapAt = t + iv / 2;
      return false;
    }
    var snap;
    try {
      snap = this._snapFn ? this._snapFn(game) : (UB.Sim && UB.Sim.snapshot ? UB.Sim.snapshot(game) : game);
    } catch (e) { report(e, 'net:session:snapshot'); return false; }
    if (!isObj(snap)) return false;
    var ev = this._pend;
    this._pend = [];
    // a = the last guest command handled before this snapshot was taken: the guest knows its view now shows the result
    var ok = this.conn.send({ t: 'snap', n: ++this._snapN, s: snap, ev: ev, a: this._lastCmdN });
    if (ok) { this.stats.snapsSent++; this.stats.evSent += ev.length; }
    this._nextSnapAt = this._nextSnapAt && t - this._nextSnapAt < iv ? this._nextSnapAt + iv : t + iv;
    return ok;
  };
  /** Host: game over → final snapshot (if game given) + end{r: result}. */
  P.end = function (result, game) {
    if (this.role !== 'host' || this.state !== 'game') return false;
    if (game) this.flush(game, true);
    var ok = this._send({ t: 'end', r: isObj(result) ? result : {} });
    this._setState('ended');
    return ok;
  };

  // ── in game: guest ──
  /** Guest: send a sim command ({c:'summon'} …). The host applies it for player 1. */
  P.sendCmd = function (cmd) {
    if (this.role !== 'guest' || this.state !== 'game' || !isObj(cmd) || typeof cmd.c !== 'string') return false;
    var ok = this._send({ t: 'cmd', cmd: cmd, n: ++this._cmdN });
    if (ok) this.stats.cmdsSent++;
    return ok;
  };
  /** Guest: interpolation alpha ∈ [0,1] between the previous and the latest snapshot (pass to Render.frame). */
  P.alpha = function (nowMs) {
    var B = this.snaps;
    if (!B.cur) return 1;
    if (!B.prev) return 1;
    var t = typeof nowMs === 'number' ? nowMs : now();
    return clamp((t - B.cur.at) / clamp(B.interval, 30, 150), 0, 1);
  };
  /** Guest: ms since the latest snapshot arrived (Infinity before the first). Use for a "연결 불안정" hint. */
  P.snapAge = function (nowMs) {
    var c = this.snaps.cur;
    return c ? (typeof nowMs === 'number' ? nowMs : now()) - c.at : Infinity;
  };

  // ── both ──
  /** Emote passthrough (lobby or game); in game prefer the sim command {c:'emote', e} so it's in the event stream. */
  P.emote = function (e) {
    if (this.state === 'handshake' || this.state === 'closed' || typeof e !== 'number' || e !== (e | 0) || e < 0 || e > 63) return false;
    return this._send({ t: 'emote', e: e });
  };
  /** Leave: sends bye and closes the link ('close' fires with reason 'local'). */
  P.leave = function () { if (this.conn) this.conn.close('local'); };
  P.close = P.leave;

  Session.STATES = STATES;
  Net.Session = Session;
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

/* 운빨존망겜 — NET transport.
 * Three transports behind one interface (see docs/modules/net.md):
 *   'peer'   PeerJS cloud signaling (window.Peer, v1.5.5) + WebRTC data channel
 *   'manual' raw RTCPeerConnection, offer/answer blobs copied by hand ('UBZ1.' + base64url(deflate-raw))
 *   'local'  BroadcastChannel — two tabs/windows of one browser
 * UB.Net.available(method) · UB.Net.host(method, opts) · UB.Net.join(method, code, opts)
 * Conn: { send(obj), onMessage(fn), onClose(fn), close(), rtt, open, buffered, stats, ... }
 * Every Conn speaks the same framing: JSON messages, chunking for big payloads, heartbeat ping/pong with
 * smoothed RTT, 8 s silence timeout, clean bye, onClose exactly once. */
(function (UB) {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var Net = UB.Net = UB.Net || {};

  // ── Config (mutable for tests; defaults are the shipped values) ──────────────
  var CFG = Net.config = {
    PING_MS: 1000,              // heartbeat period
    TIMEOUT_MS: 8000,           // silence → close('timeout')
    CONNECT_MS: 12000,          // peer: signaling + data channel open
    ICE_WAIT_MS: 3000,          // manual: max wait for ICE gathering, then use what we have
    MANUAL_CONNECT_MS: 15000,   // manual host: answer applied → channel open
    MANUAL_WAIT_MS: 600000,     // manual guest: waiting for the host to paste the answer (human in the loop)
    LOCAL_JOIN_MS: 3000,        // local: no host answered
    CHUNK_BYTES: 15000,         // data channels: max wire frame (PeerJS json limit is 16300 bytes)
    MAX_MESSAGE_BYTES: 16 * 1024 * 1024,
    BYE_FLUSH_MS: 250,          // delay between sending 'bye' and tearing the channel down
    PEER_ID_RETRIES: 5
  };

  // ── Test-only link simulator ('local' transport only) ───────────────────────
  // CFG.SIM = { lag, jitter, loss } delays every frame this endpoint SENDS or RECEIVES by lag/2 + U(0, jitter) ms,
  // in order (a reliable, ordered channel never reorders: a late frame holds back the ones behind it). A "lost"
  // frame (probability `loss`, 0..1) is redelivered after one extra retransmit round (lag + jitter + 60 ms), which
  // stalls everything queued behind it — exactly like SCTP head-of-line blocking. With only one endpoint simulated
  // the measured RTT is ≈ lag + jitter. Set it from the page URL (?lag=120&jitter=40&loss=0.01) or Net.simLink().
  CFG.SIM = null;
  function simParams(o) {
    if (!o) return null;
    var lag = +o.lag || 0, jit = +o.jitter || 0, loss = +o.loss || 0;
    if (loss > 1) loss /= 100;                                   // ?loss=2 → 2 %
    lag = Math.max(0, Math.min(5000, lag)); jit = Math.max(0, Math.min(5000, jit)); loss = Math.max(0, Math.min(0.5, loss));
    return lag || jit || loss ? { lag: lag, jitter: jit, loss: loss } : null;
  }
  /** Net.simLink({lag, jitter, loss}) / Net.simLink(null) → the active settings (affects frames sent from now on). */
  Net.simLink = function (o) { if (arguments.length) CFG.SIM = simParams(o); return CFG.SIM; };
  (function fromUrl() {
    try {
      if (typeof location === 'undefined' || !location.search) return;
      var q = new URLSearchParams(location.search);
      if (q.has('lag') || q.has('jitter') || q.has('loss')) CFG.SIM = simParams({ lag: q.get('lag'), jitter: q.get('jitter'), loss: q.get('loss') });
    } catch (e) { /* no URL API: simulator stays off */ }
  })();
  /** In-order delay line: fn(frame) is called after the simulated delay; pass-through (still ordered) when off. */
  function delayLine(fn) {
    var q = [], timer = null, last = 0;
    function run() {
      timer = null;
      var t = now();
      while (q.length && q[0].at <= t + 0.5) { var it = q.shift(); try { fn(it.f); } catch (e) { report(e, 'net:simLink'); } }
      if (q.length) timer = setTimeout(run, Math.max(0, q[0].at - now()));
    }
    function push(f) {
      var S = CFG.SIM;
      if (!S && !q.length) { fn(f); return; }
      var t = now(), d = S ? S.lag / 2 + Math.random() * S.jitter : 0;
      if (S && S.loss && Math.random() < S.loss) d += S.lag + S.jitter + 60;
      var at = Math.max(t + d, last);
      last = at;
      q.push({ at: at, f: f });
      if (!timer) timer = setTimeout(run, Math.max(0, at - t));
    }
    push.pending = function () { return q.length; };
    push.drainMs = function () { return q.length ? Math.max(0, q[q.length - 1].at - now()) : 0; };
    push.clear = function () { q.length = 0; if (timer) { clearTimeout(timer); timer = null; } };
    return push;
  }
  Net._delayLine = delayLine; // unit tests

  var ICE = Net.ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  var CODE_ALPHABET = Net.CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var PEER_PREFIX = 'ubzm-';
  Net.METHODS = ['peer', 'manual', 'local'];

  // ── Friendly Korean texts ────────────────────────────────────────────────────
  var ERR = {
    'not-found': '방을 찾을 수 없어요. 코드를 확인해 주세요',
    'server': '서버에 연결할 수 없어요. 수동 연결을 이용해 보세요',
    'timeout': '연결 시간이 초과됐어요. 다시 시도해 주세요',
    'unsupported': '이 브라우저에서는 이 연결 방식을 쓸 수 없어요',
    'bad-code': '방 코드가 올바르지 않아요. 5자리 코드를 확인해 주세요',
    'bad-blob': '코드가 올바르지 않아요. 전체를 빠짐없이 복사했는지 확인해 주세요',
    'blob-is-offer': '이건 초대 코드예요. 친구가 보낸 답변 코드를 붙여 넣어 주세요',
    'blob-is-answer': '이건 답변 코드예요. 호스트가 보낸 초대 코드를 붙여 넣어 주세요',
    'blob-is-code': '이건 자동 연결용 방 코드예요. 수동 연결은 긴 초대 코드가 필요해요',
    'blob-used': '이미 사용한 초대 코드예요. 방을 새로 만들어 주세요',
    'full': '이미 다른 친구가 들어와 있는 방이에요',
    'locked': '이미 게임이 시작된 방이에요',
    'closed': '방이 닫혔어요',
    'cancelled': '연결을 취소했어요',
    'webrtc': '친구와 직접 연결하지 못했어요. 같은 와이파이에서 다시 시도하거나 다른 연결 방식을 이용해 보세요',
    'id-taken': '방 코드를 만들지 못했어요. 다시 시도해 주세요',
    'config': '연결 설정에 문제가 있어요. 다시 시도해 주세요',
    'error': '연결 중 문제가 생겼어요. 다시 시도해 주세요'
  };
  var REASON = {
    local: '연결을 종료했어요',
    bye: '상대가 연결을 종료했어요',
    timeout: '상대의 응답이 없어 연결이 끊겼어요',
    closed: '연결이 끊겼어요',
    error: '통신 오류로 연결이 끊겼어요'
  };
  Net.errorText = function (code) { return ERR[code] || ERR.error; };
  Net.reasonText = function (reason) { return REASON[reason] || ERR[reason] || REASON.closed; };

  function netError(code, detail) {
    var e = new Error(ERR[code] || ERR.error);
    e.code = ERR[code] ? code : 'error';
    if (detail != null) e.detail = String(detail && detail.message || detail);
    e.netError = true;
    return e;
  }
  function isNetErr(e) { return !!(e && e.netError === true); }
  Net.error = netError;

  // ── Small helpers ────────────────────────────────────────────────────────────
  function noop() {}
  function report(e, where) { if (UB.reportError) UB.reportError(e, where); }
  function now() { return root.performance && root.performance.now ? root.performance.now() : Date.now(); }
  function randBytes(n) {
    var a = new Uint8Array(n), c = root.crypto, i;
    if (c && c.getRandomValues) c.getRandomValues(a);
    else for (i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }
  function rid() {
    var b = randBytes(8), s = '', i;
    for (i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s;
  }
  function genCode() {
    var b = randBytes(5), s = '', i;
    for (i = 0; i < 5; i++) s += CODE_ALPHABET[b[i] & 31];   // 256 % 32 == 0 → unbiased
    return s;
  }
  Net.randomCode = genCode;
  Net.random32 = function () { var b = randBytes(4); return ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0; };

  /** 'abcde', ' AB CDE ', 'ubzm-ABCDE', 'https://…/?join=ABCDE' → 'ABCDE'; anything else → null */
  function normalizeCode(input) {
    if (input == null) return null;
    var s = String(input).trim(), i;
    var m = /[?&#]join=([^&#\s]+)/i.exec(s);
    if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { s = m[1]; } }
    s = s.toUpperCase().replace(/^UBZM-/, '').replace(/[\s\-_.·]/g, '');
    if (s.length !== 5) return null;
    for (i = 0; i < 5; i++) if (CODE_ALPHABET.indexOf(s[i]) < 0) return null;
    return s;
  }
  Net.normalizeCode = normalizeCode;

  function statusFn(opts) {
    var f = opts && opts.onStatus;
    return function (msg, state) {
      if (typeof f !== 'function') return;
      try { f(msg, state); } catch (e) { report(e, 'net:onStatus'); }
    };
  }

  // A promise that never trips the unhandled-rejection detector (callers still see the rejection).
  function quiet(p) { p.catch(noop); return p; }

  Net.available = function (method) {
    switch (method) {
      case 'peer': return typeof root.Peer === 'function' && typeof root.RTCPeerConnection === 'function';
      case 'manual': return typeof root.RTCPeerConnection === 'function';
      case 'local': return typeof root.BroadcastChannel === 'function';
      default: return false;
    }
  };

  // ── Wire cost (conservative bytes per UTF-16 unit) ──────────────────────────
  // json=true: the frame is JSON.stringify'd again by PeerJS ('json' serialization) before UTF-8 encoding.
  function charCost(c, json) {
    if (json) {
      if (c < 0x20) return 6;                     // \u00XX
      if (c === 0x22 || c === 0x5c) return 2;     // \" \\
    }
    if (c < 0x80) return 1;
    if (c < 0x800) return 2;
    return 3;                                     // BMP / surrogate halves (pair = 4 bytes)
  }
  function wireCost(s, cap, json) {
    var t = json ? 2 : 0, i, n = s.length;
    for (i = 0; i < n; i++) { t += charCost(s.charCodeAt(i), json); if (t > cap) return t; }
    return t;
  }
  function splitFrame(f, budget, json) {
    var parts = [], i = 0, n = f.length, j, cost, w, c;
    while (i < n) {
      cost = 0; j = i;
      while (j < n) { w = charCost(f.charCodeAt(j), json); if (cost + w > budget) break; cost += w; j++; }
      if (j < n && j > i + 1) { c = f.charCodeAt(j - 1); if (c >= 0xd800 && c <= 0xdbff) j--; } // keep surrogate pairs whole
      if (j === i) j = i + 1;
      parts.push(f.slice(i, j));
      i = j;
    }
    return parts;
  }

  // ── Conn: framing, chunking, heartbeat, close semantics ─────────────────────
  // Frames (strings): 'm'+json · 'c'+id,idx,total|part · 'p'+t ping · 'q'+t pong · 'a' accept · 'x'+reason reject · 'b'+reason bye
  // pipe: { send(str), close(), buffered()?, maxChunk (bytes, 0 = never chunk), json (frames get JSON-wrapped, PeerJS) }
  // makeConn sets pipe.onrecv / pipe.onend.
  var live = [], hosts = [], connSeq = 0;

  function makeConn(pipe, role, method) {
    var conn = {
      id: ++connSeq, method: method, role: role,
      open: false, rtt: 0, rttLast: 0, closeReason: null,
      stats: { msgsIn: 0, msgsOut: 0, framesIn: 0, framesOut: 0, bytesIn: 0, bytesOut: 0, chunkedOut: 0, chunkedIn: 0, pings: 0, pongs: 0, bad: 0 }
    };
    var msgFns = [], closeFns = [], queue = [], flushPending = false;
    var closed = false, closeFired = false, muted = false, pending = role === 'guest';
    var hb = null, lastRecv = now(), lastTick = now(), srtt = 0, rttN = 0;
    var asm = {}, asmKeys = [], chunkSeq = 0;
    var readyRes, readyRej;
    var ready = quiet(new Promise(function (res, rej) { readyRes = res; readyRej = rej; }));

    Object.defineProperty(conn, 'buffered', {
      enumerable: true,
      get: function () { try { return pipe.buffered ? (+pipe.buffered() || 0) : 0; } catch (e) { return 0; } }
    });

    function raw(f) {
      if (muted) return true;
      try {
        pipe.send(f);
        conn.stats.framesOut++; conn.stats.bytesOut += f.length;
        return true;
      } catch (e) {
        // The channel died under us (closed/failed). That's a network event, not a bug: close quietly.
        end('closed', false);
        return false;
      }
    }

    function emitMsg(m) {
      var fns = msgFns.slice(), i;
      for (i = 0; i < fns.length; i++) {
        try { fns[i](m); } catch (e) { report(e, 'net:onMessage'); }
      }
    }
    function flush() {
      flushPending = false;
      while (queue.length && msgFns.length) emitMsg(queue.shift());
    }
    function deliver(json) {
      var m;
      try { m = JSON.parse(json); } catch (e) { conn.stats.bad++; return; }
      conn.stats.msgsIn++;
      if (queue.length || flushPending || !msgFns.length) {
        queue.push(m);
        if (queue.length > 20000) queue.shift();
      } else emitMsg(m);
    }

    function onChunk(f) {
      var bar = f.indexOf('|');
      if (bar < 2 || bar > 48) { conn.stats.bad++; return; }
      var h = f.slice(1, bar).split(',');
      var id = h[0], idx = +h[1], total = +h[2];
      if (h.length !== 3 || !(total >= 1 && total <= 65536 && idx >= 0 && idx < total) || idx % 1 || total % 1) { conn.stats.bad++; return; }
      var a = asm[id], part = f.slice(bar + 1);
      if (!a) {
        if (asmKeys.length >= 16) delete asm[asmKeys.shift()];
        a = asm[id] = { n: total, parts: new Array(total), got: 0, size: 0 };
        asmKeys.push(id);
      }
      if (a.n !== total || a.parts[idx] !== undefined) { conn.stats.bad++; drop(id); return; }
      a.parts[idx] = part; a.got++; a.size += part.length;
      if (a.size > CFG.MAX_MESSAGE_BYTES) { conn.stats.bad++; drop(id); return; }
      if (a.got === a.n) {
        drop(id);
        var full = a.parts.join('');
        conn.stats.chunkedIn++;
        if (full.charAt(0) === 'm') deliver(full.slice(1)); else conn.stats.bad++;
      }
    }
    function drop(id) {
      delete asm[id];
      var i = asmKeys.indexOf(id); if (i >= 0) asmKeys.splice(i, 1);
    }

    function onFrame(f) {
      if (closed || muted) return;
      if (typeof f !== 'string' || !f.length) { conn.stats.bad++; return; }
      lastRecv = now();
      conn.stats.framesIn++; conn.stats.bytesIn += f.length;
      switch (f.charAt(0)) {
        case 'm': deliver(f.slice(1)); break;
        case 'c': onChunk(f); break;
        case 'p': raw('q' + f.slice(1, 32)); break;
        case 'q': onPong(f.slice(1)); break;
        case 'a': if (pending) becomeOpen(); break;
        case 'x': reject(f.slice(1, 32)); break;
        case 'b': end('bye', false); break;
        default: conn.stats.bad++;
      }
    }
    function onPong(t) {
      var sample = now() - parseFloat(t);
      if (!(sample >= 0 && sample < 60000)) { conn.stats.bad++; return; }
      conn.stats.pongs++;
      conn.rttLast = Math.round(sample);
      srtt = rttN++ ? srtt + (sample - srtt) * 0.2 : sample;
      conn.rtt = Math.max(1, Math.round(srtt));
    }
    function ping() { conn.stats.pings++; raw('p' + now().toFixed(1)); }
    function tick() {
      if (closed) return;
      var t = now();
      // Our own timers were suspended (background tab, long task): don't blame the peer for it.
      if (t - lastTick > CFG.PING_MS * 3) lastRecv = Math.max(lastRecv, t - CFG.TIMEOUT_MS + 3000);
      lastTick = t;
      if (t - lastRecv > CFG.TIMEOUT_MS) { end('timeout', true); return; }
      ping();
    }

    function becomeOpen() {
      if (closed || conn.open) return;
      pending = false;
      conn.open = true;
      live.push(conn);
      if (role === 'host') raw('a');
      lastRecv = lastTick = now();
      hb = setInterval(tick, CFG.PING_MS);
      ping();
      readyRes(conn);
    }
    function reject(reason) {
      if (!pending) { end('closed', false); return; }
      var code = ERR[reason] ? reason : 'closed';
      readyRej(netError(code));
      end('rejected', false);
    }

    function end(reason, sendBye) {
      if (closed) return;
      closed = true;
      conn.open = false;
      conn.closeReason = reason;
      if (hb) { clearInterval(hb); hb = null; }
      var i = live.indexOf(conn); if (i >= 0) live.splice(i, 1);
      if (sendBye && !muted) { try { pipe.send('b' + reason); } catch (e) { /* channel already gone */ } }
      asm = {}; asmKeys = [];
      if (pending) readyRej(netError(reason === 'timeout' ? 'timeout' : 'closed'));
      setTimeout(function () { try { pipe.close(); } catch (e) { /* ignore */ } }, sendBye ? CFG.BYE_FLUSH_MS : 0);
      setTimeout(function () {
        flush(); // messages that arrived before the close still reach their handlers first
        closeFired = true;
        var fns = closeFns; closeFns = [];
        for (var k = 0; k < fns.length; k++) {
          try { fns[k](reason); } catch (e) { report(e, 'net:onClose'); }
        }
      }, 0);
    }

    // ── public ──
    conn.send = function (obj) {
      if (!conn.open || closed) return false;
      var s;
      try { s = JSON.stringify(obj); } catch (e) { report(e, 'net:send:stringify'); return false; }
      if (typeof s !== 'string') return false;
      var f = 'm' + s, lim = pipe.maxChunk, json = !!pipe.json;
      conn.stats.msgsOut++;
      if (lim && f.length * (json ? 6 : 3) + 2 > lim && wireCost(f, lim, json) > lim) {
        if (f.length > CFG.MAX_MESSAGE_BYTES) { report(new Error('message too large: ' + f.length), 'net:send'); return false; }
        var parts = splitFrame(f, lim - 48, json), id = (++chunkSeq).toString(36), n = parts.length, k;
        conn.stats.chunkedOut++;
        for (k = 0; k < n; k++) if (!raw('c' + id + ',' + k + ',' + n + '|' + parts[k])) return false;
        return true;
      }
      return raw(f);
    };
    conn.onMessage = function (fn) {
      if (typeof fn !== 'function') return noop;
      msgFns.push(fn);
      if (queue.length && !flushPending) { flushPending = true; setTimeout(flush, 0); }
      return function () { var i = msgFns.indexOf(fn); if (i >= 0) msgFns.splice(i, 1); };
    };
    conn.onClose = function (fn) {
      if (typeof fn !== 'function') return noop;
      if (closeFired) {
        setTimeout(function () { try { fn(conn.closeReason); } catch (e) { report(e, 'net:onClose'); } }, 0);
        return noop;
      }
      closeFns.push(fn);
      return function () { var i = closeFns.indexOf(fn); if (i >= 0) closeFns.splice(i, 1); };
    };
    conn.close = function (reason) { end(typeof reason === 'string' && reason ? reason : 'local', true); };
    /** Test hook: simulate total link loss (drops every frame both ways; heartbeat then times out). */
    conn._mute = function (v) { muted = v !== false; };

    pipe.onrecv = onFrame;
    pipe.onend = function (reason) { end(reason || 'closed', false); };
    if (!pending) becomeOpen();
    return { conn: conn, ready: ready };
  }
  Net._makeConn = makeConn; // exposed for unit tests (fake pipes)

  // Close everything cleanly when the page goes away so the partner sees 'bye' instead of a timeout.
  if (typeof root.addEventListener === 'function' && typeof document !== 'undefined') {
    root.addEventListener('pagehide', function () {
      var i, c = live.slice(), h = hosts.slice();
      for (i = 0; i < c.length; i++) { try { c[i].close('local'); } catch (e) { /* ignore */ } }
      for (i = 0; i < h.length; i++) { try { h[i].close(); } catch (e) { /* ignore */ } }
    });
  }

  // ── Host shell (shared by all methods) ───────────────────────────────────────
  function makeHost(method, status) {
    var connFns = [], connQ = [];
    var shell = {
      method: method, code: null, closed: false, accepting: true, conn: null,
      onConnection: function (fn) {
        if (typeof fn !== 'function') return noop;
        connFns.push(fn);
        if (connQ.length) {
          var q = connQ.splice(0);
          setTimeout(function () { for (var i = 0; i < q.length; i++) deliver(q[i]); }, 0);
        }
        return function () { var i = connFns.indexOf(fn); if (i >= 0) connFns.splice(i, 1); };
      },
      /** false → further join attempts are refused with '이미 게임이 시작된 방이에요' (existing conn unaffected). */
      setAccepting: function (v) { shell.accepting = v !== false; },
      close: function () {
        if (shell.closed) return;
        shell._dispose();
        status('방을 닫았어요', 'closed');
      }
    };
    shell._dispose = function () { // close without a status line (setup failures report their own error)
      if (shell.closed) return;
      shell.closed = true;
      var i = hosts.indexOf(shell); if (i >= 0) hosts.splice(i, 1);
      if (shell.conn) shell.conn.close('local');
      setTimeout(function () { try { if (shell._cleanup) shell._cleanup(); } catch (e) { /* ignore */ } }, CFG.BYE_FLUSH_MS + 50);
    };
    function deliver(conn) {
      if (!connFns.length) { connQ.push(conn); return; }
      var fns = connFns.slice();
      for (var i = 0; i < fns.length; i++) {
        try { fns[i](conn); } catch (e) { report(e, 'net:onConnection'); }
      }
    }
    shell._offer = function (pipe) {
      var why = shell.closed ? 'closed' : !shell.accepting ? 'locked' : (shell.conn && shell.conn.open) ? 'full' : null;
      if (why) {
        try { pipe.send('x' + why); } catch (e) { /* ignore */ }
        setTimeout(function () { try { pipe.close(); } catch (e) { /* ignore */ } }, CFG.BYE_FLUSH_MS);
        return null;
      }
      var conn = makeConn(pipe, 'host', method).conn;
      shell.conn = conn;
      status('친구가 들어왔어요!', 'connected');
      conn.onClose(function (r) {
        if (shell.conn === conn) shell.conn = null;
        if (!shell.closed && shell._onConnClosed) shell._onConnClosed(r);
      });
      deliver(conn);
      return conn;
    };
    hosts.push(shell);
    return shell;
  }

  // ── 'local' — BroadcastChannel ──────────────────────────────────────────────
  // Envelope: {z:'ubzm', k:'probe'|'taken'|'join'|'f', from, to, f}
  var Z = 'ubzm';

  function localHost(opts) {
    var status = statusFn(opts);
    if (!Net.available('local')) return Promise.reject(netError('unsupported'));
    var shell = makeHost('local', status);
    var hostId = rid(), pipes = {}, bc = null;
    shell._cleanup = function () { if (bc) { try { bc.close(); } catch (e) { /* ignore */ } bc = null; } };
    shell._onConnClosed = function () { status('친구가 나갔어요. 다시 기다리는 중… 코드: ' + shell.code, 'waiting'); };

    function post(m) { if (bc) { m.z = Z; m.from = hostId; bc.postMessage(m); } }
    function onMsg(e) {
      var d = e.data;
      if (!d || d.z !== Z || typeof d.from !== 'string' || d.from === hostId) return;
      try {
        if (d.k === 'probe') { post({ k: 'taken', to: d.from }); return; }
        if (d.to !== hostId) {
          if (d.k === 'join' && d.to === 'host' && !shell.closed && !pipes[d.from]) openPipe(d.from);
          return;
        }
        if (d.k === 'f' && pipes[d.from]) pipes[d.from]._in(d.f);
      } catch (err) { report(err, 'net:local'); }
    }
    function openPipe(gid) {
      var out = delayLine(function (f) { if (bc && pipes[gid] === p) post({ k: 'f', to: gid, f: f }); });
      var p = pipes[gid] = {
        maxChunk: 0,
        send: function (f) { if (!bc) throw new Error('channel closed'); out(f); },
        close: function () {                                     // let simulated in-flight frames (bye) leave first
          setTimeout(function () { if (pipes[gid] === p) { delete pipes[gid]; } }, out.drainMs());
        },
        buffered: function () { return 0; }
      };
      p._in = delayLine(function (f) { if (p.onrecv) p.onrecv(f); });
      shell._offer(p);
    }
    function tryCode(n) {
      return new Promise(function (resolve, reject) {
        var code = genCode(), taken = false, ch;
        try { ch = new root.BroadcastChannel(PEER_PREFIX + code); } catch (e) { reject(netError('unsupported', e)); return; }
        ch.onmessage = function (e) {
          var d = e.data;
          if (d && d.z === Z && d.k === 'taken' && d.to === hostId) taken = true;
        };
        ch.postMessage({ z: Z, k: 'probe', from: hostId });
        setTimeout(function () {
          if (taken) {
            try { ch.close(); } catch (e) { /* ignore */ }
            if (n >= 4) reject(netError('id-taken')); else tryCode(n + 1).then(resolve, reject);
            return;
          }
          resolve({ code: code, ch: ch });
        }, 120);
      });
    }
    status('방을 만드는 중…', 'connecting');
    return tryCode(0).then(function (r) {
      if (shell.closed) { try { r.ch.close(); } catch (e) { /* ignore */ } throw netError('cancelled'); }  // closed during the probe
      bc = r.ch;
      bc.onmessage = onMsg;
      shell.code = r.code;
      status('같은 기기의 다른 창에서 참가를 기다리는 중… 코드: ' + r.code, 'waiting');
      return shell;
    }, function (e) { shell._dispose(); status(e.message, 'error'); throw e; });
  }

  function localJoin(code, opts) {
    var status = statusFn(opts);
    if (!Net.available('local')) return Promise.reject(netError('unsupported'));
    var c = normalizeCode(code);
    if (!c) return Promise.reject(netError('bad-code'));
    var bc, gid = rid(), hostId = null, settled = false, joinTimer = null, giveUp = null, made = null;
    try { bc = new root.BroadcastChannel(PEER_PREFIX + c); } catch (e) { return Promise.reject(netError('unsupported', e)); }
    status('방을 찾는 중…', 'connecting');
    var out = delayLine(function (f) { if (bc) bc.postMessage({ z: Z, k: 'f', from: gid, to: hostId, f: f }); });
    var inp = delayLine(function (f) { if (pipe.onrecv) pipe.onrecv(f); });
    var pipe = {
      maxChunk: 0,
      send: function (f) {
        if (!bc) throw new Error('channel closed');
        out(f);
      },
      close: function () { var ms = out.drainMs(); if (ms > 0) setTimeout(cleanup, ms + 5); else cleanup(); },
      buffered: function () { return 0; }
    };
    function cleanup() {
      clearInterval(joinTimer); clearTimeout(giveUp);
      if (bc) { try { bc.close(); } catch (e) { /* ignore */ } bc = null; }
      out.clear(); inp.clear();
    }
    var connP = quiet(new Promise(function (resolve, reject) {
      made = makeConn(pipe, 'guest', 'local');
      bc.onmessage = function (e) {
        var d = e.data;
        if (!d || d.z !== Z || d.to !== gid || d.k !== 'f') return;      // not addressed to me → ignore
        if (!hostId) hostId = d.from;
        if (d.from !== hostId) return;                                   // a different host → ignore
        clearInterval(joinTimer);
        inp(d.f);
      };
      function sendJoin() { if (bc && !hostId) bc.postMessage({ z: Z, k: 'join', from: gid, to: 'host' }); }
      sendJoin();
      joinTimer = setInterval(sendJoin, 400);
      giveUp = setTimeout(function () { fail(netError(hostId ? 'timeout' : 'not-found')); }, CFG.LOCAL_JOIN_MS);
      made.ready.then(function (conn) {
        if (settled) return;
        settled = true; clearTimeout(giveUp);
        status('연결됐어요!', 'connected');
        resolve(conn);
      }, fail);
      function fail(e) {
        if (settled) return;
        settled = true;
        made.conn.close('local');
        cleanup();
        status(e.message, 'error');
        reject(e);
      }
      pipe._fail = fail;
    }));
    return Promise.resolve({
      method: 'local', code: c, conn: connP,
      close: function () { if (settled) made.conn.close('local'); else pipe._fail(netError('cancelled')); }
    });
  }

  // ── SDP blobs for 'manual' ──────────────────────────────────────────────────
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var B64R = {};
  (function () { for (var i = 0; i < 64; i++) B64R[B64[i]] = i; B64R['+'] = 62; B64R['/'] = 63; })();
  function b64e(u8) {
    var s = '', i, n, len = u8.length;
    for (i = 0; i + 2 < len; i += 3) {
      n = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2];
      s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
    }
    if (len - i === 1) { n = u8[i] << 16; s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63]; }
    else if (len - i === 2) { n = (u8[i] << 16) | (u8[i + 1] << 8); s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63]; }
    return s;
  }
  function b64d(s) {
    s = s.replace(/=+$/, '');
    if (s.length % 4 === 1) return null;
    var out = new Uint8Array(Math.floor(s.length * 3 / 4)), o = 0, buf = 0, bits = 0, i, v;
    for (i = 0; i < s.length; i++) {
      v = B64R[s[i]];
      if (v === undefined) return null;
      buf = ((buf << 6) | v) & 0xffffff; bits += 6;
      if (bits >= 8) { bits -= 8; out[o++] = (buf >> bits) & 255; }
    }
    return out.subarray(0, o);
  }
  function utf8(s) { return new root.TextEncoder().encode(s); }
  function unutf8(b) { return new root.TextDecoder('utf-8', { fatal: true }).decode(b); }
  function streamSupported(Ctor) {
    if (typeof Ctor !== 'function' || typeof root.Blob !== 'function' || typeof root.Response !== 'function') return false;
    try { new Ctor('deflate-raw'); return true; } catch (e) { return false; }
  }
  function viaStream(u8, ts) {
    return new root.Response(new root.Blob([u8]).stream().pipeThrough(ts)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  // Tiny raw-inflate (RFC 1951) for browsers without DecompressionStream('deflate-raw'). Throws on bad input.
  var LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var CLORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function inflateRawJS(src, maxOut) {
    maxOut = maxOut || 1 << 22;
    var out = [], pos = 0, bitbuf = 0, bitcnt = 0;
    function bits(n) {
      while (bitcnt < n) {
        if (pos >= src.length) throw new Error('inflate: unexpected end');
        bitbuf |= src[pos++] << bitcnt; bitcnt += 8;
      }
      var v = bitbuf & ((1 << n) - 1);
      bitbuf >>>= n; bitcnt -= n;
      return v;
    }
    function build(lengths, n) {
      var count = [], offs = [], symbol = [], i;
      for (i = 0; i < 16; i++) count[i] = 0;
      for (i = 0; i < n; i++) count[lengths[i]]++;
      count[0] = 0; offs[1] = 0;
      for (i = 1; i < 15; i++) offs[i + 1] = offs[i] + count[i];
      for (i = 0; i < n; i++) if (lengths[i]) symbol[offs[lengths[i]]++] = i;
      return { count: count, symbol: symbol };
    }
    function decode(h) {
      var code = 0, first = 0, index = 0, len, c;
      for (len = 1; len < 16; len++) {
        code |= bits(1);
        c = h.count[len];
        if (code - c < first) return h.symbol[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      throw new Error('inflate: bad code');
    }
    function codes(lc, dc) {
      var sym, len, dist, k;
      for (;;) {
        sym = decode(lc);
        if (sym < 256) out.push(sym);
        else if (sym === 256) return;
        else {
          sym -= 257;
          if (sym >= 29) throw new Error('inflate: bad length');
          len = LBASE[sym] + bits(LEXT[sym]);
          sym = decode(dc);
          if (sym >= 30) throw new Error('inflate: bad distance');
          dist = DBASE[sym] + bits(DEXT[sym]);
          if (dist > out.length) throw new Error('inflate: distance too far');
          for (k = 0; k < len; k++) out.push(out[out.length - dist]);
        }
        if (out.length > maxOut) throw new Error('inflate: output too large');
      }
    }
    var fixedL = null, fixedD = null, last, type, i;
    do {
      last = bits(1); type = bits(2);
      if (type === 0) {
        bitbuf = 0; bitcnt = 0;
        if (pos + 4 > src.length) throw new Error('inflate: unexpected end');
        var len = src[pos] | (src[pos + 1] << 8), nlen = src[pos + 2] | (src[pos + 3] << 8);
        pos += 4;
        if (len !== (~nlen & 0xffff)) throw new Error('inflate: bad stored block');
        if (pos + len > src.length) throw new Error('inflate: unexpected end');
        for (i = 0; i < len; i++) out.push(src[pos++]);
      } else if (type === 1) {
        if (!fixedL) {
          var l = [];
          for (i = 0; i < 144; i++) l[i] = 8;
          for (; i < 256; i++) l[i] = 9;
          for (; i < 280; i++) l[i] = 7;
          for (; i < 288; i++) l[i] = 8;
          fixedL = build(l, 288);
          var d = []; for (i = 0; i < 30; i++) d[i] = 5;
          fixedD = build(d, 30);
        }
        codes(fixedL, fixedD);
      } else if (type === 2) {
        var nlit = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4, lengths = [], idx, sym, rep, prev;
        if (nlit > 286 || ndist > 30) throw new Error('inflate: bad counts');
        for (i = 0; i < 19; i++) lengths[i] = 0;
        for (i = 0; i < ncode; i++) lengths[CLORDER[i]] = bits(3);
        var lencode = build(lengths, 19);
        lengths = []; idx = 0;
        while (idx < nlit + ndist) {
          sym = decode(lencode);
          if (sym < 16) lengths[idx++] = sym;
          else {
            prev = 0;
            if (sym === 16) { if (idx === 0) throw new Error('inflate: repeat with no first'); prev = lengths[idx - 1]; rep = 3 + bits(2); }
            else if (sym === 17) rep = 3 + bits(3);
            else rep = 11 + bits(7);
            if (idx + rep > nlit + ndist) throw new Error('inflate: too many lengths');
            while (rep--) lengths[idx++] = prev;
          }
        }
        if (!lengths[256]) throw new Error('inflate: no end code');
        codes(build(lengths.slice(0, nlit), nlit), build(lengths.slice(nlit), ndist));
      } else throw new Error('inflate: bad block type');
    } while (!last);
    return new Uint8Array(out);
  }

  function inflateRaw(u8) {
    if (streamSupported(root.DecompressionStream)) return viaStream(u8, new root.DecompressionStream('deflate-raw'));
    return new Promise(function (res) { res(inflateRawJS(u8)); });
  }

  /** {k:'o'|'a', v:1, s:sdp} → 'UBZ1.'+base64url(deflate-raw(json)) (or 'UBZ1P.'+base64url(json) without CompressionStream) */
  function encodeBlob(obj) {
    var bytes = utf8(JSON.stringify(obj));
    var p = streamSupported(root.CompressionStream)
      ? viaStream(bytes, new root.CompressionStream('deflate-raw')).then(function (z) { return 'UBZ1.' + b64e(z); })
      : Promise.reject(new Error('no CompressionStream'));
    return p.catch(function () { return 'UBZ1P.' + b64e(bytes); });
  }
  /** Tolerant decoder: ignores whitespace/line breaks/zero-width chars and surrounding text. Rejects with friendly errors. */
  function decodeBlob(text) {
    return new Promise(function (resolve) {
      if (typeof text !== 'string') throw netError('bad-blob');
      var s = text.replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, '');
      var at = s.indexOf('UBZ1');
      if (at < 0) throw netError(normalizeCode(s) ? 'blob-is-code' : 'bad-blob');
      var m = /^UBZ1(P?)\.([A-Za-z0-9_\-+\/]+)/.exec(s.slice(at));
      var bytes = m && b64d(m[2]);
      if (!bytes || bytes.length < 8) throw netError('bad-blob');
      resolve(m[1] ? bytes : inflateRaw(bytes));
    }).then(function (bytes) {
      var obj;
      try { obj = JSON.parse(unutf8(bytes)); } catch (e) { throw netError('bad-blob', e); }
      if (!obj || (obj.k !== 'o' && obj.k !== 'a') || typeof obj.s !== 'string' || obj.s.indexOf('v=0') !== 0) throw netError('bad-blob');
      return obj;
    }, function (e) { throw isNetErr(e) ? e : netError('bad-blob', e); });
  }
  Net.encodeBlob = encodeBlob;
  Net.decodeBlob = decodeBlob;
  Net._inflateRawJS = inflateRawJS;
  Net._b64 = { encode: b64e, decode: b64d };

  /** Shrink SDP: drop data-channel-irrelevant lines + optional candidate extensions. */
  function minSdp(sdp) {
    var lines = String(sdp).split(/\r?\n/), out = [], i, l;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || /^a=(extmap-allow-mixed|msid-semantic)/.test(l)) continue;
      if (l.indexOf('a=candidate:') === 0) l = l.replace(/ (generation|network-id|network-cost|ufrag) \S+/g, '');
      out.push(l);
    }
    return out.join('\r\n') + '\r\n';
  }
  Net._minSdp = minSdp;

  function gatherIce(pc, ms) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === 'complete') { res(); return; }
      var done = false, t = setTimeout(fin, ms);
      function fin() {
        if (done) return;
        done = true; clearTimeout(t);
        pc.removeEventListener('icegatheringstatechange', chk);
        pc.removeEventListener('icecandidate', cand);
        res();
      }
      function chk() { if (pc.iceGatheringState === 'complete') fin(); }
      function cand(e) { if (!e.candidate) fin(); }
      pc.addEventListener('icegatheringstatechange', chk);
      pc.addEventListener('icecandidate', cand);
    });
  }

  function dcPipe(dc, pc) {
    var pipe = {
      maxChunk: CFG.CHUNK_BYTES, onrecv: null, onend: null,
      send: function (s) { dc.send(s); },
      buffered: function () { return dc.bufferedAmount; },
      close: function () {
        try { dc.close(); } catch (e) { /* ignore */ }
        try { if (pc) pc.close(); } catch (e) { /* ignore */ }
      }
    };
    dc.onmessage = function (e) { if (pipe.onrecv) pipe.onrecv(typeof e.data === 'string' ? e.data : null); };
    dc.onclose = function () { if (pipe.onend) pipe.onend('closed'); };
    dc.onerror = noop; // a 'close' always follows
    if (pc) pc.addEventListener('connectionstatechange', function () {
      var s = pc.connectionState;
      if ((s === 'failed' || s === 'closed') && pipe.onend) pipe.onend('closed');
    });
    return pipe;
  }

  function waitOpen(dc, pc, ms) {
    return new Promise(function (res, rej) {
      if (dc.readyState === 'open') { res(); return; }
      var t = setTimeout(function () { done(netError('webrtc', 'timeout')); }, ms);
      function st() { if (pc.connectionState === 'failed') done(netError('webrtc', 'ice failed')); }
      function cl() { done(netError('webrtc', 'channel closed')); }
      function op() { done(null); }
      function done(err) {
        clearTimeout(t);
        dc.removeEventListener('open', op); dc.removeEventListener('close', cl);
        pc.removeEventListener('connectionstatechange', st);
        if (err) rej(err); else res();
      }
      dc.addEventListener('open', op); dc.addEventListener('close', cl);
      pc.addEventListener('connectionstatechange', st);
    });
  }

  // ── 'manual' — raw RTCPeerConnection, offer/answer copied by hand ───────────
  function manualHost(opts) {
    var status = statusFn(opts);
    if (!Net.available('manual')) return Promise.reject(netError('unsupported'));
    var pc, dc;
    try {
      pc = new root.RTCPeerConnection({ iceServers: ICE });
      dc = pc.createDataChannel('ubzm', { ordered: true });
    } catch (e) { return Promise.reject(netError('unsupported', e)); }
    var shell = makeHost('manual', status), acceptP = null;
    shell._cleanup = function () { if (!shell.conn) { try { pc.close(); } catch (e) { /* ignore */ } } };
    shell._onConnClosed = function () { // an offer is single-use: the room is spent once its connection ends
      status('연결이 끊겼어요. 방을 새로 만들어 주세요', 'closed');
      shell._dispose();
    };
    shell.acceptAnswer = function (text) {
      if (shell.closed) return quiet(Promise.reject(netError('closed')));
      if (acceptP) return acceptP;
      return quiet(decodeBlob(text).then(function (obj) {
        if (obj.k === 'o') throw netError('blob-is-offer');
        if (acceptP) return acceptP;
        if (pc.signalingState !== 'have-local-offer') throw netError('blob-used');
        acceptP = quiet(pc.setRemoteDescription({ type: 'answer', sdp: obj.s }).then(function () {
          status('친구와 연결하는 중…', 'connecting');
          return waitOpen(dc, pc, CFG.MANUAL_CONNECT_MS);
        }, function (e) {
          acceptP = null; // the answer was unusable; the offer is still valid → allow another paste
          throw netError('bad-blob', e);
        }).then(function () {
          var conn = shell._offer(dcPipe(dc, pc));
          if (!conn) throw netError('closed');
          return conn;
        }).catch(function (e) {
          if (e.code !== 'bad-blob') status(e.message, 'error');
          throw e;
        }));
        return acceptP;
      }));
    };
    status('연결 정보를 만드는 중…', 'connecting');
    return pc.createOffer()
      .then(function (o) { return pc.setLocalDescription(o); })
      .then(function () { return gatherIce(pc, CFG.ICE_WAIT_MS); })
      .then(function () { return encodeBlob({ k: 'o', v: 1, s: minSdp(pc.localDescription.sdp) }); })
      .then(function (blob) {
        if (shell.closed) throw netError('cancelled');
        shell.code = shell.offer = blob;
        status('초대 코드를 친구에게 보내고, 친구가 보낸 답변 코드를 붙여 넣어 주세요', 'waiting');
        return shell;
      })
      .catch(function (e) {
        var err = isNetErr(e) ? e : netError('webrtc', e);
        shell._dispose();
        try { pc.close(); } catch (x) { /* ignore */ }
        if (err.code !== 'cancelled') status(err.message, 'error');
        throw err;
      });
  }

  function manualJoin(text, opts) {
    var status = statusFn(opts);
    if (!Net.available('manual')) return Promise.reject(netError('unsupported'));
    status('초대 코드를 확인하는 중…', 'connecting');
    return decodeBlob(text).then(function (obj) {
      if (obj.k === 'a') throw netError('blob-is-answer');
      var pc, settled = false, timer, conn = null, fail;
      try { pc = new root.RTCPeerConnection({ iceServers: ICE }); } catch (e) { throw netError('unsupported', e); }
      var connP = quiet(new Promise(function (resolve, reject) {
        fail = function (e) {
          if (settled) return;
          settled = true; clearTimeout(timer);
          try { pc.close(); } catch (x) { /* ignore */ }
          status(e.message, 'error');
          reject(e);
        };
        pc.ondatachannel = function (e) {
          var made = makeConn(dcPipe(e.channel, pc), 'guest', 'manual');
          made.ready.then(function (c) {
            if (settled) { c.close('local'); return; }
            settled = true; clearTimeout(timer); conn = c;
            status('연결됐어요!', 'connected');
            resolve(c);
          }, function (err) { fail(err); });
        };
        timer = setTimeout(function () { fail(netError('timeout')); }, CFG.MANUAL_WAIT_MS);
      }));
      return pc.setRemoteDescription({ type: 'offer', sdp: obj.s })
        .catch(function (e) { throw netError('bad-blob', e); })
        .then(function () { return pc.createAnswer(); })
        .then(function (a) { return pc.setLocalDescription(a); })
        .then(function () { return gatherIce(pc, CFG.ICE_WAIT_MS); })
        .then(function () { return encodeBlob({ k: 'a', v: 1, s: minSdp(pc.localDescription.sdp) }); })
        .then(function (blob) {
          if (settled) throw netError('cancelled');
          status('답변 코드를 호스트에게 보내 주세요. 호스트가 붙여 넣으면 연결돼요', 'waiting');
          return {
            method: 'manual', answer: blob, conn: connP,
            close: function () { if (conn) conn.close('local'); else fail(netError('cancelled')); }
          };
        })
        .catch(function (e) {
          var err = isNetErr(e) ? e : netError('webrtc', e);
          fail(err);
          throw err;
        });
    }, function (e) { status(e.message, 'error'); throw e; });
  }

  // ── 'peer' — PeerJS cloud signaling ─────────────────────────────────────────
  function peerErr(err) {
    switch (err && err.type) {
      case 'peer-unavailable': return netError('not-found', err);
      case 'network': case 'server-error': case 'socket-error': case 'socket-closed':
      case 'ssl-unavailable': case 'disconnected': return netError('server', err);
      case 'browser-incompatible': return netError('unsupported', err);
      case 'unavailable-id': return netError('id-taken', err);
      case 'invalid-id': case 'invalid-key': return netError('config', err);
      case 'webrtc': return netError('webrtc', err);
      default: return netError('error', err);
    }
  }
  Net._peerErr = peerErr;
  function peerOpts() { return { config: { iceServers: ICE }, debug: 0 }; }
  function destroyPeer(peer) { try { if (peer && !peer.destroyed) peer.destroy(); } catch (e) { /* ignore */ } }

  function peerPipe(dc) {
    var outq = null; // PeerJS drops (error event, no throw) anything sent before the DataConnection reports open
    var pipe = {
      maxChunk: CFG.CHUNK_BYTES, json: true, onrecv: null, onend: null,
      send: function (s) { if (dc.open) dc.send(s); else (outq = outq || []).push(s); },
      buffered: function () { var c = dc.dataChannel; return (c ? c.bufferedAmount : 0) + (dc.bufferSize || 0) * 1000; },
      close: function () { try { dc.close(); } catch (e) { /* ignore */ } }
    };
    dc.on('open', function () {
      if (!outq) return;
      var q = outq; outq = null;
      for (var i = 0; i < q.length; i++) dc.send(q[i]);
    });
    dc.on('data', function (d) { if (pipe.onrecv) pipe.onrecv(typeof d === 'string' ? d : null); });
    dc.on('close', function () { if (pipe.onend) pipe.onend('closed'); });
    dc.on('error', noop); // PeerJS emits 'close' after fatal channel errors
    return pipe;
  }

  function peerHost(opts) {
    var status = statusFn(opts);
    if (!Net.available('peer')) return Promise.reject(netError('unsupported'));
    var shell = makeHost('peer', status), peer = null, reconnects = 0;
    shell._cleanup = function () { destroyPeer(peer); };
    shell._onConnClosed = function () { status('친구가 나갔어요. 다시 기다리는 중… 코드: ' + shell.code, 'waiting'); };
    status('서버에 연결하는 중…', 'connecting');
    return new Promise(function (resolve, reject) {
      var settled = false, timer = setTimeout(function () { fail(netError('server', 'timeout')); }, CFG.CONNECT_MS);
      function fail(e) {
        if (settled) return;
        settled = true; clearTimeout(timer);
        destroyPeer(peer);
        shell._dispose();
        status(e.message, 'error');
        reject(e);
      }
      function attempt(n) {
        if (settled) return;
        var code = genCode(), opened = false, p;
        try { p = peer = new root.Peer(PEER_PREFIX + code, peerOpts()); } catch (e) { fail(netError('unsupported', e)); return; }
        p.on('open', function () {
          if (settled || p !== peer) return;
          opened = true; settled = true; clearTimeout(timer);
          shell.code = code;
          status('친구를 기다리는 중… 방 코드: ' + code, 'waiting');
          resolve(shell);
        });
        p.on('error', function (err) {
          if (p !== peer) return;
          if (!opened) {
            if (err && err.type === 'unavailable-id' && n < CFG.PEER_ID_RETRIES) {
              status('방 코드가 겹쳐서 새 코드로 다시 시도하는 중…', 'connecting');
              destroyPeer(p);
              attempt(n + 1);
            } else fail(peerErr(err));
            return;
          }
          // After open: signaling hiccups don't affect an established data channel; 'disconnected' handles reconnects.
        });
        p.on('disconnected', function () {
          if (!opened || shell.closed || p.destroyed) return;
          if (!shell.conn) status('서버와 연결이 끊겨 다시 연결하는 중…', 'connecting');
          var wait = Math.min(15000, 1000 * Math.pow(2, reconnects++));
          setTimeout(function () {
            if (shell.closed || p.destroyed || !p.disconnected) return;
            try { p.reconnect(); } catch (e) { /* ignore */ }
          }, wait);
        });
        p.on('open', function () { if (opened && reconnects) { reconnects = 0; if (!shell.conn) status('친구를 기다리는 중… 방 코드: ' + code, 'waiting'); } });
        p.on('connection', function (dc) {
          if (shell.closed) { try { dc.close(); } catch (e) { /* ignore */ } return; }
          var pipe = peerPipe(dc);
          if (dc.open) shell._offer(pipe); else dc.on('open', function () { shell._offer(pipe); });
        });
      }
      attempt(0);
    });
  }

  function peerJoin(code, opts) {
    var status = statusFn(opts);
    if (!Net.available('peer')) return Promise.reject(netError('unsupported'));
    var c = normalizeCode(code);
    if (!c) return Promise.reject(netError('bad-code'));
    var peer = null, settled = false, conn = null, fail;
    status('서버에 연결하는 중…', 'connecting');
    var connP = quiet(new Promise(function (resolve, reject) {
      var signaled = false;
      var timer = setTimeout(function () { fail(netError(signaled ? 'webrtc' : 'server', 'timeout')); }, CFG.CONNECT_MS);
      fail = function (e) {
        if (settled) return;
        settled = true; clearTimeout(timer);
        destroyPeer(peer);
        status(e.message, 'error');
        reject(e);
      };
      try { peer = new root.Peer(PEER_PREFIX + 'g-' + rid(), peerOpts()); } catch (e) { fail(netError('unsupported', e)); return; }
      peer.on('open', function () {
        if (settled || signaled) return;
        signaled = true;
        status('방을 찾는 중…', 'connecting');
        var dc;
        try { dc = peer.connect(PEER_PREFIX + c, { serialization: 'json', reliable: true }); } catch (e) { fail(netError('webrtc', e)); return; }
        if (!dc) { fail(netError('server')); return; }
        var made = makeConn(peerPipe(dc), 'guest', 'peer');
        made.ready.then(function (cn) {
          if (settled) { cn.close('local'); return; }
          settled = true; clearTimeout(timer); conn = cn;
          status('연결됐어요!', 'connected');
          cn.onClose(function () { setTimeout(function () { destroyPeer(peer); }, CFG.BYE_FLUSH_MS + 100); });
          resolve(cn);
        }, function (e) { fail(e); });
      });
      peer.on('error', function (err) { if (!settled) fail(peerErr(err)); });
    }));
    return Promise.resolve({
      method: 'peer', code: c, conn: connP,
      close: function () { if (conn) conn.close('local'); else fail(netError('cancelled')); }
    });
  }

  // ── Public entry points ─────────────────────────────────────────────────────
  /** → Promise<Host>  Host = { method, code, onConnection(fn), acceptAnswer(blob)? (manual), setAccepting(v), close() } */
  Net.host = function (method, opts) {
    var p;
    try {
      p = method === 'peer' ? peerHost(opts) : method === 'manual' ? manualHost(opts) : method === 'local' ? localHost(opts)
        : Promise.reject(netError('unsupported'));
    } catch (e) { p = Promise.reject(isNetErr(e) ? e : netError('error', e)); }
    return p;
  };
  /** → Promise<Join>  Join = { method, answer? (manual), conn: Promise<Conn>, close() } */
  Net.join = function (method, code, opts) {
    var p;
    try {
      p = method === 'peer' ? peerJoin(code, opts) : method === 'manual' ? manualJoin(code, opts) : method === 'local' ? localJoin(code, opts)
        : Promise.reject(netError('unsupported'));
    } catch (e) { p = Promise.reject(isNetErr(e) ? e : netError('error', e)); }
    return p;
  };
  /** Live connections (debug). */
  Net.connections = function () { return live.slice(); };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));

# NET module — `UB.Net` (transport + session)

Files: `js/net/transport.js`, `js/net/session.js` (classic scripts, load after `boot.js`; independent of `js/core`,
`UB.Sim.snapshot` is only looked up at runtime). Harness: `dev/net-test.html`. Tests: `tests/net-*.js`.

Host-authoritative co-op: host (player 0) simulates; guest (player 1) sends commands and renders snapshots.

---

## 1. Integrator quick start (copy-paste into `main.js`)

### Host
```js
var net = { host: null, s: null };

function p2pHost(method) {                                   // UI action 'p2pHost' {method}
  UB.UI.lobby({ role: 'host', method: method, code: null, answer: null, peer: null, error: null,
                ready: { host: false, guest: false } });
  UB.Net.host(method, { onStatus: function (msg, state) {
    UB.UI.lobby({ status: msg, error: state === 'error' ? msg : null });
  } }).then(function (host) {
    net.host = host;
    UB.UI.lobby({ code: host.code });                        // 'ABCDE' (peer/local) or the long offer blob (manual)
    host.onConnection(function (conn) {
      var s = net.s = UB.Net.Session(conn, { role: 'host', name: UB.Save.data.name, diff: lobbyDiff });
      // register handlers in the same tick as creating the session
      s.on('peer',  function (p) { UB.UI.lobby({ peer: p.name, error: null }); });
      s.on('lobby', function (L) { UB.UI.lobby({ diff: L.diff, ready: L.ready }); });
      s.on('cmd',   function (cmd) { if (game) runCommand(game, 1, cmd); });   // always player 1
      s.on('error', function (e) { UB.UI.lobby({ error: e.msg }); });          // version mismatch etc.
      s.on('close', function (e) {
        net.s = null;
        if (e.inGame) { UB.UI.toast('친구 연결이 끊겨 AI가 대신합니다'); botTakesOver(1); }
        else if (e.reason !== 'local') UB.UI.lobby({ peer: null, ready: { host: false, guest: false }, status: e.msg });
      });
    });
  }, function (e) { UB.UI.lobby({ error: e.message }); });   // e.code + friendly Korean e.message
}
// 'p2pAcceptAnswer' {blob} (manual only) — resolves with the Conn once connected (also delivered to onConnection)
net.host.acceptAnswer(blob).catch(function (e) { UB.UI.lobby({ error: e.message }); });
// 'lobbyDiff' {diff}   → net.s.setDiff(diff)          (guest's ready resets so they confirm)
// 'lobbyReady' {v}     → net.s.setReady(v)
// 'lobbyStart'         → var st = net.s && net.s.start();      // null unless the guest is ready
//                        if (st) { net.host.setAccepting(false);
//                                  game = UB.Sim.create({ mode: 'p2p', diff: st.diff, seed: st.seed, names: st.names }); }
// 'lobbyLeave'         → if (net.s) net.s.leave(); net.host.close();

// every frame, after stepping the sim and draining game.events into `drained`:
if (net.s) net.s.hostFrame(game, drained);        // batches events, sends snap{s, ev} at ≤ 20 Hz (UB.Sim.snapshot)
// when the sim emits {t:'end'}:
if (net.s) net.s.end(game.result, game);          // final snapshot + end
// rematch from the result screen:
if (net.s) net.s.toLobby();                       // both sides back to lobby, ready flags cleared
```

### Guest
```js
function p2pJoin(method, code) {                              // UI action 'p2pJoin' {method, code}
  UB.UI.lobby({ role: 'guest', method: method, error: null });
  UB.Net.join(method, code, { onStatus: function (msg, state) {
    UB.UI.lobby({ status: msg, error: state === 'error' ? msg : null });
  } }).then(function (j) {
    net.join = j;                                             // j.close() cancels / leaves
    if (j.answer) UB.UI.lobby({ answer: j.answer });          // manual: show + copy this, the host pastes it
    return j.conn;
  }).then(function (conn) {
    var s = net.s = UB.Net.Session(conn, { role: 'guest', name: UB.Save.data.name });
    s.on('peer',  function (p) { UB.UI.lobby({ peer: p.name }); });
    s.on('lobby', function (L) { UB.UI.lobby({ diff: L.diff, ready: L.ready }); if (view) backToLobby(); });
    s.on('start', function (st) {                            // {seed, diff, names}
      view = UB.Sim.createView(); myIdx = 1;
      UB.Render.setView({ myIdx: 1, mode: 'p2p' }); UB.UI.show('game');
    });
    s.on('snap', function (snap, events) {
      UB.Sim.applySnapshot(view, snap);                       // px,py ← old x,y
      for (var i = 0; i < events.length; i++) dispatchSimEvent(events[i]);   // Render/Audio/UI/bus, myIdx = 1
    });
    s.on('end',   function (result) { showResult(result); });
    s.on('error', function (e) { UB.UI.lobby({ error: e.msg }); });
    s.on('close', function (e) {
      net.s = null;
      if (e.reason !== 'local') { UB.UI.toast(e.msg); UB.UI.show('title'); }   // "호스트와 연결이 끊겼어요"
    });
  }).catch(function (e) { UB.UI.lobby({ error: e.message }); });
}
// lobby: 'lobbyReady' {v} → net.s.setReady(v)
// input/UI command hook: net.s.sendCmd(cmd)           // {c:'summon'} … the host applies it for player 1
// every frame: UB.Render.frame(view, net.s.alpha(), dt); UB.UI.update(view, 1, dt);
//              if (net.s.snapAge() > 1500) show '연결이 불안정해요' hint
```
Partner ping for the HUD chip: `net.s.rtt` (ms, smoothed, both roles).

---

## 2. Transport API (`transport.js`)

| call | result |
|---|---|
| `UB.Net.available(method)` | `'peer'` needs `window.Peer`+RTCPeerConnection, `'manual'` RTCPeerConnection, `'local'` BroadcastChannel |
| `UB.Net.host(method, {onStatus})` | `Promise<Host>` |
| `UB.Net.join(method, code, {onStatus})` | `Promise<Join>` — rejects early on a bad code / undecodable blob |
| `UB.Net.normalizeCode(str)` | `'ab cde'`, `'ubzm-ABCDE'`, `'…?join=ABCDE'` → `'ABCDE'`, else `null` |
| `UB.Net.errorText(code)`, `UB.Net.reasonText(reason)` | Korean texts |

`onStatus(msg, state)`: `msg` is a ready-to-show Korean line, `state` ∈ `connecting | waiting | connected | error | closed`.

**Host** `{ method, code, onConnection(fn) → unsub, acceptAnswer(blob) → Promise<Conn> (manual), setAccepting(bool), close(), closed, conn }`
- `code`: 5-char room code (`peer`, `local`) or the `UBZ1.…` offer blob (`manual`).
- One guest at a time; extra joiners are refused (`full`), or `locked` after `setAccepting(false)`.
  `peer`/`local` accept a new guest after the current one leaves; a `manual` host is single-use (make a new one).
- Connections arriving before `onConnection` is registered are queued.

**Join** `{ method, code?, answer? (manual), conn: Promise<Conn>, close() }` — `conn` rejects with a friendly error
(`not-found`, `full`, `server`, `timeout`, `cancelled`, …). Internal promises never cause unhandled rejections.

**Conn** `{ send(obj) → bool, onMessage(fn) → unsub, onClose(fn) → unsub, close(reason?), open, rtt, rttLast,
buffered, closeReason, method, role, stats }`
- JSON messages, ordered + reliable. Payloads above ~15 KB on the wire are chunked and reassembled (≤ 16 MB).
- Heartbeat: ping every 1 s, smoothed RTT (`rtt`, EMA 0.2), **8 s silence → close('timeout')**; timer suspension
  (background tab) gets a grace period. `close()` sends `bye`; `pagehide` closes every live conn cleanly.
- `onClose(fn(reason))` fires exactly once per handler (also if registered late), **including for local close**:
  `reason` ∈ `local | bye | timeout | closed | error`. `send()` after close returns `false`.
- Messages arriving before the first `onMessage` handler are queued and flushed asynchronously.

Error codes (`e.code` → `e.message`): `not-found` 방을 찾을 수 없어요. 코드를 확인해 주세요 · `server` 서버에 연결할 수
없어요. 수동 연결을 이용해 보세요 · `timeout` · `unsupported` · `bad-code` · `bad-blob` · `blob-is-offer` /
`blob-is-answer` / `blob-is-code` (wrong code pasted in the wrong box) · `blob-used` · `full` · `locked` · `closed` ·
`cancelled` · `webrtc` (direct P2P failed — suggests same Wi-Fi / another method) · `id-taken` · `config` · `error`.

Methods:
- **peer** — PeerJS 1.5.5, host id `ubzm-<CODE>` (retries up to 5 new codes on `unavailable-id`), guest id
  `ubzm-g-<random>` (no HTTP id fetch), `serialization:'json', reliable:true`, STUN google×2 + cloudflare, 12 s connect
  timeout, signaling drop after open → auto `reconnect()` with backoff (data channel unaffected).
- **manual** — offer/answer = `'UBZ1.' + base64url(deflate-raw(JSON{k:'o'|'a', v:1, s:sdp}))` (~540 chars) via
  CompressionStream, fallback `'UBZ1P.' + base64url(json)`; decoding falls back to a built-in JS inflate. ICE gathering
  waits for complete or 3 s. Decoder ignores whitespace/line breaks/zero-width chars/surrounding text and accepts std
  base64. The guest's connection waits up to 10 min for the host to paste the answer (verified: 20 s delay works).
- **local** — `BroadcastChannel('ubzm-<CODE>')`, code-collision probe, join/accept handshake, frames addressed by
  random ids; third parties and junk are ignored.

### Link simulator (test only, `local`)
`?lag=L&jitter=J&loss=P` in the page URL (or `UB.Net.simLink({lag, jitter, loss})`, `simLink(null)` = off; `loss` 0..1
or a percentage) delays every frame this endpoint **sends or receives** by `L/2 + U(0, J)` ms through an in-order
delay line — a reliable, ordered channel never reorders, so a late frame holds back the frames behind it. A "lost"
frame (probability P) is redelivered one retransmit round later (`L + J + 60` ms) and stalls everything queued
behind it (SCTP head-of-line blocking). With one side simulated, RTT ≈ L + J. `close()` waits for in-flight frames so
`bye` still arrives. `Net._delayLine(fn)` is exposed for unit tests. Used by `tests/net-smooth.js` and
`dev/net-test.html` (shows the active settings next to the version).

---

## 3. Session API (`session.js`)

`UB.Net.Session(conn, opts)` (`new` optional). `opts`: `role:'host'|'guest'`, `name`, `diff` (host initial), `ready`
(host initial), `snapshot: fn(game)→snap` (host; default `UB.Sim.snapshot`), `version`/`protocol` (test overrides).

Properties: `role`, `myIdx` (0/1), `state` (`handshake → lobby → game → ended → lobby…`, `closed`), `name`, `peerName`,
`lobby {diff, ready:{host,guest}, names:{host,guest}}`, `startInfo`, `result`, `error`, `rtt`, `open`, `stats`,
`cmdN` (guest: number of the last command sent this game, 0 at start),
`snaps {prev, cur, interval}` (guest; `cur/prev = {s, ev, n, at, a}` with `at` = `performance.now()` arrival, `a` = ack).

- **Same nickname** (two tabs of one browser profile share the saved name — '같은 기기'): the host labels the guest
  `"<name> 2P"` (base trimmed so the label fits `NAME_MAX`); the label reaches the guest in `lobby{names}` /
  `start{names}` (`lobby.names.guest`), the guest's own `name` is unchanged.
- **Command ack**: every `snap` carries `a` = the highest command `n` the host has *handled* before taking that
  snapshot (run, refused, malformed or flood-dropped — all count), so the guest knows the snapshot already shows that
  command's outcome. main uses it to drop repeat taps of one-shot commands while the first is in flight.

| method | role | notes |
|---|---|---|
| `on(type, fn) → unsub`, `off`, `once` | both | |
| `setReady(v)` | both | guest → host is authoritative and echoes `lobby` |
| `setDiff(d)` | host | validated against `UB.Data.DIFF_LIST` (fallback easy/normal/hard/hell); resets guest ready |
| `canStart()` / `start({seed?, force?}) → {seed, diff, names} \| null` | host | needs guest ready unless `force` |
| `hostFrame(game, events, nowMs?) → bool` | host | call every frame; ≤ 20 Hz; defers while `conn.buffered` > 256 KB (events keep batching; cosmetic `atk/hit/chain/aoe/coin/stone` — also main's packed `[number…]` / `a h c o` arrays — trimmed first past 4000 pending) |
| `pushEvents(evs)`, `flush(game, force?)` | host | low-level parts of `hostFrame`; objects, packed arrays and bare finite numbers (the app's tick markers) pass through |
| `end(result, game?)`, `toLobby()` | host | |
| `sendCmd(cmd) → bool` | guest | only in state `game` |
| `alpha(nowMs?)` → 0..1 | guest | `(now − cur.at) / smoothed snapshot interval` (simple interpolation; main uses its own playout buffer instead) |
| `snapAge(nowMs?)` | guest | ms since the latest snapshot (`Infinity` before the first one of a game; main counts from the game start instead and asks only while `state === 'game'`) |
| `emote(e)` | both | lobby/game passthrough (in game prefer sim cmd `{c:'emote', e}`) |
| `leave()` / `close()` | both | bye + close (`close` event with reason `local`) |

Events (`on(type, fn)`) — remote-originated except `lobby`/`state`, which fire for every change:

| type | args | |
|---|---|---|
| `peer` | `{name, idx}` | handshake done |
| `lobby` | `{diff, ready:{host,guest}, names:{host,guest}}` | any lobby change (local or remote) |
| `state` | `(state, prev)` | |
| `start` | `{seed, diff, names:[host, guest]}` | **guest only** (host uses `start()`'s return value) |
| `cmd` | `(cmd, {n})` | host only; validated `{c:string}`; flood guard 30/s, burst 60 |
| `snap` | `(snapshot, events[], {n, at, a})` | guest only; stale/out-of-order dropped; `a` = command ack |
| `end` | `(result)` | guest only |
| `emote` | `{e, p}` | `p` = sender's player index |
| `error` | `{code, msg}` | fatal: `version`, `handshake` (10 s), `rejected`; `close` follows |
| `close` | `{reason, msg, remote, inGame}` | once; `msg` is role-aware Korean ("친구가 방을 나갔어요", "호스트와 연결이 끊겼어요", version text…) |

Wire messages: `hello{ver,proto,name}` → `welcome{idx:1,name,ver,proto}` | `reject{code,ver,proto}` ·
`lobby{diff,ready,names}` · `ready{v}` · `start{seed,diff,names}` · `cmd{cmd,n}` · `snap{n,s,ev,a}` · `end{r}` ·
`emote{e}`. Unknown types are ignored (apps may share the conn, e.g. the harness's `nt-*` messages). Version check:
`UB.PROTOCOL` and `UB.VERSION` must match exactly; both sides show
"친구와 게임 버전이 달라요 (내 버전 … · 상대 …). 둘 다 새로고침해 주세요" (when only the protocol differs the
versions are shown with it, e.g. "1.0.0 p1 · 상대 1.0.0 p2").

---

## 4. Deviations from DESIGN.md §6.5
- `ping/pong/bye` live in the transport framing (every Conn), not as session messages; `session.rtt` reads `conn.rtt`.
- `join()` resolves as soon as the attempt is set up; the connection is `join.conn` (a Promise). Added `join.close()`.
- `acceptAnswer()` resolves with the Conn when the channel is open (not merely when the answer is applied).
- `lobby` also carries `names`; added `reject`, `toLobby()` (rematch), `setAccepting()`, host `close()`.
- `snap` also carries the command ack `a`; a guest whose nickname equals the host's is labelled `"<name> 2P"`.
- `start`/`end`/`cmd`/`snap` events are delivered only to the side that did not originate them.
- Conn `onClose` also fires for a local `close()` (reason `'local'`) — filter it in UI handlers.
- The UI's `code` field holds the offer blob for manual hosts; `answer` holds the guest's answer blob.

## 5. Limitations
- No mid-game rejoin: a dropped guest is replaced by the bot; a dropped host ends the guest's game.
- No TURN server: strict/symmetric NATs can fail (`webrtc` error → suggest same Wi-Fi or another method).
  `peer` depends on the public PeerJS cloud (unreachable in this sandbox → fails in ~0.3 s, or 12 s if it hangs).
- `local` is for two windows of one browser; a hidden tab pauses `requestAnimationFrame`, so keep both visible.
- Snapshot size is whatever `UB.Sim.snapshot` returns (~13 KB for 200 monsters in the harness → ~260 KB/s at 20 Hz);
  over `peer` the PeerJS json double-encoding chunks such snapshots into 2 frames (handled transparently).
  In the real game (main's packing + adaptive rate) late 3x co-op is ≈ 84 KB/s, normal play 20–35 KB/s (main.md).
- A backgrounded phone browser may freeze timers/sockets; the partner then sees a timeout after ~8 s.

## 6. How to test
```
node unbbal/tests/net-unit.js        # Node: codec, JS inflate vs zlib, chunking, heartbeat, session (+ cmd ack, "2P" label) fuzz, local, link simulator (30 tests, ~12 s)
node unbbal/tests/net-e2e.js         # Playwright: local + manual + peer (+PeerJS mock, hang) — 53 checks, ~135 s
     [--only local|manual|peer] [--game-ms 20000]
node unbbal/tests/net-ui.js [outDir] # click-driven harness run + screenshots (desktop/local, phone/manual)
node unbbal/tests/net-smooth.js      # real game: guest motion smoothness / aim / numbers under simulated lag (main.md)
node unbbal/tests/net-bw.js          # real game: host→guest KB/s + guest kill-pop sync per packing variant (main.md)
```
e2e/ui start `tools/serve.js` on `PORT` (default 8104) if nothing is listening. `tests/net-peermock.js` is a
PeerJS-API stand-in (json 16300-byte limit, id clashes, peer-unavailable, hung signaling) used to cover the `peer`
path offline. Manual harness: open `http://localhost:8104/dev/net-test.html` — two panels (each = one player);
use both in one tab (⚡ 연결 + 게임) or panel A in two tabs/devices; `?join=CODE&m=local` auto-joins.

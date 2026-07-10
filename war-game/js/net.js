'use strict';
/* 🌐 P2P 멀티플레이 (PeerJS/WebRTC)
   호스트가 시뮬레이션 전체를 돌리고, 게스트는 명령만 보내고 스냅샷을 받아 그린다. */

const NET = {
  role: null,   // 'host' | 'guest' | null
  peer: null,
  conn: null,
  snapT: 0,
  hb: null,     // 하트비트 타이머
  lastRx: 0,
  PREFIX: 'vwar25-',
  CHARS: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',

  makeCode() {
    let c = '';
    for (let i = 0; i < 4; i++) c += this.CHARS[(Math.random() * this.CHARS.length) | 0];
    return c;
  },

  // 기본은 PeerJS 공용 클라우드 서버. window.PEER_OPTS로 자체 서버 지정 가능.
  newPeer(id) {
    const opts = window.PEER_OPTS;
    return id !== undefined ? new Peer(id, opts) : new Peer(opts);
  },

  ensurePeerJs() {
    if (typeof Peer === 'undefined') {
      alert('멀티플레이 모듈(PeerJS)을 불러오지 못했습니다.\n인터넷 연결을 확인해 주세요.');
      return false;
    }
    return true;
  },

  // ===== 방 만들기 =====
  host() {
    if (!this.ensurePeerJs()) return;
    this.leave();
    this.role = 'host';
    $('menu').classList.add('hidden');
    $('lobby').classList.remove('hidden');
    $('lobbyHost').classList.remove('hidden');
    $('lobbyJoin').classList.add('hidden');
    $('roomCode').textContent = '----';
    $('hostStatus').innerHTML = '서버 연결 중<span class="dots"></span>';
    this.tryHostCode();
  },

  tryHostCode() {
    const code = this.makeCode();
    const peer = this.newPeer(this.PREFIX + code);
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      $('roomCode').textContent = code;
      $('hostStatus').innerHTML = '상대를 기다리는 중<span class="dots"></span>';
    });

    peer.on('connection', conn => {
      if (this.conn) { conn.close(); return; } // 자리는 하나뿐
      this.conn = conn;
      this.wire(conn);
      conn.on('open', () => this.startMatch());
    });

    peer.on('error', err => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id') { this.tryHostCode(); return; } // 코드 충돌 → 재발급
      $('hostStatus').textContent = '⚠️ 연결 오류: ' + err.type;
    });
  },

  // ===== 참가하기 =====
  join(code) {
    if (!this.ensurePeerJs()) return;
    if (!code || code.length < 4) { $('joinStatus').textContent = '코드 4글자를 입력하세요'; return; }
    this.leave();
    this.role = 'guest';
    $('joinStatus').innerHTML = '접속 중<span class="dots"></span>';

    const peer = this.newPeer();
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(this.PREFIX + code, { reliable: true });
      this.conn = conn;
      this.wire(conn);
    });

    peer.on('error', err => {
      if (this.peer !== peer) return;
      this.role = 'guest'; // leave()가 안 불렸다면 유지
      $('joinStatus').textContent = err.type === 'peer-unavailable'
        ? '⚠️ 방을 찾을 수 없어요. 코드를 확인하세요.'
        : '⚠️ 연결 오류: ' + err.type;
    });
  },

  // ===== 공통 =====
  wire(conn) {
    conn.on('data', d => this.onData(d));
    conn.on('close', () => this.onDrop());
    conn.on('error', () => this.onDrop());
  },

  startMatch() {
    newGame('host');
    this.snapT = 0;
    this.send({ t: 'start' });
    enterGame();
    this.send({ t: 'snap', s: this.makeSnap() });
    this.startHeartbeat();
  },

  // 탭이 백그라운드여도 연결 유지 확인이 되도록 setInterval 사용
  startHeartbeat() {
    if (this.hb) clearInterval(this.hb);
    this.lastRx = Date.now();
    this.hb = setInterval(() => {
      this.send({ t: 'ping' });
      if (this.lastRx && Date.now() - this.lastRx > 10000) this.onDrop();
    }, 2000);
  },

  restart() {
    if (this.role !== 'host') return;
    this.startMatch();
  },

  send(o) {
    if (this.conn && this.conn.open) this.conn.send(o);
  },

  leave() {
    if (this.hb) { clearInterval(this.hb); this.hb = null; }
    if (this.conn) { try { this.conn.close(); } catch (e) {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
    this.role = null;
    this.lastRx = 0;
  },

  onDrop() {
    if (!this.role) return;
    const inGame = game && !game.over;
    this.leave();
    if (inGame) {
      game.over = { winner: MYSIM };
      $('overTitle').textContent = '🔌 연결 끊김';
      $('overStats').innerHTML = '상대와의 연결이 끊어졌습니다.';
      $('btnAgain').classList.add('hidden');
      $('overNote').classList.add('hidden');
      $('gameover').classList.remove('hidden');
    } else if (!$('lobby').classList.contains('hidden')) {
      $('hostStatus').textContent = '⚠️ 상대가 나갔습니다.';
      $('joinStatus').textContent = '⚠️ 연결이 끊어졌습니다.';
    }
  },

  // ===== 메시지 처리 =====
  onData(d) {
    if (!d || typeof d !== 'object') return;
    this.lastRx = Date.now();
    switch (d.t) {
      case 'ping':
        break;
      case 'start':
        if (this.role === 'guest') {
          newGame('guest');
          enterGame();
          this.startHeartbeat();
        }
        break;
      case 'snap':
        if (this.role === 'guest' && game && game.mode === 'guest') this.applySnap(d.s);
        break;
      case 'cmd':
        if (this.role === 'host' && game && !game.over) this.applyCmd(d);
        break;
      case 'emote':
        if (game) showEmote(this.role === 'host' ? 'e' : 'p', String(d.e).slice(0, 4));
        break;
      case 'over':
        if (this.role === 'guest' && game && !game.over) {
          game.over = { winner: d.winner };
          SND.play(d.winner === MYSIM ? 'win' : 'lose');
          showGameOver(d.winner, d.stats, d.time);
        }
        break;
    }
  },

  applyCmd(d) {
    switch (d.a) {
      case 'build': tryBuild('e', d.i | 0, String(d.b)); break;
      case 'sell': trySell('e', d.i | 0); break;
      case 'train': tryTrain('e', String(d.u)); break;
      case 'research': tryResearch('e'); break;
      case 'nuke': tryNuke('e'); break;
      case 'surrender': gameOver('p'); break;
    }
  },

  // ===== 호스트: 스냅샷 송신 =====
  hostTick(raw) {
    this.snapT += raw;
    if (this.snapT < 0.1) return;
    this.snapT = 0;
    this.send({ t: 'snap', s: this.makeSnap() });
  },

  makeSnap() {
    const g = game, R = Math.round;
    const side = sd => {
      const s = g.sides[sd];
      return {
        m: R(s.money),
        hq: R(s.hq),
        dis: s.disabled,
        pl: s.plots.map(t => (t ? t.b : 0)),
        q: s.queue.map(x => [x.u, R(x.t * 10) / 10, x.total]),
        net: R((incomeOf(sd) - upkeepOf(sd)) * 10) / 10,
        nk: [s.nukeResearching ? 1 : 0, R(s.nukeProg * 10) / 10, s.nukeResearched ? 1 : 0, R(s.nukeCd * 10) / 10],
      };
    };
    const fx = g.netFx;
    g.netFx = [];
    return {
      p: side('p'),
      e: side('e'),
      u: g.units.map(u => [u.id, u.side, u.type, R(u.x), R(u.y), R(u.hp), u.maxHp]),
      pr: g.projs.map(p => [R(p.x), R(p.y), R(p.tx), R(p.ty), p.aoe ? 1 : 0]),
      ms: g.missiles.map(m => [m.side, R(m.x), R(m.y), R(m.vx), R(m.vy)]),
      fx,
    };
  },

  // ===== 게스트: 스냅샷 적용 =====
  applySnap(s) {
    if (!s) return;
    for (const sd of ['p', 'e']) {
      const src = s[sd], dst = game.sides[sd];
      dst.money = src.m;
      dst.hq = src.hq;
      dst.disabled = src.dis;
      for (let i = 0; i < PLOTN; i++) {
        const b = src.pl[i];
        if (!b) dst.plots[i] = null;
        else if (!dst.plots[i] || dst.plots[i].b !== b) dst.plots[i] = { b, cd: 0 };
      }
      dst.queue = src.q.map(x => ({ u: x[0], t: x[1], total: x[2] }));
      if (src.nk) {
        dst.nukeResearching = !!src.nk[0];
        dst.nukeProg = src.nk[1];
        dst.nukeResearched = !!src.nk[2];
        dst.nukeCd = src.nk[3];
      }
      if (sd === MYSIM) game.netView = src.net;
    }

    // 유닛 동기화 (id 기준)
    const seen = new Set();
    for (const row of s.u) {
      const [id, side, type, x, y, hp, maxHp] = row;
      seen.add(id);
      let u = game.units.find(v => v.id === id);
      if (!u) {
        u = { id, side, type, x, y, tx: x, ty: y, hp, maxHp };
        game.units.push(u);
        if (side === MYSIM) SND.play('spawn');
      } else {
        u.tx = x; u.ty = y; u.hp = hp; u.maxHp = maxHp;
      }
    }
    for (let i = game.units.length - 1; i >= 0; i--) {
      const u = game.units[i];
      if (!seen.has(u.id)) {
        boom(u.x, u.y - 10);
        SND.play('death');
        game.units.splice(i, 1);
      }
    }

    game.projs = s.pr.map(p => ({ x: p[0], y: p[1], tx: p[2], ty: p[3], aoe: p[4] || 0 }));
    game.missiles = (s.ms || []).map(m => ({ side: m[0], x: m[1], y: m[2], vx: m[3], vy: m[4] }));
    for (const f of (s.fx || [])) {
      if (f.k === 'nuke') nukeBoom(f.x, f.y);
    }
  },

  // ===== 게스트: 프레임 보간 =====
  lerp(raw) {
    const k = Math.min(1, raw * 12);
    for (const u of game.units) {
      if (u.tx === undefined) continue;
      u.x += (u.tx - u.x) * k;
      u.y += (u.ty - u.y) * k;
    }
    // 생산 진행바를 스냅샷 사이에도 부드럽게
    for (const sd of ['p', 'e']) {
      const q = game.sides[sd].queue[0];
      if (q && !game.sides[sd].disabled) q.t = Math.max(0, q.t - raw);
    }
  },
};

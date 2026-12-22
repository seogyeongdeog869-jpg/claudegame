'use strict';
/* =========================================================
   net: 멀티플레이 (호스트 권한형)
   - room 모드: Claude 아티팩트의 room 기능으로 중계 (링크/QR로 자동 참가)
   - rtc 모드 : WebRTC 데이터채널 직접 P2P (초대 코드 / 초대 링크 교환)
   ========================================================= */
const NET = {
  mode: null, myId: null, hostId: null, room: null, nr: null, code: null,
  qb: [], qt: new Map(), rtcPeers: new Map(), rtcSeq: 0, pendingPc: null, flushT: 0, snapT: 0, stT: 0, helloT: 0, joined: false, roomApi: undefined,

  // ---------- 송신 API ----------
  sendTo(pid, m){ if (G.role !== 'host' || !pid) return; m.to = pid; if (this.mode === 'room') this.qb.push(m); else { let q = this.qt.get(pid); if (!q){ q = []; this.qt.set(pid, q); } q.push(m); } },
  broadcast(m){ if (G.role === 'host') this.qb.push(m); },
  toHost(m){ if (G.role === 'guest') this.qb.push(m); },

  // ---------- 매 프레임 ----------
  tick(dt){
    if (G.role === 'solo') return;
    const rate = this.mode === 'room' ? 0.1 : 0.05;
    if (G.role === 'host'){
      this.snapT -= dt; if (this.snapT <= 0){ this.snapT = rate; this.qb.push(buildSnap()); }
    } else if (G.role === 'guest' && G.me){
      if (!this.joined){ this.helloT -= dt; if (this.helloT <= 0){ this.helloT = 1.5; this.sendHello(); } }
      this.stT -= dt; if (this.stT <= 0 && this.joined){ this.stT = 0.1; const p = G.me;
        this.qb.push({t:'st', x: p.x | 0, y: p.y | 0, a: +p.ang.toFixed(2), w: p.weapon, hp: Math.round(p.hp), mh: maxHp(p), lv: p.lvl, d: p.dead ? 1 : 0, j: p.jacket, n: p.name}); }
    }
    this.flushT -= dt; if (this.flushT <= 0){ this.flushT = rate; this.flush(); }
  },
  sendHello(){ const p = G.me; this.qb.push({t:'hello', n: p.name, j: p.jacket, lv: p.lvl, job: p.job}); },
  flush(){
    if (this.mode === 'room'){
      if (!this.nr || !this.qb.length) return;
      const packets = pack(this.qb, 3500); let sent = 0;
      while (packets.length && sent < 6){ const pk = packets.shift(); this.nr.emit('g', {m: pk}).catch(() => {}); sent++; }
      this.qb = packets.flat();
    } else if (this.mode === 'rtc'){
      if (G.role === 'host'){
        for (const [id, peer] of this.rtcPeers){
          const q = this.qb.concat(this.qt.get(id) || []); this.qt.set(id, []);
          if (q.length && peer.dc && peer.dc.readyState === 'open'){ for (const pk of pack(q, 60000)) try { peer.dc.send(JSON.stringify({m: pk})); } catch (e){} }
        }
        this.qb = [];
      } else {
        const peer = this.rtcPeers.get('host');
        if (this.qb.length && peer && peer.dc && peer.dc.readyState === 'open'){ for (const pk of pack(this.qb, 60000)) try { peer.dc.send(JSON.stringify({m: pk})); } catch (e){} this.qb = []; }
      }
    }
  },

  // ---------- 수신 ----------
  onPacket(pk, from){
    if (!pk || !Array.isArray(pk.m)) return;
    for (const m of pk.m){
      if (!m || typeof m.t !== 'string') continue;
      try {
        if (G.role === 'host') hostRecv(m, from);
        else if (G.role === 'guest'){
          if (this.hostId && from !== this.hostId) continue;          // 다른 게스트의 메시지는 무시
          if (m.to && this.mode === 'room' && m.to !== this.myId) continue;   // rtc는 채널 자체가 1:1
          guestRecv(m, from);
        }
      } catch (e){ console.warn('net msg error', m.t, e); }
    }
  },

  // ---------- room 모드 ----------
  async getRoom(){
    if (this.roomApi !== undefined) return this.roomApi;
    try { this.roomApi = (window.claude && claude.use) ? await Promise.race([claude.use('room'), new Promise(r => setTimeout(() => r(null), 8000))]) : null; }
    catch (e){ this.roomApi = null; }
    return this.roomApi;
  },
  async joinRoom(code){
    const room = await this.getRoom(); if (!room) throw new Error('room 기능을 쓸 수 없는 환경입니다');
    this.nr = await room.join('ld-' + code); this.mode = 'room'; this.code = code;
    this.nr.on('g', msg => { if (msg.isMe && msg.sameTab) return; this.onPacket(msg.data, msg.peer); });
    this.nr.onPeers(ch => {
      const me = ch.peers.find(p => p.sameTab); if (me) this.myId = me.peer;
      for (const p of ch.left){
        if (G.role === 'host' && G.players.has(p.peer)) dropPlayer(p.peer);
        if (G.role === 'guest' && p.peer === this.hostId) disconnected('호스트가 떠났습니다');
      }
    });
    // 내 peer 라벨 확보
    for (let k = 0; k < 30 && !this.myId; k++){ const me = this.nr.peers().find(p => p.sameTab); if (me) this.myId = me.peer; else await new Promise(r => setTimeout(r, 100)); }
  },
  async hostRoom(){
    const code = Math.random().toString(36).slice(2, 7).replace(/[^a-z0-9]/g, 'x');
    await this.joinRoom(code);
    G.role = 'host'; this.joined = true; this.hostId = this.myId;
    G.players.delete(G.me.id); G.me.id = this.myId || 'host'; G.players.set(G.me.id, G.me);
    return code;
  },
  async guestRoom(code){ await this.joinRoom(code); G.role = 'guest'; this.joined = false; this.helloT = 0; },

  // ---------- rtc 모드 ----------
  newPc(){ return new RTCPeerConnection({iceServers: [{urls: 'stun:stun.l.google.com:19302'}, {urls: 'stun:stun1.l.google.com:19302'}]}); },
  async createInvite(){
    if (typeof RTCPeerConnection === 'undefined') throw new Error('이 브라우저/환경은 WebRTC를 지원하지 않습니다');
    const pc = this.newPc(), dc = pc.createDataChannel('g');
    const id = 'r' + (++this.rtcSeq);
    this.pendingPc = {pc, dc, id};
    this.wireDc(dc, id); this.wirePc(pc, id);
    await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc);
    return encodeSdp(pc.localDescription);
  },
  async acceptAnswer(code){
    const pp = this.pendingPc; if (!pp) throw new Error('먼저 초대 코드를 만드세요');
    const desc = await decodeSdp(code); if (desc.type !== 'answer') throw new Error('응답 코드가 아닙니다');
    await pp.pc.setRemoteDescription(desc);
    this.rtcPeers.set(pp.id, pp); this.pendingPc = null; this.mode = 'rtc';
    if (G.role !== 'host'){ G.role = 'host'; this.joined = true; this.hostId = 'host'; this.myId = 'host'; G.players.delete(G.me.id); G.me.id = 'host'; G.players.set('host', G.me); }
  },
  async answerInvite(code){
    if (typeof RTCPeerConnection === 'undefined') throw new Error('이 브라우저/환경은 WebRTC를 지원하지 않습니다');
    const desc = await decodeSdp(code); if (desc.type !== 'offer') throw new Error('초대 코드가 아닙니다');
    const pc = this.newPc(); const peer = {pc, dc: null, id: 'host'};
    this.rtcPeers.set('host', peer); this.wirePc(pc, 'host');
    pc.ondatachannel = e => { peer.dc = e.channel; this.wireDc(e.channel, 'host'); };
    await pc.setRemoteDescription(desc); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc);
    this.mode = 'rtc'; G.role = 'guest'; this.hostId = 'host'; this.joined = false;
    return encodeSdp(pc.localDescription);
  },
  // ---------- peer 모드: 공개 PeerJS 서버로 자동 연결 (링크/QR만으로 참가) ----------
  peerOk(){ return typeof Peer !== 'undefined' && typeof RTCPeerConnection !== 'undefined'; },
  peerOpts(){ return Object.assign({debug: 0}, window.PEER_OPTS || {}); },
  mkPeer(id){
    return new Promise((res, rej) => {
      const pr = id ? new Peer(id, this.peerOpts()) : new Peer(this.peerOpts());
      const t = setTimeout(() => { try { pr.destroy(); } catch (e){} rej(new Error('연결 서버 응답 없음 (인터넷 연결 확인)')); }, 15000);
      pr.on('open', () => { clearTimeout(t); res(pr); });
      pr.on('error', e => { clearTimeout(t); rej(e); });
    });
  },
  dcAdapter(conn){ return {get readyState(){ return conn.open ? 'open' : 'closed'; }, send: s => conn.send(s), close: () => conn.close()}; },
  async hostPeer(){
    if (!this.peerOk()) throw new Error('이 환경에서는 자동 연결을 쓸 수 없습니다');
    let pr = null, code = '';
    for (let k = 0; k < 3 && !pr; k++){
      code = Math.random().toString(36).slice(2, 8).replace(/[^a-z0-9]/g, 'x');
      try { pr = await this.mkPeer('lastdays-' + code); } catch (e){ if (!(e && e.type === 'unavailable-id') || k === 2) throw e; }
    }
    this.peerObj = pr; this.mode = 'rtc'; this.kind = 'peer'; this.code = code;
    G.role = 'host'; this.joined = true; this.hostId = 'host'; this.myId = 'host';
    G.players.delete(G.me.id); G.me.id = 'host'; G.players.set('host', G.me);
    pr.on('connection', conn => {
      const id = 'r' + (++this.rtcSeq);
      conn.on('open', () => { this.rtcPeers.set(id, {pc: conn.peerConnection, dc: this.dcAdapter(conn), id, conn}); log('친구 연결됨 — 들어오는 중…', '#8f8'); });
      conn.on('data', d => { let pk; try { pk = JSON.parse(d); } catch (_){ return; } this.onPacket(pk, id); });
      conn.on('close', () => { this.rtcPeers.delete(id); dropPlayer(id); });
    });
    pr.on('disconnected', () => { try { pr.reconnect(); } catch (e){} });   // 신호 서버만 끊긴 경우 (기존 연결은 유지)
    pr.on('error', e => console.warn('peer', e && e.type));
    return code;
  },
  async guestPeer(code){
    if (!this.peerOk()) throw new Error('이 환경에서는 자동 연결을 쓸 수 없습니다');
    const pr = await this.mkPeer(null); this.peerObj = pr;
    await new Promise((res, rej) => {
      const conn = pr.connect('lastdays-' + code, {serialization: 'raw', reliable: true});
      const t = setTimeout(() => rej(new Error('호스트에 연결하지 못했습니다')), 20000);
      pr.on('error', e => { clearTimeout(t); rej(new Error(e && e.type === 'peer-unavailable' ? '방이 없거나 호스트가 나갔습니다' : (e.message || e.type))); });
      conn.on('open', () => {
        clearTimeout(t);
        this.rtcPeers.set('host', {pc: conn.peerConnection, dc: this.dcAdapter(conn), id: 'host', conn});
        this.mode = 'rtc'; this.kind = 'peer'; this.code = code; G.role = 'guest'; this.hostId = 'host'; this.joined = false; this.helloT = 0;
        res();
      });
      conn.on('data', d => { let pk; try { pk = JSON.parse(d); } catch (_){ return; } this.onPacket(pk, 'host'); });
      conn.on('close', () => { if (G.role === 'guest' && G.mode !== 'menu') disconnected('호스트와 연결이 끊어졌습니다'); });
    });
  },
  wireDc(dc, id){
    dc.onmessage = e => { let pk; try { pk = JSON.parse(e.data); } catch (_){ return; } this.onPacket(pk, id); };
    dc.onopen = () => { if (G.role === 'guest'){ this.helloT = 0; } else if (G.role === 'host') log('P2P 연결됨 — 상대가 들어오는 중…', '#8f8'); };
    dc.onclose = () => { if (G.role === 'host') dropPlayer(id); else if (G.role === 'guest' && G.mode !== 'menu') disconnected('P2P 연결이 끊어졌습니다'); };
  },
  wirePc(pc, id){ pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed'){ if (G.role === 'host') dropPlayer(id); else disconnected('P2P 연결 실패 (방화벽/NAT 문제일 수 있음)'); } }; },
  leave(){
    try { if (G.role === 'host') { this.qb.push({t:'bye'}); this.flush(); } } catch (e){}
    try { this.nr && this.nr.leave(); } catch (e){}
    for (const p of this.rtcPeers.values()) try { p.pc.close(); } catch (e){}
    try { this.peerObj && this.peerObj.destroy(); } catch (e){}
    this.peerObj = null; this.kind = null;
    this.rtcPeers.clear(); this.nr = null; this.mode = null; this.qb = []; this.qt.clear(); this.joined = false; this.hostId = null; this.code = null;
  },
};
const netEv = m => { if (G.role === 'host') NET.broadcast(m); };

// 메시지를 크기 제한 패킷으로 나눔
function pack(msgs, limit){
  const out = []; let cur = [], size = 10;
  for (const m of msgs){
    const s = JSON.stringify(m).length + 1;
    if (cur.length && size + s > limit){ out.push(cur); cur = []; size = 10; }
    cur.push(m); size += s;
  }
  if (cur.length) out.push(cur);
  return out;
}
function iceDone(pc){
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 3500);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete'){ clearTimeout(t); res(); } });
  });
}
// SDP <-> 짧은 코드 (가능하면 압축)
async function encodeSdp(desc){
  const raw = new TextEncoder().encode(JSON.stringify({t: desc.type, s: desc.sdp}));
  let bytes = raw, z = 'p';
  if (typeof CompressionStream !== 'undefined'){
    try { bytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = 'z'; } catch (e){ bytes = raw; z = 'p'; }
  }
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return 'LD' + z + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function decodeSdp(code){
  code = String(code || '').trim().replace(/^.*#rtc-/, '');
  if (!/^LD[zp]/.test(code)) throw new Error('코드 형식이 올바르지 않습니다');
  const z = code[2], b64 = code.slice(3).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4)); let bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (z === 'z'){
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 압축 코드를 풀 수 없습니다');
    bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  const o = JSON.parse(new TextDecoder().decode(bytes));
  return {type: o.t, sdp: o.s};
}

// ---------- 호스트: 스냅샷 ----------
function buildSnap(){
  const ps = [], zs = [];
  for (const p of G.players.values()) ps.push([p.id, p.x | 0, p.y | 0, +(p.ang || 0).toFixed(2), p.weapon | 0, Math.round(p.hp), p.mh || maxHp(p), p.lvl | 0, p.dead ? 1 : 0, p.jacket | 0, p.name]);
  const alive = [...G.players.values()];
  for (const z of G.zombies){
    if (zs.length >= 90 * 7) break;
    if (!alive.some(p => Math.abs(p.x - z.x) < 520 && Math.abs(p.y - z.y) < 520)) continue;
    zs.push(z.id, z.x | 0, z.y | 0, Math.round(z.ang * 100), ZTYPES.indexOf(z.type), Math.max(0, Math.round(z.hp / z.max * 100)), (z.flash > 0 ? 1 : 0) | (z.burn > 0 ? 2 : 0));
  }
  return {t:'snap', tod: +G.tod.toFixed(4), day: G.day, p: ps, z: zs};
}
// ---------- 호스트: 수신 ----------
function hostRecv(m, from){
  if (m.t === 'hello'){
    let rp = G.players.get(from);
    if (!rp){
      rp = {id: from, name: String(m.n || '생존자').slice(0, 14), jacket: (m.j | 0) % JACKETS.length, x: G.me.x + 16, y: G.me.y, ang: 0, weapon: 2, hp: 100, mh: 100, lvl: m.lv | 0, r: 5, dead: false, remote: true, tx: G.me.x + 16, ty: G.me.y};
      G.players.set(from, rp);
      log('★ ' + rp.name + ' 님이 참가했습니다', '#8f8'); sfx('join');
      NET.broadcast({t:'msg', s: '★ ' + rp.name + ' 님이 참가했습니다', c: '#8f8'});
    }
    sendInit(from); return;
  }
  const rp = G.players.get(from); if (!rp) return;
  switch (m.t){
    case 'st':
      rp.tx = +m.x || 0; rp.ty = +m.y || 0; rp.ang = +m.a || 0; rp.weapon = clamp(m.w | 0, 0, NW - 1); rp.hp = +m.hp || 0; rp.mh = +m.mh || 100; rp.lvl = m.lv | 0; rp.dead = !!m.d;
      if (m.n) rp.name = String(m.n).slice(0, 14);
      if (rp.firstSt !== true){ rp.firstSt = true; rp.x = rp.tx; rp.y = rp.ty; }
      break;
    case 'sh': {
      const w = clamp(m.w | 0, 2, 5), angs = (Array.isArray(m.a) ? m.a : []).slice(0, 8).map(Number);
      fireBullets(+m.x, +m.y, angs, w, Math.min(+m.d || 0, 200), W[w].kb, from, false);
      netEv({t:'fx', k:'sh', x: m.x | 0, y: m.y | 0, a: angs, w, by: from}); makeNoise(+m.x, +m.y, W[w].noise); sfxAt('w' + w, +m.x, +m.y); break; }
    case 'fl':
      spawnFlame(+m.x + Math.cos(+m.a) * 8, +m.y + Math.sin(+m.a) * 8, +m.a + rand(-0.1, 0.1), Math.min(+m.d || 0, 40), from, false);
      spawnFlame(+m.x + Math.cos(+m.a) * 8, +m.y + Math.sin(+m.a) * 8, +m.a + rand(-0.1, 0.1), Math.min(+m.d || 0, 40), from, false);
      netEv({t:'fx', k:'fl', x: m.x | 0, y: m.y | 0, a: +m.a, by: from}); makeNoise(+m.x, +m.y, 160); break;
    case 'chat': { const s = rp.name + ': ' + String(m.s || '').slice(0, 80); log(s, '#fff'); NET.broadcast({t:'msg', s, c: '#fff'}); break; }
    case 'mel': case 'open': case 'pick': case 'build': case 'demo': case 'sact': case 'drop':
      applyAction(from, m); break;
  }
}
function sendInit(pid){
  const cut = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; };
  NET.sendTo(pid, {t:'init0', seed: G.seed, day: G.day, tod: G.tod, you: pid, x: G.me.x | 0, y: G.me.y | 0, dyn: G.dyn});
  for (const [k, m] of G.diffs) for (const part of cut([...m], 150)) NET.sendTo(pid, {t:'wd', k, l: part});
  for (const part of cut([...G.res], 150)) NET.sendTo(pid, {t:'wr', l: part});
  for (const part of cut([...G.opened], 80)) NET.sendTo(pid, {t:'wo', l: part});
  for (const part of cut([...G.structs.values()].map(s => [s.x, s.y, s.k, Math.round(s.hp), s.max, s.data]), 25)) NET.sendTo(pid, {t:'ws', l: part});
  for (const part of cut(G.items.map(i => ({id: i.id, x: i.x, y: i.y, type: i.type, n: i.n, inv: i.inv})), 25)) NET.sendTo(pid, {t:'wi', l: part});
  NET.sendTo(pid, {t:'init1'});
}
function dropPlayer(pid){
  const rp = G.players.get(pid); if (!rp || rp === G.me) return;
  G.players.delete(pid); NET.rtcPeers.delete(pid);
  log(rp.name + ' 님이 나갔습니다', '#e88'); NET.broadcast({t:'msg', s: rp.name + ' 님이 나갔습니다', c: '#e88'});
}

// ---------- 게스트: 수신 ----------
const guestZ = new Map();
function guestRecv(m, from){
  switch (m.t){
    case 'init0':
      NET.hostId = from; NET.myId = m.you;
      resetWorld(m.seed); G.day = m.day; G.tod = m.tod; G.dyn = m.dyn || []; G.items = []; G.zombies = []; guestZ.clear();
      G.players.clear(); G.me.id = m.you; G.players.set(m.you, G.me);
      G.me.x = (m.x | 0) + 12; G.me.y = m.y | 0; G.me.dead = false;
      if (solidAt(Math.floor(G.me.x / TS), Math.floor(G.me.y / TS), false)) G.me.x -= 24;
      break;
    case 'wd': { const mm = new Map(m.l); G.diffs.set(m.k, mm); const ch = chunks.get(m.k); if (ch){ for (const [i, v] of mm){ ch.t[i] = v; } ch.cv = null; } break; }
    case 'wr': for (const [k, v] of m.l) G.res.set(k, v); break;
    case 'wo': for (const id of m.l) G.opened.add(id); break;
    case 'ws': for (const [x, y, k, hp, max, data] of m.l){ if (!ST[k]) continue; const s = placeStructAt(x, y, k, hp, data, null); s.max = max; } break;
    case 'wi': for (const it of m.l) G.items.push(Object.assign({bob: Math.random() * 6}, it)); break;
    case 'init1':
      NET.joined = true; G.mode = 'play'; $('overlay').style.display = 'none';
      banner('참가 완료!', '#8f8'); log('호스트의 세계에 들어왔다. 함께 살아남자!', '#8f8'); sfx('join'); updateHotbar(true);
      break;
    case 'snap': {
      G.tod = m.tod; G.day = m.day;
      const seen = new Set();
      for (const a of m.p || []){
        const [id, x, y, ang, w, hp, mh, lv, dead, j, name] = a; seen.add(id);
        if (id === NET.myId) continue;
        let p = G.players.get(id);
        if (!p){ p = {id, x, y, tx: x, ty: y, r: 5, remote: true}; G.players.set(id, p); }
        Object.assign(p, {tx: x, ty: y, ang, weapon: w, hp, mh, lvl: lv, dead: !!dead, jacket: j, name});
      }
      for (const id of [...G.players.keys()]) if (id !== NET.myId && !seen.has(id)) G.players.delete(id);
      const zs = m.z || [], zseen = new Set();
      for (let i = 0; i + 6 < zs.length + 0.5 && i < zs.length; i += 7){
        const id = zs[i]; zseen.add(id);
        let z = guestZ.get(id);
        if (!z){ z = {id, x: zs[i + 1], y: zs[i + 2], r: 5, step: Math.random() * 9}; guestZ.set(id, z); }
        const type = ZTYPES[zs[i + 4]] || 'walker';
        Object.assign(z, {tx: zs[i + 1], ty: zs[i + 2], ang: zs[i + 3] / 100, type, hpf: zs[i + 5] / 100, flash: zs[i + 6] & 1 ? 0.07 : 0, burn: zs[i + 6] & 2 ? 1 : 0, r: ZDEF[type].r});
      }
      for (const id of [...guestZ.keys()]) if (!zseen.has(id)) guestZ.delete(id);
      G.zombies = [...guestZ.values()];
      break; }
    case 'fx':
      if (m.by === NET.myId) break;
      if (m.k === 'sh'){ fireBullets(m.x, m.y, m.a || [], m.w || 2, 0, 0, m.by, true); sfxAt(m.by === 't' ? 'turret' : 'w' + (m.w || 2), m.x, m.y); if (m.by === 't') aimTurret(m.x, m.y, (m.a || [0])[0]); }
      else if (m.k === 'fl'){ spawnFlame(m.x + Math.cos(m.a) * 8, m.y + Math.sin(m.a) * 8, m.a, 0, m.by, true); spawnFlame(m.x, m.y, m.a + rand(-0.15, 0.15), 0, m.by, true); if (m.by === 't') aimTurret(m.x, m.y, m.a); }
      break;
    case 'zh': blood(m.x, m.y, 3 + (m.n | 0)); break;
    case 'zd': blood(m.x, m.y, 16); paintCorpse(m.x, m.y, m.a, m.k); sfxAt('zdie', m.x, m.y); break;
    case 'bm': sfxAt('boom', m.x, m.y); boomFx(m.x, m.y); shakeAt(m.x, m.y, 6); break;
    case 'rs': resFx(m.x * TS + 8, m.y * TS + 8, !!m.r); break;
    case 'tile': setTile(m.x, m.y, m.v, true); break;
    case 'sadd': { const s = m.s; if (ST[s.k] && !G.structs.has(tileKey(s.x, s.y))){ const st = placeStructAt(s.x, s.y, s.k, s.hp, s.data, null); st.max = s.max; } break; }
    case 'sdel': removeStruct(m.key); break;
    case 'shp': { const s = G.structs.get(m.key); if (s) s.hp = m.hp; break; }
    case 'sdat': { const s = G.structs.get(m.key); if (s){ s.data = m.data || {}; if (chestOpen === m.key) renderChest(); } break; }
    case 'op': G.opened.add(m.id); break;
    case 'iadd': if (!G.items.some(i => i.id === m.it.id)) G.items.push(Object.assign({bob: Math.random() * 6}, m.it)); break;
    case 'idel': G.items = G.items.filter(i => i.id !== m.id); break;
    case 'dyn': if (!G.dyn.some(c => c.id === m.c.id)) G.dyn.push(m.c); break;
    case 'give': receiveItem(String(m.type), m.n | 0, m.inv); break;
    case 'xp': if (m.k) G.me.kills++; gainXp(+m.n || 0); break;
    case 'hurt': hurtLocal(+m.d || 0, m.x, m.y); break;
    case 'msg': if (!m.day && !m.night) log(String(m.s), m.c || '#fff'); break;
    case 'bye': disconnected('호스트가 게임을 종료했습니다'); break;
  }
}
function aimTurret(x, y, a){ const s = G.structs.get(tileKey(Math.floor(x / TS), Math.floor(y / TS))); if (s) s.data.a = a; }
function disconnected(reason){
  if (G.role !== 'guest') return;
  saveGame(); NET.leave(); G.role = 'solo';
  showMessage('연결 종료', reason + '<br>캐릭터(레벨·스킬·소지품)는 이 기기에 저장되었습니다.');
}

// ---------- 초대 링크 / QR ----------
function inviteLink(){
  if (NET.mode === 'room') return ARTIFACT_URL + '#join-' + NET.code;
  if (NET.kind === 'peer') return (/^https?:$/.test(location.protocol) ? location.href.split('#')[0] : GAME_URL) + '#p-' + NET.code;
  return null;
}
function drawQR(canvas, text){
  try {
    const q = qrcode(0, 'L'); q.addData(text); q.make();
    const n = q.getModuleCount(), cell = Math.max(2, Math.floor(200 / (n + 8))), size = (n + 8) * cell;
    canvas.width = size; canvas.height = size; const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
    return true;
  } catch (e){ console.warn('QR 생성 실패', e); return false; }
}

'use strict';
// ===== 멀티플레이 (WebRTC DataChannel) =====
// 방 코드 방식: 호스트가 5글자 코드를 만들고, 게스트는 코드만 입력하면
// 공개 시그널링 서버(PeerJS 클라우드)를 통해 자동으로 P2P 연결된다.
// 시그널링 서버가 막힌 환경을 위해 수동 코드 교환 방식도 남겨둔다.
const Net = (() => {
  let game = null;
  let isHost = false;
  let peers = []; // {pc, dc, id, name, remote, candQ}
  let nextPeerId = 1;
  let posTimer = 0, timeSync = 0, blockQueue = [];
  let myName = '플레이어';
  const myUid = Math.random().toString(36).slice(2, 8); // PvP/위치 식별용
  let roomCode = null;

  const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  // ── 시그널링 백엔드: 공개 서버 여러 곳에 동시 연결 — 하나만 통해도 방 연결됨 ──
  // (?sig= / ?mqtt= 로 자체 서버 지정 가능)
  const _P = new URLSearchParams(location.search);
  const BACKENDS = (() => {
    const out = [];
    if (_P.get('sig')) out.push({ kind: 'peerjs', url: _P.get('sig'), name: 'T1' });
    if (_P.get('mqtt')) out.push({ kind: 'mqtt', url: _P.get('mqtt'), name: 'T2' });
    if (out.length) return out;
    return [
      { kind: 'peerjs', url: 'wss://0.peerjs.com/peerjs?key=peerjs', name: 'PeerJS' },
      { kind: 'mqtt', url: 'wss://broker.emqx.io:8084/mqtt', name: 'EMQX' },
      { kind: 'mqtt', url: 'wss://broker.hivemq.com:8884/mqtt', name: 'HiveMQ' },
      { kind: 'mqtt', url: 'wss://test.mosquitto.org:8081', name: 'Mosquitto' },
    ];
  })();
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O/1/I 제외
  const genCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.random() * CODE_CHARS.length | 0]).join('');
  let transports = []; // 연결된 백엔드들 {name, send(dst,obj), close()}

  function init(g){ game = g; g.remotePlayers = new Map(); }
  const connected = () => peers.some(p => p.dc && p.dc.readyState === 'open');
  const status = text => {
    const el = document.getElementById('mp-status');
    if (el) el.textContent = text;
  };

  // ── PeerJS 프로토콜 백엔드 ──
  function peerjsOpen(b, addr, onSig){
    return new Promise((resolve, reject) => {
      const token = Math.random().toString(36).slice(2, 10);
      const url = b.url + (b.url.includes('?') ? '&' : '?') + 'id=' + addr + '&token=' + token + '&version=1.5.4';
      let sock;
      try { sock = new WebSocket(url); } catch (e) { return reject(e); }
      let opened = false;
      const api = {
        name: b.name,
        send: (dst, obj) => {
          const t = obj.k === 'offer' ? 'OFFER' : obj.k === 'answer' ? 'ANSWER' : 'CANDIDATE';
          if (sock.readyState === 1) sock.send(JSON.stringify({ type: t, dst, payload: obj }));
        },
        close: () => { try { sock.close(); } catch (e) {} },
      };
      const timer = setTimeout(() => { if (!opened){ reject(new Error('응답 없음')); api.close(); } }, 8000);
      sock.onmessage = e => {
        let m;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.type === 'OPEN'){ opened = true; clearTimeout(timer); resolve(api); }
        else if (m.type === 'ID-TAKEN'){ clearTimeout(timer); reject(new Error('코드 사용 중')); sock.close(); }
        else if (m.payload && m.payload.k) onSig(m.payload, api);
      };
      sock.onerror = () => { if (!opened){ clearTimeout(timer); reject(new Error('연결 실패')); } };
      sock.onclose = () => { if (!opened){ clearTimeout(timer); reject(new Error('연결 종료')); } };
      const hb = setInterval(() => {
        if (sock.readyState === 1) sock.send('{"type":"HEARTBEAT"}');
        else clearInterval(hb);
      }, 5000);
    });
  }

  // ── MQTT 3.1.1 미니 클라이언트 백엔드 (QoS0) ──
  function mqttOpen(b, addr, onSig){
    return new Promise((resolve, reject) => {
      let sock;
      try { sock = new WebSocket(b.url, 'mqtt'); } catch (e) { return reject(e); }
      sock.binaryType = 'arraybuffer';
      const enc = new TextEncoder(), dec = new TextDecoder();
      const cat = arrs => {
        let n = 0;
        for (const a of arrs) n += a.length;
        const o = new Uint8Array(n);
        let p = 0;
        for (const a of arrs){ o.set(a, p); p += a.length; }
        return o;
      };
      const s16 = s => { const x = enc.encode(s); return cat([new Uint8Array([x.length >> 8, x.length & 255]), x]); };
      const vint = n => { const o = []; do { let d = n & 127; n >>= 7; if (n > 0) d |= 128; o.push(d); } while (n > 0); return new Uint8Array(o); };
      const pkt = (h, body) => { if (sock.readyState === 1) sock.send(cat([new Uint8Array([h]), vint(body.length), body])); };
      const topic = 'cwsig/' + addr;
      let buf = new Uint8Array(0), ok = false;
      const api = {
        name: b.name,
        send: (dst, obj) => pkt(0x30, cat([s16('cwsig/' + dst), enc.encode(JSON.stringify(obj))])),
        close: () => { try { sock.close(); } catch (e) {} },
      };
      const timer = setTimeout(() => { if (!ok){ reject(new Error('응답 없음')); api.close(); } }, 8000);
      sock.onopen = () => { // CONNECT (clean session, keepalive 60)
        pkt(0x10, cat([s16('MQTT'), new Uint8Array([4, 2, 0, 60]), s16('cw' + Math.random().toString(36).slice(2, 12))]));
      };
      sock.onmessage = e => {
        buf = cat([buf, new Uint8Array(e.data)]);
        for (;;){
          if (buf.length < 2) break;
          let len = 0, mul = 1, i = 1, fin = false;
          while (i < 5){ if (i >= buf.length) return; const d = buf[i++]; len += (d & 127) * mul; if (!(d & 128)){ fin = true; break; } mul *= 128; }
          if (!fin || buf.length < i + len) break;
          const type = buf[0] >> 4, body = buf.slice(i, i + len);
          buf = buf.slice(i + len);
          if (type === 2){ // CONNACK
            if (body[1] !== 0){ clearTimeout(timer); reject(new Error('접속 거부 ' + body[1])); sock.close(); return; }
            pkt(0x82, cat([new Uint8Array([0, 1]), s16(topic), new Uint8Array([0])])); // SUBSCRIBE
          } else if (type === 9){ // SUBACK → 준비 완료
            if (!ok){
              ok = true;
              clearTimeout(timer);
              const hb = setInterval(() => { if (sock.readyState === 1) sock.send(new Uint8Array([0xC0, 0])); else clearInterval(hb); }, 30000);
              resolve(api);
            }
          } else if (type === 3){ // PUBLISH
            const tl = (body[0] << 8) | body[1];
            try { const m = JSON.parse(dec.decode(body.slice(2 + tl))); if (m && m.k) onSig(m, api); } catch (err) {}
          }
        }
      };
      sock.onerror = () => { if (!ok){ clearTimeout(timer); reject(new Error('연결 실패')); } };
      sock.onclose = () => { if (!ok){ clearTimeout(timer); reject(new Error('연결 종료')); } };
    });
  }
  const openBackend = (b, addr, onSig) => b.kind === 'peerjs' ? peerjsOpen(b, addr, onSig) : mqttOpen(b, addr, onSig);

  // ── 방 만들기 (호스트): 모든 백엔드에 동시 개설 ──
  async function hostRoom(){
    isHost = true;
    const code = genCode();
    const addr = 'cw-' + code;
    const results = await Promise.allSettled(BACKENDS.map(b => openBackend(b, addr, onHostSig)));
    transports = results.filter(r => r.status === 'fulfilled').map(r => r.value);
    const names = BACKENDS.map((b, i) => b.name + (results[i].status === 'fulfilled' ? '✓' : '✗')).join(' · ');
    if (!transports.length) throw new Error('시그널링 서버 연결 실패 (' + names + ')');
    roomCode = code;
    status('방이 열렸어요! (' + names + ') 친구가 코드를 입력하면 자동 연결됩니다.');
    return code;
  }
  async function onHostSig(msg, via){
    try {
      if (msg.k === 'offer'){
        if (peers.some(p => p.gid === msg.from)) return; // 다른 백엔드로 중복 도착
        const pc = new RTCPeerConnection(RTC_CFG);
        const peer = { pc, dc: null, id: nextPeerId++, name: '게스트' + nextPeerId, gid: msg.from, candQ: [] };
        pc.ondatachannel = e => { peer.dc = e.channel; wire(peer); };
        pc.onicecandidate = ev => { if (ev.candidate) via.send(msg.from, { k: 'cand', from: 'host', candidate: ev.candidate }); };
        peers.push(peer);
        await pc.setRemoteDescription(msg.sdp);
        for (const c of peer.candQ) await pc.addIceCandidate(c).catch(() => {});
        peer.candQ = null;
        await pc.setLocalDescription(await pc.createAnswer());
        via.send(msg.from, { k: 'answer', sdp: pc.localDescription });
      } else if (msg.k === 'cand'){
        const peer = peers.find(p => p.gid === msg.from);
        if (!peer) return;
        if (!peer.pc.remoteDescription) (peer.candQ = peer.candQ || []).push(msg.candidate);
        else await peer.pc.addIceCandidate(msg.candidate).catch(() => {});
      }
    } catch (e) { /* 중복/경합은 무시 */ }
  }
  // ── 방 참가 (게스트): 붙는 백엔드마다 오퍼 전송 ──
  async function joinRoom(code){
    isHost = false;
    code = (code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) throw new Error('방 코드를 확인하세요');
    const hostAddr = 'cw-' + code;
    const gid = hostAddr + '-' + Math.random().toString(36).slice(2, 8);
    const pc = new RTCPeerConnection(RTC_CFG);
    const dc = pc.createDataChannel('game');
    const peer = { pc, dc, id: 0, name: '호스트', candQ: [] };
    wire(peer);
    peers = [peer];
    pc.onicecandidate = ev => {
      if (ev.candidate) for (const t of transports) t.send(hostAddr, { k: 'cand', from: gid, candidate: ev.candidate });
    };
    await pc.setLocalDescription(await pc.createOffer());
    const st = BACKENDS.map(b => b.name + '…');
    let fails = 0;
    BACKENDS.forEach((b, i) => {
      openBackend(b, gid, onGuestSig).then(t => {
        transports.push(t);
        st[i] = b.name + '✓';
        status('방을 찾는 중… (' + st.join(' · ') + ')');
        t.send(hostAddr, { k: 'offer', from: gid, sdp: pc.localDescription });
      }).catch(() => {
        st[i] = b.name + '✗';
        fails++;
        if (fails === BACKENDS.length) status('모든 시그널링 서버 연결 실패 — 아래 "고급: 수동 연결"을 사용하세요.');
        else status('방을 찾는 중… (' + st.join(' · ') + ')');
      });
    });
    status('방을 찾는 중…');
    setTimeout(() => {
      if (!connected()) status('아직 연결되지 않았어요 — 방 코드가 맞는지, 호스트가 방을 열어뒀는지 확인하세요. 안 되면 "고급: 수동 연결"을 쓰세요.');
    }, 12000);
  }
  async function onGuestSig(msg){
    try {
      const peer = peers[0];
      if (!peer) return;
      if (msg.k === 'answer'){
        if (peer.pc.remoteDescription) return; // 다른 백엔드로 중복 도착
        await peer.pc.setRemoteDescription(msg.sdp);
        if (peer.candQ){ for (const c of peer.candQ) await peer.pc.addIceCandidate(c).catch(() => {}); peer.candQ = null; }
      } else if (msg.k === 'cand'){
        if (!peer.pc.remoteDescription) (peer.candQ = peer.candQ || []).push(msg.candidate);
        else await peer.pc.addIceCandidate(msg.candidate).catch(() => {});
      }
    } catch (e) { /* 중복/경합은 무시 */ }
  }

  // ── 수동 코드 교환 (백업: 시그널링 서버가 막힌 환경) ──
  function encode(desc){ return btoa(unescape(encodeURIComponent(JSON.stringify(desc)))); }
  function decode(code){ return JSON.parse(decodeURIComponent(escape(atob(code.trim())))); }
  function gatherDone(pc){
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState === 'complete') res();
      });
      setTimeout(res, 3000);
    });
  }
  async function hostCreateOffer(){
    isHost = true;
    const pc = new RTCPeerConnection(RTC_CFG);
    const dc = pc.createDataChannel('game');
    const peer = { pc, dc, id: nextPeerId++, name: '게스트' + nextPeerId };
    wire(peer);
    peers.push(peer);
    await pc.setLocalDescription(await pc.createOffer());
    await gatherDone(pc);
    return encode(pc.localDescription);
  }
  async function hostAcceptAnswer(code){
    const peer = peers[peers.length - 1];
    await peer.pc.setRemoteDescription(decode(code));
  }
  async function guestJoin(code){
    isHost = false;
    const pc = new RTCPeerConnection(RTC_CFG);
    const peer = { pc, dc: null, id: 0, name: '호스트' };
    pc.ondatachannel = e => { peer.dc = e.channel; wire(peer); };
    peers = [peer];
    await pc.setRemoteDescription(decode(code));
    await pc.setLocalDescription(await pc.createAnswer());
    await gatherDone(pc);
    return encode(pc.localDescription);
  }

  // ── 공통: 데이터채널 배선 ──
  function wire(peer){
    const attach = () => {
      const dc = peer.dc;
      const onOpen = () => {
        if (peer.opened) return; // 중복 방지
        peer.opened = true;
        UI.toast(isHost ? '게스트가 접속했습니다!' : '호스트에 연결됐습니다!');
        chatMsg('시스템', (isHost ? peer.name : myName) + ' 접속!');
        status(isHost ? `연결된 친구: ${peers.filter(p => p.dc && p.dc.readyState === 'open').length}명` : '연결 완료! 즐거운 게임 되세요 🎮');
        if (isHost) sendInit(peer);
      };
      dc.onopen = onOpen;
      dc.onclose = () => {
        chatMsg('시스템', peer.name + ' 퇴장'); // 아바타는 5초 타임아웃으로 정리
      };
      dc.onmessage = e => handle(peer, e.data);
      if (dc.readyState === 'open') onOpen(); // ondatachannel 시점에 이미 열려 있는 레이스 대응
    };
    if (peer.dc) attach();
    else peer.pc.addEventListener('datachannel', () => attach());
  }

  function sendInit(peer){
    const edits = [];
    for (const [ck, em] of game.dims[0].edits) edits.push([ck, [...em]]); // 항상 오버월드
    const dimEdits = {};
    for (const d of [1, 2]) if (game.dims[d]){
      dimEdits[d] = [];
      for (const [ck, em] of game.dims[d].edits) dimEdits[d].push([ck, [...em]]);
    }
    peer.dc.send(JSON.stringify({
      t: 'init', seed: game.baseSeed, time: game.time, mode: game.mode,
      edits, dimEdits, ents: [...game.blockEnts],
    }));
  }

  function send(msg, exceptPeer){
    const s = JSON.stringify(msg);
    for (const p of peers)
      if (p !== exceptPeer && p.dc && p.dc.readyState === 'open') p.dc.send(s);
  }

  // 로컬 블록 변경 → 브로드캐스트 큐 (프레임 묶음 전송)
  let applying = false; // 원격 적용 중 재브로드캐스트 방지
  function queueBlock(x, y, z, id, dim){
    if (applying || !connected()) return;
    blockQueue.push([x, y, z, id, dim || 0]);
  }

  function handle(peer, raw){
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (isHost) send(m, peer); // 다른 게스트에 릴레이 (pos 포함 — 게스트끼리도 보이게)
    applying = true;
    try {
      if (m.t === 'init'){
        game.applyInit(m); // main.js가 구현
      } else if (m.t === 'blocks'){
        for (const [x, y, z, id, d] of m.list) getDimWorld(game, d || 0).setBlock(x, y, z, id);
      } else if (m.t === 'pos'){
        if (m.uid === myUid) return;
        game.remotePlayers.set(m.uid, { uid: m.uid, x: m.x, y: m.y, z: m.z, yaw: m.yaw, name: m.name, dim: m.dim || 0, t: performance.now() });
        peer.name = m.name;
      } else if (m.t === 'pvp'){
        if (m.to === myUid && game.mode === 'survival' && !game.player.dead){
          const p = game.player;
          p.hurtCooldown = 0;
          p.damage(m.dmg);
          p.vel.x += m.kx || 0; p.vel.z += m.kz || 0;
          p.vel.y = Math.max(p.vel.y, 4);
          if (m.from) chatMsg('시스템', '⚔ ' + m.from + '의 공격!');
        }
      } else if (m.t === 'mobs'){
        // 호스트 스냅샷을 그대로 반영 (게스트)
        game.mobs = m.list.map(a => ({
          id: a[0], type: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], hp: a[6], dim: a[7],
          walk: a[8], hurtT: a[9], fuse: a[10], sheared: !!a[11], vy: 0, kx: 0, kz: 0, t: 0, flee: 0,
        }));
      } else if (m.t === 'hitmob'){
        if (isHost){
          const mob = game.mobs.find(mm => mm.id === m.id);
          if (mob) damageMob(game, mob, m.dmg, 0, 0);
        }
      } else if (m.t === 'boomfx'){
        Sound.explode();
      } else if (m.t === 'time'){
        game.time = m.time;
      } else if (m.t === 'ent'){
        game.blockEnts.set(m.key, m.ent);
      } else if (m.t === 'tnt'){
        igniteTNT(game, m.x, m.y, m.z, m.fuse);
      } else if (m.t === 'chat'){
        chatMsg(m.name, m.msg);
        Sound.chat();
      }
    } finally {
      applying = false;
    }
  }

  function tick(dt){
    if (!connected()) return;
    if (blockQueue.length){
      send({ t: 'blocks', list: blockQueue });
      blockQueue = [];
    }
    posTimer -= dt;
    if (posTimer <= 0){
      posTimer = 0.1; // 10Hz
      const p = game.player.pos;
      send({ t: 'pos', uid: myUid, x: p.x, y: p.y, z: p.z, yaw: game.player.yaw, name: myName, dim: game.world.dim });
      if (isHost){
        send({ t: 'mobs', list: game.mobs.map(m => [
          m.id, m.type, +m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2),
          +m.yaw.toFixed(2), m.hp, m.dim, +(m.walk || 0).toFixed(2), m.hurtT > 0 ? 1 : 0,
          m.fuse || 0, m.sheared ? 1 : 0,
        ]) });
      }
    }
    if (isHost){
      timeSync -= dt;
      if (timeSync <= 0){ timeSync = 5; send({ t: 'time', time: game.time }); }
    }
    // 5초간 소식 없는 원격 플레이어 제거
    for (const [id, rp] of game.remotePlayers)
      if (performance.now() - rp.t > 5000) game.remotePlayers.delete(id);
  }

  // ── 채팅 ──
  function chatMsg(name, msg){
    const box = document.getElementById('chat-log');
    if (!box) return;
    const div = document.createElement('div');
    div.textContent = `<${name}> ${msg}`;
    box.appendChild(div);
    while (box.children.length > 8) box.removeChild(box.firstChild);
    box.classList.remove('hidden');
    clearTimeout(chatMsg._t);
    chatMsg._t = setTimeout(() => box.classList.add('hidden'), 8000);
  }
  function sendChat(msg){
    chatMsg(myName, msg);
    send({ t: 'chat', name: myName, msg });
  }

  return {
    init, hostRoom, joinRoom,
    hostCreateOffer, hostAcceptAnswer, guestJoin, // 수동 백업
    send, queueBlock, tick, connected, sendChat, chatMsg,
    isHost: () => isHost,
    isGuest: () => connected() && !isHost,
    setName: n => { myName = n || '플레이어'; },
    myName: () => myName,
    roomCode: () => roomCode,
    applying: () => applying,
  };
})();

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
  let ws = null, myId = null, roomCode = null;

  const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  // ?sig=ws://... 로 자체 시그널링 서버 지정 가능
  const SIG_URL = new URLSearchParams(location.search).get('sig') ||
    'wss://0.peerjs.com/peerjs?key=peerjs';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O/1/I 제외
  const genCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.random() * CODE_CHARS.length | 0]).join('');

  function init(g){ game = g; g.remotePlayers = new Map(); }
  const connected = () => peers.some(p => p.dc && p.dc.readyState === 'open');
  const status = text => {
    const el = document.getElementById('mp-status');
    if (el) el.textContent = text;
  };

  // ── 시그널링 서버 접속 ──
  function wsConnect(id){
    return new Promise((resolve, reject) => {
      const token = Math.random().toString(36).slice(2, 10);
      const url = SIG_URL + (SIG_URL.includes('?') ? '&' : '?') +
        'id=' + id + '&token=' + token + '&version=1.5.4';
      let opened = false;
      const sock = new WebSocket(url);
      const timer = setTimeout(() => {
        if (!opened){ reject(new Error('시그널링 서버 응답 없음')); try { sock.close(); } catch (e) {} }
      }, 9000);
      sock.onmessage = e => {
        let m;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.type === 'OPEN'){ opened = true; clearTimeout(timer); resolve(sock); }
        else if (m.type === 'ID-TAKEN'){ clearTimeout(timer); reject(new Error('taken')); sock.close(); }
        else handleSignal(m);
      };
      sock.onerror = () => { if (!opened){ clearTimeout(timer); reject(new Error('시그널링 서버 연결 실패')); } };
      sock.onclose = () => { if (!opened){ clearTimeout(timer); reject(new Error('시그널링 서버 연결 종료')); } };
      const hb = setInterval(() => {
        if (sock.readyState === 1) sock.send('{"type":"HEARTBEAT"}');
        else clearInterval(hb);
      }, 5000);
    });
  }
  function sigSend(dst, type, payload){
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload }));
  }

  // ── 방 만들기 (호스트) ──
  async function hostRoom(){
    isHost = true;
    let err = null;
    for (let tries = 0; tries < 3; tries++){
      const code = genCode();
      try {
        ws = await wsConnect('cw-' + code);
        myId = 'cw-' + code;
        roomCode = code;
        status('방이 열렸어요! 친구가 코드를 입력하면 자동으로 연결됩니다.');
        return code;
      } catch (e){
        err = e;
        if (e.message !== 'taken') break; // 코드 충돌만 재시도
      }
    }
    throw err || new Error('방 생성 실패');
  }
  // ── 방 참가 (게스트) ──
  async function joinRoom(code){
    isHost = false;
    code = (code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) throw new Error('방 코드를 확인하세요');
    const hostId = 'cw-' + code;
    myId = hostId + '-' + Math.random().toString(36).slice(2, 8);
    ws = await wsConnect(myId);
    const pc = new RTCPeerConnection(RTC_CFG);
    const dc = pc.createDataChannel('game');
    const peer = { pc, dc, id: 0, name: '호스트', remote: hostId };
    wire(peer);
    peers = [peer];
    pc.onicecandidate = ev => { if (ev.candidate) sigSend(hostId, 'CANDIDATE', { candidate: ev.candidate }); };
    await pc.setLocalDescription(await pc.createOffer());
    sigSend(hostId, 'OFFER', { sdp: pc.localDescription });
    status('방을 찾는 중… (10초 안에 연결되지 않으면 코드를 확인하세요)');
    setTimeout(() => { if (!connected()) status('연결 실패 — 방 코드가 맞는지, 호스트가 방을 열어뒀는지 확인하세요.'); }, 10000);
  }

  async function handleSignal(m){
    const payload = m.payload || {};
    try {
      if (m.type === 'OFFER' && isHost && m.src){
        const pc = new RTCPeerConnection(RTC_CFG);
        const peer = { pc, dc: null, id: nextPeerId++, name: '게스트' + nextPeerId, remote: m.src, candQ: [] };
        pc.ondatachannel = e => { peer.dc = e.channel; wire(peer); };
        pc.onicecandidate = ev => { if (ev.candidate) sigSend(m.src, 'CANDIDATE', { candidate: ev.candidate }); };
        peers.push(peer);
        await pc.setRemoteDescription(payload.sdp);
        for (const c of peer.candQ) await pc.addIceCandidate(c).catch(() => {});
        peer.candQ = null;
        await pc.setLocalDescription(await pc.createAnswer());
        sigSend(m.src, 'ANSWER', { sdp: pc.localDescription });
      } else if (m.type === 'ANSWER' && !isHost && peers[0]){
        await peers[0].pc.setRemoteDescription(payload.sdp);
        if (peers[0].candQ){ for (const c of peers[0].candQ) await peers[0].pc.addIceCandidate(c).catch(() => {}); peers[0].candQ = null; }
      } else if (m.type === 'CANDIDATE'){
        const peer = peers.find(p => p.remote === m.src) || peers[0];
        if (!peer) return;
        if (!peer.pc.remoteDescription){ (peer.candQ = peer.candQ || []).push(payload.candidate); }
        else await peer.pc.addIceCandidate(payload.candidate).catch(() => {});
      }
    } catch (e) { /* 시그널 처리 실패는 무시 */ }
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
      dc.onopen = () => {
        UI.toast(isHost ? '게스트가 접속했습니다!' : '호스트에 연결됐습니다!');
        chatMsg('시스템', (isHost ? peer.name : myName) + ' 접속!');
        status(isHost ? `연결된 친구: ${peers.filter(p => p.dc && p.dc.readyState === 'open').length}명` : '연결 완료! 즐거운 게임 되세요 🎮');
        if (isHost) sendInit(peer);
      };
      dc.onclose = () => {
        game.remotePlayers.delete(peer.id);
        chatMsg('시스템', peer.name + ' 퇴장');
      };
      dc.onmessage = e => handle(peer, e.data);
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
    if (isHost && m.t !== 'pos') send(m, peer); // 다른 게스트에 릴레이
    applying = true;
    try {
      if (m.t === 'init'){
        game.applyInit(m); // main.js가 구현
      } else if (m.t === 'blocks'){
        for (const [x, y, z, id, d] of m.list) getDimWorld(game, d || 0).setBlock(x, y, z, id);
      } else if (m.t === 'pos'){
        game.remotePlayers.set(peer.id, { x: m.x, y: m.y, z: m.z, yaw: m.yaw, name: m.name, dim: m.dim || 0, t: performance.now() });
        peer.name = m.name;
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
      send({ t: 'pos', x: p.x, y: p.y, z: p.z, yaw: game.player.yaw, name: myName, dim: game.world.dim });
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
    roomCode: () => roomCode,
    applying: () => applying,
  };
})();

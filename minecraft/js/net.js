'use strict';
// ===== 멀티플레이 (WebRTC DataChannel, 서버 없음) =====
// 호스트가 월드의 주인: 시드+편집 내역을 보내고, 액체/TNT/시간을 관장한다.
// 초대 코드(offer/answer)를 카톡 등으로 주고받아 연결한다.
const Net = (() => {
  let game = null;
  let isHost = false;
  let peers = []; // {pc, dc, id, name}
  let nextPeerId = 1;
  let posTimer = 0, timeSync = 0, blockQueue = [];
  let myName = '플레이어';

  const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

  function init(g){ game = g; g.remotePlayers = new Map(); }
  const connected = () => peers.some(p => p.dc && p.dc.readyState === 'open');

  function encode(desc){ return btoa(unescape(encodeURIComponent(JSON.stringify(desc)))); }
  function decode(code){ return JSON.parse(decodeURIComponent(escape(atob(code.trim())))); }
  function gatherDone(pc){
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState === 'complete') res();
      });
      setTimeout(res, 3000); // STUN 지연 대비
    });
  }

  // ── 호스트: 초대 코드 생성 ──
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
  // ── 게스트: 초대 코드 수락 ──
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

  function wire(peer){
    const attach = () => {
      const dc = peer.dc;
      dc.onopen = () => {
        UI.toast(isHost ? '게스트가 접속했습니다!' : '호스트에 연결됐습니다!');
        chatMsg('시스템', (isHost ? '게스트' : '나') + ' 접속!');
        if (isHost) sendInit(peer);
      };
      dc.onclose = () => {
        game.remotePlayers.delete(peer.id);
        chatMsg('시스템', peer.name + ' 퇴장');
      };
      dc.onmessage = e => handle(peer, e.data);
    };
    if (peer.dc) attach();
    else { const orig = peer.pc.ondatachannel; peer.pc.ondatachannel = e => { peer.dc = e.channel; attach(); }; }
  }

  function sendInit(peer){
    const edits = [];
    for (const [ck, em] of game.world.edits) edits.push([ck, [...em]]);
    peer.dc.send(JSON.stringify({
      t: 'init', seed: game.world.seed, time: game.time, mode: game.mode,
      edits, ents: [...game.blockEnts],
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
        const mob = game.mobs.find(mm => mm.id === m.id);
        if (mob) damageMob(game, mob, m.dmg, 0, 0);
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
    init, hostCreateOffer, hostAcceptAnswer, guestJoin,
    send, queueBlock, tick, connected, sendChat, chatMsg,
    isHost: () => isHost,
    isGuest: () => connected() && !isHost,
    setName: n => { myName = n || '플레이어'; },
    applying: () => applying,
  };
})();

'use strict';
// ===== 모바일 터치 조작 =====
// 왼쪽 = 가상 조이스틱, 오른쪽 = 시점 드래그. 탭 = 설치/사용, 길게 누르기 = 채굴.
const Mobile = (() => {
  const IS_TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  let game = null;
  let joyTouch = null, lookTouch = null;
  let joyBase = null; // {x, y}
  const LONG_PRESS = 0.32, TAP_MOVE = 14;

  function init(g){
    game = g;
    if (!IS_TOUCH) return;
    document.body.classList.add('mobile');
    CFG.renderDist = Math.min(CFG.renderDist, 4); // 모바일 기본 성능
    const opt = document.getElementById('opt-dist');
    if (opt) opt.value = '4';

    const canvas = document.getElementById('game');
    canvas.addEventListener('touchstart', onStart, { passive: false });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', onEnd, { passive: false });
    canvas.addEventListener('touchcancel', onEnd, { passive: false });

    bindBtn('mbtn-jump',
      () => { const p = game.player; p.keys.Space = true; p.pressSpace(game.tGlobal, game.mode); },
      () => { game.player.keys.Space = false; });
    bindBtn('mbtn-sneak', () => {
      const p = game.player;
      p.keys.ShiftLeft = !p.keys.ShiftLeft; // 토글
      document.getElementById('mbtn-sneak').classList.toggle('on', p.keys.ShiftLeft);
    });
    bindBtn('mbtn-inv', () => {
      if (game.uiOpen) game.closeUI();
      else UI.openPanel('inv');
    });
    bindBtn('mbtn-pause', () => { game.openPause(); });
    bindBtn('mbtn-full', () => { game.toggleFullscreen(); });
  }
  function bindBtn(id, down, up){
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); }, { passive: false });
    if (up) el.addEventListener('touchend', e => { e.preventDefault(); up(); }, { passive: false });
  }

  function onStart(e){
    if (game.state !== 'playing' || game.paused || game.uiOpen || game.player.dead) return;
    e.preventDefault();
    Sound.unlock();
    for (const t of e.changedTouches){
      if (t.clientX < window.innerWidth * 0.4 && !joyTouch){
        joyTouch = { id: t.identifier };
        joyBase = { x: t.clientX, y: t.clientY };
        const j = document.getElementById('joystick');
        j.style.left = (t.clientX - 60) + 'px';
        j.style.top = (t.clientY - 60) + 'px';
        j.classList.remove('hidden');
      } else if (!lookTouch){
        lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY, t0: game.tGlobal, moved: 0, mining: false };
      }
    }
  }
  function onMove(e){
    e.preventDefault();
    for (const t of e.changedTouches){
      if (joyTouch && t.identifier === joyTouch.id){
        const dx = t.clientX - joyBase.x, dy = t.clientY - joyBase.y;
        const len = Math.hypot(dx, dy), max = 55;
        const k = len > max ? max / len : 1;
        game.player.touchMove = { jx: dx * k / max, jy: -dy * k / max };
        const knob = document.getElementById('joy-knob');
        knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      } else if (lookTouch && t.identifier === lookTouch.id){
        const dx = t.clientX - lookTouch.x, dy = t.clientY - lookTouch.y;
        lookTouch.moved += Math.abs(dx) + Math.abs(dy);
        lookTouch.x = t.clientX; lookTouch.y = t.clientY;
        const p = game.player;
        p.yaw += dx * CFG.mouseSens * 2.2;
        p.pitch = clamp(p.pitch - dy * CFG.mouseSens * 2.2, -1.55, 1.55);
      }
    }
  }
  function onEnd(e){
    e.preventDefault();
    for (const t of e.changedTouches){
      if (joyTouch && t.identifier === joyTouch.id){
        joyTouch = null;
        game.player.touchMove = null;
        game.player.sprinting = false;
        document.getElementById('joystick').classList.add('hidden');
        document.getElementById('joy-knob').style.transform = '';
      } else if (lookTouch && t.identifier === lookTouch.id){
        const held = game.tGlobal - lookTouch.t0;
        if (lookTouch.mining || lookTouch.attacked){
          game.breakHeld = false; // 채굴/공격 종료
        } else if (held < LONG_PRESS && lookTouch.moved < TAP_MOVE){
          if (!game.tapAttack()) game.tapInteract(); // 짧은 탭 = 몹 공격 우선, 아니면 설치/사용
        }
        lookTouch = null;
      }
    }
  }
  // 매 프레임: 길게 누르는 동안 — 몹 조준 시 연속 공격, 아니면 채굴
  function tick(){
    if (!lookTouch) return;
    if (game.tGlobal - lookTouch.t0 < LONG_PRESS || lookTouch.moved >= TAP_MOVE) return;
    if (game.tapAttack()){ // 몹이 조준선에 있으면 공격 (내부 쿨다운 0.35초)
      lookTouch.attacked = true;
      game.breakHeld = false;
      game.mining = null;
      return;
    }
    if (!lookTouch.mining){
      lookTouch.mining = true;
      if (game.mode === 'creative') game.tapBreak();
      else game.breakHeld = true;
    }
  }
  return { init, tick, IS_TOUCH };
})();

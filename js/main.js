// AETHER WING — game bootstrap, state machine and main loop.
import * as THREE from 'three';
import { $, clamp, lerp } from './util.js';
import { Engine } from './engine.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Particles } from './particles.js';
import { Projectiles } from './projectiles.js';
import { Enemies } from './enemies.js';
import { Pickups } from './pickups.js';
import { HUD } from './hud.js';
import { AudioManager } from './audio.js';

const BOSS_WAVE = 6;

class Game {
  constructor() {
    this.state = 'loading';
    this.engine = new Engine($('app'));
    this.canvas = this.engine.renderer.domElement;
    this.input = new Input(this.canvas);
    this.audio = new AudioManager();
    this.clock = new THREE.Clock();

    this.score = 0; this.combo = 1; this.comboT = 0; this.kills = 0; this.wave = 1;
    this.fireCd = 0; this.missileCd = 0; this.waveDelay = 0; this.spawning = false;

    this._boot();
    this._bindUI();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  async _boot() {
    const setP = (p, msg) => { $('loadFill').style.width = (p * 100) + '%'; $('loadPct').textContent = Math.round(p * 100) + '%'; if (msg) $('loadMsg').textContent = msg; };
    setP(0.08, '지형 생성 중...');
    await frame();
    this.world = new World(this.engine.scene, this.engine.renderer);
    setP(0.42, '대기 · 해양 셰이더 컴파일...');
    await frame();
    this.particles = new Particles(this.engine.scene);
    this.projectiles = new Projectiles(this.engine.scene, this.particles);
    this.enemies = new Enemies(this.engine.scene);
    this.pickups = new Pickups(this.engine.scene, this.particles);
    this.player = new Player(this.engine.scene);
    this.hud = new HUD();
    setP(0.62, '사운드 엔진 초기화...');
    await frame();
    // warm up shaders by rendering one frame
    this.player.updateCamera(this.engine.camera, 0.016);
    this.world.update(0.016, this.engine.camera.position);
    this.engine.render();
    setP(0.78, '음악 스트리밍 준비...');
    try { await this.audio.init(() => {}); } catch (e) { console.warn('audio init failed', e); }
    setP(1, '준비 완료');
    await frame();
    this._toMenu();
  }

  _bindUI() {
    $('playBtn').onclick = () => this._start();
    $('againBtn').onclick = () => this._start();
    $('resumeBtn').onclick = () => this._resume();
    $('restartBtn').onclick = () => this._start();
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state === 'playing') this._pause();
        else if (this.state === 'paused') this._resume();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'playing') this._pause();
    });
    addEventListener('blur', () => { if (this.state === 'playing') this._pause(); });
  }

  _toMenu() {
    this.state = 'menu';
    $('loader').classList.add('hide');
    $('menu').classList.remove('hide');
  }

  _start() {
    $('menu').classList.add('hide');
    $('over').classList.add('hide');
    $('pause').classList.add('hide');
    $('hud').classList.add('on');
    this.audio.ui();

    // reset world state
    this.score = 0; this.combo = 1; this.comboT = 0; this.kills = 0; this.wave = 1;
    this.fireCd = 0; this.missileCd = 0; this.spawning = false; this.waveDelay = 0;
    this.enemies.reset();
    this.projectiles.reset();
    this.particles.reset();
    this.player.reset();
    this.pickups.reset(this.player);

    this.audio.startMusic();
    this.audio.setCombat(0);
    this.state = 'playing';
    this.input.enabled = true;
    this.input.requestLock();
    this._spawnWave();
    this.clock.getDelta();
  }

  _pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.enabled = false;
    this.input.fire = false;
    this.input.exitLock();
    this.audio.pauseMusic(true);
    $('pause').classList.remove('hide');
  }
  _resume() {
    if (this.state !== 'paused') return;
    $('pause').classList.add('hide');
    this.state = 'playing';
    this.input.enabled = true;
    this.audio.pauseMusic(false);
    this.input.requestLock();
    this.clock.getDelta();
  }

  _gameOver(victory) {
    this.state = 'over';
    this.input.enabled = false;
    this.input.exitLock();
    $('hud').classList.remove('on');
    $('overTitle').textContent = victory ? '임무 완수' : '격추됨';
    $('overSub').textContent = victory ? 'MISSION COMPLETE' : 'SHOT DOWN';
    $('finalScore').textContent = Math.floor(this.score).toLocaleString();
    $('finalWave').textContent = this.wave;
    $('finalKills').textContent = this.kills;
    $('over').classList.remove('hide');
    if (victory) this.audio.victory(); else this.audio.defeat();
    this.audio.setCombat(0);
  }

  // ---- waves --------------------------------------------------------------
  _spawnWave() {
    if (this.wave === BOSS_WAVE) {
      this.hud.banner('WARNING', '창공의 파수꾼 접근');
      this.enemies.spawnBoss(this.world, this.player, this.wave);
      this.enemies.spawnWave(3, this.world, this.player, this.wave);
    } else {
      const n = Math.min(3 + this.wave, 11);
      this.hud.banner('WAVE ' + this.wave, n + ' 편대 요격');
      this.enemies.spawnWave(n, this.world, this.player, this.wave);
    }
    this.audio.waveStart();
    this.spawning = false;
  }

  _nextWaveCheck(dt) {
    if (this.spawning) return;
    if (this.enemies.aliveCount === 0) {
      if (this.wave >= BOSS_WAVE) { this._gameOver(true); return; }
      this.spawning = true;
      this.waveDelay = 3.0;
    }
    if (this.waveDelay > 0) {
      this.waveDelay -= dt;
      if (this.waveDelay <= 0) { this.wave++; this._spawnWave(); }
    }
  }

  // ---- combat -------------------------------------------------------------
  _fireEnemyBolt = (pos, dir, speed, dmg) => {
    this.projectiles.fireBolt(pos, dir, speed, dmg, true);
    if (Math.random() < 0.4) this.audio.enemyLaser();
  };

  _onEnemyHit = (e, dmg, point) => {
    const killed = e.hit(dmg);
    if (killed) {
      const scale = e.isBoss ? 3.2 : 1.2;
      this.particles.explosion(e.pos.clone(), scale, e.isBoss ? 0xff4060 : 0xff8a3a);
      this.audio.explosion(e.isBoss ? 2.2 : 1);
      this.kills++;
      this.combo++; this.comboT = 4;
      this.score += (e.isBoss ? 5000 : 120 * this.wave) * this.combo;
      e.mesh.visible = false;
      if (e.isBoss) { this.hud.banner('격추 성공', 'GUARDIAN DOWN'); }
    } else {
      this.hud.hitMark();
    }
  };

  _onPlayerHit = (dmg, point) => {
    if (!this.player.alive) return;
    const dead = this.player.damage(dmg);
    this.hud.damageFlash(clamp(dmg / 40, 0.3, 0.85));
    this.audio.hurt();
    if (dead) this._die();
  };

  _die() {
    if (this.state !== 'playing') return;
    this.particles.explosion(this.player.pos.clone(), 3.5, 0xffaa40);
    this.audio.explosion(2.5);
    this.player.mesh.visible = false;
    this._gameOver(false);
  }

  _playerShoot(dt) {
    this.fireCd -= dt; this.missileCd -= dt;
    if (this.input.fire && this.fireCd <= 0) {
      this.fireCd = 0.10;
      const dir = this.player.forward().clone();
      for (const m of this.player.muzzles()) {
        this.projectiles.fireBolt(m, dir, 900, 10, false);
        this.particles.muzzle(m, dir);
      }
      this.audio.laser();
    }
    if (this.input.consumeMissile() && this.missileCd <= 0 && this.player.missiles > 0) {
      this.missileCd = 0.6;
      this.player.missiles--;
      // lock nearest enemy ahead
      let best = null, bestScore = -Infinity;
      const f = this.player.forward();
      for (const e of this.enemies.list) {
        if (e.dead) continue;
        const to = e.pos.clone().sub(this.player.pos);
        const d = to.length(); if (d > 900) continue;
        const align = to.normalize().dot(f);
        if (align > 0.2) { const s = align * 2 - d / 900; if (s > bestScore) { bestScore = s; best = e; } }
      }
      const dir = this.player.forward().clone();
      this.projectiles.fireMissile(this.player.enginePos().addScaledVector(dir, 8), dir, best, 90);
      this.audio.missile();
    }
  }

  _ramCheck() {
    for (const e of this.enemies.list) {
      if (e.dead) continue;
      const d = e.pos.distanceTo(this.player.pos);
      if (d < e.radius + 5) {
        if (e.isBoss) {
          this._onPlayerHit(28, this.player.pos.clone());
          // shove player back
          const away = this.player.pos.clone().sub(e.pos).normalize();
          this.player.pos.addScaledVector(away, 20);
        } else {
          this.particles.explosion(e.pos.clone(), 1.3, 0xff8a3a);
          this.audio.explosion(1);
          e.hit(9999);
          this.kills++;
          this._onPlayerHit(18, this.player.pos.clone());
        }
      }
    }
  }

  _updateCombatMusic() {
    let intensity = 0;
    if (this.enemies.bossActive) intensity = 1;
    else {
      let near = 0;
      for (const e of this.enemies.list) if (!e.dead && e.pos.distanceTo(this.player.pos) < 700) near++;
      intensity = clamp(near / 3, 0, 1);
    }
    this.audio.setCombat(intensity);
  }

  // ---- main loop ----------------------------------------------------------
  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.state === 'playing') {
      this.input.poll();
      this.player.update(dt, this.input);

      // engine trail
      if (Math.random() < 0.9) {
        const ep = this.player.enginePos();
        this.particles.trail(ep, this.player.boosting ? 0xbff6ff : 0x4fb8e8, this.player.boosting ? 7 : 4);
      }

      this._playerShoot(dt);
      this.enemies.update(dt, this.player, this._fireEnemyBolt, this.world.time);
      this.projectiles.update(dt, this.enemies.list, this.player, this._onEnemyHit, this._onPlayerHit);
      this.pickups.update(dt, this.player, this.world.time,
        () => { // ring
          this.player.addBoost(45); this.score += 250; this.audio.ring();
          if (this.player.missiles < 6) this.player.missiles++;
          this.hud.banner('BOOST +', '');
        },
        () => { // orb
          this.player.addBoost(10); this.player.heal(3); this.score += 80; this.audio.orb();
        });

      this._ramCheck();
      this._nextWaveCheck(dt);
      this._updateCombatMusic();

      // combo timer
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 1; }

      this.particles.update(dt);
      this.player.updateCamera(this.engine.camera, dt);
      this.world.update(dt, this.engine.camera.position);
      this.audio.update(dt);
      this.hud.update(this, this.player, dt);
    } else if (this.state === 'menu') {
      // slow cinematic orbit behind the parked craft
      this.menuT = (this.menuT || 0) + dt * 0.12;
      const cam = this.engine.camera;
      const r = 46, a = this.menuT;
      cam.position.set(Math.cos(a) * r, 262 + Math.sin(a * 0.7) * 6, 900 + Math.sin(a) * r);
      cam.up.set(0, 1, 0);
      cam.lookAt(0, 258, 890);
      if (this.player) { this.player.mesh.position.set(0, 258, 890); this.player.mesh.rotation.y = a * 0.3; }
      this.particles.update(dt);
      this.world.update(dt, cam.position);
    } else if (this.state === 'paused' || this.state === 'over') {
      this.particles.update(dt);
      this.world.update(dt, this.engine.camera.position);
    }

    this.engine.render();
  }
}

function frame() { return new Promise((r) => requestAnimationFrame(r)); }

window.addEventListener('DOMContentLoaded', () => { window.__game = new Game(); });

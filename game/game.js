/* =====================================================================
   ETHERGARD — main controller / state machine / save-load / quests
   ===================================================================== */
"use strict";

const AUDIO_BASE = 'assets/audio/';
const IMG_BASE = 'assets/img/';
const SAVE_KEY = 'ethergard_save_v1';

const SFX_LIST = ['swing', 'hit', 'ehit', 'death', 'hurt', 'coin', 'pickup', 'potion', 'levelup',
  'cast', 'explode', 'heal', 'menu', 'select', 'step', 'door', 'talk', 'roar', 'quest', 'gameover',
  'dash', 'block'];
const IMG_LIST = {
  t_grass: 't_grass', t_grass2: 't_grass2', t_dirt: 't_dirt', t_path: 't_path', t_sand: 't_sand',
  t_stone: 't_stone', t_dfloor: 't_dfloor', t_dwall: 't_dwall', t_cave: 't_cave', t_snow: 't_snow',
  t_lava: 't_lava', t_water: 't_water',
  panel: 'panel', vignette: 'vignette', title_bg: 'title_bg',
  i_sword: 'i_sword', i_greatsword: 'i_greatsword', i_shield: 'i_shield', i_armor: 'i_armor',
  i_key: 'i_key', i_coin: 'i_coin', i_gem: 'i_gem', i_scroll: 'i_scroll', i_meat: 'i_meat',
  i_ring: 'i_ring', i_staff: 'i_staff', i_bow: 'i_bow',
  i_potion_hp: 'i_potion_hp', i_potion_mp: 'i_potion_mp', i_potion_big: 'i_potion_big',
};

const Game = {
  state: 'loading',
  canvas: null, ctx: null, lcv: null, lctx: null,
  player: null, map: null, mapId: null,
  enemies: [], projectiles: [], items: [], npcs: [], chests: [],
  worldT: 0, paused: false,
  questState: {}, qFlags: {}, flags: {},
  trans: null, fade: 0,
  lockMsgCd: 0, victorySeq: 0, bossRef: null, bossSpawned: false,
  lastMap: null, lastSpawn: 'start',

  async init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.lcv = document.createElement('canvas'); this.lcv.width = VIEW_W; this.lcv.height = VIEW_H;
    this.lctx = this.lcv.getContext('2d');
    Input._init(); Audio._init();
    // loading screen text
    this._loadScreen('에셋을 불러오는 중...');
    await Assets.loadImages(Object.fromEntries(Object.entries(IMG_LIST).map(([k, v]) => [k, IMG_BASE + v + '.png'])));
    await Audio.loadSfx(SFX_LIST, AUDIO_BASE);
    this.state = 'title';
    this.last = nowMs();
    requestAnimationFrame(t => this.loop(t));
  },
  _loadScreen(msg) {
    const c = this.ctx; c.fillStyle = '#0a0812'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.fillStyle = '#ffd24a'; c.font = "900 40px Georgia, serif"; c.textAlign = 'center';
    c.fillText('ETHERGARD', VIEW_W / 2, VIEW_H / 2 - 10);
    c.fillStyle = '#aaa'; c.font = "600 18px sans-serif"; c.fillText(msg, VIEW_W / 2, VIEW_H / 2 + 30);
  },

  /* ---------------- new game / save / load ---------------- */
  defaultQuests() {
    return { q_intro: 'active', q_forest: 'locked', q_key: 'locked', q_boss: 'locked', q_end: 'locked' };
  },
  newGame() {
    this.player = new Player(0, 0);
    this.questState = this.defaultQuests();
    this.qFlags = { forestKills: 0 };
    this.flags = {};
    this.bossSpawned = false; this.bossRef = null; this.victorySeq = 0;
    this.loadMap('town', 'start', true);
    this.state = 'play';
    UI.goT = 0; UI.vicT = 0;
    Audio.resume();
  },
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },
  save() {
    try {
      const p = this.player;
      const data = {
        p: { level: p.level, xp: p.xp, xpNext: p.xpNext, baseHp: p.baseHp, baseMp: p.baseMp,
          baseAtk: p.baseAtk, baseDef: p.baseDef, hp: p.hp, mp: p.mp, gold: p.gold,
          equip: p.equip, inv: p.inv, unlockedSkills: p.unlockedSkills },
        mapId: this.mapId === 'boss' ? 'dungeon' : this.mapId, spawn: this.lastSpawn,
        questState: this.questState, qFlags: this.qFlags, flags: this.flags,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      this.notify('저장되었습니다', '#8fffa8');
    } catch (e) { this.notify('저장 실패', '#ff6a6a'); }
  },
  load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!data) return false;
      this.player = new Player(0, 0);
      Object.assign(this.player, data.p);
      this.player.dead = false;
      this.questState = data.questState || this.defaultQuests();
      this.qFlags = data.qFlags || { forestKills: 0 };
      this.flags = data.flags || {};
      this.bossSpawned = false; this.bossRef = null; this.victorySeq = 0;
      const mid = data.mapId && MAP_BUILDERS[data.mapId] ? data.mapId : 'town';
      const spawn = mid === 'town' ? 'start' : (data.spawn || Object.keys(World.get(mid, this.flags).entries)[0]);
      this.loadMap(mid, mid === 'town' ? 'start' : 'entrance', true);
      this.state = 'play';
      return true;
    } catch (e) { console.warn(e); return false; }
  },

  /* ---------------- map management ---------------- */
  loadMap(id, spawnName, snap) {
    this.map = World.get(id, this.flags);
    this.mapId = id; this.lastSpawn = spawnName;
    const entry = this.map.entries[spawnName] || Object.values(this.map.entries)[0] || { x: TILE * 3, y: TILE * 3 };
    this.player.x = entry.x; this.player.y = entry.y;
    this.player.kx = this.player.ky = 0;
    // spawn entities
    this.enemies = [];
    if (!this.map.bossArena || (id === 'boss')) {
      for (const s of this.map.enemySpawns) this.enemies.push(new Enemy(s.type, s.x, s.y));
    }
    this.projectiles = []; this.items = [];
    this.npcs = this.map.npcs.map(n => new Npc(n));
    this.chests = this.map.chests.map(c => Object.assign({}, c));
    Camera.follow(this.player.x, this.player.y - 16, this.map.w * TILE, this.map.h * TILE, true);
    Particles.clear(); FloatText.clear();
    Audio.playMusic(this.map.music, AUDIO_BASE);
    this.fade = 1;
    // boss arena setup
    if (id === 'boss') {
      this.bossSpawned = false; this.bossRef = null;
      if (!this.flags.bossDefeated) {
        // trigger intro then spawn
        setTimeout(() => {
          if (this.mapId !== 'boss') return;
          UI.dialogue.start(DIALOGUE.boss_intro, () => this._spawnBoss());
        }, 500);
      } else {
        // arena cleared: place return portal
        this.map.portals.push({ tx: 12, ty: 2, w: 1, h: 1, to: 'dungeon', spawn: 'fromBoss' });
      }
    }
    if (id === 'town' && this.questState.q_end === 'active') this.notify('촌장 에런에게 승리를 알리자!', '#ffd24a');
  },
  _spawnBoss() {
    if (this.flags.bossDefeated) return;
    const b = new Enemy('abyss_lord', px2(12), px2(7));
    this.enemies.push(b); this.bossRef = b; this.bossSpawned = true;
    Audio.play('roar', 0.9); Camera.shake(12);
  },

  startTransition(to, spawn) {
    if (this.trans) return;
    this.trans = { phase: 'out', t: 0, to, spawn };
    this.save();  // autosave on area change
  },

  /* ---------------- spawning helpers ---------------- */
  spawnProjectile(x, y, ang, sk, side) { this.projectiles.push(new Projectile(x, y, ang, sk, side)); },
  spawnEnemy(type, x, y) { const e = new Enemy(type, x, y); this.enemies.push(e); return e; },
  addGroundItem(x, y, kind, amount) { this.items.push(new GroundItem(x, y, kind, amount)); },
  notify(msg, col) { UI.notify(msg, col); },

  /* ---------------- quests ---------------- */
  currentQuest() {
    for (const qid of QUEST_ORDER) if (this.questState[qid] === 'active') {
      return { id: qid, title: QUESTS[qid].title, objectiveText: this.questObjectiveText(qid) };
    }
    return null;
  },
  questObjectiveText(qid) {
    if (qid === 'q_forest') {
      const k = Math.min(6, this.qFlags.forestKills || 0);
      const shrine = this.flags.shrineTaken ? '✔' : '✘';
      return `마물 처치 ${k}/6 · 제단 조사 ${shrine}`;
    }
    return QUESTS[qid].objective;
  },
  advanceQuest(from, to) {
    if (this.questState[from] === 'active') this.questState[from] = 'done';
    if (to && this.questState[to] === 'locked') this.questState[to] = 'active';
    Audio.play('quest', 0.6);
    if (to) this.notify('새 퀘스트: ' + QUESTS[to].title, '#ffd24a');
  },
  checkForestProgress() {
    if (this.questState.q_forest === 'active' && (this.qFlags.forestKills || 0) >= 6 && this.flags.shrineTaken) {
      this.advanceQuest('q_forest', 'q_key');
      this.notify('숲 깊은 곳에 던전 열쇠가 있다는 소문이...', '#e8e8ee');
    }
  },

  /* ---------------- combat callbacks ---------------- */
  onEnemyKilled(e) {
    const p = this.player;
    p.addXp(e.def.xp, this);
    // gold coins
    const g = e.def.gold; let left = g;
    const n = clamp(Math.round(g / 8), 1, 6);
    for (let i = 0; i < n; i++) { const amt = i === n - 1 ? left : Math.max(1, Math.round(g / n)); left -= amt;
      this.addGroundItem(e.x + rand(-10, 10), e.y + rand(-6, 6), 'coin', Math.max(1, amt)); }
    // item loot
    for (const [id, ch] of (e.def.loot || [])) {
      if (id === 'coin') continue;
      if (chance(ch)) this.addGroundItem(e.x + rand(-14, 14), e.y + rand(-8, 8), id, 1);
    }
    // quest kills
    if (this.questState.q_forest === 'active') { this.qFlags.forestKills = (this.qFlags.forestKills || 0) + 1; this.checkForestProgress(); }
    // boss
    if (e.boss) this._onBossDefeated();
  },
  _onBossDefeated() {
    this.flags.bossDefeated = true;
    this.bossRef = null;
    if (this.player.hasItem('soul_scroll')) { FloatText.add(this.player.x, this.player.y - 60, '봉인!', '#c86aff', 30, true); }
    // reward
    this.player.addItem('abyss_edge', 1);
    this.player.gold += 500;
    this.notify('전설의 무기 「심연의 대검」 획득!', '#ff7ad2');
    for (let i = 0; i < 3; i++) this.addGroundItem(px2(12) + rand(-40, 40), px2(9) + rand(-20, 20), 'potion_big', 1);
    if (this.questState.q_boss === 'active') this.advanceQuest('q_boss', 'q_end');
    Audio.playMusic('victory', AUDIO_BASE);
    this.victorySeq = 4.0; // seconds until warp to town
    Camera.shake(16);
  },
  onPlayerDeath() {
    Audio.stopMusic(); Audio.play('gameover', 0.7);
    this.state = 'gameover'; UI.goT = 0;
  },

  /* ---------------- interactions ---------------- */
  interact() {
    const p = this.player;
    // nearest npc/chest within range
    let best = null, bestD = 70, kind = null;
    for (const n of this.npcs) {
      if (!n.talk || n.bossTrigger) continue;
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < bestD) { best = n; bestD = d; kind = 'npc'; }
    }
    for (const c of this.chests) {
      if (c.opened) continue;
      const d = dist(p.x, p.y, c.x, c.y);
      if (d < bestD) { best = c; bestD = d; kind = 'chest'; }
    }
    if (!best) return;
    if (kind === 'npc') this.talkTo(best);
    else this.openChest(best);
  },
  talkTo(n) {
    // shop
    const src = n.shop ? null : null;
    if (n.shrine) {
      if (!this.flags.shrineTaken) {
        UI.dialogue.start(DIALOGUE.shrine, () => {
          this.flags.shrineTaken = true;
          this.player.addItem('ancient_gem', 1);
          this.notify('고대의 보석을 얻었다', '#7ad2ff');
          Particles.burst(n.x, n.y - 60, 30, { color: ['#7ad2ff', '#d0f0ff'], glow: true, spMax: 200 });
          this.checkForestProgress();
        });
      } else UI.dialogue.start([{ name: '고대의 제단', portrait: 'shrine', text: '제단은 조용히 빛나고 있다. 이미 보석을 얻었다.' }]);
      return;
    }
    if (n.shop) {
      UI.dialogue.start(DIALOGUE.merchant, () => this.openShop());
      return;
    }
    // elder: quest-dependent
    if (n.talk === 'elder') { this.talkElder(); return; }
    const lines = DIALOGUE[n.talk] || [{ name: n.name || '', portrait: 'villager', text: '...' }];
    UI.dialogue.start(lines);
  },
  talkElder() {
    const qs = this.questState;
    if (qs.q_intro === 'active') {
      UI.dialogue.start(DIALOGUE.elder_intro, () => this.advanceQuest('q_intro', 'q_forest'));
    } else if (qs.q_forest === 'active') {
      UI.dialogue.start(DIALOGUE.elder_forest);
    } else if (qs.q_key === 'active') {
      UI.dialogue.start(DIALOGUE.elder_key);
    } else if (qs.q_boss === 'active') {
      if (!this.flags.gaveScroll) {
        UI.dialogue.start(DIALOGUE.elder_boss, () => { this.flags.gaveScroll = true; this.player.addItem('soul_scroll', 1); this.notify('봉인의 두루마리를 받았다', '#c86aff'); });
      } else UI.dialogue.start(DIALOGUE.elder_boss);
    } else if (qs.q_end === 'active') {
      UI.dialogue.start(DIALOGUE.elder_end, () => { this.advanceQuest('q_end', null); this.questState.q_end = 'done'; this._toVictory(); });
    } else {
      UI.dialogue.start([{ name: '촌장 에런', portrait: 'elder', text: '평화로운 날이군. 고맙네, 영웅이여.' }]);
    }
  },
  openChest(c) {
    c.opened = true;
    if (c.flag) this.flags[c.flag] = true;
    Audio.play('door', 0.5); Audio.play('pickup', 0.5);
    Particles.burst(c.x, c.y - 14, 20, { color: ['#ffd24a', '#fff2b0'], glow: true, grav: -40, spMax: 140 });
    const loot = c.loot || {};
    if (loot.key) {
      this.player.addItem(loot.key, 1);
      this.notify('획득: ' + ITEMS[loot.key].name, '#ffd24a');
      if (loot.key === 'dungeon_key' && this.questState.q_key === 'active') {
        this.advanceQuest('q_key', 'q_boss'); this.flags.canEnterDungeon = true;
      }
    }
    if (loot.item) { this.addGroundItem(c.x, c.y - 6, loot.item, 1); }
    if (loot.gold) this.addGroundItem(c.x, c.y - 6, 'coin', loot.gold);
    if (loot.potions) for (let i = 0; i < loot.potions; i++) this.addGroundItem(c.x + rand(-16, 16), c.y, 'potion_hp', 1);
    UI.dialogue.start([{ name: '상자', portrait: 'sign', text: '상자를 열었다! 안에서 보물이 쏟아진다.' }]);
  },
  openShop() {
    UI.shop.start(['potion_hp', 'potion_mp', 'potion_big', 'meat', 'iron_sword', 'knight_sword',
      'leather_armor', 'chain_armor', 'iron_shield', 'power_ring', 'guard_ring', 'vitality_amulet']);
  },
  buyItem(id) {
    const it = ITEMS[id]; if (!it) return;
    if (this.player.gold < it.price) { this.notify('골드가 부족합니다', '#ff6a6a'); Audio.play('menu', 0.3); return; }
    this.player.gold -= it.price; this.player.addItem(id, 1);
    Audio.play('coin', 0.5); this.notify('구매: ' + it.name, '#8fffa8');
  },
  useInvItem(id) {
    const it = ITEMS[id]; if (!it) return;
    if (it.type === 'consumable') { this.player.useConsumable(id, this); Audio.play('select', 0.3); }
    else if (['weapon', 'armor', 'shield', 'acc'].includes(it.type)) {
      this.player.equip[it.type] = id; Audio.play('select', 0.4); this.notify('장착: ' + it.name, '#8fffa8');
    }
  },
  quickPotion(type) {
    const p = this.player;
    const id = type === 'hp' ? (p.hasItem('potion_hp') ? 'potion_hp' : p.hasItem('meat') ? 'meat' : p.hasItem('potion_big') ? 'potion_big' : null)
                            : (p.hasItem('potion_mp') ? 'potion_mp' : p.hasItem('potion_big') ? 'potion_big' : null);
    if (id) p.useConsumable(id, this);
    else this.notify(type === 'hp' ? '체력 물약이 없습니다' : '마나 물약이 없습니다', '#ff6a6a');
  },

  _toVictory() { this.state = 'victory'; UI.vicT = 0; Audio.playMusic('victory', AUDIO_BASE); },

  /* ---------------- portals ---------------- */
  checkPortals() {
    if (this.trans) return;
    const p = this.player;
    for (const pt of this.map.portals) {
      const rx = pt.tx * TILE, ry = pt.ty * TILE, rw = pt.w * TILE, rh = pt.h * TILE;
      if (p.x > rx - 6 && p.x < rx + rw + 6 && p.y > ry - 6 && p.y < ry + rh + 6) {
        // locked?
        if (pt.needFlag && !this.flags[pt.needFlag]) {
          if (pt.requireKey && !p.hasItem(pt.requireKey)) {
            if (this.lockMsgCd <= 0) { this.notify(pt.lockedMsg || '지나갈 수 없다.', '#ff9a5a'); Audio.play('menu', 0.3); this.lockMsgCd = 1.5; }
            return;
          }
          // has key but flag not set -> allow & set (opening the seal)
          this.flags[pt.needFlag] = true; Audio.play('door', 0.6);
        }
        Audio.play('door', 0.5);
        this.startTransition(pt.to, pt.spawn);
        return;
      }
    }
  },

  /* ---------------- main loop ---------------- */
  loop(t) {
    let realDt = (t - this.last) / 1000; this.last = t;
    if (realDt > 0.05) realDt = 0.05; if (realDt < 0) realDt = 0;
    Time.update(realDt);
    this.update(realDt);
    this.render();
    Input.clear();
    requestAnimationFrame(tt => this.loop(tt));
  },

  update(realDt) {
    UI.updateNotifs(realDt);
    if (this.lockMsgCd > 0) this.lockMsgCd -= realDt;

    if (this.state === 'title') {
      if (Input.mouse.pressed) {
        for (const r of UI.rects || []) if (UI._hit(r.x, r.y, r.w, r.h)) {
          Audio.resume(); Audio.play('select', 0.5);
          if (r.label === '이어하기') { if (!this.load()) this.newGame(); }
          else this.newGame();
          return;
        }
      }
      return;
    }
    if (this.state === 'gameover') {
      if (Input.mouse.pressed) for (const r of UI.rects || []) if (UI._hit(r.x, r.y, r.w, r.h)) {
        Audio.play('select', 0.5);
        if (r.act === 'load') { if (!this.load()) this.toTitle(); } else this.toTitle();
      }
      return;
    }
    if (this.state === 'victory') {
      if (Input.mouse.pressed) for (const r of UI.rects || []) if (UI._hit(r.x, r.y, r.w, r.h)) { Audio.play('select', 0.5); this.toTitle(); }
      return;
    }
    if (this.state !== 'play') return;

    // ----- overlays: dialogue / menu / shop / pause -----
    if (UI.dialogue.active) {
      UI.dialogue.update(realDt);
      if (Input.press(' ', 'e', 'Enter') || Input.mouse.pressed) UI.dialogue.advance();
      this._updateAmbientOnly(realDt);
      return;
    }
    if (this.paused) {
      if (Input.press('Escape')) { this.paused = false; return; }
      if (Input.mouse.pressed) for (const r of UI.pauseRects) if (UI._hit(r.x, r.y, r.w, r.h)) {
        Audio.play('select', 0.4);
        if (r.act === 'resume') this.paused = false;
        else if (r.act === 'save') this.save();
        else if (r.act === 'mute') Audio.setMuted(!Audio.muted);
        else if (r.act === 'title') { this.paused = false; this.toTitle(); }
      }
      return;
    }
    if (UI.menu.open) {
      if (Input.press('i', 'Tab', 'Escape')) UI.menu.toggle();
      if (Input.mouse.pressed) for (const r of UI.menu.rects) if (UI._hit(r.x, r.y, r.w, r.h)) { r.act && r.act(); break; }
      return;
    }
    if (UI.shop.open) {
      if (Input.press('Escape', 'i')) { UI.shop.open = false; Audio.play('menu', 0.3); }
      if (Input.mouse.pressed) for (const r of UI.shop.rects) if (UI._hit(r.x, r.y, r.w, r.h)) { r.act && r.act(); break; }
      return;
    }

    // ----- global play keys -----
    if (Input.press('Escape')) { this.paused = true; return; }
    if (Input.press('i', 'Tab')) { UI.menu.toggle(); return; }
    if (Input.press('e', 'f')) { this.interact(); }
    if (Input.press('1')) this.quickPotion('hp');
    if (Input.press('2')) this.quickPotion('mp');
    if (Input.press('q')) { const p = this.player; p.skill = (p.skill + 1) % p.unlockedSkills.length; Audio.play('menu', 0.3); }
    const p = this.player;
    if (Input.press('j') || Input.mouse.pressed) p.attack(this);
    if (Input.press('k', 'Shift')) p.dash(this);
    if (Input.press('l') || Input.mouse.rpressed) p.castSkill(this);

    // ----- world update (respect hitstop) -----
    const worldDt = Time.scale > 0 ? realDt : 0;
    this.worldT += worldDt;

    p.update(worldDt, this);
    for (const e of this.enemies) e.update(worldDt, this);
    for (const pr of this.projectiles) pr.update(worldDt, this);
    for (const it of this.items) it.update(worldDt, this);
    for (const n of this.npcs) n.update(worldDt);
    Particles.update(worldDt); FloatText.update(realDt);
    // cull dead
    this.enemies = this.enemies.filter(e => !e.dead);
    this.projectiles = this.projectiles.filter(pr => !pr.dead);
    this.items = this.items.filter(it => !it.dead);

    Camera.update(realDt);
    Camera.follow(p.x, p.y - 16, this.map.w * TILE, this.map.h * TILE);
    if (this.fade > 0) this.fade = Math.max(0, this.fade - realDt * 3);

    // portals + transitions
    this.checkPortals();
    if (this.trans) this._updateTrans(realDt);

    // victory warp sequence after boss
    if (this.victorySeq > 0) {
      this.victorySeq -= realDt;
      if (this.victorySeq <= 0 && this.mapId === 'boss') { this.loadMap('town', 'start', true); this.notify('마을로 귀환했다. 에런에게 알리자.', '#ffd24a'); }
    }
  },
  _updateAmbientOnly(realDt) {
    // keep world lightly animating (idle bobs, particles) but frozen gameplay
    this.worldT += realDt;
    for (const n of this.npcs) n.update(realDt);
    for (const e of this.enemies) e.animT += realDt;
    Particles.update(realDt); FloatText.update(realDt); Camera.update(realDt);
    if (this.fade > 0) this.fade = Math.max(0, this.fade - realDt * 3);
  },
  _updateTrans(realDt) {
    this.trans.t += realDt;
    if (this.trans.phase === 'out') {
      this.fade = Math.min(1, this.trans.t / 0.22);
      if (this.trans.t >= 0.22) {
        this.loadMap(this.trans.to, this.trans.spawn, true);
        this.trans = { phase: 'in', t: 0 };
      }
    } else {
      this.fade = Math.max(0, 1 - this.trans.t / 0.28);
      if (this.trans.t >= 0.28) { this.fade = 0; this.trans = null; }
    }
  },

  toTitle() {
    this.state = 'title'; this.paused = false;
    UI.menu.open = false; UI.shop.open = false; UI.dialogue.active = false;
    Audio.playMusic('title', AUDIO_BASE);
  },

  /* ---------------- render ---------------- */
  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = true;
    if (this.state === 'loading') return;
    if (this.state === 'title') { UI.drawTitle(ctx, this, this.hasSave()); return; }

    // world
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    World.drawGround(ctx, this.map);

    // depth-sorted render list
    const rl = [];
    for (const pr of this.map.props) {
      const sx = pr.x - Camera.vx;
      if (sx < -120 || sx > VIEW_W + 120) continue;
      const sy = pr.y - Camera.vy; if (sy < -160 || sy > VIEW_H + 160) continue;
      rl.push({ y: pr.y, fn: () => (Props[pr.type] || Props.rock)(ctx, pr.x - Camera.vx, pr.y - Camera.vy, pr.data, this.worldT) });
    }
    for (const c of this.chests) rl.push({ y: c.y, fn: () => Props.chest(ctx, c.x - Camera.vx, c.y - Camera.vy, c) });
    for (const it of this.items) rl.push({ y: it.y, fn: () => it.draw(ctx) });
    for (const n of this.npcs) if (!n.invisible) rl.push({ y: n.y, fn: () => n.draw(ctx) });
    for (const e of this.enemies) rl.push({ y: e.y, fn: () => e.draw(ctx, this) });
    rl.push({ y: this.player.y, fn: () => this.player.draw(ctx, this) });
    rl.sort((a, b) => a.y - b.y);
    for (const o of rl) o.fn();

    // projectiles + particles + text above
    for (const pr of this.projectiles) pr.draw(ctx);
    Particles.draw(ctx);
    FloatText.draw(ctx);

    // interaction prompt
    this._drawInteractPrompt(ctx);
    // boss hp bar
    if (this.bossRef && !this.bossRef.dead) this._drawBossBar(ctx);

    // lighting
    this._drawLighting(ctx);

    // vignette
    const vig = Assets.img['vignette'];
    if (vig) { ctx.globalAlpha = 0.55; ctx.drawImage(vig, 0, 0, VIEW_W, VIEW_H); ctx.globalAlpha = 1; }

    // HUD + overlays
    if (this.state === 'play') {
      UI.drawHUD(ctx, this);
      if (UI.dialogue.active) UI.dialogue.draw(ctx);
      if (UI.menu.open) UI.menu.draw(ctx, this);
      if (UI.shop.open) UI.shop.draw(ctx, this);
      if (this.paused) UI.drawPause(ctx, this);
      if (this.victorySeq > 0) { ctx.fillStyle = `rgba(255,240,200,${clamp(0.4 - this.victorySeq * 0.1, 0, 0.4)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    }
    if (this.state === 'gameover') UI.drawGameOver(ctx, this);
    if (this.state === 'victory') UI.drawVictory(ctx, this);

    // fade
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  },

  _drawLighting(ctx) {
    const a = this.map.ambient || [0, 0, 0, 0];
    if (a[3] <= 0.01) return;
    const lctx = this.lctx;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.fillStyle = rgba(a[0], a[1], a[2], a[3]); lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const punch = (x, y, r) => {
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.beginPath(); lctx.arc(x, y, r, 0, TAU); lctx.fill();
    };
    // player light
    punch(this.player.x - Camera.vx, this.player.y - 16 - Camera.vy, 220);
    for (const l of this.map.lights) {
      const fl = l.flicker ? (1 + Math.sin(nowMs() / 90 + l.x) * l.flicker + rand(-l.flicker, l.flicker) * 0.5) : 1;
      punch(l.x - Camera.vx, l.y - Camera.vy, l.r * fl);
    }
    // projectiles emit light
    for (const pr of this.projectiles) punch(pr.x - Camera.vx, pr.y - Camera.vy, 90);
    if (this.bossRef && !this.bossRef.dead) punch(this.bossRef.x - Camera.vx, this.bossRef.y - 40 - Camera.vy, 200);
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.lcv, 0, 0);
    // warm/cool colored glow (additive) for light sources
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of this.map.lights) {
      const x = l.x - Camera.vx, y = l.y - Camera.vy;
      if (x < -200 || x > VIEW_W + 200) continue;
      const fl = l.flicker ? (1 + Math.sin(nowMs() / 90 + l.x) * l.flicker) : 1;
      const g = ctx.createRadialGradient(x, y, 0, x, y, l.r * 0.7 * fl);
      const c = l.color || [255, 200, 120];
      g.addColorStop(0, rgba(c[0], c[1], c[2], 0.18)); g.addColorStop(1, rgba(c[0], c[1], c[2], 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, l.r * 0.7 * fl, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },

  _drawInteractPrompt(ctx) {
    const p = this.player; let best = null, bd = 70;
    for (const n of this.npcs) { if (!n.talk || n.bossTrigger) continue; const d = dist(p.x, p.y, n.x, n.y); if (d < bd) { best = n; bd = d; } }
    for (const c of this.chests) { if (c.opened) continue; const d = dist(p.x, p.y, c.x, c.y); if (d < bd) { best = c; bd = d; } }
    if (!best) return;
    const sx = best.x - Camera.vx, sy = best.y - Camera.vy - (best.talk ? 54 : 40) - (best.invisible ? 0 : 30);
    const b = Math.sin(nowMs() / 200) * 3;
    UI.panel(ctx, sx - 58, sy - 22 + b, 116, 30, 0.85);
    UI.text(ctx, "[E] " + (best.name || (best.talk ? '대화' : '열기')), sx, sy - 2 + b, 15, "#ffd24a", 'center', '800');
  },

  _drawBossBar(ctx) {
    const b = this.bossRef;
    const w = 640, x = VIEW_W / 2 - w / 2, y = 30;
    UI.text(ctx, b.def.name, VIEW_W / 2, y - 4, 22, "#ff6a8a", 'center', '900');
    UI.bar(ctx, x, y + 4, w, 18, b.hp / b.maxHp, "#8a1f3f", "#ff3a6a");
    const phase = b.phase || 1;
    UI.text(ctx, "PHASE " + phase, VIEW_W / 2, y + 40, 13, "#e8a0b0", 'center', '700');
  },
};

function px2(t) { return t * TILE + TILE / 2; }

/* boot */
window.addEventListener('load', () => { Game.init(); });

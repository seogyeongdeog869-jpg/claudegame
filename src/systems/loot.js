// ============================================================
//  systems/loot.js — 장비 드랍 & 습득
//  저주/보스가 죽으면 등급색 빛나는 주구 상자를 떨어뜨린다.
//  플레이어가 가까이 가면 자동 습득 → 인벤토리에 저장.
// ============================================================
JJK.LootManager = class {
  constructor(scene, world, game) {
    this.scene = scene;
    this.world = world;
    this.game = game;
    this.drops = []; // { mesh, glow, item, life }
    this.RARITY_COLOR = { 3: 0x5b9bd5, 4: 0xc77dff, 5: 0xffd166 };
  }

  // 지정 위치에 등급 랜덤(또는 고정) 장비 드랍
  spawnDrop(pos, rarity) {
    const item = JJK.rollEquipment(rarity);
    const color = this.RARITY_COLOR[rarity];

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshLambertMaterial({ color: 0x2a2430, emissive: color, emissiveIntensity: 0.5 })
    );
    // 바닥 표식 링 (멀리서도 눈에 띄게)
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.8, 20),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;

    const y = this.world.getHeight(pos.x, pos.z);
    mesh.position.set(pos.x, y + 0.6, pos.z);
    glow.position.set(pos.x, y + 0.08, pos.z);
    this.scene.add(mesh, glow);

    this.drops.push({ mesh: mesh, glow: glow, item: item, life: 60, baseY: y + 0.6, phase: Math.random() * 6 });
  }

  update(dt, player) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      d.phase += dt * 3;
      d.mesh.rotation.y += dt * 2;
      d.mesh.position.y = d.baseY + Math.sin(d.phase) * 0.15;

      // 습득
      const dist = d.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 0.6, 0)));
      if (!player.dead && dist < 2.4) {
        const stored = this.game.progress.addEquipment(d.item);
        const tag = JJK.RARITY[d.item.rarity].tag;
        if (stored) {
          this.game.hud.showNotice('장비 획득 — [' + tag + '] ' + d.item.name);
        } else {
          const refund = JJK.EQUIP_RARITY[d.item.rarity].sell;
          this.game.progress.addCrystals(refund);
          this.game.hud.showNotice('가방이 가득! [' + tag + '] ' + d.item.name + ' 자동 분해 +' + refund);
        }
        this.game.effects.burst(d.mesh.position, { count: 14, color: this.RARITY_COLOR[d.item.rarity], speed: 6, life: 0.5 });
        this._remove(i);
        continue;
      }
      if (d.life <= 0) this._remove(i);
    }
  }

  _remove(i) {
    const d = this.drops[i];
    this.scene.remove(d.mesh, d.glow);
    d.mesh.geometry.dispose(); d.mesh.material.dispose();
    d.glow.geometry.dispose(); d.glow.material.dispose();
    this.drops.splice(i, 1);
  }
};

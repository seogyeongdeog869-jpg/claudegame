using UnityEngine;

namespace Riftline
{
    /// <summary>
    /// One bot: perceives, fights (reaction time, head/body choice, bursts, counter-strafing, crouch spray, scoping),
    /// follows team orders, plants/defuses, investigates sounds, picks up guns and uses its agent's utility.
    /// </summary>
    [DefaultExecutionOrder(-50)]
    public class BotBrain : MonoBehaviour
    {
        Combatant self;
        BotProfile profile;
        BotPerception perception;
        BotAim aim;
        BotNavigator nav;
        BotOrder order;
        bool hasOrder, dummy;

        Combatant target;
        float reactionTimer, burstPause, strafeTimer, strafeDir = 1f, semiTimer, holdScan, utilityTimer, flashPanic;
        int burstShots;
        bool aimHead, stopToShoot, crouchSpray;
        Vector3 dummyAnchor;

        public BotOrder Order => order;
        public BotPerception Perception => perception;

        public void Init(Combatant c, BotProfile p)
        {
            self = c;
            profile = p;
            perception = new BotPerception(c, p);
            aim = new BotAim(c, p);
            nav = new BotNavigator(c);
            MatchEvents.Noise += OnNoise;
            c.Weapons.Fired += OnFired;
        }

        void OnDestroy()
        {
            MatchEvents.Noise -= OnNoise;
            if (self != null) self.Weapons.Fired -= OnFired;
        }

        public void MakeDummy() => dummy = true;

        public void SetOrder(BotOrder o)
        {
            order = o;
            hasOrder = true;
            nav.SetDestination(o.Goal, true);
        }

        public void OnRespawn()
        {
            perception.Clear();
            aim.ResetTarget();
            target = null;
            hasOrder = false;
            nav.Stop();
            dummyAnchor = self.transform.position;
        }

        public void OnDamaged(DamageInfo info)
        {
            if (info.Attacker != null && self.IsEnemy(info.Attacker))
                perception.Share(info.Attacker, info.Attacker.transform.position);
        }

        public void OnFlashed(float duration) => flashPanic = duration;

        void OnNoise(Vector3 pos, float radius, Combatant source)
        {
            if (self != null && self.Alive) perception.Hear(pos, radius, source);
        }

        void OnFired(WeaponDef d)
        {
            burstShots++;
            semiTimer = d.Automatic ? 0f : 1f / d.FireRate * Random.Range(1.15f, 1.6f);
        }

        void Update()
        {
            var match = Match.Current;
            if (self == null || !self.Alive || match == null) return;
            float dt = Time.deltaTime;
            var w = self.Weapons;
            w.TriggerHeld = w.TriggerPressed = w.AltHeld = w.AltPressed = w.ReloadPressed = false;

            if (dummy)
            {
                DummyUpdate(dt);
                return;
            }
            if (match.InputFrozen)
            {
                self.Motor.MaxSpeed = 0f;
                self.Motor.Tick(Vector3.zero, false, false, false, dt);
                return;
            }

            perception.Tick(dt);
            if (flashPanic > 0f) flashPanic -= dt;
            Vector3 wish = Vector3.zero;
            bool walk = false, crouch = false, jump = false, interact = false;
            bool combatAllowed = match.CombatAllowed;
            var enemy = combatAllowed ? perception.BestVisible : null;

            if (flashPanic > 0f && enemy == null)
            {
                strafeTimer -= dt;
                if (strafeTimer <= 0f) { strafeTimer = Random.Range(0.3f, 0.6f); strafeDir = -strafeDir; }
                wish = Quaternion.Euler(0f, self.Yaw, 0f) * new Vector3(strafeDir, 0f, -0.5f);
            }
            else if (enemy != null)
            {
                Fight(enemy, dt, ref wish, ref walk, ref crouch);
            }
            else
            {
                target = null;
                aim.ResetTarget();
                Objective(match, dt, ref wish, ref walk, ref interact);
                if (combatAllowed) ThinkUtility(match, dt);
            }

            if (nav.WantsJump && self.Motor.Grounded && Random.value < 0.05f) jump = true;
            bool busy = match.IsInteracting(self) || self.Abilities.Casting;
            self.Motor.MaxSpeed = busy ? 0f : w.BaseMoveSpeed * w.MoveSpeedMultiplier * self.SlowFactor;
            self.Motor.Tick(busy ? Vector3.zero : wish, walk, crouch, jump, dt);
            match.Interact(self, interact);
        }

        // ------------------------------------------------------------------ combat

        void Fight(Combatant enemy, float dt, ref Vector3 wish, ref bool walk, ref bool crouch)
        {
            var w = self.Weapons;
            if (self.Abilities.Equipped != null) self.Abilities.Cancel();
            if (w.SpikeInHand || w.Holstered) w.EquipBest();
            float dist = Vector3.Distance(self.EyePosition, enemy.CenterMass);
            if (enemy != target)
            {
                bool fresh = target == null;
                target = enemy;
                reactionTimer = profile.Reaction * Random.Range(0.8f, 1.35f) * (fresh ? 1f : 0.55f);
                aimHead = Random.value < profile.HeadChance || (w.Current != null && w.Current.Def.Class == WeaponClass.Sniper && Random.value < 0.3f);
                burstShots = 0;
                stopToShoot = Random.value < profile.CounterStrafe;
                crouchSpray = Random.value < 0.35f;
                nav.Stop();
            }
            reactionTimer -= dt;

            var cur = w.Current;
            if (cur == null) return;
            var d = cur.Def;
            if (d.IsGun && cur.Ammo <= 0)
            {
                if (cur.Reserve > 0 && dist > 9f) w.ReloadPressed = true;
                else if (w.Secondary != null && cur != w.Secondary && w.Secondary.Ammo > 0) w.Equip(WeaponSlot.Secondary);
                else if (cur.Reserve > 0) w.ReloadPressed = true;
                else w.Equip(WeaponSlot.Melee);
            }
            if (d.Scoped && !w.Aiming && dist > 7f) w.AltPressed = true;

            float off = aim.TrackTarget(enemy, aimHead, dt);
            float tolerance = aim.ToleranceFor(enemy, aimHead) * 1.6f + (burstShots > 0 ? w.CurrentSpread() * 0.4f : 0.2f);
            int burstLen = d.Class == WeaponClass.Sniper || !d.Automatic ? 1 : dist > 28f ? 2 : dist > 14f ? 4 : 10;

            if (burstShots >= burstLen)
            {
                burstShots = 0;
                burstPause = dist > 28f ? Random.Range(0.3f, 0.45f) : Random.Range(0.18f, 0.32f);
                stopToShoot = Random.value < profile.CounterStrafe;
            }
            if (burstPause > 0f) burstPause -= dt;
            if (semiTimer > 0f) semiTimer -= dt;

            bool ready = reactionTimer <= 0f && burstPause <= 0f && semiTimer <= 0f && off < tolerance && !w.Equipping && !w.Reloading;
            bool slowEnough = !stopToShoot || self.Motor.HorizontalSpeed < 1.2f;

            strafeTimer -= dt;
            if (strafeTimer <= 0f)
            {
                strafeTimer = Random.Range(0.28f, 0.7f);
                strafeDir = Random.value < 0.5f ? -1f : 1f;
            }
            bool shooting = ready && slowEnough;
            if (!(stopToShoot && (ready || burstShots > 0)) && d.Class != WeaponClass.Sniper)
            {
                Vector3 right = Quaternion.Euler(0f, self.Yaw, 0f) * Vector3.right;
                wish = right * strafeDir;
                if (profile.Aggression > 0.7f && dist > 12f) wish += Quaternion.Euler(0f, self.Yaw, 0f) * Vector3.forward * 0.5f;
                if (self.Health < 40f && dist < 25f) wish -= Quaternion.Euler(0f, self.Yaw, 0f) * Vector3.forward * 0.6f;
            }
            if (shooting)
            {
                w.TriggerHeld = true;
                w.TriggerPressed = true;
                if (d.Class == WeaponClass.Melee && dist > 2.5f) { w.TriggerHeld = w.TriggerPressed = false; wish = (enemy.transform.position - self.transform.position).normalized; }
            }
            crouch = crouchSpray && dist < 12f && w.TriggerHeld && d.Automatic;
            walk = false;
        }

        // ------------------------------------------------------------------ objectives & orders

        void Objective(Match match, float dt, ref Vector3 wish, ref bool walk, ref bool interact)
        {
            var w = self.Weapons;
            if (w.Current != null && w.Current.Def.IsGun && w.Current.Ammo < w.Current.Def.MagSize * 0.5f && w.Current.Reserve > 0)
                w.ReloadPressed = true;
            if (w.Current != null && w.Current.Def.Scoped && w.Aiming && hasOrder && order.Mode != BotMode.Hold) w.SetZoom(-1);
            if (match.Phase == MatchPhase.BuyPhase)
            {
                LookAround(dt, self.Yaw);
                return;
            }

            if (TryPickupWeapon(ref wish)) return;
            if (match.FreeForAll && (!hasOrder || nav.Arrived)) Roam();

            var spike = match.Spike;
            if (spike != null && spike.State == Spike.SpikeState.Carried && spike.Carrier == self && hasOrder && order.Mode == BotMode.Plant)
            {
                var site = match.Spike != null ? MapRuntime.Current.Data.SiteAt(self.transform.position) : null;
                if (site != null && perception.Freshest(2f) == null)
                {
                    interact = true;
                    LookAround(dt, self.Yaw);
                    return;
                }
            }
            if (spike != null && spike.State == Spike.SpikeState.Planted && self.Team == Team.Defend && hasOrder && order.Mode == BotMode.Defuse)
            {
                float dd = Vector3.Distance(self.transform.position, spike.transform.position);
                if (dd < 1.4f)
                {
                    interact = true;
                    aim.TrackPoint(spike.transform.position + Vector3.up * 0.2f, dt, 0.5f);
                    return;
                }
                nav.SetDestination(spike.transform.position);
            }

            var contact = perception.Freshest(3.5f);
            bool investigate = contact != null && Vector3.Distance(contact.Position, self.transform.position) < 30f;

            if (hasOrder)
            {
                if (investigate && order.Mode != BotMode.Plant && order.Mode != BotMode.Defuse && Random.value < profile.Aggression * dt * 0.8f)
                    nav.SetDestination(contact.Position);
                wish = nav.Steer(dt);
                walk = order.Sneak && (nav.RemainingDistance < 25f || investigate);
            }

            if (investigate)
            {
                aim.TrackPoint(contact.Position + Vector3.up * 1.5f, dt, 0.7f);
            }
            else if (wish.sqrMagnitude > 0.05f && nav.RemainingDistance > 3f)
            {
                Vector3 look = self.transform.position + wish * 5f + Vector3.up * 1.5f;
                aim.TrackPoint(look, dt, 0.45f);
            }
            else
            {
                float baseYaw = hasOrder ? order.LookYaw : self.Yaw;
                if (hasOrder && order.Mode == BotMode.PostPlant && spike != null) baseYaw = YawTo(spike.transform.position);
                LookAround(dt, baseYaw);
                if (self.Weapons.Current != null && self.Weapons.Current.Def.Scoped && !self.Weapons.Aiming && order.Mode == BotMode.Hold)
                    self.Weapons.AltPressed = true;
            }
        }

        void Roam()
        {
            var zones = MapRuntime.Current.Data.Zones;
            if (zones.Count == 0) return;
            var z = zones[Random.Range(0, zones.Count)];
            Vector3 p = MapRuntime.OnNav(z.Area.center + new Vector3(Random.Range(-4f, 4f), 0f, Random.Range(-4f, 4f)), 5f);
            SetOrder(BotOrder.At(BotMode.Move, p, YawTo(p)));
        }

        float YawTo(Vector3 p)
        {
            Vector3 d = p - self.transform.position;
            return Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg;
        }

        void LookAround(float dt, float baseYaw)
        {
            holdScan += dt * 0.6f;
            float yaw = baseYaw + Mathf.Sin(holdScan) * 28f;
            Vector3 p = self.EyePosition + Quaternion.Euler(0f, yaw, 0f) * Vector3.forward * 10f;
            aim.TrackPoint(p, dt, 0.3f);
        }

        bool TryPickupWeapon(ref Vector3 wish)
        {
            if (DroppedWeapon.All.Count == 0 || perception.VisibleCount > 0) return false;
            int mine = self.Weapons.Primary != null ? self.Weapons.Primary.Def.Cost : 0;
            var best = DroppedWeapon.Nearest(self.transform.position, 9f);
            if (best == null || best.Weapon.Def.Cost <= mine || best.Weapon.Def.Slot != WeaponSlot.Primary) return false;
            if (Vector3.Distance(best.transform.position, self.transform.position) < 1.6f)
            {
                best.PickUp(self);
                return true;
            }
            nav.SetDestination(best.transform.position);
            wish = nav.Steer(Time.deltaTime);
            return true;
        }

        // ------------------------------------------------------------------ utility

        void ThinkUtility(Match match, float dt)
        {
            utilityTimer -= dt;
            if (utilityTimer > 0f || match.Config.Mode != GameMode.Competitive) return;
            utilityTimer = Random.Range(0.4f, 0.8f);
            if (Random.value > profile.Utility) return;
            var ab = self.Abilities;
            var site = hasOrder ? order.Site : null;
            var contact = perception.Freshest(4f);
            var spike = match.Spike;

            foreach (var def in self.Agent.Abilities)
            {
                if (!ab.Available(def.Slot)) continue;
                switch (def.Kind)
                {
                    case AbilityKind.SkySmoke:
                    case AbilityKind.SmokeThrow:
                        if (site != null && (order.Mode == BotMode.Execute || order.Mode == BotMode.Retake) && site.SmokeTargets.Count > 0)
                        {
                            var t = site.SmokeTargets[Random.Range(0, site.SmokeTargets.Count)];
                            if (def.Kind == AbilityKind.SmokeThrow && Vector3.Distance(t, self.transform.position) > def.Range) break;
                            if (AbilityWorld.InsideBlocker(t)) break;
                            ab.UseAt(def.Slot, t);
                            return;
                        }
                        break;
                    case AbilityKind.FlashOrb:
                    case AbilityKind.ReconDart:
                    case AbilityKind.Nearsight:
                        if (contact != null && Vector3.Distance(contact.Position, self.transform.position) < 28f)
                        {
                            ab.UseAt(def.Slot, contact.Position + Vector3.up * 1.2f);
                            return;
                        }
                        if (site != null && order.Mode == BotMode.Execute && nav.RemainingDistance < 12f)
                        {
                            ab.UseAt(def.Slot, site.Center + Vector3.up * 1.5f);
                            return;
                        }
                        break;
                    case AbilityKind.FireZone:
                    case AbilityKind.SlowOrb:
                        if (spike != null && spike.State == Spike.SpikeState.Planted && self.Team == Team.Attack && contact != null
                            && Vector3.Distance(contact.Position, spike.transform.position) < 6f)
                        {
                            ab.UseAt(def.Slot, spike.transform.position);
                            return;
                        }
                        if (contact != null && Vector3.Distance(contact.Position, self.transform.position) < 20f)
                        {
                            ab.UseAt(def.Slot, contact.Position);
                            return;
                        }
                        break;
                    case AbilityKind.FireWall:
                    case AbilityKind.Barrier:
                        if (site != null && ((order.Mode == BotMode.PostPlant && self.Team == Team.Attack) || (order.Mode == BotMode.Hold && contact != null))
                            && site.EntryPoints.Count > 0)
                        {
                            var e = site.EntryPoints[Random.Range(0, site.EntryPoints.Count)];
                            if (Vector3.Distance(e, self.transform.position) < 12f) { ab.UseAt(def.Slot, e); return; }
                        }
                        break;
                    case AbilityKind.Heal:
                        if (self.Health < 60f && contact == null) { ab.UseAt(def.Slot, self.transform.position); return; }
                        break;
                    case AbilityKind.Revive:
                        if (contact == null)
                            foreach (var c in Combatant.All)
                                if (!c.Alive && !self.IsEnemy(c) && c != self && c.Body.Corpse != null
                                    && Vector3.Distance(c.DeathPosition, self.transform.position) < def.Range)
                                {
                                    ab.UseAt(def.Slot, c.DeathPosition);
                                    return;
                                }
                        break;
                    case AbilityKind.Orbital:
                        if (spike != null && spike.State == Spike.SpikeState.Planted && contact != null
                            && Vector3.Distance(contact.Position, spike.transform.position) < 8f)
                        {
                            ab.UseAt(def.Slot, spike.transform.position);
                            return;
                        }
                        break;
                    case AbilityKind.Dash:
                        if (order.Mode == BotMode.Execute && nav.RemainingDistance > 6f && nav.RemainingDistance < 16f && Random.value < 0.35f)
                        {
                            ab.UseAt(def.Slot, nav.Destination);
                            return;
                        }
                        break;
                    case AbilityKind.BladeStorm:
                    case AbilityKind.Rekindle:
                        if (contact != null && Vector3.Distance(contact.Position, self.transform.position) < 25f)
                        {
                            ab.UseAt(def.Slot, contact.Position);
                            return;
                        }
                        break;
                }
            }
        }

        // ------------------------------------------------------------------ practice range dummy

        void DummyUpdate(float dt)
        {
            strafeTimer -= dt;
            if (strafeTimer <= 0f)
            {
                strafeTimer = Random.Range(0.4f, 1.3f);
                strafeDir = Random.value < 0.25f ? 0f : (Random.value < 0.5f ? -1f : 1f);
            }
            Vector3 right = Quaternion.Euler(0f, self.Yaw, 0f) * Vector3.right;
            Vector3 toAnchor = dummyAnchor - self.transform.position;
            Vector3 wish = right * strafeDir + new Vector3(toAnchor.x, 0f, toAnchor.z) * 0.4f;
            self.Motor.MaxSpeed = 5.4f;
            self.Motor.Tick(wish, false, false, false, dt);
            var player = Match.Current.LocalPlayer;
            if (player != null) aim.TrackPoint(player.EyePosition, dt, 0.4f);
        }
    }
}

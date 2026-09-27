using UnityEngine;

namespace Riftline
{
    /// <summary>Human control of the local combatant: look, move, weapons, abilities, plant/defuse, pickups.</summary>
    [DefaultExecutionOrder(-50)]
    public class PlayerController : MonoBehaviour
    {
        Combatant c;
        PlayerView view;

        public static PlayerController Instance { get; private set; }
        public Viewmodel Viewmodel { get; private set; }

        public void Init(Combatant combatant, PlayerView playerView)
        {
            c = combatant;
            view = playerView;
            Instance = this;
            view.AttachTo(c);
            Viewmodel = Viewmodel.Create(view.transform, c);
        }

        void OnDestroy()
        {
            if (Viewmodel != null) Destroy(Viewmodel.gameObject);
            if (Instance == this) Instance = null;
        }

        void Update()
        {
            var match = Match.Current;
            if (c == null || match == null) return;
            float dt = Time.deltaTime;
            var w = c.Weapons;
            var abilities = c.Abilities;

            if (!c.Alive)
            {
                ClearIntents(w);
                if (!GameInput.UIHasFocus && GameInput.Pressed(GameAction.Fire)) view.CycleSpectate(1);
                if (!GameInput.UIHasFocus && GameInput.Pressed(GameAction.AltFire)) view.CycleSpectate(-1);
                return;
            }

            bool blocked = GameInput.UIHasFocus || match.InputFrozen;
            if (!blocked)
            {
                float sens = w.Aiming ? SaveSystem.Settings.scopedSensitivity / w.ZoomFactor : 1f;
                Vector2 look = GameInput.LookDegrees(sens);
                c.Yaw += look.x;
                c.Pitch += look.y;
                Viewmodel.AddSway(look);
            }

            Vector2 mv = blocked ? Vector2.zero : GameInput.Move();
            Vector3 wish = Quaternion.Euler(0f, c.Yaw, 0f) * new Vector3(mv.x, 0f, mv.y);
            bool busy = match.IsInteracting(c) || abilities.Casting;
            c.Motor.MaxSpeed = busy ? 0f : w.BaseMoveSpeed * w.MoveSpeedMultiplier * c.SlowFactor;
            c.Motor.Tick(busy ? Vector3.zero : wish,
                !blocked && GameInput.Held(GameAction.Walk),
                !blocked && GameInput.Held(GameAction.Crouch),
                !blocked && !busy && GameInput.Pressed(GameAction.Jump), dt);

            if (blocked)
            {
                ClearIntents(w);
                match.Interact(c, false);
                return;
            }

            bool combat = match.CombatAllowed;
            bool abilityReady = abilities.Equipped != null;
            w.TouchMode = GameInput.TouchActive;
            w.TriggerHeld = combat && !abilityReady && !w.SpikeInHand && GameInput.Held(GameAction.Fire);
            w.TriggerPressed = combat && !abilityReady && !w.SpikeInHand && GameInput.Pressed(GameAction.Fire);
            w.AltHeld = combat && !abilityReady && GameInput.Held(GameAction.AltFire);
            w.AltPressed = combat && !abilityReady && GameInput.Pressed(GameAction.AltFire);
            w.ReloadPressed = GameInput.Pressed(GameAction.Reload);

            if (abilityReady && combat)
            {
                if (GameInput.Pressed(GameAction.Fire)) abilities.Confirm(false);
                else if (GameInput.Pressed(GameAction.AltFire)) abilities.Confirm(true);
            }

            if (GameInput.Pressed(GameAction.Primary)) { abilities.Cancel(); w.Equip(WeaponSlot.Primary); }
            if (GameInput.Pressed(GameAction.Secondary)) { abilities.Cancel(); w.Equip(WeaponSlot.Secondary); }
            if (GameInput.Pressed(GameAction.Melee)) { abilities.Cancel(); w.Equip(WeaponSlot.Melee); }
            if (GameInput.Pressed(GameAction.Spike)) { abilities.Cancel(); w.EquipSpike(); }
            float scroll = GameInput.ScrollDelta();
            if (Mathf.Abs(scroll) > 0.01f && !w.Aiming) { abilities.Cancel(); w.CycleNext(scroll > 0f ? -1 : 1); }
            if (GameInput.Pressed(GameAction.CycleWeapon)) { abilities.Cancel(); w.CycleNext(1); }

            if (combat || match.AbilitiesInBuyPhase)
            {
                if (GameInput.Pressed(GameAction.AbilityC)) abilities.Activate(AbilitySlot.C);
                if (GameInput.Pressed(GameAction.AbilityQ)) abilities.Activate(AbilitySlot.Q);
                if (GameInput.Pressed(GameAction.AbilityE)) abilities.Activate(AbilitySlot.E);
                if (GameInput.Pressed(GameAction.Ultimate)) abilities.Activate(AbilitySlot.X);
            }

            bool interactHeld = GameInput.Held(GameAction.Interact) || (w.SpikeInHand && GameInput.Held(GameAction.Fire));
            match.Interact(c, interactHeld && combat);
            if (GameInput.Pressed(GameAction.Interact) && !match.IsInteracting(c)) TryPickup();
            if (GameInput.Pressed(GameAction.Drop)) w.DropCurrent();
            if (GameInput.Pressed(GameAction.Inspect)) Viewmodel.Inspect();
        }

        static void ClearIntents(WeaponHolder w)
        {
            w.TriggerHeld = w.TriggerPressed = w.AltHeld = w.AltPressed = w.ReloadPressed = false;
        }

        void TryPickup()
        {
            DroppedWeapon best = null;
            float bestDot = 0.8f;
            foreach (var d in DroppedWeapon.All)
            {
                Vector3 to = d.transform.position - c.EyePosition;
                if (to.sqrMagnitude > 2.6f * 2.6f) continue;
                float dot = Vector3.Dot(to.normalized, c.AimForward);
                if (dot > bestDot) { bestDot = dot; best = d; }
            }
            if (best != null) best.PickUp(c);
        }
    }
}

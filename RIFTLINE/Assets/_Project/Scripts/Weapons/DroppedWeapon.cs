using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>A weapon lying in the world that can be picked up (keeps its ammo).</summary>
    public class DroppedWeapon : MonoBehaviour
    {
        public static readonly List<DroppedWeapon> All = new List<DroppedWeapon>();

        public WeaponInstance Weapon { get; private set; }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetStatics() => All.Clear();

        public static DroppedWeapon Spawn(WeaponInstance weapon, Vector3 position, Vector3 velocity)
        {
            var go = new GameObject("Dropped_" + weapon.Def.Name) { layer = GameLayers.Debris };
            go.transform.position = position;
            go.transform.rotation = Quaternion.Euler(0f, Random.Range(0f, 360f), 90f);
            var prefab = AssetLibrary.Model(weapon.Def.Model);
            if (prefab != null)
            {
                var model = Instantiate(prefab, go.transform, false);
                foreach (var c in model.GetComponentsInChildren<Collider>()) Destroy(c);
                foreach (var r in model.GetComponentsInChildren<Renderer>()) MaterialLibrary.Resolve(r, true);
            }
            var box = go.AddComponent<BoxCollider>();
            box.size = new Vector3(0.08f, 0.25f, 0.8f);
            box.center = new Vector3(0f, -0.05f, -0.1f);
            var rb = go.AddComponent<Rigidbody>();
            rb.mass = 3f;
            rb.linearVelocity = velocity;
            rb.angularVelocity = Random.insideUnitSphere * 4f;
            rb.interpolation = RigidbodyInterpolation.Interpolate;
            var dw = go.AddComponent<DroppedWeapon>();
            dw.Weapon = weapon;
            All.Add(dw);
            return dw;
        }

        void OnDestroy() => All.Remove(this);

        public void PickUp(Combatant who)
        {
            var old = who.Weapons.Give(Weapon);
            if (old != null && old.Def.Cost > 0)
                Spawn(old, transform.position + Vector3.up * 0.3f, Vector3.up);
            AudioManager.Instance?.Play3D("wpn_pickup", transform.position, 0.8f, 0.05f, 2f, 20f);
            Destroy(gameObject);
        }

        public static DroppedWeapon Nearest(Vector3 pos, float maxDist)
        {
            DroppedWeapon best = null;
            float bd = maxDist * maxDist;
            foreach (var d in All)
            {
                float dd = (d.transform.position - pos).sqrMagnitude;
                if (dd < bd) { bd = dd; best = d; }
            }
            return best;
        }

        public static void ClearAll()
        {
            foreach (var d in All.ToArray())
                if (d != null) Destroy(d.gameObject);
            All.Clear();
        }
    }
}

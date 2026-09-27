using UnityEngine;

namespace Riftline
{
    /// <summary>Destructible ability structure (barrier segments). Shatters at 0 HP.</summary>
    public class Breakable : MonoBehaviour
    {
        public float Health = 800f;
        public Team OwnerTeam;
        Renderer rend;
        float flash;

        void Awake() => rend = GetComponentInChildren<Renderer>();

        public void Damage(float amount, Combatant attacker)
        {
            if (Health <= 0f) return;
            if (attacker != null && !Match.IsFfa && attacker.Team == OwnerTeam) return;
            Health -= amount;
            flash = 1f;
            if (Health > 0f) return;
            FxManager.Instance?.Play(FxType.Shatter, transform.position + Vector3.up * 1.2f, Quaternion.identity, 1.4f);
            AudioManager.Instance?.Play3D("abl_wall_break", transform.position, 1f, 0.05f, 3f, 40f);
            Destroy(gameObject);
        }

        void Update()
        {
            if (flash <= 0f || rend == null) return;
            flash = Mathf.MoveTowards(flash, 0f, Time.deltaTime * 6f);
            rend.material.SetColor("_Color", Color.Lerp(new Color(0.4f, 1f, 0.8f, 0.55f), new Color(1f, 1f, 1f, 0.9f), flash));
        }
    }
}

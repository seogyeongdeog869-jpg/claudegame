using UnityEngine;
using UnityEngine.AI;

namespace Riftline
{
    /// <summary>Aegis' crystal barrier: segments grow out of the ground, block movement/bullets/vision, can be shot down.</summary>
    public class BarrierWall : MonoBehaviour
    {
        const int Segments = 5;
        const float SegWidth = 1.5f;
        const float Height = 3.2f;
        const float GrowTime = 1f;

        float timer, lifetime;
        readonly Transform[] segs = new Transform[Segments];
        readonly float[] baseY = new float[Segments];

        public static void Raise(Combatant owner, Vector3 center, float yaw, AbilityDef def)
        {
            var go = new GameObject("BarrierWall");
            go.transform.SetPositionAndRotation(center, Quaternion.Euler(0f, yaw, 0f));
            var w = go.AddComponent<BarrierWall>();
            w.lifetime = def.Duration;
            var mat = MaterialLibrary.Particle("barrier_crystal", FxTextures.Hex, false, new Color(0.4f, 1f, 0.8f, 0.55f));
            mat.SetFloat("_Cull", 0f);
            for (int i = 0; i < Segments; i++)
            {
                var seg = GameObject.CreatePrimitive(PrimitiveType.Cube);
                seg.name = "BarrierSegment";
                seg.layer = GameLayers.Ability;
                seg.transform.SetParent(go.transform, false);
                float x = (i - (Segments - 1) / 2f) * SegWidth;
                Vector3 ground = MapRuntime.Ground(go.transform.TransformPoint(new Vector3(x, 0f, 0f)));
                seg.transform.position = ground;
                seg.transform.localRotation = Quaternion.identity;
                seg.transform.localScale = new Vector3(SegWidth * 0.98f, 0.01f, 0.45f);
                var r = seg.GetComponent<Renderer>();
                r.material = mat;
                r.material.mainTextureScale = new Vector2(1.5f, 3f);
                r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
                var b = seg.AddComponent<Breakable>();
                b.Health = def.Amount;
                b.OwnerTeam = owner.Team;
                var obstacle = seg.AddComponent<NavMeshObstacle>();
                obstacle.shape = NavMeshObstacleShape.Box;
                obstacle.carving = true;
                w.segs[i] = seg.transform;
                w.baseY[i] = seg.transform.localPosition.y;
            }
            AbilityWorld.Track(go);
            AudioManager.Instance?.Play3D("abl_wall_build", center, 1f, 0.03f, 4f, 45f);
        }

        void Update()
        {
            timer += Time.deltaTime;
            float grow = Ease.Evaluate(EaseType.OutBack, Mathf.Clamp01(timer / GrowTime));
            float fade = timer > lifetime ? Mathf.Clamp01(1f - (timer - lifetime) / 0.5f) : 1f;
            for (int i = 0; i < Segments; i++)
            {
                var seg = segs[i];
                if (seg == null) continue;
                float h = Height * grow * fade;
                seg.localScale = new Vector3(seg.localScale.x, Mathf.Max(0.01f, h), seg.localScale.z);
                var p = seg.localPosition;
                seg.localPosition = new Vector3(p.x, baseY[i] + h / 2f, p.z);
            }
            if (timer > lifetime + 0.5f) Destroy(gameObject);
        }
    }
}

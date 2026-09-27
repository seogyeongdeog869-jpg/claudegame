using System.Collections.Generic;
using UnityEngine;

namespace Riftline
{
    /// <summary>Slow cinematic dolly shots across the map behind the menus.</summary>
    public class MenuCamera : MonoBehaviour
    {
        const float ShotTime = 9f;

        PlayerView view;
        readonly List<(Vector3 from, Vector3 to, Vector3 look)> shots = new List<(Vector3, Vector3, Vector3)>();
        int shot;
        float t;

        public void Init(PlayerView v) => view = v;

        void BuildShots()
        {
            var map = MapRuntime.Current;
            if (map == null) return;
            var d = map.Data;
            foreach (var s in d.Sites)
            {
                Vector3 c = s.Center + Vector3.up * 1.5f;
                shots.Add((c + new Vector3(-12f, 6f, -14f), c + new Vector3(-4f, 5f, -16f), c));
                shots.Add((c + new Vector3(10f, 3f, 12f), c + new Vector3(14f, 3.5f, 4f), c));
            }
            foreach (var m in d.MidHolds)
            {
                Vector3 p = m.Position + Vector3.up * 2.2f;
                Vector3 fwd = Quaternion.Euler(0f, m.Yaw, 0f) * Vector3.forward;
                shots.Add((p, p + fwd * 6f, p + fwd * 30f));
            }
            var b = map.WorldBounds;
            shots.Add((b.center + new Vector3(-b.extents.x * 0.8f, 35f, -b.extents.z), b.center + new Vector3(b.extents.x * 0.8f, 32f, -b.extents.z), b.center));
            if (shots.Count == 0) shots.Add((new Vector3(0f, 20f, -40f), new Vector3(10f, 20f, -40f), Vector3.zero));
        }

        void OnEnable() => t = 0f;

        void LateUpdate()
        {
            if (view == null) return;
            if (shots.Count == 0) BuildShots();
            if (shots.Count == 0) return;
            t += Time.unscaledDeltaTime / ShotTime;
            if (t >= 1f)
            {
                t = 0f;
                shot = (shot + 1) % shots.Count;
            }
            var s = shots[shot];
            float k = Ease.Evaluate(EaseType.InOutCubic, t);
            Vector3 pos = Vector3.Lerp(s.from, s.to, k);
            view.SetFree(pos, Quaternion.LookRotation(s.look - pos), 52f);
        }
    }
}

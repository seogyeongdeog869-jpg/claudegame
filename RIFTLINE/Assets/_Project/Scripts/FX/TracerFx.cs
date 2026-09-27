using UnityEngine;

namespace Riftline
{
    /// <summary>A short bright streak travelling from muzzle to impact.</summary>
    [RequireComponent(typeof(LineRenderer))]
    public class TracerFx : MonoBehaviour
    {
        LineRenderer line;
        Vector3 from, to;
        float length, speed, travelled, total;

        public bool Busy { get; private set; }

        void Awake()
        {
            line = GetComponent<LineRenderer>();
            line.positionCount = 2;
            line.useWorldSpace = true;
            line.numCapVertices = 2;
            line.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            line.receiveShadows = false;
            line.enabled = false;
        }

        public void Fire(Vector3 start, Vector3 end, Color color, float width, float streakLength, float velocity)
        {
            from = start;
            to = end;
            total = Vector3.Distance(start, end);
            length = Mathf.Min(streakLength, total);
            speed = velocity;
            travelled = 0f;
            line.startColor = new Color(color.r, color.g, color.b, 0f);
            line.endColor = color;
            line.startWidth = width * 0.4f;
            line.endWidth = width;
            line.enabled = total > 0.5f;
            Busy = line.enabled;
            Step(0f);
        }

        void Update()
        {
            if (Busy) Step(Time.deltaTime);
        }

        void Step(float dt)
        {
            travelled += speed * dt;
            float head = Mathf.Min(total, travelled + length);
            float tail = Mathf.Min(total, travelled);
            Vector3 dir = (to - from) / Mathf.Max(total, 0.001f);
            line.SetPosition(0, from + dir * tail);
            line.SetPosition(1, from + dir * head);
            if (tail >= total)
            {
                line.enabled = false;
                Busy = false;
            }
        }
    }
}

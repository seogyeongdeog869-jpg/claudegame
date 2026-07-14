using UnityEngine;

namespace LastDrop
{
    /// 자기장(블루존): 페이즈별 대기→축소, 밖에 있으면 지속 피해. 벽/미니맵 링 시각화.
    public class Zone : MonoBehaviour
    {
        public static Zone I;

        public Vector3 Center { get; private set; }
        public float Radius { get; private set; }
        public Vector3 NextCenter { get; private set; }
        public float NextRadius { get; private set; }
        public int PhaseIndex { get; private set; }      // 진행 중 페이즈 (0부터)
        public bool Shrinking { get; private set; }
        public float TimeLeft { get; private set; }       // 현재 단계(대기 또는 축소) 남은 시간
        public float DamagePerSec { get; private set; }
        public bool Finished { get; private set; }

        Transform wall;
        Transform ringNow, ringNext;                      // 미니맵 전용
        Vector3 shrinkFromCenter;
        float shrinkFromRadius;

        void Awake() { I = this; }

        /// 매치 시작 시 호출
        public void Begin(int seed)
        {
            Random.InitState(seed * 31 + 7);
            Center = new Vector3(Random.Range(-50f, 50f), 0f, Random.Range(-50f, 50f));
            Radius = Config.ZONE_START_RADIUS;
            PhaseIndex = 0;
            Shrinking = false;
            Finished = false;
            TimeLeft = Config.ZONE_PHASES[0][0];
            DamagePerSec = Config.ZONE_PHASES[0][2];
            PickNext();
            BuildVisuals();
            UpdateVisuals();
        }

        void PickNext()
        {
            float[] p = Config.ZONE_PHASES[Mathf.Min(PhaseIndex, Config.ZONE_PHASES.Length - 1)];
            NextRadius = p[3];
            // 다음 원은 현재 원 안에 완전히 포함되도록
            float maxOff = Mathf.Max(0f, Radius - NextRadius);
            float ang = Random.value * Mathf.PI * 2f;
            float off = Random.value * maxOff * 0.85f;
            NextCenter = Center + new Vector3(Mathf.Cos(ang) * off, 0f, Mathf.Sin(ang) * off);
        }

        void Update()
        {
            if (Game.I == null || Game.I.State != MatchState.Playing || Finished) return;
            float dt = Time.deltaTime;
            TimeLeft -= dt;

            if (!Shrinking)
            {
                if (TimeLeft <= 0f)
                {
                    Shrinking = true;
                    shrinkFromCenter = Center;
                    shrinkFromRadius = Radius;
                    TimeLeft = Config.ZONE_PHASES[PhaseIndex][1];
                    Events.Notify("자기장이 줄어듭니다!");
                    AudioSynth.PlayAlarm();
                }
            }
            else
            {
                float dur = Config.ZONE_PHASES[PhaseIndex][1];
                float t = 1f - Mathf.Clamp01(TimeLeft / dur);
                Center = Vector3.Lerp(shrinkFromCenter, NextCenter, t);
                Radius = Mathf.Lerp(shrinkFromRadius, NextRadius, t);

                if (TimeLeft <= 0f)
                {
                    Center = NextCenter;
                    Radius = NextRadius;
                    Shrinking = false;
                    PhaseIndex++;
                    if (PhaseIndex >= Config.ZONE_PHASES.Length)
                    {
                        Finished = true;         // 마지막 원 유지, 피해 지속
                        DamagePerSec = Config.ZONE_PHASES[Config.ZONE_PHASES.Length - 1][2];
                    }
                    else
                    {
                        TimeLeft = Config.ZONE_PHASES[PhaseIndex][0];
                        DamagePerSec = Config.ZONE_PHASES[PhaseIndex][2];
                        PickNext();
                    }
                }
            }
            UpdateVisuals();
        }

        public bool IsInside(Vector3 pos)
        {
            Vector2 d = new Vector2(pos.x - Center.x, pos.z - Center.z);
            return d.magnitude <= Radius;
        }

        /// HUD용 상태 문구
        public string StatusText()
        {
            if (Finished) return "최후의 자기장!";
            int s = Mathf.CeilToInt(Mathf.Max(0f, TimeLeft));
            return Shrinking ? ("자기장 축소 중  " + s + "초") : ("자기장 축소까지  " + s + "초");
        }

        // ── 시각화 ─────────────────────────────
        void BuildVisuals()
        {
            if (wall == null)
            {
                var m = PrimFactory.MeshGO(transform, PrimFactory.TubeMesh(96, 130f),
                    PrimFactory.TransparentMat(new Color(0.25f, 0.55f, 1f, 0.22f)), "zoneWall");
                wall = m.transform;
            }
            if (ringNow == null)
            {
                var r1 = PrimFactory.MeshGO(transform, PrimFactory.RingMesh(96, 0.985f),
                    PrimFactory.GlowMat(new Color(0.3f, 0.6f, 1f)), "ringNow");
                PrimFactory.SetLayerRecursive(r1, Config.LAYER_MINIMAP);
                ringNow = r1.transform;

                var r2 = PrimFactory.MeshGO(transform, PrimFactory.RingMesh(96, 0.975f),
                    PrimFactory.GlowMat(Color.white), "ringNext");
                PrimFactory.SetLayerRecursive(r2, Config.LAYER_MINIMAP);
                ringNext = r2.transform;
            }
        }

        void UpdateVisuals()
        {
            if (wall != null)
            {
                wall.position = new Vector3(Center.x, -5f, Center.z);
                wall.localScale = new Vector3(Radius, 1f, Radius);
            }
            if (ringNow != null)
            {
                ringNow.position = new Vector3(Center.x, 60f, Center.z);
                ringNow.localScale = new Vector3(Radius, 1f, Radius);
            }
            if (ringNext != null)
            {
                ringNext.position = new Vector3(NextCenter.x, 60f, NextCenter.z);
                ringNext.localScale = new Vector3(NextRadius, 1f, NextRadius);
                ringNext.gameObject.SetActive(!Finished);
            }
        }
    }
}

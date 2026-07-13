using System.Collections.Generic;
using UnityEngine;

namespace Nightfall
{
    /// 밤 웨이브 스케줄러: 밤 진입 감지(폴링) → 서브웨이브 스폰 + 보스. 계약 §5.
    public class MonsterSpawner : MonoBehaviour
    {
        public static MonsterSpawner I;

        class SpawnItem
        {
            public float t;            // PhaseElapsed 기준 스폰 시각
            public string type;
        }

        List<SpawnItem> schedule;
        Phase lastPhase = Phase.Day;

        void Awake() { I = this; }

        void Update()
        {
            if (GameManager.I == null || GameManager.I.State != GameState.Playing) return;
            var cyc = DayNightCycle.I;
            if (cyc == null) return;

            // 페이즈 전환 감지 (이벤트 구독 대신 폴링 — 계약 §0-8)
            if (cyc.Phase != lastPhase)
            {
                if (cyc.Phase == Phase.Night) BuildSchedule(GameManager.I.Day, cyc.PhaseDuration);
                else schedule = null;
                lastPhase = cyc.Phase;
            }

            if (cyc.Phase != Phase.Night || schedule == null) return;

            // 시각 도달 항목 스폰
            for (int i = schedule.Count - 1; i >= 0; i--)
            {
                if (schedule[i].t <= cyc.PhaseElapsed)
                {
                    SpawnOne(schedule[i].type);
                    schedule.RemoveAt(i);
                }
            }
        }

        void BuildSchedule(int day, float nightDuration)
        {
            schedule = new List<SpawnItem>();

            // 총원 = WAVE_BASE + floor(day * WAVE_PER_DAY), 서브웨이브 3개(+day>=4면 4개)
            int total = Config.WAVE_BASE + (int)(day * Config.WAVE_PER_DAY);
            int waves = day >= 4 ? 4 : 3;
            float[] fractions = { 0.05f, 0.30f, 0.55f, 0.75f };

            var weights = DB.SpawnWeights(day);
            int spawned = 0;
            for (int w = 0; w < waves; w++)
            {
                // 남은 인원을 남은 웨이브에 균등 분배 (나머지는 앞 웨이브부터)
                int remainWaves = waves - w;
                int count = (total - spawned + remainWaves - 1) / remainWaves;
                for (int i = 0; i < count; i++)
                {
                    var item = new SpawnItem();
                    item.t = fractions[w] * nightDuration + Random.Range(0f, 2.5f);
                    item.type = PickWeighted(weights);
                    schedule.Add(item);
                }
                spawned += count;
            }

            // 보스: BOSS_EVERY일마다 밤 40% 시점
            if (day % Config.BOSS_EVERY == 0)
            {
                var boss = new SpawnItem();
                boss.t = 0.40f * nightDuration;
                boss.type = "night_lord";
                schedule.Add(boss);
            }
        }

        static string PickWeighted(List<KeyValuePair<string, float>> weights)
        {
            float sum = 0f;
            for (int i = 0; i < weights.Count; i++) sum += weights[i].Value;
            float r = Random.value * sum;
            for (int i = 0; i < weights.Count; i++)
            {
                r -= weights[i].Value;
                if (r <= 0f) return weights[i].Key;
            }
            return weights.Count > 0 ? weights[weights.Count - 1].Key : "slime";
        }

        void SpawnOne(string type)
        {
            Vector2 pos = EdgeSpawnPos();
            var m = Monster.Spawn(type, pos, GameManager.I != null ? GameManager.I.Day : 1);
            if (m != null)
            {
                EffectsHost.Burst(pos, new Color(0.6f, 0.3f, 0.8f), 8, 2.6f, 0.45f, 0.11f);
                if (type == "night_lord") GameEvents.Notify("나이트로드가 나타났다!");
            }
        }

        /// 월드 가장자리(1u 인셋) 랜덤. 플레이어와 8u 이상 지점 우선 (최대 10회 시도).
        public static Vector2 EdgeSpawnPos()
        {
            float hw = Config.WORLD_W * 0.5f - 1f;
            float hh = Config.WORLD_H * 0.5f - 1f;
            Vector2 best = Vector2.zero;
            for (int t = 0; t < 10; t++)
            {
                int edge = Random.Range(0, 4);
                Vector2 p;
                if (edge == 0) p = new Vector2(Random.Range(-hw, hw), hh);
                else if (edge == 1) p = new Vector2(Random.Range(-hw, hw), -hh);
                else if (edge == 2) p = new Vector2(hw, Random.Range(-hh, hh));
                else p = new Vector2(-hw, Random.Range(-hh, hh));
                best = p;
                if (PlayerController.I == null || (PlayerController.I.Pos - p).magnitude >= 8f) return p;
            }
            return best;
        }
    }
}

using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Riftline
{
    /// <summary>Top-center score, round timer / spike state and alive portraits of both teams.</summary>
    public class TopBarWidget : MonoBehaviour
    {
        TextMeshProUGUI allyScore, enemyScore, timer, sub;
        Image spikeIcon, timerBg;
        RectTransform allyRow, enemyRow;
        readonly List<(Combatant c, Image img)> portraits = new List<(Combatant, Image)>();
        int lastSecond = -1;

        public static TopBarWidget Create(Transform parent)
        {
            var rt = UIFactory.Rect("TopBar", parent);
            UIFactory.Place(rt, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -14f), new Vector2(1100f, 130f));
            var w = rt.gameObject.AddComponent<TopBarWidget>();
            w.timerBg = UIFactory.Image(rt, "TimerBg", new Color(0.04f, 0.05f, 0.08f, 0.75f), UISprites.RoundedSmall);
            UIFactory.Place(w.timerBg.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), Vector2.zero, new Vector2(170f, 66f));
            w.timer = UIFactory.Label(w.timerBg.transform, "Timer", "1:40", 46, Color.white, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Fill(w.timer.rectTransform);
            w.timer.characterSpacing = 4f;
            w.spikeIcon = UIFactory.Image(w.timerBg.transform, "Spike", UITheme.Spike, AssetLibrary.Sprite("Icon_P_Spike") ?? UISprites.Diamond);
            w.spikeIcon.preserveAspect = true;
            UIFactory.Fill(w.spikeIcon.rectTransform, 20, 8, 20, 8);
            w.spikeIcon.enabled = false;

            var aBg = UIFactory.Image(rt, "AllyBg", new Color(UITheme.Ally.r, UITheme.Ally.g, UITheme.Ally.b, 0.22f), UISprites.RoundedSmall);
            UIFactory.Place(aBg.rectTransform, new Vector2(0.5f, 1f), new Vector2(1f, 1f), new Vector2(-92f, 0f), new Vector2(84f, 66f));
            w.allyScore = UIFactory.Label(aBg.transform, "Score", "0", 50, UITheme.Ally, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Fill(w.allyScore.rectTransform);
            var eBg = UIFactory.Image(rt, "EnemyBg", new Color(UITheme.Enemy.r, UITheme.Enemy.g, UITheme.Enemy.b, 0.22f), UISprites.RoundedSmall);
            UIFactory.Place(eBg.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, 1f), new Vector2(92f, 0f), new Vector2(84f, 66f));
            w.enemyScore = UIFactory.Label(eBg.transform, "Score", "0", 50, UITheme.Enemy, TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Fill(w.enemyScore.rectTransform);

            w.allyRow = UIFactory.Rect("AllyRow", rt);
            UIFactory.Place(w.allyRow, new Vector2(0.5f, 1f), new Vector2(1f, 1f), new Vector2(-186f, -4f), new Vector2(300f, 56f));
            var ah = UIFactory.HStack(w.allyRow, 6f, TextAnchor.MiddleRight);
            ah.reverseArrangement = true;
            w.enemyRow = UIFactory.Rect("EnemyRow", rt);
            UIFactory.Place(w.enemyRow, new Vector2(0.5f, 1f), new Vector2(0f, 1f), new Vector2(186f, -4f), new Vector2(300f, 56f));
            UIFactory.HStack(w.enemyRow, 6f, TextAnchor.MiddleLeft);

            w.sub = UIFactory.Label(rt, "Sub", "", 20, UITheme.TextDim, TextAlignmentOptions.Top, UITheme.Bold);
            UIFactory.Place(w.sub.rectTransform, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -70f), new Vector2(500f, 30f));
            w.sub.characterSpacing = 4f;
            return w;
        }

        public void Bind(Match m)
        {
            foreach (var p in portraits) Destroy(p.img.gameObject);
            portraits.Clear();
            if (m.Config.Mode != GameMode.Competitive) return;
            foreach (var c in m.Players)
            {
                bool ally = c.Team == m.LocalTeam;
                var img = UIFactory.Image(ally ? allyRow : enemyRow, "P_" + c.DisplayName, Color.white, AssetLibrary.Sprite(c.Agent.Portrait) ?? UISprites.Circle);
                img.rectTransform.sizeDelta = new Vector2(52f, 52f);
                img.preserveAspect = true;
                portraits.Add((c, img));
            }
        }

        void Update()
        {
            var m = Match.Current;
            if (m == null) return;
            bool comp = m.Config.Mode == GameMode.Competitive;
            float t = Mathf.Max(0f, m.PhaseTimeLeft);
            bool spike = comp && m.SpikePlantedNow;
            spikeIcon.enabled = spike;
            timer.enabled = !spike;

            if (comp)
            {
                allyScore.text = m.ScoreOf(m.LocalTeam).ToString();
                enemyScore.text = m.ScoreOf(Match.Other(m.LocalTeam)).ToString();
                timer.text = $"{(int)t / 60}:{(int)t % 60:00}";
                timer.color = m.Phase == MatchPhase.BuyPhase ? UITheme.Ally : t < 10f && m.Phase == MatchPhase.Combat ? UITheme.Enemy : Color.white;
                sub.text = m.Phase == MatchPhase.BuyPhase ? "BUY PHASE  ·  B" : $"ROUND {m.Round}  ·  {(m.LocalTeam == Team.Attack ? "ATTACK" : "DEFEND")}";
                if (spike)
                {
                    float fuse = m.Spike.Fuse;
                    spikeIcon.color = Color.Lerp(UITheme.Spike, Color.white, Mathf.PingPong(Time.time * (fuse < 10f ? 6f : 2f), 1f) * 0.6f);
                }
                int sec = Mathf.CeilToInt(t);
                if (m.Phase == MatchPhase.BuyPhase && sec != lastSecond && sec <= 5 && sec > 0) AudioManager.Instance?.PlayUI("ui_tick", 0.7f);
                lastSecond = sec;
                foreach (var (c, img) in portraits)
                {
                    if (c == null) continue;
                    bool enemyUnknown = c.Team != m.LocalTeam;
                    img.color = c.Alive ? Color.white : new Color(0.3f, 0.3f, 0.3f, enemyUnknown ? 0.35f : 0.5f);
                }
            }
            else if (m.Config.Mode == GameMode.Deathmatch)
            {
                int leader = 0;
                foreach (var c in m.Players) leader = Mathf.Max(leader, c.Stats.Kills);
                allyScore.text = m.LocalPlayer.Stats.Kills.ToString();
                enemyScore.text = leader.ToString();
                timer.text = $"{(int)t / 60}:{(int)t % 60:00}";
                sub.text = $"FIRST TO {Match.DmKillTarget}  ·  YOU / LEADER";
            }
            else
            {
                allyScore.text = m.RangeKills.ToString();
                enemyScore.text = Match.RangeTarget.ToString();
                float clock = m.RangeClock;
                timer.text = $"{clock:0.0}";
                sub.text = m.RangeRunning ? "TARGET RUSH" : m.RangeKills >= Match.RangeTarget ? "COMPLETE  ·  PRESS R TO RETRY" : "SHOOT A TARGET TO START";
                if (!m.RangeRunning && m.RangeKills >= Match.RangeTarget && GameInput.Pressed(GameAction.Reload)) m.RestartRangeChallenge();
            }
        }
    }
}

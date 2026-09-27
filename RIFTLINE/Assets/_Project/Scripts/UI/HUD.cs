using UnityEngine;

namespace Riftline
{
    /// <summary>In-match HUD root: owns the widgets and routes gameplay events to them.</summary>
    public class HUD : MonoBehaviour
    {
        CrosshairWidget crosshair;
        TopBarWidget topBar;
        VitalsWidget vitals;
        AbilityBarWidget abilities;
        KillFeedWidget killFeed;
        KillBannerWidget killBanner;
        MinimapWidget minimap;
        DamageIndicatorWidget damageIndicators;
        DamageNumbersWidget damageNumbers;
        BannerWidget banner;
        OverlayWidget overlays;
        BuyMenu buyMenu;
        ScoreTable scoreboard;
        Match match;

        public bool BuyMenuOpen => buyMenu.gameObject.activeSelf;

        public static HUD Create(Transform parent)
        {
            var rt = UIFactory.Rect("HUD", parent);
            UIFactory.Fill(rt);
            var h = rt.gameObject.AddComponent<HUD>();
            h.overlays = OverlayWidget.Create(rt);
            h.damageNumbers = DamageNumbersWidget.Create(rt);
            h.crosshair = CrosshairWidget.Create(rt);
            h.damageIndicators = DamageIndicatorWidget.Create(rt);
            h.minimap = MinimapWidget.Create(rt);
            h.topBar = TopBarWidget.Create(rt);
            h.vitals = VitalsWidget.Create(rt);
            h.abilities = AbilityBarWidget.Create(rt);
            h.killBanner = KillBannerWidget.Create(rt);
            h.killFeed = KillFeedWidget.Create(rt);
            h.banner = BannerWidget.Create(rt);
            h.scoreboard = ScoreTable.Create(rt, new Vector2(1200f, 600f));
            UIFactory.Place((RectTransform)h.scoreboard.transform, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(1200f, 600f));
            h.scoreboard.gameObject.SetActive(false);
            h.buyMenu = BuyMenu.Create(rt);
            h.buyMenu.Close();
            rt.gameObject.SetActive(false);
            return h;
        }

        public void Bind(Match m)
        {
            Unbind();
            match = m;
            var me = m.LocalPlayer;
            vitals.Bind(me);
            abilities.Bind(me);
            topBar.Bind(m);
            minimap.Bind(MapRuntime.Current.Data);
            killFeed.Clear();
            killBanner.ResetRound();
            MatchEvents.Damaged += OnDamaged;
            MatchEvents.Killed += OnKilled;
            MatchEvents.Announce += OnAnnounce;
            m.PhaseChanged += OnPhase;
            m.RoundEnded += OnRoundEnded;
            m.SidesSwapped += OnSides;
            m.MultiKill += OnMultiKill;
            m.Clutch += OnClutch;
            OnPhase(m.Phase);
        }

        public void Unbind()
        {
            MatchEvents.Damaged -= OnDamaged;
            MatchEvents.Killed -= OnKilled;
            MatchEvents.Announce -= OnAnnounce;
            if (match != null)
            {
                match.PhaseChanged -= OnPhase;
                match.RoundEnded -= OnRoundEnded;
                match.SidesSwapped -= OnSides;
                match.MultiKill -= OnMultiKill;
                match.Clutch -= OnClutch;
            }
            match = null;
            CloseBuyMenu();
        }

        void OnDestroy() => Unbind();

        public void CloseBuyMenu() => buyMenu.Close();

        void OnPhase(MatchPhase p)
        {
            if (match == null) return;
            if (p == MatchPhase.BuyPhase)
            {
                killBanner.ResetRound();
                string sub = match.Round == match.HalfRound + 1 && match.Round > 1 ? "SECOND HALF" : match.LocalTeam == Team.Attack ? "ATTACKERS  ·  PLANT THE SPIKE" : "DEFENDERS  ·  STOP THE PLANT";
                banner.Show("ROUND " + match.Round, sub, Color.white);
            }
            else if (p == MatchPhase.Combat && match.Config.Mode == GameMode.Competitive && !match.SpikePlantedNow)
            {
                CloseBuyMenu();
                banner.Show("ROUND START", "", UITheme.Ally, 1.4f);
            }
            else if (p == MatchPhase.Combat && match.Config.Mode == GameMode.Deathmatch && match.Round == 1)
                banner.Show("DEATHMATCH", "FIRST TO " + Match.DmKillTarget + " KILLS", UITheme.Enemy, 2f);
            else if (p == MatchPhase.Combat && match.Config.Mode == GameMode.Range && match.Round == 1)
                banner.Show("PRACTICE RANGE", "B  ARMORY   ·   KILL " + Match.RangeTarget + " TARGETS AS FAST AS YOU CAN", UITheme.Ally, 3f);
        }

        void OnRoundEnded(Team winner, RoundEndReason reason)
        {
            bool won = winner == match.LocalTeam;
            string sub;
            switch (reason)
            {
                case RoundEndReason.SpikeDetonated: sub = "SPIKE DETONATED"; break;
                case RoundEndReason.SpikeDefused: sub = "SPIKE DEFUSED"; break;
                case RoundEndReason.TimeExpired: sub = "TIME EXPIRED"; break;
                default: sub = won ? "ENEMY TEAM ELIMINATED" : "YOUR TEAM WAS ELIMINATED"; break;
            }
            banner.Show(won ? "ROUND WIN" : "ROUND LOSS", sub, won ? UITheme.Ally : UITheme.Enemy, 3.5f);
        }

        void OnSides() => banner.Show("SWITCHING SIDES", "YOU ARE NOW " + (match.LocalTeam == Team.Attack ? "ATTACKING" : "DEFENDING"), UITheme.Gold, 3f);

        void OnClutch(int enemies) => banner.Show("1 VS " + enemies, "CLUTCH OR KICK", UITheme.Gold, 2f);

        void OnAnnounce(string text)
        {
            var color = text.Contains("PLANTED") ? UITheme.Spike : text.Contains("DEFUSED") ? UITheme.Ally : UITheme.Gold;
            banner.Show(text, "", color, 2.2f);
        }

        void OnMultiKill(Combatant killer, int count) => pendingKillCount = count;

        int pendingKillCount;

        void OnDamaged(Combatant victim, DamageInfo info, float dealt)
        {
            if (match == null) return;
            var me = match.LocalPlayer;
            if (info.Attacker == me && victim != me)
            {
                bool head = info.Zone == HitZone.Head;
                crosshair.Hit(!victim.Alive, head);
                damageNumbers.Spawn(info.Point, dealt, head, !victim.Alive);
                if (victim.Alive) AudioManager.Instance?.PlayUI(head ? "ui_headshot_ding" : "ui_hitmarker", head ? 0.6f : 0.45f);
            }
            if (victim == me && info.Attacker != null && info.Attacker != me)
                damageIndicators.Show(info.Attacker.transform.position);
        }

        void OnKilled(Combatant victim, DamageInfo info, Combatant[] assists)
        {
            if (match == null) return;
            killFeed.Add(victim, info, match.LocalTeam, match.FreeForAll);
            if (info.Attacker == match.LocalPlayer && victim != match.LocalPlayer)
                killBanner.OnKill(Mathf.Max(1, pendingKillCount), info.Zone == HitZone.Head);
        }

        void Update()
        {
            if (match == null) return;
            var me = match.LocalPlayer;
            if (me == null) return;

            bool canBuy = match.BuyAllowed && me.Alive;
            if (GameInput.Pressed(GameAction.Buy))
            {
                if (BuyMenuOpen) CloseBuyMenu();
                else if (canBuy)
                {
                    buyMenu.Open(me);
                    AudioManager.Instance?.PlayUI("ui_click", 0.6f);
                }
            }
            if (BuyMenuOpen && !canBuy) CloseBuyMenu();

            bool showBoard = GameInput.Held(GameAction.Scoreboard) && !BuyMenuOpen;
            if (showBoard != scoreboard.gameObject.activeSelf)
            {
                scoreboard.gameObject.SetActive(showBoard);
                if (showBoard)
                {
                    ScoreTable.SetHeight(scoreboard, Mathf.Min(600f, ScoreTable.HeightFor(match.Players.Count)));
                    scoreboard.Refresh(match);
                }
            }

            var w = me.Weapons;
            bool scoped = w.Current != null && w.Current.Def.Scoped && w.AdsBlend > 0.85f;
            crosshair.gameObject.SetActive(me.Alive && !scoped && !BuyMenuOpen);
            var cam = PlayerView.Instance != null ? PlayerView.Instance.Cam : null;
            if (cam != null && w.Current != null)
            {
                float spread = w.CurrentSpread();
                float halfV = cam.fieldOfView * 0.5f * Mathf.Deg2Rad;
                float canvasHalf = ((RectTransform)transform).rect.height * 0.5f;
                crosshair.SetSpread(Mathf.Tan(spread * 0.5f * Mathf.Deg2Rad) / Mathf.Tan(halfV) * canvasHalf);
            }
        }
    }
}

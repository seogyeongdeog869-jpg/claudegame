namespace Riftline
{
    public class MatchConfig
    {
        public GameMode Mode = GameMode.Competitive;
        public string AgentId = "Jolt";
        public int TeamSize = 5;
        public int Difficulty = 1;
        public int RoundsToWin = 5;
        /// <summary>0 = attack first, 1 = defend first, 2 = random.</summary>
        public int Side = 2;
        public string Map = "map_hanseong";
    }
}

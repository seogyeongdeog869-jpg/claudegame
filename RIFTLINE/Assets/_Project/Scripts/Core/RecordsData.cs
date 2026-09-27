using System;

namespace Riftline
{
    [Serializable]
    public class RecordsData
    {
        public int matchesPlayed;
        public int matchesWon;
        public int totalKills;
        public int bestMatchKills;
        public int bestDeathmatchKills;
        public float bestRangeTime;
        public int aces;
        public string lastAgent = "Jolt";
        public int lastDifficulty = 1;
        public int lastTeamSize = 5;
        public int lastRoundsToWin = 5;
    }
}

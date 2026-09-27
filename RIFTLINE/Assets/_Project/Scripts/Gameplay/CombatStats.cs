namespace Riftline
{
    [System.Serializable]
    public class CombatStats
    {
        public int Kills;
        public int Deaths;
        public int Assists;
        public int Headshots;
        public int BodyHits;
        public int Score;
        public int FirstBloods;

        public int HeadshotPercent => Headshots + BodyHits == 0 ? 0 : UnityEngine.Mathf.RoundToInt(100f * Headshots / (Headshots + BodyHits));
    }
}

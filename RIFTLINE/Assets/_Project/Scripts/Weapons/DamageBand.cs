namespace Riftline
{
    /// <summary>Damage values up to <see cref="MaxRange"/> meters.</summary>
    public readonly struct DamageBand
    {
        public readonly float MaxRange;
        public readonly float Head;
        public readonly float Body;
        public readonly float Legs;

        public DamageBand(float maxRange, float head, float body, float legs)
        {
            MaxRange = maxRange;
            Head = head;
            Body = body;
            Legs = legs;
        }

        public float For(HitZone zone) => zone == HitZone.Head ? Head : zone == HitZone.Legs ? Legs : Body;
    }
}

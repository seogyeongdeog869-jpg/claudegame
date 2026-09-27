using UnityEngine;

namespace Riftline
{
    /// <summary>Skill parameters of a bot. Humanised: reaction delay, finite turn speed, overshoot, spray control.</summary>
    public class BotProfile
    {
        public static readonly string[] DifficultyNames = { "RECRUIT", "SKILLED", "VETERAN", "RADIANT" };

        public float Reaction;
        public float TurnSpeed;
        public float AimError;
        public float HeadChance;
        public float SprayControl;
        public float CounterStrafe;
        public float Utility;
        public float Aggression;
        public float Awareness;

        public static BotProfile Create(int difficulty)
        {
            difficulty = Mathf.Clamp(difficulty, 0, 3);
            float j() => Random.Range(0.88f, 1.12f);
            switch (difficulty)
            {
                case 0: return new BotProfile { Reaction = 0.55f * j(), TurnSpeed = 190f * j(), AimError = 3.2f, HeadChance = 0.12f, SprayControl = 0.15f, CounterStrafe = 0.2f, Utility = 0.25f, Aggression = Random.Range(0.3f, 0.6f), Awareness = 0.55f };
                case 1: return new BotProfile { Reaction = 0.36f * j(), TurnSpeed = 300f * j(), AimError = 1.9f, HeadChance = 0.3f, SprayControl = 0.45f, CounterStrafe = 0.55f, Utility = 0.5f, Aggression = Random.Range(0.35f, 0.7f), Awareness = 0.75f };
                case 2: return new BotProfile { Reaction = 0.26f * j(), TurnSpeed = 430f * j(), AimError = 1.1f, HeadChance = 0.5f, SprayControl = 0.7f, CounterStrafe = 0.8f, Utility = 0.75f, Aggression = Random.Range(0.4f, 0.8f), Awareness = 0.9f };
                default: return new BotProfile { Reaction = 0.19f * j(), TurnSpeed = 600f * j(), AimError = 0.6f, HeadChance = 0.72f, SprayControl = 0.9f, CounterStrafe = 0.95f, Utility = 0.9f, Aggression = Random.Range(0.45f, 0.85f), Awareness = 1f };
            }
        }
    }
}

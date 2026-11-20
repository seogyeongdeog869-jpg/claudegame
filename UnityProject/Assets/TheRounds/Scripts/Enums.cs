namespace TheRounds
{
    /// <summary>Top-level flow of one session.</summary>
    public enum GameState
    {
        Title,      // title card, world visible but frozen
        Playing,    // normal play
        Reading,    // a note is open (time frozen)
        Paused,     // Esc / pointer lock lost
        Caught,     // jumpscare sequence running
        Dead,       // "YOU WERE FOUND"
        Won         // escaped in the elevator
    }

    /// <summary>The Rounder's state machine (design doc §4).</summary>
    public enum MonsterState
    {
        Idle,
        Patrol,
        Investigate,
        Chase,
        Search
    }

    public enum InteractKind
    {
        Fuse,
        Battery,
        Note,
        Locker,
        Elevator
    }
}

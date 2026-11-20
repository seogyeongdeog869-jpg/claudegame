using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// Owns all procedural clips and the 2D mix: drone bed, heartbeat driven by fear, chase music layer,
    /// one-shots, and random distant knocks/bangs/whispers to keep the player on edge.
    /// </summary>
    public class AudioDirector : MonoBehaviour
    {
        public AudioClip Drone, Hum, Heartbeat, Breath, ChaseStinger, ChaseLoop, Scream, Pickup, Creak,
            Click, ElevatorPower, Knock, Whisper, Bang, Pant, Paper, DeathBoom;
        public AudioClip[] Footsteps, MonsterSteps;

        /// <summary>Unscaled time of the last heartbeat (the UI pulses the vignette with it).</summary>
        public float LastBeatTime { get; private set; } = -10f;

        AudioSource drone, chase, heart;
        AudioSource[] pool;
        int poolIndex;
        float heartTimer;
        float ambientTimer = 20f;
        float chaseTarget;
        float stingerCooldown;
        int lastStep = -1;

        void Awake()
        {
            Drone = ProcAudio.Drone();
            Hum = ProcAudio.Hum();
            Heartbeat = ProcAudio.Heartbeat();
            Breath = ProcAudio.Breath();
            ChaseStinger = ProcAudio.ChaseStinger();
            ChaseLoop = ProcAudio.ChaseLoop();
            Scream = ProcAudio.Scream();
            Pickup = ProcAudio.Pickup();
            Creak = ProcAudio.Creak();
            Click = ProcAudio.Click();
            ElevatorPower = ProcAudio.ElevatorPower();
            Knock = ProcAudio.Knock();
            Whisper = ProcAudio.Whisper();
            Bang = ProcAudio.Bang();
            Pant = ProcAudio.Pant();
            Paper = ProcAudio.Paper();
            DeathBoom = ProcAudio.DeathBoom();
            Footsteps = ProcAudio.PlayerSteps();
            MonsterSteps = ProcAudio.MonsterSteps();

            drone = MakeSource("Drone", Drone, true, 0.55f);
            chase = MakeSource("ChaseLayer", ChaseLoop, true, 0f);
            heart = MakeSource("Heart", Heartbeat, false, 0f);
            pool = new AudioSource[8];
            for (int i = 0; i < pool.Length; i++) pool[i] = MakeSource("Sfx" + i, null, false, 1f);
            drone.Play();
        }

        AudioSource MakeSource(string name, AudioClip clip, bool loop, float volume)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            var s = go.AddComponent<AudioSource>();
            s.clip = clip;
            s.loop = loop;
            s.volume = volume;
            s.spatialBlend = 0f;
            s.playOnAwake = false;
            s.dopplerLevel = 0f;
            return s;
        }

        /// <summary>Called whenever the world is rebuilt (retry).</summary>
        public void ResetForNewRun()
        {
            chaseTarget = 0f;
            chase.volume = 0f;
            chase.Stop();
            heart.Stop();
            ambientTimer = Random.Range(18f, 30f);
            stingerCooldown = 0f;
            if (!drone.isPlaying) drone.Play();
            drone.volume = 0.55f;
            drone.pitch = 1f;
        }

        public void Play2D(AudioClip clip, float volume, float pitch = 1f)
        {
            if (clip == null) return;
            var s = pool[poolIndex];
            poolIndex = (poolIndex + 1) % pool.Length;
            s.pitch = pitch;
            s.PlayOneShot(clip, volume);
        }

        /// <summary>Fire-and-forget positional sound.</summary>
        public AudioSource Play3D(AudioClip clip, Vector3 pos, float volume, float pitch, float maxDistance)
        {
            if (clip == null) return null;
            var go = new GameObject("Sfx3D_" + clip.name);
            go.transform.SetParent(transform, false);
            go.transform.position = pos;
            var s = go.AddComponent<AudioSource>();
            Configure3D(s, maxDistance);
            s.clip = clip;
            s.volume = volume;
            s.pitch = pitch;
            s.Play();
            Destroy(go, clip.length / Mathf.Max(0.1f, pitch) + 0.2f);
            return s;
        }

        public static void Configure3D(AudioSource s, float maxDistance)
        {
            s.spatialBlend = 1f;
            s.rolloffMode = AudioRolloffMode.Linear;
            s.minDistance = 1f;
            s.maxDistance = maxDistance;
            s.dopplerLevel = 0f;
            s.playOnAwake = false;
        }

        public void PlayFootstep(float volume)
        {
            int i = Random.Range(0, Footsteps.Length);
            if (i == lastStep) i = (i + 1) % Footsteps.Length;
            lastStep = i;
            Play2D(Footsteps[i], volume, Random.Range(0.9f, 1.08f));
        }

        public void OnChaseStart()
        {
            if (stingerCooldown <= 0f)
            {
                Play2D(ChaseStinger, 0.85f);
                stingerCooldown = 9f;
            }
            chaseTarget = 0.6f;
            if (!chase.isPlaying) chase.Play();
        }

        public void OnChaseEnd()
        {
            chaseTarget = 0f;
        }

        public void OnDeath()
        {
            chaseTarget = 0f;
            chase.volume = 0f;
            chase.Stop();
            Play2D(DeathBoom, 0.9f);
            drone.pitch = 0.8f;
        }

        void Update()
        {
            var gm = GameManager.Instance;
            float dt = Time.unscaledDeltaTime;
            stingerCooldown -= Time.deltaTime;

            // chase music fades in/out
            chase.volume = Mathf.MoveTowards(chase.volume, chaseTarget, dt * (chaseTarget > chase.volume ? 1.5f : 0.25f));
            if (chase.volume <= 0.001f && chaseTarget <= 0f && chase.isPlaying) chase.Stop();

            if (gm == null) return;
            bool live = gm.State == GameState.Playing || gm.State == GameState.Caught || gm.State == GameState.Reading;
            if (gm.State == GameState.Paused) return;

            // heartbeat
            float fear = gm.Fear;
            if (live && (fear > 0.06f || gm.State == GameState.Caught))
            {
                heartTimer -= dt;
                if (heartTimer <= 0f)
                {
                    float f = gm.State == GameState.Caught ? 1f : fear;
                    heartTimer = Mathf.Lerp(1.15f, 0.38f, f);
                    heart.volume = Mathf.Lerp(0.18f, 1f, f);
                    heart.pitch = Mathf.Lerp(0.95f, 1.12f, f);
                    heart.Play();
                    LastBeatTime = Time.unscaledTime;
                }
            }

            // the drone thickens with fear
            drone.volume = Mathf.Lerp(0.5f, 0.75f, fear);

            // random distant noises (only while actually playing)
            if (gm.State == GameState.Playing && gm.Player != null)
            {
                ambientTimer -= Time.deltaTime;
                if (ambientTimer <= 0f)
                {
                    ambientTimer = Random.Range(13f, 30f);
                    PlayAmbientEvent(gm.Player);
                }
            }
        }

        void PlayAmbientEvent(PlayerController player)
        {
            float roll = Random.value;
            if (roll < 0.22f)
            {
                // a whisper right behind you ("DON'T LOOK BACK")
                Vector3 p = player.transform.position - player.transform.forward * 1.6f + Vector3.up * 1.6f;
                Play3D(Whisper, p, 0.5f, Random.Range(0.85f, 1.05f), 6f);
                return;
            }
            var cells = GridPathfinder.AllFloorCells();
            Vector3 pos = player.transform.position;
            for (int i = 0; i < 20; i++)
            {
                var c = cells[Random.Range(0, cells.Count)];
                Vector3 cand = MapData.CellCenter(c, 1.5f);
                float d = Vector3.Distance(cand, player.transform.position);
                if (d > 9f && d < 26f) { pos = cand; break; }
            }
            if (roll < 0.62f) Play3D(Knock, pos, 1f, Random.Range(0.85f, 1.1f), 32f);
            else Play3D(Bang, pos, 0.8f, Random.Range(0.8f, 1.05f), 34f);
        }
    }
}

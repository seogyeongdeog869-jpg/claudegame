using System.Collections.Generic;
using UnityEngine;

namespace TheRounds
{
    /// <summary>
    /// The Rounder's brain (design doc §4): IDLE (8 s grace) → PATROL → INVESTIGATE on noise → CHASE on sight
    /// → SEARCH the last sighting → PATROL. Grid A* paths, grid DDA line of sight, the locker rule,
    /// catch at 1.0 m and enraged hearing after the last fuse. Moves by transform (no NavMesh).
    /// </summary>
    public class MonsterAI : MonoBehaviour
    {
        public const float GraceTime = 8f;
        public const float PatrolSpeed = 1.7f, InvestigateSpeed = 2.6f, ChaseSpeed = 4.4f, ChasePerFuse = 0.15f, SearchSpeed = 2.6f;
        public const float FovDegrees = 120f, SightFlashlight = 14f, SightDark = 8f, CrouchSightMul = 0.7f, CloseSense = 2.5f;
        public const float CatchDistance = 1.0f, ChaseRepath = 0.25f, InvestigateLookTime = 3f, SearchTime = 6f;
        public const float LockerWitnessTime = 1f, EnrageInterval = 10f;
        /// <summary>Chase continues (toward the last sighting, at chase speed) this long after losing sight.</summary>
        public const float LoseSightTime = 1f;
        public const float BodyRadius = 0.4f;

        public MonsterState State { get; private set; } = MonsterState.Idle;
        public bool SeesPlayer { get; private set; }
        public bool Active { get; private set; }
        public float CurrentSpeed { get; private set; }
        public Vector3 FacePosition => body != null ? body.FacePosition : transform.position + Vector3.up * 2.4f;

        MonsterBody body;
        AudioSource voice, feet;
        AudioDirector audioDir;

        readonly List<Vector3> path = new List<Vector3>();
        int pathIndex;
        float graceTimer, visionTimer, hearTimer, repathTimer, enrageTimer, stateTimer, lostTimer, lookTimer, pauseTimer;
        bool arrived;
        float lastSeenTime = -999f;
        Vector3 lastSeenPos;
        Vector2Int investigateCell = new Vector2Int(-1, -1);
        LockerProp targetLocker;
        float desiredYaw;
        int fuses;

        bool jumpscare;
        float jsTime;
        Transform jsCam;
        Vector3 jsStartFace;

        public static MonsterAI Spawn(Transform parent, Vector3 position, AudioDirector audio)
        {
            var go = new GameObject("TheRounder");
            go.transform.SetParent(parent, false);
            go.transform.position = position;
            go.transform.rotation = Quaternion.Euler(0f, 270f, 0f);

            var body = go.AddComponent<MonsterBody>();
            body.Build();

            var ai = go.AddComponent<MonsterAI>();
            ai.body = body;
            ai.audioDir = audio;
            ai.desiredYaw = 270f;

            var voiceGo = new GameObject("Voice");
            voiceGo.transform.SetParent(go.transform, false);
            voiceGo.transform.localPosition = new Vector3(0f, 2.3f, 0.1f);
            ai.voice = voiceGo.AddComponent<AudioSource>();
            AudioDirector.Configure3D(ai.voice, 20f);
            ai.voice.clip = audio != null ? audio.Breath : null;
            ai.voice.loop = true;
            ai.voice.volume = 0.9f;

            ai.feet = go.AddComponent<AudioSource>();
            AudioDirector.Configure3D(ai.feet, 24f);
            ai.feet.volume = 1f;

            body.OnFootstep = ai.HandleFootstep;
            return ai;
        }

        /// <summary>Start the 8 second grace period (called when play begins).</summary>
        public void Activate()
        {
            Active = true;
            State = MonsterState.Idle;
            graceTimer = GraceTime;
            if (voice != null && voice.clip != null && !voice.isPlaying) voice.Play();
        }

        public void SetFuseCount(int count) { fuses = count; }

        float ChaseSpeedNow => ChaseSpeed + ChasePerFuse * fuses;

        void Update()
        {
            float dt = Time.deltaTime;
            if (jumpscare)
            {
                UpdateJumpscare(dt);
                return;
            }
            var gm = GameManager.Instance;
            if (!Active || gm == null || gm.State != GameState.Playing || gm.Player == null)
            {
                CurrentSpeed = 0f;
                if (dt > 0f) body.Animate(0f, State, dt);
                return;
            }
            var player = gm.Player;
            CurrentSpeed = 0f;

            if (State == MonsterState.Idle)
            {
                graceTimer -= dt;
                LookAround(dt, 2.5f);
                if (graceTimer <= 0f) StartPatrol(player);
            }
            else
            {
                Senses(gm, player, dt);
                Think(gm, player, dt);
            }

            // turn smoothly toward the desired heading
            float turn = State == MonsterState.Chase ? 420f : 200f;
            transform.rotation = Quaternion.RotateTowards(transform.rotation, Quaternion.Euler(0f, desiredYaw, 0f), turn * dt);

            body.Animate(CurrentSpeed, State, dt);
            if (voice != null) voice.pitch = Mathf.MoveTowards(voice.pitch, State == MonsterState.Chase ? 1.25f : 0.95f, dt);

            // catch
            if (gm.State == GameState.Playing && !player.IsHidden && FlatDistance(player.transform.position) <= CatchDistance)
                gm.OnCaught(null);
        }

        // ------------------------------------------------------------------ senses
        void Senses(GameManager gm, PlayerController player, float dt)
        {
            visionTimer -= dt;
            if (visionTimer <= 0f)
            {
                visionTimer = 0.1f;
                SeesPlayer = CanSee(player);
                if (SeesPlayer)
                {
                    lastSeenPos = player.transform.position;
                    lastSeenTime = Time.time;
                    lostTimer = 0f;
                    if (State != MonsterState.Chase) EnterChase(gm);
                }
            }

            if (State != MonsterState.Chase)
            {
                hearTimer -= dt;
                if (hearTimer <= 0f)
                {
                    hearTimer = 0.2f;
                    float r = player.NoiseRadius;
                    if (r > 0f && FlatDistance(player.transform.position) <= r) Investigate(player.transform.position);
                }
            }

            // enraged after the last fuse: the player's position counts as a noise every 10 s
            if (gm.Enraged)
            {
                enrageTimer += dt;
                if (enrageTimer >= EnrageInterval)
                {
                    enrageTimer = 0f;
                    if (State != MonsterState.Chase)
                        Investigate(player.IsHidden ? player.HiddenIn.FrontPoint : player.transform.position);
                }
            }
        }

        bool CanSee(PlayerController p)
        {
            if (p == null || p.IsHidden) return false;
            Vector3 to = p.transform.position - transform.position;
            to.y = 0f;
            float d = to.magnitude;
            float range = (p.Flashlight != null && p.Flashlight.EffectiveOn ? SightFlashlight : SightDark) * (p.IsCrouching ? CrouchSightMul : 1f);
            if (d > range) return false;
            if (d > CloseSense)
            {
                Vector3 fwd = transform.forward;
                fwd.y = 0f;
                if (Vector3.Angle(fwd, to) > FovDegrees * 0.5f) return false;
            }
            return MapData.LineOfSight(transform.position, p.transform.position);
        }

        // ------------------------------------------------------------------ state logic
        void Think(GameManager gm, PlayerController player, float dt)
        {
            switch (State)
            {
                case MonsterState.Patrol:
                    if (pauseTimer > 0f)
                    {
                        pauseTimer -= dt;
                        LookAround(dt, 1.2f);
                        if (pauseTimer <= 0f) StartPatrol(player);
                    }
                    else if (FollowPath(PatrolSpeed, dt))
                    {
                        pauseTimer = Random.Range(0.8f, 2.6f);
                    }
                    break;

                case MonsterState.Investigate:
                    if (!arrived)
                    {
                        if (FollowPath(InvestigateSpeed, dt)) { arrived = true; stateTimer = 0f; lookTimer = 0f; }
                    }
                    else
                    {
                        LookAround(dt, 0.9f);
                        stateTimer += dt;
                        if (stateTimer >= InvestigateLookTime) StartPatrol(player);
                    }
                    break;

                case MonsterState.Chase:
                    if (targetLocker != null)
                    {
                        // it saw you climb in: walk up and tear the door open
                        repathTimer -= dt;
                        if (repathTimer <= 0f) { repathTimer = ChaseRepath; SetPath(targetLocker.FrontPoint, true); }
                        FollowPath(ChaseSpeedNow, dt);
                        if (FlatDistance(targetLocker.FrontPoint) < 0.6f)
                        {
                            Vector3 toLocker = targetLocker.transform.position - transform.position;
                            desiredYaw = Mathf.Atan2(toLocker.x, toLocker.z) * Mathf.Rad2Deg;
                            transform.rotation = Quaternion.Euler(0f, desiredYaw, 0f);
                            gm.OnCaught(targetLocker);
                        }
                        break;
                    }
                    if (!SeesPlayer) lostTimer += dt;
                    if (lostTimer > LoseSightTime)
                    {
                        EnterSearch(gm);
                        break;
                    }
                    repathTimer -= dt;
                    if (repathTimer <= 0f)
                    {
                        repathTimer = ChaseRepath;
                        SetPath(SeesPlayer ? player.transform.position : lastSeenPos, true);
                    }
                    FollowPath(ChaseSpeedNow, dt);
                    if (SeesPlayer && FlatDistance(player.transform.position) < 4f)
                    {
                        Vector3 tp = player.transform.position - transform.position;
                        desiredYaw = Mathf.Atan2(tp.x, tp.z) * Mathf.Rad2Deg;
                    }
                    break;

                case MonsterState.Search:
                    if (!arrived)
                    {
                        if (FollowPath(SearchSpeed, dt)) { arrived = true; stateTimer = 0f; pauseTimer = 0.8f; }
                    }
                    else
                    {
                        stateTimer += dt;
                        if (stateTimer >= SearchTime) { StartPatrol(player); break; }
                        if (pathIndex < path.Count)
                        {
                            FollowPath(SearchSpeed, dt);
                        }
                        else if (pauseTimer > 0f)
                        {
                            pauseTimer -= dt;
                            LookAround(dt, 0.7f);
                        }
                        else
                        {
                            // poke around the cells near the last sighting
                            var cells = GridPathfinder.CellsWithin(MapData.WorldToCell(lastSeenPos), 2);
                            SetPath(MapData.CellCenter(cells[Random.Range(0, cells.Count)]), false);
                            pauseTimer = Random.Range(0.6f, 1.4f);
                        }
                    }
                    break;
            }
        }

        void EnterChase(GameManager gm)
        {
            State = MonsterState.Chase;
            lostTimer = 0f;
            repathTimer = 0f;
            pauseTimer = 0f;
            if (gm.Audio != null) gm.Audio.OnChaseStart();
        }

        void EnterSearch(GameManager gm)
        {
            State = MonsterState.Search;
            arrived = false;
            stateTimer = 0f;
            SetPath(lastSeenPos, true);
            if (gm.Audio != null) gm.Audio.OnChaseEnd();
        }

        void StartPatrol(PlayerController player)
        {
            State = MonsterState.Patrol;
            pauseTimer = 0f;
            arrived = false;
            Vector2Int here = MapData.WorldToCell(transform.position);
            Vector2Int target = here;
            // Mostly random cells; sometimes a cell in the player's general area so the rounds stay tense.
            if (player != null && Random.value < 0.3f)
            {
                var near = GridPathfinder.CellsWithin(MapData.WorldToCell(player.transform.position), 7);
                target = near[Random.Range(0, near.Count)];
            }
            else
            {
                for (int i = 0; i < 12; i++)
                {
                    target = GridPathfinder.RandomFloorCell();
                    if (Mathf.Abs(target.x - here.x) + Mathf.Abs(target.y - here.y) >= 6) break;
                }
            }
            SetPath(MapData.CellCenter(target), false);
        }

        /// <summary>A noise was heard at pos.</summary>
        public void Investigate(Vector3 pos)
        {
            if (State == MonsterState.Chase || State == MonsterState.Idle || jumpscare) return;
            var cell = MapData.WorldToCell(pos);
            if (State == MonsterState.Investigate && cell == investigateCell)
            {
                if (arrived) stateTimer = 0f; // keep listening here a little longer
                return;
            }
            State = MonsterState.Investigate;
            investigateCell = cell;
            arrived = false;
            stateTimer = 0f;
            pauseTimer = 0f;
            SetPath(pos, true);
        }

        /// <summary>The locker rule: hiding while being watched (within 1 s, during a chase) is fatal.</summary>
        public void OnPlayerHid(LockerProp locker)
        {
            if (State == MonsterState.Chase && Time.time - lastSeenTime <= LockerWitnessTime)
            {
                targetLocker = locker;
                repathTimer = 0f;
            }
        }

        public void OnPlayerLeftLocker()
        {
            if (targetLocker != null)
            {
                targetLocker = null;
                lostTimer = 0f;
            }
        }

        // ------------------------------------------------------------------ movement
        bool SetPath(Vector3 target, bool exactEnd)
        {
            var cells = GridPathfinder.FindPath(MapData.WorldToCell(transform.position), MapData.WorldToCell(target));
            path.Clear();
            pathIndex = 0;
            if (cells == null) return false;
            for (int i = 1; i < cells.Count; i++) path.Add(MapData.CellCenter(cells[i]));
            if (exactEnd)
            {
                Vector3 end = new Vector3(target.x, 0f, target.z);
                if (path.Count == 0) path.Add(end);
                else path[path.Count - 1] = end;
            }
            return true;
        }

        /// <summary>Walk along the path; returns true once the end is reached.</summary>
        bool FollowPath(float speed, float dt)
        {
            if (pathIndex >= path.Count) return true;
            Vector3 pos = transform.position;
            // string-pulling: skip waypoints we can already walk to in a straight line
            while (pathIndex + 1 < path.Count && MapData.ClearPath(pos, path[pathIndex + 1], BodyRadius)) pathIndex++;

            Vector3 target = path[pathIndex];
            Vector3 to = target - pos;
            to.y = 0f;
            float d = to.magnitude;
            float step = speed * dt;
            if (d <= step)
            {
                pos = new Vector3(target.x, 0f, target.z);
                pathIndex++;
            }
            else
            {
                pos += to / d * step;
            }
            pos.y = 0f;
            transform.position = pos;
            CurrentSpeed = speed;
            if (d > 0.05f) desiredYaw = Mathf.Atan2(to.x, to.z) * Mathf.Rad2Deg;
            return pathIndex >= path.Count;
        }

        void LookAround(float dt, float interval)
        {
            lookTimer -= dt;
            if (lookTimer <= 0f)
            {
                lookTimer = Random.Range(interval * 0.7f, interval * 1.5f);
                desiredYaw = transform.eulerAngles.y + Random.Range(-115f, 115f);
            }
        }

        float FlatDistance(Vector3 p)
        {
            Vector3 d = p - transform.position;
            d.y = 0f;
            return d.magnitude;
        }

        void HandleFootstep()
        {
            if (feet == null || audioDir == null || audioDir.MonsterSteps == null || jumpscare) return;
            var clips = audioDir.MonsterSteps;
            feet.pitch = Random.Range(0.85f, 1.05f);
            feet.PlayOneShot(clips[Random.Range(0, clips.Length)], State == MonsterState.Chase ? 1f : 0.75f);
        }

        // ------------------------------------------------------------------ jumpscare
        /// <summary>Lunge into the camera with the mouth tearing open.</summary>
        public void BeginJumpscare(Transform cam)
        {
            jumpscare = true;
            jsTime = 0f;
            jsCam = cam;
            jsStartFace = body.FacePosition;
            body.Jumpscare = true;
            if (voice != null) voice.Stop();
        }

        void UpdateJumpscare(float dt)
        {
            if (jsCam == null) return;
            jsTime += dt;
            if (jsTime > 0.05f) body.MouthTarget = 1f;

            Vector3 camPos = jsCam.position;
            // face straight back into the lens
            Vector3 facing = -jsCam.forward;
            facing.y = 0f;
            if (facing.sqrMagnitude > 0.0001f) transform.rotation = Quaternion.LookRotation(facing.normalized, Vector3.up);
            body.Animate(0f, MonsterState.Chase, dt);

            float k = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(jsTime / 0.16f));
            Vector3 target = camPos + jsCam.forward * 0.55f + Random.insideUnitSphere * 0.012f;
            Vector3 desiredFace = Vector3.Lerp(jsStartFace, target, k);
            transform.position += desiredFace - body.FacePosition;
        }
    }
}

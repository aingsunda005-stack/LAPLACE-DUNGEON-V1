using System;
using System.Collections.Generic;
using Laplace.Game.MonsterSystem.Data;
using Laplace.Game.Utilities;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Doors;
using Laplace.Game.WorldSystem.Rooms;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Core
{
    [DisallowMultipleComponent]
    public sealed class MonsterManager : PersistentSingleton<MonsterManager>
    {
        [Header("Android Cap")]
        [SerializeField, Min(4)] private int maxConcurrentMonsters = 18;

        [Header("Stage 5 Dungeon Integration")]
        [SerializeField] private DungeonManager dungeonManager;
        [SerializeField] private RoomManager roomManager;
        [SerializeField] private List<DoorController> bossRoomDoors = new List<DoorController>();

        private readonly List<MonsterController> _activeMonsters = new List<MonsterController>();

        public int ActiveMonsterCount => _activeMonsters.Count;
        public bool CanSpawnMoreMonsters => _activeMonsters.Count < maxConcurrentMonsters;
        public bool IsBossEncounterLocked { get; private set; }

        public event Action<MonsterController> OnMonsterSpawned;
        public event Action<MonsterController> OnMonsterDefeated;
        public event Action<string> OnRoomMonstersCleared;
        public event Action OnFinalBossDefeated;

        public void RegisterActiveMonster(MonsterController monster)
        {
            if (monster == null || _activeMonsters.Contains(monster)) return;
            _activeMonsters.Add(monster);
            OnMonsterSpawned?.Invoke(monster);

            if (monster.Data != null && (monster.Data.monsterType == MonsterTier.MiniBoss || monster.Data.monsterType == MonsterTier.FinalBoss))
            {
                SetBossDoorsLocked(true);
            }
        }

        public void UnregisterActiveMonster(MonsterController monster)
        {
            if (monster != null) _activeMonsters.Remove(monster);
        }

        public void NotifyMonsterDefeated(MonsterController monster)
        {
            if (monster == null) return;
            _activeMonsters.Remove(monster);
            OnMonsterDefeated?.Invoke(monster);

            if (monster.Data != null && monster.Data.monsterType == MonsterTier.FinalBoss)
            {
                SetBossDoorsLocked(false);
                OnFinalBossDefeated?.Invoke();
                dungeonManager?.CompleteDungeon();
                WorldManager.Instance?.RaiseWorldBanner("VICTORY — Final Boss Defeated! Dungeon Cleared.");
                return;
            }

            if (monster.Data != null && monster.Data.monsterType == MonsterTier.MiniBoss)
            {
                SetBossDoorsLocked(false);
                WorldManager.Instance?.RaiseWorldBanner("Mini Boss Defeated — Boss Gate Unlocked!");
            }

            if (!string.IsNullOrEmpty(monster.SpawnRoomId) && GetAliveCountInRoom(monster.SpawnRoomId) == 0)
            {
                OnRoomMonstersCleared?.Invoke(monster.SpawnRoomId);
            }
        }

        public int GetAliveCountInRoom(string roomId)
        {
            int count = 0;
            for (int i = 0; i < _activeMonsters.Count; i++)
            {
                var m = _activeMonsters[i];
                if (m != null && !m.StateMachine.IsDead && m.SpawnRoomId == roomId)
                {
                    count++;
                }
            }
            return count;
        }

        public void SetBossDoorsLocked(bool locked)
        {
            IsBossEncounterLocked = locked;
            for (int i = 0; i < bossRoomDoors.Count; i++)
            {
                if (bossRoomDoors[i] != null)
                {
                    if (locked) bossRoomDoors[i].LockDoor();
                    else bossRoomDoors[i].UnlockDoor();
                }
            }
        }
    }
}

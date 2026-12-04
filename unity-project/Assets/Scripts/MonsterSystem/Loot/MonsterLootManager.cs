using System;
using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Progression;
using Laplace.Game.MonsterSystem.Data;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Loot
{
    [DisallowMultipleComponent]
    public sealed class MonsterLootManager : MonoBehaviour
    {
        private MonsterLootData _lootData;
        private bool _lootGrantedForDeath;

        public event Action<List<RolledLootDrop>> OnLootDropped;

        public void Configure(MonsterLootData lootData)
        {
            _lootData = lootData;
            _lootGrantedForDeath = false;
        }

        public void DropLootOnce(Vector3 deathPosition, MonsterData monsterData)
        {
            if (_lootGrantedForDeath || _lootData == null) return;
            _lootGrantedForDeath = true;

            string monsterId = monsterData != null ? monsterData.monsterId : "unknown_monster";
            List<RolledLootDrop> drops = MonsterLootTable.RollDrops(_lootData, monsterId);

            // Stage 4 Character EXP integration
            if (CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterController != null)
            {
                var expSys = CharacterManager.Instance.ActiveCharacterController.GetComponent<CharacterEXPSystem>();
                if (expSys != null && _lootData.expReward > 0)
                {
                    expSys.GrantExperience(_lootData.expReward);
                }
            }

            for (int i = 0; i < drops.Count; i++)
            {
                // Spawn physical loot pickup if prefab configured in MonsterLootData
                if (i < _lootData.entries.Count && _lootData.entries[i].pickupPrefab != null)
                {
                    Vector3 offset = new Vector3((i - 0.5f) * 0.7f, 0.25f, 0f);
                    Instantiate(_lootData.entries[i].pickupPrefab, deathPosition + offset, Quaternion.identity);
                }
            }

            OnLootDropped?.Invoke(drops);
        }
    }
}

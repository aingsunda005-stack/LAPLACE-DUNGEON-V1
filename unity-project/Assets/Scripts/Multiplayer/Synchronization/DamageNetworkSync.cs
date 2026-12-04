using Unity.Netcode;
using UnityEngine;
using Laplace.Game.CombatSystem.Damage;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Synchronization
{
    public class DamageNetworkSync : NetworkBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        private readonly NetworkValidator rateValidator = new NetworkValidator();

        [ServerRpc]
        public void RequestAttackServerRpc(ulong targetMonsterNetworkId, int attackKindIndex, Vector3 aimDirection)
        {
            int cap = networkConfig != null ? networkConfig.maxCombatRequestsPerSecond : 8;
            if (!rateValidator.CheckRateLimit(OwnerClientId, cap))
            {
                NetworkLogger.LogWarning($"Rate-limited combat request from Client {OwnerClientId}");
                return;
            }

            if (!NetworkManager.Singleton.SpawnManager.SpawnedObjects.TryGetValue(targetMonsterNetworkId, out var targetObj))
                return;

            float maxReach = 14.5f;
            if (Vector3.Distance(transform.position, targetObj.transform.position) > maxReach)
            {
                NetworkLogger.LogWarning($"Out-of-range attack rejected for Client {OwnerClientId}");
                return;
            }

            var monsterSync = targetObj.GetComponent<MonsterNetworkSync>();
            if (monsterSync == null || monsterSync.SyncedIsInvulnerable.Value || monsterSync.SyncedHp.Value <= 0)
                return;

            // Server calculates damage authoritatively using Stage 6 rules; client never sends raw damage values.
            float mult = attackKindIndex == 5 ? 3.0f : attackKindIndex == 1 ? 1.85f : 1.0f;
            bool isCrit = Random.value < 0.22f;
            int serverDamage = Mathf.Max(10, Mathf.RoundToInt(145f * mult * (isCrit ? 1.55f : 1.0f)));
            monsterSync.SyncedHp.Value = Mathf.Max(0, monsterSync.SyncedHp.Value - serverDamage);

            BroadcastHitResultClientRpc(targetMonsterNetworkId, serverDamage, isCrit);
        }

        [ClientRpc]
        private void BroadcastHitResultClientRpc(ulong targetMonsterNetworkId, int damage, bool isCritical)
        {
            Debug.Log($"[LaplaceNet] Authoritative Hit on {targetMonsterNetworkId}: {damage} (Crit={isCritical})");
        }
    }
}

using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.MonsterSystem.Boss;
using Laplace.Game.MonsterSystem.Core;
using Laplace.Game.MonsterSystem.Stats;

namespace Laplace.Game.Multiplayer.Synchronization
{
    public class MonsterNetworkSync : NetworkBehaviour
    {
        [SerializeField] private MonsterController monsterController;
        [SerializeField] private MonsterHealthSystem healthSystem;
        [SerializeField] private BossPhaseManager bossPhaseManager;

        public NetworkVariable<int> SyncedHp = new NetworkVariable<int>(1000);
        public NetworkVariable<int> SyncedMaxHp = new NetworkVariable<int>(1000);
        public NetworkVariable<FixedString32Bytes> SyncedAiState = new NetworkVariable<FixedString32Bytes>("Patrol");
        public NetworkVariable<int> SyncedBossPhase = new NetworkVariable<int>(1);
        public NetworkVariable<bool> SyncedIsInvulnerable = new NetworkVariable<bool>(false);

        private readonly NetworkVariable<Vector3> syncedPos = new NetworkVariable<Vector3>();
        private readonly NetworkVariable<float> syncedYaw = new NetworkVariable<float>();

        public override void OnNetworkSpawn()
        {
            // Only the Server runs Stage 7 AI; clients render interpolated authoritative snapshots.
            if (!IsServer && monsterController != null)
            {
                monsterController.enabled = false;
            }
        }

        private void Update()
        {
            if (IsServer)
            {
                if (healthSystem != null)
                {
                    SyncedHp.Value = healthSystem.CurrentHp;
                    SyncedMaxHp.Value = healthSystem.MaxHp;
                    SyncedIsInvulnerable.Value = healthSystem.IsInvulnerable;
                }
                if (bossPhaseManager != null)
                {
                    SyncedBossPhase.Value = bossPhaseManager.CurrentPhaseNumber;
                }
                syncedPos.Value = transform.position;
                syncedYaw.Value = transform.eulerAngles.y;
            }
            else
            {
                float damp = 1f - Mathf.Exp(-12f * Time.deltaTime);
                transform.position = Vector3.Lerp(transform.position, syncedPos.Value, damp);
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.Euler(0f, syncedYaw.Value, 0f), damp);
            }
        }

        [ClientRpc]
        public void BroadcastLootDropClientRpc(string itemName, int gold, int exp, Vector3 dropPos)
        {
            Debug.Log($"[LaplaceNet] Server Loot Drop: {itemName} (+{gold}G, +{exp} EXP) at {dropPos}");
        }
    }
}

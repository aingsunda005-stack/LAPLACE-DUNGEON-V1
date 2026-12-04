using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.CharacterSystem.Core;

namespace Laplace.Game.Multiplayer.Synchronization
{
    public class CharacterNetworkSync : NetworkBehaviour
    {
        [SerializeField] private Transform modelAnchor;
        [SerializeField] private GameObject warriorModelPrefab;
        [SerializeField] private GameObject mageModelPrefab;
        [SerializeField] private GameObject archerModelPrefab;
        [SerializeField] private GameObject rogueModelPrefab;

        public NetworkVariable<FixedString32Bytes> SyncedCharacterId = new NetworkVariable<FixedString32Bytes>("warrior");
        public NetworkVariable<int> SyncedCharacterLevel = new NetworkVariable<int>(1);

        private GameObject activeModelInstance;

        public override void OnNetworkSpawn()
        {
            SyncedCharacterId.OnValueChanged += (_, next) => ApplyCharacterModel(next.ToString());
            if (IsOwner && CharacterManager.Instance != null)
            {
                RequestCharacterSwitchServerRpc(CharacterManager.Instance.SelectedCharacterId, 1);
            }
            ApplyCharacterModel(SyncedCharacterId.Value.ToString());
        }

        [ServerRpc]
        public void RequestCharacterSwitchServerRpc(FixedString32Bytes characterId, int level)
        {
            string id = characterId.ToString();
            if (id != "warrior" && id != "mage" && id != "archer" && id != "rogue")
                return;

            SyncedCharacterId.Value = characterId;
            SyncedCharacterLevel.Value = Mathf.Clamp(level, 1, 60);
        }

        private void ApplyCharacterModel(string characterId)
        {
            if (modelAnchor == null) return;
            if (activeModelInstance != null) Destroy(activeModelInstance);

            GameObject prefab = characterId switch
            {
                "mage" => mageModelPrefab,
                "archer" => archerModelPrefab,
                "rogue" => rogueModelPrefab,
                _ => warriorModelPrefab
            };

            if (prefab != null)
            {
                activeModelInstance = Instantiate(prefab, modelAnchor);
            }
        }
    }
}

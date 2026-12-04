using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Stats;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Synchronization
{
    public class PlayerNetworkSync : NetworkBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private CharacterControllerStage4 localCharacter;

        public NetworkVariable<FixedString32Bytes> NetworkPlayerId = new NetworkVariable<FixedString32Bytes>();
        public NetworkVariable<FixedString64Bytes> NetworkNickname = new NetworkVariable<FixedString64Bytes>();
        public NetworkVariable<int> NetworkLevel = new NetworkVariable<int>(1);
        public NetworkVariable<int> NetworkHp = new NetworkVariable<int>(1000);
        public NetworkVariable<int> NetworkMaxHp = new NetworkVariable<int>(1000);
        public NetworkVariable<int> NetworkMana = new NetworkVariable<int>(200);
        public NetworkVariable<int> NetworkStamina = new NetworkVariable<int>(100);
        public NetworkVariable<FixedString32Bytes> NetworkAnimState = new NetworkVariable<FixedString32Bytes>("Idle");

        private readonly NetworkVariable<Vector3> syncedPosition = new NetworkVariable<Vector3>();
        private readonly NetworkVariable<float> syncedYaw = new NetworkVariable<float>();

        private readonly NetworkValidator serverValidator = new NetworkValidator();
        private float sendAccumulator;
        private Vector3 lastSentPos;
        private float lastSentYaw;

        public override void OnNetworkSpawn()
        {
            if (IsOwner && MultiplayerAuthentication.Instance != null)
            {
                SubmitProfileIdentityServerRpc(
                    MultiplayerAuthentication.Instance.PlayerId,
                    MultiplayerAuthentication.Instance.Nickname,
                    MultiplayerAuthentication.Instance.AccountLevel
                );
            }
        }

        private void Update()
        {
            if (IsOwner)
            {
                float interval = networkConfig != null ? 1f / networkConfig.clientSendRateHz : 0.05f;
                sendAccumulator += Time.deltaTime;
                if (sendAccumulator >= interval)
                {
                    sendAccumulator = 0f;
                    Vector3 pos = transform.position;
                    float yaw = transform.eulerAngles.y;
                    float posThresh = networkConfig != null ? networkConfig.positionThresholdMeters : 0.04f;
                    float rotThresh = networkConfig != null ? networkConfig.rotationThresholdDegrees : 3f;

                    if (Vector3.Distance(pos, lastSentPos) >= posThresh || Mathf.Abs(Mathf.DeltaAngle(yaw, lastSentYaw)) >= rotThresh)
                    {
                        lastSentPos = pos;
                        lastSentYaw = yaw;
                        string anim = localCharacter != null ? localCharacter.CurrentAnimationState.ToString() : "Idle";
                        SubmitMovementServerRpc(pos, yaw, anim, Time.deltaTime);
                    }
                }
            }
            else
            {
                // Smooth exponential interpolation for remote players (prevents jitter/teleporting)
                float damp = 1f - Mathf.Exp(-14f * Time.deltaTime);
                transform.position = Vector3.Lerp(transform.position, syncedPosition.Value, damp);
                Quaternion targetRot = Quaternion.Euler(0f, syncedYaw.Value, 0f);
                transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, damp);
            }
        }

        [ServerRpc]
        private void SubmitProfileIdentityServerRpc(FixedString32Bytes pid, FixedString64Bytes nick, int level)
        {
            NetworkPlayerId.Value = pid;
            NetworkNickname.Value = nick;
            NetworkLevel.Value = Mathf.Clamp(level, 1, 60);
        }

        [ServerRpc]
        private void SubmitMovementServerRpc(Vector3 requestedPos, float requestedYaw, FixedString32Bytes animState, float clientDt)
        {
            int rateCap = networkConfig != null ? networkConfig.maxMovePacketsPerSecond : 30;
            if (!serverValidator.CheckRateLimit(OwnerClientId, rateCap)) return;

            float maxSpeed = localCharacter != null && localCharacter.Stats != null
                ? localCharacter.Stats.MovementSpeed
                : 7.5f;
            float tol = networkConfig != null ? networkConfig.movementSpeedToleranceMultiplier : 1.65f;

            bool valid = serverValidator.ValidateMovementStep(
                syncedPosition.Value,
                requestedPos,
                clientDt,
                maxSpeed,
                tol,
                out Vector3 safePos
            );

            syncedPosition.Value = safePos;
            syncedYaw.Value = requestedYaw;
            NetworkAnimState.Value = animState;

            if (!valid)
            {
                ForceClientCorrectionClientRpc(safePos, new ClientRpcParams
                {
                    Send = new ClientRpcSendParams { TargetClientIds = new[] { OwnerClientId } }
                });
            }
        }

        [ClientRpc]
        private void ForceClientCorrectionClientRpc(Vector3 authoritativePos, ClientRpcParams rpcParams = default)
        {
            transform.position = authoritativePos;
        }
    }
}

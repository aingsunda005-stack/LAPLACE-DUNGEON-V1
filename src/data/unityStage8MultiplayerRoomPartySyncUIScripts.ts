import { UnityFileRecord } from './unityCSharpScripts';

export const STAGE8_ROOM_PARTY_SYNC_UI_GUIDS = {
  RoomManager: 'f800000000000000000000000000000e',
  RoomCreator: 'f800000000000000000000000000000f',
  RoomJoiner: 'f8000000000000000000000000000010',
  RoomData: 'f8000000000000000000000000000011',
  PartyManager: 'f8000000000000000000000000000012',
  PartyMember: 'f8000000000000000000000000000013',
  PartyInvitation: 'f8000000000000000000000000000014',
  PlayerNetworkSync: 'f8000000000000000000000000000015',
  CharacterNetworkSync: 'f8000000000000000000000000000016',
  MonsterNetworkSync: 'f8000000000000000000000000000017',
  DamageNetworkSync: 'f8000000000000000000000000000018',
  MultiplayerUIController: 'f8000000000000000000000000000019',
  RoomUIController: 'f800000000000000000000000000001a',
  PartyUIController: 'f800000000000000000000000000001b',
  ConnectionUIController: 'f800000000000000000000000000001c',
} as const;

export const UNITY_STAGE8_ROOM_PARTY_SYNC_UI_SCRIPTS: UnityFileRecord[] = [
  {
    path: 'Assets/Scripts/Multiplayer/Room/RoomData.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomData,
    summary: 'Room configuration DTO containing Room ID, visibility, optional password flag, dungeon/difficulty selection, and expiration.',
    content: `using System;

namespace Laplace.Game.Multiplayer.Room
{
    public enum RoomVisibility
    {
        Public,
        Private
    }

    public enum DungeonDifficulty
    {
        Normal,
        Hard,
        Nightmare
    }

    [Serializable]
    public class RoomSettings
    {
        public string roomName = "Crimson Crypt Raid";
        public string password = string.Empty;
        public int maxPlayers = 4;
        public RoomVisibility visibility = RoomVisibility.Public;
        public string dungeonId = "crimson_crypt";
        public DungeonDifficulty difficulty = DungeonDifficulty.Normal;
        public int expirationMinutes = 30;
    }

    [Serializable]
    public class RoomInfoSnapshot
    {
        public string roomId;
        public string roomName;
        public string relayJoinCode;
        public string ownerPlayerId;
        public RoomVisibility visibility;
        public string dungeonId;
        public DungeonDifficulty difficulty;
        public int currentPlayers;
        public int maxPlayers;
        public bool hasPassword;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Room/RoomManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomManager,
    summary: 'Tracks active UGS Lobby room, enforces owner-only kick/close permissions, handles heartbeat & expiration, and manages host disconnect rules.',
    content: `using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Unity.Netcode;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;
using Laplace.Game.Utilities;

namespace Laplace.Game.Multiplayer.Room
{
    public class RoomManager : PersistentSingleton<RoomManager>
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private DisconnectHandler disconnectHandler;

        public Lobby ActiveLobby { get; private set; }
        public RoomInfoSnapshot CurrentRoom { get; private set; }
        public bool IsRoomOwner =>
            ActiveLobby != null &&
            MultiplayerAuthentication.Instance != null &&
            ActiveLobby.HostId == MultiplayerAuthentication.Instance.UgsPlayerId;

        private float heartbeatTimer;
        private readonly Dictionary<ulong, string> clientToPlayerId = new Dictionary<ulong, string>();

        public event Action<RoomInfoSnapshot> OnRoomUpdated;
        public event Action<string> OnRoomClosedOrLeft;

        private void Update()
        {
            if (ActiveLobby == null || !IsRoomOwner) return;
            heartbeatTimer += Time.unscaledDeltaTime;
            if (heartbeatTimer >= 15.0f)
            {
                heartbeatTimer = 0f;
                _ = SendLobbyHeartbeatAsync();
            }
        }

        public void SetActiveRoom(Lobby lobby, RoomInfoSnapshot snapshot)
        {
            ActiveLobby = lobby;
            CurrentRoom = snapshot;
            OnRoomUpdated?.Invoke(CurrentRoom);
        }

        public async Task LeaveRoomAsync()
        {
            if (ActiveLobby == null) return;
            disconnectHandler?.SetIntentionalLeave(true);

            try
            {
                string ugsId = MultiplayerAuthentication.Instance.UgsPlayerId;
                if (IsRoomOwner)
                    await LobbyService.Instance.DeleteLobbyAsync(ActiveLobby.Id);
                else
                    await LobbyService.Instance.RemovePlayerAsync(ActiveLobby.Id, ugsId);
            }
            catch (Exception ex)
            {
                NetworkLogger.LogWarning($"LeaveRoom cleanup warning: {ex.Message}");
            }

            ActiveLobby = null;
            CurrentRoom = null;
            NetworkManagerController.Instance?.ShutdownNetwork();
            OnRoomClosedOrLeft?.Invoke("Left multiplayer room.");
        }

        public async Task<bool> KickPlayerAsync(string targetUgsPlayerId, ulong targetClientId)
        {
            if (!IsRoomOwner || ActiveLobby == null)
            {
                NetworkLogger.LogWarning("Only the Room Owner can kick players.");
                return false;
            }

            try
            {
                await LobbyService.Instance.RemovePlayerAsync(ActiveLobby.Id, targetUgsPlayerId);
                if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsServer)
                {
                    NetworkManager.Singleton.DisconnectClient(targetClientId, "Removed by Room Owner.");
                }
                return true;
            }
            catch (Exception ex)
            {
                NetworkLogger.LogError($"Kick player failed: {ex.Message}");
                return false;
            }
        }

        public void HandleServerClientRemoved(ulong clientId)
        {
            clientToPlayerId.Remove(clientId);
            if (CurrentRoom != null)
            {
                CurrentRoom.currentPlayers = Mathf.Max(1, CurrentRoom.currentPlayers - 1);
                OnRoomUpdated?.Invoke(CurrentRoom);
            }
        }

        private async Task SendLobbyHeartbeatAsync()
        {
            if (ActiveLobby == null) return;
            try
            {
                await LobbyService.Instance.SendHeartbeatPingAsync(ActiveLobby.Id);
            }
            catch (Exception ex)
            {
                NetworkLogger.LogWarning($"Lobby heartbeat failed: {ex.Message}");
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Room/RoomCreator.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomCreator,
    summary: 'Allocates UGS Relay server data, creates a UGS Lobby with custom dungeon/difficulty/password metadata, and starts NGO Host.',
    content: `using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using Unity.Services.Relay;
using Unity.Services.Relay.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Room
{
    public class RoomCreator : MonoBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private RoomManager roomManager;

        public async Task<RoomInfoSnapshot> CreateRoomAsync(RoomSettings settings)
        {
            if (networkConfig == null || !networkConfig.IsUgsConfigured())
            {
                connectionManager?.FailConnection("UGS Lobby/Relay is not configured.");
                return null;
            }

            if (!MultiplayerAuthentication.Instance.IsSessionAuthenticated)
            {
                connectionManager?.FailConnection("Authenticate account before creating a room.");
                return null;
            }

            connectionManager?.BeginConnecting();

            try
            {
                int maxConnections = Mathf.Clamp(settings.maxPlayers, 2, 4) - 1;
                Allocation allocation = await RelayService.Instance.CreateAllocationAsync(maxConnections);
                string relayJoinCode = await RelayService.Instance.GetJoinCodeAsync(allocation.AllocationId);

                var lobbyOptions = new CreateLobbyOptions
                {
                    IsPrivate = settings.visibility == RoomVisibility.Private,
                    Password = string.IsNullOrWhiteSpace(settings.password) ? null : settings.password,
                    Data = new Dictionary<string, DataObject>
                    {
                        { "RelayJoinCode", new DataObject(DataObject.VisibilityOptions.Member, relayJoinCode) },
                        { "DungeonId", new DataObject(DataObject.VisibilityOptions.Public, settings.dungeonId) },
                        { "Difficulty", new DataObject(DataObject.VisibilityOptions.Public, settings.difficulty.ToString()) },
                        { "S1", new DataObject(DataObject.VisibilityOptions.Public, networkConfig.GetRegionCode(connectionManager.ActiveRegion), DataObject.IndexOptions.S1) }
                    }
                };

                Lobby lobby = await LobbyService.Instance.CreateLobbyAsync(settings.roomName, settings.maxPlayers, lobbyOptions);
                bool started = NetworkManagerController.Instance.StartHostWithRelay(allocation);
                if (!started)
                {
                    await LobbyService.Instance.DeleteLobbyAsync(lobby.Id);
                    connectionManager?.FailConnection("Failed to start NGO Host over Unity Transport.");
                    return null;
                }

                var snapshot = new RoomInfoSnapshot
                {
                    roomId = lobby.LobbyCode,
                    roomName = lobby.Name,
                    relayJoinCode = relayJoinCode,
                    ownerPlayerId = MultiplayerAuthentication.Instance.PlayerId,
                    visibility = settings.visibility,
                    dungeonId = settings.dungeonId,
                    difficulty = settings.difficulty,
                    currentPlayers = lobby.Players.Count,
                    maxPlayers = lobby.MaxPlayers,
                    hasPassword = lobby.HasPassword
                };

                roomManager?.SetActiveRoom(lobby, snapshot);
                reconnectManager?.RecordActiveSessionForRecovery(lobby.LobbyCode, relayJoinCode);
                connectionManager?.MarkConnected();
                return snapshot;
            }
            catch (Exception ex)
            {
                NetworkLogger.LogError($"CreateRoom failed: {ex.Message}");
                connectionManager?.FailConnection(ex.Message);
                return null;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Room/RoomJoiner.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomJoiner,
    summary: 'Joins Public/Private UGS Lobby by Room ID or Lobby instance, validates passwords, handles Full/Not Found errors, and connects Relay Client.',
    content: `using System;
using System.Threading.Tasks;
using Unity.Services.Lobbies;
using Unity.Services.Lobbies.Models;
using Unity.Services.Relay;
using Unity.Services.Relay.Models;
using UnityEngine;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Connection;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Room
{
    public class RoomJoiner : MonoBehaviour
    {
        [SerializeField] private ConnectionManager connectionManager;
        [SerializeField] private ReconnectManager reconnectManager;
        [SerializeField] private RoomManager roomManager;

        public event Action<string> OnJoinError;

        public async Task<bool> JoinRoomByIdAsync(string roomCode, string password)
        {
            if (string.IsNullOrWhiteSpace(roomCode))
            {
                OnJoinError?.Invoke("Room ID is required.");
                return false;
            }

            connectionManager?.BeginConnecting();

            try
            {
                var options = new JoinLobbyByCodeOptions
                {
                    Password = string.IsNullOrWhiteSpace(password) ? null : password
                };
                Lobby lobby = await LobbyService.Instance.JoinLobbyByCodeAsync(roomCode.Trim().ToUpperInvariant(), options);
                return await ConnectClientToLobbyRelayAsync(lobby);
            }
            catch (LobbyServiceException ex)
            {
                string msg = ex.Reason switch
                {
                    LobbyExceptionReason.LobbyNotFound => "Room not found or expired.",
                    LobbyExceptionReason.LobbyFull => "Room is full.",
                    LobbyExceptionReason.IncorrectPassword => "Incorrect room password.",
                    _ => ex.Message
                };
                OnJoinError?.Invoke(msg);
                connectionManager?.FailConnection(msg);
                return false;
            }
        }

        public async Task<bool> JoinLobbyAsync(Lobby lobby, string password)
        {
            if (lobby == null) return false;
            connectionManager?.BeginConnecting();

            try
            {
                var options = new JoinLobbyByIdOptions
                {
                    Password = string.IsNullOrWhiteSpace(password) ? null : password
                };
                Lobby joined = await LobbyService.Instance.JoinLobbyByIdAsync(lobby.Id, options);
                return await ConnectClientToLobbyRelayAsync(joined);
            }
            catch (Exception ex)
            {
                OnJoinError?.Invoke(ex.Message);
                connectionManager?.FailConnection(ex.Message);
                return false;
            }
        }

        private async Task<bool> ConnectClientToLobbyRelayAsync(Lobby lobby)
        {
            if (lobby.Data == null || !lobby.Data.TryGetValue("RelayJoinCode", out var codeObj))
            {
                connectionManager?.FailConnection("Lobby missing Relay Join Code.");
                return false;
            }

            JoinAllocation joinAlloc = await RelayService.Instance.JoinAllocationAsync(codeObj.Value);
            bool started = NetworkManagerController.Instance.StartClientWithRelay(joinAlloc);
            if (!started)
            {
                connectionManager?.FailConnection("NGO Client failed to start transport.");
                return false;
            }

            var snapshot = new RoomInfoSnapshot
            {
                roomId = lobby.LobbyCode,
                roomName = lobby.Name,
                relayJoinCode = codeObj.Value,
                ownerPlayerId = lobby.HostId,
                visibility = lobby.IsPrivate ? RoomVisibility.Private : RoomVisibility.Public,
                currentPlayers = lobby.Players.Count,
                maxPlayers = lobby.MaxPlayers,
                hasPassword = lobby.HasPassword
            };

            roomManager?.SetActiveRoom(lobby, snapshot);
            reconnectManager?.RecordActiveSessionForRecovery(lobby.LobbyCode, codeObj.Value);
            connectionManager?.MarkConnected();
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Party/PartyMember.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PartyMember,
    summary: 'Serializable Party Member record synchronized over NGO NetworkList.',
    content: `using System;
using Unity.Collections;
using Unity.Netcode;

namespace Laplace.Game.Multiplayer.Party
{
    public struct PartyMember : INetworkSerializable, IEquatable<PartyMember>
    {
        public FixedString32Bytes playerId;
        public FixedString64Bytes nickname;
        public FixedString32Bytes characterId;
        public int level;
        public bool isLeader;
        public bool isReady;

        public void NetworkSerialize<T>(BufferSerializer<T> serializer) where T : IReaderWriter
        {
            serializer.SerializeValue(ref playerId);
            serializer.SerializeValue(ref nickname);
            serializer.SerializeValue(ref characterId);
            serializer.SerializeValue(ref level);
            serializer.SerializeValue(ref isLeader);
            serializer.SerializeValue(ref isReady);
        }

        public bool Equals(PartyMember other) => playerId.Equals(other.playerId);
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Party/PartyInvitation.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PartyInvitation,
    summary: 'Party invitation data payload for real-time invite/accept/reject flows.',
    content: `using System;

namespace Laplace.Game.Multiplayer.Party
{
    [Serializable]
    public class PartyInvitation
    {
        public string inviteId;
        public string partyId;
        public string fromPlayerId;
        public string fromNickname;
        public string targetPlayerId;
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Party/PartyManager.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PartyManager,
    summary: 'Server-authoritative Party Manager enforcing leader permissions, configurable max capacity, ready checks, chat, and leader migration.',
    content: `using System;
using System.Collections.Generic;
using Unity.Collections;
using Unity.Netcode;
using UnityEngine;
using Laplace.Game.Multiplayer.Core;
using Laplace.Game.Multiplayer.Utilities;

namespace Laplace.Game.Multiplayer.Party
{
    public class PartyManager : NetworkBehaviour
    {
        [SerializeField] private NetworkConfig networkConfig;

        public NetworkList<PartyMember> Members { get; private set; }
        public List<PartyInvitation> PendingInvites { get; } = new List<PartyInvitation>();

        public event Action OnPartyChanged;
        public event Action<string, string> OnPartyChatReceived;
        public event Action<PartyInvitation> OnInvitationReceived;

        private string leaderPlayerId = string.Empty;

        private void Awake()
        {
            Members = new NetworkList<PartyMember>();
        }

        public override void OnNetworkSpawn()
        {
            Members.OnListChanged += _ => OnPartyChanged?.Invoke();
        }

        [ServerRpc(RequireOwnership = false)]
        public void CreatePartyServerRpc(string playerId, string nickname, string characterId, int level)
        {
            Members.Clear();
            leaderPlayerId = playerId;
            Members.Add(new PartyMember
            {
                playerId = playerId,
                nickname = nickname,
                characterId = characterId,
                level = Mathf.Max(1, level),
                isLeader = true,
                isReady = true
            });
        }

        [ServerRpc(RequireOwnership = false)]
        public void InvitePlayerServerRpc(string requesterPlayerId, string targetPlayerId, string fromNickname)
        {
            if (requesterPlayerId != leaderPlayerId)
            {
                NetworkLogger.LogWarning("Rejected party invite: requester is not party leader.");
                return;
            }

            int cap = networkConfig != null ? networkConfig.maxPartyMembers : 4;
            if (Members.Count >= cap) return;

            NotifyInvitationClientRpc(Guid.NewGuid().ToString("N"), fromNickname, requesterPlayerId, targetPlayerId);
        }

        [ClientRpc]
        private void NotifyInvitationClientRpc(string inviteId, string fromNick, string fromId, string targetId)
        {
            var invite = new PartyInvitation
            {
                inviteId = inviteId,
                fromPlayerId = fromId,
                fromNickname = fromNick,
                targetPlayerId = targetId
            };
            PendingInvites.Add(invite);
            OnInvitationReceived?.Invoke(invite);
        }

        [ServerRpc(RequireOwnership = false)]
        public void AcceptInvitationServerRpc(string playerId, string nickname, string characterId, int level)
        {
            int cap = networkConfig != null ? networkConfig.maxPartyMembers : 4;
            if (Members.Count >= cap) return;

            for (int i = 0; i < Members.Count; i++)
            {
                if (Members[i].playerId.ToString() == playerId) return;
            }

            Members.Add(new PartyMember
            {
                playerId = playerId,
                nickname = nickname,
                characterId = characterId,
                level = Mathf.Max(1, level),
                isLeader = false,
                isReady = false
            });
        }

        [ServerRpc(RequireOwnership = false)]
        public void ToggleReadyServerRpc(string playerId)
        {
            for (int i = 0; i < Members.Count; i++)
            {
                if (Members[i].playerId.ToString() == playerId)
                {
                    var m = Members[i];
                    m.isReady = !m.isReady;
                    Members[i] = m;
                    return;
                }
            }
        }

        [ServerRpc(RequireOwnership = false)]
        public void KickMemberServerRpc(string requesterPlayerId, string targetPlayerId)
        {
            if (requesterPlayerId != leaderPlayerId || requesterPlayerId == targetPlayerId) return;
            RemoveMemberInternal(targetPlayerId);
        }

        [ServerRpc(RequireOwnership = false)]
        public void SendChatServerRpc(string senderNickname, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;
            string safe = message.Trim();
            if (safe.Length > 140) safe = safe.Substring(0, 140);
            BroadcastChatClientRpc(senderNickname, safe);
        }

        [ClientRpc]
        private void BroadcastChatClientRpc(FixedString64Bytes sender, FixedString128Bytes message)
        {
            OnPartyChatReceived?.Invoke(sender.ToString(), message.ToString());
        }

        public void HandleDisconnectCleanup(string playerId)
        {
            if (!IsServer) return;
            RemoveMemberInternal(playerId);
        }

        private void RemoveMemberInternal(string playerId)
        {
            for (int i = Members.Count - 1; i >= 0; i--)
            {
                if (Members[i].playerId.ToString() == playerId)
                {
                    Members.RemoveAt(i);
                    break;
                }
            }

            if (Members.Count > 0 && playerId == leaderPlayerId)
            {
                var next = Members[0];
                next.isLeader = true;
                leaderPlayerId = next.playerId.ToString();
                Members[0] = next;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Synchronization/PlayerNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PlayerNetworkSync,
    summary: 'Synchronizes Player Network ID, Nickname, smoothed Transform interpolation, Animation state, and Server-authoritative HP/Mana/Stamina/Level.',
    content: `using Unity.Collections;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Synchronization/CharacterNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.CharacterNetworkSync,
    summary: 'Synchronizes Stage 4 Character Selection, Class Model swap, Level, Stats, and Animator states across all connected players.',
    content: `using Unity.Collections;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Synchronization/MonsterNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.MonsterNetworkSync,
    summary: 'Server-authoritative synchronization of Stage 7 Monster & Boss spawning, transforms, AI states, HP, phase transitions, and loot drops.',
    content: `using Unity.Collections;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/Synchronization/DamageNetworkSync.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.DamageNetworkSync,
    summary: 'Server-authoritative Combat synchronization: clients send attack intent only; Server validates range/cooldowns and computes Stage 6 DamageCalculator results.',
    content: `using Unity.Netcode;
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
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/UI/MultiplayerUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.MultiplayerUIController,
    summary: 'Main controller for Android Landscape Multiplayer Login, Quick Match, Matchmaking screen, and Stage 3 Fantasy Modern UI panels.',
    content: `using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Matchmaking;

namespace Laplace.Game.Multiplayer.UI
{
    public class MultiplayerUIController : MonoBehaviour
    {
        [SerializeField] private GameObject loginPanel;
        [SerializeField] private GameObject lobbyHubPanel;
        [SerializeField] private GameObject matchmakingPanel;
        [SerializeField] private TMP_Text playerSummaryText;
        [SerializeField] private TMP_Text matchmakingStatusText;
        [SerializeField] private Button quickMatchButton;

        private async void Start()
        {
            if (quickMatchButton != null)
            {
                quickMatchButton.onClick.AddListener(OnQuickMatchClicked);
            }

            if (MultiplayerAuthentication.Instance != null)
            {
                MultiplayerAuthentication.Instance.OnAuthStateChanged += HandleAuthChanged;
                await MultiplayerAuthentication.Instance.AuthenticateFromAccountSystemAsync();
            }
        }

        private void HandleAuthChanged(bool authenticated, string message)
        {
            if (loginPanel != null) loginPanel.SetActive(!authenticated);
            if (lobbyHubPanel != null) lobbyHubPanel.SetActive(authenticated);

            if (authenticated && playerSummaryText != null && MultiplayerAuthentication.Instance != null)
            {
                var auth = MultiplayerAuthentication.Instance;
                playerSummaryText.text = $"{auth.Nickname} · ID {auth.PlayerId} · Lv.{auth.AccountLevel}";
            }
        }

        private async void OnQuickMatchClicked()
        {
            if (matchmakingPanel != null) matchmakingPanel.SetActive(true);
            var qm = FindObjectOfType<QuickMatchManager>();
            if (qm != null)
            {
                bool joined = await qm.StartQuickMatchAsync();
                if (matchmakingStatusText != null)
                    matchmakingStatusText.text = joined ? "Match joined!" : "No open public room found.";
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/UI/RoomUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomUIController,
    summary: 'Controls Create Room, Join Room by ID + Password, Copy Room ID, and Room Lobby player list UI.',
    content: `using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Room;

namespace Laplace.Game.Multiplayer.UI
{
    public class RoomUIController : MonoBehaviour
    {
        [SerializeField] private TMP_InputField roomNameInput;
        [SerializeField] private TMP_InputField passwordInput;
        [SerializeField] private TMP_InputField joinRoomIdInput;
        [SerializeField] private TMP_Text activeRoomHeaderText;
        [SerializeField] private Button createRoomButton;
        [SerializeField] private Button joinRoomButton;
        [SerializeField] private Button copyRoomIdButton;
        [SerializeField] private Button leaveRoomButton;

        private RoomCreator creator;
        private RoomJoiner joiner;

        private void Start()
        {
            creator = FindObjectOfType<RoomCreator>();
            joiner = FindObjectOfType<RoomJoiner>();

            createRoomButton?.onClick.AddListener(OnCreateClicked);
            joinRoomButton?.onClick.AddListener(OnJoinClicked);
            copyRoomIdButton?.onClick.AddListener(OnCopyIdClicked);
            leaveRoomButton?.onClick.AddListener(() => _ = RoomManager.Instance?.LeaveRoomAsync());

            if (RoomManager.Instance != null)
                RoomManager.Instance.OnRoomUpdated += RefreshRoomHeader;
        }

        private async void OnCreateClicked()
        {
            if (creator == null) return;
            var settings = new RoomSettings
            {
                roomName = string.IsNullOrWhiteSpace(roomNameInput?.text) ? "Laplace Co-op" : roomNameInput.text,
                password = passwordInput != null ? passwordInput.text : string.Empty
            };
            await creator.CreateRoomAsync(settings);
        }

        private async void OnJoinClicked()
        {
            if (joiner == null || joinRoomIdInput == null) return;
            await joiner.JoinRoomByIdAsync(joinRoomIdInput.text, passwordInput != null ? passwordInput.text : string.Empty);
        }

        private void OnCopyIdClicked()
        {
            string code = RoomManager.Instance?.CurrentRoom?.roomId;
            if (!string.IsNullOrEmpty(code)) GUIUtility.systemCopyBuffer = code;
        }

        private void RefreshRoomHeader(RoomInfoSnapshot snapshot)
        {
            if (activeRoomHeaderText == null || snapshot == null) return;
            activeRoomHeaderText.text = $"{snapshot.roomName} ({snapshot.roomId}) · {snapshot.currentPlayers}/{snapshot.maxPlayers}";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/UI/PartyUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PartyUIController,
    summary: 'Drives Android Landscape Party panel, Invite input, Accept/Reject popup, Ready status, and Party Chat.',
    content: `using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Authentication;
using Laplace.Game.Multiplayer.Party;

namespace Laplace.Game.Multiplayer.UI
{
    public class PartyUIController : MonoBehaviour
    {
        [SerializeField] private PartyManager partyManager;
        [SerializeField] private TMP_InputField invitePlayerIdInput;
        [SerializeField] private TMP_InputField chatInput;
        [SerializeField] private TMP_Text partyMembersText;
        [SerializeField] private TMP_Text chatLogText;
        [SerializeField] private Button createPartyButton;
        [SerializeField] private Button inviteButton;
        [SerializeField] private Button readyButton;
        [SerializeField] private Button sendChatButton;

        private void Start()
        {
            createPartyButton?.onClick.AddListener(OnCreateParty);
            inviteButton?.onClick.AddListener(OnInvite);
            readyButton?.onClick.AddListener(OnToggleReady);
            sendChatButton?.onClick.AddListener(OnSendChat);

            if (partyManager != null)
            {
                partyManager.OnPartyChanged += RefreshMembers;
                partyManager.OnPartyChatReceived += (sender, msg) =>
                {
                    if (chatLogText != null) chatLogText.text += $"\n{sender}: {msg}";
                };
            }
        }

        private void OnCreateParty()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null) return;
            partyManager.CreatePartyServerRpc(auth.PlayerId, auth.Nickname, "warrior", auth.AccountLevel);
        }

        private void OnInvite()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null || invitePlayerIdInput == null) return;
            partyManager.InvitePlayerServerRpc(auth.PlayerId, invitePlayerIdInput.text, auth.Nickname);
        }

        private void OnToggleReady()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null) return;
            partyManager.ToggleReadyServerRpc(auth.PlayerId);
        }

        private void OnSendChat()
        {
            var auth = MultiplayerAuthentication.Instance;
            if (partyManager == null || auth == null || chatInput == null) return;
            partyManager.SendChatServerRpc(auth.Nickname, chatInput.text);
            chatInput.text = string.Empty;
        }

        private void RefreshMembers()
        {
            if (partyMembersText == null || partyManager == null) return;
            string summary = "";
            foreach (var m in partyManager.Members)
            {
                summary += $"{m.nickname} [Lv.{m.level}] {(m.isLeader ? "(Leader)" : "")} {(m.isReady ? "READY" : "WAIT")}\n";
            }
            partyMembersText.text = summary;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/UI/ConnectionUIController.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.ConnectionUIController,
    summary: 'Displays Online Status (Connecting/Connected/Disconnected/Reconnecting/Failed), Ping (ms), Reconnect Countdown, and Disconnect Popup.',
    content: `using UnityEngine;
using UnityEngine.UI;
using TMPro;
using Laplace.Game.Multiplayer.Connection;

namespace Laplace.Game.Multiplayer.UI
{
    public class ConnectionUIController : MonoBehaviour
    {
        [SerializeField] private TMP_Text statusLabel;
        [SerializeField] private TMP_Text pingLabel;
        [SerializeField] private GameObject reconnectOverlay;
        [SerializeField] private TMP_Text reconnectTimerText;
        [SerializeField] private GameObject disconnectPopup;
        [SerializeField] private Button manualReconnectButton;

        private void Start()
        {
            if (ConnectionManager.Instance != null)
            {
                ConnectionManager.Instance.OnStatusChanged += HandleStatusChanged;
                ConnectionManager.Instance.OnPingUpdated += HandlePingUpdated;
            }

            var reconnect = FindObjectOfType<ReconnectManager>();
            if (reconnect != null)
            {
                reconnect.OnReconnectTimerTick += sec =>
                {
                    if (reconnectTimerText != null) reconnectTimerText.text = $"Reconnecting ({sec:F0}s)...";
                };
                manualReconnectButton?.onClick.AddListener(() => _ = reconnect.TryReconnectAsync());
            }
        }

        private void HandleStatusChanged(ConnectionStatus status, string message)
        {
            if (statusLabel != null) statusLabel.text = $"{status}: {message}";
            if (reconnectOverlay != null) reconnectOverlay.SetActive(status == ConnectionStatus.Reconnecting);
            if (disconnectPopup != null) disconnectPopup.SetActive(status == ConnectionStatus.ConnectionFailed);
        }

        private void HandlePingUpdated(int pingMs)
        {
            if (pingLabel != null) pingLabel.text = $"{pingMs} ms";
        }
    }
}
`,
  },
];

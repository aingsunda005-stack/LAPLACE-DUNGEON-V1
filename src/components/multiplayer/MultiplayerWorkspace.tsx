import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  LogOut,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Swords,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { auth } from '../../firebase';
import { fetchLatestProfile, PlayerProfileRecord } from '../../services/accountService';
import { RPG_CHARACTER_CLASSES, RpgClassId } from '../../utils/characterSystemLogic';
import {
  AuthoritativeDamageBroadcast,
  ConnectionLifecycleState,
  DungeonDifficulty,
  evaluateUgsReadiness,
  HostMigrationPolicy,
  MultiplayerDungeonId,
  MultiplayerRpgClassId,
  NetAttackKind,
  NetworkLootDropSnapshot,
  NetworkMonsterSnapshot,
  NetworkPlayerState,
  PartyInvitationItem,
  PartySnapshot,
  RoomSummary,
  SERVER_REGIONS,
  ServerRegionId,
  UgsServiceConfigInput,
} from '../../utils/multiplayerLogic';
import { ARENA_RADIUS } from '../combatSystem/CombatArenaViewport';
import {
  MultiplayerArenaViewport,
  MultiplayerDamagePopup,
  MultiplayerVfxEvent,
  MultiplayerViewportProjection,
} from './MultiplayerArenaViewport';

interface MultiplayerWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onSelectRpgClass: (classId: RpgClassId) => Promise<void> | void;
  onInspectScript: (scriptPath: string) => void;
  onOpenAccountTab: () => void;
}

type ConsoleTab = 'room' | 'party' | 'dual_client' | 'ugs_netcode';

const STAGE8_SCRIPT_LINKS = [
  { path: 'Assets/Scripts/Multiplayer/Core/NetworkBootstrap.cs', label: 'NetworkBootstrap.cs' },
  { path: 'Assets/Scripts/Multiplayer/Core/NetworkManagerController.cs', label: 'NetworkManagerController.cs' },
  { path: 'Assets/Scripts/Multiplayer/Core/NetworkConfig.cs', label: 'NetworkConfig.cs' },
  { path: 'Assets/Scripts/Multiplayer/Connection/ConnectionManager.cs', label: 'ConnectionManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Connection/ConnectionHandler.cs', label: 'ConnectionHandler.cs' },
  { path: 'Assets/Scripts/Multiplayer/Connection/ReconnectManager.cs', label: 'ReconnectManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Connection/DisconnectHandler.cs', label: 'DisconnectHandler.cs' },
  { path: 'Assets/Scripts/Multiplayer/Authentication/MultiplayerAuthentication.cs', label: 'MultiplayerAuthentication.cs' },
  { path: 'Assets/Scripts/Multiplayer/Authentication/SessionValidator.cs', label: 'SessionValidator.cs' },
  { path: 'Assets/Scripts/Multiplayer/Matchmaking/MatchmakingManager.cs', label: 'MatchmakingManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Matchmaking/QuickMatchManager.cs', label: 'QuickMatchManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Room/RoomManager.cs', label: 'RoomManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Room/RoomCreator.cs', label: 'RoomCreator.cs' },
  { path: 'Assets/Scripts/Multiplayer/Room/RoomJoiner.cs', label: 'RoomJoiner.cs' },
  { path: 'Assets/Scripts/Multiplayer/Party/PartyManager.cs', label: 'PartyManager.cs' },
  { path: 'Assets/Scripts/Multiplayer/Synchronization/PlayerNetworkSync.cs', label: 'PlayerNetworkSync.cs' },
  { path: 'Assets/Scripts/Multiplayer/Synchronization/CharacterNetworkSync.cs', label: 'CharacterNetworkSync.cs' },
  { path: 'Assets/Scripts/Multiplayer/Synchronization/MonsterNetworkSync.cs', label: 'MonsterNetworkSync.cs' },
  { path: 'Assets/Scripts/Multiplayer/Synchronization/DamageNetworkSync.cs', label: 'DamageNetworkSync.cs' },
  { path: 'Assets/Scripts/Multiplayer/Utilities/NetworkValidator.cs', label: 'NetworkValidator.cs' },
  { path: 'UGSSetupGuide.md', label: 'UGSSetupGuide.md' },
  { path: 'MultiplayerTestingGuide.md', label: 'MultiplayerTestingGuide.md' },
];

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/multiplayer`;
}

export function MultiplayerWorkspace({
  selectedRpgClassId,
  onSelectRpgClass,
  onInspectScript,
  onOpenAccountTab,
}: MultiplayerWorkspaceProps) {
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('room');
  const [accountProfile, setAccountProfile] = useState<PlayerProfileRecord | null>(null);

  // Client A Login identity (syncs automatically with Stage 2 Firebase profile when signed in)
  const [playerIdA, setPlayerIdA] = useState('1000018842');
  const [nicknameA, setNicknameA] = useState('AetherVanguard');
  const [levelA, setLevelA] = useState(14);
  const [region, setRegion] = useState<ServerRegionId>('ap-southeast');

  // Client A Connection State
  const [connStatus, setConnStatus] = useState<ConnectionLifecycleState>('Disconnected');
  const [pingMs, setPingMs] = useState(0);
  const [sessionTokenA, setSessionTokenA] = useState('');
  const [reconnectSecondsLeft, setReconnectSecondsLeft] = useState(0);
  const [statusNotice, setStatusNotice] = useState(
    'Connect to the Authoritative Multiplayer Server or sign in via Account System first.'
  );

  // Room & Matchmaking State
  const [roomNameInput, setRoomNameInput] = useState('Sunken Sanctum Co-op');
  const [roomPasswordInput, setRoomPasswordInput] = useState('');
  const [roomVisibility, setRoomVisibility] = useState<'Public' | 'Private'>('Public');
  const [roomMaxPlayers, setRoomMaxPlayers] = useState(4);
  const [roomDungeon, setRoomDungeon] = useState<MultiplayerDungeonId>('sunken_sanctum');
  const [roomDifficulty, setRoomDifficulty] = useState<DungeonDifficulty>('Normal');
  const [hostMigrationPolicy, setHostMigrationPolicy] =
    useState<HostMigrationPolicy>('MigrateToOldestClient');
  const [joinRoomIdInput, setJoinRoomIdInput] = useState('');
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<RoomSummary | null>(null);
  const [copiedRoomId, setCopiedRoomId] = useState(false);

  // Party State
  const [partyMaxMembers, setPartyMaxMembers] = useState(4);
  const [partyState, setPartyState] = useState<PartySnapshot | null>(null);
  const [inviteTargetInput, setInviteTargetInput] = useState('');
  const [pendingInvitesA, setPendingInvitesA] = useState<PartyInvitationItem[]>([]);
  const [chatInputA, setChatInputA] = useState('');

  // Synced Arena State
  const [playersUi, setPlayersUi] = useState<NetworkPlayerState[]>([]);
  const [monstersUi, setMonstersUi] = useState<NetworkMonsterSnapshot[]>([]);
  const [lootDropsUi, setLootDropsUi] = useState<NetworkLootDropSnapshot[]>([]);
  const [combatLog, setCombatLog] = useState<AuthoritativeDamageBroadcast[]>([]);
  const [networkLogs, setNetworkLogs] = useState<string[]>([]);
  const [vfxEvent, setVfxEvent] = useState<MultiplayerVfxEvent | null>(null);
  const [projection, setProjection] = useState<MultiplayerViewportProjection>({
    entities: [],
    popups: [],
  });

  // Client B (Live Dual-Client WebSocket Tester)
  const [clientBConn, setClientBConn] = useState<ConnectionLifecycleState>('Disconnected');
  const [clientBPlayerId] = useState('1000029915');
  const [clientBNickname, setClientBNickname] = useState('KaelenArcane');
  const [clientBClass, setClientBClass] = useState<MultiplayerRpgClassId>('mage');
  const [clientBInvites, setClientBInvites] = useState<PartyInvitationItem[]>([]);
  const [clientBRoomId, setClientBRoomId] = useState<string | null>(null);
  const [clientBSessionToken, setClientBSessionToken] = useState('');

  // UGS Readiness Config Inspector (honest external service verification)
  const [ugsConfig, setUgsConfig] = useState<UgsServiceConfigInput>({
    projectId: '',
    environmentName: 'production',
    relayEnabled: false,
    lobbyEnabled: false,
    dedicatedServerEndpoint: '',
  });
  const [serverUgsBanner, setServerUgsBanner] = useState<string>(
    'Checking server UGS configuration...'
  );

  const ugsReadiness = useMemo(() => evaluateUgsReadiness(ugsConfig), [ugsConfig]);

  // Refs for 60fps Three.js loop & WS handlers
  const wsARef = useRef<WebSocket | null>(null);
  const wsBRef = useRef<WebSocket | null>(null);
  const playersRef = useRef<NetworkPlayerState[]>([]);
  const monstersRef = useRef<NetworkMonsterSnapshot[]>([]);
  const lootDropsRef = useRef<NetworkLootDropSnapshot[]>([]);
  const damagePopupsRef = useRef<MultiplayerDamagePopup[]>([]);
  const localPoseRef = useRef({ x: -2.2, z: -4.2, yaw: 0, animState: 'Idle' });
  const keyStateRef = useRef({ up: false, down: false, left: false, right: false });
  const tokenCounterRef = useRef(1);
  const pingSentAtRef = useRef(0);
  const intentionalDropARef = useRef(false);
  const sessionTokenARef = useRef('');
  sessionTokenARef.current = sessionTokenA;
  const activeRoomRef = useRef<RoomSummary | null>(null);
  activeRoomRef.current = activeRoom;

  const appendLog = useCallback((line: string) => {
    const stamp = new Date().toLocaleTimeString([], { hour12: false });
    setNetworkLogs((prev) => [`${stamp} ${line}`, ...prev].slice(0, 32));
  }, []);

  const triggerVfx = useCallback(
    (x: number, y: number, z: number, colorHex: string, kind: MultiplayerVfxEvent['kind']) => {
      tokenCounterRef.current += 1;
      setVfxEvent({ token: tokenCounterRef.current, x, y, z, colorHex, kind });
    },
    []
  );

  const pushPopup = useCallback(
    (worldX: number, worldY: number, worldZ: number, text: string, isCritical = false, isRejected = false) => {
      tokenCounterRef.current += 1;
      damagePopupsRef.current = [
        ...damagePopupsRef.current.slice(-14),
        { id: tokenCounterRef.current, text, isCritical, isRejected, worldX, worldY, worldZ, age: 0 },
      ];
    },
    []
  );

  // Load Firebase Stage 2 Profile & check `/api/multiplayer/status`
  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      fetchLatestProfile(user.uid)
        .then((prof) => {
          if (prof) {
            setAccountProfile(prof);
            setPlayerIdA(prof.playerId);
            setNicknameA(prof.nickname);
            setLevelA(prof.accountLevel);
          }
        })
        .catch(() => {});
    }

    fetch('/api/multiplayer/status')
      .then((r) => r.json())
      .then((data) => {
        if (data?.ugsReadiness?.summary) {
          setServerUgsBanner(data.ugsReadiness.summary);
        }
      })
      .catch(() => {
        setServerUgsBanner('Authoritative WebSocket server unreachable.');
      });
  }, []);

  const sendA = useCallback((payload: unknown) => {
    const ws = wsARef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const sendB = useCallback((payload: unknown) => {
    const ws = wsBRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const handleServerMessageA = useCallback(
    (raw: string) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type ?? '');
      if (type === 'pong') {
        const rtt = Math.max(2, Date.now() - Number(msg.clientTimeMs ?? pingSentAtRef.current));
        setPingMs(rtt);
        return;
      }

      if (type === 'auth:ok') {
        setConnStatus('Connected');
        setSessionTokenA(String(msg.sessionToken ?? ''));
        setReconnectSecondsLeft(0);
        setPendingInvitesA((msg.pendingInvites as PartyInvitationItem[]) ?? []);
        setStatusNotice(`Connected & authenticated as ${nicknameA} (${playerIdA}).`);
        appendLog(`[Client A] Authenticated session ready.`);
        sendA({ type: 'room:list', region });
        return;
      }

      if (type === 'auth:error') {
        setConnStatus('ConnectionFailed');
        setStatusNotice(String(msg.message ?? 'Authentication error.'));
        return;
      }

      if (type === 'reconnect:ok') {
        setConnStatus('Connected');
        setReconnectSecondsLeft(0);
        const roomData = msg.room as {
          summary: RoomSummary;
          players: NetworkPlayerState[];
          monsters: NetworkMonsterSnapshot[];
          lootDrops: NetworkLootDropSnapshot[];
        } | null;
        if (roomData) {
          setActiveRoom(roomData.summary);
          playersRef.current = roomData.players;
          monstersRef.current = roomData.monsters;
          lootDropsRef.current = roomData.lootDrops;
          setPlayersUi(roomData.players);
          setMonstersUi(roomData.monsters);
          setLootDropsUi(roomData.lootDrops);
          setStatusNotice(`Session & Room ${roomData.summary.roomId} recovered cleanly.`);
        } else {
          setStatusNotice('Session recovered (no active room).');
        }
        if (msg.party) setPartyState(msg.party as PartySnapshot);
        appendLog(`[Client A] Reconnect confirmed by server.`);
        return;
      }

      if (type === 'reconnect:failed') {
        setConnStatus('ConnectionFailed');
        setReconnectSecondsLeft(0);
        setActiveRoom(null);
        setStatusNotice(String(msg.message ?? 'Reconnect window expired.'));
        appendLog(`[Client A] Reconnect failed: ${String(msg.message ?? '')}`);
        return;
      }

      if (type === 'room:list_ok') {
        setPublicRooms((msg.rooms as RoomSummary[]) ?? []);
        return;
      }

      if (type === 'room:joined' || type === 'room:state') {
        const room = msg.room as {
          summary: RoomSummary;
          players: NetworkPlayerState[];
          monsters: NetworkMonsterSnapshot[];
          lootDrops: NetworkLootDropSnapshot[];
        };
        setActiveRoom(room.summary);
        playersRef.current = room.players;
        monstersRef.current = room.monsters;
        lootDropsRef.current = room.lootDrops;
        setPlayersUi(room.players);
        setMonstersUi(room.monsters);
        setLootDropsUi(room.lootDrops);

        const me = room.players.find((p) => p.playerId === playerIdA);
        if (me && type === 'room:joined') {
          localPoseRef.current = { x: me.x, z: me.z, yaw: me.yaw, animState: me.animState };
          setStatusNotice(`Joined room ${room.summary.roomName} (${room.summary.roomId}).`);
          appendLog(`[Client A] Joined Room ${room.summary.roomId}.`);
        } else if (msg.reason) {
          appendLog(`[Room ${room.summary.roomId}] Update: ${String(msg.reason)}`);
        }
        return;
      }

      if (type === 'room:left' || type === 'room:closed' || type === 'room:kicked') {
        setActiveRoom(null);
        playersRef.current = [];
        monstersRef.current = [];
        lootDropsRef.current = [];
        setPlayersUi([]);
        setMonstersUi([]);
        setLootDropsUi([]);
        setStatusNotice(String(msg.reason ?? msg.message ?? 'Exited multiplayer room.'));
        appendLog(`[Client A] ${String(msg.reason ?? msg.message ?? type)}`);
        sendA({ type: 'room:list', region });
        return;
      }

      if (type === 'room:error' || type === 'matchmaking:none_found' || type === 'party:error' || type === 'security:warning') {
        const text = String(msg.message ?? 'Request rejected by server.');
        setStatusNotice(text);
        appendLog(`[Server Notice] ${text}`);
        return;
      }

      if (type === 'room:sync_snapshot') {
        const nextPlayers = (msg.players as NetworkPlayerState[]) ?? [];
        const nextMonsters = (msg.monsters as NetworkMonsterSnapshot[]) ?? [];
        const nextDrops = (msg.lootDrops as NetworkLootDropSnapshot[]) ?? [];
        playersRef.current = nextPlayers;
        monstersRef.current = nextMonsters;
        lootDropsRef.current = nextDrops;
        setPlayersUi(nextPlayers);
        setMonstersUi(nextMonsters);
        setLootDropsUi(nextDrops);
        return;
      }

      if (type === 'combat:damage_event') {
        const evt = msg.event as AuthoritativeDamageBroadcast;
        setCombatLog((prev) => [evt, ...prev].slice(0, 14));
        if (Array.isArray(msg.monsters)) {
          monstersRef.current = msg.monsters as NetworkMonsterSnapshot[];
          setMonstersUi(monstersRef.current);
        }
        if (Array.isArray(msg.lootDrops)) {
          lootDropsRef.current = msg.lootDrops as NetworkLootDropSnapshot[];
          setLootDropsUi(lootDropsRef.current);
        }
        const targetMon = monstersRef.current.find((m) => m.instanceId === evt.targetMonsterId);
        if (targetMon) {
          if (evt.rejectedReason) {
            pushPopup(targetMon.x, 2.5, targetMon.z, evt.rejectedReason, false, true);
          } else {
            triggerVfx(
              targetMon.x,
              1.3,
              targetMon.z,
              evt.isCritical ? '#fbbf24' : '#38bdf8',
              evt.isCritical ? 'ultimate' : 'skill'
            );
            pushPopup(
              targetMon.x,
              2.5,
              targetMon.z,
              evt.guardBroken ? `BREAK ${evt.finalDamage}!` : evt.isCritical ? `${evt.finalDamage}!` : `${evt.finalDamage}`,
              evt.isCritical,
              false
            );
          }
        }
        return;
      }

      if (type === 'loot:claimed') {
        appendLog(
          `[Loot] ${String(msg.claimedByNickname)} claimed ${String(msg.itemName)} (+${Number(msg.gold)}G, +${Number(msg.exp)} EXP)`
        );
        return;
      }

      if (type === 'party:state') {
        setPartyState(msg.party as PartySnapshot);
        return;
      }

      if (type === 'party:invited') {
        const invite = msg.invite as PartyInvitationItem;
        setPendingInvitesA((prev) => [...prev.filter((i) => i.inviteId !== invite.inviteId), invite]);
        appendLog(`[Party] Invitation received from ${invite.fromNickname}.`);
        return;
      }

      if (type === 'party:left' || type === 'party:disbanded' || type === 'party:kicked') {
        setPartyState(null);
        appendLog(`[Party] ${type === 'party:kicked' ? String(msg.message) : 'Party closed/left.'}`);
      }
    },
    [appendLog, nicknameA, playerIdA, pushPopup, region, sendA, triggerVfx]
  );

  const connectClientA = useCallback(
    (reconnectOnly = false) => {
      if (wsARef.current) {
        intentionalDropARef.current = true;
        wsARef.current.close();
      }
      intentionalDropARef.current = false;
      setConnStatus(reconnectOnly ? 'Reconnecting' : 'Connecting');
      const ws = new WebSocket(getWsUrl());
      wsARef.current = ws;

      ws.onopen = () => {
        if (reconnectOnly && sessionTokenARef.current) {
          ws.send(JSON.stringify({ type: 'auth:reconnect', sessionToken: sessionTokenARef.current }));
        } else {
          ws.send(
            JSON.stringify({
              type: 'auth:login',
              playerId: playerIdA,
              nickname: nicknameA,
              avatarPresetId: accountProfile?.avatarPresetId ?? 'preset_sentinel',
              characterId: selectedRpgClassId,
              level: levelA,
              region,
              firebaseUid: accountProfile?.uid,
            })
          );
        }
      };

      ws.onmessage = (ev) => handleServerMessageA(String(ev.data));
      ws.onerror = () => {
        setConnStatus('ConnectionFailed');
        setStatusNotice('WebSocket connection error. Verify server is running on port 3000.');
      };
      ws.onclose = () => {
        if (intentionalDropARef.current) {
          intentionalDropARef.current = false;
          return;
        }
        if (activeRoomRef.current && sessionTokenARef.current) {
          setConnStatus('Reconnecting');
          setReconnectSecondsLeft(20);
          setStatusNotice('Connection dropped! Reconnect window active (20s)...');
          appendLog('[Client A] Connection lost unexpectedly — reconnect grace started.');
        } else {
          setConnStatus('Disconnected');
        }
      };
    },
    [
      accountProfile?.avatarPresetId,
      accountProfile?.uid,
      appendLog,
      handleServerMessageA,
      levelA,
      nicknameA,
      playerIdA,
      region,
      selectedRpgClassId,
    ]
  );

  // Sync Stage 4 class selection changes over WebSocket
  useEffect(() => {
    if (connStatus === 'Connected') {
      sendA({ type: 'player:select_character', characterId: selectedRpgClassId });
    }
  }, [connStatus, selectedRpgClassId, sendA]);

  // Ping RTT polling + Reconnect timer countdown
  useEffect(() => {
    const id = window.setInterval(() => {
      if (connStatus === 'Connected') {
        pingSentAtRef.current = Date.now();
        sendA({ type: 'ping', clientTimeMs: pingSentAtRef.current });
      }
      setReconnectSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [connStatus, sendA]);

  // Cleanup WebSockets on unmount
  useEffect(() => {
    return () => {
      intentionalDropARef.current = true;
      wsARef.current?.close();
      wsBRef.current?.close();
    };
  }, []);

  // Client A Keyboard WASD Movement Loop (sends throttled 20Hz updates when moving)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keyStateRef.current.up = true;
      if (k === 's' || e.key === 'ArrowDown') keyStateRef.current.down = true;
      if (k === 'a' || e.key === 'ArrowLeft') keyStateRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') keyStateRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keyStateRef.current.up = false;
      if (k === 's' || e.key === 'ArrowDown') keyStateRef.current.down = false;
      if (k === 'a' || e.key === 'ArrowLeft') keyStateRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') keyStateRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (connStatus !== 'Connected' || !activeRoomRef.current) return;
      const ks = keyStateRef.current;
      const ix = (ks.right ? 1 : 0) - (ks.left ? 1 : 0);
      const iz = (ks.up ? 1 : 0) - (ks.down ? 1 : 0);
      if (ix === 0 && iz === 0) {
        if (localPoseRef.current.animState === 'Run') {
          localPoseRef.current.animState = 'Idle';
          sendA({
            type: 'player:move',
            x: localPoseRef.current.x,
            z: localPoseRef.current.z,
            yaw: localPoseRef.current.yaw,
            animState: 'Idle',
            dtSec: dt,
            pingMs,
          });
        }
        return;
      }

      const len = Math.hypot(ix, iz) || 1;
      const speed = 5.8;
      let nx = localPoseRef.current.x + (ix / len) * speed * dt;
      let nz = localPoseRef.current.z + (iz / len) * speed * dt;
      const r = Math.hypot(nx, nz);
      if (r > ARENA_RADIUS - 1) {
        nx = (nx / r) * (ARENA_RADIUS - 1);
        nz = (nz / r) * (ARENA_RADIUS - 1);
      }
      const yaw = Math.atan2(ix, iz);
      localPoseRef.current = { x: nx, z: nz, yaw, animState: 'Run' };
      sendA({
        type: 'player:move',
        x: nx,
        z: nz,
        yaw,
        animState: 'Run',
        dtSec: dt,
        pingMs,
      });
    }, 50);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [connStatus, pingMs, sendA]);

  const sendCombatIntentA = (attackKind: NetAttackKind) => {
    if (connStatus !== 'Connected' || !activeRoom) return;
    const aliveMon = monstersRef.current.find((m) => m.hp > 0);
    if (!aliveMon) return;
    localPoseRef.current.yaw = Math.atan2(
      aliveMon.x - localPoseRef.current.x,
      aliveMon.z - localPoseRef.current.z
    );
    localPoseRef.current.animState =
      attackKind === 'ultimate' ? 'Ultimate' : attackKind === 'heavy' ? 'HeavyAttack' : 'Attack';
    sendA({
      type: 'combat:attack_request',
      attackKind,
      targetMonsterId: aliveMon.instanceId,
    });
  };

  const simulateDropA = () => {
    if (!wsARef.current || wsARef.current.readyState !== WebSocket.OPEN) return;
    // Deliberately drop socket WITHOUT setting intentionalDropARef so disconnect handler enters Reconnecting
    wsARef.current.close();
  };

  // Client B WebSocket Connector (Real second WebSocket client!)
  const connectClientB = (reconnect = false) => {
    wsBRef.current?.close();
    setClientBConn(reconnect ? 'Reconnecting' : 'Connecting');
    const ws = new WebSocket(getWsUrl());
    wsBRef.current = ws;

    ws.onopen = () => {
      if (reconnect && clientBSessionToken) {
        ws.send(JSON.stringify({ type: 'auth:reconnect', sessionToken: clientBSessionToken }));
      } else {
        ws.send(
          JSON.stringify({
            type: 'auth:login',
            playerId: clientBPlayerId,
            nickname: clientBNickname,
            avatarPresetId: 'preset_arcana',
            characterId: clientBClass,
            level: 16,
            region,
          })
        );
      }
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const t = String(msg.type ?? '');
      if (t === 'auth:ok') {
        setClientBConn('Connected');
        setClientBSessionToken(String(msg.sessionToken ?? ''));
        setClientBInvites((msg.pendingInvites as PartyInvitationItem[]) ?? []);
        appendLog(`[Client B] Authenticated as ${clientBNickname} (${clientBPlayerId}).`);
      } else if (t === 'reconnect:ok') {
        setClientBConn('Connected');
        const roomData = msg.room as { summary: RoomSummary } | null;
        setClientBRoomId(roomData?.summary?.roomId ?? null);
        appendLog(`[Client B] Reconnected & recovered session.`);
      } else if (t === 'room:joined') {
        const roomData = msg.room as { summary: RoomSummary };
        setClientBRoomId(roomData.summary.roomId);
        appendLog(`[Client B] Joined Room ${roomData.summary.roomId}.`);
      } else if (t === 'room:left' || t === 'room:closed' || t === 'room:kicked') {
        setClientBRoomId(null);
      } else if (t === 'party:invited') {
        const inv = msg.invite as PartyInvitationItem;
        setClientBInvites((prev) => [...prev.filter((i) => i.inviteId !== inv.inviteId), inv]);
        appendLog(`[Client B] Received party invite from ${inv.fromNickname}.`);
      }
    };

    ws.onclose = () => {
      setClientBConn('Disconnected');
    };
  };

  const bossEntity = useMemo(
    () => monstersUi.find((m) => m.tier === 'FinalBoss' || m.tier === 'MiniBoss') ?? null,
    [monstersUi]
  );

  return (
    <div className="space-y-6">
      {/* Top Authoritative Status & Identity Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Online Multiplayer &amp; Netcode Arena
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                Status: {connStatus} · {pingMs > 0 ? `${pingMs} ms` : '— ms'} · Region: {region}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {statusNotice}
              {reconnectSecondsLeft > 0 && connStatus === 'Reconnecting' && (
                <span className="ml-2 font-semibold text-amber-700 tabular-nums">
                  ({reconnectSecondsLeft}s grace remaining)
                </span>
              )}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              External UGS Cloud: {serverUgsBanner}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Server Region"
              value={region}
              onChange={(e) => {
                const next = e.target.value as ServerRegionId;
                setRegion(next);
                sendA({ type: 'region:set', region: next });
                sendA({ type: 'room:list', region: next });
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              {SERVER_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>

            {connStatus === 'Disconnected' || connStatus === 'ConnectionFailed' ? (
              <button
                type="button"
                onClick={() => connectClientA(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Wifi className="h-3.5 w-3.5 shrink-0" />
                <span>Connect Online</span>
              </button>
            ) : connStatus === 'Reconnecting' ? (
              <button
                type="button"
                onClick={() => connectClientA(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Reconnect Now</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={simulateDropA}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  <WifiOff className="h-3.5 w-3.5 shrink-0" />
                  <span>Test Drop</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    intentionalDropARef.current = true;
                    wsARef.current?.close();
                    setConnStatus('Disconnected');
                    setActiveRoom(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Disconnect</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Account Login Integration (Stage 2) + Class Switch (Stage 4) */}
        <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-600">Player ID (Stage 2)</label>
            <input
              type="text"
              value={playerIdA}
              onChange={(e) => setPlayerIdA(e.target.value)}
              disabled={Boolean(accountProfile) || connStatus === 'Connected'}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Nickname</label>
            <input
              type="text"
              value={nicknameA}
              onChange={(e) => setNicknameA(e.target.value)}
              disabled={Boolean(accountProfile) || connStatus === 'Connected'}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Synced RPG Class (Stage 4)</label>
            <select
              value={selectedRpgClassId}
              onChange={(e) => onSelectRpgClass(e.target.value as RpgClassId)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900"
            >
              {RPG_CHARACTER_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="text-xs text-slate-600 tabular-nums">
              <div className="font-medium text-slate-800">
                {accountProfile ? 'Firebase Verified Session' : 'Guest Test Identity'}
              </div>
              <div>Lv.{levelA} · Passwords never stored</div>
            </div>
            {!accountProfile && (
              <button
                type="button"
                onClick={onOpenAccountTab}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                Account Login
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Focal Anchor: 3D Authoritative Co-op Dungeon Viewport */}
      <section className="relative h-[470px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <MultiplayerArenaViewport
          localPlayerId={playerIdA}
          playersRef={playersRef}
          localPoseRef={localPoseRef}
          monstersRef={monstersRef}
          lootDropsRef={lootDropsRef}
          vfxEvent={vfxEvent}
          damagePopupsRef={damagePopupsRef}
          onProjectionUpdate={setProjection}
        />

        {/* Projected 2D Player & Monster Overhead Bars */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {projection.entities.map((ent) => {
            if (!ent.visible) return null;
            const pct = Math.max(0, Math.min(100, (ent.hp / Math.max(1, ent.maxHp)) * 100));
            return (
              <div
                key={ent.id}
                style={{
                  left: `${ent.xPct}%`,
                  top: `${ent.yPct}%`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="absolute w-32 text-center"
              >
                <div className="truncate text-[11px] font-semibold text-white drop-shadow">
                  {ent.label}
                </div>
                <div className="truncate text-[10px] text-slate-300">{ent.subLabel}</div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className={`h-full ${
                      ent.kind === 'local_player'
                        ? 'bg-sky-400'
                        : ent.kind === 'remote_player'
                          ? 'bg-emerald-400'
                          : ent.kind === 'boss'
                            ? 'bg-purple-500'
                            : 'bg-rose-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {projection.popups.map((pop) => {
            if (!pop.visible) return null;
            return (
              <div
                key={pop.id}
                style={{
                  left: `${pop.xPct}%`,
                  top: `${pop.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute font-mono text-sm font-bold tabular-nums drop-shadow ${
                  pop.isRejected
                    ? 'text-slate-300'
                    : pop.isCritical
                      ? 'text-amber-300'
                      : 'text-white'
                }`}
              >
                {pop.text}
              </div>
            );
          })}
        </div>

        {/* Top Boss HP Overlay (When in active room with Boss) */}
        {activeRoom && bossEntity && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 w-full max-w-md -translate-x-1/2 px-4">
            <div className="rounded-lg border border-slate-700 bg-slate-950/90 px-4 py-2 text-white">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="truncate">{bossEntity.name}</span>
                <span className="font-mono tabular-nums text-amber-300">
                  {bossEntity.hp} / {bossEntity.maxHp}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-purple-500 transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (bossEntity.hp / Math.max(1, bossEntity.maxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Top-Left Room Summary Overlay */}
        <div className="absolute left-3 top-3 z-20 rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-slate-200">
          {activeRoom ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">{activeRoom.roomName}</span>
              <span className="font-mono text-sky-300">{activeRoom.roomId}</span>
              <span className="tabular-nums text-slate-400">
                {playersUi.length}/{activeRoom.maxPlayers}
              </span>
            </div>
          ) : (
            <span>No Active Room — Create or Join a room below</span>
          )}
        </div>

        {/* Bottom Action Dock */}
        <div className="absolute bottom-3 left-1/2 z-20 flex w-[94%] max-w-3xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950/92 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <span className="hidden sm:inline">Move: WASD / Arrows ·</span>
            <button
              type="button"
              onClick={() => {
                if (connStatus !== 'Connected' || !activeRoom) return;
                const nx = localPoseRef.current.x;
                const nz = Math.min(ARENA_RADIUS - 1.5, localPoseRef.current.z + 1.6);
                localPoseRef.current = { ...localPoseRef.current, x: nx, z: nz, animState: 'Run' };
                sendA({ type: 'player:move', x: nx, z: nz, yaw: 0, animState: 'Run', dtSec: 0.25, pingMs });
              }}
              disabled={!activeRoom || connStatus !== 'Connected'}
              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Step Forward
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => sendCombatIntentA('basic')}
              disabled={!activeRoom || connStatus !== 'Connected'}
              className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Swords className="h-3.5 w-3.5 shrink-0" />
              <span>Attack</span>
            </button>
            <button
              type="button"
              onClick={() => sendCombatIntentA('heavy')}
              disabled={!activeRoom || connStatus !== 'Connected'}
              className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>Heavy</span>
            </button>
            <button
              type="button"
              onClick={() => sendCombatIntentA('skill1')}
              disabled={!activeRoom || connStatus !== 'Connected'}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>Skill</span>
            </button>
            <button
              type="button"
              onClick={() => sendCombatIntentA('ultimate')}
              disabled={!activeRoom || connStatus !== 'Connected'}
              className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Ultimate</span>
            </button>
            {activeRoom && activeRoom.ownerPlayerId === playerIdA && (
              <button
                type="button"
                onClick={() => sendA({ type: 'room:reset_encounter' })}
                className="rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                Reset Boss
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Segmented Console Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {(
          [
            { id: 'room', label: 'Rooms & Matchmaking' },
            { id: 'party', label: 'Party & Chat' },
            { id: 'dual_client', label: 'Two-Client Live Test (Client B)' },
            { id: 'ugs_netcode', label: 'UGS Config & Security Logs' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setConsoleTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              consoleTab === t.id
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROOMS & MATCHMAKING */}
      {consoleTab === 'room' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Create Room */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-semibold text-slate-900">Create Multiplayer Room</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Room Name</label>
                <input
                  type="text"
                  value={roomNameInput}
                  onChange={(e) => setRoomNameInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Visibility</label>
                <select
                  value={roomVisibility}
                  onChange={(e) => setRoomVisibility(e.target.value as 'Public' | 'Private')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Public">Public Room</option>
                  <option value="Private">Private Room</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Password (Optional / Private)</label>
                <input
                  type="password"
                  value={roomPasswordInput}
                  onChange={(e) => setRoomPasswordInput(e.target.value)}
                  placeholder="Min 2 chars for Private"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Dungeon</label>
                <select
                  value={roomDungeon}
                  onChange={(e) => setRoomDungeon(e.target.value as MultiplayerDungeonId)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="sunken_sanctum">Sunken Sanctum (Final Boss)</option>
                  <option value="crimson_crypt">Crimson Crypt (Elite Warden)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Difficulty &amp; Max Players</label>
                <div className="mt-1 flex gap-2">
                  <select
                    value={roomDifficulty}
                    onChange={(e) => setRoomDifficulty(e.target.value as DungeonDifficulty)}
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Hard">Hard</option>
                    <option value="Nightmare">Nightmare</option>
                  </select>
                  <select
                    value={roomMaxPlayers}
                    onChange={(e) => setRoomMaxPlayers(Number(e.target.value))}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 tabular-nums"
                  >
                    <option value={2}>2P</option>
                    <option value={3}>3P</option>
                    <option value={4}>4P</option>
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">Host Disconnect Policy</label>
                <select
                  value={hostMigrationPolicy}
                  onChange={(e) => setHostMigrationPolicy(e.target.value as HostMigrationPolicy)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="MigrateToOldestClient">Migrate Ownership to Next Connected Player</option>
                  <option value="CloseRoomSafely">Close Room Safely on Host Disconnect</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={connStatus !== 'Connected'}
                onClick={() =>
                  sendA({
                    type: 'room:create',
                    settings: {
                      roomName: roomNameInput,
                      password: roomPasswordInput,
                      maxPlayers: roomMaxPlayers,
                      visibility: roomVisibility,
                      dungeonId: roomDungeon,
                      difficulty: roomDifficulty,
                      expirationMinutes: 30,
                      hostMigrationPolicy,
                    },
                  })
                }
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Create Room
              </button>
              <button
                type="button"
                disabled={connStatus !== 'Connected'}
                onClick={() => sendA({ type: 'room:quick_match' })}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Quick Match
              </button>
              <button
                type="button"
                disabled={connStatus !== 'Connected'}
                onClick={() => sendA({ type: 'room:list', region })}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Refresh Public Rooms
              </button>
            </div>
          </section>

          {/* Join / Active Room Players & Loot */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Join Room by ID &amp; Active Lobby
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Room ID (e.g. A7K9P2)"
                value={joinRoomIdInput}
                onChange={(e) => setJoinRoomIdInput(e.target.value.toUpperCase())}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900"
              />
              <input
                type="password"
                placeholder="Password"
                value={joinPasswordInput}
                onChange={(e) => setJoinPasswordInput(e.target.value)}
                className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
              <button
                type="button"
                disabled={connStatus !== 'Connected'}
                onClick={() =>
                  sendA({
                    type: 'room:join',
                    roomId: joinRoomIdInput,
                    password: joinPasswordInput,
                  })
                }
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                Join Room
              </button>
            </div>

            {activeRoom ? (
              <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    {activeRoom.roomName} ·{' '}
                    <span className="font-mono text-blue-700">{activeRoom.roomId}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeRoom.roomId);
                        setCopiedRoomId(true);
                        setTimeout(() => setCopiedRoomId(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                    >
                      {copiedRoomId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedRoomId ? 'Copied' : 'Copy ID'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => sendA({ type: 'room:leave' })}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                    >
                      Leave
                    </button>
                    {activeRoom.ownerPlayerId === playerIdA && (
                      <button
                        type="button"
                        onClick={() => sendA({ type: 'room:close' })}
                        className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                      >
                        Close Room
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {playersUi.map((p) => (
                    <div key={p.playerId} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">{p.nickname}</span>
                        <span className="ml-2 text-slate-500 tabular-nums">
                          {p.characterId} · Lv.{p.level} · {p.connectionState}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-slate-600 tabular-nums">
                          HP {p.hp}/{p.maxHp}
                        </span>
                        {activeRoom.ownerPlayerId === playerIdA && p.playerId !== playerIdA && (
                          <button
                            type="button"
                            onClick={() => sendA({ type: 'room:kick', targetPlayerId: p.playerId })}
                            className="rounded border border-rose-200 px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            Kick
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {lootDropsUi.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">Server Loot Drops</div>
                    {lootDropsUi.map((drop) => (
                      <div
                        key={drop.dropId}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium text-slate-800">
                          [{drop.rarity}] {drop.itemName} (+{drop.gold}G / +{drop.exp} EXP)
                        </span>
                        {drop.claimedByPlayerId ? (
                          <span className="text-slate-500">Claimed</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sendA({ type: 'loot:claim', dropId: drop.dropId })}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Claim
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4">
                <div className="text-xs font-semibold text-slate-700">
                  Live Public Rooms ({publicRooms.length})
                </div>
                {publicRooms.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No active public rooms found in {region}. Create a room to start co-op testing.
                  </p>
                ) : (
                  publicRooms.map((r) => (
                    <div
                      key={r.roomId}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">{r.roomName}</span>
                        <span className="ml-2 font-mono text-slate-500">
                          {r.roomId} · {r.dungeonId} ({r.difficulty}) · {r.playerCount}/{r.maxPlayers}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendA({ type: 'room:join', roomId: r.roomId, password: '' })}
                        className="rounded bg-blue-700 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        Join
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PARTY & CHAT */}
      {consoleTab === 'party' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">Party Management</h3>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Max Party Size"
                  value={partyMaxMembers}
                  onChange={(e) => setPartyMaxMembers(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value={2}>Max 2</option>
                  <option value={3}>Max 3</option>
                  <option value={4}>Max 4</option>
                </select>
                <button
                  type="button"
                  disabled={connStatus !== 'Connected'}
                  onClick={() => sendA({ type: 'party:create', maxMembers: partyMaxMembers })}
                  className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-45 whitespace-nowrap"
                >
                  Create Party
                </button>
              </div>
            </div>

            {pendingInvitesA.length > 0 && (
              <div className="mt-3 space-y-2">
                {pendingInvitesA.map((inv) => (
                  <div
                    key={inv.inviteId}
                    className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-blue-900">
                      Party invite from {inv.fromNickname}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sendA({ type: 'party:respond_invite', inviteId: inv.inviteId, accept: true });
                          setPendingInvitesA((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
                        }}
                        className="rounded bg-blue-700 px-2.5 py-1 font-semibold text-white"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sendA({ type: 'party:respond_invite', inviteId: inv.inviteId, accept: false });
                          setPendingInvitesA((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
                        }}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-slate-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {partyState ? (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-900">
                    {partyState.partyId} · {partyState.members.length}/{partyState.maxMembers} Members
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => sendA({ type: 'party:toggle_ready' })}
                      className="rounded border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Toggle Ready
                    </button>
                    <button
                      type="button"
                      onClick={() => sendA({ type: 'party:leave' })}
                      className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                    >
                      Leave
                    </button>
                    {partyState.leaderPlayerId === playerIdA && (
                      <button
                        type="button"
                        onClick={() => sendA({ type: 'party:disband' })}
                        className="rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                      >
                        Disband
                      </button>
                    )}
                  </div>
                </div>

                {partyState.leaderPlayerId === playerIdA && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Player ID or Nickname (e.g. 1000029915)"
                      value={inviteTargetInput}
                      onChange={(e) => setInviteTargetInput(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        sendA({ type: 'party:invite', targetPlayerId: inviteTargetInput });
                        setInviteTargetInput('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Invite</span>
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {partyState.members.map((m) => (
                    <div key={m.playerId} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900">{m.nickname}</span>
                        {m.isLeader && (
                          <Crown className="ml-1.5 inline h-3.5 w-3.5 text-amber-600" />
                        )}
                        <span className="ml-2 text-slate-500">
                          {m.characterId} · Lv.{m.level}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={m.isReady ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                          {m.isReady ? 'Ready' : 'Not Ready'}
                        </span>
                        {partyState.leaderPlayerId === playerIdA && m.playerId !== playerIdA && (
                          <button
                            type="button"
                            onClick={() => sendA({ type: 'party:kick', targetPlayerId: m.playerId })}
                            className="rounded border border-rose-200 px-2 py-0.5 text-rose-700"
                          >
                            Kick
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">
                Create a party to invite connected players (such as Client B or a second browser tab).
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-display text-base font-semibold text-slate-900">Real-Time Party Chat</h3>
            <div className="mt-3 h-52 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
              {!partyState || partyState.chat.length === 0 ? (
                <p className="text-xs text-slate-500">No party chat messages yet.</p>
              ) : (
                partyState.chat.map((c) => (
                  <div key={c.id} className="text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">{c.senderNickname}: </span>
                    <span>{c.text}</span>
                  </div>
                ))
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                disabled={!partyState}
                value={chatInputA}
                onChange={(e) => setChatInputA(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && chatInputA.trim()) {
                    sendA({ type: 'party:chat', text: chatInputA });
                    setChatInputA('');
                  }
                }}
                placeholder="Type party message..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 disabled:bg-slate-100"
              />
              <button
                type="button"
                disabled={!partyState || !chatInputA.trim()}
                onClick={() => {
                  sendA({ type: 'party:chat', text: chatInputA });
                  setChatInputA('');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: LIVE DUAL-CLIENT TESTER (CLIENT B) */}
      {consoleTab === 'dual_client' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Second Live WebSocket Client (Client B)
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Opens an independent WebSocket session to test all 15 two-client scenarios (or open this app in a second browser tab).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">
                Client B: {clientBConn} · ID {clientBPlayerId}
              </span>
              {clientBConn === 'Connected' ? (
                <button
                  type="button"
                  onClick={() => {
                    wsBRef.current?.close();
                    setClientBRoomId(null);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  Disconnect Client B
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => connectClientB(false)}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  Connect Client B
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">Client B Nickname</label>
              <input
                type="text"
                value={clientBNickname}
                onChange={(e) => setClientBNickname(e.target.value)}
                disabled={clientBConn === 'Connected'}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Client B Character Class</label>
              <select
                value={clientBClass}
                onChange={(e) => {
                  const next = e.target.value as MultiplayerRpgClassId;
                  setClientBClass(next);
                  if (clientBConn === 'Connected') {
                    sendB({ type: 'player:select_character', characterId: next });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              >
                {RPG_CHARACTER_CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                disabled={clientBConn !== 'Connected' || !activeRoom}
                onClick={() => {
                  if (!activeRoom) return;
                  sendB({
                    type: 'room:join',
                    roomId: activeRoom.roomId,
                    password: roomPasswordInput,
                  });
                }}
                className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-45 whitespace-nowrap"
              >
                Join Client A&apos;s Room
              </button>
              <button
                type="button"
                disabled={clientBConn !== 'Connected' || !clientBRoomId}
                onClick={() => {
                  const aliveMon = monstersRef.current.find((m) => m.hp > 0);
                  if (!aliveMon) return;
                  sendB({
                    type: 'combat:attack_request',
                    attackKind: 'skill1',
                    targetMonsterId: aliveMon.instanceId,
                  });
                }}
                className="rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-45 whitespace-nowrap"
              >
                Client B Co-op Attack
              </button>
            </div>
          </div>

          {clientBInvites.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-200 pt-3">
              {clientBInvites.map((inv) => (
                <div
                  key={inv.inviteId}
                  className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-emerald-900">
                    Client B received Party Invite from {inv.fromNickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sendB({ type: 'party:respond_invite', inviteId: inv.inviteId, accept: true });
                      setClientBInvites((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
                    }}
                    className="rounded bg-emerald-700 px-3 py-1 font-semibold text-white"
                  >
                    Accept as Client B
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: UGS READINESS, SERVER AUTHORITY LOG & C# SCRIPTS */}
      {consoleTab === 'ugs_netcode' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                UGS &amp; Dedicated Server Readiness Checker
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600">{ugsReadiness.summary}</p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">UGS Project ID</label>
                <input
                  type="text"
                  placeholder="Leave empty until linked in Unity Dashboard"
                  value={ugsConfig.projectId}
                  onChange={(e) => setUgsConfig((c) => ({ ...c, projectId: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">UGS Environment</label>
                  <input
                    type="text"
                    value={ugsConfig.environmentName}
                    onChange={(e) => setUgsConfig((c) => ({ ...c, environmentName: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Dedicated Server Endpoint</label>
                  <input
                    type="text"
                    placeholder="e.g. wss://server.example:7777"
                    value={ugsConfig.dedicatedServerEndpoint}
                    onChange={(e) =>
                      setUgsConfig((c) => ({ ...c, dedicatedServerEndpoint: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ugsConfig.lobbyEnabled}
                    onChange={(e) => setUgsConfig((c) => ({ ...c, lobbyEnabled: e.target.checked }))}
                  />
                  <span>UGS Lobby Enabled</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ugsConfig.relayEnabled}
                    onChange={(e) => setUgsConfig((c) => ({ ...c, relayEnabled: e.target.checked }))}
                  />
                  <span>UGS Relay Enabled</span>
                </label>
              </div>

              {!ugsReadiness.isConfigured && (
                <ul className="list-disc space-y-1 pl-5 text-xs text-amber-800">
                  {ugsReadiness.missingRequirements.map((req) => (
                    <li key={req}>{req}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Authoritative Damage &amp; Network Diagnostics
              </h3>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="h-44 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1 font-mono text-[11px] text-slate-700">
                <div className="font-semibold text-slate-900">Server Damage Events</div>
                {combatLog.length === 0 ? (
                  <div className="text-slate-500">Attack in room to inspect authoritative hits.</div>
                ) : (
                  combatLog.map((e) => (
                    <div key={e.eventId}>
                      [{e.serverTick}] {e.attackerNickname} -&gt; {e.targetMonsterId}:{' '}
                      {e.rejectedReason ? e.rejectedReason : `${e.finalDamage}${e.isCritical ? ' CRIT' : ''}`}
                    </div>
                  ))
                )}
              </div>
              <div className="h-44 overflow-y-auto rounded-lg border border-slate-200 bg-slate-950 p-2.5 space-y-1 font-mono text-[11px] text-slate-300">
                <div className="font-semibold text-white">Network &amp; Auth Logs</div>
                {networkLogs.length === 0 ? (
                  <div className="text-slate-500">Connect to begin trace logging.</div>
                ) : (
                  networkLogs.map((l, idx) => <div key={idx}>{l}</div>)
                )}
              </div>
            </div>

            <div className="mt-4 border-t border-slate-200 pt-3">
              <div className="text-xs font-semibold text-slate-700">
                Inspect Stage 8 Unity C# Scripts &amp; Guides ({STAGE8_SCRIPT_LINKS.length} quick links)
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STAGE8_SCRIPT_LINKS.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => onInspectScript(item.path)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:bg-blue-50 hover:text-blue-800 whitespace-nowrap"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

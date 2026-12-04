export type ConnectionLifecycleState =
  | 'Disconnected'
  | 'Connecting'
  | 'Connected'
  | 'Reconnecting'
  | 'ConnectionFailed';

export type ServerRegionId = 'ap-southeast' | 'us-east' | 'eu-west';

export type RoomVisibility = 'Public' | 'Private';

export type DungeonDifficulty = 'Normal' | 'Hard' | 'Nightmare';

export type MultiplayerDungeonId = 'crimson_crypt' | 'sunken_sanctum';

export type MultiplayerRpgClassId = 'warrior' | 'mage' | 'archer' | 'rogue';

export type HostMigrationPolicy = 'MigrateToOldestClient' | 'CloseRoomSafely';

export type NetAttackKind = 'basic' | 'heavy' | 'skill1' | 'skill2' | 'skill3' | 'ultimate';

export interface UgsServiceConfigInput {
  projectId: string;
  environmentName: string;
  relayEnabled: boolean;
  lobbyEnabled: boolean;
  dedicatedServerEndpoint: string;
}

export interface UgsReadinessStatus {
  isConfigured: boolean;
  ugsAuthReady: boolean;
  ugsLobbyReady: boolean;
  ugsRelayReady: boolean;
  dedicatedServerConfigured: boolean;
  missingRequirements: string[];
  summary: string;
}

export interface MultiplayerPlayerProfile {
  playerId: string;
  nickname: string;
  avatarPresetId: string;
  level: number;
  characterId: MultiplayerRpgClassId;
  firebaseUid?: string;
}

export interface NetworkPlayerState {
  networkId: string;
  playerId: string;
  nickname: string;
  avatarPresetId: string;
  characterId: MultiplayerRpgClassId;
  level: number;
  isHost: boolean;
  isReady: boolean;
  connectionState: ConnectionLifecycleState;
  pingMs: number;
  x: number;
  z: number;
  yaw: number;
  animState: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  lastServerSeq: number;
}

export interface RoomSettingsConfig {
  roomName: string;
  password?: string;
  maxPlayers: number;
  visibility: RoomVisibility;
  dungeonId: MultiplayerDungeonId;
  difficulty: DungeonDifficulty;
  expirationMinutes: number;
  hostMigrationPolicy: HostMigrationPolicy;
}

export interface RoomSummary {
  roomId: string;
  roomName: string;
  hasPassword: boolean;
  visibility: RoomVisibility;
  dungeonId: MultiplayerDungeonId;
  difficulty: DungeonDifficulty;
  ownerPlayerId: string;
  ownerNickname: string;
  playerCount: number;
  maxPlayers: number;
  region: ServerRegionId;
  inCombat: boolean;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface PartyMemberState {
  playerId: string;
  nickname: string;
  level: number;
  characterId: MultiplayerRpgClassId;
  isLeader: boolean;
  isReady: boolean;
  connectionState: ConnectionLifecycleState;
}

export interface PartyInvitationItem {
  inviteId: string;
  partyId: string;
  fromPlayerId: string;
  fromNickname: string;
  toPlayerId: string;
  createdAtMs: number;
}

export interface PartyChatMessage {
  id: string;
  senderPlayerId: string;
  senderNickname: string;
  text: string;
  sentAtMs: number;
}

export interface PartySnapshot {
  partyId: string;
  leaderPlayerId: string;
  maxMembers: number;
  members: PartyMemberState[];
  chat: PartyChatMessage[];
}

export interface NetworkMonsterSnapshot {
  instanceId: string;
  archetypeId: string;
  name: string;
  tier: 'Normal' | 'Elite' | 'MiniBoss' | 'FinalBoss';
  level: number;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  defense: number;
  aiState: string;
  bossPhaseIndex: number;
  isEnraged: boolean;
  isBlocking: boolean;
  isInvulnerable: boolean;
  telegraphKind: string | null;
  telegraphProgress01: number;
}

export interface NetworkLootDropSnapshot {
  dropId: string;
  itemId: string;
  itemName: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
  gold: number;
  exp: number;
  x: number;
  z: number;
  claimedByPlayerId: string | null;
}

export interface AuthoritativeDamageBroadcast {
  eventId: string;
  attackerPlayerId: string;
  attackerNickname: string;
  targetMonsterId: string;
  attackKind: NetAttackKind;
  finalDamage: number;
  isCritical: boolean;
  wasBlocked: boolean;
  guardBroken: boolean;
  rejectedReason?: string;
  serverTick: number;
}

export const SERVER_REGIONS: Array<{ id: ServerRegionId; label: string; endpointHint: string }> = [
  { id: 'ap-southeast', label: 'Asia Pacific (Singapore)', endpointHint: 'ap-southeast-1.relay.unity.com' },
  { id: 'us-east', label: 'US East (Virginia)', endpointHint: 'us-east-1.relay.unity.com' },
  { id: 'eu-west', label: 'Europe West (Frankfurt)', endpointHint: 'eu-west-1.relay.unity.com' },
];

export const MULTIPLAYER_TICK_PRESETS = {
  androidLowBandwidth: {
    clientSendHz: 15,
    serverBroadcastHz: 20,
    positionThresholdMeters: 0.04,
    rotationThresholdDeg: 3.0,
    reconnectGraceSeconds: 20,
    maxPartyMembers: 4,
  },
  androidStandard: {
    clientSendHz: 20,
    serverBroadcastHz: 20,
    positionThresholdMeters: 0.025,
    rotationThresholdDeg: 2.0,
    reconnectGraceSeconds: 20,
    maxPartyMembers: 4,
  },
} as const;

export function evaluateUgsReadiness(config: UgsServiceConfigInput): UgsReadinessStatus {
  const missing: string[] = [];
  const projectId = config.projectId.trim();
  const envName = config.environmentName.trim();
  const serverEndpoint = config.dedicatedServerEndpoint.trim();

  if (!projectId || projectId.includes('YOUR_') || projectId.length < 8) {
    missing.push('Unity Gaming Services Project ID');
  }
  if (!envName) {
    missing.push('UGS Environment Name (e.g. production)');
  }
  if (!config.lobbyEnabled) {
    missing.push('UGS Lobby service enabled in Unity Dashboard');
  }
  if (!config.relayEnabled) {
    missing.push('UGS Relay allocation enabled in Unity Dashboard');
  }
  if (!serverEndpoint) {
    missing.push('Dedicated Server / Relay Transport endpoint');
  }

  const ugsAuthReady = Boolean(projectId && !projectId.includes('YOUR_') && projectId.length >= 8 && envName);
  const ugsLobbyReady = ugsAuthReady && config.lobbyEnabled;
  const ugsRelayReady = ugsAuthReady && config.relayEnabled;
  const dedicatedServerConfigured = Boolean(serverEndpoint);
  const isConfigured = missing.length === 0;

  return {
    isConfigured,
    ugsAuthReady,
    ugsLobbyReady,
    ugsRelayReady,
    dedicatedServerConfigured,
    missingRequirements: missing,
    summary: isConfigured
      ? 'UGS Authentication, Lobby, Relay, and Server transport are configured.'
      : `External UGS/Relay services are NOT configured (${missing.length} requirement(s) missing).`,
  };
}

export function generateRoomCode(seedRandom = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(seedRandom() * alphabet.length) % alphabet.length];
  }
  return code;
}

export function validatePlayerMoveDelta(params: {
  prevX: number;
  prevZ: number;
  nextX: number;
  nextZ: number;
  dtSec: number;
  maxMoveSpeedMetersPerSec: number;
  arenaRadius: number;
}): {
  accepted: boolean;
  clampedX: number;
  clampedZ: number;
  flaggedSpeedHack: boolean;
} {
  const dt = Math.max(0.016, Math.min(0.5, params.dtSec));
  const dx = params.nextX - params.prevX;
  const dz = params.nextZ - params.prevZ;
  const dist = Math.hypot(dx, dz);
  // Allow generous network jitter + dodge burst tolerance (2.2x)
  const maxAllowedDist = params.maxMoveSpeedMetersPerSec * 2.2 * dt + 0.45;

  let tx = params.nextX;
  let tz = params.nextZ;
  let flaggedSpeedHack = false;

  if (dist > maxAllowedDist && dist > 0.001) {
    flaggedSpeedHack = true;
    const scale = maxAllowedDist / dist;
    tx = params.prevX + dx * scale;
    tz = params.prevZ + dz * scale;
  }

  const r = Math.hypot(tx, tz);
  const maxR = Math.max(1, params.arenaRadius - 0.8);
  if (r > maxR) {
    tx = (tx / r) * maxR;
    tz = (tz / r) * maxR;
  }

  return {
    accepted: !flaggedSpeedHack,
    clampedX: Number(tx.toFixed(3)),
    clampedZ: Number(tz.toFixed(3)),
    flaggedSpeedHack,
  };
}

export interface RateLimitBucket {
  timestampsMs: number[];
}

export function checkSlidingWindowRateLimit(
  bucket: RateLimitBucket,
  nowMs: number,
  windowMs: number,
  maxRequests: number
): boolean {
  const cutoff = nowMs - windowMs;
  bucket.timestampsMs = bucket.timestampsMs.filter((t) => t > cutoff);
  if (bucket.timestampsMs.length >= maxRequests) {
    return false;
  }
  bucket.timestampsMs.push(nowMs);
  return true;
}

export function interpolateEntityPose(
  current: { x: number; z: number; yaw: number },
  target: { x: number; z: number; yaw: number },
  dtSec: number,
  lambda = 14
): { x: number; z: number; yaw: number } {
  const alpha = 1 - Math.exp(-Math.max(1, lambda) * Math.max(0, dtSec));
  const nextX = current.x + (target.x - current.x) * alpha;
  const nextZ = current.z + (target.z - current.z) * alpha;

  let diff = target.yaw - current.yaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const nextYaw = current.yaw + diff * alpha;

  return { x: nextX, z: nextZ, yaw: nextYaw };
}

export function validateRoomSettings(settings: RoomSettingsConfig): { valid: boolean; error?: string } {
  const trimmedName = settings.roomName.trim();
  if (trimmedName.length < 3 || trimmedName.length > 36) {
    return { valid: false, error: 'Room name must be 3–36 characters.' };
  }
  if (settings.maxPlayers < 2 || settings.maxPlayers > 4) {
    return { valid: false, error: 'Maximum players must be between 2 and 4.' };
  }
  if (settings.visibility === 'Private' && (!settings.password || settings.password.trim().length < 2)) {
    return { valid: false, error: 'Private rooms require a password (at least 2 characters).' };
  }
  return { valid: true };
}

export function resolveHostDisconnect(params: {
  policy: HostMigrationPolicy;
  remainingPlayerIds: string[];
}): {
  shouldCloseRoom: boolean;
  newOwnerPlayerId: string | null;
} {
  if (params.policy === 'CloseRoomSafely' || params.remainingPlayerIds.length === 0) {
    return { shouldCloseRoom: true, newOwnerPlayerId: null };
  }
  return {
    shouldCloseRoom: false,
    newOwnerPlayerId: params.remainingPlayerIds[0],
  };
}

export function computeClassMaxVitals(
  classId: MultiplayerRpgClassId,
  level: number
): { maxHp: number; maxMana: number; maxStamina: number; baseAttack: number; moveSpeed: number } {
  const lv = Math.max(1, Math.min(60, Math.floor(level))) - 1;
  switch (classId) {
    case 'warrior':
      return {
        maxHp: 1400 + lv * 135,
        maxMana: 180 + lv * 12,
        maxStamina: 120 + lv * 4,
        baseAttack: 145 + lv * 14,
        moveSpeed: 5.4,
      };
    case 'mage':
      return {
        maxHp: 820 + lv * 70,
        maxMana: 540 + lv * 42,
        maxStamina: 95 + lv * 3,
        baseAttack: 175 + lv * 17,
        moveSpeed: 5.0,
      };
    case 'archer':
      return {
        maxHp: 960 + lv * 85,
        maxMana: 280 + lv * 22,
        maxStamina: 135 + lv * 5,
        baseAttack: 155 + lv * 15,
        moveSpeed: 6.1,
      };
    case 'rogue':
      return {
        maxHp: 910 + lv * 80,
        maxMana: 240 + lv * 18,
        maxStamina: 155 + lv * 6,
        baseAttack: 165 + lv * 16,
        moveSpeed: 6.6,
      };
  }
}

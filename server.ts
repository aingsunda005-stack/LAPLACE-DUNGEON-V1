import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  checkSlidingWindowRateLimit,
  computeClassMaxVitals,
  evaluateUgsReadiness,
  generateRoomCode,
  type MultiplayerRpgClassId,
  type NetAttackKind,
  type NetworkLootDropSnapshot,
  type NetworkMonsterSnapshot,
  type NetworkPlayerState,
  type PartyInvitationItem,
  type PartyMemberState,
  type PartySnapshot,
  type RateLimitBucket,
  resolveHostDisconnect,
  type RoomSettingsConfig,
  type RoomSummary,
  type ServerRegionId,
  validatePlayerMoveDelta,
  validateRoomSettings,
} from './src/utils/multiplayerLogic.ts';
import {
  ALL_EQUIPMENT_SLOTS,
  computeTotalCharacterStats,
  computeUpgradeSpec,
  createStarterInventorySnapshot,
  EQUIPMENT_SKIN_CATALOG,
  type EquipmentSlotType,
  type InventoryItemInstance,
  ITEM_CATALOG,
  type LootDistributionMode,
  type LootSourceTier,
  type PlayerInventorySnapshot,
  type RolledLootOutcome,
  rollServerLootDrops,
  validateCanEquipItem,
} from './src/utils/inventoryLogic.ts';
import {
  clampBalance,
  computeMsUntilNextUtcMidnight,
  createStarterEconomySnapshot,
  CURRENCY_CONFIGS,
  DAILY_REWARD_CALENDAR,
  type EconomySnapshot,
  type EconomyTransactionRecord,
  type EconomyTransactionType,
  evaluateDailyClaimStatus,
  findShopListingById,
  rollTreasureChestReward,
  type TreasureChestTier,
  validatePurchaseRequest,
  validateQuestRewardClaim,
  validateSellItemRequest,
} from './src/utils/economyLogic.ts';

const PORT = Number(process.env.PORT ?? 3000);
const ARENA_RADIUS = 15.5;
const SERVER_TICK_MS = 50; // 20 Hz Android-optimized authoritative tick
const RECONNECT_GRACE_MS = 20_000;

interface ConnectedClientSession {
  sessionToken: string;
  playerId: string;
  nickname: string;
  avatarPresetId: string;
  characterId: MultiplayerRpgClassId;
  level: number;
  firebaseUid?: string;
  region: ServerRegionId;
  roomId: string | null;
  partyId: string | null;
  ws: WebSocket | null;
  lastSeenMs: number;
  reconnectExpiresAtMs: number | null;
  moveBucket: RateLimitBucket;
  combatBucket: RateLimitBucket;
  chatBucket: RateLimitBucket;
  economyBucket: RateLimitBucket;
  lastAttackAtByKind: Record<NetAttackKind, number>;
}

interface AuthoritativeRoom {
  summary: RoomSummary;
  passwordHash: string | null;
  hostMigrationPolicy: RoomSettingsConfig['hostMigrationPolicy'];
  players: Map<string, NetworkPlayerState>;
  monsters: NetworkMonsterSnapshot[];
  lootDrops: NetworkLootDropSnapshot[];
  bossPhaseTriggered: Set<number>;
  monsterAttackCooldowns: Map<string, number>;
  monsterTelegraphTimers: Map<string, { kind: string; duration: number; remaining: number; radius: number }>;
  serverTick: number;
}

interface AuthoritativeParty {
  partyId: string;
  leaderPlayerId: string;
  maxMembers: number;
  members: Map<string, PartyMemberState>;
  chat: PartySnapshot['chat'];
}

const sessionsByToken = new Map<string, ConnectedClientSession>();
const tokenByPlayerId = new Map<string, string>();
const rooms = new Map<string, AuthoritativeRoom>();
const parties = new Map<string, AuthoritativeParty>();
const pendingInvitesByTarget = new Map<string, PartyInvitationItem[]>();
const inventoryByPlayerId = new Map<string, PlayerInventorySnapshot>();
const processedInventoryTxIds = new Map<string, Set<string>>();
const pendingServerLootDrops = new Map<string, RolledLootOutcome>();
const needGreedVotesByDropId = new Map<string, Map<string, 'Need' | 'Greed' | 'Pass'>>();
const roundRobinCursorByRoom = new Map<string, number>();

interface AuthoritativeEconomyState {
  playerId: string;
  gold: number;
  diamond: number;
  updatedAtMs: number;
  dailyProgress: EconomySnapshot['dailyProgress'];
  claimedTreasureKeys: Set<string>;
  verifiedCompletedQuestIds: Set<string>;
  claimedQuestIds: Set<string>;
  shopStockById: Record<string, number>;
  transactions: EconomyTransactionRecord[];
  processedTxIds: Set<string>;
}

const economyByPlayerId = new Map<string, AuthoritativeEconomyState>();

function getOrCreatePlayerEconomy(playerId: string): AuthoritativeEconomyState {
  let state = economyByPlayerId.get(playerId);
  if (!state) {
    const starter = createStarterEconomySnapshot(playerId);
    state = {
      playerId,
      gold: starter.wallet.gold,
      diamond: starter.wallet.diamond,
      updatedAtMs: starter.wallet.updatedAtMs,
      dailyProgress: starter.dailyProgress,
      claimedTreasureKeys: new Set<string>(),
      verifiedCompletedQuestIds: new Set<string>(),
      claimedQuestIds: new Set<string>(),
      shopStockById: starter.shopStockById,
      transactions: [],
      processedTxIds: new Set<string>(),
    };
    economyByPlayerId.set(playerId, state);
  }
  return state;
}

function serializeEconomySnapshot(state: AuthoritativeEconomyState): EconomySnapshot {
  const now = Date.now();
  return {
    playerId: state.playerId,
    wallet: {
      playerId: state.playerId,
      gold: state.gold,
      diamond: state.diamond,
      updatedAtMs: state.updatedAtMs,
    },
    dailyProgress: { ...state.dailyProgress, claimedDaysInCycle: [...state.dailyProgress.claimedDaysInCycle] },
    claimedTreasureKeys: Array.from(state.claimedTreasureKeys),
    verifiedCompletedQuestIds: Array.from(state.verifiedCompletedQuestIds),
    claimedQuestIds: Array.from(state.claimedQuestIds),
    shopStockById: { ...state.shopStockById },
    transactions: state.transactions.slice(0, 80),
    serverTimeMs: now,
    nextDailyResetMs: computeMsUntilNextUtcMidnight(now),
  };
}

function appendEconomyTransaction(
  econ: AuthoritativeEconomyState,
  params: {
    txId: string;
    transactionType: EconomyTransactionType;
    currencyType: 'gold' | 'diamond';
    amount: number;
    previousBalance: number;
    newBalance: number;
    itemId: string;
    itemName: string;
    quantity: number;
    status: 'Committed' | 'Rejected';
    sourceTag: string;
    note: string;
  }
): EconomyTransactionRecord {
  const record: EconomyTransactionRecord = {
    txId: params.txId,
    playerId: econ.playerId,
    transactionType: params.transactionType,
    currencyType: params.currencyType,
    amount: params.amount,
    previousBalance: params.previousBalance,
    newBalance: params.newBalance,
    itemId: params.itemId,
    itemName: params.itemName,
    quantity: params.quantity,
    timestampMs: Date.now(),
    status: params.status,
    sourceTag: params.sourceTag,
    note: params.note,
  };
  econ.transactions.unshift(record);
  if (econ.transactions.length > 100) {
    econ.transactions = econ.transactions.slice(0, 100);
  }
  return record;
}

function syncGoldDeltaFromInventory(
  playerId: string,
  prevGold: number,
  nextGold: number,
  transactionType: EconomyTransactionType,
  itemId: string,
  itemName: string,
  sourceTag: string
): AuthoritativeEconomyState {
  const econ = getOrCreatePlayerEconomy(playerId);
  const clamped = clampBalance('gold', nextGold);
  econ.gold = clamped;
  econ.updatedAtMs = Date.now();
  if (clamped !== prevGold) {
    appendEconomyTransaction(econ, {
      txId: `sync_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      transactionType,
      currencyType: 'gold',
      amount: clamped - prevGold,
      previousBalance: prevGold,
      newBalance: clamped,
      itemId,
      itemName,
      quantity: 1,
      status: 'Committed',
      sourceTag,
      note: `${sourceTag}: ${itemName}`,
    });
  }
  return econ;
}

function getOrCreatePlayerInventory(
  playerId: string,
  characterId: MultiplayerRpgClassId,
  level: number
): PlayerInventorySnapshot {
  let inv = inventoryByPlayerId.get(playerId);
  if (!inv) {
    inv = createStarterInventorySnapshot(playerId, characterId, level);
    inventoryByPlayerId.set(playerId, inv);
  } else {
    inv.characterId = characterId;
    inv.characterLevel = Math.max(1, level);
  }
  return inv;
}

function getOrCreateTxSet(playerId: string): Set<string> {
  let set = processedInventoryTxIds.get(playerId);
  if (!set) {
    set = new Set<string>();
    processedInventoryTxIds.set(playerId, set);
  }
  return set;
}

function findNextFreeBagSlotIndex(inv: PlayerInventorySnapshot): number {
  const occupied = new Set(inv.slots.map((s) => s.slotIndex));
  for (let i = 0; i < inv.capacity; i += 1) {
    if (!occupied.has(i)) return i;
  }
  return -1;
}

function grantItemIntoInventory(
  inv: PlayerInventorySnapshot,
  itemId: string,
  quantity: number,
  upgradeLevel = 0
): { added: boolean; reason?: string; affectedInstanceIds: string[] } {
  const def = ITEM_CATALOG[itemId];
  if (!def || quantity <= 0) {
    return { added: false, reason: 'Invalid itemId or quantity.', affectedInstanceIds: [] };
  }
  const affected: string[] = [];
  let remaining = quantity;

  if (def.maxStack > 1) {
    for (const slot of inv.slots) {
      if (slot.itemId === itemId && slot.quantity < def.maxStack && remaining > 0) {
        const take = Math.min(remaining, def.maxStack - slot.quantity);
        slot.quantity += take;
        remaining -= take;
        affected.push(slot.instanceId);
      }
    }
  }

  while (remaining > 0) {
    const freeIdx = findNextFreeBagSlotIndex(inv);
    if (freeIdx < 0) {
      return {
        added: affected.length > 0,
        reason: 'Inventory bag is full.',
        affectedInstanceIds: affected,
      };
    }
    const chunk = def.maxStack > 1 ? Math.min(remaining, def.maxStack) : 1;
    const instanceId = `item_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    inv.slots.push({
      instanceId,
      itemId,
      quantity: chunk,
      upgradeLevel,
      isLocked: false,
      isFavorite: false,
      slotIndex: freeIdx,
      obtainedAtMs: Date.now(),
    });
    affected.push(instanceId);
    remaining -= chunk;
  }

  return { added: true, affectedInstanceIds: affected };
}

function countBagItemQuantity(inv: PlayerInventorySnapshot, itemId: string): number {
  return inv.slots.reduce((acc, s) => (s.itemId === itemId ? acc + s.quantity : acc), 0);
}

function consumeBagItemQuantity(inv: PlayerInventorySnapshot, itemId: string, amount: number): boolean {
  if (amount <= 0) return true;
  if (countBagItemQuantity(inv, itemId) < amount) return false;
  let remaining = amount;
  for (let i = inv.slots.length - 1; i >= 0 && remaining > 0; i -= 1) {
    const slot = inv.slots[i];
    if (slot.itemId !== itemId) continue;
    const take = Math.min(remaining, slot.quantity);
    slot.quantity -= take;
    remaining -= take;
    if (slot.quantity <= 0) {
      inv.slots.splice(i, 1);
    }
  }
  return true;
}

function syncInventoryVitalsToRoomPlayer(session: ConnectedClientSession, inv: PlayerInventorySnapshot): void {
  if (!session.roomId) return;
  const room = rooms.get(session.roomId);
  const p = room?.players.get(session.playerId);
  if (!room || !p) return;
  const stats = computeTotalCharacterStats(inv).total;
  const prevRatio = p.maxHp > 0 ? p.hp / p.maxHp : 1;
  p.maxHp = stats.hp;
  p.hp = Math.max(1, Math.min(stats.hp, Math.round(stats.hp * prevRatio)));
  p.maxMana = stats.mana;
  p.mana = Math.min(stats.mana, p.mana);
  p.maxStamina = stats.stamina;
  p.stamina = Math.min(stats.stamina, p.stamina);
}

function buildEquipmentVisualSummary(inv: PlayerInventorySnapshot) {
  const weaponInst = inv.equippedBySlot.Weapon;
  const weaponDef = weaponInst ? ITEM_CATALOG[weaponInst.itemId] : undefined;
  return {
    playerId: inv.playerId,
    weaponItemId: weaponInst?.itemId ?? null,
    weaponType: weaponDef?.weaponType ?? null,
    weaponUpgradeLevel: weaponInst?.upgradeLevel ?? 0,
    armorItemId: inv.equippedBySlot.Armor?.itemId ?? null,
    helmetItemId: inv.equippedBySlot.Helmet?.itemId ?? null,
    glovesItemId: inv.equippedBySlot.Gloves?.itemId ?? null,
    bootsItemId: inv.equippedBySlot.Boots?.itemId ?? null,
    appliedSkinBySlot: inv.appliedSkinBySlot,
  };
}

function getUgsReadiness() {
  return evaluateUgsReadiness({
    projectId: process.env.UGS_PROJECT_ID ?? '',
    environmentName: process.env.UGS_ENVIRONMENT_NAME ?? '',
    relayEnabled: process.env.UGS_RELAY_ENABLED === 'true',
    lobbyEnabled: process.env.UGS_LOBBY_ENABLED === 'true',
    dedicatedServerEndpoint: process.env.DEDICATED_SERVER_ENDPOINT ?? '',
  });
}

function hashRoomPassword(pw: string): string {
  return crypto.createHash('sha256').update(pw).digest('hex');
}

function constantTimePasswordMatches(expectedHash: string, candidate: string): boolean {
  const actualHash = hashRoomPassword(candidate);
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(actualHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sendJson(ws: WebSocket | null, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function createInitialRoomMonsters(
  dungeonId: RoomSettingsConfig['dungeonId'],
  difficulty: RoomSettingsConfig['difficulty']
): NetworkMonsterSnapshot[] {
  const diffMult = difficulty === 'Nightmare' ? 1.55 : difficulty === 'Hard' ? 1.25 : 1.0;

  if (dungeonId === 'sunken_sanctum') {
    return [
      {
        instanceId: 'boss_malakor',
        archetypeId: 'abyssal_sovereign',
        name: 'Malakor, Abyssal Sovereign',
        tier: 'FinalBoss',
        level: 25,
        x: 0,
        z: 6.4,
        yaw: Math.PI,
        hp: Math.round(3400 * diffMult),
        maxHp: Math.round(3400 * diffMult),
        defense: 120,
        aiState: 'Patrol',
        bossPhaseIndex: 1,
        isEnraged: false,
        isBlocking: false,
        isInvulnerable: false,
        telegraphKind: null,
        telegraphProgress01: 0,
      },
      {
        instanceId: 'acolyte_east',
        archetypeId: 'arcane_acolyte',
        name: 'Arcane Sanctum Acolyte',
        tier: 'Normal',
        level: 14,
        x: 5.5,
        z: 4.5,
        yaw: Math.PI,
        hp: Math.round(540 * diffMult),
        maxHp: Math.round(540 * diffMult),
        defense: 40,
        aiState: 'Patrol',
        bossPhaseIndex: 0,
        isEnraged: false,
        isBlocking: false,
        isInvulnerable: false,
        telegraphKind: null,
        telegraphProgress01: 0,
      },
    ];
  }

  return [
    {
      instanceId: 'elite_iron_warden',
      archetypeId: 'ironclad_warden',
      name: 'Ironclad Crypt Warden',
      tier: 'Elite',
      level: 12,
      x: 0,
      z: 5.8,
      yaw: Math.PI,
      hp: Math.round(1450 * diffMult),
      maxHp: Math.round(1450 * diffMult),
      defense: 96,
      aiState: 'Patrol',
      bossPhaseIndex: 0,
      isEnraged: false,
      isBlocking: false,
      isInvulnerable: false,
      telegraphKind: null,
      telegraphProgress01: 0,
    },
    {
      instanceId: 'ghoul_west',
      archetypeId: 'crimson_ghoul',
      name: 'Crypt Ghoul Stalker',
      tier: 'Normal',
      level: 8,
      x: -4.8,
      z: 3.4,
      yaw: Math.PI * 0.85,
      hp: Math.round(480 * diffMult),
      maxHp: Math.round(480 * diffMult),
      defense: 42,
      aiState: 'Patrol',
      bossPhaseIndex: 0,
      isEnraged: false,
      isBlocking: false,
      isInvulnerable: false,
      telegraphKind: null,
      telegraphProgress01: 0,
    },
  ];
}

function broadcastToRoom(room: AuthoritativeRoom, payload: unknown): void {
  const serialized = JSON.stringify(payload);
  for (const player of room.players.values()) {
    const token = tokenByPlayerId.get(player.playerId);
    const session = token ? sessionsByToken.get(token) : undefined;
    if (session?.ws && session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(serialized);
    }
  }
}

function buildPartySnapshot(party: AuthoritativeParty): PartySnapshot {
  return {
    partyId: party.partyId,
    leaderPlayerId: party.leaderPlayerId,
    maxMembers: party.maxMembers,
    members: Array.from(party.members.values()),
    chat: party.chat.slice(-25),
  };
}

function broadcastToParty(party: AuthoritativeParty, payload: unknown): void {
  const serialized = JSON.stringify(payload);
  for (const member of party.members.values()) {
    const token = tokenByPlayerId.get(member.playerId);
    const session = token ? sessionsByToken.get(token) : undefined;
    if (session?.ws && session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(serialized);
    }
  }
}

function serializeRoomState(room: AuthoritativeRoom) {
  return {
    summary: room.summary,
    players: Array.from(room.players.values()),
    monsters: room.monsters,
    lootDrops: room.lootDrops,
    serverTick: room.serverTick,
  };
}

function removePlayerFromRoom(playerId: string, reason: string): void {
  const token = tokenByPlayerId.get(playerId);
  const session = token ? sessionsByToken.get(token) : undefined;
  if (!session || !session.roomId) return;

  const room = rooms.get(session.roomId);
  session.roomId = null;
  if (!room) return;

  const wasOwner = room.summary.ownerPlayerId === playerId;
  room.players.delete(playerId);
  room.summary.playerCount = room.players.size;

  if (room.players.size === 0) {
    rooms.delete(room.summary.roomId);
    return;
  }

  if (wasOwner) {
    const resolution = resolveHostDisconnect({
      policy: room.hostMigrationPolicy,
      remainingPlayerIds: Array.from(room.players.keys()),
    });
    if (resolution.shouldCloseRoom || !resolution.newOwnerPlayerId) {
      broadcastToRoom(room, {
        type: 'room:closed',
        roomId: room.summary.roomId,
        reason: 'Host disconnected and room policy closed the session.',
      });
      for (const rem of room.players.values()) {
        const remToken = tokenByPlayerId.get(rem.playerId);
        const remSession = remToken ? sessionsByToken.get(remToken) : undefined;
        if (remSession) remSession.roomId = null;
      }
      rooms.delete(room.summary.roomId);
      return;
    }

    const newOwner = room.players.get(resolution.newOwnerPlayerId);
    if (newOwner) {
      newOwner.isHost = true;
      room.summary.ownerPlayerId = newOwner.playerId;
      room.summary.ownerNickname = newOwner.nickname;
    }
  }

  broadcastToRoom(room, {
    type: 'room:state',
    reason,
    room: serializeRoomState(room),
  });
}

function removePlayerFromParty(playerId: string): void {
  const token = tokenByPlayerId.get(playerId);
  const session = token ? sessionsByToken.get(token) : undefined;
  if (!session || !session.partyId) return;

  const party = parties.get(session.partyId);
  session.partyId = null;
  if (!party) return;

  party.members.delete(playerId);
  if (party.members.size === 0) {
    parties.delete(party.partyId);
    return;
  }

  if (party.leaderPlayerId === playerId) {
    const nextLeader = Array.from(party.members.values())[0];
    nextLeader.isLeader = true;
    party.leaderPlayerId = nextLeader.playerId;
  }

  broadcastToParty(party, {
    type: 'party:state',
    party: buildPartySnapshot(party),
  });
}

function createLootDropsForMonster(mon: NetworkMonsterSnapshot): NetworkLootDropSnapshot[] {
  const idBase = `${mon.instanceId}_${Date.now()}`;
  if (mon.tier === 'FinalBoss') {
    return [
      {
        dropId: `${idBase}_1`,
        itemId: 'malakor_runeblade',
        itemName: 'Runeblade of the Sovereign',
        rarity: 'Legendary',
        gold: 520,
        exp: 1650,
        x: Number((mon.x - 0.8).toFixed(2)),
        z: Number((mon.z + 0.4).toFixed(2)),
        claimedByPlayerId: null,
      },
      {
        dropId: `${idBase}_2`,
        itemId: 'sovereign_crown_shard',
        itemName: 'Abyssal Crown Fragment',
        rarity: 'Epic',
        gold: 260,
        exp: 600,
        x: Number((mon.x + 0.8).toFixed(2)),
        z: Number((mon.z - 0.3).toFixed(2)),
        claimedByPlayerId: null,
      },
    ];
  }
  if (mon.tier === 'Elite') {
    return [
      {
        dropId: `${idBase}_1`,
        itemId: 'warden_bastion_core',
        itemName: 'Warden Bastion Core',
        rarity: 'Rare',
        gold: 185,
        exp: 440,
        x: Number(mon.x.toFixed(2)),
        z: Number(mon.z.toFixed(2)),
        claimedByPlayerId: null,
      },
    ];
  }
  return [
    {
      dropId: `${idBase}_1`,
      itemId: 'crypt_soul_shard',
      itemName: 'Crypt Soul Shard',
      rarity: 'Uncommon',
      gold: 65,
      exp: 160,
      x: Number(mon.x.toFixed(2)),
      z: Number(mon.z.toFixed(2)),
      claimedByPlayerId: null,
    },
  ];
}

// Authoritative 20Hz Server Simulation Loop (Monster AI + Room Expiration + Reconnect Timeout)
setInterval(() => {
  const now = Date.now();
  const dt = SERVER_TICK_MS / 1000;

  // Check reconnect grace expiration
  for (const session of sessionsByToken.values()) {
    if (session.ws === null && session.reconnectExpiresAtMs !== null && now >= session.reconnectExpiresAtMs) {
      session.reconnectExpiresAtMs = null;
      removePlayerFromRoom(session.playerId, 'reconnect_timeout');
      removePlayerFromParty(session.playerId);
    }
  }

  for (const [roomId, room] of rooms.entries()) {
    if (now >= room.summary.expiresAtMs && room.players.size === 0) {
      rooms.delete(roomId);
      continue;
    }
    if (room.players.size === 0) continue;

    room.serverTick += 1;
    const alivePlayers = Array.from(room.players.values()).filter(
      (p) => p.hp > 0 && p.connectionState === 'Connected'
    );

    for (const mon of room.monsters) {
      if (mon.hp <= 0 || mon.aiState === 'Dead') {
        mon.aiState = 'Dead';
        mon.telegraphKind = null;
        mon.telegraphProgress01 = 0;
        continue;
      }

      if (alivePlayers.length === 0) {
        mon.aiState = 'Patrol';
        mon.telegraphKind = null;
        mon.telegraphProgress01 = 0;
        continue;
      }

      // Find nearest alive connected player
      let nearest = alivePlayers[0];
      let nearestDist = Math.hypot(nearest.x - mon.x, nearest.z - mon.z);
      for (let i = 1; i < alivePlayers.length; i++) {
        const d = Math.hypot(alivePlayers[i].x - mon.x, alivePlayers[i].z - mon.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = alivePlayers[i];
        }
      }

      const activeTelegraph = room.monsterTelegraphTimers.get(mon.instanceId);
      if (activeTelegraph) {
        activeTelegraph.remaining -= dt;
        mon.aiState = 'Attacking';
        mon.telegraphKind = activeTelegraph.kind;
        mon.telegraphProgress01 = Number(
          Math.min(1, Math.max(0, 1 - activeTelegraph.remaining / activeTelegraph.duration)).toFixed(2)
        );
        if (activeTelegraph.remaining <= 0) {
          room.monsterTelegraphTimers.delete(mon.instanceId);
          mon.telegraphKind = null;
          mon.telegraphProgress01 = 0;
          room.monsterAttackCooldowns.set(mon.instanceId, mon.isEnraged ? 1.45 : 2.1);

          // Resolve authoritative monster attack against nearby players
          const baseMonDmg = mon.tier === 'FinalBoss' ? 145 : mon.tier === 'Elite' ? 92 : 55;
          const mult = mon.isEnraged ? 1.3 : 1.0;
          for (const targetPlayer of alivePlayers) {
            const d = Math.hypot(targetPlayer.x - mon.x, targetPlayer.z - mon.z);
            if (d <= activeTelegraph.radius) {
              const reduced = Math.max(12, Math.round(baseMonDmg * mult * (targetPlayer.animState === 'Blocking' ? 0.35 : 0.85)));
              targetPlayer.hp = Math.max(0, targetPlayer.hp - reduced);
              if (targetPlayer.hp === 0) {
                targetPlayer.animState = 'Death';
              }
              broadcastToRoom(room, {
                type: 'combat:player_damaged',
                playerId: targetPlayer.playerId,
                monsterId: mon.instanceId,
                damage: reduced,
                hp: targetPlayer.hp,
                maxHp: targetPlayer.maxHp,
              });
            }
          }
        }
        continue;
      }

      const cd = Math.max(0, (room.monsterAttackCooldowns.get(mon.instanceId) ?? 0) - dt);
      room.monsterAttackCooldowns.set(mon.instanceId, cd);

      const attackRange = mon.tier === 'FinalBoss' ? 3.8 : mon.archetypeId === 'arcane_acolyte' ? 7.6 : 2.7;
      const moveSpeed = (mon.tier === 'FinalBoss' ? 3.4 : 3.0) * (mon.isEnraged ? 1.25 : 1.0);
      mon.yaw = Math.atan2(nearest.x - mon.x, nearest.z - mon.z);

      if (nearestDist > attackRange) {
        mon.aiState = 'Chasing';
        const step = Math.min(nearestDist - attackRange * 0.85, moveSpeed * dt);
        const dirX = (nearest.x - mon.x) / (nearestDist || 1);
        const dirZ = (nearest.z - mon.z) / (nearestDist || 1);
        mon.x = Number((mon.x + dirX * Math.max(0, step)).toFixed(3));
        mon.z = Number((mon.z + dirZ * Math.max(0, step)).toFixed(3));
      } else if (cd <= 0) {
        const dur = mon.tier === 'FinalBoss' ? 1.1 : 0.75;
        const kind = mon.tier === 'FinalBoss' && mon.bossPhaseIndex >= 2 ? 'NovaRing' : 'FrontSlash';
        const radius = kind === 'NovaRing' ? 5.6 : attackRange + 0.9;
        room.monsterTelegraphTimers.set(mon.instanceId, {
          kind,
          duration: dur,
          remaining: dur,
          radius,
        });
        mon.aiState = 'Attacking';
        mon.telegraphKind = kind;
        mon.telegraphProgress01 = 0;
      } else {
        mon.aiState = 'Idle';
      }
    }

    broadcastToRoom(room, {
      type: 'room:sync_snapshot',
      serverTick: room.serverTick,
      serverTimeMs: now,
      players: Array.from(room.players.values()),
      monsters: room.monsters,
      lootDrops: room.lootDrops,
    });
  }
}, SERVER_TICK_MS);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/multiplayer/status', (_req, res) => {
    const ugs = getUgsReadiness();
    res.json({
      serverOnline: true,
      architecture: 'Authoritative Node WebSocket Sandbox + Unity NGO/UGS Architecture',
      tickHz: Math.round(1000 / SERVER_TICK_MS),
      activeRooms: rooms.size,
      activeSessions: sessionsByToken.size,
      ugsReadiness: ugs,
      serverTimeMs: Date.now(),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/multiplayer' });

  wss.on('connection', (ws) => {
    let boundToken: string | null = null;

    const getSession = (): ConnectedClientSession | null => {
      if (!boundToken) return null;
      return sessionsByToken.get(boundToken) ?? null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', code: 'invalid_json', message: 'Malformed JSON payload.' });
        return;
      }

      const now = Date.now();
      const type = String(msg.type ?? '');

      if (type === 'ping') {
        sendJson(ws, {
          type: 'pong',
          clientTimeMs: Number(msg.clientTimeMs ?? now),
          serverTimeMs: now,
        });
        return;
      }

      if (type === 'auth:login') {
        const playerId = String(msg.playerId ?? '').trim();
        const nickname = String(msg.nickname ?? '').trim();
        const avatarPresetId = String(msg.avatarPresetId ?? 'preset_sentinel').trim();
        const characterId = String(msg.characterId ?? 'warrior') as MultiplayerRpgClassId;
        const level = Math.max(1, Math.min(60, Number(msg.level ?? 1)));
        const region = (String(msg.region ?? 'ap-southeast') as ServerRegionId) || 'ap-southeast';
        const firebaseUid = msg.firebaseUid ? String(msg.firebaseUid) : undefined;

        if (!playerId || nickname.length < 2) {
          sendJson(ws, {
            type: 'auth:error',
            message: 'Valid Player ID and Nickname are required (no passwords accepted over WS).',
          });
          return;
        }

        const existingToken = tokenByPlayerId.get(playerId);
        if (existingToken) {
          const old = sessionsByToken.get(existingToken);
          if (old && old.ws && old.ws !== ws) {
            sendJson(old.ws, {
              type: 'session:replaced',
              message: 'Session authenticated from a newer connection.',
            });
            old.ws.close();
          }
          sessionsByToken.delete(existingToken);
        }

        const sessionToken = crypto.randomUUID();
        const session: ConnectedClientSession = {
          sessionToken,
          playerId,
          nickname,
          avatarPresetId,
          characterId: ['warrior', 'mage', 'archer', 'rogue'].includes(characterId)
            ? characterId
            : 'warrior',
          level,
          firebaseUid,
          region,
          roomId: null,
          partyId: null,
          ws,
          lastSeenMs: now,
          reconnectExpiresAtMs: null,
          moveBucket: { timestampsMs: [] },
          combatBucket: { timestampsMs: [] },
          chatBucket: { timestampsMs: [] },
          economyBucket: { timestampsMs: [] },
          lastAttackAtByKind: {
            basic: 0,
            heavy: 0,
            skill1: 0,
            skill2: 0,
            skill3: 0,
            ultimate: 0,
          },
        };

        sessionsByToken.set(sessionToken, session);
        tokenByPlayerId.set(playerId, sessionToken);
        boundToken = sessionToken;

        const playerInv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const playerEcon = getOrCreatePlayerEconomy(session.playerId);
        playerInv.gold = playerEcon.gold;

        sendJson(ws, {
          type: 'auth:ok',
          sessionToken,
          profile: {
            playerId: session.playerId,
            nickname: session.nickname,
            avatarPresetId: session.avatarPresetId,
            characterId: session.characterId,
            level: session.level,
            firebaseUid: session.firebaseUid,
          },
          ugsReadiness: getUgsReadiness(),
          pendingInvites: pendingInvitesByTarget.get(session.playerId) ?? [],
          inventory: playerInv,
          inventoryStats: computeTotalCharacterStats(playerInv),
          economy: serializeEconomySnapshot(playerEcon),
        });
        return;
      }

      if (type === 'auth:reconnect') {
        const sessionToken = String(msg.sessionToken ?? '').trim();
        const prevSession = sessionsByToken.get(sessionToken);
        if (!prevSession) {
          sendJson(ws, {
            type: 'reconnect:failed',
            message: 'Session expired or invalid. Please sign in again.',
          });
          return;
        }

        prevSession.ws = ws;
        prevSession.lastSeenMs = now;
        prevSession.reconnectExpiresAtMs = null;
        boundToken = sessionToken;

        let recoveredRoom = null;
        if (prevSession.roomId) {
          const room = rooms.get(prevSession.roomId);
          const playerState = room?.players.get(prevSession.playerId);
          if (room && playerState) {
            playerState.connectionState = 'Connected';
            recoveredRoom = serializeRoomState(room);
            broadcastToRoom(room, {
              type: 'room:state',
              reason: 'player_reconnected',
              room: recoveredRoom,
            });
          } else {
            prevSession.roomId = null;
          }
        }

        let recoveredParty: PartySnapshot | null = null;
        if (prevSession.partyId) {
          const party = parties.get(prevSession.partyId);
          const pm = party?.members.get(prevSession.playerId);
          if (party && pm) {
            pm.connectionState = 'Connected';
            recoveredParty = buildPartySnapshot(party);
            broadcastToParty(party, {
              type: 'party:state',
              party: recoveredParty,
            });
          } else {
            prevSession.partyId = null;
          }
        }

        const recoveredInv = getOrCreatePlayerInventory(
          prevSession.playerId,
          prevSession.characterId,
          prevSession.level
        );
        const recoveredEcon = getOrCreatePlayerEconomy(prevSession.playerId);
        recoveredInv.gold = recoveredEcon.gold;

        sendJson(ws, {
          type: 'reconnect:ok',
          sessionToken,
          room: recoveredRoom,
          party: recoveredParty,
          inventory: recoveredInv,
          inventoryStats: computeTotalCharacterStats(recoveredInv),
          economy: serializeEconomySnapshot(recoveredEcon),
        });
        return;
      }

      const session = getSession();
      if (!session) {
        sendJson(ws, { type: 'error', code: 'unauthenticated', message: 'Authenticate before sending multiplayer requests.' });
        return;
      }
      session.lastSeenMs = now;

      if (type === 'region:set') {
        const nextRegion = String(msg.region ?? 'ap-southeast') as ServerRegionId;
        if (['ap-southeast', 'us-east', 'eu-west'].includes(nextRegion)) {
          session.region = nextRegion;
        }
        sendJson(ws, { type: 'region:ok', region: session.region });
        return;
      }

      if (type === 'room:list') {
        const regionFilter = msg.region ? String(msg.region) : session.region;
        const list = Array.from(rooms.values())
          .map((r) => r.summary)
          .filter((s) => s.visibility === 'Public' && s.region === regionFilter && now < s.expiresAtMs);
        sendJson(ws, { type: 'room:list_ok', rooms: list });
        return;
      }

      if (type === 'room:create') {
        const settings = msg.settings as RoomSettingsConfig;
        const check = validateRoomSettings(settings);
        if (!check.valid) {
          sendJson(ws, { type: 'room:error', message: check.error });
          return;
        }
        if (session.roomId) {
          removePlayerFromRoom(session.playerId, 'switched_room');
        }

        let roomId = generateRoomCode();
        while (rooms.has(roomId)) roomId = generateRoomCode();

        const vitals = computeClassMaxVitals(session.characterId, session.level);
        const hostPlayer: NetworkPlayerState = {
          networkId: `net_${session.playerId}`,
          playerId: session.playerId,
          nickname: session.nickname,
          avatarPresetId: session.avatarPresetId,
          characterId: session.characterId,
          level: session.level,
          isHost: true,
          isReady: true,
          connectionState: 'Connected',
          pingMs: 18,
          x: -2.2,
          z: -4.2,
          yaw: 0,
          animState: 'Idle',
          hp: vitals.maxHp,
          maxHp: vitals.maxHp,
          mana: vitals.maxMana,
          maxMana: vitals.maxMana,
          stamina: vitals.maxStamina,
          maxStamina: vitals.maxStamina,
          lastServerSeq: 0,
        };

        const summary: RoomSummary = {
          roomId,
          roomName: settings.roomName.trim(),
          hasPassword: Boolean(settings.password && settings.password.trim().length > 0),
          visibility: settings.visibility,
          dungeonId: settings.dungeonId,
          difficulty: settings.difficulty,
          ownerPlayerId: session.playerId,
          ownerNickname: session.nickname,
          playerCount: 1,
          maxPlayers: settings.maxPlayers,
          region: session.region,
          inCombat: true,
          createdAtMs: now,
          expiresAtMs: now + Math.max(5, settings.expirationMinutes || 30) * 60_000,
        };

        const room: AuthoritativeRoom = {
          summary,
          passwordHash:
            settings.password && settings.password.trim().length > 0
              ? hashRoomPassword(settings.password.trim())
              : null,
          hostMigrationPolicy: settings.hostMigrationPolicy ?? 'MigrateToOldestClient',
          players: new Map([[session.playerId, hostPlayer]]),
          monsters: createInitialRoomMonsters(settings.dungeonId, settings.difficulty),
          lootDrops: [],
          bossPhaseTriggered: new Set<number>([1]),
          monsterAttackCooldowns: new Map(),
          monsterTelegraphTimers: new Map(),
          serverTick: 1,
        };

        rooms.set(roomId, room);
        session.roomId = roomId;

        sendJson(ws, {
          type: 'room:joined',
          room: serializeRoomState(room),
        });
        return;
      }

      if (type === 'room:join' || type === 'room:quick_match') {
        let targetRoom: AuthoritativeRoom | undefined;
        if (type === 'room:quick_match') {
          targetRoom = Array.from(rooms.values()).find(
            (r) =>
              r.summary.visibility === 'Public' &&
              !r.summary.hasPassword &&
              r.summary.region === session.region &&
              r.players.size < r.summary.maxPlayers &&
              now < r.summary.expiresAtMs
          );
          if (!targetRoom) {
            sendJson(ws, {
              type: 'matchmaking:none_found',
              message: `No open Public rooms active in region ${session.region}. Create a room or connect a second client.`,
            });
            return;
          }
        } else {
          const roomId = String(msg.roomId ?? '').trim().toUpperCase();
          targetRoom = rooms.get(roomId);
          if (!targetRoom || now >= targetRoom.summary.expiresAtMs) {
            sendJson(ws, { type: 'room:error', code: 'ROOM_NOT_FOUND', message: `Room ${roomId || '(empty)'} not found or expired.` });
            return;
          }
          if (targetRoom.passwordHash) {
            const pw = String(msg.password ?? '').trim();
            if (!pw || !constantTimePasswordMatches(targetRoom.passwordHash, pw)) {
              sendJson(ws, { type: 'room:error', code: 'INVALID_PASSWORD', message: 'Invalid room password.' });
              return;
            }
          }
        }

        if (targetRoom.players.size >= targetRoom.summary.maxPlayers && !targetRoom.players.has(session.playerId)) {
          sendJson(ws, { type: 'room:error', code: 'ROOM_FULL', message: 'Room has reached maximum capacity.' });
          return;
        }

        if (session.roomId && session.roomId !== targetRoom.summary.roomId) {
          removePlayerFromRoom(session.playerId, 'switched_room');
        }

        const slotIdx = targetRoom.players.size;
        const vitals = computeClassMaxVitals(session.characterId, session.level);
        const joinedPlayer: NetworkPlayerState = {
          networkId: `net_${session.playerId}`,
          playerId: session.playerId,
          nickname: session.nickname,
          avatarPresetId: session.avatarPresetId,
          characterId: session.characterId,
          level: session.level,
          isHost: targetRoom.summary.ownerPlayerId === session.playerId,
          isReady: true,
          connectionState: 'Connected',
          pingMs: 22,
          x: -2.2 + slotIdx * 2.1,
          z: -4.2,
          yaw: 0,
          animState: 'Idle',
          hp: vitals.maxHp,
          maxHp: vitals.maxHp,
          mana: vitals.maxMana,
          maxMana: vitals.maxMana,
          stamina: vitals.maxStamina,
          maxStamina: vitals.maxStamina,
          lastServerSeq: 0,
        };

        targetRoom.players.set(session.playerId, joinedPlayer);
        targetRoom.summary.playerCount = targetRoom.players.size;
        session.roomId = targetRoom.summary.roomId;

        sendJson(ws, {
          type: 'room:joined',
          room: serializeRoomState(targetRoom),
        });
        broadcastToRoom(targetRoom, {
          type: 'room:state',
          reason: 'player_joined',
          room: serializeRoomState(targetRoom),
        });
        return;
      }

      if (type === 'room:leave') {
        removePlayerFromRoom(session.playerId, 'player_left');
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (type === 'room:kick') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (!room || room.summary.ownerPlayerId !== session.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Only the Room Owner can kick players.' });
          return;
        }
        const targetPlayerId = String(msg.targetPlayerId ?? '').trim();
        if (targetPlayerId === session.playerId || !room.players.has(targetPlayerId)) return;

        const targetToken = tokenByPlayerId.get(targetPlayerId);
        const targetSession = targetToken ? sessionsByToken.get(targetToken) : undefined;
        removePlayerFromRoom(targetPlayerId, 'player_kicked');
        if (targetSession) {
          sendJson(targetSession.ws, { type: 'room:kicked', message: 'You were removed by the Room Host.' });
        }
        return;
      }

      if (type === 'room:close') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (!room || room.summary.ownerPlayerId !== session.playerId) {
          sendJson(ws, { type: 'room:error', message: 'Only the Room Owner can close the room.' });
          return;
        }
        broadcastToRoom(room, {
          type: 'room:closed',
          roomId: room.summary.roomId,
          reason: 'Room closed by Owner.',
        });
        for (const p of room.players.values()) {
          const pToken = tokenByPlayerId.get(p.playerId);
          const pSession = pToken ? sessionsByToken.get(pToken) : undefined;
          if (pSession) pSession.roomId = null;
        }
        rooms.delete(room.summary.roomId);
        return;
      }

      if (type === 'room:reset_encounter') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (!room || room.summary.ownerPlayerId !== session.playerId) return;
        room.monsters = createInitialRoomMonsters(room.summary.dungeonId, room.summary.difficulty);
        room.lootDrops = [];
        room.bossPhaseTriggered = new Set([1]);
        room.monsterAttackCooldowns.clear();
        room.monsterTelegraphTimers.clear();
        for (const p of room.players.values()) {
          p.hp = p.maxHp;
          p.mana = p.maxMana;
          p.stamina = p.maxStamina;
          p.animState = 'Idle';
        }
        broadcastToRoom(room, {
          type: 'room:state',
          reason: 'encounter_reset',
          room: serializeRoomState(room),
        });
        return;
      }

      if (type === 'player:select_character') {
        const nextClass = String(msg.characterId ?? 'warrior') as MultiplayerRpgClassId;
        if (!['warrior', 'mage', 'archer', 'rogue'].includes(nextClass)) return;
        session.characterId = nextClass;
        const playerInv = getOrCreatePlayerInventory(session.playerId, nextClass, session.level);
        const totalStats = computeTotalCharacterStats(playerInv);
        const vitals = computeClassMaxVitals(nextClass, session.level);

        if (session.roomId) {
          const room = rooms.get(session.roomId);
          const p = room?.players.get(session.playerId);
          if (room && p) {
            p.characterId = nextClass;
            p.maxHp = totalStats.total.hp || vitals.maxHp;
            p.hp = p.maxHp;
            p.maxMana = totalStats.total.mana || vitals.maxMana;
            p.mana = p.maxMana;
            p.maxStamina = totalStats.total.stamina || vitals.maxStamina;
            p.stamina = p.maxStamina;
            broadcastToRoom(room, {
              type: 'room:state',
              reason: 'character_changed',
              room: serializeRoomState(room),
            });
          }
        }
        if (session.partyId) {
          const party = parties.get(session.partyId);
          const pm = party?.members.get(session.playerId);
          if (party && pm) {
            pm.characterId = nextClass;
            broadcastToParty(party, { type: 'party:state', party: buildPartySnapshot(party) });
          }
        }
        sendJson(ws, {
          type: 'inventory:state',
          inventory: playerInv,
          inventoryStats: totalStats,
        });
        return;
      }

      if (type === 'player:move') {
        if (!checkSlidingWindowRateLimit(session.moveBucket, now, 1000, 35)) {
          return;
        }
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        const p = room?.players.get(session.playerId);
        if (!room || !p || p.hp <= 0) return;

        const vitals = computeClassMaxVitals(p.characterId, p.level);
        const moveCheck = validatePlayerMoveDelta({
          prevX: p.x,
          prevZ: p.z,
          nextX: Number(msg.x ?? p.x),
          nextZ: Number(msg.z ?? p.z),
          dtSec: Number(msg.dtSec ?? 0.05),
          maxMoveSpeedMetersPerSec: vitals.moveSpeed,
          arenaRadius: ARENA_RADIUS,
        });

        p.x = moveCheck.clampedX;
        p.z = moveCheck.clampedZ;
        p.yaw = Number(msg.yaw ?? p.yaw);
        p.animState = String(msg.animState ?? 'Idle').slice(0, 24);
        p.pingMs = Math.max(4, Math.min(999, Number(msg.pingMs ?? p.pingMs)));
        p.lastServerSeq += 1;

        if (moveCheck.flaggedSpeedHack) {
          sendJson(ws, {
            type: 'security:warning',
            code: 'MOVEMENT_CLAMPED',
            message: 'Server corrected excessive movement delta.',
            x: p.x,
            z: p.z,
          });
        }
        return;
      }

      if (type === 'combat:attack_request') {
        if (!checkSlidingWindowRateLimit(session.combatBucket, now, 1000, 8)) {
          sendJson(ws, { type: 'security:warning', code: 'RATE_LIMITED', message: 'Combat request rate limited by server.' });
          return;
        }
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        const p = room?.players.get(session.playerId);
        if (!room || !p || p.hp <= 0) return;

        const attackKind = (String(msg.attackKind ?? 'basic') as NetAttackKind);
        const targetId = String(msg.targetMonsterId ?? '');
        const mon = room.monsters.find((m) => m.instanceId === targetId) ?? room.monsters.find((m) => m.hp > 0);
        if (!mon || mon.hp <= 0 || mon.aiState === 'Dead') return;

        // Server-side cooldown check
        const cooldownMs: Record<NetAttackKind, number> = {
          basic: 280,
          heavy: 1800,
          skill1: 3000,
          skill2: 4500,
          skill3: 6000,
          ultimate: 12000,
        };
        const minCd = cooldownMs[attackKind] ?? 300;
        if (now - session.lastAttackAtByKind[attackKind] < minCd) {
          sendJson(ws, {
            type: 'combat:damage_event',
            event: {
              eventId: `rej_${now}`,
              attackerPlayerId: p.playerId,
              attackerNickname: p.nickname,
              targetMonsterId: mon.instanceId,
              attackKind,
              finalDamage: 0,
              isCritical: false,
              wasBlocked: false,
              guardBroken: false,
              rejectedReason: 'COOLDOWN_NOT_READY',
              serverTick: room.serverTick,
            },
          });
          return;
        }

        // Server-side range validation
        const dist = Math.hypot(mon.x - p.x, mon.z - p.z);
        const maxReach = p.characterId === 'mage' || p.characterId === 'archer' ? 14.5 : 4.8;
        if (dist > maxReach) {
          sendJson(ws, {
            type: 'combat:damage_event',
            event: {
              eventId: `rng_${now}`,
              attackerPlayerId: p.playerId,
              attackerNickname: p.nickname,
              targetMonsterId: mon.instanceId,
              attackKind,
              finalDamage: 0,
              isCritical: false,
              wasBlocked: false,
              guardBroken: false,
              rejectedReason: 'OUT_OF_RANGE',
              serverTick: room.serverTick,
            },
          });
          return;
        }

        if (mon.isInvulnerable) {
          broadcastToRoom(room, {
            type: 'combat:damage_event',
            event: {
              eventId: `inv_${now}`,
              attackerPlayerId: p.playerId,
              attackerNickname: p.nickname,
              targetMonsterId: mon.instanceId,
              attackKind,
              finalDamage: 0,
              isCritical: false,
              wasBlocked: true,
              guardBroken: false,
              rejectedReason: 'BOSS_PHASE_INVULNERABLE',
              serverTick: room.serverTick,
            },
          });
          return;
        }

        session.lastAttackAtByKind[attackKind] = now;
        p.yaw = Math.atan2(mon.x - p.x, mon.z - p.z);
        p.animState = attackKind === 'ultimate' ? 'Ultimate' : attackKind === 'heavy' ? 'HeavyAttack' : 'Attack';

        // Server-authoritative damage formula incorporating Stage 9 equipped Weapon/Armor/Accessories
        const playerInv = getOrCreatePlayerInventory(session.playerId, p.characterId, p.level);
        const totalInvStats = computeTotalCharacterStats(playerInv).total;
        const skillMult: Record<NetAttackKind, number> = {
          basic: 1.0,
          heavy: 1.85,
          skill1: 1.55,
          skill2: 1.7,
          skill3: 2.1,
          ultimate: 3.1,
        };
        const isCritical = Math.random() < Math.min(0.85, totalInvStats.criticalChance / 100);
        const guardBroken = mon.isBlocking && (attackKind === 'heavy' || attackKind === 'skill2');
        if (guardBroken) mon.isBlocking = false;
        const wasBlocked = mon.isBlocking && !guardBroken;
        const critMult = isCritical ? Math.max(1.5, totalInvStats.criticalDamage / 100) : 1.0;
        const tierBonus =
          mon.tier === 'FinalBoss' || mon.tier === 'MiniBoss'
            ? 1 + totalInvStats.bossDamageBonus / 100
            : 1 + totalInvStats.monsterDamageBonus / 100;
        const raw =
          (totalInvStats.attack + totalInvStats.elementalDamage * 0.45) *
          (skillMult[attackKind] ?? 1.0) *
          critMult *
          tierBonus;
        const defFactor = 180 / (180 + mon.defense);
        const blockFactor = wasBlocked ? 0.45 : 1.0;
        const finalDamage = Math.max(10, Math.round(raw * defFactor * blockFactor));

        mon.hp = Math.max(0, mon.hp - finalDamage);
        if (mon.hp <= 0) {
          mon.aiState = 'Dead';
          mon.telegraphKind = null;
          mon.telegraphProgress01 = 0;
          room.lootDrops.push(...createLootDropsForMonster(mon));
          if (mon.tier === 'FinalBoss') {
            for (const participant of room.players.values()) {
              const pEcon = getOrCreatePlayerEconomy(participant.playerId);
              pEcon.verifiedCompletedQuestIds.add('qst_sovereign_fall');
            }
          } else if (mon.tier === 'Elite') {
            for (const participant of room.players.values()) {
              const pEcon = getOrCreatePlayerEconomy(participant.playerId);
              pEcon.verifiedCompletedQuestIds.add('qst_crypt_purge');
            }
          }
        } else if (mon.tier === 'FinalBoss') {
          const pct = (mon.hp / mon.maxHp) * 100;
          if (pct <= 65 && !room.bossPhaseTriggered.has(2)) {
            room.bossPhaseTriggered.add(2);
            mon.bossPhaseIndex = 2;
            mon.isInvulnerable = true;
            setTimeout(() => {
              mon.isInvulnerable = false;
            }, 1200);
          } else if (pct <= 30 && !room.bossPhaseTriggered.has(3)) {
            room.bossPhaseTriggered.add(3);
            mon.bossPhaseIndex = 3;
            mon.isInvulnerable = true;
            setTimeout(() => {
              mon.isInvulnerable = false;
            }, 1350);
          }
          if (pct <= 20) {
            mon.isEnraged = true;
          }
        }

        broadcastToRoom(room, {
          type: 'combat:damage_event',
          event: {
            eventId: `dmg_${room.serverTick}_${now}`,
            attackerPlayerId: p.playerId,
            attackerNickname: p.nickname,
            targetMonsterId: mon.instanceId,
            attackKind,
            finalDamage,
            isCritical,
            wasBlocked,
            guardBroken,
            serverTick: room.serverTick,
          },
          monsters: room.monsters,
          lootDrops: room.lootDrops,
        });
        return;
      }

      if (type === 'loot:claim') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (!room) return;
        const dropId = String(msg.dropId ?? '');
        const drop = room.lootDrops.find((d) => d.dropId === dropId);
        if (!drop || drop.claimedByPlayerId) return;
        drop.claimedByPlayerId = session.playerId;
        broadcastToRoom(room, {
          type: 'loot:claimed',
          dropId: drop.dropId,
          claimedByPlayerId: session.playerId,
          claimedByNickname: session.nickname,
          itemName: drop.itemName,
          gold: drop.gold,
          exp: drop.exp,
        });
        return;
      }

      if (type === 'party:create') {
        if (session.partyId) removePlayerFromParty(session.playerId);
        const maxMembers = Math.max(2, Math.min(4, Number(msg.maxMembers ?? 4)));
        const partyId = `PTY-${generateRoomCode()}`;
        const party: AuthoritativeParty = {
          partyId,
          leaderPlayerId: session.playerId,
          maxMembers,
          members: new Map([
            [
              session.playerId,
              {
                playerId: session.playerId,
                nickname: session.nickname,
                level: session.level,
                characterId: session.characterId,
                isLeader: true,
                isReady: true,
                connectionState: 'Connected',
              },
            ],
          ]),
          chat: [],
        };
        parties.set(partyId, party);
        session.partyId = partyId;
        sendJson(ws, { type: 'party:state', party: buildPartySnapshot(party) });
        return;
      }

      if (type === 'party:invite') {
        if (!session.partyId) {
          sendJson(ws, { type: 'party:error', message: 'Create a party before sending invitations.' });
          return;
        }
        const party = parties.get(session.partyId);
        if (!party || party.leaderPlayerId !== session.playerId) {
          sendJson(ws, { type: 'party:error', message: 'Only the Party Leader can invite players.' });
          return;
        }
        const targetQuery = String(msg.targetPlayerId ?? '').trim();
        const targetToken =
          tokenByPlayerId.get(targetQuery) ??
          Array.from(sessionsByToken.values()).find(
            (s) => s.nickname.toLowerCase() === targetQuery.toLowerCase()
          )?.sessionToken;
        const targetSession = targetToken ? sessionsByToken.get(targetToken) : undefined;
        if (!targetSession) {
          sendJson(ws, { type: 'party:error', message: `Player "${targetQuery}" is not connected.` });
          return;
        }
        if (targetSession.playerId === session.playerId) return;

        const invite: PartyInvitationItem = {
          inviteId: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          partyId: party.partyId,
          fromPlayerId: session.playerId,
          fromNickname: session.nickname,
          toPlayerId: targetSession.playerId,
          createdAtMs: now,
        };
        const list = pendingInvitesByTarget.get(targetSession.playerId) ?? [];
        pendingInvitesByTarget.set(targetSession.playerId, [...list.filter((i) => i.partyId !== party.partyId), invite]);

        sendJson(targetSession.ws, {
          type: 'party:invited',
          invite,
        });
        sendJson(ws, {
          type: 'party:invite_sent',
          toNickname: targetSession.nickname,
          toPlayerId: targetSession.playerId,
        });
        return;
      }

      if (type === 'party:respond_invite') {
        const inviteId = String(msg.inviteId ?? '');
        const accept = Boolean(msg.accept);
        const invites = pendingInvitesByTarget.get(session.playerId) ?? [];
        const invite = invites.find((i) => i.inviteId === inviteId);
        pendingInvitesByTarget.set(
          session.playerId,
          invites.filter((i) => i.inviteId !== inviteId)
        );

        if (!invite || !accept) {
          sendJson(ws, { type: 'party:invite_declined', inviteId });
          return;
        }

        const party = parties.get(invite.partyId);
        if (!party) {
          sendJson(ws, { type: 'party:error', message: 'Party no longer exists.' });
          return;
        }
        if (party.members.size >= party.maxMembers) {
          sendJson(ws, { type: 'party:error', message: 'Party is already full.' });
          return;
        }

        if (session.partyId) removePlayerFromParty(session.playerId);
        session.partyId = party.partyId;
        party.members.set(session.playerId, {
          playerId: session.playerId,
          nickname: session.nickname,
          level: session.level,
          characterId: session.characterId,
          isLeader: false,
          isReady: false,
          connectionState: 'Connected',
        });
        broadcastToParty(party, { type: 'party:state', party: buildPartySnapshot(party) });
        return;
      }

      if (type === 'party:toggle_ready') {
        if (!session.partyId) return;
        const party = parties.get(session.partyId);
        const pm = party?.members.get(session.playerId);
        if (!party || !pm) return;
        pm.isReady = !pm.isReady;
        broadcastToParty(party, { type: 'party:state', party: buildPartySnapshot(party) });
        return;
      }

      if (type === 'party:chat') {
        if (!checkSlidingWindowRateLimit(session.chatBucket, now, 3000, 5)) return;
        if (!session.partyId) return;
        const party = parties.get(session.partyId);
        if (!party) return;
        const text = String(msg.text ?? '').trim().slice(0, 140);
        if (!text) return;
        party.chat.push({
          id: `msg_${now}_${Math.random().toString(36).slice(2, 5)}`,
          senderPlayerId: session.playerId,
          senderNickname: session.nickname,
          text,
          sentAtMs: now,
        });
        if (party.chat.length > 40) party.chat = party.chat.slice(-40);
        broadcastToParty(party, { type: 'party:state', party: buildPartySnapshot(party) });
        return;
      }

      if (type === 'party:kick') {
        if (!session.partyId) return;
        const party = parties.get(session.partyId);
        if (!party || party.leaderPlayerId !== session.playerId) {
          sendJson(ws, { type: 'party:error', message: 'Only the Party Leader can kick members.' });
          return;
        }
        const targetId = String(msg.targetPlayerId ?? '');
        if (targetId === session.playerId || !party.members.has(targetId)) return;
        const tToken = tokenByPlayerId.get(targetId);
        const tSession = tToken ? sessionsByToken.get(tToken) : undefined;
        removePlayerFromParty(targetId);
        if (tSession) {
          sendJson(tSession.ws, { type: 'party:kicked', message: 'Removed from party by Leader.' });
        }
        return;
      }

      if (type === 'party:leave') {
        removePlayerFromParty(session.playerId);
        sendJson(ws, { type: 'party:left' });
        return;
      }

      if (type === 'party:disband') {
        if (!session.partyId) return;
        const party = parties.get(session.partyId);
        if (!party || party.leaderPlayerId !== session.playerId) {
          sendJson(ws, { type: 'party:error', message: 'Only the Party Leader can disband.' });
          return;
        }
        broadcastToParty(party, { type: 'party:disbanded' });
        for (const m of party.members.values()) {
          const mTok = tokenByPlayerId.get(m.playerId);
          const mSes = mTok ? sessionsByToken.get(mTok) : undefined;
          if (mSes) mSes.partyId = null;
        }
        parties.delete(party.partyId);
        return;
      }

      // =====================================================================
      // STAGE 9: SERVER-AUTHORITATIVE INVENTORY, EQUIPMENT, UPGRADES, SKINS & LOOT
      // =====================================================================
      if (type === 'inventory:sync_request') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        sendJson(ws, {
          type: 'inventory:state',
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'inventory:set_level') {
        const nextLevel = Math.max(1, Math.min(60, Math.round(Number(msg.level ?? session.level))));
        session.level = nextLevel;
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, nextLevel);
        syncInventoryVitalsToRoomPlayer(session, inv);
        sendJson(ws, {
          type: 'inventory:state',
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'inventory:move') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const targetSlotIndex = Math.round(Number(msg.targetSlotIndex ?? -1));
        if (targetSlotIndex < 0 || targetSlotIndex >= inv.capacity) {
          sendJson(ws, { type: 'inventory:error', message: 'Invalid target slot index.' });
          return;
        }
        const source = inv.slots.find((s) => s.instanceId === instanceId);
        if (!source) {
          sendJson(ws, { type: 'inventory:error', message: 'Item ownership check failed.' });
          return;
        }
        const occupant = inv.slots.find((s) => s.slotIndex === targetSlotIndex && s.instanceId !== source.instanceId);
        const def = ITEM_CATALOG[source.itemId];
        if (occupant && def && occupant.itemId === source.itemId && def.maxStack > 1 && occupant.quantity < def.maxStack) {
          const moveQty = Math.min(source.quantity, def.maxStack - occupant.quantity);
          occupant.quantity += moveQty;
          source.quantity -= moveQty;
          if (source.quantity <= 0) {
            inv.slots = inv.slots.filter((s) => s.instanceId !== source.instanceId);
          }
        } else {
          const oldSlot = source.slotIndex;
          source.slotIndex = targetSlotIndex;
          if (occupant) {
            occupant.slotIndex = oldSlot;
          }
        }
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:split') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const splitAmount = Math.max(1, Math.round(Number(msg.amount ?? 1)));
        const source = inv.slots.find((s) => s.instanceId === instanceId);
        if (!source) {
          sendJson(ws, { type: 'inventory:error', message: 'Item not found in inventory.' });
          return;
        }
        const def = ITEM_CATALOG[source.itemId];
        if (!def || def.maxStack <= 1 || source.quantity <= 1 || splitAmount >= source.quantity) {
          sendJson(ws, { type: 'inventory:error', message: 'Cannot split non-stackable or invalid quantity.' });
          return;
        }
        const freeIdx = findNextFreeBagSlotIndex(inv);
        if (freeIdx < 0) {
          sendJson(ws, { type: 'inventory:error', message: 'Inventory full. Expand bag before splitting.' });
          return;
        }
        source.quantity -= splitAmount;
        inv.slots.push({
          instanceId: `item_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
          itemId: source.itemId,
          quantity: splitAmount,
          upgradeLevel: source.upgradeLevel,
          isLocked: false,
          isFavorite: false,
          slotIndex: freeIdx,
          obtainedAtMs: Date.now(),
        });
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:toggle_flag') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const flag = String(msg.flag ?? '');
        let target: InventoryItemInstance | undefined = inv.slots.find((s) => s.instanceId === instanceId);
        if (!target) {
          for (const slotKey of ALL_EQUIPMENT_SLOTS) {
            const eq = inv.equippedBySlot[slotKey];
            if (eq && eq.instanceId === instanceId) {
              target = eq;
              break;
            }
          }
        }
        if (!target) return;
        if (flag === 'lock') target.isLocked = !target.isLocked;
        if (flag === 'favorite') target.isFavorite = !target.isFavorite;
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:use') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const slot = inv.slots.find((s) => s.instanceId === instanceId);
        if (!slot) {
          sendJson(ws, { type: 'inventory:error', message: 'Consumable not found in inventory.' });
          return;
        }
        const def = ITEM_CATALOG[slot.itemId];
        if (!def || def.category !== 'Consumables' || !def.consumeEffect) {
          sendJson(ws, { type: 'inventory:error', message: 'Only Consumables can be used from bag.' });
          return;
        }
        slot.quantity -= 1;
        if (slot.quantity <= 0) {
          inv.slots = inv.slots.filter((s) => s.instanceId !== slot.instanceId);
        }
        if (session.roomId) {
          const room = rooms.get(session.roomId);
          const p = room?.players.get(session.playerId);
          if (room && p && p.hp > 0) {
            p.hp = Math.min(p.maxHp, p.hp + def.consumeEffect.healHp);
            p.mana = Math.min(p.maxMana, p.mana + def.consumeEffect.restoreMana);
            p.stamina = Math.min(p.maxStamina, p.stamina + def.consumeEffect.restoreStamina);
          }
        }
        sendJson(ws, {
          type: 'inventory:consumed',
          itemName: def.name,
          effect: def.consumeEffect,
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'inventory:discard') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const slot = inv.slots.find((s) => s.instanceId === instanceId);
        if (!slot) return;
        const def = ITEM_CATALOG[slot.itemId];
        if (slot.isLocked || def?.category === 'QuestItems') {
          sendJson(ws, { type: 'inventory:error', message: 'Locked items and Quest Items cannot be discarded.' });
          return;
        }
        inv.slots = inv.slots.filter((s) => s.instanceId !== instanceId);
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:expand') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const expandCost = 250;
        if (inv.capacity >= inv.maxCapacity) {
          sendJson(ws, { type: 'inventory:error', message: `Maximum capacity (${inv.maxCapacity}) reached.` });
          return;
        }
        if (inv.gold < expandCost) {
          sendJson(ws, { type: 'inventory:error', message: `Requires ${expandCost} Gold to add +8 slots.` });
          return;
        }
        const prevGold = inv.gold;
        inv.gold -= expandCost;
        inv.capacity = Math.min(inv.maxCapacity, inv.capacity + 8);
        const econ = syncGoldDeltaFromInventory(
          session.playerId,
          prevGold,
          inv.gold,
          'CurrencyAdjustment',
          'inv_expand_8',
          'Bag Capacity +8 Slots',
          'InventoryExpand'
        );
        sendJson(ws, {
          type: 'inventory:state',
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
          economy: serializeEconomySnapshot(econ),
        });
        return;
      }

      if (type === 'inventory:set_accessory_cap') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const nextCap = Math.max(2, Math.min(5, Math.round(Number(msg.maxAccessorySlots ?? 4))));
        const equippedAccessories = (['Ring', 'Necklace', 'Bracelet', 'Earrings', 'Special'] as EquipmentSlotType[]).filter(
          (slot) => Boolean(inv.equippedBySlot[slot])
        ).length;
        if (nextCap < equippedAccessories) {
          sendJson(ws, {
            type: 'inventory:error',
            message: `Unequip accessories first (${equippedAccessories} currently equipped).`,
          });
          return;
        }
        inv.maxAccessorySlots = nextCap;
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:equip') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const idx = inv.slots.findIndex((s) => s.instanceId === instanceId);
        if (idx < 0) {
          sendJson(ws, { type: 'inventory:error', message: 'Item ownership validation failed.' });
          return;
        }
        const candidate = inv.slots[idx];
        const validation = validateCanEquipItem(inv, candidate);
        if (!validation.valid || !validation.targetSlot) {
          sendJson(ws, { type: 'inventory:error', message: validation.reason ?? 'Cannot equip item.' });
          return;
        }

        const slotType = validation.targetSlot;
        const previous = inv.equippedBySlot[slotType];
        const freedBagSlotIndex = candidate.slotIndex;
        inv.slots.splice(idx, 1);

        if (previous) {
          previous.slotIndex = freedBagSlotIndex;
          inv.slots.push(previous);
        }
        candidate.slotIndex = -1;
        inv.equippedBySlot[slotType] = candidate;

        syncInventoryVitalsToRoomPlayer(session, inv);
        if (session.roomId) {
          const room = rooms.get(session.roomId);
          if (room) {
            broadcastToRoom(room, {
              type: 'equipment:delta',
              summary: buildEquipmentVisualSummary(inv),
            });
          }
        }
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:unequip') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const slotType = String(msg.slotType ?? '') as EquipmentSlotType;
        if (!ALL_EQUIPMENT_SLOTS.includes(slotType)) return;
        const equipped = inv.equippedBySlot[slotType];
        if (!equipped) return;

        const freeIdx = findNextFreeBagSlotIndex(inv);
        if (freeIdx < 0) {
          sendJson(ws, { type: 'inventory:error', message: 'Inventory bag full. Cannot unequip item.' });
          return;
        }

        delete inv.equippedBySlot[slotType];
        equipped.slotIndex = freeIdx;
        inv.slots.push(equipped);

        syncInventoryVitalsToRoomPlayer(session, inv);
        if (session.roomId) {
          const room = rooms.get(session.roomId);
          if (room) {
            broadcastToRoom(room, {
              type: 'equipment:delta',
              summary: buildEquipmentVisualSummary(inv),
            });
          }
        }
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:upgrade') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const instanceId = String(msg.instanceId ?? '');
        const useProtection = Boolean(msg.useProtection);
        const txId = String(msg.txId ?? `upg_${now}_${Math.random().toString(36).slice(2, 7)}`).slice(0, 64);

        const txSet = getOrCreateTxSet(session.playerId);
        if (txSet.has(txId)) {
          sendJson(ws, { type: 'inventory:error', message: 'Duplicate upgrade transaction ignored.' });
          return;
        }

        let target: InventoryItemInstance | undefined = inv.slots.find((s) => s.instanceId === instanceId);
        let isEquipped = false;
        if (!target) {
          for (const slotKey of ALL_EQUIPMENT_SLOTS) {
            const eq = inv.equippedBySlot[slotKey];
            if (eq && eq.instanceId === instanceId) {
              target = eq;
              isEquipped = true;
              break;
            }
          }
        }
        if (!target) {
          sendJson(ws, { type: 'inventory:error', message: 'Equipment ownership validation failed.' });
          return;
        }

        const spec = computeUpgradeSpec(target);
        if (!spec.canUpgrade) {
          sendJson(ws, { type: 'inventory:error', message: spec.reason ?? 'Item cannot be upgraded.' });
          return;
        }
        if (inv.gold < spec.goldCost) {
          sendJson(ws, { type: 'inventory:error', message: `Insufficient Gold (need ${spec.goldCost}).` });
          return;
        }
        if (countBagItemQuantity(inv, spec.materialItemId) < spec.materialRequired) {
          sendJson(ws, {
            type: 'inventory:error',
            message: `Insufficient Enhancement Stones (need ${spec.materialRequired}).`,
          });
          return;
        }
        if (useProtection && countBagItemQuantity(inv, spec.protectionItemId) < 1) {
          sendJson(ws, {
            type: 'inventory:error',
            message: 'Sovereign Protection Sigil not available in inventory.',
          });
          return;
        }

        // Atomic validation passed -> commit deductions and roll server RNG
        txSet.add(txId);
        const prevGold = inv.gold;
        inv.gold -= spec.goldCost;
        const econ = syncGoldDeltaFromInventory(
          session.playerId,
          prevGold,
          inv.gold,
          'CurrencyAdjustment',
          target.itemId,
          ITEM_CATALOG[target.itemId]?.name ?? target.itemId,
          'EquipmentUpgrade'
        );
        consumeBagItemQuantity(inv, spec.materialItemId, spec.materialRequired);
        if (useProtection) {
          consumeBagItemQuantity(inv, spec.protectionItemId, 1);
        }

        const fromLevel = target.upgradeLevel;
        const success = Math.random() <= spec.successProbability;
        if (success) {
          target.upgradeLevel += 1;
        } else if (!useProtection && target.upgradeLevel > 5) {
          target.upgradeLevel -= 1;
        }

        const def = ITEM_CATALOG[target.itemId];
        const record = {
          txId,
          timestampMs: now,
          instanceId: target.instanceId,
          itemName: def?.name ?? target.itemId,
          fromLevel,
          toLevel: target.upgradeLevel,
          success,
          protectedUsed: useProtection,
          goldSpent: spec.goldCost,
          materialsSpent: spec.materialRequired,
        };
        inv.upgradeHistory.unshift(record);
        if (inv.upgradeHistory.length > 20) {
          inv.upgradeHistory = inv.upgradeHistory.slice(0, 20);
        }

        if (isEquipped) {
          syncInventoryVitalsToRoomPlayer(session, inv);
          if (session.roomId) {
            const room = rooms.get(session.roomId);
            if (room) {
              broadcastToRoom(room, {
                type: 'equipment:delta',
                summary: buildEquipmentVisualSummary(inv),
              });
            }
          }
        }

        sendJson(ws, {
          type: 'inventory:upgrade_result',
          record,
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
          economy: serializeEconomySnapshot(econ),
        });
        return;
      }

      if (type === 'inventory:unlock_skin') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const skinId = String(msg.skinId ?? '');
        const skin = EQUIPMENT_SKIN_CATALOG.find((s) => s.skinId === skinId);
        if (!skin) {
          sendJson(ws, { type: 'inventory:error', message: 'Skin definition not found.' });
          return;
        }
        if (inv.unlockedSkinIds.includes(skinId)) {
          sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
          return;
        }
        if (inv.gold < skin.unlockCostGold) {
          sendJson(ws, { type: 'inventory:error', message: `Need ${skin.unlockCostGold} Gold to unlock ${skin.name}.` });
          return;
        }
        const prevGold = inv.gold;
        inv.gold -= skin.unlockCostGold;
        inv.unlockedSkinIds.push(skinId);
        const econ = syncGoldDeltaFromInventory(
          session.playerId,
          prevGold,
          inv.gold,
          'Buy',
          skin.skinId,
          skin.name,
          'WardrobeSkinUnlock'
        );
        sendJson(ws, {
          type: 'inventory:state',
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
          economy: serializeEconomySnapshot(econ),
        });
        return;
      }

      if (type === 'inventory:apply_skin') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const skinId = String(msg.skinId ?? '');
        const skin = EQUIPMENT_SKIN_CATALOG.find((s) => s.skinId === skinId);
        if (!skin || !inv.unlockedSkinIds.includes(skinId)) {
          sendJson(ws, { type: 'inventory:error', message: 'Unlock this skin before equipping it.' });
          return;
        }
        inv.appliedSkinBySlot[skin.targetSlot] = skin.skinId;
        if (session.roomId) {
          const room = rooms.get(session.roomId);
          if (room) {
            broadcastToRoom(room, { type: 'equipment:delta', summary: buildEquipmentVisualSummary(inv) });
          }
        }
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'inventory:remove_skin') {
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const slotType = String(msg.slotType ?? '') as EquipmentSlotType;
        delete inv.appliedSkinBySlot[slotType];
        if (session.roomId) {
          const room = rooms.get(session.roomId);
          if (room) {
            broadcastToRoom(room, { type: 'equipment:delta', summary: buildEquipmentVisualSummary(inv) });
          }
        }
        sendJson(ws, { type: 'inventory:state', inventory: inv, inventoryStats: computeTotalCharacterStats(inv) });
        return;
      }

      if (type === 'loot:simulate_drop') {
        const sourceTier = String(msg.sourceTier ?? 'FinalBoss') as LootSourceTier;
        const difficulty = (String(msg.difficulty ?? 'Normal') as 'Normal' | 'Hard' | 'Nightmare');
        const distributionMode = (String(msg.distributionMode ?? 'PersonalLoot') as LootDistributionMode);
        const roomKey = session.roomId ?? session.playerId;
        const cursor = roundRobinCursorByRoom.get(roomKey) ?? 0;

        const room = session.roomId ? rooms.get(session.roomId) : undefined;
        const partyPlayers = room
          ? Array.from(room.players.values()).map((pl) => ({ playerId: pl.playerId, nickname: pl.nickname }))
          : [{ playerId: session.playerId, nickname: session.nickname }];

        const { drops, nextRoundRobinCursor } = rollServerLootDrops({
          sourceTier,
          difficulty,
          distributionMode,
          partyPlayers,
          roundRobinCursor: cursor,
        });
        roundRobinCursorByRoom.set(roomKey, nextRoundRobinCursor);

        for (const d of drops) {
          pendingServerLootDrops.set(d.dropId, d);
        }

        if (room) {
          broadcastToRoom(room, { type: 'loot:rolled', drops });
        } else {
          sendJson(ws, { type: 'loot:rolled', drops });
        }
        return;
      }

      if (type === 'loot:claim_drop') {
        const dropId = String(msg.dropId ?? '');
        const drop = pendingServerLootDrops.get(dropId);
        if (!drop) {
          sendJson(ws, { type: 'inventory:error', message: 'Loot drop expired or invalid.' });
          return;
        }
        if (drop.claimed) {
          sendJson(ws, { type: 'inventory:error', message: 'Loot already claimed (Anti-Duplication Guard).' });
          return;
        }
        if (
          drop.distributionMode === 'NeedGreed' &&
          !drop.assignedPlayerId
        ) {
          sendJson(ws, { type: 'inventory:error', message: 'Submit Need/Greed vote to resolve this drop.' });
          return;
        }
        if (drop.assignedPlayerId && drop.assignedPlayerId !== session.playerId) {
          sendJson(ws, {
            type: 'inventory:error',
            message: `Assigned to ${drop.assignedNickname ?? drop.assignedPlayerId} by ${drop.distributionMode}.`,
          });
          return;
        }

        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        const res = grantItemIntoInventory(inv, drop.itemId, drop.quantity, 0);
        if (!res.added) {
          sendJson(ws, { type: 'inventory:error', message: res.reason ?? 'Inventory bag full.' });
          return;
        }
        drop.claimed = true;
        drop.assignedPlayerId = session.playerId;
        drop.assignedNickname = session.nickname;
        const prevGold = inv.gold;
        inv.gold += drop.goldReward;
        const econ = syncGoldDeltaFromInventory(
          session.playerId,
          prevGold,
          inv.gold,
          'DungeonReward',
          drop.itemId,
          drop.itemName,
          'DungeonLootClaim'
        );

        sendJson(ws, {
          type: 'loot:claimed_ok',
          drop,
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
          economy: serializeEconomySnapshot(econ),
        });
        return;
      }

      if (type === 'loot:need_greed_vote') {
        const dropId = String(msg.dropId ?? '');
        const vote = (String(msg.vote ?? 'Need') as 'Need' | 'Greed' | 'Pass');
        const drop = pendingServerLootDrops.get(dropId);
        if (!drop || drop.claimed) return;
        const map = needGreedVotesByDropId.get(dropId) ?? new Map<string, 'Need' | 'Greed' | 'Pass'>();
        map.set(session.playerId, vote);
        needGreedVotesByDropId.set(dropId, map);

        const winnerPlayerId = vote === 'Pass' ? undefined : session.playerId;
        const winnerNickname = vote === 'Pass' ? undefined : session.nickname;
        if (winnerPlayerId) {
          const inv = getOrCreatePlayerInventory(winnerPlayerId, session.characterId, session.level);
          const granted = grantItemIntoInventory(inv, drop.itemId, drop.quantity, 0);
          if (granted.added) {
            drop.claimed = true;
            drop.assignedPlayerId = winnerPlayerId;
            drop.assignedNickname = winnerNickname;
            const prevGold = inv.gold;
            inv.gold += drop.goldReward;
            const econ = syncGoldDeltaFromInventory(
              winnerPlayerId,
              prevGold,
              inv.gold,
              'DungeonReward',
              drop.itemId,
              drop.itemName,
              'NeedGreedLoot'
            );
            sendJson(ws, {
              type: 'loot:claimed_ok',
              drop,
              inventory: inv,
              inventoryStats: computeTotalCharacterStats(inv),
              economy: serializeEconomySnapshot(econ),
            });
          }
        }
        return;
      }

      // =====================================================================
      // STAGE 10: SERVER-AUTHORITATIVE ECONOMY, NPC SHOPS, REWARDS & LEDGER
      // =====================================================================
      if (type === 'economy:sync_request') {
        const econ = getOrCreatePlayerEconomy(session.playerId);
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        inv.gold = econ.gold;
        sendJson(ws, {
          type: 'economy:state',
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'economy:buy_item') {
        if (!checkSlidingWindowRateLimit(session.economyBucket, now, 1000, 10)) {
          sendJson(ws, { type: 'economy:error', message: 'Economy requests rate limited by server.' });
          return;
        }
        const shopItemId = String(msg.shopItemId ?? '').trim();
        const quantity = Math.floor(Number(msg.quantity ?? 1));
        const txId = String(msg.txId ?? `buy_${now}_${crypto.randomBytes(3).toString('hex')}`).slice(0, 64);

        const econ = getOrCreatePlayerEconomy(session.playerId);
        if (econ.processedTxIds.has(txId)) {
          sendJson(ws, { type: 'economy:error', message: 'Duplicate purchase transaction ignored (Idempotent Guard).' });
          return;
        }

        const found = findShopListingById(shopItemId);
        if (!found) {
          sendJson(ws, { type: 'economy:error', message: 'Shop item listing not found.' });
          return;
        }

        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        econ.gold = inv.gold;
        const remainingStock = econ.shopStockById[shopItemId] ?? found.listing.stockLimit;
        const freeBagSlots = Math.max(0, inv.capacity - inv.slots.length);
        const alreadyOwnedSkin = Boolean(found.listing.skinId && inv.unlockedSkinIds.includes(found.listing.skinId));

        const check = validatePurchaseRequest({
          wallet: { playerId: session.playerId, gold: econ.gold, diamond: econ.diamond, updatedAtMs: econ.updatedAtMs },
          listing: found.listing,
          merchantAvailable: found.merchant.isAvailable,
          quantity,
          remainingStock,
          playerLevel: session.level,
          freeBagSlots,
          alreadyOwnedSkin,
        });

        if (!check.valid) {
          sendJson(ws, { type: 'economy:error', message: check.reason ?? 'Purchase validation failed.' });
          return;
        }

        // Atomic step 1: Grant item or cosmetic skin into Stage 9 Inventory first (or rollback-free precheck)
        if (found.listing.isCosmeticSkin && found.listing.skinId) {
          inv.unlockedSkinIds.push(found.listing.skinId);
        } else {
          const grantRes = grantItemIntoInventory(inv, found.listing.itemId, quantity, 0);
          if (!grantRes.added) {
            sendJson(ws, { type: 'economy:error', message: grantRes.reason ?? 'Inventory bag full.' });
            return;
          }
        }

        // Atomic step 2: Deduct authoritative currency & stock
        econ.processedTxIds.add(txId);
        const prevBalance = found.listing.currencyId === 'gold' ? econ.gold : econ.diamond;
        const nextBalance = clampBalance(found.listing.currencyId, prevBalance - check.totalCost);
        if (found.listing.currencyId === 'gold') {
          econ.gold = nextBalance;
          inv.gold = nextBalance;
        } else {
          econ.diamond = nextBalance;
        }
        econ.updatedAtMs = now;
        if (remainingStock !== -1) {
          econ.shopStockById[shopItemId] = Math.max(0, remainingStock - quantity);
        }

        const txRecord = appendEconomyTransaction(econ, {
          txId,
          transactionType: 'Buy',
          currencyType: found.listing.currencyId,
          amount: -check.totalCost,
          previousBalance: prevBalance,
          newBalance: nextBalance,
          itemId: found.listing.itemId,
          itemName: found.listing.itemName,
          quantity,
          status: 'Committed',
          sourceTag: found.merchant.merchantType,
          note: `Purchased ${quantity}x ${found.listing.itemName} from ${found.merchant.name}`,
        });

        sendJson(ws, {
          type: 'economy:purchase_ok',
          transaction: txRecord,
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'economy:sell_item') {
        if (!checkSlidingWindowRateLimit(session.economyBucket, now, 1000, 10)) {
          sendJson(ws, { type: 'economy:error', message: 'Economy requests rate limited by server.' });
          return;
        }
        const instanceId = String(msg.instanceId ?? '').trim();
        const sellQty = Math.floor(Number(msg.quantity ?? 1));
        const txId = String(msg.txId ?? `sell_${now}_${crypto.randomBytes(3).toString('hex')}`).slice(0, 64);

        const econ = getOrCreatePlayerEconomy(session.playerId);
        if (econ.processedTxIds.has(txId)) {
          sendJson(ws, { type: 'economy:error', message: 'Duplicate sell transaction ignored.' });
          return;
        }

        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        econ.gold = inv.gold;

        // Check if instanceId is currently equipped -> must unequip first
        const isEquipped = ALL_EQUIPMENT_SLOTS.some((slotKey) => inv.equippedBySlot[slotKey]?.instanceId === instanceId);
        if (isEquipped) {
          sendJson(ws, {
            type: 'economy:error',
            message: 'Equipped gear cannot be sold. Unequip it first.',
          });
          return;
        }

        const bagIndex = inv.slots.findIndex((s) => s.instanceId === instanceId);
        if (bagIndex < 0) {
          sendJson(ws, { type: 'economy:error', message: 'Item ownership validation failed.' });
          return;
        }

        const slotItem = inv.slots[bagIndex];
        const catalogDef = ITEM_CATALOG[slotItem.itemId];
        if (!catalogDef) {
          sendJson(ws, { type: 'economy:error', message: 'Unknown catalog item.' });
          return;
        }

        const upgradeBonusSell = slotItem.upgradeLevel > 0 ? slotItem.upgradeLevel * 45 : 0;
        const unitSellGold = catalogDef.sellValueGold > 0 ? catalogDef.sellValueGold + upgradeBonusSell : 0;

        const sellCheck = validateSellItemRequest({
          itemName: catalogDef.name,
          category: catalogDef.category,
          isEquipped: false,
          isLocked: slotItem.isLocked,
          ownedQuantity: slotItem.quantity,
          sellQuantity: sellQty,
          unitSellGold,
        });

        if (!sellCheck.valid) {
          sendJson(ws, { type: 'economy:error', message: sellCheck.reason ?? 'Item cannot be sold.' });
          return;
        }

        // Atomic commit: deduct item -> credit gold
        econ.processedTxIds.add(txId);
        slotItem.quantity -= sellQty;
        if (slotItem.quantity <= 0) {
          inv.slots.splice(bagIndex, 1);
        }

        const prevGold = econ.gold;
        const nextGold = clampBalance('gold', prevGold + sellCheck.goldEarned);
        econ.gold = nextGold;
        inv.gold = nextGold;
        econ.updatedAtMs = now;

        const txRecord = appendEconomyTransaction(econ, {
          txId,
          transactionType: 'Sell',
          currencyType: 'gold',
          amount: sellCheck.goldEarned,
          previousBalance: prevGold,
          newBalance: nextGold,
          itemId: catalogDef.itemId,
          itemName: catalogDef.name,
          quantity: sellQty,
          status: 'Committed',
          sourceTag: 'MerchantBuyback',
          note: `Sold ${sellQty}x ${catalogDef.name} for ${sellCheck.goldEarned} Gold`,
        });

        sendJson(ws, {
          type: 'economy:sell_ok',
          transaction: txRecord,
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'economy:claim_treasure') {
        if (!checkSlidingWindowRateLimit(session.economyBucket, now, 1000, 6)) {
          sendJson(ws, { type: 'economy:error', message: 'Treasure claim rate limited by server.' });
          return;
        }
        const chestKey = String(msg.chestKey ?? '').trim().slice(0, 64);
        const tier = String(msg.tier ?? 'Normal') as TreasureChestTier;
        const validTiers: TreasureChestTier[] = ['Normal', 'Rare', 'Epic', 'Legendary', 'DungeonCompletion', 'SecretRoom', 'Boss'];
        if (!validTiers.includes(tier)) {
          sendJson(ws, { type: 'economy:error', message: 'Invalid treasure chest tier.' });
          return;
        }

        const econ = getOrCreatePlayerEconomy(session.playerId);
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        econ.gold = inv.gold;

        const roll = rollTreasureChestReward({
          chestKey,
          tier,
          claimedTreasureKeys: econ.claimedTreasureKeys,
        });
        if (!roll.valid) {
          sendJson(ws, { type: 'economy:error', message: roll.reason ?? 'Treasure chest claim rejected.' });
          return;
        }

        const freeSlots = Math.max(0, inv.capacity - inv.slots.length);
        if (freeSlots < roll.items.length) {
          sendJson(ws, {
            type: 'economy:error',
            message: `Need ${roll.items.length} free Inventory slots to open ${tier} Chest.`,
          });
          return;
        }

        econ.claimedTreasureKeys.add(chestKey);
        for (const it of roll.items) {
          grantItemIntoInventory(inv, it.itemId, it.quantity, 0);
        }

        const prevGold = econ.gold;
        econ.gold = clampBalance('gold', prevGold + roll.goldReward);
        inv.gold = econ.gold;

        const prevDiamond = econ.diamond;
        if (roll.diamondReward > 0) {
          econ.diamond = clampBalance('diamond', prevDiamond + roll.diamondReward);
        }
        econ.updatedAtMs = now;

        const goldTx = appendEconomyTransaction(econ, {
          txId: `chest_g_${now}_${crypto.randomBytes(3).toString('hex')}`,
          transactionType: 'TreasureReward',
          currencyType: 'gold',
          amount: roll.goldReward,
          previousBalance: prevGold,
          newBalance: econ.gold,
          itemId: roll.items[0]?.itemId ?? `chest_${tier.toLowerCase()}`,
          itemName: `${tier} Treasure Chest (${chestKey})`,
          quantity: 1,
          status: 'Committed',
          sourceTag: `Treasure_${tier}`,
          note: `Opened ${tier} Chest (${chestKey}): +${roll.goldReward} Gold, +${roll.diamondReward} Diamond, ${roll.items.map((x) => `${x.quantity}x ${x.itemName}`).join(', ')}`,
        });

        if (roll.diamondReward > 0) {
          appendEconomyTransaction(econ, {
            txId: `chest_d_${now}_${crypto.randomBytes(3).toString('hex')}`,
            transactionType: 'TreasureReward',
            currencyType: 'diamond',
            amount: roll.diamondReward,
            previousBalance: prevDiamond,
            newBalance: econ.diamond,
            itemId: `chest_${tier.toLowerCase()}`,
            itemName: `${tier} Chest Diamond Bonus`,
            quantity: 1,
            status: 'Committed',
            sourceTag: `Treasure_${tier}`,
            note: `Bonus Diamond from ${tier} Chest (${chestKey})`,
          });
        }

        sendJson(ws, {
          type: 'economy:treasure_ok',
          chestKey,
          tier,
          reward: roll,
          transaction: goldTx,
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'economy:claim_daily') {
        const econ = getOrCreatePlayerEconomy(session.playerId);
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        econ.gold = inv.gold;

        const status = evaluateDailyClaimStatus(econ.dailyProgress, now);
        if (!status.canClaim) {
          sendJson(ws, { type: 'economy:error', message: status.reason ?? 'Daily reward already claimed today.' });
          return;
        }

        const spec = DAILY_REWARD_CALENDAR.find((d) => d.day === status.effectiveDayToClaim);
        if (!spec) return;

        const neededItemSlots = (spec.itemId ? 1 : 0) + (spec.bonusItemId ? 1 : 0);
        const freeSlots = Math.max(0, inv.capacity - inv.slots.length);
        if (freeSlots < neededItemSlots) {
          sendJson(ws, {
            type: 'economy:error',
            message: `Need ${neededItemSlots} free Inventory slot(s) to claim ${spec.label}.`,
          });
          return;
        }

        if (spec.itemId && spec.itemQuantity) {
          grantItemIntoInventory(inv, spec.itemId, spec.itemQuantity, 0);
        }
        if (spec.bonusItemId && spec.bonusItemQuantity) {
          grantItemIntoInventory(inv, spec.bonusItemId, spec.bonusItemQuantity, 0);
        }

        const prevGold = econ.gold;
        const prevDiamond = econ.diamond;
        econ.gold = clampBalance('gold', prevGold + spec.goldAmount);
        econ.diamond = clampBalance('diamond', prevDiamond + spec.diamondAmount);
        inv.gold = econ.gold;
        econ.updatedAtMs = now;

        const nextCycleDays = status.streakResetTriggered || spec.day === 1
          ? [1]
          : [...econ.dailyProgress.claimedDaysInCycle, spec.day];

        econ.dailyProgress = {
          currentStreakDay: spec.day >= 7 ? 1 : spec.day + 1,
          completedCycles: econ.dailyProgress.completedCycles + (spec.day === 7 ? 1 : 0),
          lastClaimUtcDay: status.todayUtcKey,
          claimedDaysInCycle: nextCycleDays,
          totalClaims: econ.dailyProgress.totalClaims + 1,
        };

        const mainCurrency: 'gold' | 'diamond' = spec.diamondAmount > 0 && spec.goldAmount === 0 ? 'diamond' : 'gold';
        const txRecord = appendEconomyTransaction(econ, {
          txId: `daily_${status.todayUtcKey}_${now}`,
          transactionType: 'DailyReward',
          currencyType: mainCurrency,
          amount: mainCurrency === 'gold' ? spec.goldAmount : spec.diamondAmount,
          previousBalance: mainCurrency === 'gold' ? prevGold : prevDiamond,
          newBalance: mainCurrency === 'gold' ? econ.gold : econ.diamond,
          itemId: spec.itemId ?? `daily_day_${spec.day}`,
          itemName: spec.label,
          quantity: spec.itemQuantity ?? 1,
          status: 'Committed',
          sourceTag: `DailyDay${spec.day}`,
          note: `Claimed ${spec.label} (${status.todayUtcKey} UTC)`,
        });

        if (spec.goldAmount > 0 && spec.diamondAmount > 0) {
          appendEconomyTransaction(econ, {
            txId: `daily_dia_${status.todayUtcKey}_${now}`,
            transactionType: 'DailyReward',
            currencyType: 'diamond',
            amount: spec.diamondAmount,
            previousBalance: prevDiamond,
            newBalance: econ.diamond,
            itemId: `daily_day_${spec.day}`,
            itemName: `${spec.label} (Diamond Bonus)`,
            quantity: 1,
            status: 'Committed',
            sourceTag: `DailyDay${spec.day}`,
            note: `Day 7 Milestone Diamond grant`,
          });
        }

        sendJson(ws, {
          type: 'economy:daily_ok',
          claimedDay: spec.day,
          spec,
          streakResetTriggered: status.streakResetTriggered,
          transaction: txRecord,
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }

      if (type === 'economy:claim_quest') {
        const questId = String(msg.questId ?? '').trim();
        const econ = getOrCreatePlayerEconomy(session.playerId);
        const inv = getOrCreatePlayerInventory(session.playerId, session.characterId, session.level);
        econ.gold = inv.gold;

        const check = validateQuestRewardClaim({
          questId,
          verifiedCompletedQuestIds: econ.verifiedCompletedQuestIds,
          claimedQuestIds: econ.claimedQuestIds,
        });
        if (!check.valid || !check.quest) {
          sendJson(ws, {
            type: 'economy:error',
            message: check.reason ?? 'Quest reward rejected by server IQuestCompletionProvider.',
          });
          return;
        }

        const q = check.quest;
        if (q.itemId && q.itemQuantity) {
          const freeSlots = Math.max(0, inv.capacity - inv.slots.length);
          if (freeSlots < 1) {
            sendJson(ws, { type: 'economy:error', message: 'Need 1 free Inventory slot to receive quest reward item.' });
            return;
          }
          grantItemIntoInventory(inv, q.itemId, q.itemQuantity, 0);
        }

        econ.claimedQuestIds.add(questId);
        const prevGold = econ.gold;
        const prevDiamond = econ.diamond;
        econ.gold = clampBalance('gold', prevGold + q.goldReward);
        econ.diamond = clampBalance('diamond', prevDiamond + q.diamondReward);
        inv.gold = econ.gold;
        econ.updatedAtMs = now;

        const txRecord = appendEconomyTransaction(econ, {
          txId: `quest_${questId}_${now}`,
          transactionType: 'QuestReward',
          currencyType: 'gold',
          amount: q.goldReward,
          previousBalance: prevGold,
          newBalance: econ.gold,
          itemId: q.itemId ?? q.questId,
          itemName: q.title,
          quantity: q.itemQuantity ?? 1,
          status: 'Committed',
          sourceTag: 'QuestProvider',
          note: `Quest reward claimed: ${q.title} (+${q.goldReward} Gold, +${q.diamondReward} Diamond)`,
        });

        sendJson(ws, {
          type: 'economy:quest_ok',
          quest: q,
          transaction: txRecord,
          economy: serializeEconomySnapshot(econ),
          inventory: inv,
          inventoryStats: computeTotalCharacterStats(inv),
        });
        return;
      }
    });

    ws.on('close', () => {
      const session = getSession();
      if (!session) return;
      if (session.ws === ws) {
        session.ws = null;
        session.reconnectExpiresAtMs = Date.now() + RECONNECT_GRACE_MS;

        if (session.roomId) {
          const room = rooms.get(session.roomId);
          const p = room?.players.get(session.playerId);
          if (room && p) {
            p.connectionState = 'Reconnecting';
            broadcastToRoom(room, {
              type: 'room:state',
              reason: 'player_connection_lost',
              room: serializeRoomState(room),
            });
          }
        }
        if (session.partyId) {
          const party = parties.get(session.partyId);
          const pm = party?.members.get(session.playerId);
          if (party && pm) {
            pm.connectionState = 'Reconnecting';
            broadcastToParty(party, { type: 'party:state', party: buildPartySnapshot(party) });
          }
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Laplace Studio + Authoritative Multiplayer Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

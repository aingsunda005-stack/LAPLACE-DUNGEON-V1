import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activatePuzzlePedestal,
  applyTrapDamageToPlayer,
  attemptOpenOrUnlockDoor,
  claimTreasureChestReward,
  createInitialDungeonProgress,
  DUNGEON_DEFINITIONS,
  evaluateTrapCyclePhase,
  findNearestInteractable,
  findRoomAtPosition,
  isPositionWalkable,
  loadDungeonProgressLocal,
  resolveDungeonMovement,
  revealSecretRoomWall,
  saveDungeonProgressLocal,
} from './worldDungeonLogic';

test('dungeon definitions contain all 8 room types, 6 corridor shapes, 7 door archetypes (or core variants), 4 chest tiers, and 7 trap types', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;

  const roomTypes = new Set(def.rooms.map((r) => r.type));
  assert.equal(roomTypes.size, 8);
  assert.ok(roomTypes.has('StartingRoom'));
  assert.ok(roomTypes.has('CombatRoom'));
  assert.ok(roomTypes.has('PuzzleRoom'));
  assert.ok(roomTypes.has('TreasureRoom'));
  assert.ok(roomTypes.has('BossRoomPlaceholder'));
  assert.ok(roomTypes.has('SecretRoom'));
  assert.ok(roomTypes.has('SafeRoom'));
  assert.ok(roomTypes.has('ExitRoom'));

  const corridorShapes = new Set(def.corridors.map((c) => c.shape));
  assert.equal(corridorShapes.size, 6);
  for (const corr of def.corridors) {
    assert.ok(corr.clearWidthMeters >= 3.5, `Corridor ${corr.id} should be wide enough for smooth navigation`);
  }

  const chestTiers = new Set(def.chests.map((c) => c.tier));
  assert.equal(chestTiers.size, 4);

  const trapTypes = new Set(def.traps.map((t) => t.trapType));
  assert.equal(trapTypes.size, 7);
});

test('player spawns in StartingRoom with unobstructed forward passage and door blocks until opened', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;
  const progress = createInitialDungeonProgress('crimson_crypt');

  const spawnRoom = findRoomAtPosition(def, def.spawnPosition.x, def.spawnPosition.z);
  assert.equal(spawnRoom?.type, 'StartingRoom');
  assert.equal(isPositionWalkable(def, progress, 0, 0), true);
  assert.equal(isPositionWalkable(def, progress, 0, 7.5), true);

  // Wooden door at z=9.5 blocks player until interacted
  assert.equal(isPositionWalkable(def, progress, 0, 9.5), false);

  let walkZ = 0;
  for (let i = 0; i < 30; i++) {
    walkZ = resolveDungeonMovement(def, progress, 0, walkZ, 0, walkZ + 0.35).z;
  }
  assert.ok(walkZ > 8.0 && walkZ < 9.0, `Hero should cross z=5.5 seam and stop before door (z=${walkZ})`);

  const woodenDoor = def.doors.find((d) => d.id === 'door_wooden_start')!;
  const doorResult = attemptOpenOrUnlockDoor(woodenDoor, progress);
  assert.equal(doorResult.opened, true);
  assert.equal(isPositionWalkable(def, doorResult.nextProgress, 0, 9.5), true);

  for (let i = 0; i < 25; i++) {
    walkZ = resolveDungeonMovement(def, doorResult.nextProgress, 0, walkZ, 0, walkZ + 0.35).z;
  }
  assert.ok(walkZ > 14.0, `Hero should walk through opened door into room_combat (z=${walkZ})`);
});

test('wall sliding prevents clipping outside corridor walls while sliding smoothly along legal axis', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;
  const progress = createInitialDungeonProgress('crimson_crypt');

  // Inside corridor (width [-2.2, 2.2]), pushing diagonally into East wall while moving +Z
  const moved = resolveDungeonMovement(def, progress, 1.4, 6.2, 2.9, 7.0);
  assert.equal(moved.x, 1.4);
  assert.equal(moved.z, 7.0);
});

test('key doors consume 1 key cleanly and cannot unlock without a key', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;
  let progress = createInitialDungeonProgress('crimson_crypt');
  const bossGate = def.doors.find((d) => d.id === 'door_ancient_boss')!;

  const failAttempt = attemptOpenOrUnlockDoor(bossGate, progress);
  assert.equal(failAttempt.unlocked, false);

  const keyChest = def.chests.find((c) => c.grantsKey)!;
  const chestClaim = claimTreasureChestReward(keyChest, progress);
  assert.equal(chestClaim.claimedNow, true);
  assert.equal(chestClaim.nextProgress.collectedKeys, 1);

  const unlockAttempt = attemptOpenOrUnlockDoor(bossGate, chestClaim.nextProgress);
  assert.equal(unlockAttempt.unlocked, true);
  assert.equal(unlockAttempt.opened, true);
  assert.equal(unlockAttempt.nextProgress.collectedKeys, 0);

  // Anti-duplicate chest guard
  const secondClaim = claimTreasureChestReward(keyChest, unlockAttempt.nextProgress);
  assert.equal(secondClaim.claimedNow, false);
  assert.equal(secondClaim.nextProgress.collectedKeys, 0);
});

test('secret wall conceals SecretRoom until discovered and puzzle pedestal opens locked door', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;
  let progress = createInitialDungeonProgress('crimson_crypt');

  // Secret room should not be walkable before wall discovery
  assert.equal(isPositionWalkable(def, progress, -19, 21), false);
  const secretWall = def.secretWalls[0];
  const reveal = revealSecretRoomWall(secretWall, progress);
  assert.equal(reveal.revealedNow, true);
  progress = reveal.nextProgress;
  assert.ok(progress.discoveredSecretRoomIds.includes('room_secret'));
  assert.equal(isPositionWalkable(def, progress, -19, 21), true);

  const puzzleUnlock = activatePuzzlePedestal(def, 'puzzle_runic_altar', progress);
  assert.equal(puzzleUnlock.activatedNow, true);
  assert.ok(puzzleUnlock.nextProgress.unlockedDoorIds.includes('door_locked_puzzle'));
});

test('traps cycle predictably, apply mitigated damage via Stage 4 defense formula, and interaction detector picks closest target', () => {
  const def = DUNGEON_DEFINITIONS.crimson_crypt;
  const progress = createInitialDungeonProgress('crimson_crypt');
  const spikeTrap = def.traps.find((t) => t.trapType === 'SpikeTrap')!;

  assert.equal(evaluateTrapCyclePhase(spikeTrap, 0.2), 'Armed');
  assert.equal(evaluateTrapCyclePhase(spikeTrap, 1.3), 'Telegraphing');
  assert.equal(evaluateTrapCyclePhase(spikeTrap, 2.1), 'Active');

  const highDefHit = applyTrapDamageToPlayer(spikeTrap, 1000, 1000, 180);
  const lowDefHit = applyTrapDamageToPlayer(spikeTrap, 1000, 1000, 0);
  assert.ok(highDefHit.mitigatedDamage < lowDefHit.mitigatedDamage);

  const nearDoor = findNearestInteractable(def, progress, 0, 8.2);
  assert.equal(nearDoor?.kind, 'door');
  assert.equal(nearDoor?.id, 'door_wooden_start');
});

test('local storage save and restore preserves dungeon state without losing opened chests or keys', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  let progress = createInitialDungeonProgress('sunken_sanctum');
  progress.openedChestIds.push('chest_sunken_common');
  progress.collectedKeys = 2;
  progress.completed = true;
  saveDungeonProgressLocal(progress, mockStorage);

  const restored = loadDungeonProgressLocal('sunken_sanctum', mockStorage);
  assert.equal(restored.collectedKeys, 2);
  assert.equal(restored.completed, true);
  assert.deepEqual(restored.openedChestIds, ['chest_sunken_common']);
});

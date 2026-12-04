import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSlidingWindowRateLimit,
  computeClassMaxVitals,
  evaluateUgsReadiness,
  generateRoomCode,
  interpolateEntityPose,
  RateLimitBucket,
  resolveHostDisconnect,
  validatePlayerMoveDelta,
  validateRoomSettings,
} from './multiplayerLogic';

test('UGS readiness never claims active until Project ID, environment, Lobby, Relay, and Server are configured', () => {
  const unconfigured = evaluateUgsReadiness({
    projectId: '',
    environmentName: 'production',
    relayEnabled: false,
    lobbyEnabled: false,
    dedicatedServerEndpoint: '',
  });
  assert.equal(unconfigured.isConfigured, false);
  assert.equal(unconfigured.ugsAuthReady, false);
  assert.ok(unconfigured.missingRequirements.length >= 4);

  const configured = evaluateUgsReadiness({
    projectId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    environmentName: 'production',
    relayEnabled: true,
    lobbyEnabled: true,
    dedicatedServerEndpoint: 'wss://relay.laplace.example:7777',
  });
  assert.equal(configured.isConfigured, true);
  assert.equal(configured.missingRequirements.length, 0);
});

test('Room creation validation enforces Private password, capacity 2-4, and Room ID format', () => {
  const code = generateRoomCode(() => 0.25);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);

  const badPrivate = validateRoomSettings({
    roomName: 'Abyssal Raid',
    password: '',
    maxPlayers: 4,
    visibility: 'Private',
    dungeonId: 'crimson_crypt',
    difficulty: 'Normal',
    expirationMinutes: 30,
    hostMigrationPolicy: 'MigrateToOldestClient',
  });
  assert.equal(badPrivate.valid, false);

  const validPublic = validateRoomSettings({
    roomName: 'Crimson Crypt Co-op',
    maxPlayers: 4,
    visibility: 'Public',
    dungeonId: 'sunken_sanctum',
    difficulty: 'Hard',
    expirationMinutes: 30,
    hostMigrationPolicy: 'MigrateToOldestClient',
  });
  assert.equal(validPublic.valid, true);
});

test('Movement validator clamps speed-hack teleports and out-of-bounds positions cleanly', () => {
  const legal = validatePlayerMoveDelta({
    prevX: 0,
    prevZ: 0,
    nextX: 0.2,
    nextZ: 0.2,
    dtSec: 0.05,
    maxMoveSpeedMetersPerSec: 6.0,
    arenaRadius: 15,
  });
  assert.equal(legal.accepted, true);
  assert.equal(legal.flaggedSpeedHack, false);

  const teleport = validatePlayerMoveDelta({
    prevX: 0,
    prevZ: 0,
    nextX: 18,
    nextZ: 0,
    dtSec: 0.05,
    maxMoveSpeedMetersPerSec: 6.0,
    arenaRadius: 15,
  });
  assert.equal(teleport.accepted, false);
  assert.equal(teleport.flaggedSpeedHack, true);
  assert.ok(teleport.clampedX < 2.5);
});

test('Rate limiter enforces sliding window caps and interpolation smoothly converges', () => {
  const bucket: RateLimitBucket = { timestampsMs: [] };
  assert.equal(checkSlidingWindowRateLimit(bucket, 1000, 1000, 2), true);
  assert.equal(checkSlidingWindowRateLimit(bucket, 1100, 1000, 2), true);
  assert.equal(checkSlidingWindowRateLimit(bucket, 1200, 1000, 2), false);
  assert.equal(checkSlidingWindowRateLimit(bucket, 2200, 1000, 2), true);

  const pose = interpolateEntityPose({ x: 0, z: 0, yaw: 0 }, { x: 10, z: 0, yaw: Math.PI }, 0.05, 14);
  assert.ok(pose.x > 4 && pose.x < 10);
  assert.ok(pose.yaw > 1 && pose.yaw < Math.PI);
});

test('Host disconnect policy migrates ownership or closes room safely, and class vitals scale properly', () => {
  const migrated = resolveHostDisconnect({
    policy: 'MigrateToOldestClient',
    remainingPlayerIds: ['1000000002', '1000000003'],
  });
  assert.equal(migrated.shouldCloseRoom, false);
  assert.equal(migrated.newOwnerPlayerId, '1000000002');

  const closed = resolveHostDisconnect({
    policy: 'CloseRoomSafely',
    remainingPlayerIds: ['1000000002'],
  });
  assert.equal(closed.shouldCloseRoom, true);
  assert.equal(closed.newOwnerPlayerId, null);

  const warriorLv10 = computeClassMaxVitals('warrior', 10);
  const mageLv10 = computeClassMaxVitals('mage', 10);
  assert.ok(warriorLv10.maxHp > mageLv10.maxHp);
  assert.ok(mageLv10.maxMana > warriorLv10.maxMana);
});

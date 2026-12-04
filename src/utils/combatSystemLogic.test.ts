import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCharacterStatsAtLevel, getRpgClassSpec } from './characterSystemLogic';
import {
  buildBasicAttackHitDamageInput,
  calculateCombatDamage,
  clampPositionToArena,
  CombatTargetCandidate,
  computeDodgeVector,
  createArenaEnemies,
  createInitialComboTracker,
  createInitialCooldowns,
  getClassCombatProfile,
  isHitWithinAttackCone,
  resetComboTracker,
  selectBestTargetLock,
  shouldUnlockTarget,
  tickCooldowns,
  transitionCombatState,
  triggerComboInput,
} from './combatSystemLogic';

test('all 4 RPG classes have distinct combat profiles and 3-step combo chains', () => {
  const warrior = getClassCombatProfile('warrior');
  const mage = getClassCombatProfile('mage');
  const archer = getClassCombatProfile('archer');
  const rogue = getClassCombatProfile('rogue');

  assert.equal(warrior.comboSteps.map((s) => s.name).join(' > '), 'Slash 1 > Slash 2 > Heavy Finisher');
  assert.equal(mage.comboSteps.map((s) => s.name).join(' > '), 'Magic Shot 1 > Magic Shot 2 > Arcane Burst');
  assert.equal(archer.comboSteps.map((s) => s.name).join(' > '), 'Quick Shot 1 > Quick Shot 2 > Charged Arrow');
  assert.equal(rogue.comboSteps.map((s) => s.name).join(' > '), 'Quick Slash 1 > Quick Slash 2 > Shadow Finisher');

  assert.ok(warrior.blockDamageReduction > mage.blockDamageReduction);
  assert.ok(warrior.blockDamageReduction > archer.blockDamageReduction);
  assert.equal(mage.basicAttackUsesMagic, true);
  assert.equal(archer.basicAttackIsRanged, true);
});

test('Combo chain advances through steps 1 -> 2 -> 3 and resets cleanly', () => {
  const profile = getClassCombatProfile('warrior');
  let tracker = createInitialComboTracker();

  const first = triggerComboInput(tracker, profile, 1.0);
  assert.equal(first.triggered, true);
  assert.equal(first.step.stepIndex, 0);
  assert.equal(first.nextTracker.comboCount, 1);

  tracker = { ...first.nextTracker, activeAttackRemainingSec: 0, windowRemainingSec: 0.5 };
  const second = triggerComboInput(tracker, profile, 1.0);
  assert.equal(second.triggered, true);
  assert.equal(second.step.stepIndex, 1);
  assert.equal(second.nextTracker.comboCount, 2);

  tracker = { ...second.nextTracker, activeAttackRemainingSec: 0, windowRemainingSec: 0.5 };
  const third = triggerComboInput(tracker, profile, 1.0);
  assert.equal(third.triggered, true);
  assert.equal(third.step.stepIndex, 2);
  assert.equal(third.step.isFinisher, true);

  const reset = resetComboTracker();
  assert.equal(reset.comboCount, 0);
  assert.equal(reset.currentStepIndex, 0);
});

test('DamageCalculator enforces non-negative output, critical hits, block mitigation, guard break, and hit deduplication', () => {
  const seen = new Set<string>();

  const critHit = calculateCombatDamage({
    hitEventId: 'hit_1',
    baseDamage: 100,
    physicalAttack: 145,
    magicAttack: 35,
    targetDefense: 90,
    damageMultiplier: 1.5,
    usesMagic: false,
    criticalRatePercent: 50,
    criticalDamagePercent: 200,
    randomRoll: 0.1, // 10 < 50 => Crit
    processedHitIds: seen,
  });

  assert.equal(critHit.applied, true);
  assert.equal(critHit.isCritical, true);
  assert.equal(critHit.damageType, 'Critical');
  assert.ok(critHit.finalDamage > 0);

  // Duplicate hit event must be ignored
  const duplicate = calculateCombatDamage({
    hitEventId: 'hit_1',
    baseDamage: 100,
    physicalAttack: 145,
    magicAttack: 35,
    targetDefense: 90,
    damageMultiplier: 1.5,
    usesMagic: false,
    criticalRatePercent: 50,
    criticalDamagePercent: 200,
    randomRoll: 0.1,
    processedHitIds: seen,
  });
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.ignoredReason, 'duplicate_hit_event');

  // Block reduces damage unless guard-broken
  const blocked = calculateCombatDamage({
    hitEventId: 'hit_2',
    baseDamage: 100,
    physicalAttack: 145,
    magicAttack: 35,
    targetDefense: 90,
    damageMultiplier: 1.0,
    usesMagic: false,
    criticalRatePercent: 0,
    criticalDamagePercent: 150,
    randomRoll: 0.9,
    isTargetBlocking: true,
    targetBlockReduction: 0.8,
    isGuardBreak: false,
  });
  assert.equal(blocked.wasBlocked, true);
  assert.equal(blocked.guardBroken, false);

  const guardBroken = calculateCombatDamage({
    hitEventId: 'hit_3',
    baseDamage: 100,
    physicalAttack: 145,
    magicAttack: 35,
    targetDefense: 90,
    damageMultiplier: 1.0,
    usesMagic: false,
    criticalRatePercent: 0,
    criticalDamagePercent: 150,
    randomRoll: 0.9,
    isTargetBlocking: true,
    targetBlockReduction: 0.8,
    isGuardBreak: true,
  });
  assert.equal(guardBroken.guardBroken, true);
  assert.equal(guardBroken.wasBlocked, false);
  assert.ok(guardBroken.finalDamage > blocked.finalDamage);

  // Invulnerable dodge i-frames prevent damage
  const evaded = calculateCombatDamage({
    hitEventId: 'hit_4',
    baseDamage: 200,
    physicalAttack: 200,
    magicAttack: 0,
    targetDefense: 50,
    damageMultiplier: 2,
    usesMagic: false,
    criticalRatePercent: 50,
    criticalDamagePercent: 200,
    isTargetInvulnerable: true,
  });
  assert.equal(evaded.applied, false);
  assert.equal(evaded.ignoredReason, 'invulnerable_iframe');
  assert.equal(evaded.finalDamage, 0);
});

test('CombatStateManager blocks invalid transitions when Dead or Dodging and supports Dodge cancel from Attacking', () => {
  assert.equal(transitionCombatState('Dead', 'Attacking').allowed, false);
  assert.equal(transitionCombatState('Dead', 'Idle').allowed, true);
  assert.equal(transitionCombatState('Dodging', 'Attacking').allowed, false);
  assert.equal(transitionCombatState('Attacking', 'Dodging', true).allowed, true);
  assert.equal(transitionCombatState('Attacking', 'Dodging', false).allowed, false);
});

test('Target Lock chooses closest aligned alive enemy, switches cleanly, and unlocks when dead or out of range', () => {
  const enemies = createArenaEnemies();
  const locked = selectBestTargetLock(0, 0, 0, 1, enemies, 18);
  assert.ok(locked);
  assert.equal(locked.id, 'enemy_crypt_vanguard');

  const switched = selectBestTargetLock(0, 0, 0, 1, enemies, 18, locked.id);
  assert.ok(switched);
  assert.notEqual(switched.id, locked.id);

  assert.equal(shouldUnlockTarget(0, 0, { ...locked, hp: 0, isAlive: false }, 22), true);
  assert.equal(shouldUnlockTarget(0, 30, locked, 22), true);
});

test('Dodge direction uses move input or falls back to facing yaw, and arena collision prevents wall clipping', () => {
  const fromInput = computeDodgeVector(1, 0, 0);
  assert.ok(Math.abs(fromInput.x - 1) < 0.001);

  const fromYaw = computeDodgeVector(0, 0, Math.PI / 2);
  assert.ok(Math.abs(fromYaw.x - 1) < 0.001);

  const clamped = clampPositionToArena(30, 0, 14, [{ x: 4, z: 0, radius: 0.9 }]);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= 13.5);

  const pillarPushed = clampPositionToArena(4.1, 0, 14, [{ x: 4, z: 0, radius: 0.9 }], 0.55);
  assert.ok(Math.hypot(pillarPushed.x - 4, pillarPushed.z) >= 1.44);
});

test('CooldownManager ticks consistently without going negative and BasicAttack cone checks accurately', () => {
  let cds = { ...createInitialCooldowns(), skill1: 2.5, dodge: 0.8, heavyAttack: 3.0 };
  cds = tickCooldowns(cds, 1.0);
  assert.equal(cds.skill1, 1.5);
  assert.equal(cds.dodge, 0);
  assert.equal(cds.heavyAttack, 2.0);

  assert.equal(isHitWithinAttackCone(0, 0, 0, 1, 0, 2.5, 3.1, 115), true);
  assert.equal(isHitWithinAttackCone(0, 0, 0, 1, 0, -2.5, 3.1, 115), false);

  const spec = getRpgClassSpec('warrior');
  const stats = computeCharacterStatsAtLevel(spec, 5);
  const profile = getClassCombatProfile('warrior');
  const target: CombatTargetCandidate = createArenaEnemies()[0];
  const dmgInput = buildBasicAttackHitDamageInput('test_1', spec, stats, profile, profile.comboSteps[0], target, 0.99);
  const res = calculateCombatDamage(dmgInput);
  assert.equal(res.applied, true);
  assert.ok(res.finalDamage >= 1);
});

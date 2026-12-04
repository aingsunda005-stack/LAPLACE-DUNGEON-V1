import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageToMonster,
  createEncounterWave,
  createMonsterEntity,
  isPlayerDetectedByMonster,
  MONSTER_ARCHETYPES,
  rollMonsterLoot,
  stepMonsterAI,
} from './monsterBossLogic';

test('Monster Database defines Normal, Elite, MiniBoss, and FinalBoss archetypes with LootTables', () => {
  const keys = Object.keys(MONSTER_ARCHETYPES);
  assert.ok(keys.includes('crimson_ghoul'));
  assert.ok(keys.includes('arcane_acolyte'));
  assert.ok(keys.includes('ironclad_warden'));
  assert.ok(keys.includes('obsidian_colossus'));
  assert.ok(keys.includes('abyssal_sovereign'));

  assert.equal(MONSTER_ARCHETYPES.ironclad_warden.tier, 'Elite');
  assert.equal(MONSTER_ARCHETYPES.obsidian_colossus.tier, 'MiniBoss');
  assert.equal(MONSTER_ARCHETYPES.abyssal_sovereign.tier, 'FinalBoss');
  assert.equal(MONSTER_ARCHETYPES.abyssal_sovereign.bossPhases?.length, 3);
});

test('Monster Detection uses FOV and distance, Chase pursues, and Returning triggers when player is too far', () => {
  const ghoul = createMonsterEntity('crimson_ghoul', 'g1', 0, 5);
  // Facing +PI (looking toward -Z, i.e., z < 5). Player at (0, 0) is straight ahead within 9m.
  assert.equal(isPlayerDetectedByMonster(ghoul, 0, 0, true), true);

  // Player directly behind ghoul at z=10 (5m behind) should not trigger FOV
  assert.equal(isPlayerDetectedByMonster(ghoul, 0, 10, true), false);

  // Step AI toward detected player
  const step1 = stepMonsterAI(ghoul, 0.5, 0, 0, true, 14, []);
  assert.equal(step1.monster.aiState, 'Chasing');
  assert.ok(step1.monster.z < ghoul.z, 'Chasing monster should move closer to player at z=0');

  // Player runs beyond loseTargetDistance (15.5m) -> AI returns to patrol origin
  const stepLose = stepMonsterAI(step1.monster, 0.2, 0, -25, true, 30, []);
  assert.equal(stepLose.monster.playerDetected, false);
  assert.equal(stepLose.monster.aiState, 'Returning');
});

test('Boss Phase Transition grants brief invulnerability and blocks damage until window expires', () => {
  let boss = createMonsterEntity('abyssal_sovereign', 'boss_1', 0, 6);
  // Finish intro
  boss = stepMonsterAI(boss, 1.5, 0, 0, true, 14, []).monster;
  assert.equal(boss.bossState, 'BossPhase1');
  assert.equal(boss.isInvulnerable, false);

  // Hit boss below 65% HP -> triggers Phase 2 + invulnerability window
  const hit1 = applyDamageToMonster(boss, {
    hitEventId: 'hit_phase2',
    baseDamage: 1400,
    physicalAttack: 200,
    magicAttack: 200,
    damageMultiplier: 1.5,
    usesMagic: false,
    isTrueDamage: true,
    criticalRatePercent: 0,
    criticalDamagePercent: 150,
    attackerX: 0,
    attackerZ: 0,
    arenaRadius: 14,
    arenaObstacles: [],
  });

  assert.equal(hit1.damageResult.applied, true);
  assert.equal(hit1.monster.bossPhase, 2);
  assert.equal(hit1.monster.bossState, 'BossPhase2');
  assert.equal(hit1.monster.isInvulnerable, true);
  assert.ok(hit1.phaseAnnouncement?.includes('Phase 2'));

  // Immediate follow-up hit during invulnerable phase transition must be rejected
  const blockedHit = applyDamageToMonster(hit1.monster, {
    hitEventId: 'hit_during_invuln',
    baseDamage: 500,
    physicalAttack: 100,
    magicAttack: 0,
    damageMultiplier: 1,
    usesMagic: false,
    criticalRatePercent: 0,
    criticalDamagePercent: 150,
    attackerX: 0,
    attackerZ: 0,
    arenaRadius: 14,
    arenaObstacles: [],
  });
  assert.equal(blockedHit.damageResult.applied, false);
  assert.equal(blockedHit.damageResult.ignoredReason, 'invulnerable_iframe');
});

test('Monster Loot System grants rewards once per death and prepares server validation payload', () => {
  const warden = createMonsterEntity('ironclad_warden', 'w_1', 2, 4);
  const lethal = applyDamageToMonster(warden, {
    hitEventId: 'lethal_warden',
    baseDamage: 2000,
    physicalAttack: 300,
    magicAttack: 0,
    damageMultiplier: 1.5,
    usesMagic: false,
    isTrueDamage: true,
    criticalRatePercent: 0,
    criticalDamagePercent: 150,
    attackerX: 0,
    attackerZ: 0,
    arenaRadius: 14,
    arenaObstacles: [],
  });
  assert.equal(lethal.justDied, true);
  assert.equal(lethal.monster.aiState, 'Dead');

  const roll1 = rollMonsterLoot(lethal.monster, () => 0.1);
  assert.ok(roll1.drops.length >= 1);
  assert.ok(roll1.totalExp === 340);
  assert.ok(roll1.drops[0].serverValidationPayload.includes('ironclad_warden'));

  // Second roll on same dead monster must yield zero duplicate loot
  const roll2 = rollMonsterLoot(roll1.monster, () => 0.1);
  assert.equal(roll2.drops.length, 0);
  assert.equal(roll2.totalGold, 0);
  assert.equal(roll2.totalExp, 0);
});

test('Encounter presets configure Boss Room lock for MiniBoss and FinalBoss', () => {
  const patrol = createEncounterWave('corridor_patrol');
  assert.equal(patrol.bossLocked, false);
  assert.equal(patrol.monsters.length, 3);

  const finalBoss = createEncounterWave('finalboss_sovereign');
  assert.equal(finalBoss.bossLocked, true);
  assert.equal(finalBoss.monsters[0].tier, 'FinalBoss');
});

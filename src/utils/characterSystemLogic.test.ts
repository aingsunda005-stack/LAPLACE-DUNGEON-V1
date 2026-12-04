import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBackendExpGrant,
  applyHealthDamage,
  applyHealthHeal,
  AVAILABLE_STAT_MODIFIERS,
  calculateRequiredCharacterExp,
  canActivateSkill,
  canActivateUltimate,
  computeCharacterStatsAtLevel,
  consumeMana,
  consumeStamina,
  getRpgClassSpec,
  loadSelectedCharacterId,
  MAX_CHARACTER_LEVEL,
  RPG_CHARACTER_CLASSES,
  saveSelectedCharacterId,
  stepStaminaRegen,
} from './characterSystemLogic';

test('all 4 required RPG character classes have exact role, 3 skills, and 1 ultimate', () => {
  assert.equal(RPG_CHARACTER_CLASSES.length, 4);

  const warrior = getRpgClassSpec('warrior');
  assert.equal(warrior.role, 'Melee Fighter');
  assert.deepEqual(
    warrior.skills.map((s) => s.name),
    ['Heavy Slash', 'Shield Break', 'Whirlwind Attack']
  );
  assert.equal(warrior.ultimate.name, 'Berserker Awakening');

  const mage = getRpgClassSpec('mage');
  assert.equal(mage.role, 'Magic Damage Dealer');
  assert.deepEqual(
    mage.skills.map((s) => s.name),
    ['Fireball', 'Ice Shard', 'Arcane Blast']
  );
  assert.equal(mage.ultimate.name, 'Meteor Storm');

  const archer = getRpgClassSpec('archer');
  assert.equal(archer.role, 'Ranged Damage Dealer');
  assert.deepEqual(
    archer.skills.map((s) => s.name),
    ['Multi Shot', 'Piercing Arrow', 'Rain of Arrows']
  );
  assert.equal(archer.ultimate.name, 'Celestial Barrage');

  const rogue = getRpgClassSpec('rogue');
  assert.equal(rogue.role, 'Assassin');
  assert.deepEqual(
    rogue.skills.map((s) => s.name),
    ['Shadow Strike', 'Dash', 'Phantom Slash']
  );
  assert.equal(rogue.ultimate.name, 'Shadow Execution');

  // Verify class fantasy stat ordering
  assert.ok(warrior.baseStats.maxHp > mage.baseStats.maxHp);
  assert.ok(mage.baseStats.magicAttack > warrior.baseStats.magicAttack);
  assert.ok(mage.baseStats.maxMana > warrior.baseStats.maxMana);
  assert.ok(archer.baseStats.criticalRate > warrior.baseStats.criticalRate);
  assert.ok(rogue.baseStats.criticalDamage > archer.baseStats.criticalDamage);
  assert.ok(rogue.baseStats.movementSpeed > warrior.baseStats.movementSpeed);
});

test('computeCharacterStatsAtLevel scales with level and applies buffs & debuffs accurately', () => {
  const warrior = getRpgClassSpec('warrior');
  const lv1 = computeCharacterStatsAtLevel(warrior, 1);
  const lv5 = computeCharacterStatsAtLevel(warrior, 5);

  assert.equal(lv1.maxHp, 1400);
  assert.equal(lv5.maxHp, 1400 + 135 * 4);
  assert.equal(lv5.physicalAttack, 145 + 14 * 4);

  const shout = AVAILABLE_STAT_MODIFIERS.find((m) => m.id === 'buff_battle_shout')!;
  const sunder = AVAILABLE_STAT_MODIFIERS.find((m) => m.id === 'debuff_armor_sunder')!;
  const buffed = computeCharacterStatsAtLevel(warrior, 1, [shout, sunder]);

  assert.equal(buffed.physicalAttack, Math.round(145 * 1.2));
  assert.equal(buffed.defense, Math.round(115 * 0.75));
});

test('health, mana, and stamina systems enforce clamping and regen delay', () => {
  const dmg = applyHealthDamage(1000, 1400, 200, 180); // 180 / 360 = 50% mitigation => 100 damage
  assert.equal(dmg.mitigatedDamage, 100);
  assert.equal(dmg.currentHp, 900);
  assert.equal(dmg.isDead, false);

  const lethal = applyHealthDamage(50, 1400, 500, 0);
  assert.equal(lethal.currentHp, 0);
  assert.equal(lethal.isDead, true);

  assert.equal(applyHealthHeal(900, 1400, 9999), 1400);

  const failMana = consumeMana(20, 42);
  assert.equal(failMana.success, false);
  assert.equal(failMana.remainingMana, 20);

  const okMana = consumeMana(100, 42);
  assert.equal(okMana.success, true);
  assert.equal(okMana.remainingMana, 58);

  const sprint = consumeStamina(100, 25, 0.8);
  assert.equal(sprint.success, true);
  assert.equal(sprint.remainingStamina, 75);

  // During regen delay stamina must not recover yet
  const duringDelay = stepStaminaRegen(sprint.remainingStamina, 120, sprint.regenDelayRemaining, 25, 0.5);
  assert.equal(duringDelay.stamina, 75);
  assert.ok(duringDelay.regenDelayRemaining > 0);

  // After delay clears stamina recovers
  const afterDelay = stepStaminaRegen(duringDelay.stamina, 120, 0, 25, 1.0);
  assert.equal(afterDelay.stamina, 100);
});

test('skill activation & ultimate readiness guards validate level, cooldown, mana, and energy', () => {
  const mage = getRpgClassSpec('mage');
  const fireball = mage.skills[0];

  assert.equal(canActivateSkill(fireball, 1, 0, 200, 100).ok, true);
  assert.equal(canActivateSkill(fireball, 1, 1.5, 200, 100).ok, false);
  assert.equal(canActivateSkill(fireball, 1, 0, 10, 100).ok, false);
  assert.equal(canActivateSkill({ ...fireball, unlockLevel: 5 }, 3, 0, 200, 100).ok, false);

  assert.equal(canActivateUltimate(75, 100, 0).ok, false);
  assert.equal(canActivateUltimate(100, 100, 4.0).ok, false);
  assert.equal(canActivateUltimate(100, 100, 0).ok, true);
});

test('character EXP progression curve & level cap calculate accurately', () => {
  assert.equal(calculateRequiredCharacterExp(1), 120);
  assert.equal(calculateRequiredCharacterExp(2), 480);

  const res = applyBackendExpGrant(1, 0, 0, 620); // Lv1 needs 120, rem 500 -> Lv2 needs 480, rem 20 -> Lv3
  assert.equal(res.level, 3);
  assert.equal(res.exp, 20);
  assert.equal(res.totalExp, 620);
  assert.equal(res.leveledUpBy, 2);

  const capped = applyBackendExpGrant(MAX_CHARACTER_LEVEL, 0, 999999, 500);
  assert.equal(capped.level, MAX_CHARACTER_LEVEL);
  assert.equal(capped.exp, 0);
});

test('selected character persistence defaults safely to warrior and stores valid selections', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  assert.equal(loadSelectedCharacterId(null), 'warrior');
  assert.equal(loadSelectedCharacterId(mockStorage), 'warrior');

  saveSelectedCharacterId('rogue', mockStorage);
  assert.equal(loadSelectedCharacterId(mockStorage), 'rogue');

  mem.set('laplace_selected_rpg_character_v1', 'invalid_class');
  assert.equal(loadSelectedCharacterId(mockStorage), 'warrior');
});

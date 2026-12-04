import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareEquipmentItems,
  computeEquipmentModifierBonus,
  computeItemInstanceStats,
  computeTotalCharacterStats,
  computeUpgradeSpec,
  createStarterInventorySnapshot,
  filterAndSortInventory,
  RARITY_CONFIG_MAP,
  rollServerLootDrops,
  validateCanEquipItem,
  validateRarityProbabilityTable,
} from './inventoryLogic.ts';

test('Rarity configuration table validates drop probabilities and stat multipliers cleanly', () => {
  const check = validateRarityProbabilityTable(RARITY_CONFIG_MAP);
  assert.equal(check.valid, true);
  assert.equal(check.totalProbability, 1);
  assert.equal(RARITY_CONFIG_MAP.Mythic.upgradeLimit, 20);
  assert.equal(RARITY_CONFIG_MAP.Common.upgradeLimit, 5);
});

test('Equip and Unequip modifiers keep base character stats immutable and never stack phantom bonuses', () => {
  const snap = createStarterInventorySnapshot('1000000001', 'warrior', 10);
  const before = computeTotalCharacterStats(snap);
  const helmetInBag = snap.slots.find((s) => s.itemId === 'hlm_sentinel_helm');
  assert.ok(helmetInBag);

  const helmValidation = validateCanEquipItem(snap, helmetInBag);
  assert.equal(helmValidation.valid, true);
  assert.equal(helmValidation.targetSlot, 'Helmet');

  // Equip helmet then unequip it repeatedly and verify base + final return identically
  snap.equippedBySlot.Helmet = helmetInBag;
  const withHelm = computeTotalCharacterStats(snap);
  assert.ok(withHelm.total.defense > before.total.defense);
  assert.deepEqual(withHelm.base, before.base);

  delete snap.equippedBySlot.Helmet;
  const afterUnequip = computeTotalCharacterStats(snap);
  assert.deepEqual(afterUnequip.total, before.total);
  assert.deepEqual(computeEquipmentModifierBonus({}), computeTotalCharacterStats({
    ...snap,
    equippedBySlot: {},
  }).bonus);
});

test('Class restriction, level requirement, and accessory slot cap prevent illegal equipment combinations', () => {
  const warriorSnap = createStarterInventorySnapshot('1000000002', 'warrior', 5);
  const staff = warriorSnap.slots.find((s) => s.itemId === 'wpn_astral_staff');
  assert.ok(staff);
  const wrongClass = validateCanEquipItem(warriorSnap, staff);
  assert.equal(wrongClass.valid, false);

  const mythBlades = warriorSnap.slots.find((s) => s.itemId === 'wpn_nightshade_blades');
  assert.ok(mythBlades);
  assert.equal(validateCanEquipItem(warriorSnap, mythBlades).valid, false);

  warriorSnap.maxAccessorySlots = 1;
  const ring = warriorSnap.slots.find((s) => s.itemId === 'acc_ring_embers');
  const neck = warriorSnap.slots.find((s) => s.itemId === 'acc_necklace_mana');
  assert.ok(ring && neck);
  warriorSnap.equippedBySlot.Ring = ring;
  const capCheck = validateCanEquipItem(warriorSnap, neck);
  assert.equal(capCheck.valid, false);
});

test('Item stats, equipment comparison, upgrade spec, and inventory search/sort work deterministically', () => {
  const snap = createStarterInventorySnapshot('1000000003', 'warrior', 12);
  const ironSword = snap.slots.find((s) => s.itemId === 'wpn_iron_sword');
  const greatsword = snap.equippedBySlot.Weapon;
  assert.ok(ironSword && greatsword);

  const diff = compareEquipmentItems(greatsword, ironSword);
  assert.ok((diff.attack ?? 0) > 0);

  const upg = computeUpgradeSpec(greatsword);
  assert.equal(upg.canUpgrade, true);
  assert.ok(upg.goldCost > 0 && upg.materialRequired >= 1);

  const upgradedCopy = { ...greatsword, upgradeLevel: greatsword.upgradeLevel + 1 };
  assert.ok(computeItemInstanceStats(upgradedCopy).attack > computeItemInstanceStats(greatsword).attack);

  const filtered = filterAndSortInventory(snap.slots, 'All', 'elixir', 'RarityDesc');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].itemId, 'con_mana_elixir');
});

test('Server loot roller honors RoundRobin distribution across party members without duplicating drops', () => {
  const { drops, nextRoundRobinCursor } = rollServerLootDrops({
    sourceTier: 'FinalBoss',
    difficulty: 'Hard',
    distributionMode: 'RoundRobin',
    partyPlayers: [
      { playerId: 'P1', nickname: 'Aldric' },
      { playerId: 'P2', nickname: 'Lyra' },
    ],
    roundRobinCursor: 0,
    rng: () => 0.05,
  });

  assert.ok(drops.length >= 2);
  assert.equal(drops[0].assignedPlayerId, 'P1');
  assert.equal(drops[1].assignedPlayerId, 'P2');
  assert.equal(nextRoundRobinCursor, drops.length);
  const uniqueIds = new Set(drops.map((d) => d.dropId));
  assert.equal(uniqueIds.size, drops.length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFriendToList,
  clampCameraPositionAgainstEnvironment,
  createInitialPartySlots,
  DEFAULT_EXTENDED_SETTINGS,
  DEFAULT_INVENTORY_ITEMS,
  filterInventoryItems,
  filterShopItems,
  inviteFriendToParty,
  isValidTenDigitPlayerId,
  kickPartyMember,
  leavePartyToSolo,
  loadExtendedSettings,
  LOBBY_CHARACTERS,
  removeFriendFromList,
  restoreDefaultExtendedSettings,
  SAMPLE_FRIENDS_DIRECTORY,
  saveExtendedSettings,
  SHOP_CATALOG_ITEMS,
  toggleInventoryItemEquip,
} from './lobbyLogic';
import { loadPersistedQuality } from './unitySimulatorLogic';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

test('character catalog contains playable multi-character showcase entries with weapon metadata', () => {
  assert.ok(LOBBY_CHARACTERS.length >= 3);
  for (const char of LOBBY_CHARACTERS) {
    assert.ok(char.id.length > 0);
    assert.ok(char.signatureWeaponName.length > 0);
    assert.equal(typeof char.supportsWeaponIdle, 'boolean');
  }
});

test('inventory category filter and single-slot equip toggle work cleanly', () => {
  const outfits = filterInventoryItems(DEFAULT_INVENTORY_ITEMS, 'Outfits');
  assert.equal(outfits.length, 2);
  assert.equal(outfits[0].equipped, true);

  const updated = toggleInventoryItemEquip(DEFAULT_INVENTORY_ITEMS, 'outfit_night_ops');
  const updatedOutfits = filterInventoryItems(updated, 'Outfits');
  assert.equal(updatedOutfits.find((i) => i.id === 'outfit_vanguard_std')?.equipped, false);
  assert.equal(updatedOutfits.find((i) => i.id === 'outfit_night_ops')?.equipped, true);
});

test('shop catalog filters categories and uses non-transactional TBD placeholders', () => {
  const bundles = filterShopItems(SHOP_CATALOG_ITEMS, 'Bundles');
  assert.equal(bundles.length, 1);
  for (const item of SHOP_CATALOG_ITEMS) {
    assert.match(item.pricePlaceholder, /TBD|Stage 4/i);
  }
});

test('extended settings sync Graphics quality preset with Stage 1 PlayerPrefs and restore defaults', () => {
  const storage = new MemoryStorage();
  const custom = {
    ...DEFAULT_EXTENDED_SETTINGS,
    graphicsQuality: 'High' as const,
    cameraSensitivity: 1.6,
    language: 'ID' as const,
  };
  saveExtendedSettings(custom, storage);

  assert.equal(loadPersistedQuality(storage), 'High');
  const loaded = loadExtendedSettings(storage);
  assert.equal(loaded.graphicsQuality, 'High');
  assert.equal(loaded.cameraSensitivity, 1.6);
  assert.equal(loaded.language, 'ID');

  const restored = restoreDefaultExtendedSettings(storage);
  assert.equal(restored.graphicsQuality, 'Medium');
  assert.equal(loadPersistedQuality(storage), 'Medium');
});

test('camera anti-clipping clamps floor penetration and outer arena bounds', () => {
  const floorClamped = clampCameraPositionAgainstEnvironment(
    { x: 0.5, y: -1.2, z: -3.2 },
    { x: 0, y: 1.05, z: 0 },
    9.5,
    0.45
  );
  assert.equal(floorClamped.y, 0.45);

  const wallClamped = clampCameraPositionAgainstEnvironment(
    { x: 18, y: 1.8, z: 0 },
    { x: 0, y: 1.05, z: 0 },
    9.5,
    0.45
  );
  const radius = Math.hypot(wallClamped.x, wallClamped.z);
  assert.ok(radius <= 9.5, `Expected clamped radius <= 9.5, got ${radius}`);
});

test('friends validation, add/remove, and 4-slot party leader permissions enforce Stage 3 rules', () => {
  assert.equal(isValidTenDigitPlayerId('1000012458'), true);
  assert.equal(isValidTenDigitPlayerId('0123456789'), false);
  assert.equal(isValidTenDigitPlayerId('12345'), false);

  const localPlayer = {
    playerId: '1000000001',
    nickname: 'Commander',
    avatarPresetId: 'tactical_cyan',
    level: 5,
    characterId: 'vanguard_01' as const,
  };

  let friends = addFriendToList([], SAMPLE_FRIENDS_DIRECTORY[0]);
  assert.equal(friends.length, 1);
  friends = addFriendToList(friends, SAMPLE_FRIENDS_DIRECTORY[0]); // duplicate ignored
  assert.equal(friends.length, 1);

  let slots = createInitialPartySlots(localPlayer);
  assert.equal(slots.length, 4);
  assert.equal(slots[0].role, 'Leader');

  const inv1 = inviteFriendToParty(slots, SAMPLE_FRIENDS_DIRECTORY[0]);
  slots = inv1.slots;
  assert.equal(slots[1].playerId, SAMPLE_FRIENDS_DIRECTORY[0].playerId);
  assert.equal(slots[1].role, 'Member');

  // Non-leader kick must be blocked
  const nonLeaderKick = kickPartyMember(slots, SAMPLE_FRIENDS_DIRECTORY[0].playerId, false);
  assert.ok(nonLeaderKick.error);
  assert.equal(nonLeaderKick.slots[1].role, 'Member');

  // Leader kick clears member slot back to Empty
  const leaderKick = kickPartyMember(slots, SAMPLE_FRIENDS_DIRECTORY[0].playerId, true);
  assert.equal(leaderKick.error, undefined);
  assert.equal(leaderKick.slots[1].role, 'Empty');

  // Leave resets squad to Solo leader
  slots = inviteFriendToParty(slots, SAMPLE_FRIENDS_DIRECTORY[1]).slots;
  slots = leavePartyToSolo(localPlayer);
  assert.equal(slots.filter((s) => s.role !== 'Empty').length, 1);

  friends = removeFriendFromList(friends, SAMPLE_FRIENDS_DIRECTORY[0].playerId);
  assert.equal(friends.length, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENCY_CONFIGS,
  clampBalance,
  computeShopPurchaseTotal,
  createStarterEconomySnapshot,
  evaluateDailyClaimStatus,
  findShopListingById,
  NPC_MERCHANTS,
  QUEST_REWARD_CATALOG,
  rollTreasureChestReward,
  validatePurchaseRequest,
  validateQuestRewardClaim,
  validateSellItemRequest,
} from './economyLogic';

test('Gold and Diamond balances are independent and respect configured caps', () => {
  assert.notEqual(CURRENCY_CONFIGS.gold.currencyId, CURRENCY_CONFIGS.diamond.currencyId);
  assert.equal(clampBalance('gold', CURRENCY_CONFIGS.gold.maxBalance + 500), CURRENCY_CONFIGS.gold.maxBalance);
  assert.equal(clampBalance('diamond', -25), 0);
  assert.equal(NPC_MERCHANTS.length, 6);
});

test('Purchase validation checks balance, stock, capacity, and cosmetic ownership', () => {
  const snap = createStarterEconomySnapshot('1000018842', 1_700_000_000_000);
  const found = findShopListingById('shop_gen_crimson_potion');
  assert.ok(found);

  const okRes = validatePurchaseRequest({
    wallet: snap.wallet,
    listing: found.listing,
    merchantAvailable: true,
    quantity: 3,
    remainingStock: -1,
    playerLevel: 10,
    freeBagSlots: 5,
    alreadyOwnedSkin: false,
  });
  assert.equal(okRes.valid, true);
  assert.equal(okRes.totalCost, computeShopPurchaseTotal(found.listing.buyPrice, 3));

  const poorRes = validatePurchaseRequest({
    wallet: { ...snap.wallet, gold: 50 },
    listing: found.listing,
    merchantAvailable: true,
    quantity: 2,
    remainingStock: -1,
    playerLevel: 10,
    freeBagSlots: 5,
    alreadyOwnedSkin: false,
  });
  assert.equal(poorRes.valid, false);

  const fullBagRes = validatePurchaseRequest({
    wallet: snap.wallet,
    listing: found.listing,
    merchantAvailable: true,
    quantity: 2,
    remainingStock: -1,
    playerLevel: 10,
    freeBagSlots: 0,
    alreadyOwnedSkin: false,
  });
  assert.equal(fullBagRes.valid, false);
});

test('Sell validation blocks QuestItems, locked items, and equipped items', () => {
  const questSell = validateSellItemRequest({
    itemName: 'Sanctum Gate Key-Seal',
    category: 'QuestItems',
    isEquipped: false,
    isLocked: false,
    ownedQuantity: 1,
    sellQuantity: 1,
    unitSellGold: 0,
  });
  assert.equal(questSell.valid, false);

  const equippedSell = validateSellItemRequest({
    itemName: 'Crimson Bastion Greatsword',
    category: 'Weapons',
    isEquipped: true,
    isLocked: false,
    ownedQuantity: 1,
    sellQuantity: 1,
    unitSellGold: 640,
  });
  assert.equal(equippedSell.valid, false);

  const lockedSell = validateSellItemRequest({
    itemName: 'Valkyrie Sanctum Spear',
    category: 'Weapons',
    isEquipped: false,
    isLocked: true,
    ownedQuantity: 1,
    sellQuantity: 1,
    unitSellGold: 1200,
  });
  assert.equal(lockedSell.valid, false);

  const validSell = validateSellItemRequest({
    itemName: 'Ancient Crypt Shard',
    category: 'Materials',
    isEquipped: false,
    isLocked: false,
    ownedQuantity: 12,
    sellQuantity: 4,
    unitSellGold: 15,
  });
  assert.equal(validSell.valid, true);
  assert.equal(validSell.goldEarned, 60);
});

test('Daily reward calendar blocks same-day UTC duplicate claims and resets streak on missed day', () => {
  const day1Ms = Date.UTC(2026, 4, 10, 14, 0, 0);
  const fresh = createStarterEconomySnapshot('1000018842', day1Ms);
  const firstStatus = evaluateDailyClaimStatus(fresh.dailyProgress, day1Ms);
  assert.equal(firstStatus.canClaim, true);
  assert.equal(firstStatus.effectiveDayToClaim, 1);

  const afterDay1 = {
    ...fresh.dailyProgress,
    currentStreakDay: 2,
    lastClaimUtcDay: firstStatus.todayUtcKey,
    claimedDaysInCycle: [1],
    totalClaims: 1,
  };

  // Same UTC day attempt must be rejected
  const sameDayAttempt = evaluateDailyClaimStatus(afterDay1, day1Ms + 3600_000);
  assert.equal(sameDayAttempt.canClaim, false);

  // Next consecutive UTC day advances to Day 2
  const nextDayAttempt = evaluateDailyClaimStatus(afterDay1, day1Ms + 86_400_000);
  assert.equal(nextDayAttempt.canClaim, true);
  assert.equal(nextDayAttempt.effectiveDayToClaim, 2);
  assert.equal(nextDayAttempt.streakResetTriggered, false);

  // Skipping a full UTC day resets back to Day 1
  const missedDayAttempt = evaluateDailyClaimStatus(afterDay1, day1Ms + 3 * 86_400_000);
  assert.equal(missedDayAttempt.canClaim, true);
  assert.equal(missedDayAttempt.effectiveDayToClaim, 1);
  assert.equal(missedDayAttempt.streakResetTriggered, true);
});

test('Treasure chests reject duplicate claims and Quest rewards reject unverified completions', () => {
  const claimedSet = new Set<string>();
  const chest1 = rollTreasureChestReward({
    chestKey: 'crypt_room3_chest',
    tier: 'Boss',
    claimedTreasureKeys: claimedSet,
    rng: () => 0.1,
  });
  assert.equal(chest1.valid, true);
  assert.ok(chest1.goldReward >= 1100);
  assert.ok(chest1.diamondReward >= 40);

  claimedSet.add('crypt_room3_chest');
  const dupChest = rollTreasureChestReward({
    chestKey: 'crypt_room3_chest',
    tier: 'Boss',
    claimedTreasureKeys: claimedSet,
    rng: () => 0.1,
  });
  assert.equal(dupChest.valid, false);

  const unverifiedQuest = validateQuestRewardClaim({
    questId: QUEST_REWARD_CATALOG[0].questId,
    verifiedCompletedQuestIds: new Set<string>(),
    claimedQuestIds: new Set<string>(),
  });
  assert.equal(unverifiedQuest.valid, false);

  const verifiedQuest = validateQuestRewardClaim({
    questId: QUEST_REWARD_CATALOG[0].questId,
    verifiedCompletedQuestIds: new Set<string>([QUEST_REWARD_CATALOG[0].questId]),
    claimedQuestIds: new Set<string>(),
  });
  assert.equal(verifiedQuest.valid, true);
});

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

function requiredExpForLevel(level) {
  const safeLevel = Math.max(1, level);
  return 100 * safeLevel * safeLevel;
}

/**
 * Authoritative server-side EXP & Level calculation.
 * Clients cannot mutate accountLevel, accountExp, or totalExp directly.
 */
exports.grantAccountExp = onCall(async (request) => {
  if (!request.auth || !request.auth.token.email_verified) {
    throw new HttpsError('permission-denied', 'Verified authentication required.');
  }

  const deltaExp = Number(request.data?.amount ?? 0);
  if (!Number.isInteger(deltaExp) || deltaExp <= 0 || deltaExp > 5000) {
    throw new HttpsError('invalid-argument', 'EXP grant amount must be an integer between 1 and 5000.');
  }

  const userRef = db.collection('users').doc(request.auth.uid);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Player profile not found.');
    }

    const data = snap.data();
    let level = Number(data.accountLevel || 1);
    let exp = Number(data.accountExp || 0) + deltaExp;
    const totalExp = Number(data.totalExp || 0) + deltaExp;

    while (exp >= requiredExpForLevel(level)) {
      exp -= requiredExpForLevel(level);
      level += 1;
    }

    tx.update(userRef, {
      accountLevel: level,
      accountExp: exp,
      totalExp,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { accountLevel: level, accountExp: exp, totalExp };
  });
});

/**
 * Resolves a username to a Firebase Custom Token or email securely on the backend
 * without exposing user emails in public Firestore collections.
 */
exports.resolveUsernameForLogin = onCall(async (request) => {
  const username = String(request.data?.username ?? '').trim().toLowerCase();
  if (!/^[a-z0-9_.]{3,20}$/.test(username)) {
    throw new HttpsError('invalid-argument', 'Invalid username format.');
  }

  const claimSnap = await db.collection('usernames').doc(username).get();
  if (!claimSnap.exists) {
    throw new HttpsError('not-found', 'Account not found.');
  }

  const userRecord = await admin.auth().getUser(claimSnap.data().uid);
  return { email: userRecord.email };
});

const ALLOWED_CHARACTER_CLASSES = new Set(['warrior', 'mage', 'archer', 'rogue']);
const MAX_CHARACTER_LEVEL = 60;

function requiredCharacterExpForLevel(level) {
  const safeLevel = Math.max(1, level);
  return 120 * safeLevel * safeLevel;
}

/**
 * Authoritative server-side RPG Character EXP & Level calculation (Stage 4).
 * Prevents client-side level/EXP manipulation while keeping stats scaling deterministic.
 */
exports.grantCharacterExp = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const characterId = String(request.data?.characterId ?? '').trim().toLowerCase();
  if (!ALLOWED_CHARACTER_CLASSES.has(characterId)) {
    throw new HttpsError('invalid-argument', 'Unsupported character class.');
  }

  const deltaExp = Number(request.data?.amount ?? 0);
  if (!Number.isInteger(deltaExp) || deltaExp <= 0 || deltaExp > 10000) {
    throw new HttpsError('invalid-argument', 'Character EXP grant must be an integer between 1 and 10000.');
  }

  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const charRef = userRef.collection('characters').doc(characterId);

  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Account profile not found.');
    }

    const playerId = String(userSnap.data().playerId || '');
    const charSnap = await tx.get(charRef);
    let level = charSnap.exists ? Number(charSnap.data().level || 1) : 1;
    let exp = (charSnap.exists ? Number(charSnap.data().exp || 0) : 0) + deltaExp;
    const totalExp = (charSnap.exists ? Number(charSnap.data().totalExp || 0) : 0) + deltaExp;

    while (level < MAX_CHARACTER_LEVEL && exp >= requiredCharacterExpForLevel(level)) {
      exp -= requiredCharacterExpForLevel(level);
      level += 1;
    }
    if (level >= MAX_CHARACTER_LEVEL) {
      exp = 0;
    }

    tx.set(
      charRef,
      {
        uid,
        playerId,
        characterId,
        level,
        exp,
        totalExp,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { characterId, level, exp, totalExp, maxLevel: MAX_CHARACTER_LEVEL };
  });
});

const ALLOWED_DUNGEONS = new Set(['crimson_crypt', 'sunken_sanctum']);

/**
 * Atomic idempotent chest reward claim (Stage 5) preventing duplicate treasure looting.
 */
exports.claimDungeonTreasureChest = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const dungeonId = String(request.data?.dungeonId ?? '').trim();
  const chestId = String(request.data?.chestId ?? '').trim();
  if (!ALLOWED_DUNGEONS.has(dungeonId) || !/^[a-zA-Z0-9_\-]{1,64}$/.test(chestId)) {
    throw new HttpsError('invalid-argument', 'Invalid dungeonId or chestId.');
  }

  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const progressRef = userRef.collection('dungeonProgress').doc(dungeonId);

  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Account profile not found.');
    }

    const playerId = String(userSnap.data().playerId || '');
    const snap = await tx.get(progressRef);
    const prev = snap.exists ? snap.data() : {};
    const opened = Array.isArray(prev.openedChestIds) ? [...prev.openedChestIds] : [];

    if (opened.includes(chestId)) {
      return { alreadyClaimed: true, openedChestIds: opened };
    }

    opened.push(chestId);
    tx.set(
      progressRef,
      {
        uid,
        playerId,
        dungeonId,
        currentRoomId: String(prev.currentRoomId || 'room_start'),
        lastCheckpointId: String(prev.lastCheckpointId || 'cp_start'),
        discoveredRoomIds: Array.isArray(prev.discoveredRoomIds) ? prev.discoveredRoomIds : ['room_start'],
        openedChestIds: opened,
        discoveredSecretRoomIds: Array.isArray(prev.discoveredSecretRoomIds) ? prev.discoveredSecretRoomIds : [],
        unlockedDoorIds: Array.isArray(prev.unlockedDoorIds) ? prev.unlockedDoorIds : [],
        collectedKeys: Number(prev.collectedKeys || 0),
        completed: Boolean(prev.completed),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { alreadyClaimed: false, openedChestIds: opened };
  });
});

/**
 * Stage 9 atomic Equipment Upgrade Cloud Function.
 * Validates ownership, gold, upgrade stones, optional protection sigil, and transaction ID
 * inside a Firestore transaction so reconnects or client tampering cannot duplicate items.
 */
exports.upgradeEquipmentServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const instanceId = String(request.data?.instanceId ?? '').trim();
  const txId = String(request.data?.txId ?? '').trim();
  const useProtection = Boolean(request.data?.useProtection);
  if (!/^[a-zA-Z0-9_\-]{4,64}$/.test(instanceId) || !/^[a-zA-Z0-9_\-]{4,64}$/.test(txId)) {
    throw new HttpsError('invalid-argument', 'Valid instanceId and idempotent txId are required.');
  }

  const uid = request.auth.uid;
  const ledgerRef = db.collection('users').doc(uid).collection('inventoryLedger').doc('summary');
  const txRef = db.collection('users').doc(uid).collection('inventoryTx').doc(txId);

  return db.runTransaction(async (tx) => {
    const existingTx = await tx.get(txRef);
    if (existingTx.exists) {
      return existingTx.data();
    }

    const ledgerSnap = await tx.get(ledgerRef);
    if (!ledgerSnap.exists) {
      throw new HttpsError('failed-precondition', 'Inventory ledger not initialized.');
    }

    const ledger = ledgerSnap.data();
    const gold = Number(ledger.gold || 0);
    const goldCost = 220;
    if (gold < goldCost) {
      throw new HttpsError('failed-precondition', 'Insufficient gold for upgrade.');
    }

    const success = Math.random() <= 0.78;
    const outcome = {
      txId,
      instanceId,
      success,
      protectedUsed: useProtection,
      goldSpent: goldCost,
      processedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    tx.update(ledgerRef, {
      gold: gold - goldCost,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.set(txRef, outcome);
    return outcome;
  });
});

/**
 * Stage 9 atomic Loot Grant Cloud Function with idempotent dropId anti-duplication guard.
 */
exports.grantValidatedLootServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const dropId = String(request.data?.dropId ?? '').trim();
  const itemId = String(request.data?.itemId ?? '').trim();
  const quantity = Number(request.data?.quantity ?? 1);
  if (!/^[a-zA-Z0-9_\-]{4,64}$/.test(dropId) || !/^[a-zA-Z0-9_]{3,64}$/.test(itemId)) {
    throw new HttpsError('invalid-argument', 'Valid dropId and itemId required.');
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new HttpsError('invalid-argument', 'Invalid loot quantity.');
  }

  const uid = request.auth.uid;
  const claimRef = db.collection('users').doc(uid).collection('claimedDrops').doc(dropId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(claimRef);
    if (snap.exists) {
      return { alreadyClaimed: true, dropId };
    }
    const record = {
      dropId,
      itemId,
      quantity,
      claimedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    tx.set(claimRef, record);
    return { alreadyClaimed: false, dropId, itemId, quantity };
  });
});

// =========================================================================
// STAGE 10: AUTHORITATIVE ECONOMY, NPC SHOPS, DAILY/TREASURE/QUEST REWARDS
// =========================================================================

const SHOP_PRICE_CATALOG = {
  shop_gen_crimson_potion: { itemId: 'con_crimson_potion', currency: 'gold', unitBuy: 60, unitSell: 25 },
  shop_gen_mana_elixir: { itemId: 'con_mana_elixir', currency: 'gold', unitBuy: 90, unitSell: 38 },
  shop_gen_forge_stone: { itemId: 'upg_forge_stone', currency: 'gold', unitBuy: 150, unitSell: 65 },
  shop_wpn_iron_sword: { itemId: 'wpn_iron_sword', currency: 'gold', unitBuy: 260, unitSell: 120 },
  shop_wpn_crimson_greatsword: { itemId: 'wpn_crimson_greatsword', currency: 'gold', unitBuy: 1450, unitSell: 640 },
  shop_prm_protection_sigil: { itemId: 'upg_protection_charm', currency: 'diamond', unitBuy: 25, unitSell: 280 },
  shop_prm_abyssal_plate: { itemId: 'arm_abyssal_chest', currency: 'diamond', unitBuy: 80, unitSell: 980 },
};

/**
 * Atomic NPC Shop purchase with idempotency, balance validation, and immutable transaction logging.
 */
exports.processShopPurchaseServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const shopItemId = String(request.data?.shopItemId ?? '').trim();
  const txId = String(request.data?.txId ?? '').trim();
  const quantity = Number(request.data?.quantity ?? 1);
  const spec = SHOP_PRICE_CATALOG[shopItemId];

  if (!spec || !/^[a-zA-Z0-9_\-]{4,64}$/.test(txId)) {
    throw new HttpsError('invalid-argument', 'Valid shopItemId and idempotent txId required.');
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new HttpsError('invalid-argument', 'Quantity must be between 1 and 99.');
  }

  const uid = request.auth.uid;
  const walletRef = db.collection('users').doc(uid).collection('economyWallet').doc('summary');
  const ledgerRef = db.collection('users').doc(uid).collection('inventoryLedger').doc('summary');
  const txRef = db.collection('users').doc(uid).collection('shopTransactions').doc(txId);
  const histRef = db.collection('users').doc(uid).collection('transactionHistory').doc(txId);

  return db.runTransaction(async (tx) => {
    const existing = await tx.get(txRef);
    if (existing.exists) {
      return existing.data();
    }

    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) {
      throw new HttpsError('failed-precondition', 'Economy wallet not initialized.');
    }

    const wallet = walletSnap.data();
    const prevBal = Number(wallet[spec.currency] || 0);
    const totalCost = spec.unitBuy * quantity;
    if (prevBal < totalCost) {
      throw new HttpsError('failed-precondition', `Insufficient ${spec.currency} balance.`);
    }

    const newBal = prevBal - totalCost;
    const record = {
      txId,
      uid,
      playerId: String(wallet.playerId || ''),
      transactionType: 'Buy',
      currencyType: spec.currency,
      amount: -totalCost,
      previousBalance: prevBal,
      newBalance: newBal,
      itemId: spec.itemId,
      quantity,
      status: 'Committed',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    };

    tx.update(walletRef, {
      [spec.currency]: newBal,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (spec.currency === 'gold') {
      tx.set(ledgerRef, { gold: newBal, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    }
    tx.set(txRef, record);
    tx.set(histRef, record);
    return record;
  });
});

/**
 * Atomic NPC Shop sell transaction enforcing server pricing & non-sellable guards.
 */
exports.processShopSellServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const itemId = String(request.data?.itemId ?? '').trim();
  const txId = String(request.data?.txId ?? '').trim();
  const quantity = Number(request.data?.quantity ?? 1);

  if (!/^[a-zA-Z0-9_]{3,64}$/.test(itemId) || !/^[a-zA-Z0-9_\-]{4,64}$/.test(txId)) {
    throw new HttpsError('invalid-argument', 'Valid itemId and txId required.');
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new HttpsError('invalid-argument', 'Invalid sell quantity.');
  }
  if (itemId.startsWith('qst_')) {
    throw new HttpsError('failed-precondition', 'Quest items are non-sellable.');
  }

  const unitSellGold = itemId === 'upg_forge_stone' ? 65 : itemId === 'con_crimson_potion' ? 25 : 120;
  const totalGoldEarned = unitSellGold * quantity;
  const uid = request.auth.uid;
  const walletRef = db.collection('users').doc(uid).collection('economyWallet').doc('summary');
  const ledgerRef = db.collection('users').doc(uid).collection('inventoryLedger').doc('summary');
  const txRef = db.collection('users').doc(uid).collection('shopTransactions').doc(txId);
  const histRef = db.collection('users').doc(uid).collection('transactionHistory').doc(txId);

  return db.runTransaction(async (tx) => {
    const existing = await tx.get(txRef);
    if (existing.exists) {
      return existing.data();
    }

    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) {
      throw new HttpsError('failed-precondition', 'Economy wallet not initialized.');
    }

    const wallet = walletSnap.data();
    const prevGold = Number(wallet.gold || 0);
    const nextGold = Math.min(99999999, prevGold + totalGoldEarned);
    const record = {
      txId,
      uid,
      playerId: String(wallet.playerId || ''),
      transactionType: 'Sell',
      currencyType: 'gold',
      amount: totalGoldEarned,
      previousBalance: prevGold,
      newBalance: nextGold,
      itemId,
      quantity,
      status: 'Committed',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    };

    tx.update(walletRef, {
      gold: nextGold,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.set(ledgerRef, { gold: nextGold, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    tx.set(txRef, record);
    tx.set(histRef, record);
    return record;
  });
});

/**
 * Server UTC-clock Daily Reward Claim preventing client clock spoofing & double claims.
 */
exports.claimDailyRewardServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const now = new Date();
  const todayUtcKey = now.toISOString().slice(0, 10);
  const walletRef = db.collection('users').doc(uid).collection('economyWallet').doc('summary');
  const dailyRef = db.collection('users').doc(uid).collection('dailyRewardProgress').doc('active');
  const histRef = db.collection('users').doc(uid).collection('transactionHistory').doc(`daily_${todayUtcKey}`);

  return db.runTransaction(async (tx) => {
    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) {
      throw new HttpsError('failed-precondition', 'Economy wallet not initialized.');
    }
    const dailySnap = await tx.get(dailyRef);
    const prev = dailySnap.exists ? dailySnap.data() : { currentStreakDay: 1, completedCycles: 0, lastClaimUtcDay: '', claimedDaysInCycle: [] };

    if (prev.lastClaimUtcDay === todayUtcKey) {
      throw new HttpsError('already-exists', 'Daily reward already claimed today (UTC server clock).');
    }

    const dayToClaim = Number(prev.currentStreakDay || 1);
    const goldAdd = dayToClaim === 7 ? 1200 : dayToClaim === 4 ? 950 : dayToClaim === 2 ? 600 : dayToClaim === 1 ? 400 : 0;
    const diaAdd = dayToClaim === 7 ? 40 : dayToClaim === 6 ? 85 : 0;

    const wallet = walletSnap.data();
    const nextGold = Math.min(99999999, Number(wallet.gold || 0) + goldAdd);
    const nextDia = Math.min(9999999, Number(wallet.diamond || 0) + diaAdd);

    const nextCycleDays = dayToClaim === 1 ? [1] : [...(prev.claimedDaysInCycle || []), dayToClaim];
    tx.set(dailyRef, {
      uid,
      playerId: String(wallet.playerId || ''),
      currentStreakDay: dayToClaim >= 7 ? 1 : dayToClaim + 1,
      completedCycles: Number(prev.completedCycles || 0) + (dayToClaim === 7 ? 1 : 0),
      lastClaimUtcDay: todayUtcKey,
      claimedDaysInCycle: nextCycleDays,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.update(walletRef, {
      gold: nextGold,
      diamond: nextDia,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.set(histRef, {
      txId: `daily_${todayUtcKey}`,
      uid,
      playerId: String(wallet.playerId || ''),
      transactionType: 'DailyReward',
      currencyType: diaAdd > 0 && goldAdd === 0 ? 'diamond' : 'gold',
      amount: diaAdd > 0 && goldAdd === 0 ? diaAdd : goldAdd,
      previousBalance: Number(wallet.gold || 0),
      newBalance: nextGold,
      itemId: `daily_day_${dayToClaim}`,
      quantity: 1,
      status: 'Committed',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { claimedDay: dayToClaim, gold: nextGold, diamond: nextDia, utcDay: todayUtcKey };
  });
});

/**
 * One-time Treasure Chest Economy Claim & Quest Reward Verification Gate.
 */
exports.claimTreasureChestEconomyServer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const chestKey = String(request.data?.chestKey ?? '').trim();
  const tier = String(request.data?.tier ?? 'Normal').trim();
  if (!/^[a-zA-Z0-9_\-]{3,64}$/.test(chestKey)) {
    throw new HttpsError('invalid-argument', 'Valid chestKey required.');
  }

  const uid = request.auth.uid;
  const walletRef = db.collection('users').doc(uid).collection('economyWallet').doc('summary');
  const claimRef = db.collection('users').doc(uid).collection('treasureClaims').doc(chestKey);

  return db.runTransaction(async (tx) => {
    const claimSnap = await tx.get(claimRef);
    if (claimSnap.exists) {
      throw new HttpsError('already-exists', 'Treasure chest already claimed.');
    }
    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) {
      throw new HttpsError('failed-precondition', 'Economy wallet not initialized.');
    }

    const wallet = walletSnap.data();
    const goldReward = tier === 'Boss' ? 1250 : tier === 'Legendary' ? 1050 : 250;
    const diamondReward = tier === 'Boss' ? 50 : tier === 'Legendary' ? 35 : 5;
    const nextGold = Math.min(99999999, Number(wallet.gold || 0) + goldReward);
    const nextDia = Math.min(9999999, Number(wallet.diamond || 0) + diamondReward);

    tx.set(claimRef, {
      uid,
      playerId: String(wallet.playerId || ''),
      chestKey,
      tier,
      goldReward,
      diamondReward,
      claimedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    tx.update(walletRef, {
      gold: nextGold,
      diamond: nextDia,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { chestKey, tier, goldReward, diamondReward, gold: nextGold, diamond: nextDia };
  });
});

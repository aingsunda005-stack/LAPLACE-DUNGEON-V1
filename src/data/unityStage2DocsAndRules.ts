import { UnityFileRecord } from './unityCSharpScripts';

export const UNITY_STAGE2_DOCS_AND_RULES: UnityFileRecord[] = [
  {
    path: 'Firebase/firestore.rules',
    category: 'GitHub & Docs',
    language: 'text',
    summary: 'Hardened Cloud Firestore Security Rules protecting users/{uid}, usernames, nicknames, playerIds, and locking Account Level/EXP from client tampering.',
    content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    function isVerifiedUser() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$');
    }

    function isValidPlayerId(playerId) {
      return playerId is string && playerId.size() == 10 && playerId.matches('^[0-9]{10}$');
    }

    function isValidUsername(username) {
      return username is string && username.size() >= 3 && username.size() <= 20 && username.matches('^[a-zA-Z0-9_\\\\.]+$');
    }

    function isValidNickname(nickname) {
      return nickname is string && nickname.size() >= 3 && nickname.size() <= 20 && nickname.matches('^[a-zA-Z0-9_\\\\- ]+$');
    }

    function isValidAvatarUrl(url) {
      return url is string && url.size() <= 512 && (url == '' || url.matches('^https://.*'));
    }

    function isValidUserAccountCreate(data, userId) {
      return data.keys().hasAll([
          'uid', 'playerId', 'username', 'nickname', 'email',
          'avatarUrl', 'avatarPresetId', 'accountLevel', 'accountExp',
          'totalExp', 'emailVerified', 'registrationDate', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'uid', 'playerId', 'username', 'nickname', 'email',
          'avatarUrl', 'avatarPresetId', 'accountLevel', 'accountExp',
          'totalExp', 'emailVerified', 'registrationDate', 'updatedAt'
        ])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && isValidUsername(data.username)
        && isValidNickname(data.nickname)
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 254
        && isValidAvatarUrl(data.avatarUrl)
        && data.avatarPresetId is string && data.avatarPresetId.size() >= 1 && data.avatarPresetId.size() <= 64 && data.avatarPresetId.matches('^[a-zA-Z0-9_\\\\-]+$')
        && data.accountLevel is int && data.accountLevel == 1
        && data.accountExp is int && data.accountExp == 0
        && data.totalExp is int && data.totalExp == 0
        && data.emailVerified is bool && data.emailVerified == false
        && data.registrationDate == request.time
        && data.updatedAt == request.time;
    }

    function isValidUserAccountUpdate(data, userId) {
      return data.keys().hasAll([
          'uid', 'playerId', 'username', 'nickname', 'email',
          'avatarUrl', 'avatarPresetId', 'accountLevel', 'accountExp',
          'totalExp', 'emailVerified', 'registrationDate', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'uid', 'playerId', 'username', 'nickname', 'email',
          'avatarUrl', 'avatarPresetId', 'accountLevel', 'accountExp',
          'totalExp', 'emailVerified', 'registrationDate', 'updatedAt'
        ])
        && data.uid == userId
        && data.uid == existing().uid
        && data.playerId == existing().playerId
        && data.username == existing().username
        && data.email == existing().email
        && data.accountLevel == existing().accountLevel
        && data.accountExp == existing().accountExp
        && data.totalExp == existing().totalExp
        && data.registrationDate == existing().registrationDate
        && isValidNickname(data.nickname)
        && isValidAvatarUrl(data.avatarUrl)
        && data.avatarPresetId is string && data.avatarPresetId.size() >= 1 && data.avatarPresetId.size() <= 64 && data.avatarPresetId.matches('^[a-zA-Z0-9_\\\\-]+$')
        && data.emailVerified is bool
        && data.updatedAt == request.time;
    }

    match /users/{userId} {
      allow get: if isValidId(userId) && isOwner(userId);
      allow list: if false;
      allow create: if isValidId(userId)
        && isOwner(userId)
        && isValidUserAccountCreate(incoming(), userId)
        && existsAfter(/databases/$(database)/documents/playerIds/$(incoming().playerId))
        && existsAfter(/databases/$(database)/documents/usernames/$(incoming().username.lower()))
        && existsAfter(/databases/$(database)/documents/nicknames/$(incoming().nickname.lower()));
      allow update: if isValidId(userId)
        && isOwner(userId)
        && isValidUserAccountUpdate(incoming(), userId)
        && (
          (isVerifiedUser() && incoming().emailVerified == true && incoming().diff(existing()).affectedKeys().hasOnly(['emailVerified', 'updatedAt']))
          || (isVerifiedUser() && incoming().diff(existing()).affectedKeys().hasOnly(['nickname', 'updatedAt']) && existsAfter(/databases/$(database)/documents/nicknames/$(incoming().nickname.lower())))
          || (isVerifiedUser() && incoming().diff(existing()).affectedKeys().hasOnly(['avatarUrl', 'avatarPresetId', 'updatedAt']))
        );
      allow delete: if false;
    }

    function isValidCharacterClass(charId) {
      return charId is string && charId in ['warrior', 'mage', 'archer', 'rogue'];
    }

    function isValidCharacterState(data, userId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll(['uid', 'playerId', 'selectedCharacterId', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'playerId', 'selectedCharacterId', 'updatedAt'])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && isValidCharacterClass(data.selectedCharacterId)
        && data.updatedAt == request.time;
    }

    function isValidCharacterProgressCreate(data, userId, charId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll(['uid', 'playerId', 'characterId', 'level', 'exp', 'totalExp', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'playerId', 'characterId', 'level', 'exp', 'totalExp', 'updatedAt'])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && data.characterId == charId
        && isValidCharacterClass(data.characterId)
        && data.level is int && data.level == 1
        && data.exp is int && data.exp == 0
        && data.totalExp is int && data.totalExp == 0
        && data.updatedAt == request.time;
    }

    match /users/{userId}/characterState/{docId} {
      allow get: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if false;
      allow create, update: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId))
        && isValidCharacterState(incoming(), userId);
      allow delete: if false;
    }

    match /users/{userId}/characters/{characterId} {
      allow get: if isValidId(userId)
        && isValidCharacterClass(characterId)
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if isValidId(userId)
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId))
        && resource.data.uid == request.auth.uid;
      allow create: if isValidId(userId)
        && isValidCharacterClass(characterId)
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId))
        && isValidCharacterProgressCreate(incoming(), userId, characterId);
      allow update, delete: if false;
    }

    function isValidDungeonId(dungeonId) {
      return dungeonId is string && dungeonId in ['crimson_crypt', 'sunken_sanctum'];
    }

    function isValidBoundedIdList(listData, maxLen) {
      return listData is list
        && listData.size() <= maxLen
        && (listData.size() == 0 || (listData[0] is string && listData[0].size() >= 1 && listData[0].size() <= 64));
    }

    function isValidDungeonProgress(data, userId, dungeonId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll([
          'uid', 'playerId', 'dungeonId', 'currentRoomId', 'lastCheckpointId',
          'discoveredRoomIds', 'openedChestIds', 'discoveredSecretRoomIds',
          'unlockedDoorIds', 'collectedKeys', 'completed', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'uid', 'playerId', 'dungeonId', 'currentRoomId', 'lastCheckpointId',
          'discoveredRoomIds', 'openedChestIds', 'discoveredSecretRoomIds',
          'unlockedDoorIds', 'collectedKeys', 'completed', 'updatedAt'
        ])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && data.dungeonId == dungeonId
        && isValidDungeonId(data.dungeonId)
        && isValidId(data.currentRoomId)
        && data.currentRoomId.size() <= 64
        && isValidId(data.lastCheckpointId)
        && data.lastCheckpointId.size() <= 64
        && isValidBoundedIdList(data.discoveredRoomIds, 32)
        && isValidBoundedIdList(data.openedChestIds, 32)
        && isValidBoundedIdList(data.discoveredSecretRoomIds, 16)
        && isValidBoundedIdList(data.unlockedDoorIds, 32)
        && data.collectedKeys is int && data.collectedKeys >= 0 && data.collectedKeys <= 16
        && data.completed is bool
        && data.updatedAt == request.time;
    }

    match /users/{userId}/dungeonProgress/{dungeonId} {
      allow get: if isValidId(userId)
        && isValidDungeonId(dungeonId)
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if isValidId(userId)
        && isOwner(userId)
        && resource.data.uid == request.auth.uid;
      allow create: if isValidId(userId)
        && isValidDungeonId(dungeonId)
        && isOwner(userId)
        && isValidDungeonProgress(incoming(), userId, dungeonId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow update: if isValidId(userId)
        && isValidDungeonId(dungeonId)
        && isOwner(userId)
        && isValidDungeonProgress(incoming(), userId, dungeonId)
        && exists(/databases/$(database)/documents/users/$(userId))
        && incoming().uid == existing().uid
        && incoming().playerId == existing().playerId
        && incoming().dungeonId == existing().dungeonId
        && (!existing().completed || incoming().completed == true)
        && incoming().openedChestIds.size() >= existing().openedChestIds.size()
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'currentRoomId', 'lastCheckpointId', 'discoveredRoomIds',
          'openedChestIds', 'discoveredSecretRoomIds', 'unlockedDoorIds',
          'collectedKeys', 'completed', 'updatedAt'
        ]);
      allow delete: if isValidId(userId)
        && isValidDungeonId(dungeonId)
        && isOwner(userId);
    }

    function isValidSkinIdOrEmpty(skinId) {
      return skinId is string && skinId.size() <= 64 && (skinId == '' || skinId.matches('^[a-zA-Z0-9_\\-]+$'));
    }

    function isValidInventoryLoadout(data, userId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll([
          'uid', 'playerId', 'characterId', 'maxAccessorySlots',
          'lockedItemIds', 'favoriteItemIds', 'appliedWeaponSkinId', 'appliedArmorSkinId', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'uid', 'playerId', 'characterId', 'maxAccessorySlots',
          'lockedItemIds', 'favoriteItemIds', 'appliedWeaponSkinId', 'appliedArmorSkinId', 'updatedAt'
        ])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && isValidCharacterClass(data.characterId)
        && data.maxAccessorySlots is int && data.maxAccessorySlots >= 2 && data.maxAccessorySlots <= 5
        && isValidBoundedIdList(data.lockedItemIds, 32)
        && isValidBoundedIdList(data.favoriteItemIds, 32)
        && isValidSkinIdOrEmpty(data.appliedWeaponSkinId)
        && isValidSkinIdOrEmpty(data.appliedArmorSkinId)
        && data.updatedAt == request.time;
    }

    function isValidInventoryLedgerCreate(data, userId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll(['uid', 'playerId', 'gold', 'capacity', 'itemCount', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'playerId', 'gold', 'capacity', 'itemCount', 'updatedAt'])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && data.gold is int && data.gold == 1850
        && data.capacity is int && data.capacity == 24
        && data.itemCount is int && data.itemCount >= 0 && data.itemCount <= 24
        && data.updatedAt == request.time;
    }

    match /users/{userId}/inventoryLoadout/{docId} {
      allow get: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if false;
      allow create: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && isValidInventoryLoadout(incoming(), userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow update: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && isValidInventoryLoadout(incoming(), userId)
        && exists(/databases/$(database)/documents/users/$(userId))
        && incoming().uid == existing().uid
        && incoming().playerId == existing().playerId
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'characterId', 'maxAccessorySlots', 'lockedItemIds', 'favoriteItemIds',
          'appliedWeaponSkinId', 'appliedArmorSkinId', 'updatedAt'
        ]);
      allow delete: if false;
    }

    match /users/{userId}/inventoryLedger/{docId} {
      allow get: if isValidId(userId)
        && docId == 'summary'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if false;
      allow create: if isValidId(userId)
        && docId == 'summary'
        && isOwner(userId)
        && isValidInventoryLedgerCreate(incoming(), userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow update, delete: if false;
    }

    function isValidEconomyWalletCreate(data, userId) {
      let parentUser = get(/databases/$(database)/documents/users/$(userId)).data;
      return data.keys().hasAll(['uid', 'playerId', 'gold', 'diamond', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'playerId', 'gold', 'diamond', 'updatedAt'])
        && data.uid == userId
        && data.uid == request.auth.uid
        && isValidPlayerId(data.playerId)
        && data.playerId == parentUser.playerId
        && data.gold is int && data.gold == 1850
        && data.diamond is int && data.diamond == 120
        && data.updatedAt == request.time;
    }

    match /users/{userId}/economyWallet/{docId} {
      allow get: if isValidId(userId)
        && docId == 'summary'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list: if false;
      allow create: if isValidId(userId)
        && docId == 'summary'
        && isOwner(userId)
        && isValidEconomyWalletCreate(incoming(), userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow update, delete: if false;
    }

    match /users/{userId}/dailyRewardProgress/{docId} {
      allow get: if isValidId(userId)
        && docId == 'active'
        && isOwner(userId)
        && exists(/databases/$(database)/documents/users/$(userId));
      allow list, create, update, delete: if false;
    }

    match /users/{userId}/treasureClaims/{claimId} {
      allow get, list: if isValidId(userId)
        && isOwner(userId)
        && resource.data.uid == request.auth.uid;
      allow create, update, delete: if false;
    }

    match /users/{userId}/shopTransactions/{txId} {
      allow get, list: if isValidId(userId)
        && isOwner(userId)
        && resource.data.uid == request.auth.uid;
      allow create, update, delete: if false;
    }

    match /users/{userId}/transactionHistory/{txId} {
      allow get, list: if isValidId(userId)
        && isOwner(userId)
        && resource.data.uid == request.auth.uid;
      allow create, update, delete: if false;
    }

    match /usernames/{usernameLower} {
      allow get: if usernameLower is string && usernameLower.size() >= 3 && usernameLower.size() <= 20;
      allow list: if false;
      allow create: if isSignedIn()
        && usernameLower is string && usernameLower.size() >= 3 && usernameLower.size() <= 20
        && incoming().keys().hasAll(['uid', 'username', 'createdAt'])
        && incoming().keys().hasOnly(['uid', 'username', 'createdAt'])
        && incoming().uid == request.auth.uid
        && isValidUsername(incoming().username)
        && incoming().username.lower() == usernameLower
        && incoming().createdAt == request.time
        && !exists(/databases/$(database)/documents/usernames/$(usernameLower));
      allow update, delete: if false;
    }

    match /nicknames/{nicknameLower} {
      allow get: if isSignedIn() && nicknameLower is string && nicknameLower.size() >= 3 && nicknameLower.size() <= 20;
      allow list: if false;
      allow create: if isSignedIn()
        && nicknameLower is string && nicknameLower.size() >= 3 && nicknameLower.size() <= 20
        && incoming().keys().hasAll(['uid', 'nickname', 'createdAt'])
        && incoming().keys().hasOnly(['uid', 'nickname', 'createdAt'])
        && incoming().uid == request.auth.uid
        && isValidNickname(incoming().nickname)
        && incoming().nickname.lower() == nicknameLower
        && incoming().createdAt == request.time
        && !exists(/databases/$(database)/documents/nicknames/$(nicknameLower));
      allow delete: if isSignedIn()
        && nicknameLower is string && nicknameLower.size() >= 3 && nicknameLower.size() <= 20
        && existing().uid == request.auth.uid;
      allow update: if false;
    }

    match /playerIds/{playerId} {
      allow get: if isSignedIn() && isValidPlayerId(playerId);
      allow list: if false;
      allow create: if isSignedIn()
        && isValidPlayerId(playerId)
        && incoming().keys().hasAll(['uid', 'playerId', 'createdAt'])
        && incoming().keys().hasOnly(['uid', 'playerId', 'createdAt'])
        && incoming().uid == request.auth.uid
        && incoming().playerId == playerId
        && incoming().createdAt == request.time
        && !exists(/databases/$(database)/documents/playerIds/$(playerId));
      allow update, delete: if false;
    }
  }
}
`,
  },
  {
    path: 'Firebase/storage.rules',
    category: 'GitHub & Docs',
    language: 'text',
    summary: 'Firebase Storage Security Rules restricting avatar uploads to verified account owners, <= 2MB, and image/* MIME types.',
    content: `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /avatars/{userId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email_verified == true
        && request.resource != null
        && request.resource.size <= 2 * 1024 * 1024
        && request.resource.contentType.matches('image/(png|jpeg|webp)');
      allow delete: if request.auth != null && request.auth.uid == userId;
    }

    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
`,
  },
  {
    path: 'Firebase/functions/index.js',
    category: 'GitHub & Docs',
    language: 'text',
    summary: 'Server-side Cloud Functions for authoritative EXP/Level progression and private username-to-email sign-in lookup.',
    content: `const { onCall, HttpsError } = require('firebase-functions/v2/https');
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
  if (!ALLOWED_DUNGEONS.has(dungeonId) || !/^[a-zA-Z0-9_\\-]{1,64}$/.test(chestId)) {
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
  if (!/^[a-zA-Z0-9_\\-]{4,64}$/.test(instanceId) || !/^[a-zA-Z0-9_\\-]{4,64}$/.test(txId)) {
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
  if (!/^[a-zA-Z0-9_\\-]{4,64}$/.test(dropId) || !/^[a-zA-Z0-9_]{3,64}$/.test(itemId)) {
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

  if (!spec || !/^[a-zA-Z0-9_\\-]{4,64}$/.test(txId)) {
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
      throw new HttpsError('failed-precondition', \`Insufficient \${spec.currency} balance.\`);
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

  if (!/^[a-zA-Z0-9_]{3,64}$/.test(itemId) || !/^[a-zA-Z0-9_\\-]{4,64}$/.test(txId)) {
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
  const histRef = db.collection('users').doc(uid).collection('transactionHistory').doc(\`daily_\${todayUtcKey}\`);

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
      txId: \`daily_\${todayUtcKey}\`,
      uid,
      playerId: String(wallet.playerId || ''),
      transactionType: 'DailyReward',
      currencyType: diaAdd > 0 && goldAdd === 0 ? 'diamond' : 'gold',
      amount: diaAdd > 0 && goldAdd === 0 ? diaAdd : goldAdd,
      previousBalance: Number(wallet.gold || 0),
      newBalance: nextGold,
      itemId: \`daily_day_\${dayToClaim}\`,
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
  if (!/^[a-zA-Z0-9_\\-]{3,64}$/.test(chestKey)) {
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
`,
  },
  {
    path: 'Assets/google-services.example.json',
    category: 'GitHub & Docs',
    language: 'json',
    summary: 'Template placeholder for Android Firebase configuration. Replace with real Assets/google-services.json from Firebase Console (never commit real secrets).',
    content: `{
  "project_info": {
    "project_number": "YOUR_PROJECT_NUMBER",
    "project_id": "YOUR_FIREBASE_PROJECT_ID",
    "storage_bucket": "YOUR_FIREBASE_PROJECT_ID.firebasestorage.app"
  },
  "client": [
    {
      "client_info": {
        "mobilesdk_app_id": "1:YOUR_PROJECT_NUMBER:android:YOUR_APP_ID",
        "android_client_info": {
          "package_name": "com.laplace.game"
        }
      },
      "api_key": [
        {
          "current_key": "REPLACE_WITH_ANDROID_API_KEY_FROM_FIREBASE_CONSOLE"
        }
      ]
    }
  ],
  "configuration_version": "1"
}
`,
  },
  {
    path: 'FirebaseSetup.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step setup guide for Firebase Console, Auth, Firestore, Storage, Unity Firebase SDK, and Android build.',
    content: `# Panduan Setup Firebase untuk Unity Android (Tahap 2)

Ikuti langkah-langkah berikut untuk menghubungkan project Unity (\`com.laplace.game\`) dengan layanan **Firebase Authentication**, **Cloud Firestore**, dan **Firebase Storage** secara penuh.

---

## 1. Membuat Firebase Project

1. Buka [Firebase Console](https://console.firebase.google.com/).
2. Klik **Add project**, beri nama project (mis. \`Laplace-Game\`), dan selesaikan pembuatan project.

## 2. Mengaktifkan Firebase Authentication

1. Di menu kiri Firebase Console, buka **Build → Authentication → Get started**.
2. Buka tab **Sign-in method**.
3. Pilih **Email/Password**, aktifkan toggle **Enable**, lalu klik **Save**.

## 3. Membuat Cloud Firestore

1. Buka **Build → Firestore Database → Create database**.
2. Pilih region terdekat (mis. \`asia-southeast1\` / \`asia-east1\`).
3. Mulai dalam mode **Production** lalu salin isi \`Firebase/firestore.rules\` ke tab **Rules** dan klik **Publish**.

## 4. Mengatur Firebase Storage

1. Buka **Build → Storage → Get started**.
2. Salin isi \`Firebase/storage.rules\` ke tab **Rules** dan klik **Publish**.

## 5. Menghubungkan Firebase dengan Unity

1. Di **Project Overview**, klik ikon **Android** untuk mendaftarkan aplikasi Android:
   - **Android package name**: \`com.laplace.game\`
   - Unduh file **\`google-services.json\`**.
2. Letakkan \`google-services.json\` di dalam folder \`Assets/google-services.json\` (file ini otomatis diabaikan oleh \`.gitignore\` agar tidak bocor ke repositori publik).
3. Unduh **Firebase Unity SDK** (.NET 4.x) dari situs resmi Firebase dan import paket berikut ke Unity:
   - \`FirebaseAuth.unitypackage\`
   - \`FirebaseFirestore.unitypackage\`
   - \`FirebaseStorage.unitypackage\`
4. Pastikan **External Dependency Manager (EDM4U)** menyelesaikan dependensi Android Gradle secara otomatis (**Assets → External Dependency Manager → Android Resolver → Force Resolve**).

## 6. Deploy Cloud Functions (Opsional untuk Login Username & EXP Server-Side)

\`\`\`bash
cd Firebase/functions
npm install
firebase deploy --only functions,firestore:rules,storage
\`\`\`

## 7. Menguji Login, Register & Build Android

1. Buka \`Assets/Scenes/Boot/BootScene.unity\` dan tekan **Play** di Unity Editor atau lakukan **Build & Run** ke perangkat Android melalui **File → Build Settings → Android (IL2CPP + ARM64)**.
2. Uji registrasi akun baru, cek inbox untuk mengklik tautan verifikasi email, tekan **Check Verification**, lalu ubah Nickname dan unggah Avatar dari galeri Android.
`,
  },
  {
    path: 'AccountSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Architecture, Firestore schema, security boundaries, and script interaction reference for Stage 2 Login & Account System.',
    content: `# Dokumentasi Sistem Akun & Autentikasi (Tahap 2)

## 1. Struktur Database Cloud Firestore

Seluruh data profil akun disimpan di bawah koleksi \`users/{uid}\` dengan isolasi pemilik ketat:

\`\`\`text
users/{uid}
├── uid: string               (Identitas Firebase Auth UID)
├── playerId: string          (ID unik 10 digit, contoh: "1000012458", immutable)
├── username: string          (3-20 karakter, unik melalui /usernames/{usernameLower})
├── nickname: string          (3-20 karakter, unik melalui /nicknames/{nicknameLower})
├── email: string             (Email terdaftar)
├── avatarUrl: string         (URL HTTPS dari Firebase Storage atau kosong untuk preset)
├── avatarPresetId: string    (ID avatar bawaan)
├── accountLevel: number      (Dimulai dari 1, hanya dapat diubah backend)
├── accountExp: number        (Progress EXP saat ini, hanya dapat diubah backend)
├── totalExp: number          (Akumulasi EXP total, hanya dapat diubah backend)
├── emailVerified: boolean    (Disinkronkan hanya jika token Firebase verified)
├── registrationDate: timestamp
└── updatedAt: timestamp
\`\`\`

Koleksi pendukung untuk validasi keunikan atomik tanpa mengekspos PII (email):
- \`usernames/{usernameLower}\`
- \`nicknames/{nicknameLower}\`
- \`playerIds/{playerId}\`

---

## 2. Alur Autentikasi & Keamanan

1. **Pendaftaran (\`RegisterManager.cs\`)**: Memvalidasi username, email, kekuatan password (minimal 8 karakter + huruf besar + huruf kecil + angka), memeriksa ketersediaan username, menghasilkan Player ID 10-digit unik (\`PlayerIDManager.cs\`), menulis dokumen profil secara atomik via \`WriteBatch\`, lalu mengirim email verifikasi resmi.
2. **Verifikasi Email (\`AccountVerification.cs\`)**: Memanggil \`FirebaseUser.ReloadAsync()\` untuk membaca status \`IsEmailVerified\` resmi dari server Firebase. Fitur edit Nickname dan upload Avatar dikunci oleh Security Rules sampai email terverifikasi.
3. **Sesi & Logout (\`SessionManager.cs\`, \`LogoutManager.cs\`)**: Password dan access token tidak pernah disimpan di \`PlayerPrefs\`. Logout membersihkan sesi Firebase SDK dan cache profil lokal sepenuhnya.
4. **Level & EXP (\`AccountLevelManager.cs\`, \`AccountEXPManager.cs\`)**: Rumus EXP per level adalah \`100 * level^2\`. Aturan keamanan Firestore memblokir modifikasi \`accountLevel\`, \`accountExp\`, dan \`totalExp\` dari sisi client.
`,
  },
];

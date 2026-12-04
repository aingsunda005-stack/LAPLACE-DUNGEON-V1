import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  generateCandidatePlayerId,
  mapFirebaseAuthError,
  validateAvatarFile,
  validateEmail,
  validateNickname,
  validateRegistrationInput,
} from '../utils/accountLogic';

export interface PlayerProfileRecord {
  uid: string;
  playerId: string;
  username: string;
  nickname: string;
  email: string;
  avatarUrl: string;
  avatarPresetId: string;
  accountLevel: number;
  accountExp: number;
  totalExp: number;
  emailVerified: boolean;
  registrationDateIso: string;
  updatedAtIso: string;
}

export interface ServiceResponse<T = undefined> {
  success: boolean;
  message: string;
  requiresEmailProviderSetup?: boolean;
  data?: T;
}

function mapSnapshotToProfile(uid: string, raw: Record<string, unknown>): PlayerProfileRecord {
  const regTs = raw.registrationDate instanceof Timestamp ? raw.registrationDate.toDate() : null;
  const updTs = raw.updatedAt instanceof Timestamp ? raw.updatedAt.toDate() : null;

  return {
    uid: String(raw.uid ?? uid),
    playerId: String(raw.playerId ?? ''),
    username: String(raw.username ?? ''),
    nickname: String(raw.nickname ?? ''),
    email: String(raw.email ?? ''),
    avatarUrl: String(raw.avatarUrl ?? ''),
    avatarPresetId: String(raw.avatarPresetId ?? 'preset_sentinel'),
    accountLevel: Number(raw.accountLevel ?? 1),
    accountExp: Number(raw.accountExp ?? 0),
    totalExp: Number(raw.totalExp ?? 0),
    emailVerified: Boolean(raw.emailVerified),
    registrationDateIso: regTs ? regTs.toISOString() : '',
    updatedAtIso: updTs ? updTs.toISOString() : '',
  };
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const key = username.trim().toLowerCase();
  const path = `usernames/${key}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', key));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function isNicknameAvailable(nickname: string): Promise<boolean> {
  const key = nickname.trim().toLowerCase();
  const path = `nicknames/${key}`;
  try {
    const snap = await getDoc(doc(db, 'nicknames', key));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function generateUniquePlayerId(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateCandidatePlayerId();
    const path = `playerIds/${candidate}`;
    try {
      const snap = await getDoc(doc(db, 'playerIds', candidate));
      if (!snap.exists()) {
        return candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  throw new Error('Could not allocate a unique 10-digit Player ID.');
}

export async function fetchLatestProfile(uid: string): Promise<PlayerProfileRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', uid));
    if (!snap.exists()) {
      return null;
    }
    return mapSnapshotToProfile(uid, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loginWithEmailOrUsername(
  identifier: string,
  password: string,
  rememberSession: boolean
): Promise<ServiceResponse<{ user: User; profile: PlayerProfileRecord | null }>> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return { success: false, message: 'Email or Username is required.' };
  }
  if (!password || password.length < 6) {
    return { success: false, message: 'Password must be at least 6 characters.' };
  }

  if (!trimmed.includes('@')) {
    return {
      success: false,
      message:
        'Username sign-in requires deploying the resolveUsernameForLogin Cloud Function (see FirebaseSetup.md), or enter your Email address to sign in directly via Firebase Auth.',
    };
  }

  const emailCheck = validateEmail(trimmed);
  if (!emailCheck.valid) {
    return { success: false, message: emailCheck.error };
  }

  try {
    await setPersistence(
      auth,
      rememberSession ? browserLocalPersistence : browserSessionPersistence
    );
    const credential = await signInWithEmailAndPassword(auth, trimmed, password);
    await credential.user.reload();

    let profile = await fetchLatestProfile(credential.user.uid);
    if (credential.user.emailVerified && profile && !profile.emailVerified) {
      await syncEmailVerifiedInFirestore(credential.user.uid);
      profile = await fetchLatestProfile(credential.user.uid);
    }

    return {
      success: true,
      message: credential.user.emailVerified
        ? 'Signed in successfully.'
        : 'Signed in. Please verify your email address to unlock full profile editing.',
      data: { user: credential.user, profile },
    };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const mapped = mapFirebaseAuthError(raw);
    return {
      success: false,
      message: mapped.message,
      requiresEmailProviderSetup: mapped.requiresEmailProviderSetup,
    };
  }
}

export async function registerOnlineAccount(
  username: string,
  email: string,
  password: string,
  confirmPassword: string
): Promise<ServiceResponse<{ user: User; profile: PlayerProfileRecord | null }>> {
  const check = validateRegistrationInput(username, email, password, confirmPassword);
  if (!check.valid) {
    return { success: false, message: check.error };
  }

  const cleanUsername = username.trim();
  const cleanEmail = email.trim();

  try {
    const usernameFree = await isUsernameAvailable(cleanUsername);
    if (!usernameFree) {
      return { success: false, message: 'Username is already taken. Choose another username.' };
    }

    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const user = credential.user;
    const playerId = await generateUniquePlayerId();

    const batch = writeBatch(db);
    batch.set(doc(db, 'playerIds', playerId), {
      uid: user.uid,
      playerId,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'usernames', cleanUsername.toLowerCase()), {
      uid: user.uid,
      username: cleanUsername,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'nicknames', cleanUsername.toLowerCase()), {
      uid: user.uid,
      nickname: cleanUsername,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid), {
      uid: user.uid,
      playerId,
      username: cleanUsername,
      nickname: cleanUsername,
      email: cleanEmail,
      avatarUrl: '',
      avatarPresetId: 'preset_sentinel',
      accountLevel: 1,
      accountExp: 0,
      totalExp: 0,
      emailVerified: false,
      registrationDate: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (fsError) {
      handleFirestoreError(fsError, OperationType.WRITE, `users/${user.uid}`);
    }

    await sendEmailVerification(user);
    const profile = await fetchLatestProfile(user.uid);

    return {
      success: true,
      message: `Account registered (Player ID: ${playerId}). Verification email sent to ${cleanEmail}.`,
      data: { user, profile },
    };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const mapped = mapFirebaseAuthError(raw);
    return {
      success: false,
      message: mapped.message,
      requiresEmailProviderSetup: mapped.requiresEmailProviderSetup,
    };
  }
}

export async function sendResetPasswordEmail(email: string): Promise<ServiceResponse> {
  const check = validateEmail(email);
  if (!check.valid) {
    return { success: false, message: check.error };
  }

  try {
    await sendPasswordResetEmail(auth, email.trim());
    return {
      success: true,
      message: `Password reset email sent to ${email.trim()}.`,
    };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    const mapped = mapFirebaseAuthError(raw);
    return {
      success: false,
      message: mapped.message,
      requiresEmailProviderSetup: mapped.requiresEmailProviderSetup,
    };
  }
}

export async function resendVerification(): Promise<ServiceResponse> {
  const user = auth.currentUser;
  if (!user) {
    return { success: false, message: 'No active session found.' };
  }

  try {
    await sendEmailVerification(user);
    return { success: true, message: `Verification email resent to ${user.email}.` };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    return { success: false, message: mapFirebaseAuthError(raw).message };
  }
}

export async function syncEmailVerifiedInFirestore(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      emailVerified: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function refreshAndCheckVerification(): Promise<
  ServiceResponse<{ verified: boolean; profile: PlayerProfileRecord | null }>
> {
  const user = auth.currentUser;
  if (!user) {
    return { success: false, message: 'Session expired. Please sign in again.' };
  }

  try {
    await user.reload();
    if (!user.emailVerified) {
      return {
        success: false,
        message: 'Status is still Unverified. Open the link in your inbox, then check again.',
        data: { verified: false, profile: await fetchLatestProfile(user.uid) },
      };
    }

    await syncEmailVerifiedInFirestore(user.uid);
    const profile = await fetchLatestProfile(user.uid);
    return {
      success: true,
      message: 'Email verified! Your account is now Verified.',
      data: { verified: true, profile },
    };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    return { success: false, message: raw };
  }
}

export async function updateAccountNickname(
  uid: string,
  previousNickname: string,
  nextNickname: string
): Promise<ServiceResponse<PlayerProfileRecord | null>> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return {
      success: false,
      message: 'Verify your email before updating your Nickname.',
    };
  }

  const check = validateNickname(nextNickname);
  if (!check.valid) {
    return { success: false, message: check.error };
  }

  const cleanNext = nextNickname.trim();
  const prevLower = previousNickname.trim().toLowerCase();
  const nextLower = cleanNext.toLowerCase();

  if (previousNickname.trim() === cleanNext) {
    return { success: false, message: 'New nickname is identical to your current nickname.' };
  }

  if (prevLower !== nextLower) {
    const available = await isNicknameAvailable(cleanNext);
    if (!available) {
      return { success: false, message: 'This nickname is already claimed by another player.' };
    }
  }

  const batch = writeBatch(db);
  if (prevLower && prevLower !== nextLower) {
    batch.delete(doc(db, 'nicknames', prevLower));
  }
  if (prevLower !== nextLower) {
    batch.set(doc(db, 'nicknames', nextLower), {
      uid,
      nickname: cleanNext,
      createdAt: serverTimestamp(),
    });
  }
  batch.update(doc(db, 'users', uid), {
    nickname: cleanNext,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  const updatedProfile = await fetchLatestProfile(uid);
  return {
    success: true,
    message: 'Nickname updated in Cloud Firestore.',
    data: updatedProfile,
  };
}

export async function selectPresetAvatar(
  uid: string,
  presetId: string
): Promise<ServiceResponse<PlayerProfileRecord | null>> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { success: false, message: 'Verify your email before changing your Avatar.' };
  }

  try {
    await updateDoc(doc(db, 'users', uid), {
      avatarUrl: '',
      avatarPresetId: presetId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  const updated = await fetchLatestProfile(uid);
  return { success: true, message: 'Preset avatar saved.', data: updated };
}

export async function uploadCustomAvatarFile(
  uid: string,
  file: File
): Promise<ServiceResponse<PlayerProfileRecord | null>> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { success: false, message: 'Verify your email before uploading an Avatar.' };
  }

  const check = validateAvatarFile(file.name, file.size, file.type);
  if (!check.valid) {
    return { success: false, message: check.error };
  }

  const ext = (file.name.split('.').pop() || 'png').toLowerCase();
  const storageRef = ref(storage, `avatars/${uid}/avatar_${Date.now()}.${ext}`);

  try {
    await uploadBytes(storageRef, file, { contentType: file.type });
    const downloadUrl = await getDownloadURL(storageRef);

    await updateDoc(doc(db, 'users', uid), {
      avatarUrl: downloadUrl,
      avatarPresetId: 'custom',
      updatedAt: serverTimestamp(),
    });

    const updated = await fetchLatestProfile(uid);
    return {
      success: true,
      message: 'Avatar uploaded to Firebase Storage and saved to profile.',
      data: updated,
    };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Avatar upload failed: ${raw}. Verify Firebase Storage is enabled and Firebase/storage.rules are published.`,
    };
  }
}

export async function logoutOnlineAccount(): Promise<void> {
  await signOut(auth);
}

export type BackendCharacterClassId = 'warrior' | 'mage' | 'archer' | 'rogue';

export interface BackendCharacterProgress {
  characterId: BackendCharacterClassId;
  level: number;
  exp: number;
  totalExp: number;
}

const VALID_CHARACTER_IDS = new Set<string>(['warrior', 'mage', 'archer', 'rogue']);

export async function fetchSelectedCharacterFromFirestore(
  uid: string
): Promise<BackendCharacterClassId | null> {
  const path = `users/${uid}/characterState/active`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', uid, 'characterState', 'active'));
    if (!snap.exists()) return null;
    const id = String((snap.data() as { selectedCharacterId?: string }).selectedCharacterId ?? '');
    return VALID_CHARACTER_IDS.has(id) ? (id as BackendCharacterClassId) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSelectedCharacterToFirestore(
  uid: string,
  playerId: string,
  characterId: BackendCharacterClassId
): Promise<ServiceResponse<BackendCharacterClassId>> {
  const path = `users/${uid}/characterState/active`;
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { success: false, message: 'Sign in required to sync character selection.' };
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'characterState', 'active'), {
      uid,
      playerId,
      selectedCharacterId: characterId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      success: true,
      message: `Selected ${characterId} saved to account (${playerId}).`,
      data: characterId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCharacterProgressFromFirestore(
  uid: string,
  characterId: BackendCharacterClassId
): Promise<BackendCharacterProgress | null> {
  const path = `users/${uid}/characters/${characterId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'characters', characterId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      characterId,
      level: Number(raw.level ?? 1),
      exp: Number(raw.exp ?? 0),
      totalExp: Number(raw.totalExp ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export type BackendDungeonId = 'crimson_crypt' | 'sunken_sanctum';

export interface BackendDungeonProgress {
  dungeonId: BackendDungeonId;
  currentRoomId: string;
  lastCheckpointId: string;
  discoveredRoomIds: string[];
  openedChestIds: string[];
  discoveredSecretRoomIds: string[];
  unlockedDoorIds: string[];
  collectedKeys: number;
  completed: boolean;
}

const VALID_DUNGEON_IDS = new Set<string>(['crimson_crypt', 'sunken_sanctum']);

export async function fetchDungeonProgressFromFirestore(
  uid: string,
  dungeonId: BackendDungeonId
): Promise<BackendDungeonProgress | null> {
  const path = `users/${uid}/dungeonProgress/${dungeonId}`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', uid, 'dungeonProgress', dungeonId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      dungeonId: VALID_DUNGEON_IDS.has(String(raw.dungeonId))
        ? (String(raw.dungeonId) as BackendDungeonId)
        : dungeonId,
      currentRoomId: String(raw.currentRoomId ?? 'room_start').slice(0, 64),
      lastCheckpointId: String(raw.lastCheckpointId ?? 'cp_start').slice(0, 64),
      discoveredRoomIds: Array.isArray(raw.discoveredRoomIds)
        ? raw.discoveredRoomIds.map(String).slice(0, 32)
        : [],
      openedChestIds: Array.isArray(raw.openedChestIds)
        ? raw.openedChestIds.map(String).slice(0, 32)
        : [],
      discoveredSecretRoomIds: Array.isArray(raw.discoveredSecretRoomIds)
        ? raw.discoveredSecretRoomIds.map(String).slice(0, 16)
        : [],
      unlockedDoorIds: Array.isArray(raw.unlockedDoorIds)
        ? raw.unlockedDoorIds.map(String).slice(0, 32)
        : [],
      collectedKeys: Math.max(0, Math.min(16, Math.round(Number(raw.collectedKeys ?? 0)))),
      completed: Boolean(raw.completed),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDungeonProgressToFirestore(
  uid: string,
  playerId: string,
  progress: BackendDungeonProgress
): Promise<ServiceResponse<BackendDungeonProgress>> {
  const path = `users/${uid}/dungeonProgress/${progress.dungeonId}`;
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { success: false, message: 'Sign in required to sync dungeon progress.' };
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'dungeonProgress', progress.dungeonId), {
      uid,
      playerId,
      dungeonId: progress.dungeonId,
      currentRoomId: progress.currentRoomId.slice(0, 64),
      lastCheckpointId: progress.lastCheckpointId.slice(0, 64),
      discoveredRoomIds: progress.discoveredRoomIds.slice(0, 32),
      openedChestIds: progress.openedChestIds.slice(0, 32),
      discoveredSecretRoomIds: progress.discoveredSecretRoomIds.slice(0, 16),
      unlockedDoorIds: progress.unlockedDoorIds.slice(0, 32),
      collectedKeys: Math.max(0, Math.min(16, Math.round(progress.collectedKeys))),
      completed: Boolean(progress.completed),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      success: true,
      message: `Dungeon progress (${progress.dungeonId}) synced to Cloud Firestore.`,
      data: progress,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface BackendInventoryLoadout {
  characterId: BackendCharacterClassId;
  maxAccessorySlots: number;
  lockedItemIds: string[];
  favoriteItemIds: string[];
  appliedWeaponSkinId: string;
  appliedArmorSkinId: string;
}

export async function fetchInventoryLoadoutFromFirestore(
  uid: string
): Promise<BackendInventoryLoadout | null> {
  const path = `users/${uid}/inventoryLoadout/active`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', uid, 'inventoryLoadout', 'active'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const charId = String(raw.characterId ?? 'warrior');
    return {
      characterId: VALID_CHARACTER_IDS.has(charId) ? (charId as BackendCharacterClassId) : 'warrior',
      maxAccessorySlots: Math.max(2, Math.min(5, Math.round(Number(raw.maxAccessorySlots ?? 4)))),
      lockedItemIds: Array.isArray(raw.lockedItemIds) ? raw.lockedItemIds.map(String).slice(0, 32) : [],
      favoriteItemIds: Array.isArray(raw.favoriteItemIds) ? raw.favoriteItemIds.map(String).slice(0, 32) : [],
      appliedWeaponSkinId: String(raw.appliedWeaponSkinId ?? '').slice(0, 64),
      appliedArmorSkinId: String(raw.appliedArmorSkinId ?? '').slice(0, 64),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveInventoryLoadoutToFirestore(
  uid: string,
  playerId: string,
  loadout: BackendInventoryLoadout
): Promise<ServiceResponse<BackendInventoryLoadout>> {
  const path = `users/${uid}/inventoryLoadout/active`;
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { success: false, message: 'Sign in required to sync Inventory Loadout to Firestore.' };
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'inventoryLoadout', 'active'), {
      uid,
      playerId,
      characterId: loadout.characterId,
      maxAccessorySlots: Math.max(2, Math.min(5, Math.round(loadout.maxAccessorySlots))),
      lockedItemIds: loadout.lockedItemIds.slice(0, 32),
      favoriteItemIds: loadout.favoriteItemIds.slice(0, 32),
      appliedWeaponSkinId: loadout.appliedWeaponSkinId.slice(0, 64),
      appliedArmorSkinId: loadout.appliedArmorSkinId.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      success: true,
      message: 'Inventory loadout & cosmetic skins synced to Cloud Firestore.',
      data: loadout,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface BackendEconomyWalletSummary {
  uid: string;
  playerId: string;
  gold: number;
  diamond: number;
  updatedAtIso: string;
}

export async function fetchEconomyWalletFromFirestore(
  uid: string
): Promise<BackendEconomyWalletSummary | null> {
  const path = `users/${uid}/economyWallet/summary`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', uid, 'economyWallet', 'summary'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const updTs = raw.updatedAt instanceof Timestamp ? raw.updatedAt.toDate() : null;
    return {
      uid: String(raw.uid ?? uid),
      playerId: String(raw.playerId ?? ''),
      gold: Math.max(0, Math.round(Number(raw.gold ?? 1850))),
      diamond: Math.max(0, Math.round(Number(raw.diamond ?? 120))),
      updatedAtIso: updTs ? updTs.toISOString() : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function initializeEconomyWalletInFirestore(
  uid: string,
  playerId: string
): Promise<ServiceResponse<BackendEconomyWalletSummary>> {
  const path = `users/${uid}/economyWallet/summary`;
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { success: false, message: 'Sign in required to initialize Economy Wallet.' };
  }

  try {
    const existing = await fetchEconomyWalletFromFirestore(uid);
    if (existing) {
      return { success: true, message: 'Loaded Economy Wallet from Firestore.', data: existing };
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'economyWallet', 'summary'), {
      uid,
      playerId,
      gold: 1850,
      diamond: 120,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const created = await fetchEconomyWalletFromFirestore(uid);
    return {
      success: true,
      message: 'Initialized owner-isolated Economy Wallet (Gold & Diamond) in Cloud Firestore.',
      data: created ?? { uid, playerId, gold: 1850, diamond: 120, updatedAtIso: new Date().toISOString() },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

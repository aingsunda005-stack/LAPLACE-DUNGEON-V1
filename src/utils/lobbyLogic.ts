import {
  GraphicsQualityPreset,
  isQualityPreset,
  loadPersistedQuality,
  savePersistedQuality,
} from './unitySimulatorLogic';

export type LobbySection =
  | 'home'
  | 'play'
  | 'character'
  | 'inventory'
  | 'shop'
  | 'settings'
  | 'friends'
  | 'party';

export interface GameModeOption {
  id: 'battle_royale_solo' | 'battle_royale_duo' | 'battle_royale_squad';
  title: string;
  subtitle: string;
  maxTeamSize: number;
  mapName: string;
}

export const GAME_MODE_OPTIONS: GameModeOption[] = [
  {
    id: 'battle_royale_solo',
    title: 'Solo Drop',
    subtitle: '1 Player · Free-for-All Tactical Survival',
    maxTeamSize: 1,
    mapName: 'Krakatoa Ridge',
  },
  {
    id: 'battle_royale_duo',
    title: 'Duo Strike',
    subtitle: '2 Players · Coordinated Pair Insertion',
    maxTeamSize: 2,
    mapName: 'Krakatoa Ridge',
  },
  {
    id: 'battle_royale_squad',
    title: 'Squad Battle',
    subtitle: '4 Players · Full Fireteam Deployment',
    maxTeamSize: 4,
    mapName: 'Krakatoa Ridge',
  },
];

export interface LobbyCharacterSpec {
  id: 'vanguard_01' | 'spectre_07' | 'aegis_04' | 'kestrel_09';
  displayName: string;
  roleTitle: string;
  biography: string;
  signatureWeaponName: string;
  supportsWeaponIdle: boolean;
  accentColor: string;
  primaryArmorHex: string;
  secondaryArmorHex: string;
  visorHex: string;
  shoulderScale: number;
  bodyScaleY: number;
}

export const LOBBY_CHARACTERS: LobbyCharacterSpec[] = [
  {
    id: 'vanguard_01',
    displayName: 'Vanguard-01',
    roleTitle: 'Assault Recon',
    biography:
      'Balanced composite armor frame tuned for rapid drop insertions and versatile mid-range engagements.',
    signatureWeaponName: 'LX-47 Carbine',
    supportsWeaponIdle: true,
    accentColor: '#38bdf8',
    primaryArmorHex: '#1e293b',
    secondaryArmorHex: '#334155',
    visorHex: '#38bdf8',
    shoulderScale: 1.0,
    bodyScaleY: 1.0,
  },
  {
    id: 'spectre_07',
    displayName: 'Spectre-07',
    roleTitle: 'Long-Range Marksman',
    biography:
      'Streamlined stealth chassis featuring adaptive thermal baffling and elevated optical tracking.',
    signatureWeaponName: 'VX-9 Marksman',
    supportsWeaponIdle: true,
    accentColor: '#34d399',
    primaryArmorHex: '#182423',
    secondaryArmorHex: '#243b38',
    visorHex: '#34d399',
    shoulderScale: 0.88,
    bodyScaleY: 1.03,
  },
  {
    id: 'aegis_04',
    displayName: 'Aegis-04',
    roleTitle: 'Heavy Breacher',
    biography:
      'Reinforced ceramic-titanium plating engineered to anchor squad formations under sustained fire.',
    signatureWeaponName: 'SG-12 Tactical',
    supportsWeaponIdle: true,
    accentColor: '#f59e0b',
    primaryArmorHex: '#262322',
    secondaryArmorHex: '#44403c',
    visorHex: '#fbbf24',
    shoulderScale: 1.24,
    bodyScaleY: 0.99,
  },
  {
    id: 'kestrel_09',
    displayName: 'Kestrel-09',
    roleTitle: 'Tactical Medic',
    biography:
      'Modular aerospace rig built with rapid-deploy triage telemetry and lightweight composite plates.',
    signatureWeaponName: 'MP-52 Compact',
    supportsWeaponIdle: true,
    accentColor: '#f43f5e',
    primaryArmorHex: '#231f2e',
    secondaryArmorHex: '#3b344d',
    visorHex: '#fb7185',
    shoulderScale: 0.94,
    bodyScaleY: 1.01,
  },
];

export type InventoryCategory = 'All' | 'Outfits' | 'Weapons' | 'Backpacks' | 'Emotes';

export interface InventoryItem {
  id: string;
  name: string;
  category: Exclude<InventoryCategory, 'All'>;
  rarity: 'Standard' | 'Tactical' | 'Prototype';
  description: string;
  equipped: boolean;
  previewAccentHex: string;
}

export const DEFAULT_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'outfit_vanguard_std',
    name: 'Orbital Slate Armor',
    category: 'Outfits',
    rarity: 'Tactical',
    description: 'Standard composite shell calibrated for Stage 3 lobby inspection.',
    equipped: true,
    previewAccentHex: '#38bdf8',
  },
  {
    id: 'outfit_night_ops',
    name: 'Carbon Ridge Stealth',
    category: 'Outfits',
    rarity: 'Prototype',
    description: 'Low-albedo matte armor plating designed for high-contrast night sectors.',
    equipped: false,
    previewAccentHex: '#34d399',
  },
  {
    id: 'weapon_lx47',
    name: 'LX-47 Carbine',
    category: 'Weapons',
    rarity: 'Tactical',
    description: 'Modular short-stroke carbine mounted to the operator WeaponMountAnchor.',
    equipped: true,
    previewAccentHex: '#60a5fa',
  },
  {
    id: 'weapon_vx9',
    name: 'VX-9 Marksman',
    category: 'Weapons',
    rarity: 'Prototype',
    description: 'Precision rail rifle chassis built for long-sightline overwatch.',
    equipped: false,
    previewAccentHex: '#f59e0b',
  },
  {
    id: 'pack_telemetry',
    name: 'Uplink Thruster Pack',
    category: 'Backpacks',
    rarity: 'Standard',
    description: 'Compact dorsal communications rig with dual antenna spars.',
    equipped: true,
    previewAccentHex: '#94a3b8',
  },
  {
    id: 'emote_ready_check',
    name: 'Tactical Visor Scan',
    category: 'Emotes',
    rarity: 'Standard',
    description: 'Subtle head-sweep idle posture executed on lobby initialization.',
    equipped: true,
    previewAccentHex: '#38bdf8',
  },
];

export function filterInventoryItems(
  items: InventoryItem[],
  category: InventoryCategory
): InventoryItem[] {
  if (category === 'All') return items;
  return items.filter((item) => item.category === category);
}

export function toggleInventoryItemEquip(items: InventoryItem[], targetId: string): InventoryItem[] {
  const target = items.find((i) => i.id === targetId);
  if (!target) return items;

  const willEquip = !target.equipped;
  return items.map((item) => {
    if (item.id === targetId) {
      return { ...item, equipped: willEquip };
    }
    if (willEquip && item.category === target.category) {
      return { ...item, equipped: false };
    }
    return item;
  });
}

export type ShopCategory = 'All' | 'Bundles' | 'Operators' | 'WeaponSkins' | 'Gear';

export interface ShopCatalogItem {
  id: string;
  title: string;
  category: Exclude<ShopCategory, 'All'>;
  tag: string;
  pricePlaceholder: string;
  description: string;
  previewAccentHex: string;
}

export const SHOP_CATALOG_ITEMS: ShopCatalogItem[] = [
  {
    id: 'shop_bundle_helix',
    title: 'Helix Drop Bundle',
    category: 'Bundles',
    tag: 'Showcase Preview',
    pricePlaceholder: 'Stage 4 Store — TBD',
    description:
      'Includes composite operator shell, LX-47 finish, and telemetry backpack blueprint.',
    previewAccentHex: '#38bdf8',
  },
  {
    id: 'shop_op_spectre',
    title: 'Spectre-07 Recon Rig',
    category: 'Operators',
    tag: 'Operator Frame',
    pricePlaceholder: 'Stage 4 Store — TBD',
    description: 'High-altitude reconnaissance armor configured for Lobby3DScene showcase.',
    previewAccentHex: '#34d399',
  },
  {
    id: 'shop_skin_solstice',
    title: 'Amber Hazard Finish',
    category: 'WeaponSkins',
    tag: 'Weapon Finish',
    pricePlaceholder: 'Stage 4 Store — TBD',
    description: 'Anodized receiver coating ready for weapon customization backend.',
    previewAccentHex: '#f59e0b',
  },
  {
    id: 'shop_gear_vanguard',
    title: 'Aegis Breacher Visor',
    category: 'Gear',
    tag: 'Headgear Spec',
    pricePlaceholder: 'Stage 4 Store — TBD',
    description: 'Reinforced wide-angle visor module compatible with Humanoid head rigs.',
    previewAccentHex: '#fb7185',
  },
];

export function filterShopItems(
  items: ShopCatalogItem[],
  category: ShopCategory
): ShopCatalogItem[] {
  if (category === 'All') return items;
  return items.filter((item) => item.category === category);
}

export const EXTENDED_SETTINGS_STORAGE_KEY = 'Laplace_Lobby_ExtendedSettings';

export interface ExtendedLobbySettings {
  graphicsQuality: GraphicsQualityPreset;
  resolutionScale: '720p' | '900p' | '1080p';
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  cameraSensitivity: number;
  language: 'EN' | 'ID';
}

export const DEFAULT_EXTENDED_SETTINGS: ExtendedLobbySettings = {
  graphicsQuality: 'Medium',
  resolutionScale: '1080p',
  masterVolume: 85,
  musicVolume: 65,
  sfxVolume: 90,
  cameraSensitivity: 1.0,
  language: 'EN',
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function loadExtendedSettings(
  storage?: Pick<Storage, 'getItem'> | null
): ExtendedLobbySettings {
  const persistedQuality = loadPersistedQuality(storage);
  if (!storage) {
    return { ...DEFAULT_EXTENDED_SETTINGS, graphicsQuality: persistedQuality };
  }
  try {
    const raw = storage.getItem(EXTENDED_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_EXTENDED_SETTINGS, graphicsQuality: persistedQuality };
    }
    const parsed = JSON.parse(raw) as Partial<ExtendedLobbySettings>;
    return {
      graphicsQuality: isQualityPreset(parsed.graphicsQuality)
        ? persistedQuality
        : persistedQuality,
      resolutionScale:
        parsed.resolutionScale === '720p' ||
        parsed.resolutionScale === '900p' ||
        parsed.resolutionScale === '1080p'
          ? parsed.resolutionScale
          : DEFAULT_EXTENDED_SETTINGS.resolutionScale,
      masterVolume: clampNumber(parsed.masterVolume, 0, 100, DEFAULT_EXTENDED_SETTINGS.masterVolume),
      musicVolume: clampNumber(parsed.musicVolume, 0, 100, DEFAULT_EXTENDED_SETTINGS.musicVolume),
      sfxVolume: clampNumber(parsed.sfxVolume, 0, 100, DEFAULT_EXTENDED_SETTINGS.sfxVolume),
      cameraSensitivity: clampNumber(
        parsed.cameraSensitivity,
        0.4,
        2.0,
        DEFAULT_EXTENDED_SETTINGS.cameraSensitivity
      ),
      language: parsed.language === 'ID' || parsed.language === 'EN' ? parsed.language : 'EN',
    };
  } catch {
    return { ...DEFAULT_EXTENDED_SETTINGS, graphicsQuality: persistedQuality };
  }
}

export function saveExtendedSettings(
  settings: ExtendedLobbySettings,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  savePersistedQuality(settings.graphicsQuality, storage);
  if (!storage) return;
  try {
    storage.setItem(EXTENDED_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write restriction errors
  }
}

export function restoreDefaultExtendedSettings(
  storage?: Pick<Storage, 'setItem'> | null
): ExtendedLobbySettings {
  const defaults = { ...DEFAULT_EXTENDED_SETTINGS };
  saveExtendedSettings(defaults, storage);
  return defaults;
}

export interface CameraPosePreset {
  targetY: number;
  targetX: number;
  distance: number;
  pitchDegrees: number;
  yawOffsetDegrees: number;
  fov: number;
}

export const LOBBY_CAMERA_PRESETS: Record<LobbySection, CameraPosePreset> = {
  home: {
    targetX: 0.12,
    targetY: 1.14,
    distance: 4.85,
    pitchDegrees: 9,
    yawOffsetDegrees: 12,
    fov: 44,
  },
  play: {
    targetX: 0.65,
    targetY: 1.14,
    distance: 4.75,
    pitchDegrees: 10,
    yawOffsetDegrees: 18,
    fov: 44,
  },
  character: {
    targetX: 0.55,
    targetY: 1.14,
    distance: 4.05,
    pitchDegrees: 7,
    yawOffsetDegrees: -6,
    fov: 43,
  },
  inventory: {
    targetX: 0.68,
    targetY: 1.12,
    distance: 4.35,
    pitchDegrees: 8,
    yawOffsetDegrees: -12,
    fov: 44,
  },
  shop: {
    targetX: 0.65,
    targetY: 1.15,
    distance: 4.45,
    pitchDegrees: 9,
    yawOffsetDegrees: -14,
    fov: 44,
  },
  settings: {
    targetX: 0.68,
    targetY: 1.14,
    distance: 4.85,
    pitchDegrees: 11,
    yawOffsetDegrees: 22,
    fov: 45,
  },
  friends: {
    targetX: 0.65,
    targetY: 1.14,
    distance: 4.75,
    pitchDegrees: 9,
    yawOffsetDegrees: 14,
    fov: 44,
  },
  party: {
    targetX: 0.35,
    targetY: 1.14,
    distance: 5.65,
    pitchDegrees: 12,
    yawOffsetDegrees: 6,
    fov: 48,
  },
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Pure TypeScript mirror of CharacterCamera.cs anti-clipping clamp:
 * keeps the showcase camera above floor clearance and inside the cylindrical arena boundary.
 */
export function clampCameraPositionAgainstEnvironment(
  desiredPos: Vec3,
  targetPos: Vec3,
  maxArenaRadius = 9.5,
  minFloorY = 0.45
): Vec3 {
  const safeY = Math.max(minFloorY, desiredPos.y);
  const radialSq = desiredPos.x * desiredPos.x + desiredPos.z * desiredPos.z;
  const maxSq = maxArenaRadius * maxArenaRadius;

  if (radialSq <= maxSq) {
    return { x: desiredPos.x, y: safeY, z: desiredPos.z };
  }

  // Pull camera along ray toward target until within arena radius
  const dx = desiredPos.x - targetPos.x;
  const dz = desiredPos.z - targetPos.z;
  const currentRadial = Math.sqrt(radialSq);
  const scale = currentRadial > 0.0001 ? (maxArenaRadius - 0.15) / currentRadial : 1;

  return {
    x: targetPos.x + dx * scale,
    y: safeY,
    z: targetPos.z + dz * scale,
  };
}

export interface FriendRecord {
  playerId: string;
  nickname: string;
  avatarPresetId: string;
  avatarUrl?: string;
  level: number;
  status: 'Online' | 'Offline' | 'In Lobby';
  characterId: LobbyCharacterSpec['id'];
  source: 'directory' | 'firestore';
}

export const SAMPLE_FRIENDS_DIRECTORY: FriendRecord[] = [
  {
    playerId: '1000012458',
    nickname: 'NusaStrike',
    avatarPresetId: 'tactical_cyan',
    level: 14,
    status: 'Online',
    characterId: 'spectre_07',
    source: 'directory',
  },
  {
    playerId: '1000048921',
    nickname: 'GarudaZero',
    avatarPresetId: 'amber_flare',
    level: 9,
    status: 'In Lobby',
    characterId: 'aegis_04',
    source: 'directory',
  },
  {
    playerId: '1000073310',
    nickname: 'RimbaRecon',
    avatarPresetId: 'emerald_recon',
    level: 6,
    status: 'Offline',
    characterId: 'kestrel_09',
    source: 'directory',
  },
];

export function isValidTenDigitPlayerId(value: string): boolean {
  return /^[1-9][0-9]{9}$/.test(value.trim());
}

export function addFriendToList(friends: FriendRecord[], candidate: FriendRecord): FriendRecord[] {
  if (friends.some((f) => f.playerId === candidate.playerId)) {
    return friends;
  }
  return [candidate, ...friends];
}

export function removeFriendFromList(friends: FriendRecord[], playerId: string): FriendRecord[] {
  return friends.filter((f) => f.playerId !== playerId);
}

export interface PartyMemberSlot {
  slotIndex: number;
  playerId: string | null;
  nickname: string | null;
  avatarPresetId?: string;
  level?: number;
  characterId?: LobbyCharacterSpec['id'];
  role: 'Leader' | 'Member' | 'Empty';
  isLocalPlayer: boolean;
  ready: boolean;
}

export interface LocalPlayerIdentity {
  playerId: string;
  nickname: string;
  avatarPresetId: string;
  level: number;
  characterId: LobbyCharacterSpec['id'];
}

export function createInitialPartySlots(localPlayer: LocalPlayerIdentity): PartyMemberSlot[] {
  return [
    {
      slotIndex: 0,
      playerId: localPlayer.playerId,
      nickname: localPlayer.nickname,
      avatarPresetId: localPlayer.avatarPresetId,
      level: localPlayer.level,
      characterId: localPlayer.characterId,
      role: 'Leader',
      isLocalPlayer: true,
      ready: true,
    },
    { slotIndex: 1, playerId: null, nickname: null, role: 'Empty', isLocalPlayer: false, ready: false },
    { slotIndex: 2, playerId: null, nickname: null, role: 'Empty', isLocalPlayer: false, ready: false },
    { slotIndex: 3, playerId: null, nickname: null, role: 'Empty', isLocalPlayer: false, ready: false },
  ];
}

export function inviteFriendToParty(
  slots: PartyMemberSlot[],
  friend: FriendRecord
): { slots: PartyMemberSlot[]; error?: string } {
  if (slots.some((slot) => slot.playerId === friend.playerId)) {
    return { slots, error: `${friend.nickname} is already in your party.` };
  }
  const emptyIdx = slots.findIndex((slot) => slot.role === 'Empty');
  if (emptyIdx === -1) {
    return { slots, error: 'Party squad is full (4/4 players).' };
  }

  const next = slots.map((slot, index) =>
    index === emptyIdx
      ? {
          slotIndex: slot.slotIndex,
          playerId: friend.playerId,
          nickname: friend.nickname,
          avatarPresetId: friend.avatarPresetId,
          level: friend.level,
          characterId: friend.characterId,
          role: 'Member' as const,
          isLocalPlayer: false,
          ready: friend.status === 'Online' || friend.status === 'In Lobby',
        }
      : slot
  );
  return { slots: next };
}

export function kickPartyMember(
  slots: PartyMemberSlot[],
  targetPlayerId: string,
  actorIsLeader: boolean
): { slots: PartyMemberSlot[]; error?: string } {
  if (!actorIsLeader) {
    return { slots, error: 'Only the Party Leader can remove squad members.' };
  }
  const targetSlot = slots.find((s) => s.playerId === targetPlayerId);
  if (!targetSlot || targetSlot.isLocalPlayer || targetSlot.role === 'Leader') {
    return { slots, error: 'Cannot kick the Party Leader.' };
  }

  return {
    slots: slots.map((slot) =>
      slot.playerId === targetPlayerId
        ? {
            slotIndex: slot.slotIndex,
            playerId: null,
            nickname: null,
            role: 'Empty',
            isLocalPlayer: false,
            ready: false,
          }
        : slot
    ),
  };
}

export function leavePartyToSolo(localPlayer: LocalPlayerIdentity): PartyMemberSlot[] {
  return createInitialPartySlots(localPlayer);
}

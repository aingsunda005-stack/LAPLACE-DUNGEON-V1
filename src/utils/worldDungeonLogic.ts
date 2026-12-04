import { applyHealthDamage } from './characterSystemLogic';

export type DungeonId = 'crimson_crypt' | 'sunken_sanctum';

export type RoomType =
  | 'StartingRoom'
  | 'CombatRoom'
  | 'PuzzleRoom'
  | 'TreasureRoom'
  | 'BossRoomPlaceholder'
  | 'SecretRoom'
  | 'SafeRoom'
  | 'ExitRoom';

export type CorridorShapeType =
  | 'Straight'
  | 'Corner'
  | 'TJunction'
  | 'CrossJunction'
  | 'Narrow'
  | 'Wide';

export type DungeonDoorType =
  | 'WoodenDoor'
  | 'StoneDoor'
  | 'AncientDoor'
  | 'LockedDoor'
  | 'KeyDoor'
  | 'TreasureDoor'
  | 'SecretDoor';

export type ChestTier = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export type DungeonTrapType =
  | 'SpikeTrap'
  | 'PressurePlate'
  | 'FallingRock'
  | 'DartTrap'
  | 'FireTrap'
  | 'PoisonGasTrap'
  | 'MovingPlatform';

export type AreaLightingPreset =
  | 'CryptStandard'
  | 'TreasureGold'
  | 'BossArenaRed'
  | 'LavaChamberWarm'
  | 'SecretArcaneViolet'
  | 'SafeSanctuaryBlue'
  | 'ExitMoonlight';

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DungeonRoomSpec {
  id: string;
  name: string;
  type: RoomType;
  bounds: Rect2D;
  lightingPreset: AreaLightingPreset;
  fogColorHex: string;
  fogDensity: number;
  checkpointId?: string;
  checkpointPos?: { x: number; z: number };
  secretRoom?: boolean;
  description: string;
}

export interface DungeonCorridorSpec {
  id: string;
  name: string;
  shape: CorridorShapeType;
  bounds: Rect2D;
  clearWidthMeters: number;
}

export interface DungeonDoorSpec {
  id: string;
  name: string;
  doorType: DungeonDoorType;
  position: { x: number; z: number };
  orientation: 'z_pass' | 'x_pass'; // z_pass spans X width, blocks Z movement; x_pass spans Z width, blocks X movement
  width: number;
  startsLocked: boolean;
  requiresKey: boolean;
  unlockedByPuzzleId?: string;
}

export interface DungeonChestSpec {
  id: string;
  name: string;
  tier: ChestTier;
  roomId: string;
  position: { x: number; z: number };
  rotationY: number;
  goldReward: number;
  expReward: number;
  rewardTokenId: string;
  grantsKey: boolean;
}

export interface DungeonTrapSpec {
  id: string;
  name: string;
  trapType: DungeonTrapType;
  roomId: string;
  position: { x: number; z: number };
  radius: number;
  rawDamage: number;
  telegraphSeconds: number;
  activeSeconds: number;
  cooldownSeconds: number;
  offsetX?: number;
  offsetZ?: number;
}

export interface DungeonSecretWallSpec {
  id: string;
  name: string;
  secretRoomId: string;
  position: { x: number; z: number };
  orientation: 'z_pass' | 'x_pass';
  width: number;
}

export interface DungeonPropAnchor {
  kind: 'torch' | 'crystal' | 'rune_pillar' | 'boss_altar' | 'checkpoint_shrine' | 'exit_portal' | 'puzzle_pedestal';
  id: string;
  position: { x: number; z: number };
  roomId: string;
}

export interface DungeonDefinition {
  id: DungeonId;
  name: string;
  subtitle: string;
  themePalette: {
    floorBaseHex: string;
    wallBaseHex: string;
    trimHex: string;
    accentHex: string;
    torchHex: string;
    defaultFogHex: string;
    defaultFogDensity: number;
    useMoss: boolean;
    hasLavaBasins: boolean;
  };
  spawnPosition: { x: number; z: number; yaw: number };
  explorationRadius: number;
  rooms: DungeonRoomSpec[];
  corridors: DungeonCorridorSpec[];
  doors: DungeonDoorSpec[];
  chests: DungeonChestSpec[];
  traps: DungeonTrapSpec[];
  secretWalls: DungeonSecretWallSpec[];
  props: DungeonPropAnchor[];
}

export interface DungeonProgressSnapshot {
  dungeonId: DungeonId;
  currentRoomId: string;
  lastCheckpointId: string;
  discoveredRoomIds: string[];
  openedChestIds: string[];
  discoveredSecretRoomIds: string[];
  unlockedDoorIds: string[];
  openDoorIds: string[];
  activatedPuzzleIds: string[];
  collectedKeys: number;
  totalGoldCollected: number;
  completed: boolean;
  updatedAtIso: string;
}

export interface WorldInteractableCandidate {
  kind: 'door' | 'chest' | 'secret_wall' | 'checkpoint' | 'puzzle_pedestal' | 'exit_portal';
  id: string;
  label: string;
  prompt: string;
  distance: number;
  position: { x: number; z: number };
}

export const DUNGEON_STORAGE_KEY_PREFIX = 'laplace_dungeon_progress_v1_';

export const DUNGEON_DEFINITIONS: Record<DungeonId, DungeonDefinition> = {
  crimson_crypt: {
    id: 'crimson_crypt',
    name: 'Crimson Stone Crypt',
    subtitle: 'Ancient Obsidian Vaults & Forgotten Runes',
    themePalette: {
      floorBaseHex: '#252833',
      wallBaseHex: '#353846',
      trimHex: '#52494e',
      accentHex: '#f59e0b',
      torchHex: '#fb923c',
      defaultFogHex: '#0b0e17',
      defaultFogDensity: 0.024,
      useMoss: false,
      hasLavaBasins: true,
    },
    spawnPosition: { x: 0, z: 0, yaw: 0 },
    explorationRadius: 11.5,
    rooms: [
      {
        id: 'room_start',
        name: 'Hall of Awakening',
        type: 'StartingRoom',
        bounds: { minX: -5.5, maxX: 5.5, minZ: -5.5, maxZ: 5.5 },
        lightingPreset: 'CryptStandard',
        fogColorHex: '#0b0e17',
        fogDensity: 0.022,
        checkpointId: 'cp_start',
        checkpointPos: { x: 0, z: -2.2 },
        description: 'Dungeon entrance chamber framed by torchlit obsidian pillars and the first wooden gate.',
      },
      {
        id: 'room_combat',
        name: 'Shattered Garrison',
        type: 'CombatRoom',
        bounds: { minX: -7, maxX: 7, minZ: 13.5, maxZ: 25.5 },
        lightingPreset: 'CryptStandard',
        fogColorHex: '#0e111b',
        fogDensity: 0.025,
        description: 'Tactical hall guarded by retractable floor spikes and a supply chest holding a Dungeon Key.',
      },
      {
        id: 'room_puzzle',
        name: 'Runic Glyph Trial',
        type: 'PuzzleRoom',
        bounds: { minX: 10, maxX: 21, minZ: 29.5, maxZ: 39.5 },
        lightingPreset: 'CryptStandard',
        fogColorHex: '#101424',
        fogDensity: 0.025,
        description: 'Ancient chamber containing a Runic Seal pedestal that unbars sealed stone gates.',
      },
      {
        id: 'room_treasure',
        name: 'Gilded Reliquary',
        type: 'TreasureRoom',
        bounds: { minX: -24, maxX: -14, minZ: 29, maxZ: 40 },
        lightingPreset: 'TreasureGold',
        fogColorHex: '#19140a',
        fogDensity: 0.018,
        description: 'Warm golden vault housing Epic and Legendary treasure chests plus a suspicious cracked wall to the south.',
      },
      {
        id: 'room_secret',
        name: 'Forgotten Arcane Alcove',
        type: 'SecretRoom',
        bounds: { minX: -23, maxX: -15, minZ: 17, maxZ: 25 },
        lightingPreset: 'SecretArcaneViolet',
        fogColorHex: '#140c24',
        fogDensity: 0.022,
        secretRoom: true,
        description: 'Hidden arcane room revealed by inspecting the glowing runic stone wall.',
      },
      {
        id: 'room_safe',
        name: 'Sanctuary Brazier',
        type: 'SafeRoom',
        bounds: { minX: -21, maxX: -13, minZ: 44, maxZ: 53 },
        lightingPreset: 'SafeSanctuaryBlue',
        fogColorHex: '#091622',
        fogDensity: 0.018,
        checkpointId: 'cp_sanctuary',
        checkpointPos: { x: -17, z: 48.5 },
        description: 'Restorative sanctuary with a blue flame checkpoint restoring Hero HP and Mana.',
      },
      {
        id: 'room_boss',
        name: 'Obsidian Throne Antechamber',
        type: 'BossRoomPlaceholder',
        bounds: { minX: -9, maxX: 9, minZ: 61.5, maxZ: 77.5 },
        lightingPreset: 'BossArenaRed',
        fogColorHex: '#1b090d',
        fogDensity: 0.024,
        description: 'Placeholder Boss Arena bordered by molten lava channels, falling-rock hazards, and toxic gas vents.',
      },
      {
        id: 'room_exit',
        name: 'Moonlit Ascent Gate',
        type: 'ExitRoom',
        bounds: { minX: -5.5, maxX: 5.5, minZ: 84.5, maxZ: 94.5 },
        lightingPreset: 'ExitMoonlight',
        fogColorHex: '#0d1924',
        fogDensity: 0.017,
        description: 'Final portal room completing the Crimson Stone Crypt exploration run.',
      },
    ],
    corridors: [
      { id: 'corr_start_north', name: 'Entrance Gallery', shape: 'Straight', bounds: { minX: -2.2, maxX: 2.2, minZ: 5.5, maxZ: 13.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_east_leg1', name: 'Eastern Elbow Run', shape: 'Corner', bounds: { minX: 7, maxX: 17.5, minZ: 17.3, maxZ: 21.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_east_leg2', name: 'Eastern Northbound', shape: 'Corner', bounds: { minX: 13.1, maxX: 17.5, minZ: 21.7, maxZ: 29.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_cross_ns', name: 'Central Cross Spine', shape: 'CrossJunction', bounds: { minX: -2.5, maxX: 2.5, minZ: 25.5, maxZ: 43.5 }, clearWidthMeters: 5.0 },
      { id: 'corr_cross_ew', name: 'Central Cross Span', shape: 'CrossJunction', bounds: { minX: -14, maxX: 10, minZ: 32.3, maxZ: 36.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_secret_narrow', name: 'Hidden Smuggler Passage', shape: 'Narrow', bounds: { minX: -20.8, maxX: -17.2, minZ: 25, maxZ: 29 }, clearWidthMeters: 3.6 },
      { id: 'corr_t_north', name: 'Northern T-Junction', shape: 'TJunction', bounds: { minX: -2.2, maxX: 2.2, minZ: 43.5, maxZ: 53.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_safe_west', name: 'Sanctuary Approach', shape: 'Straight', bounds: { minX: -13, maxX: -2.2, minZ: 46.3, maxZ: 50.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_boss_wide', name: 'Grand Vault Hall', shape: 'Wide', bounds: { minX: -3.0, maxX: 3.0, minZ: 53.5, maxZ: 61.5 }, clearWidthMeters: 6.0 },
      { id: 'corr_exit_hall', name: 'Ascent Threshold', shape: 'Straight', bounds: { minX: -2.2, maxX: 2.2, minZ: 77.5, maxZ: 84.5 }, clearWidthMeters: 4.4 },
    ],
    doors: [
      { id: 'door_wooden_start', name: 'Oak Crypt Gate', doorType: 'WoodenDoor', position: { x: 0, z: 9.5 }, orientation: 'z_pass', width: 4.4, startsLocked: false, requiresKey: false },
      { id: 'door_stone_east', name: 'Reinforced Slab Door', doorType: 'StoneDoor', position: { x: 10.2, z: 19.5 }, orientation: 'x_pass', width: 4.4, startsLocked: false, requiresKey: false },
      { id: 'door_locked_puzzle', name: 'Rune-Sealed Door', doorType: 'LockedDoor', position: { x: 6.5, z: 34.5 }, orientation: 'x_pass', width: 4.4, startsLocked: true, requiresKey: false, unlockedByPuzzleId: 'puzzle_runic_altar' },
      { id: 'door_treasure_west', name: 'Gilded Treasury Door', doorType: 'TreasureDoor', position: { x: -9.5, z: 34.5 }, orientation: 'x_pass', width: 4.4, startsLocked: true, requiresKey: true },
      { id: 'door_ancient_boss', name: 'Ancient Key Vault Gate', doorType: 'AncientDoor', position: { x: 0, z: 57.5 }, orientation: 'z_pass', width: 6.0, startsLocked: true, requiresKey: true },
    ],
    chests: [
      { id: 'chest_crypt_common', name: 'Garrison Ironbound Chest', tier: 'Common', roomId: 'room_combat', position: { x: -4.6, z: 22.8 }, rotationY: Math.PI * 0.25, goldReward: 140, expReward: 90, rewardTokenId: 'key_crypt_iron', grantsKey: true },
      { id: 'chest_crypt_rare', name: 'Glyphmaster Coffer', tier: 'Rare', roomId: 'room_puzzle', position: { x: 18.2, z: 36.8 }, rotationY: -Math.PI * 0.75, goldReward: 320, expReward: 180, rewardTokenId: 'key_crypt_runic', grantsKey: true },
      { id: 'chest_crypt_epic', name: 'Reliquary Sapphire Chest', tier: 'Epic', roomId: 'room_treasure', position: { x: -21.2, z: 37.2 }, rotationY: Math.PI * 0.75, goldReward: 680, expReward: 340, rewardTokenId: 'relic_sapphire_crest', grantsKey: false },
      { id: 'chest_crypt_legendary', name: 'Sovereign Golden Ark', tier: 'Legendary', roomId: 'room_treasure', position: { x: -16.8, z: 37.2 }, rotationY: -Math.PI * 0.75, goldReward: 1450, expReward: 700, rewardTokenId: 'relic_sovereign_seal', grantsKey: true },
      { id: 'chest_crypt_secret', name: 'Hidden Void Stash', tier: 'Epic', roomId: 'room_secret', position: { x: -19, z: 19.5 }, rotationY: 0, goldReward: 820, expReward: 420, rewardTokenId: 'relic_void_prism', grantsKey: false },
    ],
    traps: [
      { id: 'trap_spike_garrison', name: 'Crypt Floor Spikes', trapType: 'SpikeTrap', roomId: 'room_combat', position: { x: 0, z: 19.5 }, radius: 1.65, rawDamage: 145, telegraphSeconds: 0.65, activeSeconds: 1.35, cooldownSeconds: 2.2 },
      { id: 'trap_plate_corner', name: 'Pressure Trigger Slab', trapType: 'PressurePlate', roomId: 'room_combat', position: { x: 15.3, z: 24.5 }, radius: 1.45, rawDamage: 120, telegraphSeconds: 0.5, activeSeconds: 1.1, cooldownSeconds: 2.4 },
      { id: 'trap_dart_cross', name: 'Corridor Dart Volley', trapType: 'DartTrap', roomId: 'room_combat', position: { x: 0, z: 39.2 }, radius: 1.5, rawDamage: 115, telegraphSeconds: 0.55, activeSeconds: 0.9, cooldownSeconds: 2.1 },
      { id: 'trap_fire_tjunc', name: 'Infernal Brazier Jet', trapType: 'FireTrap', roomId: 'room_safe', position: { x: 0, z: 48.5 }, radius: 1.55, rawDamage: 165, telegraphSeconds: 0.6, activeSeconds: 1.3, cooldownSeconds: 2.3 },
      { id: 'trap_rock_boss', name: 'Shattered Ceiling Drop', trapType: 'FallingRock', roomId: 'room_boss', position: { x: -4.2, z: 68.5 }, radius: 1.7, rawDamage: 195, telegraphSeconds: 0.75, activeSeconds: 1.0, cooldownSeconds: 2.8 },
      { id: 'trap_gas_boss', name: 'Miasma Spore Vent', trapType: 'PoisonGasTrap', roomId: 'room_boss', position: { x: 4.2, z: 68.5 }, radius: 1.85, rawDamage: 95, telegraphSeconds: 0.45, activeSeconds: 1.8, cooldownSeconds: 2.0 },
      { id: 'trap_platform_boss', name: 'Floating Obsidian Bridge', trapType: 'MovingPlatform', roomId: 'room_boss', position: { x: 0, z: 72.5 }, radius: 1.8, rawDamage: 0, telegraphSeconds: 0, activeSeconds: 99, cooldownSeconds: 0, offsetX: 3.4, offsetZ: 0 },
    ],
    secretWalls: [
      { id: 'secret_wall_alcove', name: 'Cracked Rune Wall', secretRoomId: 'room_secret', position: { x: -19, z: 27 }, orientation: 'z_pass', width: 3.6 },
    ],
    props: [
      { kind: 'torch', id: 'torch_start_l', position: { x: -4.8, z: 3.6 }, roomId: 'room_start' },
      { kind: 'torch', id: 'torch_start_r', position: { x: 4.8, z: 3.6 }, roomId: 'room_start' },
      { kind: 'torch', id: 'torch_combat_l', position: { x: -6.2, z: 15.5 }, roomId: 'room_combat' },
      { kind: 'torch', id: 'torch_combat_r', position: { x: 6.2, z: 23.5 }, roomId: 'room_combat' },
      { kind: 'puzzle_pedestal', id: 'puzzle_runic_altar', position: { x: 15.5, z: 34.5 }, roomId: 'room_puzzle' },
      { kind: 'rune_pillar', id: 'pillar_treasure_nw', position: { x: -22.5, z: 30.8 }, roomId: 'room_treasure' },
      { kind: 'crystal', id: 'crystal_secret_core', position: { x: -19, z: 18.2 }, roomId: 'room_secret' },
      { kind: 'checkpoint_shrine', id: 'cp_sanctuary', position: { x: -17, z: 48.5 }, roomId: 'room_safe' },
      { kind: 'boss_altar', id: 'altar_boss_placeholder', position: { x: 0, z: 74.5 }, roomId: 'room_boss' },
      { kind: 'exit_portal', id: 'portal_crypt_exit', position: { x: 0, z: 90.5 }, roomId: 'room_exit' },
    ],
  },

  sunken_sanctum: {
    id: 'sunken_sanctum',
    name: 'Sunken Crystal Sanctum',
    subtitle: 'Mossy Aqueducts, Luminous Crystals & Magma Gate',
    themePalette: {
      floorBaseHex: '#1b2c2a',
      wallBaseHex: '#253937',
      trimHex: '#3f5a52',
      accentHex: '#22d3ee',
      torchHex: '#38bdf8',
      defaultFogHex: '#07141d',
      defaultFogDensity: 0.021,
      useMoss: true,
      hasLavaBasins: true,
    },
    spawnPosition: { x: 0, z: 0, yaw: 0 },
    explorationRadius: 12.5,
    rooms: [
      {
        id: 'room_start',
        name: 'Tidal Vestibule',
        type: 'StartingRoom',
        bounds: { minX: -5.5, maxX: 5.5, minZ: -5.5, maxZ: 5.5 },
        lightingPreset: 'SafeSanctuaryBlue',
        fogColorHex: '#07141d',
        fogDensity: 0.02,
        checkpointId: 'cp_start',
        checkpointPos: { x: 0, z: -2.2 },
        description: 'Moss-covered entry hall lit by cyan mana crystals.',
      },
      {
        id: 'room_combat',
        name: 'Submerged Watchpost',
        type: 'CombatRoom',
        bounds: { minX: -7, maxX: 7, minZ: 13.5, maxZ: 25.5 },
        lightingPreset: 'CryptStandard',
        fogColorHex: '#091822',
        fogDensity: 0.022,
        description: 'Mossy guardian hall featuring dart traps and a Key Coffer.',
      },
      {
        id: 'room_treasure',
        name: 'Amber Prism Vault',
        type: 'TreasureRoom',
        bounds: { minX: -24, maxX: -14, minZ: 29, maxZ: 40 },
        lightingPreset: 'TreasureGold',
        fogColorHex: '#1a1509',
        fogDensity: 0.018,
        description: 'Gilded crystal chamber concealing Epic and Legendary coffers.',
      },
      {
        id: 'room_puzzle',
        name: 'Tidecaller Observatory',
        type: 'PuzzleRoom',
        bounds: { minX: 10, maxX: 21, minZ: 29.5, maxZ: 39.5 },
        lightingPreset: 'CryptStandard',
        fogColorHex: '#081b28',
        fogDensity: 0.022,
        description: 'Runic pedestal aligning astral prism relays.',
      },
      {
        id: 'room_secret',
        name: 'Crystal Resonator Grotto',
        type: 'SecretRoom',
        bounds: { minX: -23, maxX: -15, minZ: 17, maxZ: 25 },
        lightingPreset: 'SecretArcaneViolet',
        fogColorHex: '#130d29',
        fogDensity: 0.02,
        secretRoom: true,
        description: 'Secret crystal sanctuary tucked behind an ancient moss-draped rune slab.',
      },
      {
        id: 'room_safe',
        name: 'Luminous Spring',
        type: 'SafeRoom',
        bounds: { minX: -21, maxX: -13, minZ: 44, maxZ: 53 },
        lightingPreset: 'SafeSanctuaryBlue',
        fogColorHex: '#061a24',
        fogDensity: 0.017,
        checkpointId: 'cp_sanctuary',
        checkpointPos: { x: -17, z: 48.5 },
        description: 'Peaceful crystal pool Checkpoint recharging Hero HP and Mana.',
      },
      {
        id: 'room_boss',
        name: 'Caldera Shrine Placeholder',
        type: 'BossRoomPlaceholder',
        bounds: { minX: -9, maxX: 9, minZ: 61.5, maxZ: 77.5 },
        lightingPreset: 'LavaChamberWarm',
        fogColorHex: '#1e0c08',
        fogDensity: 0.023,
        description: 'Volcanic boss placeholder arena overlooking molten magma vents.',
      },
      {
        id: 'room_exit',
        name: 'Starlight Wharf',
        type: 'ExitRoom',
        bounds: { minX: -5.5, maxX: 5.5, minZ: 84.5, maxZ: 94.5 },
        lightingPreset: 'ExitMoonlight',
        fogColorHex: '#0b1d28',
        fogDensity: 0.016,
        description: 'Ancient exit portal ascending above the Sunken Crystal Sanctum.',
      },
    ],
    corridors: [
      { id: 'corr_start_north', name: 'Aqueduct Span', shape: 'Straight', bounds: { minX: -2.2, maxX: 2.2, minZ: 5.5, maxZ: 13.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_east_leg1', name: 'Flooded Elbow', shape: 'Corner', bounds: { minX: 7, maxX: 17.5, minZ: 17.3, maxZ: 21.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_east_leg2', name: 'Observatory Rise', shape: 'Corner', bounds: { minX: 13.1, maxX: 17.5, minZ: 21.7, maxZ: 29.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_cross_ns', name: 'Prism Crossing N/S', shape: 'CrossJunction', bounds: { minX: -2.5, maxX: 2.5, minZ: 25.5, maxZ: 43.5 }, clearWidthMeters: 5.0 },
      { id: 'corr_cross_ew', name: 'Prism Crossing E/W', shape: 'CrossJunction', bounds: { minX: -14, maxX: 10, minZ: 32.3, maxZ: 36.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_secret_narrow', name: 'Subterranean Crevice', shape: 'Narrow', bounds: { minX: -20.8, maxX: -17.2, minZ: 25, maxZ: 29 }, clearWidthMeters: 3.6 },
      { id: 'corr_t_north', name: 'Tidal T-Junction', shape: 'TJunction', bounds: { minX: -2.2, maxX: 2.2, minZ: 43.5, maxZ: 53.5 }, clearWidthMeters: 4.4 },
      { id: 'corr_safe_west', name: 'Spring Gallery', shape: 'Straight', bounds: { minX: -13, maxX: -2.2, minZ: 46.3, maxZ: 50.7 }, clearWidthMeters: 4.4 },
      { id: 'corr_boss_wide', name: 'Caldera Promenade', shape: 'Wide', bounds: { minX: -3.0, maxX: 3.0, minZ: 53.5, maxZ: 61.5 }, clearWidthMeters: 6.0 },
      { id: 'corr_exit_hall', name: 'Ascent Bridge', shape: 'Straight', bounds: { minX: -2.2, maxX: 2.2, minZ: 77.5, maxZ: 84.5 }, clearWidthMeters: 4.4 },
    ],
    doors: [
      { id: 'door_wooden_start', name: 'Timber Floodgate', doorType: 'WoodenDoor', position: { x: 0, z: 9.5 }, orientation: 'z_pass', width: 4.4, startsLocked: false, requiresKey: false },
      { id: 'door_stone_east', name: 'Limestone Slab Door', doorType: 'StoneDoor', position: { x: 10.2, z: 19.5 }, orientation: 'x_pass', width: 4.4, startsLocked: false, requiresKey: false },
      { id: 'door_locked_puzzle', name: 'Crystal Lock Gate', doorType: 'LockedDoor', position: { x: 6.5, z: 34.5 }, orientation: 'x_pass', width: 4.4, startsLocked: true, requiresKey: false, unlockedByPuzzleId: 'puzzle_runic_altar' },
      { id: 'door_treasure_west', name: 'Sunken Treasury Seal', doorType: 'KeyDoor', position: { x: -9.5, z: 34.5 }, orientation: 'x_pass', width: 4.4, startsLocked: true, requiresKey: true },
      { id: 'door_ancient_boss', name: 'Ancient Caldera Gate', doorType: 'AncientDoor', position: { x: 0, z: 57.5 }, orientation: 'z_pass', width: 6.0, startsLocked: true, requiresKey: true },
    ],
    chests: [
      { id: 'chest_sunken_common', name: 'Watchpost Tide Chest', tier: 'Common', roomId: 'room_combat', position: { x: -4.6, z: 22.8 }, rotationY: Math.PI * 0.25, goldReward: 160, expReward: 100, rewardTokenId: 'key_sanctum_pearl', grantsKey: true },
      { id: 'chest_sunken_rare', name: 'Observatory Relic Box', tier: 'Rare', roomId: 'room_puzzle', position: { x: 18.2, z: 36.8 }, rotationY: -Math.PI * 0.75, goldReward: 360, expReward: 200, rewardTokenId: 'key_sanctum_prism', grantsKey: true },
      { id: 'chest_sunken_epic', name: 'Abyssal Crystal Chest', tier: 'Epic', roomId: 'room_treasure', position: { x: -21.2, z: 37.2 }, rotationY: Math.PI * 0.75, goldReward: 740, expReward: 380, rewardTokenId: 'relic_abyss_core', grantsKey: false },
      { id: 'chest_sunken_legendary', name: 'Crown of Tides Chest', tier: 'Legendary', roomId: 'room_treasure', position: { x: -16.8, z: 37.2 }, rotationY: -Math.PI * 0.75, goldReward: 1600, expReward: 780, rewardTokenId: 'relic_tide_crown', grantsKey: true },
      { id: 'chest_sunken_secret', name: 'Grotto Astral Chest', tier: 'Epic', roomId: 'room_secret', position: { x: -19, z: 19.5 }, rotationY: 0, goldReward: 900, expReward: 460, rewardTokenId: 'relic_astral_shard', grantsKey: false },
    ],
    traps: [
      { id: 'trap_spike_watch', name: 'Coral Spike Pit', trapType: 'SpikeTrap', roomId: 'room_combat', position: { x: 0, z: 19.5 }, radius: 1.65, rawDamage: 150, telegraphSeconds: 0.65, activeSeconds: 1.35, cooldownSeconds: 2.2 },
      { id: 'trap_plate_flood', name: 'Hydraulic Floor Plate', trapType: 'PressurePlate', roomId: 'room_combat', position: { x: 15.3, z: 24.5 }, radius: 1.45, rawDamage: 125, telegraphSeconds: 0.5, activeSeconds: 1.1, cooldownSeconds: 2.4 },
      { id: 'trap_dart_prism', name: 'Prism Shard Emitter', trapType: 'DartTrap', roomId: 'room_combat', position: { x: 0, z: 39.2 }, radius: 1.5, rawDamage: 120, telegraphSeconds: 0.55, activeSeconds: 0.9, cooldownSeconds: 2.1 },
      { id: 'trap_fire_caldera', name: 'Thermal Magma Jet', trapType: 'FireTrap', roomId: 'room_safe', position: { x: 0, z: 48.5 }, radius: 1.55, rawDamage: 170, telegraphSeconds: 0.6, activeSeconds: 1.3, cooldownSeconds: 2.3 },
      { id: 'trap_rock_caldera', name: 'Stalactite Drop', trapType: 'FallingRock', roomId: 'room_boss', position: { x: -4.2, z: 68.5 }, radius: 1.7, rawDamage: 205, telegraphSeconds: 0.75, activeSeconds: 1.0, cooldownSeconds: 2.8 },
      { id: 'trap_gas_caldera', name: 'Sulfur Steam Vent', trapType: 'PoisonGasTrap', roomId: 'room_boss', position: { x: 4.2, z: 68.5 }, radius: 1.85, rawDamage: 105, telegraphSeconds: 0.45, activeSeconds: 1.8, cooldownSeconds: 2.0 },
      { id: 'trap_platform_caldera', name: 'Basalt Ferry Stone', trapType: 'MovingPlatform', roomId: 'room_boss', position: { x: 0, z: 72.5 }, radius: 1.8, rawDamage: 0, telegraphSeconds: 0, activeSeconds: 99, cooldownSeconds: 0, offsetX: 3.4, offsetZ: 0 },
    ],
    secretWalls: [
      { id: 'secret_wall_alcove', name: 'Mossy Rune Slab', secretRoomId: 'room_secret', position: { x: -19, z: 27 }, orientation: 'z_pass', width: 3.6 },
    ],
    props: [
      { kind: 'crystal', id: 'crystal_start_l', position: { x: -4.8, z: 3.6 }, roomId: 'room_start' },
      { kind: 'crystal', id: 'crystal_start_r', position: { x: 4.8, z: 3.6 }, roomId: 'room_start' },
      { kind: 'torch', id: 'torch_combat_l', position: { x: -6.2, z: 15.5 }, roomId: 'room_combat' },
      { kind: 'torch', id: 'torch_combat_r', position: { x: 6.2, z: 23.5 }, roomId: 'room_combat' },
      { kind: 'puzzle_pedestal', id: 'puzzle_runic_altar', position: { x: 15.5, z: 34.5 }, roomId: 'room_puzzle' },
      { kind: 'rune_pillar', id: 'pillar_treasure_nw', position: { x: -22.5, z: 30.8 }, roomId: 'room_treasure' },
      { kind: 'crystal', id: 'crystal_secret_core', position: { x: -19, z: 18.2 }, roomId: 'room_secret' },
      { kind: 'checkpoint_shrine', id: 'cp_sanctuary', position: { x: -17, z: 48.5 }, roomId: 'room_safe' },
      { kind: 'boss_altar', id: 'altar_boss_placeholder', position: { x: 0, z: 74.5 }, roomId: 'room_boss' },
      { kind: 'exit_portal', id: 'portal_sanctum_exit', position: { x: 0, z: 90.5 }, roomId: 'room_exit' },
    ],
  },
};

export function createInitialDungeonProgress(dungeonId: DungeonId): DungeonProgressSnapshot {
  const def = DUNGEON_DEFINITIONS[dungeonId];
  return {
    dungeonId,
    currentRoomId: def.rooms[0]?.id ?? 'room_start',
    lastCheckpointId: def.rooms[0]?.checkpointId ?? 'cp_start',
    discoveredRoomIds: [def.rooms[0]?.id ?? 'room_start'],
    openedChestIds: [],
    discoveredSecretRoomIds: [],
    unlockedDoorIds: def.doors.filter((d) => !d.startsLocked).map((d) => d.id),
    openDoorIds: [],
    activatedPuzzleIds: [],
    collectedKeys: 0,
    totalGoldCollected: 0,
    completed: false,
    updatedAtIso: new Date().toISOString(),
  };
}

export function loadDungeonProgressLocal(
  dungeonId: DungeonId,
  storage: Pick<Storage, 'getItem'> | null
): DungeonProgressSnapshot {
  const fallback = createInitialDungeonProgress(dungeonId);
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(`${DUNGEON_STORAGE_KEY_PREFIX}${dungeonId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DungeonProgressSnapshot>;
    if (parsed.dungeonId !== dungeonId) return fallback;
    return {
      ...fallback,
      currentRoomId: typeof parsed.currentRoomId === 'string' ? parsed.currentRoomId : fallback.currentRoomId,
      lastCheckpointId: typeof parsed.lastCheckpointId === 'string' ? parsed.lastCheckpointId : fallback.lastCheckpointId,
      discoveredRoomIds: Array.isArray(parsed.discoveredRoomIds) ? parsed.discoveredRoomIds.map(String) : fallback.discoveredRoomIds,
      openedChestIds: Array.isArray(parsed.openedChestIds) ? parsed.openedChestIds.map(String) : [],
      discoveredSecretRoomIds: Array.isArray(parsed.discoveredSecretRoomIds) ? parsed.discoveredSecretRoomIds.map(String) : [],
      unlockedDoorIds: Array.isArray(parsed.unlockedDoorIds) ? parsed.unlockedDoorIds.map(String) : fallback.unlockedDoorIds,
      openDoorIds: Array.isArray(parsed.openDoorIds) ? parsed.openDoorIds.map(String) : [],
      activatedPuzzleIds: Array.isArray(parsed.activatedPuzzleIds) ? parsed.activatedPuzzleIds.map(String) : [],
      collectedKeys: Math.max(0, Math.min(16, Math.round(Number(parsed.collectedKeys ?? 0)))),
      totalGoldCollected: Math.max(0, Math.round(Number(parsed.totalGoldCollected ?? 0))),
      completed: Boolean(parsed.completed),
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : fallback.updatedAtIso,
    };
  } catch {
    return fallback;
  }
}

export function saveDungeonProgressLocal(
  snapshot: DungeonProgressSnapshot,
  storage: Pick<Storage, 'setItem'> | null
): void {
  if (!storage) return;
  try {
    storage.setItem(`${DUNGEON_STORAGE_KEY_PREFIX}${snapshot.dungeonId}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function isPointInRect(x: number, z: number, rect: Rect2D, margin = 0): boolean {
  return (
    x >= rect.minX + margin &&
    x <= rect.maxX - margin &&
    z >= rect.minZ + margin &&
    z <= rect.maxZ - margin
  );
}

export function findRoomAtPosition(
  def: DungeonDefinition,
  x: number,
  z: number
): DungeonRoomSpec | null {
  for (const room of def.rooms) {
    if (isPointInRect(x, z, room.bounds, 0)) {
      return room;
    }
  }
  return null;
}

export function isPositionWalkable(
  def: DungeonDefinition,
  progress: DungeonProgressSnapshot,
  x: number,
  z: number,
  playerRadius = 0.42
): boolean {
  // 1. Check center + 8-point circular perimeter across the union of unlocked Rooms & Corridors.
  // Checking the union avoids artificial invisible barriers across Room<->Corridor seams.
  const isPointOnWalkableFloor = (px: number, pz: number): boolean => {
    for (const room of def.rooms) {
      if (room.secretRoom && !progress.discoveredSecretRoomIds.includes(room.id)) {
        continue;
      }
      if (isPointInRect(px, pz, room.bounds, 0)) {
        return true;
      }
    }
    for (const corr of def.corridors) {
      if (isPointInRect(px, pz, corr.bounds, 0)) {
        return true;
      }
    }
    return false;
  };

  const diag = playerRadius * 0.7071;
  const sampleOffsets: Array<[number, number]> = [
    [0, 0],
    [playerRadius, 0],
    [-playerRadius, 0],
    [0, playerRadius],
    [0, -playerRadius],
    [diag, diag],
    [-diag, diag],
    [diag, -diag],
    [-diag, -diag],
  ];

  for (const [ox, oz] of sampleOffsets) {
    if (!isPointOnWalkableFloor(x + ox, z + oz)) {
      return false;
    }
  }

  // 2. Closed doors act as solid barriers across corridor throats
  for (const door of def.doors) {
    if (progress.openDoorIds.includes(door.id)) continue;
    const halfThickness = 0.45 + playerRadius;
    const halfWidth = door.width * 0.5;
    if (door.orientation === 'z_pass') {
      if (
        Math.abs(z - door.position.z) < halfThickness &&
        Math.abs(x - door.position.x) <= halfWidth
      ) {
        return false;
      }
    } else {
      if (
        Math.abs(x - door.position.x) < halfThickness &&
        Math.abs(z - door.position.z) <= halfWidth
      ) {
        return false;
      }
    }
  }

  // 3. Unrevealed secret walls block passage cleanly
  for (const wall of def.secretWalls) {
    if (progress.discoveredSecretRoomIds.includes(wall.secretRoomId)) continue;
    const halfThickness = 0.55 + playerRadius;
    const halfWidth = wall.width * 0.5;
    if (wall.orientation === 'z_pass') {
      if (
        Math.abs(z - wall.position.z) < halfThickness &&
        Math.abs(x - wall.position.x) <= halfWidth
      ) {
        return false;
      }
    } else {
      if (
        Math.abs(x - wall.position.x) < halfThickness &&
        Math.abs(z - wall.position.z) <= halfWidth
      ) {
        return false;
      }
    }
  }

  return true;
}

export function resolveDungeonMovement(
  def: DungeonDefinition,
  progress: DungeonProgressSnapshot,
  prevX: number,
  prevZ: number,
  targetX: number,
  targetZ: number,
  playerRadius = 0.42
): { x: number; z: number } {
  if (isPositionWalkable(def, progress, targetX, targetZ, playerRadius)) {
    return { x: targetX, z: targetZ };
  }

  // Axis-independent sliding so hugging walls feels crisp on Android D-Pad & WASD
  const canSlideX = isPositionWalkable(def, progress, targetX, prevZ, playerRadius);
  const canSlideZ = isPositionWalkable(def, progress, prevX, targetZ, playerRadius);

  if (canSlideX && !canSlideZ) return { x: targetX, z: prevZ };
  if (canSlideZ && !canSlideX) return { x: prevX, z: targetZ };
  if (canSlideX && canSlideZ) {
    return Math.abs(targetX - prevX) >= Math.abs(targetZ - prevZ)
      ? { x: targetX, z: prevZ }
      : { x: prevX, z: targetZ };
  }

  return { x: prevX, z: prevZ };
}

export function attemptOpenOrUnlockDoor(
  door: DungeonDoorSpec,
  progress: DungeonProgressSnapshot
): {
  changed: boolean;
  unlocked: boolean;
  opened: boolean;
  banner: string;
  nextProgress: DungeonProgressSnapshot;
} {
  const isUnlocked = !door.startsLocked || progress.unlockedDoorIds.includes(door.id);
  const isOpen = progress.openDoorIds.includes(door.id);

  if (!isUnlocked) {
    if (door.unlockedByPuzzleId && !progress.activatedPuzzleIds.includes(door.unlockedByPuzzleId)) {
      return {
        changed: false,
        unlocked: false,
        opened: false,
        banner: `${door.name} is sealed — activate the Runic Glyph Pedestal in the Trial Room.`,
        nextProgress: progress,
      };
    }

    if (door.requiresKey) {
      if (progress.collectedKeys <= 0) {
        return {
          changed: false,
          unlocked: false,
          opened: false,
          banner: `${door.name} is locked — requires 1 Dungeon Key.`,
          nextProgress: progress,
        };
      }

      const nextProgress: DungeonProgressSnapshot = {
        ...progress,
        collectedKeys: progress.collectedKeys - 1,
        unlockedDoorIds: [...progress.unlockedDoorIds, door.id],
        openDoorIds: [...progress.openDoorIds, door.id],
        updatedAtIso: new Date().toISOString(),
      };
      return {
        changed: true,
        unlocked: true,
        opened: true,
        banner: `Used 1 Key to unlock & open ${door.name}!`,
        nextProgress,
      };
    }
  }

  const nextOpenIds = isOpen
    ? progress.openDoorIds.filter((id) => id !== door.id)
    : [...progress.openDoorIds, door.id];

  return {
    changed: true,
    unlocked: true,
    opened: !isOpen,
    banner: isOpen ? `Closed ${door.name}` : `Opened ${door.name}`,
    nextProgress: {
      ...progress,
      openDoorIds: nextOpenIds,
      updatedAtIso: new Date().toISOString(),
    },
  };
}

export function claimTreasureChestReward(
  chest: DungeonChestSpec,
  progress: DungeonProgressSnapshot
): {
  claimedNow: boolean;
  banner: string;
  nextProgress: DungeonProgressSnapshot;
} {
  if (progress.openedChestIds.includes(chest.id)) {
    return {
      claimedNow: false,
      banner: `${chest.name} has already been looted.`,
      nextProgress: progress,
    };
  }

  const nextProgress: DungeonProgressSnapshot = {
    ...progress,
    openedChestIds: [...progress.openedChestIds, chest.id],
    collectedKeys: Math.min(16, progress.collectedKeys + (chest.grantsKey ? 1 : 0)),
    totalGoldCollected: progress.totalGoldCollected + chest.goldReward,
    updatedAtIso: new Date().toISOString(),
  };

  return {
    claimedNow: true,
    banner: `Opened ${chest.tier} Chest (${chest.name}): +${chest.goldReward} Gold${
      chest.grantsKey ? ' + 1 Dungeon Key' : ''
    }`,
    nextProgress,
  };
}

export function revealSecretRoomWall(
  wall: DungeonSecretWallSpec,
  progress: DungeonProgressSnapshot
): {
  revealedNow: boolean;
  banner: string;
  nextProgress: DungeonProgressSnapshot;
} {
  if (progress.discoveredSecretRoomIds.includes(wall.secretRoomId)) {
    return {
      revealedNow: false,
      banner: 'Secret passage is already open.',
      nextProgress: progress,
    };
  }

  const nextRoomIds = progress.discoveredRoomIds.includes(wall.secretRoomId)
    ? progress.discoveredRoomIds
    : [...progress.discoveredRoomIds, wall.secretRoomId];

  const nextProgress: DungeonProgressSnapshot = {
    ...progress,
    discoveredSecretRoomIds: [...progress.discoveredSecretRoomIds, wall.secretRoomId],
    discoveredRoomIds: nextRoomIds,
    updatedAtIso: new Date().toISOString(),
  };

  return {
    revealedNow: true,
    banner: `Secret Room Discovered! Concealed stone passage slid open.`,
    nextProgress,
  };
}

export function activatePuzzlePedestal(
  def: DungeonDefinition,
  puzzleId: string,
  progress: DungeonProgressSnapshot
): {
  activatedNow: boolean;
  banner: string;
  nextProgress: DungeonProgressSnapshot;
} {
  if (progress.activatedPuzzleIds.includes(puzzleId)) {
    return {
      activatedNow: false,
      banner: 'Runic Glyph Pedestal is already attuned.',
      nextProgress: progress,
    };
  }

  const newlyUnlockedDoors = def.doors
    .filter((d) => d.unlockedByPuzzleId === puzzleId && !progress.unlockedDoorIds.includes(d.id))
    .map((d) => d.id);

  const nextProgress: DungeonProgressSnapshot = {
    ...progress,
    activatedPuzzleIds: [...progress.activatedPuzzleIds, puzzleId],
    unlockedDoorIds: [...progress.unlockedDoorIds, ...newlyUnlockedDoors],
    openDoorIds: Array.from(new Set([...progress.openDoorIds, ...newlyUnlockedDoors])),
    updatedAtIso: new Date().toISOString(),
  };

  return {
    activatedNow: true,
    banner: 'Runic Seal broken! The Rune-Sealed Door to the central hub has opened.',
    nextProgress,
  };
}

export function evaluateTrapCyclePhase(
  trap: DungeonTrapSpec,
  elapsedSec: number
): 'Armed' | 'Telegraphing' | 'Active' | 'Cooldown' {
  if (trap.trapType === 'MovingPlatform') return 'Active';
  const totalCycle = trap.cooldownSeconds + trap.telegraphSeconds + trap.activeSeconds;
  if (totalCycle <= 0) return 'Active';
  const t = elapsedSec % totalCycle;
  if (t < trap.cooldownSeconds * 0.5) return 'Armed';
  if (t < trap.cooldownSeconds * 0.5 + trap.telegraphSeconds) return 'Telegraphing';
  if (t < trap.cooldownSeconds * 0.5 + trap.telegraphSeconds + trap.activeSeconds) return 'Active';
  return 'Cooldown';
}

export function applyTrapDamageToPlayer(
  trap: DungeonTrapSpec,
  currentHp: number,
  maxHp: number,
  playerDefense: number
): { currentHp: number; mitigatedDamage: number; isDead: boolean } {
  if (trap.rawDamage <= 0) {
    return { currentHp, mitigatedDamage: 0, isDead: currentHp <= 0 };
  }
  return applyHealthDamage(currentHp, maxHp, trap.rawDamage, playerDefense);
}

export function findNearestInteractable(
  def: DungeonDefinition,
  progress: DungeonProgressSnapshot,
  playerX: number,
  playerZ: number,
  maxDistance = 3.25
): WorldInteractableCandidate | null {
  let best: WorldInteractableCandidate | null = null;

  const consider = (cand: WorldInteractableCandidate) => {
    if (cand.distance <= maxDistance && (!best || cand.distance < best.distance)) {
      best = cand;
    }
  };

  for (const door of def.doors) {
    const dist = Math.hypot(playerX - door.position.x, playerZ - door.position.z);
    const isUnlocked = !door.startsLocked || progress.unlockedDoorIds.includes(door.id);
    const isOpen = progress.openDoorIds.includes(door.id);
    const prompt = !isUnlocked
      ? door.requiresKey
        ? `Unlock ${door.name} (Key) [E]`
        : `Sealed — Puzzle Required [E]`
      : isOpen
      ? `Close ${door.name} [E]`
      : `Open ${door.name} [E]`;
    consider({
      kind: 'door',
      id: door.id,
      label: door.name,
      prompt,
      distance: dist,
      position: door.position,
    });
  }

  for (const chest of def.chests) {
    if (progress.openedChestIds.includes(chest.id)) continue;
    const dist = Math.hypot(playerX - chest.position.x, playerZ - chest.position.z);
    consider({
      kind: 'chest',
      id: chest.id,
      label: chest.name,
      prompt: `Open ${chest.tier} Chest [E]`,
      distance: dist,
      position: chest.position,
    });
  }

  for (const wall of def.secretWalls) {
    if (progress.discoveredSecretRoomIds.includes(wall.secretRoomId)) continue;
    const dist = Math.hypot(playerX - wall.position.x, playerZ - wall.position.z);
    consider({
      kind: 'secret_wall',
      id: wall.id,
      label: wall.name,
      prompt: `Inspect Cracked Rune Wall [E]`,
      distance: dist,
      position: wall.position,
    });
  }

  for (const prop of def.props) {
    const dist = Math.hypot(playerX - prop.position.x, playerZ - prop.position.z);
    if (prop.kind === 'checkpoint_shrine') {
      consider({
        kind: 'checkpoint',
        id: prop.id,
        label: 'Sanctuary Checkpoint',
        prompt: 'Activate Checkpoint & Heal [E]',
        distance: dist,
        position: prop.position,
      });
    } else if (prop.kind === 'puzzle_pedestal' && !progress.activatedPuzzleIds.includes(prop.id)) {
      consider({
        kind: 'puzzle_pedestal',
        id: prop.id,
        label: 'Runic Glyph Pedestal',
        prompt: 'Attune Runic Seal [E]',
        distance: dist,
        position: prop.position,
      });
    } else if (prop.kind === 'exit_portal') {
      consider({
        kind: 'exit_portal',
        id: prop.id,
        label: 'Moonlit Exit Portal',
        prompt: progress.completed ? 'Dungeon Completed [E]' : 'Complete Dungeon Exploration [E]',
        distance: dist,
        position: prop.position,
      });
    }
  }

  return best;
}

export function getCheckpointCoordinates(
  def: DungeonDefinition,
  checkpointId: string
): { x: number; z: number } {
  for (const room of def.rooms) {
    if (room.checkpointId === checkpointId && room.checkpointPos) {
      return room.checkpointPos;
    }
  }
  return { x: def.spawnPosition.x, z: def.spawnPosition.z };
}

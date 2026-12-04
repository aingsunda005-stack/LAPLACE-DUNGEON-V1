import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE5_CORE_SCRIPT_GUIDS } from './unityStage5WorldCoreRoomsScripts';
import { STAGE5_INTERACT_ENV_SCRIPT_GUIDS } from './unityStage5WorldInteractEnvSaveScripts';

export const STAGE5_ASSET_GUIDS = {
  DungeonScene: '5a600000000000000000000000000001',
  DungeonDataCrimsonCrypt: '5a600000000000000000000000000002',
  DungeonDataSunkenSanctum: '5a600000000000000000000000000003',
  TreasureRewardLegendaryRelic: '5a600000000000000000000000000004',

  MatStoneWall: '5a600000000000000000000000000010',
  MatAncientStone: '5a600000000000000000000000000011',
  MatDungeonFloor: '5a600000000000000000000000000012',
  MatWoodenDoor: '5a600000000000000000000000000013',
  MatMetalGate: '5a600000000000000000000000000014',
  MatMossyStone: '5a600000000000000000000000000015',
  MatCrystal: '5a600000000000000000000000000016',
  MatTreasureGold: '5a600000000000000000000000000017',
  MatAncientRune: '5a600000000000000000000000000018',
  MatLavaSurface: '5a600000000000000000000000000019',

  AnimDungeonDoor: '5a600000000000000000000000000020',
  AnimTreasureChest: '5a600000000000000000000000000021',
  AnimHiddenDoor: '5a600000000000000000000000000022',

  PrefabRoomStarting: '5a600000000000000000000000000030',
  PrefabRoomCombat: '5a600000000000000000000000000031',
  PrefabRoomPuzzle: '5a600000000000000000000000000032',
  PrefabRoomTreasure: '5a600000000000000000000000000033',
  PrefabRoomBossPlaceholder: '5a600000000000000000000000000034',
  PrefabRoomSecret: '5a600000000000000000000000000035',
  PrefabRoomSafe: '5a600000000000000000000000000036',
  PrefabRoomExit: '5a600000000000000000000000000037',

  PrefabCorridorStraight: '5a600000000000000000000000000040',
  PrefabCorridorCorner: '5a600000000000000000000000000041',
  PrefabCorridorTJunction: '5a600000000000000000000000000042',
  PrefabCorridorCross: '5a600000000000000000000000000043',

  PrefabDoorWooden: '5a600000000000000000000000000050',
  PrefabDoorStone: '5a600000000000000000000000000051',
  PrefabDoorAncient: '5a600000000000000000000000000052',
  PrefabDoorHiddenSecret: '5a600000000000000000000000000053',

  PrefabChestCommon: '5a600000000000000000000000000060',
  PrefabChestRare: '5a600000000000000000000000000061',
  PrefabChestEpic: '5a600000000000000000000000000062',
  PrefabChestLegendary: '5a600000000000000000000000000063',

  PrefabTrapSpike: '5a600000000000000000000000000070',
  PrefabTrapFire: '5a600000000000000000000000000071',
  PrefabTrapPoisonGas: '5a600000000000000000000000000072',
  PrefabDungeonLightingRig: '5a600000000000000000000000000073',
} as const;

function buildUrpDungeonMaterial(
  name: string,
  baseR: number,
  baseG: number,
  baseB: number,
  smoothness: number,
  metallic: number,
  emitR = 0,
  emitG = 0,
  emitB = 0
): string {
  const hasEmission = emitR > 0 || emitG > 0 || emitB > 0;
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!21 &2100000
Material:
  serializedVersion: 8
  m_ObjectHideFlags: 0
  m_Name: ${name}
  m_Shader: {fileID: 4800000, guid: 933532a4fcc9baf4fa0491de14d08ed7, type: 3}
  m_ValidKeywords: ${hasEmission ? '[_EMISSION]' : '[]'}
  m_LightmapFlags: 4
  m_EnableInstancingVariants: 1
  m_DoubleSidedGI: 0
  m_SavedProperties:
    serializedVersion: 3
    m_Floats:
    - _Metallic: ${metallic}
    - _Smoothness: ${smoothness}
    - _Surface: 0
    m_Colors:
    - _BaseColor: {r: ${baseR}, g: ${baseG}, b: ${baseB}, a: 1}
    - _EmissionColor: {r: ${emitR}, g: ${emitG}, b: ${emitB}, a: 1}
`;
}

function buildAnimatorController(name: string, paramName: string, paramType: 1 | 4 | 9): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_Name: ${name}
  serializedVersion: 5
  m_AnimatorParameters:
  - m_Name: ${paramName}
    m_Type: ${paramType}
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  m_AnimatorLayers:
  - serializedVersion: 5
    m_Name: Base Layer
    m_StateMachine: {fileID: 110700000}
    m_Mask: {fileID: 0}
    m_Motions: []
    m_Behaviours: []
    m_BlendingMode: 0
    m_SyncedLayerIndex: -1
    m_DefaultWeight: 0
    m_IKPass: 0
    m_SyncedLayerAffectsTiming: 0
    m_Controller: {fileID: 9100000}
--- !u!1107 &110700000
AnimatorStateMachine:
  serializedVersion: 6
  m_ObjectHideFlags: 1
  m_Name: Base Layer
  m_ChildStates: []
  m_ChildStateMachines: []
  m_AnyStateTransitions: []
  m_EntryTransitions: []
  m_StateMachineTransitions: {}
  m_StateMachineBehaviours: []
  m_AnyStatePosition: {x: 50, y: 20, z: 0}
  m_EntryPosition: {x: 50, y: 120, z: 0}
  m_ExitPosition: {x: 800, y: 120, z: 0}
  m_ParentStateMachinePosition: {x: 800, y: 20, z: 0}
`;
}

function buildRoomPrefab(
  name: string,
  roomId: string,
  displayName: string,
  roomTypeEnum: number,
  lightingPresetEnum: number,
  checkpointId: string,
  boxSizeX: number,
  boxSizeZ: number
): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 11400001}
  - component: {fileID: 65000001}
  - component: {fileID: 20500001}
  m_Layer: 0
  m_Name: ${name}
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!65 &65000001
BoxCollider:
  m_GameObject: {fileID: 100000}
  m_IsTrigger: 1
  m_Size: {x: ${boxSizeX}, y: 4, z: ${boxSizeZ}}
  m_Center: {x: 0, y: 2, z: 0}
--- !u!205 &20500001
LODGroup:
  m_GameObject: {fileID: 100000}
  m_FadeMode: 1
  m_LODs:
  - screenRelativeTransitionHeight: 0.4
    renderers: []
  - screenRelativeTransitionHeight: 0.1
    renderers: []
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.RoomController}, type: 3}
  roomId: ${roomId}
  roomDisplayName: ${displayName}
  roomType: ${roomTypeEnum}
  lightingPreset: ${lightingPresetEnum}
  checkpointId: ${checkpointId}
`;
}

function buildCorridorPrefab(name: string, shapeEnum: number, clearWidth: number): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 11400001}
  - component: {fileID: 20500001}
  m_Layer: 0
  m_Name: ${name}
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!205 &20500001
LODGroup:
  m_GameObject: {fileID: 100000}
  m_FadeMode: 1
  m_LODs:
  - screenRelativeTransitionHeight: 0.35
    renderers: []
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.CorridorController}, type: 3}
  corridorId: ${name.toLowerCase()}
  shapeType: ${shapeEnum}
  clearWidthMeters: ${clearWidth}
`;
}

function buildDoorPrefab(name: string, doorTypeEnum: number, startsLocked: 0 | 1, requiresKey: 0 | 1): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 65000001}
  - component: {fileID: 11400001}
  - component: {fileID: 11400002}
  m_Layer: 0
  m_Name: ${name}
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
--- !u!65 &65000001
BoxCollider:
  m_GameObject: {fileID: 100000}
  m_IsTrigger: 0
  m_Size: {x: 2.6, y: 3.2, z: 0.4}
  m_Center: {x: 0, y: 1.6, z: 0}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.DoorController}, type: 3}
  doorId: ${name.toLowerCase()}
  doorType: ${doorTypeEnum}
  startsLocked: ${startsLocked}
  requiresKey: ${requiresKey}
  blockingCollider: {fileID: 65000001}
--- !u!114 &11400002
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.DoorInteraction}, type: 3}
  doorController: {fileID: 11400001}
  interactDistance: 3.2
`;
}

function buildChestPrefab(name: string, tierEnum: number, grantsKey: 0 | 1): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 65000001}
  - component: {fileID: 11400001}
  m_Layer: 0
  m_Name: ${name}
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
--- !u!65 &65000001
BoxCollider:
  m_GameObject: {fileID: 100000}
  m_IsTrigger: 0
  m_Size: {x: 1.4, y: 1.0, z: 1.0}
  m_Center: {x: 0, y: 0.5, z: 0}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.TreasureChest}, type: 3}
  chestId: ${name.toLowerCase()}
  tier: ${tierEnum}
  grantsDungeonKey: ${grantsKey}
  interactDistance: 2.8
`;
}

function buildTrapPrefab(name: string, trapTypeEnum: number, rawDamage: number): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 65000001}
  - component: {fileID: 11400001}
  - component: {fileID: 11400002}
  - component: {fileID: 11400003}
  m_Layer: 0
  m_Name: ${name}
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
--- !u!65 &65000001
BoxCollider:
  m_GameObject: {fileID: 100000}
  m_IsTrigger: 1
  m_Size: {x: 2.4, y: 1.8, z: 2.4}
  m_Center: {x: 0, y: 0.9, z: 0}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.TrapDamage}, type: 3}
  rawDamage: ${rawDamage}
  hitCooldownSeconds: 1.0
--- !u!114 &11400002
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.TrapController}, type: 3}
  trapId: ${name.toLowerCase()}
  trapType: ${trapTypeEnum}
  cyclicInterval: 1
  telegraphSeconds: 0.5
  activeSeconds: 1.4
  cooldownSeconds: 2.4
  trapDamage: {fileID: 11400001}
--- !u!114 &11400003
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.TrapTrigger}, type: 3}
  trapController: {fileID: 11400002}
`;
}

export const UNITY_STAGE5_WORLD_ASSETS: UnityFileRecord[] = [
  // =========================================================================
  // SCRIPTABLE OBJECT DATA ASSETS
  // =========================================================================
  {
    path: 'Assets/World/Data/DungeonData_CrimsonCrypt.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.DungeonDataCrimsonCrypt,
    summary: 'DungeonData ScriptableObject for Crimson Stone Crypt (Ancient Stone theme, torch ember haze).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: DungeonData_CrimsonCrypt
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.DungeonData}, type: 3}
  dungeonId: crimson_crypt
  dungeonName: Crimson Stone Crypt
  description: Ancient obsidian crypt illuminated by flickering wall braziers, sealed vault doors, and hidden rune alcoves.
  themeType: 0
  startingRoomId: room_start
  defaultCheckpointId: cp_start
  explorationRadius: 11
  ambientLightColor: {r: 0.11, g: 0.13, b: 0.21, a: 1}
  fogColor: {r: 0.04, g: 0.05, b: 0.09, a: 1}
  fogDensity: 0.028
  torchLightColor: {r: 1, g: 0.62, b: 0.24, a: 1}
  torchBaseIntensity: 2.6
`,
  },
  {
    path: 'Assets/World/Data/DungeonData_SunkenSanctum.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.DungeonDataSunkenSanctum,
    summary: 'DungeonData ScriptableObject for Sunken Crystal Sanctum (Mossy stone + luminous cyan crystals).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: DungeonData_SunkenSanctum
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.DungeonData}, type: 3}
  dungeonId: sunken_sanctum
  dungeonName: Sunken Crystal Sanctum
  description: Flooded ancient temple overrun by mossy masonry, arcane crystals, dart corridors, and a magma-lit Boss antechamber.
  themeType: 1
  startingRoomId: room_start
  defaultCheckpointId: cp_start
  explorationRadius: 12
  ambientLightColor: {r: 0.08, g: 0.15, b: 0.22, a: 1}
  fogColor: {r: 0.03, g: 0.07, b: 0.11, a: 1}
  fogDensity: 0.024
  torchLightColor: {r: 0.35, g: 0.85, b: 1, a: 1}
  torchBaseIntensity: 2.4
`,
  },
  {
    path: 'Assets/World/Data/TreasureReward_LegendaryRelic.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.TreasureRewardLegendaryRelic,
    summary: 'TreasureReward payload emitted by Legendary vaults ready for Stage 6 Inventory integration.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: TreasureReward_LegendaryRelic
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.TreasureReward}, type: 3}
  goldAmount: 1500
  bonusExp: 800
  rewardTokenId: relic_sovereign_seal
  keyCount: 1
`,
  },

  // =========================================================================
  // 10 URP MATERIALS (GPU Instancing Enabled)
  // =========================================================================
  {
    path: 'Assets/World/Materials/Mat_Dungeon_StoneWall.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatStoneWall,
    summary: 'URP Stone Wall Material with GPU Instancing enabled for Android corridors and rooms.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_StoneWall', 0.24, 0.25, 0.29, 0.22, 0.05),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_AncientStone.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatAncientStone,
    summary: 'URP Ancient Carved Stone Material for pillars, archways, and shrines.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_AncientStone', 0.18, 0.19, 0.23, 0.28, 0.12),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_Floor.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatDungeonFloor,
    summary: 'URP Flagstone Dungeon Floor Material calibrated for low specular glare.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_Floor', 0.14, 0.15, 0.18, 0.3, 0.08),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_WoodenDoor.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatWoodenDoor,
    summary: 'URP Reinforced Oak Door Material.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_WoodenDoor', 0.36, 0.22, 0.13, 0.25, 0.05),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_MetalGate.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatMetalGate,
    summary: 'URP Forged Iron Gate Material.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_MetalGate', 0.34, 0.37, 0.42, 0.65, 0.85),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_MossyStone.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatMossyStone,
    summary: 'URP Damp Mossy Masonry Material for Sunken Sanctum.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_MossyStone', 0.17, 0.27, 0.2, 0.2, 0.04),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_Crystal.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatCrystal,
    summary: 'URP Translucent-Feel Emissive Crystal Material.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_Crystal', 0.22, 0.78, 0.96, 0.88, 0.2, 0.18, 0.72, 1.0),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_TreasureGold.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatTreasureGold,
    summary: 'URP Burnished Gold Material for chests, coins, and Treasure Room trim.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_TreasureGold', 0.92, 0.72, 0.22, 0.82, 0.9, 0.35, 0.24, 0.04),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_AncientRune.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatAncientRune,
    summary: 'URP Glowing Ancient Rune Stone Material marking Secret Walls & Checkpoints.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_AncientRune', 0.45, 0.28, 0.85, 0.55, 0.35, 0.52, 0.28, 0.98),
  },
  {
    path: 'Assets/World/Materials/Mat_Dungeon_LavaSurface.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.MatLavaSurface,
    summary: 'URP Molten Lava Surface Material for Fire Trap & Boss Chamber basins.',
    content: buildUrpDungeonMaterial('Mat_Dungeon_LavaSurface', 0.96, 0.28, 0.06, 0.35, 0.0, 1.4, 0.36, 0.04),
  },

  // =========================================================================
  // ANIMATOR CONTROLLERS
  // =========================================================================
  {
    path: 'Assets/World/Animations/DungeonDoorAnimator.controller',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.AnimDungeonDoor,
    summary: 'AnimatorController for DungeonDoor (IsOpen bool + Unlock trigger).',
    content: buildAnimatorController('DungeonDoorAnimator', 'IsOpen', 4),
  },
  {
    path: 'Assets/World/Animations/TreasureChestAnimator.controller',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.AnimTreasureChest,
    summary: 'AnimatorController for TreasureChest lid reveal animation (Opened bool).',
    content: buildAnimatorController('TreasureChestAnimator', 'Opened', 4),
  },
  {
    path: 'Assets/World/Animations/HiddenDoorAnimator.controller',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.AnimHiddenDoor,
    summary: 'AnimatorController for sliding Secret Room stone wall (Revealed bool).',
    content: buildAnimatorController('HiddenDoorAnimator', 'Revealed', 4),
  },

  // =========================================================================
  // MODULAR PREFABS (ROOMS, CORRIDORS, DOORS, CHESTS, TRAPS, LIGHTING)
  // =========================================================================
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Starting.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomStarting,
    summary: 'Modular Starting Room prefab with BoxCollider trigger, LODGroup, and RoomController.',
    content: buildRoomPrefab('Room_Starting', 'room_start', 'Hall of Awakening', 0, 0, 'cp_start', 12, 12),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Combat.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomCombat,
    summary: 'Modular Combat Room prefab with wide tactical floor and RoomTrigger.',
    content: buildRoomPrefab('Room_Combat', 'room_combat', 'Shattered Garrison', 1, 0, '', 14, 14),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Puzzle.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomPuzzle,
    summary: 'Modular Puzzle Room prefab with rune pressure plates and checkpoint support.',
    content: buildRoomPrefab('Room_Puzzle', 'room_puzzle', 'Runic Glyph Trial', 2, 0, '', 14, 12),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Treasure.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomTreasure,
    summary: 'Modular Treasure Vault Room prefab with TreasureGold lighting preset.',
    content: buildRoomPrefab('Room_Treasure', 'room_treasure', 'Gilded Reliquary', 3, 1, '', 12, 12),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_BossPlaceholder.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomBossPlaceholder,
    summary: 'Boss Room Placeholder prefab prepared for future Stage Boss encounters.',
    content: buildRoomPrefab('Room_BossPlaceholder', 'room_boss', 'Obsidian Throne Antechamber', 4, 2, '', 18, 18),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Secret.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomSecret,
    summary: 'Hidden Secret Room prefab sealed behind HiddenDoorController.',
    content: buildRoomPrefab('Room_Secret', 'room_secret', 'Forgotten Arcane Alcove', 5, 4, '', 10, 10),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Safe.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomSafe,
    summary: 'Safe Sanctuary Room prefab with Checkpoint anchor and restorative ambience.',
    content: buildRoomPrefab('Room_Safe', 'room_safe', 'Sanctuary Brazier', 6, 5, 'cp_sanctuary', 10, 10),
  },
  {
    path: 'Assets/World/Prefabs/Rooms/Room_Exit.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabRoomExit,
    summary: 'Exit Room prefab housing Dungeon Exit portal and completion trigger.',
    content: buildRoomPrefab('Room_Exit', 'room_exit', 'Moonlit Ascent Gate', 7, 6, '', 12, 12),
  },
  {
    path: 'Assets/World/Prefabs/Corridors/Corridor_Straight.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabCorridorStraight,
    summary: 'Modular Straight Corridor prefab (4m clear width) with LODGroup.',
    content: buildCorridorPrefab('Corridor_Straight', 0, 4.0),
  },
  {
    path: 'Assets/World/Prefabs/Corridors/Corridor_Corner.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabCorridorCorner,
    summary: 'Modular 90-degree Corner Corridor prefab.',
    content: buildCorridorPrefab('Corridor_Corner', 1, 4.0),
  },
  {
    path: 'Assets/World/Prefabs/Corridors/Corridor_TJunction.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabCorridorTJunction,
    summary: 'Modular T-Junction Corridor prefab.',
    content: buildCorridorPrefab('Corridor_TJunction', 2, 4.2),
  },
  {
    path: 'Assets/World/Prefabs/Corridors/Corridor_Cross.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabCorridorCross,
    summary: 'Modular 4-way Cross Junction Corridor prefab.',
    content: buildCorridorPrefab('Corridor_Cross', 3, 4.5),
  },
  {
    path: 'Assets/World/Prefabs/Doors/Door_Wooden.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabDoorWooden,
    summary: 'Interactive Wooden Dungeon Door prefab.',
    content: buildDoorPrefab('Door_Wooden', 0, 0, 0),
  },
  {
    path: 'Assets/World/Prefabs/Doors/Door_Stone.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabDoorStone,
    summary: 'Heavy Sliding Stone Door prefab.',
    content: buildDoorPrefab('Door_Stone', 1, 0, 0),
  },
  {
    path: 'Assets/World/Prefabs/Doors/Door_Ancient.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabDoorAncient,
    summary: 'Key-locked Ancient Vault Door prefab.',
    content: buildDoorPrefab('Door_Ancient', 4, 1, 1),
  },
  {
    path: 'Assets/World/Prefabs/Doors/Door_HiddenSecret.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabDoorHiddenSecret,
    summary: 'False-wall Secret Door prefab powered by HiddenDoorController.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 65000001}
  - component: {fileID: 11400001}
  m_Layer: 0
  m_Name: Door_HiddenSecret
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
--- !u!65 &65000001
BoxCollider:
  m_GameObject: {fileID: 100000}
  m_IsTrigger: 0
  m_Size: {x: 3.2, y: 3.6, z: 0.5}
  m_Center: {x: 0, y: 1.8, z: 0}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.HiddenDoorController}, type: 3}
  secretRoomId: room_secret
  secretWallCollider: {fileID: 65000001}
  interactDistance: 3.2
`,
  },
  {
    path: 'Assets/World/Prefabs/Treasure/Chest_Common.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabChestCommon,
    summary: 'Common Oak Treasure Chest prefab granting a Dungeon Key.',
    content: buildChestPrefab('Chest_Common', 0, 1),
  },
  {
    path: 'Assets/World/Prefabs/Treasure/Chest_Rare.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabChestRare,
    summary: 'Rare Silver-Banded Chest prefab.',
    content: buildChestPrefab('Chest_Rare', 1, 0),
  },
  {
    path: 'Assets/World/Prefabs/Treasure/Chest_Epic.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabChestEpic,
    summary: 'Epic Violet-Runed Chest prefab.',
    content: buildChestPrefab('Chest_Epic', 2, 0),
  },
  {
    path: 'Assets/World/Prefabs/Treasure/Chest_Legendary.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabChestLegendary,
    summary: 'Legendary Gilded Vault Chest prefab.',
    content: buildChestPrefab('Chest_Legendary', 3, 0),
  },
  {
    path: 'Assets/World/Prefabs/Traps/Trap_Spike.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabTrapSpike,
    summary: 'Floor Spike Trap prefab wired to Stage 4 HealthSystem.',
    content: buildTrapPrefab('Trap_Spike', 0, 140),
  },
  {
    path: 'Assets/World/Prefabs/Traps/Trap_Fire.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabTrapFire,
    summary: 'Flame Brazier Jet Trap prefab.',
    content: buildTrapPrefab('Trap_Fire', 4, 165),
  },
  {
    path: 'Assets/World/Prefabs/Traps/Trap_PoisonGas.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabTrapPoisonGas,
    summary: 'Toxic Spores Vent Trap prefab.',
    content: buildTrapPrefab('Trap_PoisonGas', 5, 95),
  },
  {
    path: 'Assets/World/Prefabs/DungeonLightingRig.prefab',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.PrefabDungeonLightingRig,
    summary: 'Combined DungeonLighting, DungeonFog, and DungeonEnvironment atmosphere prefab.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 11400001}
  - component: {fileID: 11400002}
  - component: {fileID: 11400003}
  m_Layer: 0
  m_Name: DungeonLightingRig
  m_IsActive: 1
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonLighting}, type: 3}
--- !u!114 &11400002
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonFog}, type: 3}
--- !u!114 &11400003
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonEnvironment}, type: 3}
  dungeonLighting: {fileID: 11400001}
  dungeonFog: {fileID: 11400002}
`,
  },

  // =========================================================================
  // STAGE 5 SCENE: Assets/Scenes/Dungeon/DungeonScene.unity (Build Index 4)
  // =========================================================================
  {
    path: 'Assets/Scenes/Dungeon/DungeonScene.unity',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE5_ASSET_GUIDS.DungeonScene,
    summary: 'Playable Fantasy Dungeon 3D URP scene (Build Index 4) wiring WorldManager, DungeonManager, RoomManager, MiniMap, Environment, and SaveSystem.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!29 &1
OcclusionCullingSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_SceneGUID: ${STAGE5_ASSET_GUIDS.DungeonScene}
--- !u!104 &2
RenderSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 9
  m_Fog: 1
  m_FogColor: {r: 0.04, g: 0.05, b: 0.09, a: 1}
  m_FogMode: 3
  m_FogDensity: 0.028
  m_AmbientMode: 3
  m_AmbientSkyColor: {r: 0.11, g: 0.13, b: 0.21, a: 1}
--- !u!157 &3
LightmapSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 12
--- !u!196 &4
NavMeshSettings:
  serializedVersion: 2
  m_ObjectHideFlags: 0
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  m_Layer: 0
  m_Name: Main Camera
  m_TagString: MainCamera
  m_IsActive: 1
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalRotation: {x: 0.24, y: 0, z: 0, w: 0.97}
  m_LocalPosition: {x: 0, y: 5.5, z: -7.5}
--- !u!20 &100003
Camera:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_ClearFlags: 2
  m_BackGroundColor: {r: 0.04, g: 0.05, b: 0.09, a: 1}
  field of view: 58
--- !u!81 &100004
AudioListener:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: a79441f348de89743a2939f4d699eac1, type: 3}
--- !u!1 &200001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  - component: {fileID: 200004}
  - component: {fileID: 200005}
  - component: {fileID: 200006}
  m_Layer: 0
  m_Name: WorldSystemRoot
  m_IsActive: 1
--- !u!4 &200002
Transform:
  m_GameObject: {fileID: 200001}
--- !u!114 &200003
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.DungeonManager}, type: 3}
--- !u!114 &200004
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.RoomManager}, type: 3}
--- !u!114 &200005
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonSaveManager}, type: 3}
--- !u!114 &200006
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_CORE_SCRIPT_GUIDS.WorldManager}, type: 3}
  defaultDungeonId: crimson_crypt
  dungeonCatalog:
  - {fileID: 11400000, guid: ${STAGE5_ASSET_GUIDS.DungeonDataCrimsonCrypt}, type: 2}
  - {fileID: 11400000, guid: ${STAGE5_ASSET_GUIDS.DungeonDataSunkenSanctum}, type: 2}
  dungeonManager: {fileID: 200003}
  roomManager: {fileID: 200004}
  saveManager: {fileID: 200005}
--- !u!1 &300001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 300002}
  - component: {fileID: 300003}
  - component: {fileID: 300004}
  - component: {fileID: 300005}
  m_Layer: 0
  m_Name: EnvironmentAndMiniMap
  m_IsActive: 1
--- !u!4 &300002
Transform:
  m_GameObject: {fileID: 300001}
--- !u!114 &300003
MonoBehaviour:
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.DungeonEnvironment}, type: 3}
--- !u!114 &300004
MonoBehaviour:
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.MiniMapController}, type: 3}
--- !u!114 &300005
MonoBehaviour:
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE5_INTERACT_ENV_SCRIPT_GUIDS.FogOfWarController}, type: 3}
`,
  },
];

import { UNITY_CSHARP_SCRIPTS, UnityFileRecord } from './unityCSharpScripts';
import { UNITY_CONFIG_AND_SCENE_FILES } from './unityConfigsAndScenes';
import { UNITY_STAGE2_ACCOUNT_DB_SCRIPTS } from './unityStage2AccountScripts';
import { UNITY_STAGE2_PROFILE_LEVEL_UI_SCRIPTS } from './unityStage2ProfileAndUIScripts';
import { UNITY_STAGE2_DOCS_AND_RULES } from './unityStage2DocsAndRules';
import { UNITY_STAGE3_CORE_SCRIPTS } from './unityStage3LobbyCoreScripts';
import { UNITY_STAGE3_CAMERA_CHAR_UI_SCRIPTS } from './unityStage3CameraCharUIScripts';
import { UNITY_STAGE3_ASSETS_AND_DOCS } from './unityStage3AssetsAndDocs';
import { UNITY_STAGE4_DATA_STATS_SCRIPTS } from './unityStage4CharacterDataScripts';
import { UNITY_STAGE4_CORE_AND_SKILLS_SCRIPTS } from './unityStage4CharacterCoreAndSkillsScripts';
import { UNITY_STAGE4_UI_AND_ASSETS } from './unityStage4CharacterUIAndAssets';
import { UNITY_STAGE5_WORLD_CORE_ROOMS_SCRIPTS } from './unityStage5WorldCoreRoomsScripts';
import { UNITY_STAGE5_WORLD_INTERACT_ENV_SAVE_SCRIPTS } from './unityStage5WorldInteractEnvSaveScripts';
import { UNITY_STAGE5_WORLD_ASSETS } from './unityStage5WorldAssetsAndDocs';
import { UNITY_STAGE5_DOCS } from './unityStage5Docs';
import { UNITY_STAGE6_COMBAT_CORE_ATTACKS_SCRIPTS } from './unityStage6CombatCoreAndAttacksScripts';
import { UNITY_STAGE6_COMBAT_SKILLS_DAMAGE_UI_SCRIPTS } from './unityStage6CombatSkillsDamageUIScripts';
import { UNITY_STAGE6_ASSETS_AND_DOCS } from './unityStage6AssetsAndDocs';
import { UNITY_STAGE7_MONSTER_CORE_AI_SCRIPTS } from './unityStage7MonsterCoreAIScripts';
import { UNITY_STAGE7_MONSTER_BOSS_LOOT_UI_SCRIPTS } from './unityStage7MonsterBossLootUIScripts';
import { UNITY_STAGE7_ASSETS_AND_DOCS } from './unityStage7AssetsAndDocs';
import { UNITY_STAGE8_CORE_CONN_AUTH_MATCH_SCRIPTS } from './unityStage8MultiplayerCoreConnAuthMatchScripts';
import { UNITY_STAGE8_ROOM_PARTY_SYNC_UI_SCRIPTS } from './unityStage8MultiplayerRoomPartySyncUIScripts';
import { UNITY_STAGE8_ASSETS_AND_DOCS } from './unityStage8AssetsAndDocs';
import { UNITY_STAGE9_CORE_ITEMS_EQUIP_SCRIPTS } from './unityStage9InventoryCoreItemsEquipScripts';
import { UNITY_STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_SCRIPTS } from './unityStage9UpgradeLootSkinSyncUIScripts';
import { UNITY_STAGE9_ASSETS_AND_DOCS } from './unityStage9AssetsAndDocs';
import { UNITY_STAGE10_CORE_CURRENCY_SHOP_SCRIPTS } from './unityStage10EconomyCoreCurrencyShopScripts';
import { UNITY_STAGE10_REWARDS_TX_DB_UI_SCRIPTS } from './unityStage10EconomyRewardsTxDbUIScripts';
import { UNITY_STAGE10_ASSETS_AND_DOCS } from './unityStage10AssetsAndDocs';

export const REQUIRED_ASSET_DIRECTORIES = [
  'Assets/Art/Materials',
  'Assets/Art/Textures',
  'Assets/Art/Models',
  'Assets/Art/Animations',
  'Assets/Art/Sprites',
  'Assets/Audio/Music',
  'Assets/Audio/SFX',
  'Assets/Characters/Models',
  'Assets/Characters/Animations',
  'Assets/Characters/Materials',
  'Assets/Characters/Prefabs',
  'Assets/Characters/Data',
  'Assets/Environment/Models',
  'Assets/Environment/Materials',
  'Assets/Environment/Skybox',
  'Assets/Environment/Lighting',
  'Assets/Environment/Particles',
  'Assets/Lobby/Scenes',
  'Assets/Lobby/Prefabs',
  'Assets/Lobby/Cameras',
  'Assets/Lobby/Animations',
  'Assets/Prefabs',
  'Assets/Scenes/Boot',
  'Assets/Scenes/Loading',
  'Assets/Scenes/MainMenu',
  'Assets/Scenes/Dungeon',
  'Assets/Scripts/Core',
  'Assets/Scripts/Managers',
  'Assets/Scripts/SceneManagement',
  'Assets/Scripts/Loading',
  'Assets/Scripts/Settings',
  'Assets/Scripts/Utilities',
  'Assets/Scripts/Account',
  'Assets/Scripts/Profile',
  'Assets/Scripts/Level',
  'Assets/Scripts/Database',
  'Assets/Scripts/UI',
  'Assets/Scripts/Lobby/Managers',
  'Assets/Scripts/Lobby/Controllers',
  'Assets/Scripts/Lobby/Characters',
  'Assets/Scripts/Lobby/Camera',
  'Assets/Scripts/Lobby/Environment',
  'Assets/Scripts/Lobby/UI',
  'Assets/Scripts/CharacterSystem/Core',
  'Assets/Scripts/CharacterSystem/Classes',
  'Assets/Scripts/CharacterSystem/Stats',
  'Assets/Scripts/CharacterSystem/Progression',
  'Assets/Scripts/CharacterSystem/Skills',
  'Assets/Scripts/CharacterSystem/Ultimate',
  'Assets/Scripts/CharacterSystem/Animation',
  'Assets/Scripts/CharacterSystem/Data',
  'Assets/Scripts/CharacterSystem/UI',
  'Assets/Scripts/WorldSystem/Core',
  'Assets/Scripts/WorldSystem/Rooms',
  'Assets/Scripts/WorldSystem/Corridors',
  'Assets/Scripts/WorldSystem/Doors',
  'Assets/Scripts/WorldSystem/Treasure',
  'Assets/Scripts/WorldSystem/Traps',
  'Assets/Scripts/WorldSystem/Secrets',
  'Assets/Scripts/WorldSystem/Environment',
  'Assets/Scripts/WorldSystem/Minimap',
  'Assets/Scripts/WorldSystem/Interaction',
  'Assets/Scripts/WorldSystem/SaveSystem',
  'Assets/World/Data',
  'Assets/World/Materials',
  'Assets/World/Animations',
  'Assets/World/Prefabs/Rooms',
  'Assets/World/Prefabs/Corridors',
  'Assets/World/Prefabs/Doors',
  'Assets/World/Prefabs/Treasure',
  'Assets/World/Prefabs/Traps',
  'Assets/Scripts/CombatSystem/Core',
  'Assets/Scripts/CombatSystem/Data',
  'Assets/Scripts/CombatSystem/Attacks',
  'Assets/Scripts/CombatSystem/Defense',
  'Assets/Scripts/CombatSystem/Targeting',
  'Assets/Scripts/CombatSystem/Skills',
  'Assets/Scripts/CombatSystem/Ultimate',
  'Assets/Scripts/CombatSystem/Damage',
  'Assets/Scripts/CombatSystem/Cooldown',
  'Assets/Scripts/CombatSystem/Effects',
  'Assets/Scripts/CombatSystem/UI',
  'Assets/Combat/Data',
  'Assets/Combat/Animations',
  'Assets/Combat/Prefabs',
  'Assets/Scripts/MonsterSystem/Core',
  'Assets/Scripts/MonsterSystem/Spawn',
  'Assets/Scripts/MonsterSystem/AI',
  'Assets/Scripts/MonsterSystem/Stats',
  'Assets/Scripts/MonsterSystem/Combat',
  'Assets/Scripts/MonsterSystem/Loot',
  'Assets/Scripts/MonsterSystem/Elite',
  'Assets/Scripts/MonsterSystem/Boss',
  'Assets/Scripts/MonsterSystem/Animation',
  'Assets/Scripts/MonsterSystem/Data',
  'Assets/Scripts/MonsterSystem/UI',
  'Assets/Monsters/Data',
  'Assets/Monsters/Animations',
  'Assets/Monsters/Prefabs',
  'Assets/Monsters/NavMesh',
  'Assets/Scripts/Multiplayer/Core',
  'Assets/Scripts/Multiplayer/Connection',
  'Assets/Scripts/Multiplayer/Authentication',
  'Assets/Scripts/Multiplayer/Matchmaking',
  'Assets/Scripts/Multiplayer/Room',
  'Assets/Scripts/Multiplayer/Party',
  'Assets/Scripts/Multiplayer/Synchronization',
  'Assets/Scripts/Multiplayer/UI',
  'Assets/Scripts/Multiplayer/Utilities',
  'Assets/Multiplayer/Data',
  'Assets/Multiplayer/Prefabs',
  'Assets/Scripts/Inventory/Core',
  'Assets/Scripts/Inventory/Items',
  'Assets/Scripts/Inventory/Equipment',
  'Assets/Scripts/Inventory/Upgrade',
  'Assets/Scripts/Inventory/Loot',
  'Assets/Scripts/Inventory/Skins',
  'Assets/Scripts/Inventory/Synchronization',
  'Assets/Scripts/Inventory/UI',
  'Assets/Scripts/Inventory/Utilities',
  'Assets/Inventory/Data',
  'Assets/Inventory/Prefabs',
  'Assets/Inventory/Icons',
  'Assets/Inventory/Models',
  'Assets/Inventory/Materials',
  'Assets/Inventory/Animations',
  'Assets/Scripts/Economy/Core',
  'Assets/Scripts/Economy/Currency',
  'Assets/Scripts/Economy/Shop',
  'Assets/Scripts/Economy/Rewards',
  'Assets/Scripts/Economy/Transactions',
  'Assets/Scripts/Economy/Database',
  'Assets/Scripts/Economy/UI',
  'Assets/Scripts/Economy/Utilities',
  'Assets/Economy/ScriptableObjects',
  'Assets/Economy/Prefabs',
  'Assets/Economy/Icons',
  'Assets/Economy/NPC',
  'Assets/Economy/Materials',
  'Assets/Settings/URP',
  'Assets/Settings/Quality',
  'Assets/UI/Fonts',
  'Assets/UI/Sprites',
  'Assets/UI/Prefabs',
  'Assets/UI/MainMenu',
  'Assets/UI/Character',
  'Assets/UI/Inventory',
  'Assets/UI/Shop',
  'Assets/UI/Settings',
  'Assets/UI/Friends',
  'Assets/UI/Party',
  'Assets/Resources',
] as const;

const EMPTY_LEAF_DIRECTORIES = [
  'Assets/Art/Materials',
  'Assets/Art/Textures',
  'Assets/Art/Models',
  'Assets/Art/Animations',
  'Assets/Art/Sprites',
  'Assets/Audio/Music',
  'Assets/Audio/SFX',
  'Assets/Characters/Models',
  'Assets/Characters/Materials',
  'Assets/Environment/Models',
  'Assets/Environment/Materials',
  'Assets/Environment/Particles',
  'Assets/Lobby/Cameras',
  'Assets/Lobby/Animations',
  'Assets/Prefabs',
  'Assets/UI/Fonts',
  'Assets/UI/Sprites',
  'Assets/UI/Prefabs',
  'Assets/UI/MainMenu',
  'Assets/UI/Character',
  'Assets/UI/Inventory',
  'Assets/UI/Shop',
  'Assets/UI/Settings',
  'Assets/UI/Friends',
  'Assets/UI/Party',
  'Assets/Inventory/Icons',
  'Assets/Inventory/Models',
  'Assets/Inventory/Materials',
  'Assets/Inventory/Animations',
  'Assets/Economy/Icons',
  'Assets/Economy/NPC',
  'Assets/Economy/Materials',
  'Assets/Resources',
] as const;

function buildMetaFileContent(file: UnityFileRecord): string {
  if (!file.guid) {
    return '';
  }

  if (file.path.endsWith('.cs')) {
    return `fileFormatVersion: 2
guid: ${file.guid}
MonoImporter:
  externalObjects: {}
  serializedVersion: 2
  defaultReferences: []
  executionOrder: 0
  icon: {instanceID: 0}
  userData: 
  assetBundleName: 
  assetBundleVariant: 
`;
  }

  if (file.path.endsWith('.unity')) {
    return `fileFormatVersion: 2
guid: ${file.guid}
DefaultImporter:
  externalObjects: {}
  userData: 
  assetBundleName: 
  assetBundleVariant: 
`;
  }

  if (file.path.endsWith('.prefab')) {
    return `fileFormatVersion: 2
guid: ${file.guid}
PrefabImporter:
  externalObjects: {}
  userData: 
  assetBundleName: 
  assetBundleVariant: 
`;
  }

  if (file.path.endsWith('.inputactions')) {
    return `fileFormatVersion: 2
guid: ${file.guid}
ScriptedImporter:
  internalIDToNameTable: []
  externalObjects: {}
  serializedVersion: 2
  userData: 
  assetBundleName: 
  assetBundleVariant: 
  script: {fileID: 11500000, guid: fc3726c2a034d424da934d56e7cf048f, type: 3}
`;
  }

  return `fileFormatVersion: 2
guid: ${file.guid}
NativeFormatImporter:
  externalObjects: {}
  mainObjectFileID: 11400000
  userData: 
  assetBundleName: 
  assetBundleVariant: 
`;
}

export const PRIMARY_UNITY_FILES: UnityFileRecord[] = [
  ...UNITY_CSHARP_SCRIPTS,
  ...UNITY_STAGE2_ACCOUNT_DB_SCRIPTS,
  ...UNITY_STAGE2_PROFILE_LEVEL_UI_SCRIPTS,
  ...UNITY_STAGE3_CORE_SCRIPTS,
  ...UNITY_STAGE3_CAMERA_CHAR_UI_SCRIPTS,
  ...UNITY_STAGE4_DATA_STATS_SCRIPTS,
  ...UNITY_STAGE4_CORE_AND_SKILLS_SCRIPTS,
  ...UNITY_STAGE5_WORLD_CORE_ROOMS_SCRIPTS,
  ...UNITY_STAGE5_WORLD_INTERACT_ENV_SAVE_SCRIPTS,
  ...UNITY_CONFIG_AND_SCENE_FILES,
  ...UNITY_STAGE2_DOCS_AND_RULES,
  ...UNITY_STAGE3_ASSETS_AND_DOCS,
  ...UNITY_STAGE4_UI_AND_ASSETS,
  ...UNITY_STAGE5_WORLD_ASSETS,
  ...UNITY_STAGE5_DOCS,
  ...UNITY_STAGE6_COMBAT_CORE_ATTACKS_SCRIPTS,
  ...UNITY_STAGE6_COMBAT_SKILLS_DAMAGE_UI_SCRIPTS,
  ...UNITY_STAGE6_ASSETS_AND_DOCS,
  ...UNITY_STAGE7_MONSTER_CORE_AI_SCRIPTS,
  ...UNITY_STAGE7_MONSTER_BOSS_LOOT_UI_SCRIPTS,
  ...UNITY_STAGE7_ASSETS_AND_DOCS,
  ...UNITY_STAGE8_CORE_CONN_AUTH_MATCH_SCRIPTS,
  ...UNITY_STAGE8_ROOM_PARTY_SYNC_UI_SCRIPTS,
  ...UNITY_STAGE8_ASSETS_AND_DOCS,
  ...UNITY_STAGE9_CORE_ITEMS_EQUIP_SCRIPTS,
  ...UNITY_STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_SCRIPTS,
  ...UNITY_STAGE9_ASSETS_AND_DOCS,
  ...UNITY_STAGE10_CORE_CURRENCY_SHOP_SCRIPTS,
  ...UNITY_STAGE10_REWARDS_TX_DB_UI_SCRIPTS,
  ...UNITY_STAGE10_ASSETS_AND_DOCS,
];

export function getAllExportableUnityFiles(): UnityFileRecord[] {
  const result: UnityFileRecord[] = [...PRIMARY_UNITY_FILES];

  for (const file of PRIMARY_UNITY_FILES) {
    if (file.path.startsWith('Assets/') && file.guid) {
      result.push({
        path: `${file.path}.meta`,
        category: file.category,
        language: 'yaml',
        summary: `Unity GUID metadata for ${file.path.split('/').pop()}`,
        content: buildMetaFileContent(file),
      });
    }
  }

  for (const dir of EMPTY_LEAF_DIRECTORIES) {
    result.push({
      path: `${dir}/.gitkeep`,
      category: 'Folder Structure',
      language: 'text',
      summary: `Preserves empty ${dir} folder in Git repositories.`,
      content: `# Keeps ${dir} tracked in Git until assets are added.\n`,
    });
  }

  return result;
}


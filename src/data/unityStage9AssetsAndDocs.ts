import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE9_INVENTORY_CORE_EQUIP_GUIDS } from './unityStage9InventoryCoreItemsEquipScripts';
import { STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS } from './unityStage9UpgradeLootSkinSyncUIScripts';

export const STAGE9_ASSET_GUIDS = {
  RarityTableDefault: 'f9a00000000000000000000000000001',
  UpgradeConfigStandard: 'f9a00000000000000000000000000002',
  ItemDefinitionCatalog: 'f9a00000000000000000000000000003',
  WeaponCrimsonGreatsword: 'f9a00000000000000000000000000004',
  ArmorValiantCuirass: 'f9a00000000000000000000000000005',
  AccessoryRingOfEmbers: 'f9a00000000000000000000000000006',
  LootTableBossAbyssal: 'f9a00000000000000000000000000007',
  SkinSolarAegis: 'f9a00000000000000000000000000008',
  InventorySystemRigPrefab: 'f9a00000000000000000000000000009',
  AndroidInventoryCanvasPrefab: 'f9a0000000000000000000000000000a',
} as const;

export const UNITY_STAGE9_ASSETS_AND_DOCS: UnityFileRecord[] = [
  // =========================================================================
  // SCRIPTABLE OBJECT DATA ASSETS (Assets/Inventory/Data/)
  // =========================================================================
  {
    path: 'Assets/Inventory/Data/RarityTable_Default.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.RarityTableDefault,
    summary: 'ItemRarityData ScriptableObject configuring Common through Mythic colors, drop probabilities (sum=1.0), stat multipliers, and upgrade caps.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemRarityData}, type: 3}
  m_Name: RarityTable_Default
  rarities:
  - rarity: 0
    displayName: Common
    uiColor: {r: 0.58, g: 0.64, b: 0.72, a: 1}
    borderColor: {r: 0.79, g: 0.84, b: 0.88, a: 1}
    dropProbability: 0.48
    statMultiplier: 1.0
    upgradeLimit: 5
  - rarity: 1
    displayName: Uncommon
    uiColor: {r: 0.13, g: 0.77, b: 0.37, a: 1}
    borderColor: {r: 0.53, g: 0.94, b: 0.67, a: 1}
    dropProbability: 0.27
    statMultiplier: 1.18
    upgradeLimit: 8
  - rarity: 2
    displayName: Rare
    uiColor: {r: 0.23, g: 0.51, b: 0.96, a: 1}
    borderColor: {r: 0.58, g: 0.77, b: 0.99, a: 1}
    dropProbability: 0.14
    statMultiplier: 1.4
    upgradeLimit: 12
  - rarity: 3
    displayName: Epic
    uiColor: {r: 0.66, g: 0.33, b: 0.97, a: 1}
    borderColor: {r: 0.85, g: 0.71, b: 0.99, a: 1}
    dropProbability: 0.07
    statMultiplier: 1.72
    upgradeLimit: 15
  - rarity: 4
    displayName: Legendary
    uiColor: {r: 0.96, g: 0.62, b: 0.04, a: 1}
    borderColor: {r: 0.99, g: 0.9, b: 0.54, a: 1}
    dropProbability: 0.032
    statMultiplier: 2.15
    upgradeLimit: 18
  - rarity: 5
    displayName: Mythic
    uiColor: {r: 0.96, g: 0.25, b: 0.37, a: 1}
    borderColor: {r: 1.0, g: 0.89, b: 0.9, a: 1}
    dropProbability: 0.008
    statMultiplier: 2.65
    upgradeLimit: 20
`,
  },
  {
    path: 'Assets/Inventory/Data/UpgradeConfig_Standard.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.UpgradeConfigStandard,
    summary: 'UpgradeConfig ScriptableObject specifying level bounds +0 to +20, Gold/Material curves, Protection Sigil ID, and server RNG rates.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.UpgradeConfig}, type: 3}
  m_Name: UpgradeConfig_Standard
  minimumUpgradeLevel: 0
  maximumUpgradeLevel: 20
  upgradeMaterialItemId: upg_forge_stone
  protectionItemId: upg_protection_charm
  baseGoldCost: 120
  goldPerLevelStep: 95
  statGainPerUpgradeLevel: 0.12
  baseSuccessChance: 0.95
  successDropPerLevel: 0.042
  minimumSuccessChance: 0.18
`,
  },
  {
    path: 'Assets/Inventory/Data/Weapon_CrimsonGreatsword.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.WeaponCrimsonGreatsword,
    summary: 'Warrior Greatsword WeaponData asset with Fire elemental scaling, Critical Chance/Damage, and Combat Tahap 6 integration.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemData}, type: 3}
  m_Name: Weapon_CrimsonGreatsword
  itemId: wpn_crimson_greatsword
  itemName: Crimson Sovereign Greatsword
  description: Heavy tempered greatsword etched with Abyssal fire runes for Warrior vanguards.
  category: 0
  rarity: 3
  maxStack: 1
  requiredLevel: 10
  sellValueGold: 680
  allowedClasses:
  - warrior
  weaponType: 1
  element: 1
  attackPower: 145
  criticalChance: 0.14
  criticalDamage: 0.35
  attackSpeed: 0.94
`,
  },
  {
    path: 'Assets/Inventory/Data/Armor_ValiantCuirass.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.ArmorValiantCuirass,
    summary: 'Rare/Epic chest ArmorData ScriptableObject boosting Defense, HP, Stamina, Critical Resistance, and Movement Speed.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemData}, type: 3}
  m_Name: Armor_ValiantCuirass
  itemId: arm_valiant_cuirass
  itemName: Valiant Bastion Cuirass
  description: Layered titanium cuirass engineered for frontline dungeon encounters.
  category: 1
  rarity: 3
  maxStack: 1
  requiredLevel: 8
  sellValueGold: 420
  armorSlot: 0
  defense: 88
  hpBonus: 360
  manaBonus: 40
  staminaBonus: 25
  criticalResistance: 0.09
  movementSpeedBonus: 0.04
`,
  },
  {
    path: 'Assets/Inventory/Data/Accessory_RingOfEmbers.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.AccessoryRingOfEmbers,
    summary: 'Universal AccessoryData ScriptableObject granting Fire Elemental Damage, Cooldown Reduction, and Boss Damage Bonus.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemData}, type: 3}
  m_Name: Accessory_RingOfEmbers
  itemId: acc_ring_of_embers
  itemName: Emberheart Signet Ring
  description: Grants fire elemental surge and accelerated skill cooldown recovery.
  category: 5
  rarity: 3
  maxStack: 1
  requiredLevel: 6
  sellValueGold: 310
  accessoryType: 0
  elementalDamageBonus: 32
  elementalResistanceBonus: 0.08
  hpRegenBonus: 6
  manaRegenBonus: 4
  cooldownReductionBonus: 0.07
  bossDamageBonus: 0.08
  monsterDamageBonus: 0.05
`,
  },
  {
    path: 'Assets/Inventory/Data/ItemDefinitionCatalog.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.ItemDefinitionCatalog,
    summary: 'Master ItemDefinition catalog linking weapons, armor, accessories, consumables, materials, and quest items.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.ItemDefinition}, type: 3}
  m_Name: ItemDefinitionCatalog
  items:
  - {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.WeaponCrimsonGreatsword}, type: 2}
  - {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.ArmorValiantCuirass}, type: 2}
  - {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.AccessoryRingOfEmbers}, type: 2}
`,
  },
  {
    path: 'Assets/Inventory/Data/LootTable_BossAbyssal.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.LootTableBossAbyssal,
    summary: 'LootTableData ScriptableObject for FinalBoss Abyssal Sovereign supporting Hard/Nightmare scaling and multi-player loot distribution.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootTableData}, type: 3}
  m_Name: LootTable_BossAbyssal
  sourceTier: 3
  minGoldReward: 480
  maxGoldReward: 950
  guaranteedDropsCount: 2
  entries:
  - item: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.WeaponCrimsonGreatsword}, type: 2}
    weight: 42
    minQuantity: 1
    maxQuantity: 1
  - item: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.ArmorValiantCuirass}, type: 2}
    weight: 34
    minQuantity: 1
    maxQuantity: 1
  - item: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.AccessoryRingOfEmbers}, type: 2}
    weight: 24
    minQuantity: 1
    maxQuantity: 1
`,
  },
  {
    path: 'Assets/Inventory/Data/Skin_SolarAegis.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.SkinSolarAegis,
    summary: 'Cosmetic-only EquipmentSkinData ScriptableObject (zero combat stat changes, client visual + multiplayer skin sync).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinData}, type: 3}
  m_Name: Skin_SolarAegis
  skinId: skin_solar_aegis
  skinName: Solar Aegis Sovereign
  targetSlot: 1
  rarity: 4
  unlockRequirement: Defeat Final Boss in Abyssal Sanctum or Unlock via Cosmetic Wardrobe
  unlockCostGold: 900
  tintColor: {r: 0.96, g: 0.75, b: 0.2, a: 1}
`,
  },

  // =========================================================================
  // PREFABS (Assets/Inventory/Prefabs/)
  // =========================================================================
  {
    path: 'Assets/Inventory/Prefabs/InventorySystemRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.InventorySystemRigPrefab,
    summary: 'Master persistent Inventory & Equipment Rig attaching InventoryDatabase, InventoryManager, EquipmentManager, Upgrade, Loot, Skin, and NetworkSync components.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: InventorySystemRig
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  - component: {fileID: 100006}
  - component: {fileID: 100007}
  - component: {fileID: 100008}
  - component: {fileID: 100009}
  - component: {fileID: 100010}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventoryDatabase}, type: 3}
  itemCatalog: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.ItemDefinitionCatalog}, type: 2}
  rarityTable: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.RarityTableDefault}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.InventoryManager}, type: 3}
  initialCapacity: 32
  maximumCapacity: 96
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_INVENTORY_CORE_EQUIP_GUIDS.EquipmentManager}, type: 3}
  accessorySlotLimit: 4
--- !u!114 &100006
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUpgradeManager}, type: 3}
  upgradeConfig: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.UpgradeConfigStandard}, type: 2}
--- !u!114 &100007
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.LootManager}, type: 3}
  bossLootTable: {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.LootTableBossAbyssal}, type: 2}
--- !u!114 &100008
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinManager}, type: 3}
  availableSkins:
  - {fileID: 11400000, guid: ${STAGE9_ASSET_GUIDS.SkinSolarAegis}, type: 2}
--- !u!114 &100009
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.InventoryNetworkSync}, type: 3}
--- !u!114 &100010
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentNetworkSync}, type: 3}
`,
  },
  {
    path: 'Assets/Inventory/Prefabs/AndroidInventoryCanvas.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE9_ASSET_GUIDS.AndroidInventoryCanvasPrefab,
    summary: 'Android Landscape UI Canvas prefab hosting InventoryUIController, EquipmentUIController, ItemDetailUI, EquipmentUpgradeUI, and EquipmentSkinUI.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: AndroidInventoryCanvas
  m_Layer: 5
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  - component: {fileID: 100006}
  - component: {fileID: 100007}
  - component: {fileID: 100008}
--- !u!224 &100002
RectTransform:
  m_GameObject: {fileID: 100001}
--- !u!223 &100003
Canvas:
  m_GameObject: {fileID: 100001}
  m_RenderMode: 0
  m_SortingOrder: 25
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.InventoryUIController}, type: 3}
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUIController}, type: 3}
--- !u!114 &100006
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.ItemDetailUI}, type: 3}
--- !u!114 &100007
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentUpgradeUI}, type: 3}
--- !u!114 &100008
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE9_UPGRADE_LOOT_SKIN_SYNC_UI_GUIDS.EquipmentSkinUI}, type: 3}
`,
  },

  // =========================================================================
  // STAGE 9 DOCUMENTATION (GITHUB-READY)
  // =========================================================================
  {
    path: 'InventorySystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Complete Stage 9 architecture guide covering 31 C# scripts, 10 categories, stat modifiers, upgrades, skins, and Stages 1–8 integration.',
    content: `# Laplace — Tahap 9: RPG Inventory & Equipment System

Sistem Inventory dan Equipment Action RPG 3D modular untuk Android Landscape & Online Multiplayer (\`Assets/Scripts/Inventory/\`).

## 1. Integrasi Lintas Tahap (Tahap 1–8)
- **Tahap 2 & Firestore**: \`users/{uid}/inventoryLoadout/active\` menyimpan loadout tervalidasi dan transaksi upgrade melalui Cloud Functions (\`upgradeEquipmentServer\`, \`grantValidatedLootServer\`).
- **Tahap 3 (Lobby 3D)**: \`EquipmentSkinManager\` dan \`EquipmentManager\` memperbarui tampilan senjata/armor karakter secara real-time di \`Lobby3DScene\`.
- **Tahap 4 (Character Stats)**: \`EquipmentManager\` menyuntikkan modifier ke \`CharacterStats.AddOrReplaceModifier("eq_bonus_*")\` tanpa menumpuk bonus duplikat saat equip/unequip berulang.
- **Tahap 5 (Dungeon & Chest)**: \`TreasureChest.cs\` meneruskan drop ke \`LootManager\` & \`LootNetworkSync\`.
- **Tahap 6 (Combat)**: \`WeaponManager\` meneruskan Attack Power, Crit Chance, Crit Damage, Attack Speed, dan Element ke \`DamageCalculator\`.
- **Tahap 7 (Monster & Boss)**: \`MonsterLootManager\` menyambungkan \`LootTableData\` untuk Normal, Elite, Mini Boss, dan Final Boss.
- **Tahap 8 (Multiplayer NGO)**: Seluruh perubahan slot, upgrade, skin, dan loot divalidasi oleh Server melalui \`InventoryNetworkSync\`, \`EquipmentNetworkSync\`, dan \`LootNetworkSync\`.

## 2. Daftar 31 Script Modular
- **Core**: \`InventoryManager.cs\`, \`InventoryDatabase.cs\`, \`InventorySlot.cs\`, \`InventoryValidator.cs\`
- **Items**: \`ItemData.cs\`, \`ItemInstance.cs\`, \`ItemDefinition.cs\`, \`ItemRarityData.cs\`
- **Equipment**: \`EquipmentManager.cs\`, \`EquipmentSlot.cs\`, \`WeaponManager.cs\`, \`ArmorManager.cs\`, \`AccessoryManager.cs\`
- **Upgrade**: \`EquipmentUpgradeManager.cs\`, \`UpgradeConfig.cs\`, \`UpgradeResult.cs\`
- **Loot**: \`LootManager.cs\`, \`LootTableData.cs\`, \`LootDistributionManager.cs\`
- **Skins**: \`EquipmentSkinManager.cs\`, \`EquipmentSkinData.cs\`
- **Synchronization**: \`InventoryNetworkSync.cs\`, \`EquipmentNetworkSync.cs\`, \`LootNetworkSync.cs\`
- **UI**: \`InventoryUIController.cs\`, \`EquipmentUIController.cs\`, \`ItemDetailUI.cs\`, \`EquipmentUpgradeUI.cs\`, \`EquipmentSkinUI.cs\`
- **Utilities**: \`ItemStatCalculator.cs\`, \`ItemTransactionHandler.cs\`
`,
  },
  {
    path: 'EquipmentSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step Unity Inspector wiring guide for InventorySystemRig, CharacterSockets, Weapon/Armor/Accessory slots, and AndroidInventoryCanvas.',
    content: `# Panduan Setup Equipment & Unity Inspector (Tahap 9)

## 1. Menyiapkan Prefab & Scene
1. Buka \`Lobby3DScene.unity\` atau \`DungeonScene.unity\`.
2. Tarik prefab \`Assets/Inventory/Prefabs/InventorySystemRig.prefab\` ke Hierarchy (akan aktif \`DontDestroyOnLoad\` bersama \`NetworkBootstrap\`).
3. Tarik prefab \`Assets/Inventory/Prefabs/AndroidInventoryCanvas.prefab\` sebagai UI overlay.

## 2. Menghubungkan Socket Model 3D pada Karakter (\`RPG_Warrior.prefab\`, dst.)
1. Buka setiap prefab karakter di \`Assets/Characters/Prefabs/\`.
2. Buat child Transform berikut di dalam kerangka tulang karakter:
   - \`RightHand_WeaponSocket\` (di bawah tangan kanan)
   - \`LeftHand_OffhandSocket\` (untuk Shield / Dual Blades / Bow)
   - \`Head_HelmetSocket\`, \`Chest_ArmorSocket\`, \`Gloves_Socket\`, \`Boots_Socket\`, \`Accessory_AuraSocket\`
3. Pada komponen \`WeaponManager\`, \`ArmorManager\`, \`AccessoryManager\`, dan \`EquipmentSkinManager\`, seret Transform socket tersebut ke field **Mount Anchor** di Inspector.

## 3. Menghubungkan Referensi ScriptableObject
1. Pilih \`InventoryDatabase\` pada \`InventorySystemRig\`:
   - Isi **Item Catalog** dengan \`ItemDefinitionCatalog.asset\`.
   - Isi **Rarity Table** dengan \`RarityTable_Default.asset\`.
2. Pilih \`EquipmentUpgradeManager\`:
   - Isi **Upgrade Config** dengan \`UpgradeConfig_Standard.asset\`.
3. Pilih \`LootManager\`:
   - Isi **Boss Loot Table** dengan \`LootTable_BossAbyssal.asset\`.
4. Pastikan prefab \`InventorySystemRig\` memiliki komponen \`NetworkObject\` jika disinkronkan di mode NGO.
`,
  },
  {
    path: 'LootConfigurationGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Guide for configuring Rarity probabilities, Monster/Boss LootTableData, Difficulty scaling, and Party loot distribution modes.',
    content: `# Panduan Konfigurasi Loot & Rarity (Tahap 9)

## 1. Skala Rarity (\`RarityTable_Default.asset\`)
| Rarity | Drop Prob. | Stat Multiplier | Upgrade Cap | Aura VFX |
| :--- | :---: | :---: | :---: | :---: |
| Common | 48.0% | 1.00x | +5 | Tidak |
| Uncommon | 27.0% | 1.18x | +8 | Tidak |
| Rare | 14.0% | 1.40x | +12 | Biru |
| Epic | 7.0% | 1.72x | +15 | Ungu |
| Legendary | 3.2% | 2.15x | +18 | Emas |
| Mythic | 0.8% | 2.65x | +20 | Merah Crimson |

## 2. Mode Distribusi Loot Multiplayer
- **PersonalLoot**: Setiap anggota party mendapat roll drop pribadi terpisah yang langsung dikunci ke \`assignedPlayerId\`.
- **PartyLoot**: Drop tersedia untuk seluruh anggota party di area dungeon dan diklaim dengan guard anti-duplikasi server.
- **RoundRobin**: Server memutar cursor giliran pemain dalam party secara deterministik.
- **NeedGreed**: Anggota party mengirim vote \`Need\`, \`Greed\`, atau \`Pass\` melalui \`LootNetworkSync.SubmitVoteServerRpc()\`.
`,
  },
  {
    path: 'InventoryDatabaseGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Firestore schema, Security Rules, and atomic Cloud Functions documentation for Inventory & Equipment persistence.',
    content: `# Panduan Database Inventory & Keamanan Cloud Firestore

## 1. Skema Koleksi
- \`users/{userId}/inventoryLoadout/{docId}\`: Menyimpan \`characterId\`, \`equippedBySlot\`, \`appliedSkinBySlot\`, \`capacity\`, \`maxAccessorySlots\`, dan \`gold\`.
- \`users/{userId}/inventoryLedger/{txId}\`: Ledger idempotent write-once untuk mencegah transaksi ganda / item duplication.

## 2. Aturan Security Rules & Cloud Functions
- Client **hanya** dapat membaca/menulis dokumen milik \`request.auth.uid == userId\` dengan validasi skema ketat pada \`firestore.rules\`.
- Penambahan Gold, Upgrade level tinggi, dan Grant Loot Boss **wajib** melalui server authoritative (\`upgradeEquipmentServer\` & \`grantValidatedLootServer\` di \`Firebase/functions/index.js\`) atau Dedicated Server NGO.
`,
  },
  {
    path: 'InventoryMultiplayerGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Authoritative networking blueprint for InventoryNetworkSync, EquipmentNetworkSync, LootNetworkSync, and Delta Sync optimization.',
    content: `# Panduan Sinkronisasi Inventory Multiplayer (NGO)

## 1. Server Authority & Anti-Cheat
- \`InventoryValidator.cs\` berjalan di Client (UX pre-check) dan Server (authoritative hard gate).
- \`ItemTransactionHandler.cs\` menyertakan \`txId\` unik pada setiap \`RequestUpgradeServerRpc\` & \`ClaimLootServerRpc\` sehingga paket duplikat ditolak idempotent.
- Client tidak pernah mengirimkan nominal damage, RNG upgrade, atau daftar drop loot dari sisi client.

## 2. Delta Sync & Optimasi Bandwidth Android
- Perubahan equip hanya menyiarkan ringkasan \`EquipmentVisualDelta\` (slot, \`itemId\`, \`upgradeLevel\`, \`skinId\`) ke pemain lain di room — bukan seluruh isi tas inventory.
`,
  },
  {
    path: 'InventoryTestingGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Verification checklist covering all 19 Stage 9 test cases (Stack, Equip/Unequip, Level/Class checks, Upgrade, Skins, Loot, Anti-Duplication, Disconnect).',
    content: `# Panduan Pengujian Inventory & Equipment (19 Test Cases — Tahap 9)

Jalankan seluruh 19 skenario verifikasi berikut sebelum merilis build Android:

| # | Test Case | Expected Result |
| :---: | :--- | :--- |
| 1 | Add Item & Capacity Check | Item non-stackable menempati slot terpisah; item baru ditolak saat tas penuh. |
| 2 | Stack Item Limit | Consumable/Material bertambah hingga \`maxStack\` lalu membuka slot baru bila berlebih. |
| 3 | Split Stack | Membelah stack memindahkan jumlah valid ke slot kosong dan mengurangi slot asal. |
| 4 | Move & Swap Slot | Drag/move memindahkan atau menukar isi slot secara konsisten. |
| 5 | Sort & Filter & Search | Filter 10 kategori, pencarian nama, dan 5 mode sortir berjalan akurat. |
| 6 | Lock & Favorite Guard | Item berstatus \`Locked\` atau kategori \`QuestItems\` tidak dapat di-discard. |
| 7 | Equip Weapon Valid Class | Warrior dapat equip Greatsword; penolakan muncul bila class tidak sesuai. |
| 8 | Required Level Validation | Equipment dengan \`requiredLevel\` lebih tinggi dari level karakter ditolak server. |
| 9 | Equip / Unequip Repeat | Memasang dan melepas equipment berulang tidak menyebabkan stat stacking bug. |
| 10 | Combat Stat Integration | Attack Power & Crit Rate dari Weapon langsung terhitung di \`DamageCalculator\`. |
| 11 | Armor & Accessory Bonuses | Defense, Max HP, Mana, Stamina, dan Movement Speed diperbarui otomatis. |
| 12 | Configurable Accessory Cap | Mengubah batas slot aksesori (2–5) memblokir equip bila kuota penuh. |
| 13 | Server Upgrade Success/Fail | Gold & Material terpotong atomik; Protected Sigil mencegah penurunan level > +5. |
| 14 | Cosmetic Skin Swap | Memasang skin mengubah visual model tanpa mengubah satu pun stat tempur. |
| 15 | Personal & Party Loot Roll | Drop dari Boss/Chest sesuai tabel rarity dan tingkat kesulitan dungeon. |
| 16 | Round Robin & Need/Greed | Giliran RoundRobin berputar adil; Need/Greed memilih pemenang berdasarkan vote. |
| 17 | Anti-Duplication Claim Guard | Klaim loot kedua pada \`dropId\` yang sama ditolak server (\`Loot already claimed\`). |
| 18 | Multiplayer Delta Broadcast | Perubahan weapon/skin Client A langsung terlihat di layar Client B dalam room. |
| 19 | Reconnect & Firestore Persistence | Loadout, skin, dan inventory tetap utuh setelah reconnect atau login ulang. |
`,
  },
];

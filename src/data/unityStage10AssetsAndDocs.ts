import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE10_SCRIPT_GUIDS } from './unityStage10EconomyCoreCurrencyShopScripts';

export const STAGE10_ASSET_GUIDS = {
  EconomyConfigMaster: 'faa00000000000000000000000000001',
  CurrencyDataGold: 'faa00000000000000000000000000002',
  CurrencyDataDiamond: 'faa00000000000000000000000000003',
  ShopItemPotion: 'faa00000000000000000000000000004',
  ShopItemSovereignPlate: 'faa00000000000000000000000000005',
  ShopDataHubGeneral: 'faa00000000000000000000000000006',
  ShopDataDungeonSafeMerchant: 'faa00000000000000000000000000007',
  ShopDataPremiumSkins: 'faa00000000000000000000000000008',
  RewardDataEconomyTables: 'faa00000000000000000000000000009',
  EconomySystemRigPrefab: 'faa0000000000000000000000000000a',
  AndroidEconomyCanvasPrefab: 'faa0000000000000000000000000000b',
  NPCMerchantHubRigPrefab: 'faa0000000000000000000000000000c',
} as const;

export const UNITY_STAGE10_ASSETS_AND_DOCS: UnityFileRecord[] = [
  // =========================================================================
  // SCRIPTABLEOBJECT TEMPLATES (Assets/Economy/ScriptableObjects/)
  // =========================================================================
  {
    path: 'Assets/Economy/ScriptableObjects/CurrencyData_Gold.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.CurrencyDataGold,
    summary: 'Primary realm currency ScriptableObject (Gold, max 99,999,999, starter 1,850).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_GameObject: {fileID: 0}
  m_Enabled: 1
  m_EditorHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.CurrencyData}, type: 3}
  m_Name: CurrencyData_Gold
  currencyId: gold
  currencyName: Gold
  currencyType: 0
  currencyIcon: {fileID: 0}
  description: Primary currency earned from monsters, dungeons, quests, and chests.
  accentColor: {r: 0.85, g: 0.47, b: 0.02, a: 1}
  maxBalance: 99999999
  initialBalance: 1850
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/CurrencyData_Diamond.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.CurrencyDataDiamond,
    summary: 'Premium realm currency ScriptableObject (Diamond, max 9,999,999, starter 120).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_GameObject: {fileID: 0}
  m_Enabled: 1
  m_EditorHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.CurrencyData}, type: 3}
  m_Name: CurrencyData_Diamond
  currencyId: diamond
  currencyName: Diamond
  currencyType: 1
  currencyIcon: {fileID: 0}
  description: Premium astral crystal used for prestigious cosmetics and mythic relics.
  accentColor: {r: 0.01, g: 0.52, b: 0.78, a: 1}
  maxBalance: 9999999
  initialBalance: 120
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/EconomyConfig_Master.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.EconomyConfigMaster,
    summary: 'Master EconomyConfig binding Gold/Diamond CurrencyData, sellback ratio, and server-verified price overrides.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_GameObject: {fileID: 0}
  m_Enabled: 1
  m_EditorHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.EconomyConfig}, type: 3}
  m_Name: EconomyConfig_Master
  goldCurrencyData: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.CurrencyDataGold}, type: 2}
  diamondCurrencyData: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.CurrencyDataDiamond}, type: 2}
  starterGold: 1850
  starterDiamond: 120
  defaultSellBackRatio: 0.45
  upgradeBonusSellGoldPerLevel: 45
  maxSingleTransactionQuantity: 99
  minRequestsIntervalMs: 150
  priceOverrides:
  - itemId: con_crimson_potion
    currencyType: 0
    buyPrice: 60
    sellPrice: 25
    isSellable: 1
  - itemId: upg_forge_stone
    currencyType: 0
    buyPrice: 150
    sellPrice: 65
    isSellable: 1
  - itemId: qst_sanctum_sigil
    currencyType: 0
    buyPrice: 0
    sellPrice: 0
    isSellable: 0
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/ShopItem_CrimsonPotion.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.ShopItemPotion,
    summary: 'ShopItemData asset configuring Crimson Vitality Flask listing (60 Gold buy / 25 Gold sell).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopItemData}, type: 3}
  m_Name: ShopItem_CrimsonPotion
  shopItemId: shop_gen_crimson_potion
  linkedItemDefinition: {fileID: 0}
  itemId: con_crimson_potion
  displayName: Crimson Vitality Flask
  maxStack: 99
  currencyType: 0
  buyPrice: 60
  sellPrice: 25
  isSellable: 1
  stockLimit: -1
  requiredLevel: 1
  isCosmeticSkin: 0
  skinId: 
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/ShopItem_SovereignPlate.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.ShopItemSovereignPlate,
    summary: 'ShopItemData asset configuring Sovereign Abyssal Plate premium listing (80 Diamond, stock 1).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopItemData}, type: 3}
  m_Name: ShopItem_SovereignPlate
  shopItemId: shop_prm_abyssal_plate
  linkedItemDefinition: {fileID: 0}
  itemId: arm_abyssal_chest
  displayName: Sovereign Abyssal Plate
  maxStack: 1
  currencyType: 1
  buyPrice: 80
  sellPrice: 980
  isSellable: 1
  stockLimit: 1
  requiredLevel: 6
  isCosmeticSkin: 0
  skinId: 
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/ShopData_HubGeneral.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.ShopDataHubGeneral,
    summary: 'NPC ShopData for Elara (GeneralMerchant) placed in Hub Plaza.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopData}, type: 3}
  m_Name: ShopData_HubGeneral
  npcId: npc_general_elara
  npcName: Elara, Guild Quartermaster
  merchantType: 0
  placement: 0
  npcDialogue: Stock up on Crimson Flasks and Astral Elixirs before entering the Crimson Crypt.
  isAvailable: 1
  listings:
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopItemPotion}, type: 2}
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/ShopData_DungeonSafeMerchant.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.ShopDataDungeonSafeMerchant,
    summary: 'NPC ShopData for Garrick (MaterialMerchant) placed inside Stage 5 Room_Safe.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopData}, type: 3}
  m_Name: ShopData_DungeonSafeMerchant
  npcId: npc_material_garrick
  npcName: Garrick, Crypt Peddler
  merchantType: 4
  placement: 1
  npcDialogue: Found my lantern inside the Safe Room just in time. Need Forge Stones before facing the Boss?
  isAvailable: 1
  listings:
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopItemPotion}, type: 2}
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/ShopData_PremiumSkins.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.ShopDataPremiumSkins,
    summary: 'NPC ShopData for Vespera (PremiumMerchant) handling Diamond exchanges & Prestige Skins.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopData}, type: 3}
  m_Name: ShopData_PremiumSkins
  npcId: npc_premium_vespera
  npcName: Vespera, Royal Envoy
  merchantType: 5
  placement: 0
  npcDialogue: Astral Diamonds unlock Sovereign relics, Protection Bundles, and exclusive Prestige Transmogs.
  isAvailable: 1
  listings:
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopItemSovereignPlate}, type: 2}
`,
  },
  {
    path: 'Assets/Economy/ScriptableObjects/RewardData_EconomyTables.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.RewardDataEconomyTables,
    summary: 'RewardData SO holding 7 Treasure Chest tiers, 7-day Daily Reward calendar, and Quest reward payouts.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.RewardData}, type: 3}
  m_Name: RewardData_EconomyTables
  treasureTables:
  - tier: 0
    minGold: 120
    maxGold: 210
    diamondChance: 0.12
    minDiamond: 5
    maxDiamond: 10
    guaranteedItemId: con_crimson_potion
    guaranteedItemQuantity: 2
  - tier: 1
    minGold: 260
    maxGold: 420
    diamondChance: 0.35
    minDiamond: 8
    maxDiamond: 18
    guaranteedItemId: upg_forge_stone
    guaranteedItemQuantity: 3
  - tier: 3
    minGold: 900
    maxGold: 1350
    diamondChance: 1
    minDiamond: 30
    maxDiamond: 55
    guaranteedItemId: mat_abyssal_core
    guaranteedItemQuantity: 1
  - tier: 6
    minGold: 1100
    maxGold: 1650
    diamondChance: 1
    minDiamond: 40
    maxDiamond: 75
    guaranteedItemId: mat_abyssal_core
    guaranteedItemQuantity: 2
  dailyCalendar:
  - day: 1
    title: Day 1 Vanguard Stipend
    goldAmount: 400
    diamondAmount: 0
    itemId: 
    itemQuantity: 0
    isRareEquipmentChest: 0
  - day: 2
    title: Day 2 Forge Pack
    goldAmount: 600
    diamondAmount: 0
    itemId: upg_forge_stone
    itemQuantity: 3
    isRareEquipmentChest: 0
  - day: 3
    title: Day 3 Dungeon Ration
    goldAmount: 0
    diamondAmount: 0
    itemId: con_crimson_potion
    itemQuantity: 5
    isRareEquipmentChest: 0
  - day: 4
    title: Day 4 Guild Treasury
    goldAmount: 950
    diamondAmount: 0
    itemId: 
    itemQuantity: 0
    isRareEquipmentChest: 0
  - day: 5
    title: Day 5 Masterwork Materials
    goldAmount: 0
    diamondAmount: 0
    itemId: upg_forge_stone
    itemQuantity: 6
    isRareEquipmentChest: 0
  - day: 6
    title: Day 6 Astral Blessing
    goldAmount: 0
    diamondAmount: 85
    itemId: 
    itemQuantity: 0
    isRareEquipmentChest: 0
  - day: 7
    title: Day 7 Rare Equipment Chest
    goldAmount: 1200
    diamondAmount: 40
    itemId: arm_valiant_cuirass
    itemQuantity: 1
    isRareEquipmentChest: 1
  questRewards:
  - questId: qst_crypt_purge
    title: Purge of Crimson Crypt
    goldReward: 850
    diamondReward: 25
    itemId: upg_forge_stone
    itemQuantity: 4
  - questId: qst_sovereign_fall
    title: Fall of the Abyssal Sovereign
    goldReward: 1600
    diamondReward: 60
    itemId: upg_protection_charm
    itemQuantity: 2
`,
  },

  // =========================================================================
  // PREFABS (Assets/Economy/Prefabs/)
  // =========================================================================
  {
    path: 'Assets/Economy/Prefabs/EconomySystemRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.EconomySystemRigPrefab,
    summary: 'DontDestroyOnLoad master rig combining EconomyManager, CurrencyManager, ShopManager, Purchase/Sell, Rewards, Transactions, and Database.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: EconomySystemRig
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
  - component: {fileID: 100011}
  - component: {fileID: 100012}
  - component: {fileID: 100013}
  - component: {fileID: 100014}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.EconomyManager}, type: 3}
  economyConfig: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.EconomyConfigMaster}, type: 2}
  currencyManager: {fileID: 100004}
  shopManager: {fileID: 100006}
  purchaseManager: {fileID: 100007}
  sellManager: {fileID: 100008}
  treasureRewardManager: {fileID: 100009}
  dailyRewardManager: {fileID: 100010}
  questRewardManager: {fileID: 100011}
  transactionManager: {fileID: 100012}
  economyDatabase: {fileID: 100014}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.CurrencyManager}, type: 3}
  goldConfig: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.CurrencyDataGold}, type: 2}
  diamondConfig: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.CurrencyDataDiamond}, type: 2}
  currencyStorage: {fileID: 100005}
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.CurrencyStorage}, type: 3}
--- !u!114 &100006
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopManager}, type: 3}
  registeredShops:
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopDataHubGeneral}, type: 2}
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopDataDungeonSafeMerchant}, type: 2}
  - {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopDataPremiumSkins}, type: 2}
--- !u!114 &100007
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.PurchaseManager}, type: 3}
  economyDatabase: {fileID: 100014}
  transactionManager: {fileID: 100012}
--- !u!114 &100008
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.SellManager}, type: 3}
  economyDatabase: {fileID: 100014}
  transactionManager: {fileID: 100012}
--- !u!114 &100009
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.TreasureRewardManager}, type: 3}
  treasureRewardData: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.RewardDataEconomyTables}, type: 2}
  economyDatabase: {fileID: 100014}
  transactionManager: {fileID: 100012}
--- !u!114 &100010
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.DailyRewardManager}, type: 3}
  dailyRewardConfig: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.RewardDataEconomyTables}, type: 2}
  economyDatabase: {fileID: 100014}
  transactionManager: {fileID: 100012}
--- !u!114 &100011
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.QuestRewardManager}, type: 3}
  questRewardCatalog: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.RewardDataEconomyTables}, type: 2}
  economyDatabase: {fileID: 100014}
  transactionManager: {fileID: 100012}
--- !u!114 &100012
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.TransactionManager}, type: 3}
  historyStore: {fileID: 100013}
--- !u!114 &100013
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.TransactionHistory}, type: 3}
--- !u!114 &100014
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.EconomyDatabase}, type: 3}
  repository: {fileID: 100015}
--- !u!114 &100015
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.EconomyRepository}, type: 3}
`,
  },
  {
    path: 'Assets/Economy/Prefabs/AndroidEconomyCanvas.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.AndroidEconomyCanvasPrefab,
    summary: 'Responsive 1920x1080 Android Landscape UI Canvas combining Economy HUD, NPC Shop, Daily Calendar, Treasure Popup, and Transaction History.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &200001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: AndroidEconomyCanvas
  m_Layer: 5
  m_IsActive: 1
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  - component: {fileID: 200004}
  - component: {fileID: 200005}
  - component: {fileID: 200006}
  - component: {fileID: 200007}
  - component: {fileID: 200008}
  - component: {fileID: 200009}
--- !u!224 &200002
RectTransform:
  m_GameObject: {fileID: 200001}
--- !u!223 &200003
Canvas:
  m_GameObject: {fileID: 200001}
  m_RenderMode: 0
  m_SortingOrder: 25
--- !u!114 &200004
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: 0cd44c1031e13a943bb63640046fad76, type: 3}
  m_UiScaleMode: 1
  m_ReferenceResolution: {x: 1920, y: 1080}
  m_MatchWidthOrHeight: 0.5
--- !u!114 &200005
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.EconomyUIController}, type: 3}
  shopPanel: {fileID: 200006}
  dailyRewardPanel: {fileID: 200007}
  treasurePanel: {fileID: 200008}
  transactionHistoryPanel: {fileID: 200009}
--- !u!114 &200006
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.ShopUIController}, type: 3}
--- !u!114 &200007
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.DailyRewardUI}, type: 3}
--- !u!114 &200008
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.TreasureRewardUI}, type: 3}
--- !u!114 &200009
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.TransactionHistoryUI}, type: 3}
`,
  },
  {
    path: 'Assets/Economy/Prefabs/NPCMerchant_HubRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE10_ASSET_GUIDS.NPCMerchantHubRigPrefab,
    summary: 'Interactable 3D NPC Merchant prefab with proximity trigger collider and ShopData assignment.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &300001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: NPCMerchant_HubRig
  m_IsActive: 1
  m_Component:
  - component: {fileID: 300002}
  - component: {fileID: 300003}
  - component: {fileID: 300004}
--- !u!4 &300002
Transform:
  m_GameObject: {fileID: 300001}
--- !u!135 &300003
SphereCollider:
  m_GameObject: {fileID: 300001}
  m_IsTrigger: 1
  m_Radius: 2.6
--- !u!114 &300004
MonoBehaviour:
  m_GameObject: {fileID: 300001}
  m_Script: {fileID: 11500000, guid: ${STAGE10_SCRIPT_GUIDS.NPCShop}, type: 3}
  shopData: {fileID: 11400000, guid: ${STAGE10_ASSET_GUIDS.ShopDataHubGeneral}, type: 2}
  interactionPrompt: Trade with Elara
  isCurrentlyAvailable: 1
`,
  },

  // =========================================================================
  // GITHUB DOCUMENTATION & TESTING GUIDES (Tahap 10)
  // =========================================================================
  {
    path: 'EconomySystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Master architecture overview for Stage 10 RPG Economy & Currency System and Stage 1-9 integration.',
    content: `# EconomySystemDocumentation — Tahap 10 (RPG Economy & Currency System)

Sistem ekonomi RPG modular dan server-authoritative untuk **Laplace** (\`com.laplace.game\`, Unity 2022.3 LTS + URP + Android Landscape).

## 1. Dua Mata Uang Terpisah
- **Gold (\`CurrencyType.Gold\`)**: Mata uang utama (maksimal \`99,999,999\`) yang diperoleh dari monster (Tahap 7), dungeon (Tahap 5), quest, dan peti harta; disinkronkan secara otomatis dengan \`InventoryManager\` (Tahap 9) untuk upgrade dan ekspansi tas.
- **Diamond (\`CurrencyType.Diamond\`)**: Mata uang premium (maksimal \`9,999,999\`) yang diperoleh dari Daily Reward hari ke-6 & ke-7, peti tier tinggi, serta quest resmi.

## 2. Arsitektur Script (\`Assets/Scripts/Economy/\` — 30 Script)
| Folder | Scripts |
| :--- | :--- |
| \`Core/\` | \`EconomyManager\`, \`EconomyConfig\`, \`EconomyValidator\` |
| \`Currency/\` | \`CurrencyManager\`, \`CurrencyData\`, \`CurrencyStorage\`, \`CurrencyNetworkSync\` |
| \`Shop/\` | \`NPCShop\`, \`ShopManager\`, \`ShopData\`, \`ShopItemData\`, \`PurchaseManager\`, \`SellManager\` |
| \`Rewards/\` | \`TreasureRewardManager\`, \`DailyRewardManager\`, \`QuestRewardManager\`, \`RewardData\` |
| \`Transactions/\` | \`TransactionManager\`, \`TransactionData\`, \`TransactionHistory\`, \`TransactionValidator\` |
| \`Database/\` | \`EconomyDatabase\`, \`EconomyRepository\` |
| \`UI/\` | \`EconomyUIController\`, \`ShopUIController\`, \`DailyRewardUI\`, \`TreasureRewardUI\`, \`TransactionHistoryUI\` |
| \`Utilities/\` | \`EconomyFormatter\`, \`CurrencyCalculator\` |
`,
  },
  {
    path: 'NPCShopSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Inspector guide for placing all 6 NPC Merchant types in Hub Plaza and Dungeon Safe Room.',
    content: `# NPCShopSetupGuide — Setup 6 Jenis NPC Merchant di Unity

## 1. Jenis NPC Merchant yang Tersedia
1. **GeneralMerchant** (\`Elara\`) — Hub Plaza (Consumables & Enhancement Stones)
2. **WeaponMerchant** (\`Vorn\`) — Hub Plaza (Class Weapons Tahap 9)
3. **ArmorMerchant** (\`Seraphina\`) — Hub Plaza (Armor, Helmet, Gloves, Boots)
4. **AccessoryMerchant** (\`Lyra\`) — Hub Atelier (Ring, Necklace, Bracelet, Earrings)
5. **MaterialMerchant** (\`Garrick\`) — Dungeon \`Room_Safe\` (Upgrade Stones & Protection Sigils)
6. **PremiumMerchant** (\`Vespera\`) — Royal Pavilion (Diamond Skins & Relic Gear)

## 2. Cara Pasang di Scene (\`Lobby3DScene\` & \`DungeonScene\`)
1. Drag \`Assets/Economy/Prefabs/NPCMerchant_HubRig.prefab\` ke Hub atau ke dalam prefab \`Room_Safe.prefab\`.
2. Buat aset \`ShopData\` (\`Create → Laplace → Economy → NPC Shop Data\`) dan hubungkan daftar \`ShopItemData\`.
3. \`NPCShop.cs\` mengimplementasikan \`IInteractable\` dari Tahap 5 (\`InteractionDetector\`), sehingga tombol interaksi Android otomatis membuka \`ShopUIController\`.
`,
  },
  {
    path: 'CurrencyConfigGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Configuration manual for Gold/Diamond limits, price overrides, and Inventory Gold synchronization.',
    content: `# CurrencyConfigGuide — Konfigurasi Gold & Diamond

1. Buka \`Assets/Economy/ScriptableObjects/CurrencyData_Gold.asset\` dan \`CurrencyData_Diamond.asset\`.
2. Atur \`maxBalance\` dan ikon UI Android. Nilai awal (\`starterGold = 1850\`, \`starterDiamond = 120\`) dikunci oleh aturan Firestore \`isValidEconomyWalletCreate\` agar client tidak dapat memalsukan saldo awal.
3. Seluruh transaksi Upgrade Equipment Tahap 9 dan Buy/Sell NPC Shop Tahap 10 memakai saldo Gold yang sama tanpa desync.
`,
  },
  {
    path: 'EconomyDatabaseGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Cloud Firestore schema, Eight Pillars security rules, and atomic Cloud Functions documentation for Stage 10.',
    content: `# EconomyDatabaseGuide — Firestore Collections & Cloud Functions

## Koleksi Firestore (\`users/{uid}/...\`)
- \`economyWallet/summary\`: \`gold\`, \`diamond\`, \`playerId\`, \`updatedAt\` (mutasi client \`update/delete: false\`).
- \`dailyRewardProgress/active\`: \`currentStreakDay\`, \`lastClaimUtcDay\`, \`claimedDaysInCycle\`.
- \`treasureClaims/{chestKey}\`: Catatan klaim peti satu kali agar reconnect tidak menggandakan hadiah.
- \`shopTransactions/{txId}\` & \`transactionHistory/{txId}\`: Buku besar audit permanen (\`Buy\`, \`Sell\`, \`TreasureReward\`, \`DailyReward\`, \`QuestReward\`, \`DungeonReward\`, \`CurrencyAdjustment\`).

## Cloud Functions (\`Firebase/functions/index.js\`)
- \`processShopPurchaseServer\`
- \`processShopSellServer\`
- \`claimDailyRewardServer\`
- \`claimTreasureChestEconomyServer\`
`,
  },
  {
    path: 'RewardConfigurationGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Configuration reference for 7 Treasure Chest tiers, 7-Day Daily Calendar, and IQuestCompletionProvider.',
    content: `# RewardConfigurationGuide — Treasure, Daily & Quest Rewards

## 1. Treasure Chest (7 Tier)
Dikonfigurasi di \`RewardData_EconomyTables.asset\`:
\`Normal\`, \`Rare\`, \`Epic\`, \`Legendary\`, \`DungeonCompletion\`, \`SecretRoom\`, dan \`Boss\`.

## 2. Daily Reward (Siklus 7 Hari — UTC Server Clock)
- Hari 1: 400 Gold
- Hari 2: 600 Gold + 3x Arcane Enhancement Stone
- Hari 3: 5x Crimson Vitality Flask + 3x Astral Mana Elixir
- Hari 4: 950 Gold
- Hari 5: 6x Arcane Enhancement Stone + 2x Sovereign Protection Sigil
- Hari 6: 85 Diamond
- Hari 7: Rare Equipment Chest (1,200 Gold + 40 Diamond + Valiant Sanctum Cuirass)

Jika pemain melewatkan 1 hari penuh (UTC), \`evaluateDailyClaimStatus\` otomatis me-reset streak ke Hari 1.

## 3. Quest Reward Integration (\`IQuestCompletionProvider\`)
\`QuestRewardManager\` tidak pernah memalsukan quest selesai. Hadiah hanya dicairkan jika \`IsQuestCompletedOnServer(questId)\` mengembalikan \`true\` dari server.
`,
  },
  {
    path: 'EconomyMultiplayerGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'NGO NetworkVariable sync, rate-limiting, idempotent txId protection, and reconnect resilience guide.',
    content: `# EconomyMultiplayerGuide — Validasi Server & Keamanan Transaksi

1. **\`CurrencyNetworkSync.cs\`**: Menggunakan \`NetworkVariableReadPermission.Owner\` agar saldo pemain tidak dibocorkan ke pemain lain di dalam room dungeon.
2. **Idempotency (\`txId\`)**: Setiap permintaan beli/jual menyertakan \`txId\` unik. Permintaan ulang akibat jitter jaringan ditolak dengan aman oleh server.
3. **Anti-Tamper**: Harga beli, harga jual, waktu UTC harian, dan kelayakan klaim peti ditentukan 100% di server.
`,
  },
  {
    path: 'EconomyTestingGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Comprehensive 17-case verification checklist covering dual currencies, shops, rewards, persistence, and server security.',
    content: `# EconomyTestingGuide — 17 Test Cases Verifikasi Tahap 10

1. **Test 1 — Mata Uang Terpisah**: Pastikan saldo Gold dan Diamond tersimpan terpisah dan tidak saling menimpa.
2. **Test 2 — Persistence Saldo**: Beli/jual item lalu logout dan login ulang; pastikan saldo Gold & Diamond tetap tersimpan dari backend.
3. **Test 3 — Pembelian Item NPC Shop**: Beli potion/equipment; pastikan Gold berkurang sesuai harga server, item masuk Inventory Tahap 9, dan \`TransactionHistory\` bertambah.
4. **Test 4 — Pembelian Saldo Tidak Cukup**: Coba beli item saat Gold/Diamond kurang; pastikan server menolak tanpa mengurangi saldo atau menambah item.
5. **Test 5 — Pembelian Inventory Penuh**: Penuhi seluruh slot bag Tahap 9 lalu coba beli item baru; pastikan transaksi ditolak dan saldo tetap utuh.
6. **Test 6 — Pembelian Multi-Quantity**: Beli \`3x\` Crimson Flask sekaligus; pastikan total harga dikalikan kuantitas dengan tepat dan masuk stack bag.
7. **Test 7 — Penjualan Item**: Jual item normal dari Inventory; pastikan item berkurang/hilang dan Gold bertambah sesuai harga jual server.
8. **Test 8 — Proteksi Penjualan Item Terpasang**: Coba jual weapon/armor yang sedang equipped; pastikan ditolak sampai di-unequip.
9. **Test 9 — Proteksi Penjualan Item Locked & Quest**: Coba jual item \`isLocked = true\` atau kategori \`QuestItems\`; pastikan ditolak.
10. **Test 10 — Klaim Treasure Chest Dungeon**: Buka chest di Dungeon; pastikan hadiah Gold/Diamond/Item masuk Inventory & tercatat di \`TransactionHistory\`.
11. **Test 11 — Proteksi Klaim Ulang Chest**: Coba klaim chest dengan \`chestKey\` yang sama atau setelah reconnect; pastikan ditolak.
12. **Test 12 — Klaim Daily Reward**: Klaim hadiah harian Day 1; pastikan masuk saldo/inventory dan status hari berubah menjadi Claimed.
13. **Test 13 — Proteksi Double Claim Harian**: Klaim lagi di hari UTC yang sama (termasuk ubah jam perangkat); pastikan server UTC menolak klaim ganda.
14. **Test 14 — Missed Day Reset Streak**: Uji selisih >= 2 hari UTC pada \`evaluateDailyClaimStatus\`; pastikan streak reset ke Day 1 dengan bersih.
15. **Test 15 — Quest Reward Validation Gate**: Coba klaim quest yang belum diselesaikan di server; pastikan ditolak oleh \`IQuestCompletionProvider\`. Hanya quest yang benar-benar selesai di server (mis. mengalahkan Malakor di room multiplayer) yang bisa diklaim.
16. **Test 16 — Transaction History Audit**: Pastikan seluruh transaksi \`Buy\`, \`Sell\`, \`TreasureReward\`, \`DailyReward\`, \`QuestReward\`, dan \`Upgrade\` tercatat lengkap dengan saldo sebelum & sesudah.
17. **Test 17 — Integritas UI Android Landscape**: Verifikasi popup konfirmasi beli/jual, counter mata uang, dan tabel riwayat tidak tumpang tindih atau terpotong.
`,
  },
];

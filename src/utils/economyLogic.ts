export type CurrencyId = 'gold' | 'diamond';

export type NpcMerchantType =
  | 'GeneralMerchant'
  | 'WeaponMerchant'
  | 'ArmorMerchant'
  | 'AccessoryMerchant'
  | 'MaterialMerchant'
  | 'PremiumMerchant';

export type MerchantLocationId = 'HubPlaza' | 'DungeonSafeRoom';

export type TreasureChestTier =
  | 'Normal'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'DungeonCompletion'
  | 'SecretRoom'
  | 'Boss';

export type EconomyTransactionType =
  | 'Buy'
  | 'Sell'
  | 'TreasureReward'
  | 'DailyReward'
  | 'QuestReward'
  | 'DungeonReward'
  | 'CurrencyAdjustment';

export type EconomyTransactionStatus = 'Committed' | 'Rejected';

export interface CurrencyConfig {
  currencyId: CurrencyId;
  name: string;
  description: string;
  currencyType: 'Primary' | 'Premium';
  maxBalance: number;
  starterBalance: number;
  accentHex: string;
}

export interface PlayerWalletState {
  playerId: string;
  gold: number;
  diamond: number;
  updatedAtMs: number;
}

export interface ShopItemListing {
  shopItemId: string;
  npcId: string;
  itemId: string;
  itemName: string;
  description: string;
  category: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  currencyId: CurrencyId;
  buyPrice: number;
  sellPrice: number;
  maxStack: number;
  stockLimit: number; // -1 = unlimited
  requiredLevel: number;
  allowedClasses: string[] | 'All';
  isSellable: boolean;
  isCosmeticSkin?: boolean;
  skinId?: string;
}

export interface NpcMerchantProfile {
  npcId: string;
  name: string;
  title: string;
  merchantType: NpcMerchantType;
  location: MerchantLocationId;
  dialogue: string;
  greetingTag: string;
  accentHex: string;
  cloakHex: string;
  isAvailable: boolean;
  listings: ShopItemListing[];
}

export interface TreasureLootItemGrant {
  itemId: string;
  itemName: string;
  quantity: number;
  chance: number;
}

export interface TreasureTierConfig {
  tier: TreasureChestTier;
  label: string;
  goldMin: number;
  goldMax: number;
  diamondChance: number;
  diamondMin: number;
  diamondMax: number;
  guaranteedItem: TreasureLootItemGrant;
  bonusPool: TreasureLootItemGrant[];
}

export interface DailyRewardDaySpec {
  day: number; // 1..7
  label: string;
  description: string;
  goldAmount: number;
  diamondAmount: number;
  itemId?: string;
  itemName?: string;
  itemQuantity?: number;
  bonusItemId?: string;
  bonusItemName?: string;
  bonusItemQuantity?: number;
  isChestMilestone?: boolean;
}

export interface DailyRewardProgressState {
  currentStreakDay: number; // 1..7 next or current cycle day
  completedCycles: number;
  lastClaimUtcDay: string | null; // YYYY-MM-DD
  claimedDaysInCycle: number[];
  totalClaims: number;
}

export interface QuestRewardSpec {
  questId: string;
  title: string;
  description: string;
  goldReward: number;
  diamondReward: number;
  itemId?: string;
  itemName?: string;
  itemQuantity?: number;
}

export interface EconomyTransactionRecord {
  txId: string;
  playerId: string;
  transactionType: EconomyTransactionType;
  currencyType: CurrencyId;
  amount: number; // positive credit, negative debit
  previousBalance: number;
  newBalance: number;
  itemId: string;
  itemName: string;
  quantity: number;
  timestampMs: number;
  status: EconomyTransactionStatus;
  sourceTag: string;
  note: string;
}

export interface EconomySnapshot {
  playerId: string;
  wallet: PlayerWalletState;
  dailyProgress: DailyRewardProgressState;
  claimedTreasureKeys: string[];
  verifiedCompletedQuestIds: string[];
  claimedQuestIds: string[];
  shopStockById: Record<string, number>;
  transactions: EconomyTransactionRecord[];
  serverTimeMs: number;
  nextDailyResetMs: number;
}

export const CURRENCY_CONFIGS: Record<CurrencyId, CurrencyConfig> = {
  gold: {
    currencyId: 'gold',
    name: 'Gold',
    description:
      'Primary realm currency earned from monsters, dungeon clears, quests, and chests. Used for gear, potions, bag expansion, and equipment upgrades.',
    currencyType: 'Primary',
    maxBalance: 99_999_999,
    starterBalance: 1850,
    accentHex: '#D97706',
  },
  diamond: {
    currencyId: 'diamond',
    name: 'Diamond',
    description:
      'Premium astral crystal earned from achievements, 7-day milestones, rare chests, and configured events. Used for premium cosmetics and mythic relics.',
    currencyType: 'Premium',
    maxBalance: 9_999_999,
    starterBalance: 120,
    accentHex: '#0284C7',
  },
};

export const NPC_MERCHANTS: NpcMerchantProfile[] = [
  {
    npcId: 'npc_general_elara',
    name: 'Elara, Guild Quartermaster',
    title: 'General Merchant',
    merchantType: 'GeneralMerchant',
    location: 'HubPlaza',
    dialogue:
      'Stock up on Crimson Flasks and Astral Elixirs before entering the Crimson Crypt, adventurer.',
    greetingTag: 'Hub Plaza · Supplies & Potions',
    accentHex: '#059669',
    cloakHex: '#1E3A2F',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_gen_crimson_potion',
        npcId: 'npc_general_elara',
        itemId: 'con_crimson_potion',
        itemName: 'Crimson Vitality Flask',
        description: 'Restores 350 HP immediately inside dungeon combat or co-op raids.',
        category: 'Consumables',
        rarity: 'Common',
        currencyId: 'gold',
        buyPrice: 60,
        sellPrice: 25,
        maxStack: 99,
        stockLimit: -1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_gen_mana_elixir',
        npcId: 'npc_general_elara',
        itemId: 'con_mana_elixir',
        itemName: 'Astral Mana Elixir',
        description: 'Restores 140 Mana and 40 Stamina for sustained skill rotations.',
        category: 'Consumables',
        rarity: 'Uncommon',
        currencyId: 'gold',
        buyPrice: 90,
        sellPrice: 38,
        maxStack: 99,
        stockLimit: -1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_gen_forge_stone',
        npcId: 'npc_general_elara',
        itemId: 'upg_forge_stone',
        itemName: 'Arcane Enhancement Stone',
        description: 'Essential forge catalyst for Equipment Upgrades.',
        category: 'UpgradeMaterials',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 150,
        sellPrice: 65,
        maxStack: 999,
        stockLimit: 30,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
    ],
  },
  {
    npcId: 'npc_weapon_vorn',
    name: 'Vorn, Ironhand Smith',
    title: 'Weapon Merchant',
    merchantType: 'WeaponMerchant',
    location: 'HubPlaza',
    dialogue:
      'Every blade, bow, and catalyst here is balanced for Sanctum combat. Mind your class mastery!',
    greetingTag: 'Hub Forge · Class Weapons',
    accentHex: '#DC2626',
    cloakHex: '#451A1A',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_wpn_iron_sword',
        npcId: 'npc_weapon_vorn',
        itemId: 'wpn_iron_sword',
        itemName: 'Vanguard Steel Sword',
        description: 'Reliable Warrior one-handed steel blade.',
        category: 'Weapons',
        rarity: 'Common',
        currencyId: 'gold',
        buyPrice: 260,
        sellPrice: 120,
        maxStack: 1,
        stockLimit: -1,
        requiredLevel: 1,
        allowedClasses: ['warrior'],
        isSellable: true,
      },
      {
        shopItemId: 'shop_wpn_shadow_dagger',
        npcId: 'npc_weapon_vorn',
        itemId: 'wpn_shadow_dagger',
        itemName: 'Obsidian Fang Dagger',
        description: 'High-tempo critical dagger for Rogue assassins.',
        category: 'Weapons',
        rarity: 'Uncommon',
        currencyId: 'gold',
        buyPrice: 540,
        sellPrice: 260,
        maxStack: 1,
        stockLimit: 5,
        requiredLevel: 1,
        allowedClasses: ['rogue'],
        isSellable: true,
      },
      {
        shopItemId: 'shop_wpn_astral_staff',
        npcId: 'npc_weapon_vorn',
        itemId: 'wpn_astral_staff',
        itemName: 'Astral Catalyst Staff',
        description: 'Arcane staff boosting spell burst and mana recovery.',
        category: 'Weapons',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 880,
        sellPrice: 420,
        maxStack: 1,
        stockLimit: 3,
        requiredLevel: 1,
        allowedClasses: ['mage'],
        isSellable: true,
      },
      {
        shopItemId: 'shop_wpn_zephyr_bow',
        npcId: 'npc_weapon_vorn',
        itemId: 'wpn_zephyr_bow',
        itemName: 'Zephyr Gale Bow',
        description: 'Frost-infused recurve bow tuned for Archer crit volleys.',
        category: 'Weapons',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 860,
        sellPrice: 410,
        maxStack: 1,
        stockLimit: 3,
        requiredLevel: 1,
        allowedClasses: ['archer'],
        isSellable: true,
      },
      {
        shopItemId: 'shop_wpn_crimson_greatsword',
        npcId: 'npc_weapon_vorn',
        itemId: 'wpn_crimson_greatsword',
        itemName: 'Crimson Bastion Greatsword',
        description: 'Epic ember-vein greatsword forged for Boss encounters.',
        category: 'Weapons',
        rarity: 'Epic',
        currencyId: 'gold',
        buyPrice: 1450,
        sellPrice: 640,
        maxStack: 1,
        stockLimit: 2,
        requiredLevel: 1,
        allowedClasses: ['warrior'],
        isSellable: true,
      },
    ],
  },
  {
    npcId: 'npc_armor_seraphina',
    name: 'Seraphina, Bastion Armorer',
    title: 'Armor Merchant',
    merchantType: 'ArmorMerchant',
    location: 'HubPlaza',
    dialogue:
      'Dungeon traps and Sovereign cleaves punish the unarmored. Reinforce every slot.',
    greetingTag: 'Hub Citadel · Armor & Greaves',
    accentHex: '#2563EB',
    cloakHex: '#1E293B',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_arm_sentinel_helm',
        npcId: 'npc_armor_seraphina',
        itemId: 'hlm_sentinel_helm',
        itemName: 'Sentinel Crest Helmet',
        description: 'Reinforced helm reducing incoming critical spikes.',
        category: 'Helmet',
        rarity: 'Uncommon',
        currencyId: 'gold',
        buyPrice: 460,
        sellPrice: 210,
        maxStack: 1,
        stockLimit: 5,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_arm_windstrider_boots',
        npcId: 'npc_armor_seraphina',
        itemId: 'bot_windstrider_greaves',
        itemName: 'Windstrider Sabatons',
        description: 'Agile dungeon boots granting sprint speed and stamina.',
        category: 'Boots',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 680,
        sellPrice: 320,
        maxStack: 1,
        stockLimit: 4,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_arm_valiant_cuirass',
        npcId: 'npc_armor_seraphina',
        itemId: 'arm_valiant_cuirass',
        itemName: 'Valiant Sanctum Cuirass',
        description: 'Tempered dungeon chestplate with high HP and ward.',
        category: 'Armor',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 780,
        sellPrice: 360,
        maxStack: 1,
        stockLimit: 4,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_arm_phantom_grips',
        npcId: 'npc_armor_seraphina',
        itemId: 'glv_phantom_grips',
        itemName: 'Phantom Strike Gauntlets',
        description: 'Articulated battle gloves enhancing attack tempo.',
        category: 'Gloves',
        rarity: 'Epic',
        currencyId: 'gold',
        buyPrice: 1050,
        sellPrice: 480,
        maxStack: 1,
        stockLimit: 2,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
    ],
  },
  {
    npcId: 'npc_accessory_lyra',
    name: 'Lyra, Astral Jeweler',
    title: 'Accessory Merchant',
    merchantType: 'AccessoryMerchant',
    location: 'HubPlaza',
    dialogue:
      'Rings, necklaces, and ear-charms awaken hidden synergies across your build.',
    greetingTag: 'Hub Atelier · Relics & Jewelry',
    accentHex: '#7C3AED',
    cloakHex: '#311B52',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_acc_bracelet_guardian',
        npcId: 'npc_accessory_lyra',
        itemId: 'acc_bracelet_guardian',
        itemName: 'Obsidian Ward Bracelet',
        description: 'Cuff offering elemental resistance and bonus vitality.',
        category: 'Accessories',
        rarity: 'Uncommon',
        currencyId: 'gold',
        buyPrice: 480,
        sellPrice: 220,
        maxStack: 1,
        stockLimit: 4,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_acc_earrings_zephyr',
        npcId: 'npc_accessory_lyra',
        itemId: 'acc_earrings_zephyr',
        itemName: 'Zephyr Whisper Earrings',
        description: 'Increases movement speed and critical chance.',
        category: 'Accessories',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 760,
        sellPrice: 350,
        maxStack: 1,
        stockLimit: 3,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_acc_necklace_mana',
        npcId: 'npc_accessory_lyra',
        itemId: 'acc_necklace_mana',
        itemName: 'Aether Tide Necklace',
        description: 'Accelerates cooldown recovery and mana regeneration.',
        category: 'Accessories',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 840,
        sellPrice: 390,
        maxStack: 1,
        stockLimit: 3,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_acc_ring_embers',
        npcId: 'npc_accessory_lyra',
        itemId: 'acc_ring_embers',
        itemName: 'Ring of Crimson Embers',
        description: 'Signet ring boosting monster damage and critical strikes.',
        category: 'Accessories',
        rarity: 'Epic',
        currencyId: 'gold',
        buyPrice: 980,
        sellPrice: 440,
        maxStack: 1,
        stockLimit: 2,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
    ],
  },
  {
    npcId: 'npc_material_garrick',
    name: 'Garrick, Crypt Peddler',
    title: 'Material Merchant',
    merchantType: 'MaterialMerchant',
    location: 'DungeonSafeRoom',
    dialogue:
      'Found my lantern inside the Safe Room just in time. Need Forge Stones or Protection Sigils before facing the Boss?',
    greetingTag: 'Dungeon Safe Room · Forge & Salvage',
    accentHex: '#D97706',
    cloakHex: '#3B2818',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_mat_crypt_bone',
        npcId: 'npc_material_garrick',
        itemId: 'mat_crypt_bone',
        itemName: 'Ancient Crypt Shard',
        description: 'Raw monster bone shard salvaged from Crypt patrols.',
        category: 'Materials',
        rarity: 'Common',
        currencyId: 'gold',
        buyPrice: 40,
        sellPrice: 15,
        maxStack: 999,
        stockLimit: -1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_mat_forge_stone',
        npcId: 'npc_material_garrick',
        itemId: 'upg_forge_stone',
        itemName: 'Arcane Enhancement Stone',
        description: 'Catalyst required to upgrade weapons and armor safely.',
        category: 'UpgradeMaterials',
        rarity: 'Rare',
        currencyId: 'gold',
        buyPrice: 135,
        sellPrice: 65,
        maxStack: 999,
        stockLimit: 50,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_mat_protection_charm',
        npcId: 'npc_material_garrick',
        itemId: 'upg_protection_charm',
        itemName: 'Sovereign Protection Sigil',
        description: 'Prevents upgrade level loss on failed high-tier enhancements.',
        category: 'UpgradeMaterials',
        rarity: 'Epic',
        currencyId: 'gold',
        buyPrice: 590,
        sellPrice: 280,
        maxStack: 50,
        stockLimit: 6,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_mat_safe_potion',
        npcId: 'npc_material_garrick',
        itemId: 'con_crimson_potion',
        itemName: 'Crimson Vitality Flask',
        description: 'Emergency Safe Room restock before the Boss chamber.',
        category: 'Consumables',
        rarity: 'Common',
        currencyId: 'gold',
        buyPrice: 65,
        sellPrice: 25,
        maxStack: 99,
        stockLimit: -1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
    ],
  },
  {
    npcId: 'npc_premium_vespera',
    name: 'Vespera, Royal Envoy',
    title: 'Premium Merchant',
    merchantType: 'PremiumMerchant',
    location: 'HubPlaza',
    dialogue:
      'Astral Diamonds unlock Sovereign relics, Protection Bundles, and exclusive Prestige Transmogs.',
    greetingTag: 'Royal Pavilion · Diamond Exchange',
    accentHex: '#0284C7',
    cloakHex: '#0F2942',
    isAvailable: true,
    listings: [
      {
        shopItemId: 'shop_prm_protection_sigil',
        npcId: 'npc_premium_vespera',
        itemId: 'upg_protection_charm',
        itemName: 'Sovereign Protection Sigil',
        description: 'Premium sigil protecting high-level equipment upgrades.',
        category: 'UpgradeMaterials',
        rarity: 'Epic',
        currencyId: 'diamond',
        buyPrice: 25,
        sellPrice: 280,
        maxStack: 50,
        stockLimit: 10,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_prm_abyssal_plate',
        npcId: 'npc_premium_vespera',
        itemId: 'arm_abyssal_chest',
        itemName: 'Sovereign Abyssal Plate',
        description: 'Legendary chestplate forged from Malakor core fragments.',
        category: 'Armor',
        rarity: 'Legendary',
        currencyId: 'diamond',
        buyPrice: 80,
        sellPrice: 980,
        maxStack: 1,
        stockLimit: 1,
        requiredLevel: 6,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_prm_heart_seal',
        npcId: 'npc_premium_vespera',
        itemId: 'acc_crest_sovereign',
        itemName: 'Heart of Laplace Seal',
        description: 'Mythic relic amplifying Boss damage and skill cooldowns.',
        category: 'Accessories',
        rarity: 'Mythic',
        currencyId: 'diamond',
        buyPrice: 110,
        sellPrice: 1600,
        maxStack: 1,
        stockLimit: 1,
        requiredLevel: 5,
        allowedClasses: 'All',
        isSellable: true,
      },
      {
        shopItemId: 'shop_prm_skin_void_eclipse',
        npcId: 'npc_premium_vespera',
        itemId: 'skin_wpn_void_eclipse',
        itemName: 'Void Eclipse Transmog Skin',
        description: 'Cosmetic weapon skin (no stat bonus). Unlocks permanently in Wardrobe.',
        category: 'Cosmetics',
        rarity: 'Mythic',
        currencyId: 'diamond',
        buyPrice: 45,
        sellPrice: 0,
        maxStack: 1,
        stockLimit: 1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: false,
        isCosmeticSkin: true,
        skinId: 'skin_wpn_void_eclipse',
      },
      {
        shopItemId: 'shop_prm_skin_sanctum_aureole',
        npcId: 'npc_premium_vespera',
        itemId: 'skin_acc_aureole',
        itemName: 'Sanctum Aureole Halo Skin',
        description: 'Spinning golden relic sigil cosmetic (visual only).',
        category: 'Cosmetics',
        rarity: 'Legendary',
        currencyId: 'diamond',
        buyPrice: 35,
        sellPrice: 0,
        maxStack: 1,
        stockLimit: 1,
        requiredLevel: 1,
        allowedClasses: 'All',
        isSellable: false,
        isCosmeticSkin: true,
        skinId: 'skin_acc_aureole',
      },
    ],
  },
];

export const TREASURE_CHEST_TABLES: Record<TreasureChestTier, TreasureTierConfig> = {
  Normal: {
    tier: 'Normal',
    label: 'Normal Dungeon Chest',
    goldMin: 120,
    goldMax: 210,
    diamondChance: 0.12,
    diamondMin: 5,
    diamondMax: 10,
    guaranteedItem: { itemId: 'con_crimson_potion', itemName: 'Crimson Vitality Flask', quantity: 2, chance: 1 },
    bonusPool: [
      { itemId: 'mat_crypt_bone', itemName: 'Ancient Crypt Shard', quantity: 3, chance: 0.75 },
      { itemId: 'upg_forge_stone', itemName: 'Arcane Enhancement Stone', quantity: 1, chance: 0.4 },
    ],
  },
  Rare: {
    tier: 'Rare',
    label: 'Rare Vault Chest',
    goldMin: 260,
    goldMax: 420,
    diamondChance: 0.35,
    diamondMin: 8,
    diamondMax: 18,
    guaranteedItem: { itemId: 'upg_forge_stone', itemName: 'Arcane Enhancement Stone', quantity: 3, chance: 1 },
    bonusPool: [
      { itemId: 'hlm_sentinel_helm', itemName: 'Sentinel Crest Helmet', quantity: 1, chance: 0.45 },
      { itemId: 'con_mana_elixir', itemName: 'Astral Mana Elixir', quantity: 3, chance: 0.8 },
    ],
  },
  Epic: {
    tier: 'Epic',
    label: 'Epic Sanctum Coffer',
    goldMin: 480,
    goldMax: 720,
    diamondChance: 0.65,
    diamondMin: 15,
    diamondMax: 30,
    guaranteedItem: { itemId: 'upg_protection_charm', itemName: 'Sovereign Protection Sigil', quantity: 1, chance: 1 },
    bonusPool: [
      { itemId: 'acc_ring_embers', itemName: 'Ring of Crimson Embers', quantity: 1, chance: 0.45 },
      { itemId: 'glv_phantom_grips', itemName: 'Phantom Strike Gauntlets', quantity: 1, chance: 0.4 },
    ],
  },
  Legendary: {
    tier: 'Legendary',
    label: 'Legendary Sovereign Chest',
    goldMin: 900,
    goldMax: 1350,
    diamondChance: 1.0,
    diamondMin: 30,
    diamondMax: 55,
    guaranteedItem: { itemId: 'mat_abyssal_core', itemName: 'Abyssal Sovereign Core', quantity: 1, chance: 1 },
    bonusPool: [
      { itemId: 'arm_abyssal_chest', itemName: 'Sovereign Abyssal Plate', quantity: 1, chance: 0.55 },
      { itemId: 'wpn_sunlance_spear', itemName: 'Valkyrie Sanctum Spear', quantity: 1, chance: 0.45 },
    ],
  },
  DungeonCompletion: {
    tier: 'DungeonCompletion',
    label: 'Dungeon Completion Chest',
    goldMin: 600,
    goldMax: 850,
    diamondChance: 1.0,
    diamondMin: 20,
    diamondMax: 35,
    guaranteedItem: { itemId: 'upg_forge_stone', itemName: 'Arcane Enhancement Stone', quantity: 4, chance: 1 },
    bonusPool: [
      { itemId: 'arm_valiant_cuirass', itemName: 'Valiant Sanctum Cuirass', quantity: 1, chance: 0.5 },
      { itemId: 'bot_windstrider_greaves', itemName: 'Windstrider Sabatons', quantity: 1, chance: 0.5 },
    ],
  },
  SecretRoom: {
    tier: 'SecretRoom',
    label: 'Hidden Secret Room Chest',
    goldMin: 520,
    goldMax: 780,
    diamondChance: 0.9,
    diamondMin: 25,
    diamondMax: 45,
    guaranteedItem: { itemId: 'acc_necklace_mana', itemName: 'Aether Tide Necklace', quantity: 1, chance: 1 },
    bonusPool: [
      { itemId: 'upg_protection_charm', itemName: 'Sovereign Protection Sigil', quantity: 2, chance: 0.7 },
    ],
  },
  Boss: {
    tier: 'Boss',
    label: 'Final Boss Trophy Chest',
    goldMin: 1100,
    goldMax: 1650,
    diamondChance: 1.0,
    diamondMin: 40,
    diamondMax: 75,
    guaranteedItem: { itemId: 'mat_abyssal_core', itemName: 'Abyssal Sovereign Core', quantity: 2, chance: 1 },
    bonusPool: [
      { itemId: 'acc_crest_sovereign', itemName: 'Heart of Laplace Seal', quantity: 1, chance: 0.45 },
      { itemId: 'wpn_nightshade_blades', itemName: 'Twin Nightshade Dual Blades', quantity: 1, chance: 0.35 },
    ],
  },
};

export const DAILY_REWARD_CALENDAR: DailyRewardDaySpec[] = [
  {
    day: 1,
    label: 'Day 1 · Vanguard Stipend',
    description: '400 Gold to prepare supplies.',
    goldAmount: 400,
    diamondAmount: 0,
  },
  {
    day: 2,
    label: 'Day 2 · Forge Pack',
    description: '600 Gold + 3x Arcane Enhancement Stone.',
    goldAmount: 600,
    diamondAmount: 0,
    itemId: 'upg_forge_stone',
    itemName: 'Arcane Enhancement Stone',
    itemQuantity: 3,
  },
  {
    day: 3,
    label: 'Day 3 · Dungeon Ration',
    description: '5x Crimson Vitality Flask + 3x Astral Mana Elixir.',
    goldAmount: 0,
    diamondAmount: 0,
    itemId: 'con_crimson_potion',
    itemName: 'Crimson Vitality Flask',
    itemQuantity: 5,
    bonusItemId: 'con_mana_elixir',
    bonusItemName: 'Astral Mana Elixir',
    bonusItemQuantity: 3,
  },
  {
    day: 4,
    label: 'Day 4 · Guild Treasury',
    description: '950 Gold coin grant.',
    goldAmount: 950,
    diamondAmount: 0,
  },
  {
    day: 5,
    label: 'Day 5 · Masterwork Materials',
    description: '6x Arcane Enhancement Stone + 2x Sovereign Protection Sigil.',
    goldAmount: 0,
    diamondAmount: 0,
    itemId: 'upg_forge_stone',
    itemName: 'Arcane Enhancement Stone',
    itemQuantity: 6,
    bonusItemId: 'upg_protection_charm',
    bonusItemName: 'Sovereign Protection Sigil',
    bonusItemQuantity: 2,
  },
  {
    day: 6,
    label: 'Day 6 · Astral Blessing',
    description: '85 Diamonds for the Royal Pavilion.',
    goldAmount: 0,
    diamondAmount: 85,
  },
  {
    day: 7,
    label: 'Day 7 · Rare Equipment Chest',
    description: '1,200 Gold + 40 Diamonds + Valiant Sanctum Cuirass.',
    goldAmount: 1200,
    diamondAmount: 40,
    itemId: 'arm_valiant_cuirass',
    itemName: 'Valiant Sanctum Cuirass',
    itemQuantity: 1,
    isChestMilestone: true,
  },
];

/**
 * Quest reward catalog defining payouts when the Quest System (IQuestCompletionProvider)
 * reports an authentic server-verified quest completion.
 * Note: Players start with ZERO pre-completed quests (no fake completions).
 */
export const QUEST_REWARD_CATALOG: QuestRewardSpec[] = [
  {
    questId: 'qst_crypt_purge',
    title: 'Purge of Crimson Crypt',
    description: 'Clear Crimson Crypt & unlock the Sanctum Seal via Dungeon Progress.',
    goldReward: 850,
    diamondReward: 25,
    itemId: 'upg_forge_stone',
    itemName: 'Arcane Enhancement Stone',
    itemQuantity: 4,
  },
  {
    questId: 'qst_sovereign_fall',
    title: 'Fall of the Abyssal Sovereign',
    description: 'Defeat Malakor in Sunken Sanctum (Requires verified server clear).',
    goldReward: 1600,
    diamondReward: 60,
    itemId: 'upg_protection_charm',
    itemName: 'Sovereign Protection Sigil',
    itemQuantity: 2,
  },
];

export function findShopListingById(shopItemId: string): {
  merchant: NpcMerchantProfile;
  listing: ShopItemListing;
} | null {
  for (const merchant of NPC_MERCHANTS) {
    const listing = merchant.listings.find((l) => l.shopItemId === shopItemId);
    if (listing) {
      return { merchant, listing };
    }
  }
  return null;
}

export function computeShopPurchaseTotal(unitPrice: number, quantity: number): number {
  const safeQty = Math.max(0, Math.floor(quantity));
  return Math.max(0, Math.round(unitPrice) * safeQty);
}

export function computeSellPayout(unitSellPrice: number, quantity: number): number {
  const safeQty = Math.max(0, Math.floor(quantity));
  return Math.max(0, Math.round(unitSellPrice) * safeQty);
}

export function formatCurrencyAmount(amount: number): string {
  const n = Math.trunc(Number.isFinite(amount) ? amount : 0);
  return n.toLocaleString('en-US');
}

export function getUtcDayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeMsUntilNextUtcMidnight(nowMs: number = Date.now()): number {
  const d = new Date(nowMs);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight - nowMs);
}

export function parseUtcDayDistance(prevDayKey: string, currentDayKey: string): number {
  const prevMs = Date.parse(`${prevDayKey}T00:00:00.000Z`);
  const currMs = Date.parse(`${currentDayKey}T00:00:00.000Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(currMs)) return 999;
  return Math.round((currMs - prevMs) / 86_400_000);
}

export function evaluateDailyClaimStatus(
  progress: DailyRewardProgressState,
  nowMs: number = Date.now()
): {
  canClaim: boolean;
  reason?: string;
  effectiveDayToClaim: number;
  streakResetTriggered: boolean;
  todayUtcKey: string;
  msUntilNextReset: number;
} {
  const todayUtcKey = getUtcDayKey(nowMs);
  const msUntilNextReset = computeMsUntilNextUtcMidnight(nowMs);

  if (!progress.lastClaimUtcDay) {
    return {
      canClaim: true,
      effectiveDayToClaim: 1,
      streakResetTriggered: false,
      todayUtcKey,
      msUntilNextReset,
    };
  }

  const dayDiff = parseUtcDayDistance(progress.lastClaimUtcDay, todayUtcKey);
  if (dayDiff <= 0) {
    return {
      canClaim: false,
      reason: 'Daily reward already claimed for today (UTC server clock).',
      effectiveDayToClaim: progress.currentStreakDay,
      streakResetTriggered: false,
      todayUtcKey,
      msUntilNextReset,
    };
  }

  if (dayDiff > 1) {
    // Missed >= 1 full UTC day -> reset streak cleanly back to Day 1
    return {
      canClaim: true,
      effectiveDayToClaim: 1,
      streakResetTriggered: true,
      todayUtcKey,
      msUntilNextReset,
    };
  }

  const prevLastDay =
    progress.claimedDaysInCycle.length > 0
      ? progress.claimedDaysInCycle[progress.claimedDaysInCycle.length - 1]
      : 0;
  const nextDay = prevLastDay >= 7 ? 1 : prevLastDay + 1;

  return {
    canClaim: true,
    effectiveDayToClaim: nextDay,
    streakResetTriggered: false,
    todayUtcKey,
    msUntilNextReset,
  };
}

export function validatePurchaseRequest(params: {
  wallet: PlayerWalletState;
  listing: ShopItemListing;
  merchantAvailable: boolean;
  quantity: number;
  remainingStock: number; // -1 unlimited
  playerLevel: number;
  freeBagSlots: number;
  alreadyOwnedSkin: boolean;
}): {
  valid: boolean;
  reason?: string;
  totalCost: number;
  requiredBagSlots: number;
} {
  const qty = Math.floor(params.quantity);
  if (!params.merchantAvailable) {
    return { valid: false, reason: 'Merchant is currently unavailable.', totalCost: 0, requiredBagSlots: 0 };
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
    return { valid: false, reason: 'Purchase quantity must be between 1 and 99.', totalCost: 0, requiredBagSlots: 0 };
  }
  if (params.listing.isCosmeticSkin && qty !== 1) {
    return { valid: false, reason: 'Cosmetic skin unlocks are single-purchase items.', totalCost: 0, requiredBagSlots: 0 };
  }
  if (params.listing.isCosmeticSkin && params.alreadyOwnedSkin) {
    return { valid: false, reason: 'Cosmetic skin is already unlocked on this account.', totalCost: 0, requiredBagSlots: 0 };
  }
  if (params.playerLevel < params.listing.requiredLevel) {
    return {
      valid: false,
      reason: `Requires Level ${params.listing.requiredLevel} to purchase ${params.listing.itemName}.`,
      totalCost: 0,
      requiredBagSlots: 0,
    };
  }
  if (params.remainingStock !== -1 && qty > params.remainingStock) {
    return {
      valid: false,
      reason: `Insufficient shop stock (${params.remainingStock} remaining).`,
      totalCost: 0,
      requiredBagSlots: 0,
    };
  }

  const totalCost = computeShopPurchaseTotal(params.listing.buyPrice, qty);
  const currentBalance = params.listing.currencyId === 'gold' ? params.wallet.gold : params.wallet.diamond;
  if (currentBalance < totalCost) {
    const label = CURRENCY_CONFIGS[params.listing.currencyId].name;
    return {
      valid: false,
      reason: `Insufficient ${label} (need ${formatCurrencyAmount(totalCost)}, have ${formatCurrencyAmount(currentBalance)}).`,
      totalCost,
      requiredBagSlots: 0,
    };
  }

  const requiredBagSlots = params.listing.isCosmeticSkin
    ? 0
    : params.listing.maxStack > 1
      ? Math.ceil(qty / params.listing.maxStack)
      : qty;

  if (requiredBagSlots > params.freeBagSlots) {
    return {
      valid: false,
      reason: `Not enough Inventory capacity (need ${requiredBagSlots} free slots, have ${params.freeBagSlots}).`,
      totalCost,
      requiredBagSlots,
    };
  }

  return { valid: true, totalCost, requiredBagSlots };
}

export function validateSellItemRequest(params: {
  itemName: string;
  category: string;
  isEquipped: boolean;
  isLocked: boolean;
  ownedQuantity: number;
  sellQuantity: number;
  unitSellGold: number;
}): {
  valid: boolean;
  reason?: string;
  goldEarned: number;
} {
  if (params.isEquipped) {
    return { valid: false, reason: 'Equipped gear cannot be sold. Unequip it first.', goldEarned: 0 };
  }
  if (params.isLocked) {
    return { valid: false, reason: 'Locked items cannot be sold. Unlock the item first.', goldEarned: 0 };
  }
  if (params.category === 'QuestItems') {
    return { valid: false, reason: 'Quest Items are non-sellable.', goldEarned: 0 };
  }
  if (!Number.isFinite(params.unitSellGold) || params.unitSellGold <= 0) {
    return { valid: false, reason: `${params.itemName} is non-sellable.`, goldEarned: 0 };
  }
  const qty = Math.floor(params.sellQuantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > params.ownedQuantity) {
    return {
      valid: false,
      reason: `Invalid sell quantity (1..${params.ownedQuantity}).`,
      goldEarned: 0,
    };
  }
  return {
    valid: true,
    goldEarned: computeSellPayout(params.unitSellGold, qty),
  };
}

export function rollTreasureChestReward(params: {
  chestKey: string;
  tier: TreasureChestTier;
  claimedTreasureKeys: Set<string>;
  rng?: () => number;
}): {
  valid: boolean;
  reason?: string;
  goldReward: number;
  diamondReward: number;
  items: Array<{ itemId: string; itemName: string; quantity: number }>;
} {
  const cleanKey = params.chestKey.trim();
  if (!cleanKey) {
    return { valid: false, reason: 'Invalid chest identifier.', goldReward: 0, diamondReward: 0, items: [] };
  }
  if (params.claimedTreasureKeys.has(cleanKey)) {
    return {
      valid: false,
      reason: `Treasure chest "${cleanKey}" has already been claimed (Anti-Duplication Guard).`,
      goldReward: 0,
      diamondReward: 0,
      items: [],
    };
  }

  const cfg = TREASURE_CHEST_TABLES[params.tier];
  const rng = params.rng ?? Math.random;
  const goldReward = cfg.goldMin + Math.floor(rng() * (cfg.goldMax - cfg.goldMin + 1));
  const rollDiamond = rng() <= cfg.diamondChance;
  const diamondReward = rollDiamond
    ? cfg.diamondMin + Math.floor(rng() * (cfg.diamondMax - cfg.diamondMin + 1))
    : 0;

  const items: Array<{ itemId: string; itemName: string; quantity: number }> = [
    {
      itemId: cfg.guaranteedItem.itemId,
      itemName: cfg.guaranteedItem.itemName,
      quantity: cfg.guaranteedItem.quantity,
    },
  ];
  for (const bonus of cfg.bonusPool) {
    if (rng() <= bonus.chance) {
      items.push({ itemId: bonus.itemId, itemName: bonus.itemName, quantity: bonus.quantity });
    }
  }

  return {
    valid: true,
    goldReward,
    diamondReward,
    items,
  };
}

export function validateQuestRewardClaim(params: {
  questId: string;
  verifiedCompletedQuestIds: Set<string>;
  claimedQuestIds: Set<string>;
}): { valid: boolean; reason?: string; quest?: QuestRewardSpec } {
  const quest = QUEST_REWARD_CATALOG.find((q) => q.questId === params.questId);
  if (!quest) {
    return { valid: false, reason: 'Unknown quest identifier.' };
  }
  if (!params.verifiedCompletedQuestIds.has(params.questId)) {
    return {
      valid: false,
      reason: `Quest "${quest.title}" has not been verified as completed by the Quest Provider (IQuestCompletionProvider).`,
    };
  }
  if (params.claimedQuestIds.has(params.questId)) {
    return { valid: false, reason: `Quest reward for "${quest.title}" has already been claimed.` };
  }
  return { valid: true, quest };
}

export function clampBalance(currencyId: CurrencyId, value: number): number {
  const max = CURRENCY_CONFIGS[currencyId].maxBalance;
  return Math.max(0, Math.min(max, Math.trunc(value)));
}

export function createInitialShopStockMap(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const merchant of NPC_MERCHANTS) {
    for (const item of merchant.listings) {
      map[item.shopItemId] = item.stockLimit;
    }
  }
  return map;
}

export function createStarterEconomySnapshot(playerId: string, nowMs = Date.now()): EconomySnapshot {
  return {
    playerId,
    wallet: {
      playerId,
      gold: CURRENCY_CONFIGS.gold.starterBalance,
      diamond: CURRENCY_CONFIGS.diamond.starterBalance,
      updatedAtMs: nowMs,
    },
    dailyProgress: {
      currentStreakDay: 1,
      completedCycles: 0,
      lastClaimUtcDay: null,
      claimedDaysInCycle: [],
      totalClaims: 0,
    },
    claimedTreasureKeys: [],
    verifiedCompletedQuestIds: [],
    claimedQuestIds: [],
    shopStockById: createInitialShopStockMap(),
    transactions: [],
    serverTimeMs: nowMs,
    nextDailyResetMs: computeMsUntilNextUtcMidnight(nowMs),
  };
}

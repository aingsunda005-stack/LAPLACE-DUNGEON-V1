export type InventoryRpgClassId = 'warrior' | 'mage' | 'archer' | 'rogue';

export type ItemCategory =
  | 'Weapons'
  | 'Armor'
  | 'Helmet'
  | 'Gloves'
  | 'Boots'
  | 'Accessories'
  | 'Consumables'
  | 'Materials'
  | 'UpgradeMaterials'
  | 'QuestItems';

export type ItemRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export type EquipmentSlotType =
  | 'Weapon'
  | 'Armor'
  | 'Helmet'
  | 'Gloves'
  | 'Boots'
  | 'Ring'
  | 'Necklace'
  | 'Bracelet'
  | 'Earrings'
  | 'Special';

export type WeaponType =
  | 'Sword'
  | 'Greatsword'
  | 'Dagger'
  | 'Bow'
  | 'Staff'
  | 'DualBlades'
  | 'Spear';

export type AccessoryType = 'Ring' | 'Necklace' | 'Bracelet' | 'Earrings' | 'Special';

export type ElementType = 'Physical' | 'Fire' | 'Frost' | 'Lightning' | 'Arcane' | 'Shadow';

export type LootDistributionMode = 'PersonalLoot' | 'PartyLoot' | 'RoundRobin' | 'NeedGreed';

export type LootSourceTier = 'NormalMonster' | 'EliteMonster' | 'MiniBoss' | 'FinalBoss' | 'DungeonChest';

export type InventorySortMode = 'RarityDesc' | 'Category' | 'RequiredLevelDesc' | 'NameAsc' | 'QuantityDesc';

export interface RarityConfig {
  rarity: ItemRarity;
  rank: number;
  label: string;
  colorHex: string;
  borderHex: string;
  dropProbability: number;
  statMultiplier: number;
  upgradeLimit: number;
  hasVisualEffect: boolean;
}

export interface ItemStatsPayload {
  attack: number;
  defense: number;
  hp: number;
  mana: number;
  stamina: number;
  criticalChance: number;
  criticalDamage: number;
  attackSpeed: number;
  movementSpeed: number;
  elementalDamage: number;
  elementalResistance: number;
  hpRegen: number;
  manaRegen: number;
  cooldownReduction: number;
  bossDamageBonus: number;
  monsterDamageBonus: number;
  damageResistance: number;
}

export interface ItemCatalogEntry {
  itemId: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  maxStack: number;
  requiredLevel: number;
  allowedClasses: InventoryRpgClassId[] | 'All';
  equipSlot?: EquipmentSlotType;
  weaponType?: WeaponType;
  accessoryType?: AccessoryType;
  element: ElementType;
  baseStats: Partial<ItemStatsPayload>;
  consumeEffect?: {
    healHp: number;
    restoreMana: number;
    restoreStamina: number;
  };
  sellValueGold: number;
  accentHex: string;
}

export interface InventoryItemInstance {
  instanceId: string;
  itemId: string;
  quantity: number;
  upgradeLevel: number;
  isLocked: boolean;
  isFavorite: boolean;
  slotIndex: number;
  obtainedAtMs: number;
}

export interface EquipmentSkinEntry {
  skinId: string;
  name: string;
  description: string;
  targetSlot: EquipmentSlotType;
  rarity: ItemRarity;
  unlockRequirement: string;
  unlockCostGold: number;
  primaryHex: string;
  accentHex: string;
  emissiveHex: string;
  weaponFormHint?: 'GreataxeEdge' | 'SolarStaff' | 'ValkyrieBow' | 'VoidDaggers' | 'CrystalHelm' | 'FrostMantle';
}

export interface UpgradeAttemptRecord {
  txId: string;
  timestampMs: number;
  instanceId: string;
  itemName: string;
  fromLevel: number;
  toLevel: number;
  success: boolean;
  protectedUsed: boolean;
  goldSpent: number;
  materialsSpent: number;
}

export interface PlayerInventorySnapshot {
  playerId: string;
  characterId: InventoryRpgClassId;
  characterLevel: number;
  gold: number;
  capacity: number;
  maxCapacity: number;
  maxAccessorySlots: number;
  slots: InventoryItemInstance[];
  equippedBySlot: Partial<Record<EquipmentSlotType, InventoryItemInstance>>;
  unlockedSkinIds: string[];
  appliedSkinBySlot: Partial<Record<EquipmentSlotType, string>>;
  upgradeHistory: UpgradeAttemptRecord[];
}

export interface UpgradeRequirementSpec {
  currentLevel: number;
  nextLevel: number;
  minUpgradeLevel: number;
  maxUpgradeLevel: number;
  canUpgrade: boolean;
  reason?: string;
  goldCost: number;
  materialItemId: string;
  materialRequired: number;
  protectionItemId: string;
  successProbability: number;
  statGainPercent: number;
}

export interface LootTableDropEntry {
  itemId: string;
  minQuantity: number;
  maxQuantity: number;
  dropChance: number;
  rarity: ItemRarity;
  monsterType: LootSourceTier;
  minDifficulty: 'Normal' | 'Hard' | 'Nightmare';
}

export interface RolledLootOutcome {
  dropId: string;
  sourceTier: LootSourceTier;
  itemId: string;
  itemName: string;
  rarity: ItemRarity;
  quantity: number;
  goldReward: number;
  distributionMode: LootDistributionMode;
  assignedPlayerId?: string;
  assignedNickname?: string;
  claimed: boolean;
}

export const ACCESSORY_SLOT_ORDER: EquipmentSlotType[] = [
  'Ring',
  'Necklace',
  'Bracelet',
  'Earrings',
  'Special',
];

export const ALL_EQUIPMENT_SLOTS: EquipmentSlotType[] = [
  'Weapon',
  'Armor',
  'Helmet',
  'Gloves',
  'Boots',
  'Ring',
  'Necklace',
  'Bracelet',
  'Earrings',
  'Special',
];

export const RARITY_CONFIG_MAP: Record<ItemRarity, RarityConfig> = {
  Common: {
    rarity: 'Common',
    rank: 1,
    label: 'Common',
    colorHex: '#64748B',
    borderHex: '#94A3B8',
    dropProbability: 0.52,
    statMultiplier: 1.0,
    upgradeLimit: 5,
    hasVisualEffect: false,
  },
  Uncommon: {
    rarity: 'Uncommon',
    rank: 2,
    label: 'Uncommon',
    colorHex: '#059669',
    borderHex: '#34D399',
    dropProbability: 0.25,
    statMultiplier: 1.18,
    upgradeLimit: 8,
    hasVisualEffect: false,
  },
  Rare: {
    rarity: 'Rare',
    rank: 3,
    label: 'Rare',
    colorHex: '#2563EB',
    borderHex: '#60A5FA',
    dropProbability: 0.14,
    statMultiplier: 1.38,
    upgradeLimit: 10,
    hasVisualEffect: true,
  },
  Epic: {
    rarity: 'Epic',
    rank: 4,
    label: 'Epic',
    colorHex: '#7C3AED',
    borderHex: '#A78BFA',
    dropProbability: 0.06,
    statMultiplier: 1.65,
    upgradeLimit: 12,
    hasVisualEffect: true,
  },
  Legendary: {
    rarity: 'Legendary',
    rank: 5,
    label: 'Legendary',
    colorHex: '#D97706',
    borderHex: '#FBBF24',
    dropProbability: 0.025,
    statMultiplier: 2.0,
    upgradeLimit: 15,
    hasVisualEffect: true,
  },
  Mythic: {
    rarity: 'Mythic',
    rank: 6,
    label: 'Mythic',
    colorHex: '#DC2626',
    borderHex: '#F87171',
    dropProbability: 0.005,
    statMultiplier: 2.45,
    upgradeLimit: 20,
    hasVisualEffect: true,
  },
};

export const ITEM_CATALOG: Record<string, ItemCatalogEntry> = {
  // Weapons (all 7 weapon types covered)
  wpn_iron_sword: {
    itemId: 'wpn_iron_sword',
    name: 'Vanguard Steel Sword',
    description: 'Balanced one-handed knight blade forged for Vanguard Warriors.',
    category: 'Weapons',
    rarity: 'Common',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: ['warrior'],
    equipSlot: 'Weapon',
    weaponType: 'Sword',
    element: 'Physical',
    baseStats: { attack: 48, criticalChance: 4, attackSpeed: 0.06 },
    sellValueGold: 120,
    accentHex: '#94A3B8',
  },
  wpn_crimson_greatsword: {
    itemId: 'wpn_crimson_greatsword',
    name: 'Crimson Bastion Greatsword',
    description: 'Heavy obsidian greatsword infused with Abyssal ember veins.',
    category: 'Weapons',
    rarity: 'Epic',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: ['warrior'],
    equipSlot: 'Weapon',
    weaponType: 'Greatsword',
    element: 'Fire',
    baseStats: {
      attack: 96,
      criticalChance: 8,
      criticalDamage: 18,
      elementalDamage: 24,
      bossDamageBonus: 8,
    },
    sellValueGold: 640,
    accentHex: '#EF4444',
  },
  wpn_sunlance_spear: {
    itemId: 'wpn_sunlance_spear',
    name: 'Valkyrie Sanctum Spear',
    description: 'Long-reach halberd spear able to pierce guarded Elite shields.',
    category: 'Weapons',
    rarity: 'Legendary',
    maxStack: 1,
    requiredLevel: 8,
    allowedClasses: ['warrior'],
    equipSlot: 'Weapon',
    weaponType: 'Spear',
    element: 'Lightning',
    baseStats: {
      attack: 122,
      criticalChance: 11,
      criticalDamage: 25,
      attackSpeed: 0.08,
      elementalDamage: 32,
      bossDamageBonus: 14,
    },
    sellValueGold: 1200,
    accentHex: '#F59E0B',
  },
  wpn_astral_staff: {
    itemId: 'wpn_astral_staff',
    name: 'Astral Catalyst Staff',
    description: 'Crystalline arcane spire amplifying spell burst and mana recovery.',
    category: 'Weapons',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: ['mage'],
    equipSlot: 'Weapon',
    weaponType: 'Staff',
    element: 'Arcane',
    baseStats: {
      attack: 88,
      mana: 70,
      criticalChance: 9,
      elementalDamage: 36,
      manaRegen: 3.2,
      cooldownReduction: 6,
    },
    sellValueGold: 420,
    accentHex: '#38BDF8',
  },
  wpn_zephyr_bow: {
    itemId: 'wpn_zephyr_bow',
    name: 'Zephyr Gale Bow',
    description: 'Lightweight recurve wind-bow tuned for rapid precision volleys.',
    category: 'Weapons',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: ['archer'],
    equipSlot: 'Weapon',
    weaponType: 'Bow',
    element: 'Frost',
    baseStats: {
      attack: 82,
      criticalChance: 14,
      criticalDamage: 22,
      attackSpeed: 0.14,
      movementSpeed: 0.35,
    },
    sellValueGold: 410,
    accentHex: '#10B981',
  },
  wpn_shadow_dagger: {
    itemId: 'wpn_shadow_dagger',
    name: 'Obsidian Fang Dagger',
    description: 'Razor stiletto balanced for swift shadow step strikes.',
    category: 'Weapons',
    rarity: 'Uncommon',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: ['rogue'],
    equipSlot: 'Weapon',
    weaponType: 'Dagger',
    element: 'Shadow',
    baseStats: {
      attack: 68,
      criticalChance: 15,
      criticalDamage: 20,
      attackSpeed: 0.16,
    },
    sellValueGold: 260,
    accentHex: '#A855F7',
  },
  wpn_nightshade_blades: {
    itemId: 'wpn_nightshade_blades',
    name: 'Twin Nightshade Dual Blades',
    description: 'Mythic twin eclipse blades slicing through Sovereign boss armor.',
    category: 'Weapons',
    rarity: 'Mythic',
    maxStack: 1,
    requiredLevel: 10,
    allowedClasses: ['rogue'],
    equipSlot: 'Weapon',
    weaponType: 'DualBlades',
    element: 'Shadow',
    baseStats: {
      attack: 142,
      criticalChance: 22,
      criticalDamage: 40,
      attackSpeed: 0.24,
      elementalDamage: 38,
      bossDamageBonus: 18,
    },
    sellValueGold: 2200,
    accentHex: '#F43F5E',
  },

  // Armor Set (Armor, Helmet, Gloves, Boots)
  arm_valiant_cuirass: {
    itemId: 'arm_valiant_cuirass',
    name: 'Valiant Sanctum Cuirass',
    description: 'Tempered dungeon chestplate with high HP and elemental ward.',
    category: 'Armor',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Armor',
    element: 'Physical',
    baseStats: { defense: 54, hp: 220, damageResistance: 6, elementalResistance: 10 },
    sellValueGold: 360,
    accentHex: '#3B82F6',
  },
  arm_abyssal_chest: {
    itemId: 'arm_abyssal_chest',
    name: 'Sovereign Abyssal Plate',
    description: 'Legendary chestguard forged from Malakor core fragments.',
    category: 'Armor',
    rarity: 'Legendary',
    maxStack: 1,
    requiredLevel: 6,
    allowedClasses: 'All',
    equipSlot: 'Armor',
    element: 'Shadow',
    baseStats: {
      defense: 92,
      hp: 420,
      hpRegen: 4.5,
      damageResistance: 12,
      elementalResistance: 22,
    },
    sellValueGold: 980,
    accentHex: '#F59E0B',
  },
  hlm_sentinel_helm: {
    itemId: 'hlm_sentinel_helm',
    name: 'Sentinel Crest Helmet',
    description: 'Visor helm guarding against critical strikes inside dark crypts.',
    category: 'Helmet',
    rarity: 'Uncommon',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Helmet',
    element: 'Physical',
    baseStats: { defense: 26, hp: 110, mana: 30, damageResistance: 3 },
    sellValueGold: 210,
    accentHex: '#34D399',
  },
  glv_phantom_grips: {
    itemId: 'glv_phantom_grips',
    name: 'Phantom Strike Gauntlets',
    description: 'Articulated battle gloves enhancing attack tempo and precision.',
    category: 'Gloves',
    rarity: 'Epic',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Gloves',
    element: 'Fire',
    baseStats: { defense: 28, attack: 22, criticalChance: 6, attackSpeed: 0.09 },
    sellValueGold: 480,
    accentHex: '#A78BFA',
  },
  bot_windstrider_greaves: {
    itemId: 'bot_windstrider_greaves',
    name: 'Windstrider Sabatons',
    description: 'Agile dungeon boots boosting sprint agility and dodge stamina.',
    category: 'Boots',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Boots',
    element: 'Frost',
    baseStats: { defense: 24, stamina: 35, movementSpeed: 0.65 },
    sellValueGold: 320,
    accentHex: '#60A5FA',
  },

  // Accessories (all 5 types)
  acc_ring_embers: {
    itemId: 'acc_ring_embers',
    name: 'Ring of Crimson Embers',
    description: 'Signet ring radiating steady critical heat against dungeon monsters.',
    category: 'Accessories',
    rarity: 'Epic',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Ring',
    accessoryType: 'Ring',
    element: 'Fire',
    baseStats: { attack: 18, criticalChance: 5, criticalDamage: 14, monsterDamageBonus: 8 },
    sellValueGold: 440,
    accentHex: '#F97316',
  },
  acc_necklace_mana: {
    itemId: 'acc_necklace_mana',
    name: 'Aether Tide Necklace',
    description: 'Runic pendant accelerating skill cooldown recovery and mana regen.',
    category: 'Accessories',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Necklace',
    accessoryType: 'Necklace',
    element: 'Arcane',
    baseStats: { mana: 60, manaRegen: 3.0, cooldownReduction: 8 },
    sellValueGold: 390,
    accentHex: '#38BDF8',
  },
  acc_bracelet_guardian: {
    itemId: 'acc_bracelet_guardian',
    name: 'Obsidian Ward Bracelet',
    description: 'Heavy cuff offering emergency elemental ward and bonus vitality.',
    category: 'Accessories',
    rarity: 'Uncommon',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Bracelet',
    accessoryType: 'Bracelet',
    element: 'Physical',
    baseStats: { defense: 18, hp: 90, elementalResistance: 12 },
    sellValueGold: 220,
    accentHex: '#10B981',
  },
  acc_earrings_zephyr: {
    itemId: 'acc_earrings_zephyr',
    name: 'Zephyr Whisper Earrings',
    description: 'Featherlight earrings increasing movement velocity and critical strikes.',
    category: 'Accessories',
    rarity: 'Rare',
    maxStack: 1,
    requiredLevel: 1,
    allowedClasses: 'All',
    equipSlot: 'Earrings',
    accessoryType: 'Earrings',
    element: 'Frost',
    baseStats: { criticalChance: 4.5, attackSpeed: 0.06, movementSpeed: 0.3 },
    sellValueGold: 350,
    accentHex: '#60A5FA',
  },
  acc_crest_sovereign: {
    itemId: 'acc_crest_sovereign',
    name: 'Heart of Laplace Seal',
    description: 'Special Mythic relic amplifying Boss damage and survivability.',
    category: 'Accessories',
    rarity: 'Mythic',
    maxStack: 1,
    requiredLevel: 5,
    allowedClasses: 'All',
    equipSlot: 'Special',
    accessoryType: 'Special',
    element: 'Arcane',
    baseStats: {
      attack: 30,
      hp: 180,
      bossDamageBonus: 16,
      cooldownReduction: 10,
      damageResistance: 5,
    },
    sellValueGold: 1600,
    accentHex: '#EF4444',
  },

  // Consumables
  con_crimson_potion: {
    itemId: 'con_crimson_potion',
    name: 'Crimson Vitality Flask',
    description: 'Restores 350 HP immediately inside dungeon combat or co-op raids.',
    category: 'Consumables',
    rarity: 'Common',
    maxStack: 99,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Physical',
    baseStats: {},
    consumeEffect: { healHp: 350, restoreMana: 0, restoreStamina: 25 },
    sellValueGold: 25,
    accentHex: '#EF4444',
  },
  con_mana_elixir: {
    itemId: 'con_mana_elixir',
    name: 'Astral Mana Elixir',
    description: 'Restores 140 Mana and 40 Stamina for sustained skill chains.',
    category: 'Consumables',
    rarity: 'Uncommon',
    maxStack: 99,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Arcane',
    baseStats: {},
    consumeEffect: { healHp: 60, restoreMana: 140, restoreStamina: 40 },
    sellValueGold: 38,
    accentHex: '#3B82F6',
  },

  // Materials & Upgrade Materials & Quest Items
  mat_crypt_bone: {
    itemId: 'mat_crypt_bone',
    name: 'Ancient Crypt Shard',
    description: 'Raw monster bone fragment salvaged from Crimson Crypt fiends.',
    category: 'Materials',
    rarity: 'Common',
    maxStack: 999,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Physical',
    baseStats: {},
    sellValueGold: 15,
    accentHex: '#94A3B8',
  },
  mat_abyssal_core: {
    itemId: 'mat_abyssal_core',
    name: 'Abyssal Sovereign Core',
    description: 'Boss material radiating deep void heat used for high-tier crafting.',
    category: 'Materials',
    rarity: 'Legendary',
    maxStack: 99,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Shadow',
    baseStats: {},
    sellValueGold: 450,
    accentHex: '#F59E0B',
  },
  upg_forge_stone: {
    itemId: 'upg_forge_stone',
    name: 'Arcane Enhancement Stone',
    description: 'Required catalyst to forge weapons, armor, and accessories to higher levels.',
    category: 'UpgradeMaterials',
    rarity: 'Rare',
    maxStack: 999,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Arcane',
    baseStats: {},
    sellValueGold: 65,
    accentHex: '#3B82F6',
  },
  upg_protection_charm: {
    itemId: 'upg_protection_charm',
    name: 'Sovereign Protection Sigil',
    description: 'Optional protection item preventing upgrade level regression on failed forge attempts.',
    category: 'UpgradeMaterials',
    rarity: 'Epic',
    maxStack: 50,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Arcane',
    baseStats: {},
    sellValueGold: 280,
    accentHex: '#A855F7',
  },
  qst_sanctum_sigil: {
    itemId: 'qst_sanctum_sigil',
    name: 'Sanctum Gate Key-Seal',
    description: 'Quest relic unlocking the inner Boss chamber of the Sunken Sanctum.',
    category: 'QuestItems',
    rarity: 'Rare',
    maxStack: 10,
    requiredLevel: 1,
    allowedClasses: 'All',
    element: 'Arcane',
    baseStats: {},
    sellValueGold: 0,
    accentHex: '#0EA5E9',
  },
};

export const EQUIPMENT_SKIN_CATALOG: EquipmentSkinEntry[] = [
  {
    skinId: 'skin_wpn_solar_aegis',
    name: 'Solar Aegis Forging',
    description: 'Gilded celestial finish with radiant amber edge glow (Visual only).',
    targetSlot: 'Weapon',
    rarity: 'Legendary',
    unlockRequirement: 'Starter Mastery Gift (Available)',
    unlockCostGold: 0,
    primaryHex: '#F59E0B',
    accentHex: '#FEF3C7',
    emissiveHex: '#FBBF24',
  },
  {
    skinId: 'skin_wpn_void_eclipse',
    name: 'Void Eclipse Transmog',
    description: 'Obsidian violet blade aura modeled after Malakor Sovereign steel.',
    targetSlot: 'Weapon',
    rarity: 'Mythic',
    unlockRequirement: 'Unlock in Forge Wardrobe (350 Gold)',
    unlockCostGold: 350,
    primaryHex: '#4C1D95',
    accentHex: '#E879F9',
    emissiveHex: '#A855F7',
  },
  {
    skinId: 'skin_arm_glacier_plate',
    name: 'Glacier Sentinel Regalia',
    description: 'Frosted cobalt armor plating with crystalline ice trim (No stat change).',
    targetSlot: 'Armor',
    rarity: 'Epic',
    unlockRequirement: 'Starter Mastery Gift (Available)',
    unlockCostGold: 0,
    primaryHex: '#0284C7',
    accentHex: '#BAE6FD',
    emissiveHex: '#38BDF8',
  },
  {
    skinId: 'skin_arm_crimson_warden',
    name: 'Crimson Warden Mantle',
    description: 'Deep ruby battle armor transmog etched with gold filigree.',
    targetSlot: 'Armor',
    rarity: 'Legendary',
    unlockRequirement: 'Unlock in Forge Wardrobe (300 Gold)',
    unlockCostGold: 300,
    primaryHex: '#991B1B',
    accentHex: '#FBBF24',
    emissiveHex: '#EF4444',
  },
  {
    skinId: 'skin_hlm_astral_crown',
    name: 'Astral Halo Diadem',
    description: 'Luminous crown visor cosmetic floating softly above the helm.',
    targetSlot: 'Helmet',
    rarity: 'Epic',
    unlockRequirement: 'Starter Mastery Gift (Available)',
    unlockCostGold: 0,
    primaryHex: '#6366F1',
    accentHex: '#E0E7FF',
    emissiveHex: '#818CF8',
  },
  {
    skinId: 'skin_glv_ember_claws',
    name: 'Emberclaw Gauntlet Style',
    description: 'Molten bronze knuckle finish for close-quarters combat aesthetics.',
    targetSlot: 'Gloves',
    rarity: 'Rare',
    unlockRequirement: 'Starter Mastery Gift (Available)',
    unlockCostGold: 0,
    primaryHex: '#EA580C',
    accentHex: '#FED7AA',
    emissiveHex: '#F97316',
  },
  {
    skinId: 'skin_bot_shadowstep',
    name: 'Shadowstep Greaves Style',
    description: 'Midnight slate greaves with emerald rune trails.',
    targetSlot: 'Boots',
    rarity: 'Rare',
    unlockRequirement: 'Starter Mastery Gift (Available)',
    unlockCostGold: 0,
    primaryHex: '#0F766E',
    accentHex: '#99F6E4',
    emissiveHex: '#14B8A6',
  },
  {
    skinId: 'skin_acc_aureole',
    name: 'Sanctum Aureole Halo',
    description: 'Spinning golden relic sigil hovering behind your character.',
    targetSlot: 'Special',
    rarity: 'Legendary',
    unlockRequirement: 'Unlock in Forge Wardrobe (250 Gold)',
    unlockCostGold: 250,
    primaryHex: '#D97706',
    accentHex: '#FEF08A',
    emissiveHex: '#F59E0B',
  },
];

export const LOOT_TABLES: Record<LootSourceTier, LootTableDropEntry[]> = {
  NormalMonster: [
    { itemId: 'mat_crypt_bone', minQuantity: 1, maxQuantity: 3, dropChance: 0.78, rarity: 'Common', monsterType: 'NormalMonster', minDifficulty: 'Normal' },
    { itemId: 'con_crimson_potion', minQuantity: 1, maxQuantity: 2, dropChance: 0.42, rarity: 'Common', monsterType: 'NormalMonster', minDifficulty: 'Normal' },
    { itemId: 'upg_forge_stone', minQuantity: 1, maxQuantity: 2, dropChance: 0.35, rarity: 'Rare', monsterType: 'NormalMonster', minDifficulty: 'Normal' },
    { itemId: 'wpn_shadow_dagger', minQuantity: 1, maxQuantity: 1, dropChance: 0.14, rarity: 'Uncommon', monsterType: 'NormalMonster', minDifficulty: 'Normal' },
  ],
  EliteMonster: [
    { itemId: 'upg_forge_stone', minQuantity: 2, maxQuantity: 4, dropChance: 0.85, rarity: 'Rare', monsterType: 'EliteMonster', minDifficulty: 'Normal' },
    { itemId: 'hlm_sentinel_helm', minQuantity: 1, maxQuantity: 1, dropChance: 0.38, rarity: 'Uncommon', monsterType: 'EliteMonster', minDifficulty: 'Normal' },
    { itemId: 'arm_valiant_cuirass', minQuantity: 1, maxQuantity: 1, dropChance: 0.28, rarity: 'Rare', monsterType: 'EliteMonster', minDifficulty: 'Normal' },
    { itemId: 'glv_phantom_grips', minQuantity: 1, maxQuantity: 1, dropChance: 0.18, rarity: 'Epic', monsterType: 'EliteMonster', minDifficulty: 'Normal' },
  ],
  MiniBoss: [
    { itemId: 'upg_forge_stone', minQuantity: 3, maxQuantity: 6, dropChance: 0.95, rarity: 'Rare', monsterType: 'MiniBoss', minDifficulty: 'Normal' },
    { itemId: 'upg_protection_charm', minQuantity: 1, maxQuantity: 2, dropChance: 0.45, rarity: 'Epic', monsterType: 'MiniBoss', minDifficulty: 'Normal' },
    { itemId: 'acc_ring_embers', minQuantity: 1, maxQuantity: 1, dropChance: 0.34, rarity: 'Epic', monsterType: 'MiniBoss', minDifficulty: 'Normal' },
    { itemId: 'wpn_crimson_greatsword', minQuantity: 1, maxQuantity: 1, dropChance: 0.26, rarity: 'Epic', monsterType: 'MiniBoss', minDifficulty: 'Normal' },
  ],
  FinalBoss: [
    { itemId: 'mat_abyssal_core', minQuantity: 1, maxQuantity: 2, dropChance: 1.0, rarity: 'Legendary', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
    { itemId: 'upg_forge_stone', minQuantity: 5, maxQuantity: 10, dropChance: 1.0, rarity: 'Rare', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
    { itemId: 'arm_abyssal_chest', minQuantity: 1, maxQuantity: 1, dropChance: 0.42, rarity: 'Legendary', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
    { itemId: 'wpn_sunlance_spear', minQuantity: 1, maxQuantity: 1, dropChance: 0.32, rarity: 'Legendary', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
    { itemId: 'acc_crest_sovereign', minQuantity: 1, maxQuantity: 1, dropChance: 0.22, rarity: 'Mythic', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
    { itemId: 'wpn_nightshade_blades', minQuantity: 1, maxQuantity: 1, dropChance: 0.16, rarity: 'Mythic', monsterType: 'FinalBoss', minDifficulty: 'Normal' },
  ],
  DungeonChest: [
    { itemId: 'upg_forge_stone', minQuantity: 2, maxQuantity: 5, dropChance: 0.9, rarity: 'Rare', monsterType: 'DungeonChest', minDifficulty: 'Normal' },
    { itemId: 'con_mana_elixir', minQuantity: 2, maxQuantity: 4, dropChance: 0.72, rarity: 'Uncommon', monsterType: 'DungeonChest', minDifficulty: 'Normal' },
    { itemId: 'bot_windstrider_greaves', minQuantity: 1, maxQuantity: 1, dropChance: 0.36, rarity: 'Rare', monsterType: 'DungeonChest', minDifficulty: 'Normal' },
    { itemId: 'acc_necklace_mana', minQuantity: 1, maxQuantity: 1, dropChance: 0.28, rarity: 'Rare', monsterType: 'DungeonChest', minDifficulty: 'Normal' },
    { itemId: 'qst_sanctum_sigil', minQuantity: 1, maxQuantity: 1, dropChance: 0.5, rarity: 'Rare', monsterType: 'DungeonChest', minDifficulty: 'Normal' },
  ],
};

export function validateRarityProbabilityTable(table: Record<ItemRarity, RarityConfig> = RARITY_CONFIG_MAP): {
  valid: boolean;
  totalProbability: number;
  error?: string;
} {
  let sum = 0;
  for (const cfg of Object.values(table)) {
    if (!Number.isFinite(cfg.dropProbability) || cfg.dropProbability < 0 || cfg.dropProbability > 1) {
      return { valid: false, totalProbability: sum, error: `Invalid probability for ${cfg.rarity}` };
    }
    if (cfg.statMultiplier < 1 || cfg.upgradeLimit < 1) {
      return { valid: false, totalProbability: sum, error: `Invalid scaling for ${cfg.rarity}` };
    }
    sum += cfg.dropProbability;
  }
  const rounded = Math.round(sum * 1000) / 1000;
  if (Math.abs(rounded - 1.0) > 0.01) {
    return {
      valid: false,
      totalProbability: rounded,
      error: `Rarity probability table sum must equal 1.00 (got ${rounded}).`,
    };
  }
  return { valid: true, totalProbability: rounded };
}

export function createStarterInventorySnapshot(
  playerId: string,
  characterId: InventoryRpgClassId,
  characterLevel = 10
): PlayerInventorySnapshot {
  const now = Date.now();
  const starterWeaponByClass: Record<InventoryRpgClassId, string> = {
    warrior: 'wpn_crimson_greatsword',
    mage: 'wpn_astral_staff',
    archer: 'wpn_zephyr_bow',
    rogue: 'wpn_shadow_dagger',
  };

  const equippedWeaponId = starterWeaponByClass[characterId] ?? 'wpn_crimson_greatsword';
  const equippedBySlot: Partial<Record<EquipmentSlotType, InventoryItemInstance>> = {
    Weapon: {
      instanceId: `eq_wpn_${playerId}`,
      itemId: equippedWeaponId,
      quantity: 1,
      upgradeLevel: 2,
      isLocked: true,
      isFavorite: true,
      slotIndex: -1,
      obtainedAtMs: now,
    },
    Armor: {
      instanceId: `eq_arm_${playerId}`,
      itemId: 'arm_valiant_cuirass',
      quantity: 1,
      upgradeLevel: 1,
      isLocked: false,
      isFavorite: false,
      slotIndex: -1,
      obtainedAtMs: now,
    },
  };

  const slots: InventoryItemInstance[] = [
    { instanceId: `inv_1_${playerId}`, itemId: 'wpn_iron_sword', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 0, obtainedAtMs: now },
    { instanceId: `inv_2_${playerId}`, itemId: 'wpn_sunlance_spear', quantity: 1, upgradeLevel: 3, isLocked: false, isFavorite: true, slotIndex: 1, obtainedAtMs: now },
    { instanceId: `inv_3_${playerId}`, itemId: 'wpn_astral_staff', quantity: 1, upgradeLevel: 1, isLocked: false, isFavorite: false, slotIndex: 2, obtainedAtMs: now },
    { instanceId: `inv_4_${playerId}`, itemId: 'wpn_zephyr_bow', quantity: 1, upgradeLevel: 1, isLocked: false, isFavorite: false, slotIndex: 3, obtainedAtMs: now },
    { instanceId: `inv_5_${playerId}`, itemId: 'wpn_nightshade_blades', quantity: 1, upgradeLevel: 2, isLocked: false, isFavorite: true, slotIndex: 4, obtainedAtMs: now },
    { instanceId: `inv_6_${playerId}`, itemId: 'hlm_sentinel_helm', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 5, obtainedAtMs: now },
    { instanceId: `inv_7_${playerId}`, itemId: 'glv_phantom_grips', quantity: 1, upgradeLevel: 1, isLocked: false, isFavorite: false, slotIndex: 6, obtainedAtMs: now },
    { instanceId: `inv_8_${playerId}`, itemId: 'bot_windstrider_greaves', quantity: 1, upgradeLevel: 1, isLocked: false, isFavorite: false, slotIndex: 7, obtainedAtMs: now },
    { instanceId: `inv_9_${playerId}`, itemId: 'acc_ring_embers', quantity: 1, upgradeLevel: 1, isLocked: false, isFavorite: true, slotIndex: 8, obtainedAtMs: now },
    { instanceId: `inv_10_${playerId}`, itemId: 'acc_necklace_mana', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 9, obtainedAtMs: now },
    { instanceId: `inv_11_${playerId}`, itemId: 'acc_bracelet_guardian', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 10, obtainedAtMs: now },
    { instanceId: `inv_12_${playerId}`, itemId: 'acc_earrings_zephyr', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 11, obtainedAtMs: now },
    { instanceId: `inv_13_${playerId}`, itemId: 'acc_crest_sovereign', quantity: 1, upgradeLevel: 0, isLocked: false, isFavorite: true, slotIndex: 12, obtainedAtMs: now },
    { instanceId: `inv_14_${playerId}`, itemId: 'con_crimson_potion', quantity: 8, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 13, obtainedAtMs: now },
    { instanceId: `inv_15_${playerId}`, itemId: 'con_mana_elixir', quantity: 5, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 14, obtainedAtMs: now },
    { instanceId: `inv_16_${playerId}`, itemId: 'upg_forge_stone', quantity: 18, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 15, obtainedAtMs: now },
    { instanceId: `inv_17_${playerId}`, itemId: 'upg_protection_charm', quantity: 3, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 16, obtainedAtMs: now },
    { instanceId: `inv_18_${playerId}`, itemId: 'mat_crypt_bone', quantity: 12, upgradeLevel: 0, isLocked: false, isFavorite: false, slotIndex: 17, obtainedAtMs: now },
    { instanceId: `inv_19_${playerId}`, itemId: 'qst_sanctum_sigil', quantity: 1, upgradeLevel: 0, isLocked: true, isFavorite: false, slotIndex: 18, obtainedAtMs: now },
  ];

  return {
    playerId,
    characterId,
    characterLevel: Math.max(1, characterLevel),
    gold: 1850,
    capacity: 24,
    maxCapacity: 64,
    maxAccessorySlots: 4,
    slots,
    equippedBySlot,
    unlockedSkinIds: [
      'skin_wpn_solar_aegis',
      'skin_arm_glacier_plate',
      'skin_hlm_astral_crown',
      'skin_glv_ember_claws',
      'skin_bot_shadowstep',
    ],
    appliedSkinBySlot: {},
    upgradeHistory: [],
  };
}

export function createEmptyStatsPayload(): ItemStatsPayload {
  return {
    attack: 0,
    defense: 0,
    hp: 0,
    mana: 0,
    stamina: 0,
    criticalChance: 0,
    criticalDamage: 0,
    attackSpeed: 0,
    movementSpeed: 0,
    elementalDamage: 0,
    elementalResistance: 0,
    hpRegen: 0,
    manaRegen: 0,
    cooldownReduction: 0,
    bossDamageBonus: 0,
    monsterDamageBonus: 0,
    damageResistance: 0,
  };
}

/**
 * Computes exact stats of an item instance including rarity multiplier and upgrade scaling.
 * Never mutates the catalog definition or player base stats.
 */
export function computeItemInstanceStats(instance: InventoryItemInstance | undefined | null): ItemStatsPayload {
  const out = createEmptyStatsPayload();
  if (!instance) return out;
  const catalog = ITEM_CATALOG[instance.itemId];
  if (!catalog) return out;

  const rarityMult = RARITY_CONFIG_MAP[catalog.rarity].statMultiplier;
  const upgradeMult = 1 + Math.max(0, instance.upgradeLevel) * 0.12;
  const totalScale = rarityMult * upgradeMult;

  const s = catalog.baseStats;
  out.attack = Math.round((s.attack ?? 0) * totalScale);
  out.defense = Math.round((s.defense ?? 0) * totalScale);
  out.hp = Math.round((s.hp ?? 0) * totalScale);
  out.mana = Math.round((s.mana ?? 0) * totalScale);
  out.stamina = Math.round((s.stamina ?? 0) * totalScale);
  out.criticalChance = Number(((s.criticalChance ?? 0) * (1 + instance.upgradeLevel * 0.04)).toFixed(1));
  out.criticalDamage = Number(((s.criticalDamage ?? 0) * (1 + instance.upgradeLevel * 0.05)).toFixed(1));
  out.attackSpeed = Number(((s.attackSpeed ?? 0) * (1 + instance.upgradeLevel * 0.03)).toFixed(2));
  out.movementSpeed = Number(((s.movementSpeed ?? 0) * (1 + instance.upgradeLevel * 0.02)).toFixed(2));
  out.elementalDamage = Math.round((s.elementalDamage ?? 0) * totalScale);
  out.elementalResistance = Math.round((s.elementalResistance ?? 0) * (1 + instance.upgradeLevel * 0.05));
  out.hpRegen = Number(((s.hpRegen ?? 0) * (1 + instance.upgradeLevel * 0.06)).toFixed(1));
  out.manaRegen = Number(((s.manaRegen ?? 0) * (1 + instance.upgradeLevel * 0.06)).toFixed(1));
  out.cooldownReduction = Number(((s.cooldownReduction ?? 0) * (1 + instance.upgradeLevel * 0.03)).toFixed(1));
  out.bossDamageBonus = Number(((s.bossDamageBonus ?? 0) * (1 + instance.upgradeLevel * 0.05)).toFixed(1));
  out.monsterDamageBonus = Number(((s.monsterDamageBonus ?? 0) * (1 + instance.upgradeLevel * 0.05)).toFixed(1));
  out.damageResistance = Number(((s.damageResistance ?? 0) * (1 + instance.upgradeLevel * 0.04)).toFixed(1));
  return out;
}

export function getBaseCharacterStatsForClass(
  characterId: InventoryRpgClassId,
  level: number
): ItemStatsPayload {
  const lvlOffset = Math.max(0, level - 1);
  if (characterId === 'warrior') {
    return {
      ...createEmptyStatsPayload(),
      attack: 58 + lvlOffset * 6,
      defense: 42 + lvlOffset * 4,
      hp: 1120 + lvlOffset * 75,
      mana: 220 + lvlOffset * 12,
      stamina: 140 + lvlOffset * 4,
      criticalChance: 8,
      criticalDamage: 150,
      attackSpeed: 1.0,
      movementSpeed: 5.6,
    };
  }
  if (characterId === 'mage') {
    return {
      ...createEmptyStatsPayload(),
      attack: 68 + lvlOffset * 7,
      defense: 24 + lvlOffset * 2,
      hp: 840 + lvlOffset * 50,
      mana: 420 + lvlOffset * 25,
      stamina: 110 + lvlOffset * 3,
      criticalChance: 10,
      criticalDamage: 160,
      attackSpeed: 1.05,
      movementSpeed: 5.4,
      manaRegen: 4.5,
    };
  }
  if (characterId === 'archer') {
    return {
      ...createEmptyStatsPayload(),
      attack: 62 + lvlOffset * 6,
      defense: 28 + lvlOffset * 3,
      hp: 900 + lvlOffset * 55,
      mana: 280 + lvlOffset * 15,
      stamina: 150 + lvlOffset * 5,
      criticalChance: 14,
      criticalDamage: 165,
      attackSpeed: 1.2,
      movementSpeed: 6.1,
    };
  }
  return {
    ...createEmptyStatsPayload(),
    attack: 64 + lvlOffset * 6,
    defense: 26 + lvlOffset * 3,
    hp: 880 + lvlOffset * 52,
    mana: 260 + lvlOffset * 14,
    stamina: 165 + lvlOffset * 6,
    criticalChance: 16,
    criticalDamage: 170,
    attackSpeed: 1.3,
    movementSpeed: 6.3,
  };
}

/**
 * Pure modifier sum over currently equipped slots; skins NEVER affect stats.
 */
export function computeEquipmentModifierBonus(
  equippedBySlot: Partial<Record<EquipmentSlotType, InventoryItemInstance>>
): ItemStatsPayload {
  const sum = createEmptyStatsPayload();
  for (const slot of ALL_EQUIPMENT_SLOTS) {
    const inst = equippedBySlot[slot];
    if (!inst) continue;
    const s = computeItemInstanceStats(inst);
    sum.attack += s.attack;
    sum.defense += s.defense;
    sum.hp += s.hp;
    sum.mana += s.mana;
    sum.stamina += s.stamina;
    sum.criticalChance += s.criticalChance;
    sum.criticalDamage += s.criticalDamage;
    sum.attackSpeed += s.attackSpeed;
    sum.movementSpeed += s.movementSpeed;
    sum.elementalDamage += s.elementalDamage;
    sum.elementalResistance += s.elementalResistance;
    sum.hpRegen += s.hpRegen;
    sum.manaRegen += s.manaRegen;
    sum.cooldownReduction += s.cooldownReduction;
    sum.bossDamageBonus += s.bossDamageBonus;
    sum.monsterDamageBonus += s.monsterDamageBonus;
    sum.damageResistance += s.damageResistance;
  }
  sum.criticalChance = Number(sum.criticalChance.toFixed(1));
  sum.criticalDamage = Number(sum.criticalDamage.toFixed(1));
  sum.attackSpeed = Number(sum.attackSpeed.toFixed(2));
  sum.movementSpeed = Number(sum.movementSpeed.toFixed(2));
  sum.hpRegen = Number(sum.hpRegen.toFixed(1));
  sum.manaRegen = Number(sum.manaRegen.toFixed(1));
  sum.cooldownReduction = Number(Math.min(45, sum.cooldownReduction).toFixed(1));
  sum.bossDamageBonus = Number(sum.bossDamageBonus.toFixed(1));
  sum.monsterDamageBonus = Number(sum.monsterDamageBonus.toFixed(1));
  sum.damageResistance = Number(Math.min(60, sum.damageResistance).toFixed(1));
  return sum;
}

export function computeTotalCharacterStats(snapshot: PlayerInventorySnapshot): {
  base: ItemStatsPayload;
  bonus: ItemStatsPayload;
  total: ItemStatsPayload;
} {
  const base = getBaseCharacterStatsForClass(snapshot.characterId, snapshot.characterLevel);
  const bonus = computeEquipmentModifierBonus(snapshot.equippedBySlot);
  const total: ItemStatsPayload = {
    attack: base.attack + bonus.attack,
    defense: base.defense + bonus.defense,
    hp: base.hp + bonus.hp,
    mana: base.mana + bonus.mana,
    stamina: base.stamina + bonus.stamina,
    criticalChance: Math.min(100, Number((base.criticalChance + bonus.criticalChance).toFixed(1))),
    criticalDamage: Number((base.criticalDamage + bonus.criticalDamage).toFixed(1)),
    attackSpeed: Number((base.attackSpeed + bonus.attackSpeed).toFixed(2)),
    movementSpeed: Number((base.movementSpeed + bonus.movementSpeed).toFixed(2)),
    elementalDamage: base.elementalDamage + bonus.elementalDamage,
    elementalResistance: base.elementalResistance + bonus.elementalResistance,
    hpRegen: Number((base.hpRegen + bonus.hpRegen).toFixed(1)),
    manaRegen: Number((base.manaRegen + bonus.manaRegen).toFixed(1)),
    cooldownReduction: bonus.cooldownReduction,
    bossDamageBonus: bonus.bossDamageBonus,
    monsterDamageBonus: bonus.monsterDamageBonus,
    damageResistance: bonus.damageResistance,
  };
  return { base, bonus, total };
}

export function validateCanEquipItem(
  snapshot: PlayerInventorySnapshot,
  item: InventoryItemInstance
): { valid: boolean; reason?: string; targetSlot?: EquipmentSlotType } {
  const catalog = ITEM_CATALOG[item.itemId];
  if (!catalog || !catalog.equipSlot) {
    return { valid: false, reason: 'Item is not equippable equipment.' };
  }
  if (snapshot.characterLevel < catalog.requiredLevel) {
    return {
      valid: false,
      reason: `Requires character Level ${catalog.requiredLevel} (current Level ${snapshot.characterLevel}).`,
    };
  }
  if (
    catalog.allowedClasses !== 'All' &&
    !catalog.allowedClasses.includes(snapshot.characterId)
  ) {
    return {
      valid: false,
      reason: `${catalog.name} is restricted to ${catalog.allowedClasses.join(', ')} class.`,
    };
  }

  const slot = catalog.equipSlot;
  if (ACCESSORY_SLOT_ORDER.includes(slot) && !snapshot.equippedBySlot[slot]) {
    const equippedAccessoryCount = ACCESSORY_SLOT_ORDER.filter((s) =>
      Boolean(snapshot.equippedBySlot[s])
    ).length;
    if (equippedAccessoryCount >= snapshot.maxAccessorySlots) {
      return {
        valid: false,
        reason: `Accessory slot limit (${snapshot.maxAccessorySlots}) reached. Unequip an accessory or expand cap.`,
      };
    }
  }

  return { valid: true, targetSlot: slot };
}

export function compareEquipmentItems(
  candidate: InventoryItemInstance,
  currentlyEquipped: InventoryItemInstance | undefined
): Partial<Record<keyof ItemStatsPayload, number>> {
  const candStats = computeItemInstanceStats(candidate);
  const currStats = computeItemInstanceStats(currentlyEquipped);
  const delta: Partial<Record<keyof ItemStatsPayload, number>> = {};
  (Object.keys(candStats) as Array<keyof ItemStatsPayload>).forEach((key) => {
    const diff = Number((candStats[key] - currStats[key]).toFixed(2));
    if (diff !== 0) {
      delta[key] = diff;
    }
  });
  return delta;
}

export function computeUpgradeSpec(instance: InventoryItemInstance): UpgradeRequirementSpec {
  const catalog = ITEM_CATALOG[instance.itemId];
  if (!catalog || !catalog.equipSlot) {
    return {
      currentLevel: instance.upgradeLevel,
      nextLevel: instance.upgradeLevel,
      minUpgradeLevel: 0,
      maxUpgradeLevel: 0,
      canUpgrade: false,
      reason: 'Only Weapons, Armor, and Accessories can be upgraded.',
      goldCost: 0,
      materialItemId: 'upg_forge_stone',
      materialRequired: 0,
      protectionItemId: 'upg_protection_charm',
      successProbability: 0,
      statGainPercent: 0,
    };
  }

  const rarityCfg = RARITY_CONFIG_MAP[catalog.rarity];
  const maxUpgrade = rarityCfg.upgradeLimit;
  if (instance.upgradeLevel >= maxUpgrade) {
    return {
      currentLevel: instance.upgradeLevel,
      nextLevel: instance.upgradeLevel,
      minUpgradeLevel: 0,
      maxUpgradeLevel: maxUpgrade,
      canUpgrade: false,
      reason: `${catalog.rarity} maximum upgrade cap (+${maxUpgrade}) reached.`,
      goldCost: 0,
      materialItemId: 'upg_forge_stone',
      materialRequired: 0,
      protectionItemId: 'upg_protection_charm',
      successProbability: 0,
      statGainPercent: 0,
    };
  }

  const nextLevel = instance.upgradeLevel + 1;
  const goldCost = Math.round((120 + nextLevel * 95) * (0.85 + rarityCfg.rank * 0.22));
  const materialRequired = Math.max(1, Math.ceil(nextLevel / 2));
  const successProbability = Number(
    Math.max(0.25, Math.min(0.98, 1.0 - instance.upgradeLevel * 0.055)).toFixed(2)
  );

  return {
    currentLevel: instance.upgradeLevel,
    nextLevel,
    minUpgradeLevel: 0,
    maxUpgradeLevel: maxUpgrade,
    canUpgrade: true,
    goldCost,
    materialItemId: 'upg_forge_stone',
    materialRequired,
    protectionItemId: 'upg_protection_charm',
    successProbability,
    statGainPercent: 12,
  };
}

export function filterAndSortInventory(
  slots: InventoryItemInstance[],
  category: ItemCategory | 'All',
  searchQuery: string,
  sortMode: InventorySortMode
): InventoryItemInstance[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered = slots.filter((inst) => {
    const def = ITEM_CATALOG[inst.itemId];
    if (!def) return false;
    if (category !== 'All' && def.category !== category) return false;
    if (
      q &&
      !def.name.toLowerCase().includes(q) &&
      !def.itemId.toLowerCase().includes(q) &&
      !def.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const da = ITEM_CATALOG[a.itemId];
    const db = ITEM_CATALOG[b.itemId];
    if (!da || !db) return 0;
    if (sortMode === 'RarityDesc') {
      const rankDiff = RARITY_CONFIG_MAP[db.rarity].rank - RARITY_CONFIG_MAP[da.rarity].rank;
      if (rankDiff !== 0) return rankDiff;
      return b.upgradeLevel - a.upgradeLevel;
    }
    if (sortMode === 'Category') {
      return da.category.localeCompare(db.category) || da.name.localeCompare(db.name);
    }
    if (sortMode === 'RequiredLevelDesc') {
      return db.requiredLevel - da.requiredLevel || da.name.localeCompare(db.name);
    }
    if (sortMode === 'QuantityDesc') {
      return b.quantity - a.quantity || da.name.localeCompare(db.name);
    }
    return da.name.localeCompare(db.name);
  });
}

export function rollServerLootDrops(params: {
  sourceTier: LootSourceTier;
  difficulty: 'Normal' | 'Hard' | 'Nightmare';
  distributionMode: LootDistributionMode;
  partyPlayers: Array<{ playerId: string; nickname: string }>;
  roundRobinCursor: number;
  rng?: () => number;
}): { drops: RolledLootOutcome[]; nextRoundRobinCursor: number } {
  const rng = params.rng ?? Math.random;
  const table = LOOT_TABLES[params.sourceTier] ?? [];
  const diffChanceBonus =
    params.difficulty === 'Nightmare' ? 0.18 : params.difficulty === 'Hard' ? 0.08 : 0;
  const baseGold =
    params.sourceTier === 'FinalBoss'
      ? 620
      : params.sourceTier === 'MiniBoss'
        ? 340
        : params.sourceTier === 'EliteMonster'
          ? 160
          : params.sourceTier === 'DungeonChest'
            ? 240
            : 75;

  const drops: RolledLootOutcome[] = [];
  let cursor = params.roundRobinCursor;

  for (let i = 0; i < table.length; i += 1) {
    const entry = table[i];
    const effectiveChance = Math.min(1, entry.dropChance + diffChanceBonus);
    if (rng() > effectiveChance) continue;

    const item = ITEM_CATALOG[entry.itemId];
    if (!item) continue;

    const qty =
      entry.minQuantity +
      Math.floor(rng() * (Math.max(entry.minQuantity, entry.maxQuantity) - entry.minQuantity + 1));

    const eligible = params.partyPlayers;
    let assignedPlayerId: string | undefined;
    let assignedNickname: string | undefined;

    if (eligible.length > 0) {
      if (params.distributionMode === 'PersonalLoot') {
        assignedPlayerId = eligible[0].playerId;
        assignedNickname = eligible[0].nickname;
      } else if (params.distributionMode === 'RoundRobin') {
        const idx = cursor % eligible.length;
        assignedPlayerId = eligible[idx].playerId;
        assignedNickname = eligible[idx].nickname;
        cursor += 1;
      } else if (params.distributionMode === 'PartyLoot') {
        assignedPlayerId = eligible[0].playerId;
        assignedNickname = eligible[0].nickname;
      } else {
        // NeedGreed starts unclaimed until server resolves player votes
        assignedPlayerId = undefined;
        assignedNickname = undefined;
      }
    }

    drops.push({
      dropId: `drop_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      sourceTier: params.sourceTier,
      itemId: entry.itemId,
      itemName: item.name,
      rarity: item.rarity,
      quantity: qty,
      goldReward: i === 0 ? Math.round(baseGold * (1 + diffChanceBonus)) : 0,
      distributionMode: params.distributionMode,
      assignedPlayerId,
      assignedNickname,
      claimed: false,
    });
  }

  if (drops.length === 0) {
    drops.push({
      dropId: `drop_${Date.now()}_fallback_${Math.floor(rng() * 10000)}`,
      sourceTier: params.sourceTier,
      itemId: 'upg_forge_stone',
      itemName: ITEM_CATALOG.upg_forge_stone.name,
      rarity: 'Rare',
      quantity: 1,
      goldReward: baseGold,
      distributionMode: params.distributionMode,
      assignedPlayerId: params.partyPlayers[0]?.playerId,
      assignedNickname: params.partyPlayers[0]?.nickname,
      claimed: false,
    });
  }

  return { drops, nextRoundRobinCursor: cursor };
}

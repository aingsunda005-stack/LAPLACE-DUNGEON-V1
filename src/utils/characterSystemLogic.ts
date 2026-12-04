export type RpgClassId = 'warrior' | 'mage' | 'archer' | 'rogue';

export type CharacterAnimationState =
  | 'LobbyIdle'
  | 'Idle'
  | 'Walk'
  | 'Run'
  | 'Sprint'
  | 'Jump'
  | 'Fall'
  | 'Landing'
  | 'Attack'
  | 'HeavyAttack'
  | 'Skill1'
  | 'Skill2'
  | 'Skill3'
  | 'Ultimate'
  | 'HitReaction'
  | 'Death';

export type RpgWeaponKind =
  | 'greatsword_shield'
  | 'arcane_staff'
  | 'recurve_bow'
  | 'dual_daggers';

export interface CharacterSkillSpec {
  id: string;
  slotIndex: 0 | 1 | 2;
  name: string;
  description: string;
  trigger: 'Skill1' | 'Skill2' | 'Skill3';
  cooldownSeconds: number;
  manaCost: number;
  staminaCost: number;
  baseDamage: number;
  scalingMultiplier: number;
  usesMagic: boolean;
  rangeMeters: number;
  unlockLevel: number;
  vfxColorHex: string;
}

export interface CharacterUltimateSpec {
  id: string;
  name: string;
  description: string;
  requiredEnergy: number;
  cooldownSeconds: number;
  baseDamage: number;
  scalingMultiplier: number;
  usesMagic: boolean;
  effectRadius: number;
  auraDurationSeconds: number;
  vfxColorHex: string;
}

export interface BaseCharacterStats {
  maxHp: number;
  maxMana: number;
  maxStamina: number;
  physicalAttack: number;
  magicAttack: number;
  defense: number;
  criticalRate: number;
  criticalDamage: number;
  movementSpeed: number;
  attackSpeed: number;
  hpRegenPerSec: number;
  manaRegenPerSec: number;
  staminaRegenPerSec: number;
  staminaRegenDelaySec: number;
  hpPerLevel: number;
  manaPerLevel: number;
  staminaPerLevel: number;
  physAtkPerLevel: number;
  magicAtkPerLevel: number;
  defensePerLevel: number;
  critRatePerLevel: number;
}

export interface ComputedCharacterStats {
  maxHp: number;
  maxMana: number;
  maxStamina: number;
  physicalAttack: number;
  magicAttack: number;
  defense: number;
  criticalRate: number;
  criticalDamage: number;
  movementSpeed: number;
  attackSpeed: number;
  hpRegenPerSec: number;
  manaRegenPerSec: number;
  staminaRegenPerSec: number;
  staminaRegenDelaySec: number;
}

export type StatModifierAttribute =
  | 'maxHp'
  | 'maxMana'
  | 'physicalAttack'
  | 'magicAttack'
  | 'defense'
  | 'criticalRate'
  | 'criticalDamage'
  | 'movementSpeed'
  | 'attackSpeed';

export interface StatModifierTemplate {
  id: string;
  label: string;
  kind: 'buff' | 'debuff';
  attribute: StatModifierAttribute;
  flatBonus: number;
  percentMultiplier: number;
}

export interface RpgCharacterClassSpec {
  id: RpgClassId;
  name: string;
  role: string;
  description: string;
  highlights: string[];
  prefabPath: string;
  animatorControllerPath: string;
  weaponKind: RpgWeaponKind;
  weaponLabel: string;
  accentHex: string;
  primaryHex: string;
  secondaryHex: string;
  visorHex: string;
  shoulderScale: number;
  bodyScaleY: number;
  baseStats: BaseCharacterStats;
  skills: [CharacterSkillSpec, CharacterSkillSpec, CharacterSkillSpec];
  ultimate: CharacterUltimateSpec;
}

export const SELECTED_CHARACTER_STORAGE_KEY = 'laplace_selected_rpg_character_v1';
export const MAX_CHARACTER_LEVEL = 60;

export const RPG_CHARACTER_CLASSES: RpgCharacterClassSpec[] = [
  {
    id: 'warrior',
    name: 'Warrior',
    role: 'Melee Fighter',
    description:
      'Frontline vanguard boasting massive HP, devastating physical cleaves, high armor defense, and steady mobility with a small mana pool.',
    highlights: ['High HP', 'High Physical Attack', 'High Defense', 'Moderate Mobility', 'Low Mana'],
    prefabPath: 'Assets/Characters/Prefabs/RPG_Warrior.prefab',
    animatorControllerPath: 'Assets/Characters/Animations/WarriorAnimator.controller',
    weaponKind: 'greatsword_shield',
    weaponLabel: 'Crimson Greatsword & Aegis Shield',
    accentHex: '#ef4444',
    primaryHex: '#272025',
    secondaryHex: '#47363c',
    visorHex: '#fb7185',
    shoulderScale: 1.24,
    bodyScaleY: 1.02,
    baseStats: {
      maxHp: 1400,
      maxMana: 180,
      maxStamina: 120,
      physicalAttack: 145,
      magicAttack: 35,
      defense: 115,
      criticalRate: 14,
      criticalDamage: 155,
      movementSpeed: 5.4,
      attackSpeed: 1.0,
      hpRegenPerSec: 8,
      manaRegenPerSec: 6,
      staminaRegenPerSec: 22,
      staminaRegenDelaySec: 0.85,
      hpPerLevel: 135,
      manaPerLevel: 12,
      staminaPerLevel: 4,
      physAtkPerLevel: 14,
      magicAtkPerLevel: 3,
      defensePerLevel: 11,
      critRatePerLevel: 0.25,
    },
    skills: [
      {
        id: 'warrior_heavy_slash',
        slotIndex: 0,
        name: 'Heavy Slash',
        description: 'Crushing overhead greatsword cleave dealing high physical damage.',
        trigger: 'Skill1',
        cooldownSeconds: 5.5,
        manaCost: 24,
        staminaCost: 12,
        baseDamage: 185,
        scalingMultiplier: 1.55,
        usesMagic: false,
        rangeMeters: 3.2,
        unlockLevel: 1,
        vfxColorHex: '#f87171',
      },
      {
        id: 'warrior_shield_break',
        slotIndex: 1,
        name: 'Shield Break',
        description: 'Forceful bash shattering enemy guard and reducing Defense.',
        trigger: 'Skill2',
        cooldownSeconds: 8,
        manaCost: 30,
        staminaCost: 15,
        baseDamage: 165,
        scalingMultiplier: 1.3,
        usesMagic: false,
        rangeMeters: 2.8,
        unlockLevel: 1,
        vfxColorHex: '#fb923c',
      },
      {
        id: 'warrior_whirlwind_attack',
        slotIndex: 2,
        name: 'Whirlwind Attack',
        description: '360-degree spinning blade cyclone striking surrounding enemies.',
        trigger: 'Skill3',
        cooldownSeconds: 10,
        manaCost: 38,
        staminaCost: 22,
        baseDamage: 240,
        scalingMultiplier: 1.8,
        usesMagic: false,
        rangeMeters: 4.2,
        unlockLevel: 1,
        vfxColorHex: '#ef4444',
      },
    ],
    ultimate: {
      id: 'warrior_berserker_awakening',
      name: 'Berserker Awakening',
      description: 'Erupts in a seismic crimson shockwave and boosts Physical Attack (+35%) & Defense (+20%).',
      requiredEnergy: 100,
      cooldownSeconds: 28,
      baseDamage: 520,
      scalingMultiplier: 2.6,
      usesMagic: false,
      effectRadius: 6.5,
      auraDurationSeconds: 8,
      vfxColorHex: '#dc2626',
    },
  },
  {
    id: 'mage',
    name: 'Mage',
    role: 'Magic Damage Dealer',
    description:
      'Ranged elemental arcanist commanding immense Magic Attack and deep Mana reserves while trading off HP and physical Defense.',
    highlights: ['High Magic Attack', 'High Mana', 'Low HP', 'Low Defense', 'Ranged Attack'],
    prefabPath: 'Assets/Characters/Prefabs/RPG_Mage.prefab',
    animatorControllerPath: 'Assets/Characters/Animations/MageAnimator.controller',
    weaponKind: 'arcane_staff',
    weaponLabel: 'Astral Catalyst Staff',
    accentHex: '#38bdf8',
    primaryHex: '#172554',
    secondaryHex: '#1e3a8a',
    visorHex: '#67e8f9',
    shoulderScale: 0.9,
    bodyScaleY: 1.01,
    baseStats: {
      maxHp: 820,
      maxMana: 460,
      maxStamina: 100,
      physicalAttack: 38,
      magicAttack: 168,
      defense: 55,
      criticalRate: 18,
      criticalDamage: 165,
      movementSpeed: 5.1,
      attackSpeed: 1.05,
      hpRegenPerSec: 5,
      manaRegenPerSec: 18,
      staminaRegenPerSec: 20,
      staminaRegenDelaySec: 0.85,
      hpPerLevel: 76,
      manaPerLevel: 34,
      staminaPerLevel: 3,
      physAtkPerLevel: 3,
      magicAtkPerLevel: 17,
      defensePerLevel: 5,
      critRatePerLevel: 0.35,
    },
    skills: [
      {
        id: 'mage_fireball',
        slotIndex: 0,
        name: 'Fireball',
        description: 'Launches an explosive solar orb dealing heavy Magic Attack damage.',
        trigger: 'Skill1',
        cooldownSeconds: 4.5,
        manaCost: 42,
        staminaCost: 0,
        baseDamage: 215,
        scalingMultiplier: 1.6,
        usesMagic: true,
        rangeMeters: 14,
        unlockLevel: 1,
        vfxColorHex: '#f97316',
      },
      {
        id: 'mage_ice_shard',
        slotIndex: 1,
        name: 'Ice Shard',
        description: 'Fires piercing frost lances that chill and slow targets.',
        trigger: 'Skill2',
        cooldownSeconds: 6.5,
        manaCost: 52,
        staminaCost: 0,
        baseDamage: 195,
        scalingMultiplier: 1.45,
        usesMagic: true,
        rangeMeters: 15,
        unlockLevel: 1,
        vfxColorHex: '#22d3ee',
      },
      {
        id: 'mage_arcane_blast',
        slotIndex: 2,
        name: 'Arcane Blast',
        description: 'Detonates a concentrated arcane nova around the target zone.',
        trigger: 'Skill3',
        cooldownSeconds: 9.5,
        manaCost: 75,
        staminaCost: 0,
        baseDamage: 270,
        scalingMultiplier: 1.9,
        usesMagic: true,
        rangeMeters: 12,
        unlockLevel: 1,
        vfxColorHex: '#60a5fa',
      },
    ],
    ultimate: {
      id: 'mage_meteor_storm',
      name: 'Meteor Storm',
      description: 'Calls down cascading celestial meteors and amplifies Magic Attack by +35%.',
      requiredEnergy: 100,
      cooldownSeconds: 30,
      baseDamage: 610,
      scalingMultiplier: 3.1,
      usesMagic: true,
      effectRadius: 9,
      auraDurationSeconds: 7,
      vfxColorHex: '#38bdf8',
    },
  },
  {
    id: 'archer',
    name: 'Archer',
    role: 'Ranged Damage Dealer',
    description:
      'Precision marksman pairing high Attack and Critical Rate with brisk battlefield mobility and balanced HP and Mana.',
    highlights: ['High Attack', 'High Critical Rate', 'High Mobility', 'Moderate HP', 'Moderate Mana'],
    prefabPath: 'Assets/Characters/Prefabs/RPG_Archer.prefab',
    animatorControllerPath: 'Assets/Characters/Animations/ArcherAnimator.controller',
    weaponKind: 'recurve_bow',
    weaponLabel: 'Zephyr Recurve Bow',
    accentHex: '#22c55e',
    primaryHex: '#142b23',
    secondaryHex: '#1f4537',
    visorHex: '#4ade80',
    shoulderScale: 0.94,
    bodyScaleY: 1.03,
    baseStats: {
      maxHp: 1020,
      maxMana: 270,
      maxStamina: 130,
      physicalAttack: 142,
      magicAttack: 52,
      defense: 72,
      criticalRate: 32,
      criticalDamage: 175,
      movementSpeed: 6.1,
      attackSpeed: 1.25,
      hpRegenPerSec: 6,
      manaRegenPerSec: 10,
      staminaRegenPerSec: 25,
      staminaRegenDelaySec: 0.85,
      hpPerLevel: 96,
      manaPerLevel: 18,
      staminaPerLevel: 4,
      physAtkPerLevel: 14,
      magicAtkPerLevel: 4,
      defensePerLevel: 6.5,
      critRatePerLevel: 0.55,
    },
    skills: [
      {
        id: 'archer_multi_shot',
        slotIndex: 0,
        name: 'Multi Shot',
        description: 'Looses five high-velocity arrows in a sweeping fan.',
        trigger: 'Skill1',
        cooldownSeconds: 5,
        manaCost: 28,
        staminaCost: 10,
        baseDamage: 190,
        scalingMultiplier: 1.4,
        usesMagic: false,
        rangeMeters: 16,
        unlockLevel: 1,
        vfxColorHex: '#4ade80',
      },
      {
        id: 'archer_piercing_arrow',
        slotIndex: 1,
        name: 'Piercing Arrow',
        description: 'Charges a penetrating rail-bolt with elevated critical strike chance.',
        trigger: 'Skill2',
        cooldownSeconds: 7.5,
        manaCost: 36,
        staminaCost: 12,
        baseDamage: 235,
        scalingMultiplier: 1.75,
        usesMagic: false,
        rangeMeters: 20,
        unlockLevel: 1,
        vfxColorHex: '#34d399',
      },
      {
        id: 'archer_rain_of_arrows',
        slotIndex: 2,
        name: 'Rain of Arrows',
        description: 'Showers an aerial volley across a wide tactical zone.',
        trigger: 'Skill3',
        cooldownSeconds: 10.5,
        manaCost: 48,
        staminaCost: 16,
        baseDamage: 260,
        scalingMultiplier: 1.85,
        usesMagic: false,
        rangeMeters: 18,
        unlockLevel: 1,
        vfxColorHex: '#86efac',
      },
    ],
    ultimate: {
      id: 'archer_celestial_barrage',
      name: 'Celestial Barrage',
      description: 'Unleashes a starlight arrow storm and grants +25% Critical Rate.',
      requiredEnergy: 100,
      cooldownSeconds: 26,
      baseDamage: 560,
      scalingMultiplier: 2.8,
      usesMagic: false,
      effectRadius: 8,
      auraDurationSeconds: 7,
      vfxColorHex: '#22c55e',
    },
  },
  {
    id: 'rogue',
    name: 'Rogue',
    role: 'Assassin',
    description:
      'High-speed shadow assassin delivering lethal Critical Damage and explosive dashes while relying on agility over Defense.',
    highlights: ['High Attack', 'High Critical Damage', 'Very High Mobility', 'Moderate HP', 'Low Defense'],
    prefabPath: 'Assets/Characters/Prefabs/RPG_Rogue.prefab',
    animatorControllerPath: 'Assets/Characters/Animations/RogueAnimator.controller',
    weaponKind: 'dual_daggers',
    weaponLabel: 'Twin Nightshade Daggers',
    accentHex: '#a855f7',
    primaryHex: '#1f162e',
    secondaryHex: '#372454',
    visorHex: '#c084fc',
    shoulderScale: 0.86,
    bodyScaleY: 0.99,
    baseStats: {
      maxHp: 980,
      maxMana: 230,
      maxStamina: 150,
      physicalAttack: 152,
      magicAttack: 42,
      defense: 58,
      criticalRate: 28,
      criticalDamage: 215,
      movementSpeed: 6.8,
      attackSpeed: 1.38,
      hpRegenPerSec: 6,
      manaRegenPerSec: 11,
      staminaRegenPerSec: 29,
      staminaRegenDelaySec: 0.75,
      hpPerLevel: 92,
      manaPerLevel: 15,
      staminaPerLevel: 5,
      physAtkPerLevel: 15,
      magicAtkPerLevel: 4,
      defensePerLevel: 5.5,
      critRatePerLevel: 0.45,
    },
    skills: [
      {
        id: 'rogue_shadow_strike',
        slotIndex: 0,
        name: 'Shadow Strike',
        description: 'Blinks behind the target with a lethal twin-dagger ambush.',
        trigger: 'Skill1',
        cooldownSeconds: 5,
        manaCost: 26,
        staminaCost: 14,
        baseDamage: 215,
        scalingMultiplier: 1.65,
        usesMagic: false,
        rangeMeters: 5.5,
        unlockLevel: 1,
        vfxColorHex: '#c084fc',
      },
      {
        id: 'rogue_dash',
        slotIndex: 1,
        name: 'Dash',
        description: 'High-velocity shadow step granting brief evasion and Attack Speed.',
        trigger: 'Skill2',
        cooldownSeconds: 4,
        manaCost: 14,
        staminaCost: 22,
        baseDamage: 110,
        scalingMultiplier: 1.0,
        usesMagic: false,
        rangeMeters: 7.5,
        unlockLevel: 1,
        vfxColorHex: '#a855f7',
      },
      {
        id: 'rogue_phantom_slash',
        slotIndex: 2,
        name: 'Phantom Slash',
        description: 'Unleashes rapid afterimage cuts amplified by Critical Damage.',
        trigger: 'Skill3',
        cooldownSeconds: 8.5,
        manaCost: 34,
        staminaCost: 20,
        baseDamage: 255,
        scalingMultiplier: 1.95,
        usesMagic: false,
        rangeMeters: 4.5,
        unlockLevel: 1,
        vfxColorHex: '#e879f9',
      },
    ],
    ultimate: {
      id: 'rogue_shadow_execution',
      name: 'Shadow Execution',
      description: 'Cross-dimensional finisher slashing every target inside the shadow sigil.',
      requiredEnergy: 100,
      cooldownSeconds: 25,
      baseDamage: 590,
      scalingMultiplier: 3.0,
      usesMagic: false,
      effectRadius: 6,
      auraDurationSeconds: 6,
      vfxColorHex: '#9333ea',
    },
  },
];

export const AVAILABLE_STAT_MODIFIERS: StatModifierTemplate[] = [
  {
    id: 'buff_battle_shout',
    label: 'Battle Shout (+20% Phys Atk)',
    kind: 'buff',
    attribute: 'physicalAttack',
    flatBonus: 0,
    percentMultiplier: 0.2,
  },
  {
    id: 'buff_arcane_flow',
    label: 'Arcane Flow (+25% Magic Atk)',
    kind: 'buff',
    attribute: 'magicAttack',
    flatBonus: 0,
    percentMultiplier: 0.25,
  },
  {
    id: 'buff_iron_skin',
    label: 'Iron Skin (+30% Defense)',
    kind: 'buff',
    attribute: 'defense',
    flatBonus: 0,
    percentMultiplier: 0.3,
  },
  {
    id: 'buff_windstep',
    label: 'Windstep (+18% Move Speed)',
    kind: 'buff',
    attribute: 'movementSpeed',
    flatBonus: 0,
    percentMultiplier: 0.18,
  },
  {
    id: 'debuff_armor_sunder',
    label: 'Armor Sunder (-25% Defense)',
    kind: 'debuff',
    attribute: 'defense',
    flatBonus: 0,
    percentMultiplier: -0.25,
  },
  {
    id: 'debuff_frost_chill',
    label: 'Frost Chill (-20% Move Speed)',
    kind: 'debuff',
    attribute: 'movementSpeed',
    flatBonus: 0,
    percentMultiplier: -0.2,
  },
];

export function isRpgClassId(value: unknown): value is RpgClassId {
  return value === 'warrior' || value === 'mage' || value === 'archer' || value === 'rogue';
}

export function getRpgClassSpec(id: RpgClassId | string | null | undefined): RpgCharacterClassSpec {
  if (isRpgClassId(id)) {
    return RPG_CHARACTER_CLASSES.find((c) => c.id === id) ?? RPG_CHARACTER_CLASSES[0];
  }
  return RPG_CHARACTER_CLASSES[0];
}

export function loadSelectedCharacterId(storage: Pick<Storage, 'getItem'> | null): RpgClassId {
  if (!storage) return 'warrior';
  const raw = storage.getItem(SELECTED_CHARACTER_STORAGE_KEY);
  return isRpgClassId(raw) ? raw : 'warrior';
}

export function saveSelectedCharacterId(
  id: RpgClassId,
  storage: Pick<Storage, 'setItem'> | null
): void {
  if (!storage) return;
  storage.setItem(SELECTED_CHARACTER_STORAGE_KEY, id);
}

export function calculateRequiredCharacterExp(level: number): number {
  const safeLevel = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  return 120 * safeLevel * safeLevel;
}

export function applyBackendExpGrant(
  currentLevel: number,
  currentExp: number,
  totalExp: number,
  deltaExp: number,
  maxLevel = MAX_CHARACTER_LEVEL
): {
  level: number;
  exp: number;
  totalExp: number;
  requiredExp: number;
  leveledUpBy: number;
} {
  let level = Math.max(1, Math.min(maxLevel, Math.floor(currentLevel)));
  let exp = Math.max(0, Math.floor(currentExp));
  const safeDelta = Math.max(0, Math.floor(deltaExp));
  const nextTotalExp = Math.max(0, Math.floor(totalExp)) + safeDelta;
  let leveledUpBy = 0;

  if (level >= maxLevel) {
    return {
      level: maxLevel,
      exp: 0,
      totalExp: nextTotalExp,
      requiredExp: calculateRequiredCharacterExp(maxLevel),
      leveledUpBy: 0,
    };
  }

  exp += safeDelta;
  while (level < maxLevel) {
    const req = calculateRequiredCharacterExp(level);
    if (exp < req) break;
    exp -= req;
    level += 1;
    leveledUpBy += 1;
  }

  if (level >= maxLevel) {
    exp = 0;
  }

  return {
    level,
    exp,
    totalExp: nextTotalExp,
    requiredExp: calculateRequiredCharacterExp(level),
    leveledUpBy,
  };
}

function applyModifiers(
  baseValue: number,
  attr: StatModifierAttribute,
  modifiers: StatModifierTemplate[]
): number {
  let flat = 0;
  let pct = 0;
  for (const mod of modifiers) {
    if (mod.attribute === attr) {
      flat += mod.flatBonus;
      pct += mod.percentMultiplier;
    }
  }
  return Math.max(0, (baseValue + flat) * Math.max(0.1, 1 + pct));
}

export function computeCharacterStatsAtLevel(
  spec: RpgCharacterClassSpec,
  level: number,
  modifiers: StatModifierTemplate[] = []
): ComputedCharacterStats {
  const safeLevel = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  const lvOffset = safeLevel - 1;
  const b = spec.baseStats;

  return {
    maxHp: Math.round(applyModifiers(b.maxHp + b.hpPerLevel * lvOffset, 'maxHp', modifiers)),
    maxMana: Math.round(applyModifiers(b.maxMana + b.manaPerLevel * lvOffset, 'maxMana', modifiers)),
    maxStamina: Math.round(b.maxStamina + b.staminaPerLevel * lvOffset),
    physicalAttack: Math.round(
      applyModifiers(b.physicalAttack + b.physAtkPerLevel * lvOffset, 'physicalAttack', modifiers)
    ),
    magicAttack: Math.round(
      applyModifiers(b.magicAttack + b.magicAtkPerLevel * lvOffset, 'magicAttack', modifiers)
    ),
    defense: Math.round(
      applyModifiers(b.defense + b.defensePerLevel * lvOffset, 'defense', modifiers)
    ),
    criticalRate: Number(
      Math.min(
        100,
        applyModifiers(b.criticalRate + b.critRatePerLevel * lvOffset, 'criticalRate', modifiers)
      ).toFixed(1)
    ),
    criticalDamage: Math.round(applyModifiers(b.criticalDamage, 'criticalDamage', modifiers)),
    movementSpeed: Number(
      applyModifiers(b.movementSpeed, 'movementSpeed', modifiers).toFixed(2)
    ),
    attackSpeed: Number(applyModifiers(b.attackSpeed, 'attackSpeed', modifiers).toFixed(2)),
    hpRegenPerSec: b.hpRegenPerSec,
    manaRegenPerSec: b.manaRegenPerSec,
    staminaRegenPerSec: b.staminaRegenPerSec,
    staminaRegenDelaySec: b.staminaRegenDelaySec,
  };
}

export function applyHealthDamage(
  currentHp: number,
  maxHp: number,
  rawDamage: number,
  defense: number
): { currentHp: number; mitigatedDamage: number; isDead: boolean } {
  const clampedMax = Math.max(1, maxHp);
  const clampedCur = Math.max(0, Math.min(clampedMax, currentHp));
  const safeRaw = Math.max(0, rawDamage);
  const mitigation = Math.max(0, defense) / (Math.max(0, defense) + 180);
  const finalDamage = Math.max(1, Math.round(safeRaw * (1 - mitigation)));
  const nextHp = Math.max(0, clampedCur - finalDamage);
  return {
    currentHp: nextHp,
    mitigatedDamage: safeRaw === 0 ? 0 : finalDamage,
    isDead: nextHp <= 0,
  };
}

export function applyHealthHeal(currentHp: number, maxHp: number, healAmount: number): number {
  const clampedMax = Math.max(1, maxHp);
  const safeHeal = Math.max(0, healAmount);
  return Math.min(clampedMax, Math.max(0, currentHp) + safeHeal);
}

export function stepHealthRegen(
  currentHp: number,
  maxHp: number,
  regenPerSec: number,
  dt: number
): number {
  if (currentHp <= 0 || currentHp >= maxHp || regenPerSec <= 0 || dt <= 0) {
    return Math.min(maxHp, Math.max(0, currentHp));
  }
  return Math.min(maxHp, currentHp + regenPerSec * dt);
}

export function canConsumeMana(currentMana: number, manaCost: number): boolean {
  return currentMana >= Math.max(0, manaCost);
}

export function consumeMana(
  currentMana: number,
  manaCost: number
): { success: boolean; remainingMana: number } {
  const cost = Math.max(0, manaCost);
  if (currentMana < cost) {
    return { success: false, remainingMana: currentMana };
  }
  return { success: true, remainingMana: Math.max(0, currentMana - cost) };
}

export function stepManaRegen(
  currentMana: number,
  maxMana: number,
  regenPerSec: number,
  dt: number
): number {
  if (currentMana >= maxMana || regenPerSec <= 0 || dt <= 0) {
    return Math.min(maxMana, Math.max(0, currentMana));
  }
  return Math.min(maxMana, currentMana + regenPerSec * dt);
}

export function consumeStamina(
  currentStamina: number,
  staminaCost: number,
  regenDelaySeconds: number
): { success: boolean; remainingStamina: number; regenDelayRemaining: number } {
  const cost = Math.max(0, staminaCost);
  if (currentStamina < cost) {
    return { success: false, remainingStamina: currentStamina, regenDelayRemaining: 0 };
  }
  return {
    success: true,
    remainingStamina: Math.max(0, currentStamina - cost),
    regenDelayRemaining: Math.max(0, regenDelaySeconds),
  };
}

export function stepStaminaRegen(
  currentStamina: number,
  maxStamina: number,
  regenDelayRemaining: number,
  regenPerSec: number,
  dt: number
): { stamina: number; regenDelayRemaining: number } {
  if (dt <= 0) {
    return { stamina: Math.min(maxStamina, Math.max(0, currentStamina)), regenDelayRemaining };
  }
  if (regenDelayRemaining > 0) {
    const nextDelay = Math.max(0, regenDelayRemaining - dt);
    return {
      stamina: Math.min(maxStamina, Math.max(0, currentStamina)),
      regenDelayRemaining: nextDelay,
    };
  }
  return {
    stamina: Math.min(maxStamina, Math.max(0, currentStamina) + Math.max(0, regenPerSec) * dt),
    regenDelayRemaining: 0,
  };
}

export function canActivateSkill(
  skill: CharacterSkillSpec,
  characterLevel: number,
  cooldownRemaining: number,
  currentMana: number,
  currentStamina: number
): { ok: boolean; reason?: string } {
  if (characterLevel < skill.unlockLevel) {
    return { ok: false, reason: `Requires Lv.${skill.unlockLevel}` };
  }
  if (cooldownRemaining > 0.01) {
    return { ok: false, reason: `Cooldown ${cooldownRemaining.toFixed(1)}s` };
  }
  if (currentMana < skill.manaCost) {
    return { ok: false, reason: `Insufficient Mana (${skill.manaCost})` };
  }
  if (currentStamina < skill.staminaCost) {
    return { ok: false, reason: `Insufficient Stamina (${skill.staminaCost})` };
  }
  return { ok: true };
}

export function canActivateUltimate(
  currentEnergy: number,
  requiredEnergy: number,
  cooldownRemaining: number
): { ok: boolean; reason?: string } {
  if (cooldownRemaining > 0.01) {
    return { ok: false, reason: `Cooldown ${cooldownRemaining.toFixed(1)}s` };
  }
  if (currentEnergy < requiredEnergy) {
    return { ok: false, reason: `Energy ${Math.floor(currentEnergy)}/${requiredEnergy}` };
  }
  return { ok: true };
}

import {
  calculateCombatDamage,
  clampPositionToArena,
  DamageCalculationResult,
} from './combatSystemLogic';

export type MonsterTier = 'Normal' | 'Elite' | 'MiniBoss' | 'FinalBoss';

export type MonsterAttackStyle = 'Melee' | 'Ranged' | 'HybridBoss';

export type MonsterAIState =
  | 'Idle'
  | 'Patrol'
  | 'Detecting'
  | 'Chasing'
  | 'Attacking'
  | 'Defending'
  | 'TakingDamage'
  | 'Stunned'
  | 'Returning'
  | 'Dead';

export type BossCombatState =
  | 'BossIdle'
  | 'BossIntro'
  | 'BossPhase1'
  | 'BossPhase2'
  | 'BossPhase3'
  | 'BossEnrage'
  | 'BossDefeated';

export type LootRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export interface LootTableEntrySpec {
  itemId: string;
  itemName: string;
  rarity: LootRarity;
  dropChance: number; // 0..1
  minQty: number;
  maxQty: number;
}

export interface BossPhaseSpec {
  phaseIndex: 1 | 2 | 3;
  name: string;
  hpThresholdPercent: number; // Triggers when HP% <= threshold
  damageMultiplier: number;
  speedMultiplier: number;
  attackCooldownMultiplier: number;
  hasDefensiveShield: boolean;
  transitionInvulnerableSec: number;
  specialAbilityName: string;
}

export interface MonsterArchetypeSpec {
  id: string;
  name: string;
  tier: MonsterTier;
  attackStyle: MonsterAttackStyle;
  level: number;
  maxHp: number;
  attackPower: number;
  defense: number;
  patrolSpeed: number;
  chaseSpeed: number;
  detectionRadius: number;
  fovDegrees: number;
  loseTargetDistance: number;
  attackRange: number;
  attackCooldownSec: number;
  telegraphDurationSec: number;
  usesMagic: boolean;
  canBlock: boolean;
  blockChance: number;
  blockDamageReduction: number;
  staggerResistance: number; // 0..1
  knockbackResistance: number; // 0..1
  regenPerSecOutOfCombat: number;
  expReward: number;
  goldMin: number;
  goldMax: number;
  accentHex: string;
  lootTable: LootTableEntrySpec[];
  bossPhases?: BossPhaseSpec[];
  enrageHpPercent?: number;
}

export interface PatrolWaypoint {
  x: number;
  z: number;
  waitSec: number;
}

export interface MonsterRuntimeEntity {
  instanceId: string;
  archetypeId: string;
  name: string;
  tier: MonsterTier;
  attackStyle: MonsterAttackStyle;
  level: number;
  x: number;
  z: number;
  yaw: number;
  spawnX: number;
  spawnZ: number;
  hp: number;
  maxHp: number;
  defense: number;
  aiState: MonsterAIState;
  bossState: BossCombatState;
  bossPhase: 1 | 2 | 3;
  isEnraged: boolean;
  isBlocking: boolean;
  isInvulnerable: boolean;
  invulnerableRemainingSec: number;
  attackCooldownRemainingSec: number;
  telegraphRemainingSec: number;
  telegraphDurationSec: number;
  telegraphKind: 'Melee' | 'Ranged' | 'Area' | 'Ultimate';
  telegraphRadius: number;
  stateTimerSec: number;
  patrolWaypoints: PatrolWaypoint[];
  currentWaypointIndex: number;
  patrolWaitRemainingSec: number;
  playerDetected: boolean;
  lootGranted: boolean;
  accentHex: string;
}

export interface DroppedLootItem {
  dropId: string;
  sourceMonsterName: string;
  itemId: string;
  itemName: string;
  rarity: LootRarity;
  quantity: number;
  gold: number;
  exp: number;
  x: number;
  z: number;
  pickedUp: boolean;
  serverValidationPayload: string;
}

export type DungeonEncounterStatus = 'Idle' | 'Active' | 'BossLocked' | 'Cleared';

export type EncounterPresetId =
  | 'corridor_patrol'
  | 'elite_warden'
  | 'miniboss_gatekeeper'
  | 'finalboss_sovereign';

export const MONSTER_ARCHETYPES: Record<string, MonsterArchetypeSpec> = {
  crimson_ghoul: {
    id: 'crimson_ghoul',
    name: 'Crypt Ghoul Stalker',
    tier: 'Normal',
    attackStyle: 'Melee',
    level: 6,
    maxHp: 460,
    attackPower: 68,
    defense: 42,
    patrolSpeed: 2.1,
    chaseSpeed: 4.1,
    detectionRadius: 9.0,
    fovDegrees: 135,
    loseTargetDistance: 15.5,
    attackRange: 2.35,
    attackCooldownSec: 1.85,
    telegraphDurationSec: 0.65,
    usesMagic: false,
    canBlock: false,
    blockChance: 0,
    blockDamageReduction: 0,
    staggerResistance: 0.1,
    knockbackResistance: 0.1,
    regenPerSecOutOfCombat: 6,
    expReward: 95,
    goldMin: 18,
    goldMax: 34,
    accentHex: '#ef4444',
    lootTable: [
      { itemId: 'bone_shard', itemName: 'Crypt Bone Shard', rarity: 'Common', dropChance: 0.85, minQty: 1, maxQty: 3 },
      { itemId: 'ghoul_fang', itemName: 'Crimson Fang Dagger', rarity: 'Uncommon', dropChance: 0.35, minQty: 1, maxQty: 1 },
    ],
  },
  arcane_acolyte: {
    id: 'arcane_acolyte',
    name: 'Arcane Crypt Acolyte',
    tier: 'Normal',
    attackStyle: 'Ranged',
    level: 7,
    maxHp: 390,
    attackPower: 82,
    defense: 34,
    patrolSpeed: 1.85,
    chaseSpeed: 3.4,
    detectionRadius: 11.5,
    fovDegrees: 145,
    loseTargetDistance: 17.5,
    attackRange: 8.2,
    attackCooldownSec: 2.35,
    telegraphDurationSec: 0.78,
    usesMagic: true,
    canBlock: false,
    blockChance: 0,
    blockDamageReduction: 0,
    staggerResistance: 0.15,
    knockbackResistance: 0.05,
    regenPerSecOutOfCombat: 5,
    expReward: 110,
    goldMin: 22,
    goldMax: 42,
    accentHex: '#38bdf8',
    lootTable: [
      { itemId: 'mana_dust', itemName: 'Runic Mana Dust', rarity: 'Common', dropChance: 0.85, minQty: 1, maxQty: 2 },
      { itemId: 'acolyte_tome', itemName: 'Cinder Sigil Focus', rarity: 'Rare', dropChance: 0.25, minQty: 1, maxQty: 1 },
    ],
  },
  ironclad_warden: {
    id: 'ironclad_warden',
    name: 'Ironclad Crypt Warden',
    tier: 'Elite',
    attackStyle: 'Melee',
    level: 11,
    maxHp: 1150,
    attackPower: 112,
    defense: 96,
    patrolSpeed: 1.7,
    chaseSpeed: 3.65,
    detectionRadius: 11.5,
    fovDegrees: 150,
    loseTargetDistance: 18.0,
    attackRange: 2.85,
    attackCooldownSec: 2.1,
    telegraphDurationSec: 0.82,
    usesMagic: false,
    canBlock: true,
    blockChance: 0.45,
    blockDamageReduction: 0.65,
    staggerResistance: 0.65,
    knockbackResistance: 0.7,
    regenPerSecOutOfCombat: 14,
    expReward: 340,
    goldMin: 75,
    goldMax: 120,
    accentHex: '#f59e0b',
    lootTable: [
      { itemId: 'warden_plate', itemName: 'Tempered Crypt Plate', rarity: 'Uncommon', dropChance: 0.9, minQty: 1, maxQty: 2 },
      { itemId: 'aegis_crest', itemName: 'Elite Warden Aegis', rarity: 'Rare', dropChance: 0.55, minQty: 1, maxQty: 1 },
      { itemId: 'crimson_core', itemName: 'Heart of Iron Core', rarity: 'Epic', dropChance: 0.22, minQty: 1, maxQty: 1 },
    ],
  },
  obsidian_colossus: {
    id: 'obsidian_colossus',
    name: 'Obsidian Gatekeeper',
    tier: 'MiniBoss',
    attackStyle: 'HybridBoss',
    level: 15,
    maxHp: 2150,
    attackPower: 138,
    defense: 118,
    patrolSpeed: 1.5,
    chaseSpeed: 3.55,
    detectionRadius: 14.5,
    fovDegrees: 220,
    loseTargetDistance: 24.0,
    attackRange: 3.4,
    attackCooldownSec: 2.2,
    telegraphDurationSec: 0.9,
    usesMagic: false,
    canBlock: true,
    blockChance: 0.35,
    blockDamageReduction: 0.6,
    staggerResistance: 0.85,
    knockbackResistance: 0.85,
    regenPerSecOutOfCombat: 20,
    expReward: 820,
    goldMin: 180,
    goldMax: 260,
    accentHex: '#fb923c',
    enrageHpPercent: 25,
    bossPhases: [
      {
        phaseIndex: 1,
        name: 'Phase 1: Siege Protocol',
        hpThresholdPercent: 100,
        damageMultiplier: 1.0,
        speedMultiplier: 1.0,
        attackCooldownMultiplier: 1.0,
        hasDefensiveShield: false,
        transitionInvulnerableSec: 0,
        specialAbilityName: 'Crushing Gauntlet',
      },
      {
        phaseIndex: 2,
        name: 'Phase 2: Molten Rampage',
        hpThresholdPercent: 50,
        damageMultiplier: 1.25,
        speedMultiplier: 1.18,
        attackCooldownMultiplier: 0.8,
        hasDefensiveShield: true,
        transitionInvulnerableSec: 1.1,
        specialAbilityName: 'Seismic Shockwave',
      },
    ],
    lootTable: [
      { itemId: 'obsidian_fragment', itemName: 'Obsidian Bastion Shard', rarity: 'Rare', dropChance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'gatekeeper_greaves', itemName: 'Colossus Siege Greaves', rarity: 'Epic', dropChance: 0.65, minQty: 1, maxQty: 1 },
      { itemId: 'molten_sigil', itemName: 'Molten Core Relic', rarity: 'Legendary', dropChance: 0.2, minQty: 1, maxQty: 1 },
    ],
  },
  abyssal_sovereign: {
    id: 'abyssal_sovereign',
    name: 'Malakor, Abyssal Sovereign',
    tier: 'FinalBoss',
    attackStyle: 'HybridBoss',
    level: 25,
    maxHp: 3400,
    attackPower: 162,
    defense: 132,
    patrolSpeed: 1.6,
    chaseSpeed: 3.9,
    detectionRadius: 17.5,
    fovDegrees: 360,
    loseTargetDistance: 28.0,
    attackRange: 3.8,
    attackCooldownSec: 2.05,
    telegraphDurationSec: 0.95,
    usesMagic: true,
    canBlock: true,
    blockChance: 0.4,
    blockDamageReduction: 0.62,
    staggerResistance: 0.95,
    knockbackResistance: 0.92,
    regenPerSecOutOfCombat: 25,
    expReward: 1650,
    goldMin: 420,
    goldMax: 600,
    accentHex: '#a855f7',
    enrageHpPercent: 20,
    bossPhases: [
      {
        phaseIndex: 1,
        name: 'Phase 1: Sovereign Edge',
        hpThresholdPercent: 100,
        damageMultiplier: 1.0,
        speedMultiplier: 1.0,
        attackCooldownMultiplier: 1.0,
        hasDefensiveShield: false,
        transitionInvulnerableSec: 0,
        specialAbilityName: 'Abyssal Cleave',
      },
      {
        phaseIndex: 2,
        name: 'Phase 2: Arcane Dominion',
        hpThresholdPercent: 65,
        damageMultiplier: 1.2,
        speedMultiplier: 1.15,
        attackCooldownMultiplier: 0.85,
        hasDefensiveShield: true,
        transitionInvulnerableSec: 1.2,
        specialAbilityName: 'Void Spear Barrage',
      },
      {
        phaseIndex: 3,
        name: 'Phase 3: Abyssal Cataclysm',
        hpThresholdPercent: 30,
        damageMultiplier: 1.42,
        speedMultiplier: 1.3,
        attackCooldownMultiplier: 0.72,
        hasDefensiveShield: true,
        transitionInvulnerableSec: 1.35,
        specialAbilityName: 'Sovereign Judgment Nova',
      },
    ],
    lootTable: [
      { itemId: 'sovereign_crown_shard', itemName: 'Abyssal Crown Fragment', rarity: 'Epic', dropChance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'malakor_runeblade', itemName: 'Runeblade of the Sovereign', rarity: 'Legendary', dropChance: 0.75, minQty: 1, maxQty: 1 },
      { itemId: 'crimson_heart_gem', itemName: 'Heart of Crimson Crypt', rarity: 'Legendary', dropChance: 0.45, minQty: 1, maxQty: 1 },
    ],
  },
};

export function getMonsterArchetype(id: string): MonsterArchetypeSpec {
  return MONSTER_ARCHETYPES[id] ?? MONSTER_ARCHETYPES.crimson_ghoul;
}

export function createMonsterEntity(
  archetypeId: string,
  instanceId: string,
  x: number,
  z: number,
  waypoints?: PatrolWaypoint[]
): MonsterRuntimeEntity {
  const spec = getMonsterArchetype(archetypeId);
  const isBoss = spec.tier === 'MiniBoss' || spec.tier === 'FinalBoss';
  const defaultWaypoints: PatrolWaypoint[] = waypoints ?? [
    { x, z, waitSec: 1.2 },
    { x: x + 3.4, z: z - 2.0, waitSec: 1.4 },
    { x: x - 3.2, z: z - 1.5, waitSec: 1.2 },
  ];

  return {
    instanceId,
    archetypeId: spec.id,
    name: spec.name,
    tier: spec.tier,
    attackStyle: spec.attackStyle,
    level: spec.level,
    x,
    z,
    yaw: Math.PI,
    spawnX: x,
    spawnZ: z,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    defense: spec.defense,
    aiState: 'Patrol',
    bossState: isBoss ? 'BossIntro' : 'BossIdle',
    bossPhase: 1,
    isEnraged: false,
    isBlocking: false,
    isInvulnerable: isBoss, // Brief intro invulnerability until BossPhase1 begins
    invulnerableRemainingSec: isBoss ? 1.1 : 0,
    attackCooldownRemainingSec: 0.9,
    telegraphRemainingSec: 0,
    telegraphDurationSec: spec.telegraphDurationSec,
    telegraphKind: spec.attackStyle === 'Ranged' ? 'Ranged' : 'Melee',
    telegraphRadius: spec.attackRange,
    stateTimerSec: isBoss ? 1.1 : 0,
    patrolWaypoints: defaultWaypoints,
    currentWaypointIndex: 0,
    patrolWaitRemainingSec: 0.6,
    playerDetected: false,
    lootGranted: false,
    accentHex: spec.accentHex,
  };
}

export function createEncounterWave(presetId: EncounterPresetId): {
  monsters: MonsterRuntimeEntity[];
  bossLocked: boolean;
  bannerText: string;
} {
  switch (presetId) {
    case 'elite_warden':
      return {
        monsters: [
          createMonsterEntity('ironclad_warden', 'elite_warden_1', 0, 5.2, [
            { x: -2.8, z: 5.2, waitSec: 1.3 },
            { x: 2.8, z: 5.2, waitSec: 1.3 },
          ]),
          createMonsterEntity('arcane_acolyte', 'acolyte_support_1', -4.2, 6.4, [
            { x: -4.2, z: 6.4, waitSec: 1.5 },
            { x: -2.5, z: 7.4, waitSec: 1.5 },
          ]),
        ],
        bossLocked: false,
        bannerText: 'Elite Encounter: Ironclad Crypt Warden blocks the inner sanctum.',
      };
    case 'miniboss_gatekeeper':
      return {
        monsters: [
          createMonsterEntity('obsidian_colossus', 'miniboss_obsidian', 0, 6.2, [
            { x: 0, z: 6.2, waitSec: 2.0 },
          ]),
        ],
        bossLocked: true,
        bannerText: 'WARNING: Mini Boss — Obsidian Gatekeeper sealed the Boss Gate!',
      };
    case 'finalboss_sovereign':
      return {
        monsters: [
          createMonsterEntity('abyssal_sovereign', 'finalboss_malakor', 0, 6.8, [
            { x: 0, z: 6.8, waitSec: 2.5 },
          ]),
        ],
        bossLocked: true,
        bannerText: 'BOSS ENCOUNTER: Malakor, Abyssal Sovereign awakens!',
      };
    case 'corridor_patrol':
    default:
      return {
        monsters: [
          createMonsterEntity('crimson_ghoul', 'ghoul_patrol_1', -3.6, 4.6, [
            { x: -4.5, z: 4.6, waitSec: 1.1 },
            { x: -1.4, z: 6.4, waitSec: 1.1 },
          ]),
          createMonsterEntity('crimson_ghoul', 'ghoul_patrol_2', 3.4, 5.1, [
            { x: 4.5, z: 5.1, waitSec: 1.1 },
            { x: 1.5, z: 6.6, waitSec: 1.1 },
          ]),
          createMonsterEntity('arcane_acolyte', 'acolyte_patrol_3', 0, 7.6, [
            { x: -2.4, z: 7.6, waitSec: 1.4 },
            { x: 2.4, z: 7.6, waitSec: 1.4 },
          ]),
        ],
        bossLocked: false,
        bannerText: 'Corridor Patrol active — stay outside Vision Cones or engage!',
      };
  }
}

export function isPlayerDetectedByMonster(
  monster: MonsterRuntimeEntity,
  playerX: number,
  playerZ: number,
  playerAlive = true
): boolean {
  if (!playerAlive || monster.hp <= 0 || monster.aiState === 'Dead') return false;

  const spec = getMonsterArchetype(monster.archetypeId);
  const dx = playerX - monster.x;
  const dz = playerZ - monster.z;
  const dist = Math.hypot(dx, dz);

  // If already detected/chasing, allow larger loseTargetDistance hysteresis
  if (monster.playerDetected) {
    return dist <= spec.loseTargetDistance;
  }

  if (dist > spec.detectionRadius) return false;
  if (dist <= 2.2) return true; // Proximity sixth-sense alert within 2.2m
  if (spec.fovDegrees >= 359) return true;

  const fx = Math.sin(monster.yaw);
  const fz = Math.cos(monster.yaw);
  const dot = (dx / dist) * fx + (dz / dist) * fz;
  const minDot = Math.cos(((spec.fovDegrees * 0.5) * Math.PI) / 180);
  return dot >= minDot;
}

export function evaluateBossPhaseTransition(
  monster: MonsterRuntimeEntity
): {
  monster: MonsterRuntimeEntity;
  phaseChanged: boolean;
  enteredEnrage: boolean;
  announcement: string | null;
} {
  const spec = getMonsterArchetype(monster.archetypeId);
  if (!spec.bossPhases || spec.bossPhases.length === 0 || monster.hp <= 0) {
    return { monster, phaseChanged: false, enteredEnrage: false, announcement: null };
  }

  const hpPct = (monster.hp / monster.maxHp) * 100;
  let nextPhase: 1 | 2 | 3 = monster.bossPhase;
  let matchedSpec = spec.bossPhases[0];

  for (const phase of spec.bossPhases) {
    if (hpPct <= phase.hpThresholdPercent && phase.phaseIndex >= nextPhase) {
      nextPhase = phase.phaseIndex;
      matchedSpec = phase;
    }
  }

  const phaseChanged = nextPhase > monster.bossPhase;
  const enrageThreshold = spec.enrageHpPercent ?? 0;
  const shouldEnrage = enrageThreshold > 0 && hpPct <= enrageThreshold;
  const enteredEnrage = shouldEnrage && !monster.isEnraged;

  if (!phaseChanged && !enteredEnrage) {
    return { monster, phaseChanged: false, enteredEnrage: false, announcement: null };
  }

  const nextBossState: BossCombatState = shouldEnrage
    ? 'BossEnrage'
    : nextPhase === 3
      ? 'BossPhase3'
      : nextPhase === 2
        ? 'BossPhase2'
        : 'BossPhase1';

  const invulnSec = phaseChanged ? matchedSpec.transitionInvulnerableSec : 0;

  return {
    monster: {
      ...monster,
      bossPhase: nextPhase,
      bossState: nextBossState,
      isEnraged: shouldEnrage,
      isBlocking: matchedSpec.hasDefensiveShield,
      isInvulnerable: invulnSec > 0,
      invulnerableRemainingSec: Math.max(monster.invulnerableRemainingSec, invulnSec),
      telegraphRemainingSec: 0,
    },
    phaseChanged,
    enteredEnrage,
    announcement: enteredEnrage
      ? `${monster.name} ENRAGED! (${matchedSpec.specialAbilityName})`
      : `${monster.name} entered ${matchedSpec.name}!`,
  };
}

export function applyDamageToMonster(
  monster: MonsterRuntimeEntity,
  params: {
    hitEventId: string;
    baseDamage: number;
    physicalAttack: number;
    magicAttack: number;
    damageMultiplier: number;
    usesMagic: boolean;
    isTrueDamage?: boolean;
    criticalRatePercent: number;
    criticalDamagePercent: number;
    isGuardBreak?: boolean;
    knockbackForce?: number;
    attackerX: number;
    attackerZ: number;
    arenaRadius: number;
    arenaObstacles: Array<{ x: number; z: number; radius: number }>;
    processedHitIds?: Set<string>;
    deterministicCritRoll01?: number;
  }
): {
  monster: MonsterRuntimeEntity;
  damageResult: DamageCalculationResult;
  justDied: boolean;
  phaseAnnouncement: string | null;
} {
  if (monster.hp <= 0 || monster.aiState === 'Dead') {
    return {
      monster,
      damageResult: {
        applied: false,
        hitEventId: params.hitEventId,
        damageType: params.usesMagic ? 'Magic' : 'Physical',
        baseDamage: params.baseDamage,
        rawDamage: 0,
        finalDamage: 0,
        isCritical: false,
        wasBlocked: false,
        guardBroken: false,
        damageReductionPercent: 0,
        serverValidationChecksum: 'invalid',
        ignoredReason: 'invalid_target',
      },
      justDied: false,
      phaseAnnouncement: null,
    };
  }

  const spec = getMonsterArchetype(monster.archetypeId);
  const dmgRes = calculateCombatDamage({
    hitEventId: params.hitEventId,
    baseDamage: params.baseDamage,
    physicalAttack: params.physicalAttack,
    magicAttack: params.magicAttack,
    targetDefense: monster.defense,
    damageMultiplier: params.damageMultiplier,
    usesMagic: params.usesMagic,
    isTrueDamage: params.isTrueDamage,
    criticalRatePercent: params.criticalRatePercent,
    criticalDamagePercent: params.criticalDamagePercent,
    isTargetBlocking: monster.isBlocking,
    targetBlockReduction: spec.blockDamageReduction || 0.55,
    isGuardBreak: params.isGuardBreak,
    isTargetInvulnerable: monster.isInvulnerable,
    targetValid: true,
    processedHitIds: params.processedHitIds,
    randomRoll: params.deterministicCritRoll01,
  });

  if (!dmgRes.applied) {
    return {
      monster,
      damageResult: dmgRes,
      justDied: false,
      phaseAnnouncement: null,
    };
  }

  const nextHp = Math.max(0, monster.hp - dmgRes.finalDamage);
  const justDied = nextHp <= 0;

  let nextX = monster.x;
  let nextZ = monster.z;
  const kb = (params.knockbackForce ?? 0) * (1 - spec.knockbackResistance);
  if (!justDied && kb > 0.05) {
    const dx = monster.x - params.attackerX;
    const dz = monster.z - params.attackerZ;
    const len = Math.hypot(dx, dz) || 1;
    const clamped = clampPositionToArena(
      monster.x + (dx / len) * (kb * 0.25),
      monster.z + (dz / len) * (kb * 0.25),
      params.arenaRadius,
      params.arenaObstacles
    );
    nextX = clamped.x;
    nextZ = clamped.z;
  }

  let nextAiState: MonsterAIState = monster.aiState;
  let nextTimer = monster.stateTimerSec;
  if (justDied) {
    nextAiState = 'Dead';
    nextTimer = 0;
  } else if (dmgRes.guardBroken && spec.staggerResistance < 0.9) {
    nextAiState = 'Stunned';
    nextTimer = 0.85 * (1 - spec.staggerResistance * 0.5);
  } else if (spec.staggerResistance < 0.45 && monster.telegraphRemainingSec <= 0) {
    nextAiState = 'TakingDamage';
    nextTimer = 0.24;
  }

  const isBoss = spec.tier === 'MiniBoss' || spec.tier === 'FinalBoss';
  let updated: MonsterRuntimeEntity = {
    ...monster,
    x: nextX,
    z: nextZ,
    hp: nextHp,
    aiState: nextAiState,
    bossState: justDied && isBoss ? 'BossDefeated' : monster.bossState,
    isBlocking: dmgRes.guardBroken ? false : monster.isBlocking,
    playerDetected: !justDied ? true : monster.playerDetected,
    stateTimerSec: nextTimer,
    telegraphRemainingSec: justDied || nextAiState === 'Stunned' ? 0 : monster.telegraphRemainingSec,
  };

  let phaseAnnouncement: string | null = null;
  if (!justDied) {
    const phaseCheck = evaluateBossPhaseTransition(updated);
    updated = phaseCheck.monster;
    phaseAnnouncement = phaseCheck.announcement;
  }

  return {
    monster: updated,
    damageResult: dmgRes,
    justDied,
    phaseAnnouncement,
  };
}

export function rollMonsterLoot(
  monster: MonsterRuntimeEntity,
  rng: () => number = Math.random
): {
  monster: MonsterRuntimeEntity;
  drops: DroppedLootItem[];
  totalGold: number;
  totalExp: number;
} {
  if (monster.lootGranted) {
    return { monster, drops: [], totalGold: 0, totalExp: 0 };
  }

  const spec = getMonsterArchetype(monster.archetypeId);
  const gold =
    spec.goldMin + Math.floor(rng() * Math.max(1, spec.goldMax - spec.goldMin + 1));
  const totalExp = spec.expReward;
  const drops: DroppedLootItem[] = [];

  for (let i = 0; i < spec.lootTable.length; i++) {
    const entry = spec.lootTable[i];
    if (rng() <= entry.dropChance) {
      const qty =
        entry.minQty +
        Math.floor(rng() * Math.max(1, entry.maxQty - entry.minQty + 1));
      const dropId = `loot_${monster.instanceId}_${entry.itemId}_${i}`;
      drops.push({
        dropId,
        sourceMonsterName: monster.name,
        itemId: entry.itemId,
        itemName: entry.itemName,
        rarity: entry.rarity,
        quantity: qty,
        gold: i === 0 ? gold : 0,
        exp: i === 0 ? totalExp : 0,
        x: monster.x + (i - 0.5) * 0.75,
        z: monster.z + (i % 2 === 0 ? 0.4 : -0.4),
        pickedUp: false,
        serverValidationPayload: `${monster.archetypeId}|${monster.instanceId}|${entry.itemId}|${entry.rarity}|${qty}|${gold}|${totalExp}`,
      });
    }
  }

  // Guarantee at least 1 gold/exp pouch drop if RNG skipped all items
  if (drops.length === 0) {
    drops.push({
      dropId: `loot_${monster.instanceId}_pouch`,
      sourceMonsterName: monster.name,
      itemId: 'dungeon_gold_pouch',
      itemName: 'Crypt Gold Pouch',
      rarity: 'Common',
      quantity: 1,
      gold,
      exp: totalExp,
      x: monster.x,
      z: monster.z,
      pickedUp: false,
      serverValidationPayload: `${monster.archetypeId}|${monster.instanceId}|gold_pouch|Common|1|${gold}|${totalExp}`,
    });
  }

  return {
    monster: { ...monster, lootGranted: true },
    drops,
    totalGold: gold,
    totalExp,
  };
}

export interface MonsterTickOutcome {
  monster: MonsterRuntimeEntity;
  attackTriggered: {
    attackerName: string;
    attackKind: 'Melee' | 'Ranged' | 'Area' | 'Ultimate';
    baseDamage: number;
    attackPower: number;
    usesMagic: boolean;
    range: number;
    originX: number;
    originZ: number;
    dirX: number;
    dirZ: number;
    isGuardBreak: boolean;
  } | null;
}

/**
 * Single AI update step for an individual monster (mirrors Unity NavMeshAgent + StateMachine).
 */
export function stepMonsterAI(
  input: MonsterRuntimeEntity,
  dt: number,
  playerX: number,
  playerZ: number,
  playerAlive: boolean,
  arenaRadius: number,
  arenaObstacles: Array<{ x: number; z: number; radius: number }>,
  rng: () => number = Math.random
): MonsterTickOutcome {
  if (input.aiState === 'Dead' || input.hp <= 0) {
    return {
      monster: {
        ...input,
        aiState: 'Dead',
        hp: 0,
        telegraphRemainingSec: 0,
        isBlocking: false,
        isInvulnerable: false,
      },
      attackTriggered: null,
    };
  }

  const spec = getMonsterArchetype(input.archetypeId);
  const activePhase =
    spec.bossPhases?.find((p) => p.phaseIndex === input.bossPhase) ?? null;
  const speedMul = (activePhase?.speedMultiplier ?? 1) * (input.isEnraged ? 1.18 : 1);
  const dmgMul = (activePhase?.damageMultiplier ?? 1) * (input.isEnraged ? 1.2 : 1);
  const cdMul = (activePhase?.attackCooldownMultiplier ?? 1) * (input.isEnraged ? 0.8 : 1);

  let m: MonsterRuntimeEntity = {
    ...input,
    invulnerableRemainingSec: Math.max(0, input.invulnerableRemainingSec - dt),
    attackCooldownRemainingSec: Math.max(0, input.attackCooldownRemainingSec - dt),
  };

  if (m.invulnerableRemainingSec <= 0 && m.isInvulnerable) {
    m.isInvulnerable = false;
  }

  // Boss Intro state
  if (m.bossState === 'BossIntro') {
    m.stateTimerSec = Math.max(0, m.stateTimerSec - dt);
    if (m.stateTimerSec <= 0) {
      m.bossState = 'BossPhase1';
      m.isInvulnerable = false;
      m.playerDetected = true;
      m.aiState = 'Chasing';
    }
    return { monster: m, attackTriggered: null };
  }

  // Hit Reaction / Stun lock
  if (m.aiState === 'Stunned' || m.aiState === 'TakingDamage') {
    m.stateTimerSec = Math.max(0, m.stateTimerSec - dt);
    if (m.stateTimerSec <= 0) {
      m.aiState = m.playerDetected ? 'Chasing' : 'Patrol';
    }
    return { monster: m, attackTriggered: null };
  }

  const dx = playerX - m.x;
  const dz = playerZ - m.z;
  const distToPlayer = Math.hypot(dx, dz);

  // Active telegraph countdown -> execute attack at end of telegraph window
  if (m.aiState === 'Attacking' && m.telegraphRemainingSec > 0) {
    m.telegraphRemainingSec = Math.max(0, m.telegraphRemainingSec - dt);
    m.yaw = Math.atan2(dx, dz);

    if (m.telegraphRemainingSec <= 0) {
      m.attackCooldownRemainingSec = spec.attackCooldownSec * cdMul;
      const fx = Math.sin(m.yaw);
      const fz = Math.cos(m.yaw);

      // Elite & Boss occasionally raise guard right after swinging
      if (spec.canBlock && rng() < spec.blockChance) {
        m.aiState = 'Defending';
        m.isBlocking = true;
        m.stateTimerSec = 1.45;
      } else {
        m.aiState = 'Chasing';
      }

      return {
        monster: m,
        attackTriggered: {
          attackerName: m.name,
          attackKind: m.telegraphKind,
          baseDamage: 42,
          attackPower: spec.attackPower * dmgMul,
          usesMagic: spec.usesMagic || m.telegraphKind === 'Area' || m.telegraphKind === 'Ultimate',
          range: m.telegraphRadius,
          originX: m.x,
          originZ: m.z,
          dirX: fx,
          dirZ: fz,
          isGuardBreak: m.telegraphKind === 'Area' || m.telegraphKind === 'Ultimate',
        },
      };
    }

    return { monster: m, attackTriggered: null };
  }

  // Defending duration
  if (m.aiState === 'Defending') {
    m.stateTimerSec = Math.max(0, m.stateTimerSec - dt);
    m.yaw = Math.atan2(dx, dz);
    if (m.stateTimerSec <= 0) {
      m.isBlocking = activePhase?.hasDefensiveShield ?? false;
      m.aiState = 'Chasing';
    }
    return { monster: m, attackTriggered: null };
  }

  // Detection & Target tracking
  const detected = isPlayerDetectedByMonster(m, playerX, playerZ, playerAlive);
  if (detected && !m.playerDetected) {
    m.playerDetected = true;
    m.aiState = 'Chasing';
  } else if (!detected && m.playerDetected) {
    m.playerDetected = false;
    m.isBlocking = false;
    m.aiState = 'Returning';
  }

  if (m.playerDetected) {
    m.yaw = Math.atan2(dx, dz);
    const effectiveRange =
      spec.attackStyle === 'HybridBoss' && m.bossPhase >= 2
        ? Math.max(spec.attackRange, 6.2)
        : spec.attackRange;

    if (distToPlayer <= effectiveRange + 0.2) {
      // In Attack Range
      if (m.attackCooldownRemainingSec <= 0) {
        m.aiState = 'Attacking';
        // Choose pattern for Boss / Elite vs Normal
        if (spec.tier === 'FinalBoss') {
          if (m.bossPhase >= 3 && rng() < 0.42) {
            m.telegraphKind = 'Ultimate';
            m.telegraphRadius = 6.2;
            m.telegraphDurationSec = 1.15;
          } else if (m.bossPhase >= 2 && distToPlayer > 3.9) {
            m.telegraphKind = 'Ranged';
            m.telegraphRadius = 8.5;
            m.telegraphDurationSec = 0.85;
          } else if (rng() < 0.35) {
            m.telegraphKind = 'Area';
            m.telegraphRadius = 4.5;
            m.telegraphDurationSec = 0.95;
          } else {
            m.telegraphKind = 'Melee';
            m.telegraphRadius = spec.attackRange;
            m.telegraphDurationSec = spec.telegraphDurationSec;
          }
        } else if (spec.tier === 'MiniBoss') {
          if (m.bossPhase >= 2 && rng() < 0.45) {
            m.telegraphKind = 'Area';
            m.telegraphRadius = 4.6;
            m.telegraphDurationSec = 0.95;
          } else {
            m.telegraphKind = 'Melee';
            m.telegraphRadius = spec.attackRange;
            m.telegraphDurationSec = spec.telegraphDurationSec;
          }
        } else {
          m.telegraphKind = spec.attackStyle === 'Ranged' ? 'Ranged' : 'Melee';
          m.telegraphRadius = spec.attackRange;
          m.telegraphDurationSec = spec.telegraphDurationSec;
        }
        m.telegraphRemainingSec = m.telegraphDurationSec;
      } else {
        m.aiState = 'Chasing';
      }
      return { monster: m, attackTriggered: null };
    }

    // Chase Player
    m.aiState = 'Chasing';
    if (distToPlayer > 0.01) {
      const stepDist = spec.chaseSpeed * speedMul * dt;
      const clamped = clampPositionToArena(
        m.x + (dx / distToPlayer) * stepDist,
        m.z + (dz / distToPlayer) * stepDist,
        arenaRadius,
        arenaObstacles
      );
      m.x = clamped.x;
      m.z = clamped.z;
    }
    return { monster: m, attackTriggered: null };
  }

  // Returning to Spawn / Patrol Origin
  if (m.aiState === 'Returning') {
    const rx = m.spawnX - m.x;
    const rz = m.spawnZ - m.z;
    const rDist = Math.hypot(rx, rz);
    m.hp = Math.min(m.maxHp, m.hp + spec.regenPerSecOutOfCombat * dt);

    if (rDist <= 0.45) {
      m.aiState = 'Patrol';
      m.patrolWaitRemainingSec = 0.8;
    } else {
      m.yaw = Math.atan2(rx, rz);
      const stepDist = spec.patrolSpeed * 1.25 * dt;
      const clamped = clampPositionToArena(
        m.x + (rx / rDist) * stepDist,
        m.z + (rz / rDist) * stepDist,
        arenaRadius,
        arenaObstacles
      );
      m.x = clamped.x;
      m.z = clamped.z;
    }
    return { monster: m, attackTriggered: null };
  }

  // Patrol Waypoints
  m.aiState = 'Patrol';
  m.hp = Math.min(m.maxHp, m.hp + spec.regenPerSecOutOfCombat * dt);
  if (m.patrolWaypoints.length > 0) {
    if (m.patrolWaitRemainingSec > 0) {
      m.patrolWaitRemainingSec = Math.max(0, m.patrolWaitRemainingSec - dt);
      return { monster: m, attackTriggered: null };
    }
    const wp = m.patrolWaypoints[m.currentWaypointIndex % m.patrolWaypoints.length];
    const wx = wp.x - m.x;
    const wz = wp.z - m.z;
    const wDist = Math.hypot(wx, wz);

    if (wDist <= 0.35) {
      m.patrolWaitRemainingSec = wp.waitSec;
      m.currentWaypointIndex = (m.currentWaypointIndex + 1) % m.patrolWaypoints.length;
    } else {
      m.yaw = Math.atan2(wx, wz);
      const stepDist = spec.patrolSpeed * dt;
      const clamped = clampPositionToArena(
        m.x + (wx / wDist) * stepDist,
        m.z + (wz / wDist) * stepDist,
        arenaRadius,
        arenaObstacles
      );
      m.x = clamped.x;
      m.z = clamped.z;
    }
  }

  return { monster: m, attackTriggered: null };
}

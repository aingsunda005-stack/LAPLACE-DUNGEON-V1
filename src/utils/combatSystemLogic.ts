import {
  ComputedCharacterStats,
  RpgCharacterClassSpec,
  RpgClassId,
} from './characterSystemLogic';

export type CombatState =
  | 'Idle'
  | 'Moving'
  | 'Attacking'
  | 'HeavyAttacking'
  | 'Dodging'
  | 'Blocking'
  | 'CastingSkill'
  | 'CastingUltimate'
  | 'TakingDamage'
  | 'Stunned'
  | 'Dead';

export type DamageType = 'Physical' | 'Magic' | 'Critical' | 'True';

export type HitEffectKind =
  | 'SwordSlash'
  | 'MagicImpact'
  | 'ArrowImpact'
  | 'ShadowSlash'
  | 'CriticalHit'
  | 'HeavyImpact'
  | 'UltimateImpact';

export interface ComboStepSpec {
  stepIndex: 0 | 1 | 2;
  name: string;
  animatorTrigger: string;
  damageMultiplier: number;
  durationSec: number;
  hitWindowStartSec: number;
  rangeBonusMeters: number;
  knockbackForce: number;
  isFinisher: boolean;
}

export interface ClassCombatProfile {
  classId: RpgClassId;
  basicAttackRange: number;
  basicAttackArcDeg: number;
  basicAttackIsRanged: boolean;
  basicAttackUsesMagic: boolean;
  basicHitEffect: HitEffectKind;
  heavyAttackName: string;
  heavyDamageMultiplier: number;
  heavyStaminaCost: number;
  heavyCooldownSec: number;
  heavyChargeDurationSec: number;
  heavyGuardBreak: boolean;
  heavyKnockbackForce: number;
  dodgeDistanceMeters: number;
  dodgeDurationSec: number;
  dodgeInvulnerableSec: number;
  dodgeStaminaCost: number;
  dodgeCooldownSec: number;
  dodgeCanCancelAttack: boolean;
  blockDamageReduction: number; // 0..0.9
  blockStaminaDrainPerSec: number;
  blockHitStaminaCost: number;
  comboWindowSec: number;
  comboSteps: [ComboStepSpec, ComboStepSpec, ComboStepSpec];
}

export const MAX_CRITICAL_RATE_PERCENT = 85;

export const CLASS_COMBAT_PROFILES: Record<RpgClassId, ClassCombatProfile> = {
  warrior: {
    classId: 'warrior',
    basicAttackRange: 3.1,
    basicAttackArcDeg: 115,
    basicAttackIsRanged: false,
    basicAttackUsesMagic: false,
    basicHitEffect: 'SwordSlash',
    heavyAttackName: 'Crushing Cleave',
    heavyDamageMultiplier: 2.15,
    heavyStaminaCost: 26,
    heavyCooldownSec: 3.5,
    heavyChargeDurationSec: 0.48,
    heavyGuardBreak: true,
    heavyKnockbackForce: 4.5,
    dodgeDistanceMeters: 3.8,
    dodgeDurationSec: 0.34,
    dodgeInvulnerableSec: 0.24,
    dodgeStaminaCost: 22,
    dodgeCooldownSec: 1.1,
    dodgeCanCancelAttack: true,
    blockDamageReduction: 0.8,
    blockStaminaDrainPerSec: 4,
    blockHitStaminaCost: 12,
    comboWindowSec: 0.85,
    comboSteps: [
      {
        stepIndex: 0,
        name: 'Slash 1',
        animatorTrigger: 'Combo1',
        damageMultiplier: 1.0,
        durationSec: 0.38,
        hitWindowStartSec: 0.14,
        rangeBonusMeters: 0,
        knockbackForce: 1.2,
        isFinisher: false,
      },
      {
        stepIndex: 1,
        name: 'Slash 2',
        animatorTrigger: 'Combo2',
        damageMultiplier: 1.18,
        durationSec: 0.4,
        hitWindowStartSec: 0.14,
        rangeBonusMeters: 0.25,
        knockbackForce: 1.6,
        isFinisher: false,
      },
      {
        stepIndex: 2,
        name: 'Heavy Finisher',
        animatorTrigger: 'Combo3',
        damageMultiplier: 1.65,
        durationSec: 0.56,
        hitWindowStartSec: 0.22,
        rangeBonusMeters: 0.65,
        knockbackForce: 3.8,
        isFinisher: true,
      },
    ],
  },
  mage: {
    classId: 'mage',
    basicAttackRange: 13.5,
    basicAttackArcDeg: 75,
    basicAttackIsRanged: true,
    basicAttackUsesMagic: true,
    basicHitEffect: 'MagicImpact',
    heavyAttackName: 'Astral Detonation',
    heavyDamageMultiplier: 2.25,
    heavyStaminaCost: 24,
    heavyCooldownSec: 4.0,
    heavyChargeDurationSec: 0.52,
    heavyGuardBreak: true,
    heavyKnockbackForce: 4.0,
    dodgeDistanceMeters: 4.2,
    dodgeDurationSec: 0.32,
    dodgeInvulnerableSec: 0.25,
    dodgeStaminaCost: 20,
    dodgeCooldownSec: 1.2,
    dodgeCanCancelAttack: true,
    blockDamageReduction: 0.6,
    blockStaminaDrainPerSec: 6.5,
    blockHitStaminaCost: 18,
    comboWindowSec: 0.9,
    comboSteps: [
      {
        stepIndex: 0,
        name: 'Magic Shot 1',
        animatorTrigger: 'Combo1',
        damageMultiplier: 1.0,
        durationSec: 0.36,
        hitWindowStartSec: 0.12,
        rangeBonusMeters: 0,
        knockbackForce: 0.9,
        isFinisher: false,
      },
      {
        stepIndex: 1,
        name: 'Magic Shot 2',
        animatorTrigger: 'Combo2',
        damageMultiplier: 1.15,
        durationSec: 0.38,
        hitWindowStartSec: 0.12,
        rangeBonusMeters: 0.5,
        knockbackForce: 1.2,
        isFinisher: false,
      },
      {
        stepIndex: 2,
        name: 'Arcane Burst',
        animatorTrigger: 'Combo3',
        damageMultiplier: 1.7,
        durationSec: 0.54,
        hitWindowStartSec: 0.2,
        rangeBonusMeters: 1.5,
        knockbackForce: 3.4,
        isFinisher: true,
      },
    ],
  },
  archer: {
    classId: 'archer',
    basicAttackRange: 16.0,
    basicAttackArcDeg: 65,
    basicAttackIsRanged: true,
    basicAttackUsesMagic: false,
    basicHitEffect: 'ArrowImpact',
    heavyAttackName: 'Rail-Bolt Snipe',
    heavyDamageMultiplier: 2.1,
    heavyStaminaCost: 22,
    heavyCooldownSec: 3.2,
    heavyChargeDurationSec: 0.45,
    heavyGuardBreak: true,
    heavyKnockbackForce: 3.8,
    dodgeDistanceMeters: 4.6,
    dodgeDurationSec: 0.3,
    dodgeInvulnerableSec: 0.24,
    dodgeStaminaCost: 18,
    dodgeCooldownSec: 1.0,
    dodgeCanCancelAttack: true,
    blockDamageReduction: 0.55,
    blockStaminaDrainPerSec: 6,
    blockHitStaminaCost: 18,
    comboWindowSec: 0.85,
    comboSteps: [
      {
        stepIndex: 0,
        name: 'Quick Shot 1',
        animatorTrigger: 'Combo1',
        damageMultiplier: 1.0,
        durationSec: 0.3,
        hitWindowStartSec: 0.1,
        rangeBonusMeters: 0,
        knockbackForce: 0.8,
        isFinisher: false,
      },
      {
        stepIndex: 1,
        name: 'Quick Shot 2',
        animatorTrigger: 'Combo2',
        damageMultiplier: 1.14,
        durationSec: 0.32,
        hitWindowStartSec: 0.1,
        rangeBonusMeters: 1.0,
        knockbackForce: 1.0,
        isFinisher: false,
      },
      {
        stepIndex: 2,
        name: 'Charged Arrow',
        animatorTrigger: 'Combo3',
        damageMultiplier: 1.68,
        durationSec: 0.48,
        hitWindowStartSec: 0.18,
        rangeBonusMeters: 2.0,
        knockbackForce: 3.2,
        isFinisher: true,
      },
    ],
  },
  rogue: {
    classId: 'rogue',
    basicAttackRange: 2.75,
    basicAttackArcDeg: 110,
    basicAttackIsRanged: false,
    basicAttackUsesMagic: false,
    basicHitEffect: 'ShadowSlash',
    heavyAttackName: 'Eviscerate Lunge',
    heavyDamageMultiplier: 2.2,
    heavyStaminaCost: 20,
    heavyCooldownSec: 3.0,
    heavyChargeDurationSec: 0.36,
    heavyGuardBreak: true,
    heavyKnockbackForce: 3.2,
    dodgeDistanceMeters: 5.0,
    dodgeDurationSec: 0.26,
    dodgeInvulnerableSec: 0.26,
    dodgeStaminaCost: 16,
    dodgeCooldownSec: 0.85,
    dodgeCanCancelAttack: true,
    blockDamageReduction: 0.62,
    blockStaminaDrainPerSec: 5.5,
    blockHitStaminaCost: 15,
    comboWindowSec: 0.78,
    comboSteps: [
      {
        stepIndex: 0,
        name: 'Quick Slash 1',
        animatorTrigger: 'Combo1',
        damageMultiplier: 1.0,
        durationSec: 0.26,
        hitWindowStartSec: 0.08,
        rangeBonusMeters: 0,
        knockbackForce: 0.8,
        isFinisher: false,
      },
      {
        stepIndex: 1,
        name: 'Quick Slash 2',
        animatorTrigger: 'Combo2',
        damageMultiplier: 1.18,
        durationSec: 0.28,
        hitWindowStartSec: 0.09,
        rangeBonusMeters: 0.3,
        knockbackForce: 1.1,
        isFinisher: false,
      },
      {
        stepIndex: 2,
        name: 'Shadow Finisher',
        animatorTrigger: 'Combo3',
        damageMultiplier: 1.72,
        durationSec: 0.42,
        hitWindowStartSec: 0.14,
        rangeBonusMeters: 0.75,
        knockbackForce: 3.0,
        isFinisher: true,
      },
    ],
  },
};

export function getClassCombatProfile(classId: RpgClassId): ClassCombatProfile {
  return CLASS_COMBAT_PROFILES[classId] ?? CLASS_COMBAT_PROFILES.warrior;
}

export interface CombatStateTransitionResult {
  allowed: boolean;
  nextState: CombatState;
  reason?: string;
}

export function transitionCombatState(
  current: CombatState,
  requested: CombatState,
  dodgeCanCancelAttack = true
): CombatStateTransitionResult {
  if (current === requested) {
    return { allowed: true, nextState: requested };
  }

  // Death halts all combat actions until explicit respawn (Idle)
  if (current === 'Dead' && requested !== 'Idle') {
    return { allowed: false, nextState: current, reason: 'Character is Dead' };
  }

  if (requested === 'Dead' || requested === 'TakingDamage' || requested === 'Stunned') {
    return { allowed: true, nextState: requested };
  }

  if (current === 'Stunned' && requested !== 'Idle') {
    return { allowed: false, nextState: current, reason: 'Character is Stunned' };
  }

  if (current === 'TakingDamage' && requested !== 'Idle' && requested !== 'Dodging') {
    return { allowed: false, nextState: current, reason: 'Recovering from hit reaction' };
  }

  if (current === 'Dodging' && requested !== 'Idle' && requested !== 'Moving') {
    return { allowed: false, nextState: current, reason: 'Cannot interrupt Dodge mid-dash' };
  }

  if (current === 'CastingUltimate' && requested !== 'Idle') {
    return { allowed: false, nextState: current, reason: 'Ultimate cast in progress' };
  }

  if (
    (current === 'Attacking' || current === 'HeavyAttacking' || current === 'CastingSkill') &&
    requested === 'Dodging'
  ) {
    if (!dodgeCanCancelAttack) {
      return { allowed: false, nextState: current, reason: 'Dodge cancel disabled' };
    }
    return { allowed: true, nextState: 'Dodging' };
  }

  if (
    (current === 'Attacking' || current === 'HeavyAttacking' || current === 'CastingSkill') &&
    requested !== 'Idle' &&
    requested !== 'Attacking'
  ) {
    return { allowed: false, nextState: current, reason: `Busy in ${current}` };
  }

  return { allowed: true, nextState: requested };
}

export interface DamageCalculationInput {
  hitEventId: string;
  baseDamage: number;
  physicalAttack: number;
  magicAttack: number;
  targetDefense: number;
  damageMultiplier: number;
  usesMagic: boolean;
  isTrueDamage?: boolean;
  criticalRatePercent: number;
  criticalDamagePercent: number;
  maxCriticalRatePercent?: number;
  randomRoll?: number; // [0, 1) deterministic injection for testing or server authority
  isTargetBlocking?: boolean;
  targetBlockReduction?: number; // 0..0.9
  isGuardBreak?: boolean;
  isTargetInvulnerable?: boolean;
  targetValid?: boolean;
  processedHitIds?: Set<string>;
}

export interface DamageCalculationResult {
  applied: boolean;
  ignoredReason?: 'invalid_target' | 'duplicate_hit_event' | 'invulnerable_iframe';
  hitEventId: string;
  damageType: DamageType;
  baseDamage: number;
  rawDamage: number;
  isCritical: boolean;
  wasBlocked: boolean;
  guardBroken: boolean;
  damageReductionPercent: number;
  finalDamage: number;
  serverValidationChecksum: string;
}

export function calculateCombatDamage(input: DamageCalculationInput): DamageCalculationResult {
  if (input.targetValid === false) {
    return {
      applied: false,
      ignoredReason: 'invalid_target',
      hitEventId: input.hitEventId,
      damageType: input.usesMagic ? 'Magic' : 'Physical',
      baseDamage: input.baseDamage,
      rawDamage: 0,
      isCritical: false,
      wasBlocked: false,
      guardBroken: false,
      damageReductionPercent: 0,
      finalDamage: 0,
      serverValidationChecksum: 'invalid',
    };
  }

  if (input.processedHitIds && input.processedHitIds.has(input.hitEventId)) {
    return {
      applied: false,
      ignoredReason: 'duplicate_hit_event',
      hitEventId: input.hitEventId,
      damageType: input.usesMagic ? 'Magic' : 'Physical',
      baseDamage: input.baseDamage,
      rawDamage: 0,
      isCritical: false,
      wasBlocked: false,
      guardBroken: false,
      damageReductionPercent: 0,
      finalDamage: 0,
      serverValidationChecksum: 'duplicate',
    };
  }

  if (input.isTargetInvulnerable) {
    return {
      applied: false,
      ignoredReason: 'invulnerable_iframe',
      hitEventId: input.hitEventId,
      damageType: input.usesMagic ? 'Magic' : 'Physical',
      baseDamage: input.baseDamage,
      rawDamage: 0,
      isCritical: false,
      wasBlocked: false,
      guardBroken: false,
      damageReductionPercent: 100,
      finalDamage: 0,
      serverValidationChecksum: 'evaded',
    };
  }

  if (input.processedHitIds) {
    input.processedHitIds.add(input.hitEventId);
  }

  const statPower = input.usesMagic
    ? Math.max(0, input.magicAttack)
    : Math.max(0, input.physicalAttack);
  const safeBase = Math.max(0, input.baseDamage);
  const safeMult = Math.max(0, input.damageMultiplier);
  const preCritRaw = (safeBase + statPower * 0.85) * safeMult;

  const critCap = Math.min(100, Math.max(0, input.maxCriticalRatePercent ?? MAX_CRITICAL_RATE_PERCENT));
  const clampedCritRate = Math.min(critCap, Math.max(0, input.criticalRatePercent));
  const roll = input.randomRoll !== undefined ? Math.max(0, Math.min(0.999999, input.randomRoll)) : Math.random();
  const isCritical = !input.isTrueDamage && roll * 100 < clampedCritRate;

  const critMult = isCritical ? Math.max(1.0, input.criticalDamagePercent / 100) : 1.0;
  const rawAfterCrit = preCritRaw * critMult;

  let defenseMitigation = 0;
  if (!input.isTrueDamage) {
    const safeDef = Math.max(0, input.targetDefense);
    defenseMitigation = safeDef / (safeDef + 180);
  }

  let afterDefense = rawAfterCrit * (1 - defenseMitigation);

  const guardBroken = Boolean(input.isTargetBlocking && input.isGuardBreak);
  const wasBlocked = Boolean(input.isTargetBlocking && !guardBroken);
  const blockReduction = wasBlocked
    ? Math.max(0, Math.min(0.9, input.targetBlockReduction ?? 0.6))
    : 0;

  if (wasBlocked) {
    afterDefense *= 1 - blockReduction;
  }

  const finalDamage = preCritRaw <= 0 ? 0 : Math.max(1, Math.round(afterDefense));
  const damageType: DamageType = input.isTrueDamage
    ? 'True'
    : isCritical
      ? 'Critical'
      : input.usesMagic
        ? 'Magic'
        : 'Physical';

  const totalReductionPct =
    rawAfterCrit > 0
      ? Number((((rawAfterCrit - finalDamage) / rawAfterCrit) * 100).toFixed(1))
      : 0;

  return {
    applied: true,
    hitEventId: input.hitEventId,
    damageType,
    baseDamage: safeBase,
    rawDamage: Math.round(rawAfterCrit),
    isCritical,
    wasBlocked,
    guardBroken,
    damageReductionPercent: Math.max(0, totalReductionPct),
    finalDamage,
    serverValidationChecksum: `${damageType}:${finalDamage}:${isCritical ? 1 : 0}`,
  };
}

export interface CombatCooldowns {
  skill1: number;
  skill2: number;
  skill3: number;
  heavyAttack: number;
  dodge: number;
  ultimate: number;
}

export function createInitialCooldowns(): CombatCooldowns {
  return {
    skill1: 0,
    skill2: 0,
    skill3: 0,
    heavyAttack: 0,
    dodge: 0,
    ultimate: 0,
  };
}

export function tickCooldowns(cooldowns: CombatCooldowns, dt: number): CombatCooldowns {
  if (dt <= 0) return cooldowns;
  return {
    skill1: Math.max(0, cooldowns.skill1 - dt),
    skill2: Math.max(0, cooldowns.skill2 - dt),
    skill3: Math.max(0, cooldowns.skill3 - dt),
    heavyAttack: Math.max(0, cooldowns.heavyAttack - dt),
    dodge: Math.max(0, cooldowns.dodge - dt),
    ultimate: Math.max(0, cooldowns.ultimate - dt),
  };
}

export interface ComboTrackerState {
  currentStepIndex: 0 | 1 | 2;
  comboCount: number;
  windowRemainingSec: number;
  activeAttackRemainingSec: number;
  queuedNextCombo: boolean;
}

export function createInitialComboTracker(): ComboTrackerState {
  return {
    currentStepIndex: 0,
    comboCount: 0,
    windowRemainingSec: 0,
    activeAttackRemainingSec: 0,
    queuedNextCombo: false,
  };
}

export function triggerComboInput(
  tracker: ComboTrackerState,
  profile: ClassCombatProfile,
  attackSpeed: number
): {
  triggered: boolean;
  queued: boolean;
  step: ComboStepSpec;
  nextTracker: ComboTrackerState;
} {
  const speedFactor = Math.max(0.5, Math.min(2.2, attackSpeed));

  // If currently mid-swing, buffer next combo input for responsive chaining
  if (tracker.activeAttackRemainingSec > 0.04) {
    return {
      triggered: false,
      queued: true,
      step: profile.comboSteps[tracker.currentStepIndex],
      nextTracker: {
        ...tracker,
        queuedNextCombo: true,
      },
    };
  }

  const canAdvance = tracker.windowRemainingSec > 0 && tracker.comboCount > 0;
  const nextIdx: 0 | 1 | 2 = canAdvance
    ? (((tracker.currentStepIndex + 1) % 3) as 0 | 1 | 2)
    : 0;

  const step = profile.comboSteps[nextIdx];
  const scaledDuration = step.durationSec / speedFactor;

  return {
    triggered: true,
    queued: false,
    step,
    nextTracker: {
      currentStepIndex: nextIdx,
      comboCount: canAdvance ? tracker.comboCount + 1 : 1,
      windowRemainingSec: scaledDuration + profile.comboWindowSec,
      activeAttackRemainingSec: scaledDuration,
      queuedNextCombo: false,
    },
  };
}

export function resetComboTracker(): ComboTrackerState {
  return createInitialComboTracker();
}

export interface CombatTargetCandidate {
  id: string;
  name: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  defense: number;
  isAlive: boolean;
  isBlocking?: boolean;
}

export function selectBestTargetLock(
  playerX: number,
  playerZ: number,
  playerForwardX: number,
  playerForwardZ: number,
  candidates: CombatTargetCandidate[],
  maxRange = 18.0,
  excludeTargetId?: string | null
): CombatTargetCandidate | null {
  const len = Math.hypot(playerForwardX, playerForwardZ) || 1;
  const fx = playerForwardX / len;
  const fz = playerForwardZ / len;

  let best: CombatTargetCandidate | null = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (!c.isAlive || c.hp <= 0) continue;
    if (excludeTargetId && c.id === excludeTargetId) continue;

    const dx = c.x - playerX;
    const dz = c.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > maxRange) continue;

    const dirX = dist > 0.001 ? dx / dist : fx;
    const dirZ = dist > 0.001 ? dz / dist : fz;
    const dot = dirX * fx + dirZ * fz; // [-1, 1]

    // Prefer targets in front of camera/character and closer to player
    const viewPenalty = (1 - dot) * 6.0;
    const score = dist + viewPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return best;
}

export function shouldUnlockTarget(
  playerX: number,
  playerZ: number,
  target: CombatTargetCandidate | null,
  maxUnlockRange = 22.0
): boolean {
  if (!target) return true;
  if (!target.isAlive || target.hp <= 0) return true;
  const dist = Math.hypot(target.x - playerX, target.z - playerZ);
  return dist > maxUnlockRange;
}

export function computeDodgeVector(
  moveInputX: number,
  moveInputZ: number,
  facingYawRad: number
): { x: number; z: number } {
  const inputMag = Math.hypot(moveInputX, moveInputZ);
  if (inputMag > 0.15) {
    return { x: moveInputX / inputMag, z: moveInputZ / inputMag };
  }
  return { x: Math.sin(facingYawRad), z: Math.cos(facingYawRad) };
}

export function clampPositionToArena(
  x: number,
  z: number,
  arenaRadius: number,
  pillars: Array<{ x: number; z: number; radius: number }> = [],
  actorRadius = 0.55
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (const p of pillars) {
    const dx = nx - p.x;
    const dz = nz - p.z;
    const minDist = p.radius + actorRadius;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      const pushX = dist > 0.0001 ? dx / dist : 1;
      const pushZ = dist > 0.0001 ? dz / dist : 0;
      nx = p.x + pushX * minDist;
      nz = p.z + pushZ * minDist;
    }
  }

  const maxR = Math.max(1, arenaRadius - actorRadius);
  const r = Math.hypot(nx, nz);
  if (r > maxR) {
    nx = (nx / r) * maxR;
    nz = (nz / r) * maxR;
  }

  return { x: nx, z: nz };
}

export function isHitWithinAttackCone(
  attackerX: number,
  attackerZ: number,
  forwardX: number,
  forwardZ: number,
  targetX: number,
  targetZ: number,
  rangeMeters: number,
  arcDegrees: number
): boolean {
  const dx = targetX - attackerX;
  const dz = targetZ - attackerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > rangeMeters) return false;
  if (dist < 0.65) return true; // Point-blank collision always hits

  const fLen = Math.hypot(forwardX, forwardZ) || 1;
  const dot = (dx / dist) * (forwardX / fLen) + (dz / dist) * (forwardZ / fLen);
  const minDot = Math.cos(((arcDegrees * 0.5) * Math.PI) / 180);
  return dot >= minDot;
}

export function createArenaEnemies(): CombatTargetCandidate[] {
  return [
    {
      id: 'enemy_crypt_vanguard',
      name: 'Crypt Vanguard',
      x: 0,
      z: 4.5,
      hp: 1150,
      maxHp: 1150,
      defense: 85,
      isAlive: true,
      isBlocking: false,
    },
    {
      id: 'enemy_arcane_sentinel',
      name: 'Arcane Sentinel',
      x: -5.2,
      z: 6.2,
      hp: 860,
      maxHp: 860,
      defense: 55,
      isAlive: true,
      isBlocking: false,
    },
    {
      id: 'enemy_shadow_stalker',
      name: 'Shadow Stalker',
      x: 5.2,
      z: 6.0,
      hp: 780,
      maxHp: 780,
      defense: 48,
      isAlive: true,
      isBlocking: false,
    },
  ];
}

export function buildBasicAttackHitDamageInput(
  hitEventId: string,
  spec: RpgCharacterClassSpec,
  stats: ComputedCharacterStats,
  profile: ClassCombatProfile,
  step: ComboStepSpec,
  target: CombatTargetCandidate,
  randomRoll?: number
): DamageCalculationInput {
  return {
    hitEventId,
    baseDamage: profile.basicAttackUsesMagic ? 42 : 46,
    physicalAttack: stats.physicalAttack,
    magicAttack: stats.magicAttack,
    targetDefense: target.defense,
    damageMultiplier: step.damageMultiplier,
    usesMagic: profile.basicAttackUsesMagic,
    criticalRatePercent: stats.criticalRate,
    criticalDamagePercent: stats.criticalDamage,
    randomRoll,
    isTargetBlocking: target.isBlocking,
    targetBlockReduction: 0.5,
    isGuardBreak: step.isFinisher && spec.id === 'warrior',
    targetValid: target.isAlive && target.hp > 0,
  };
}

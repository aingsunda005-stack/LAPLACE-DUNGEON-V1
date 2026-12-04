import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  applyHealthDamage,
  canActivateSkill,
  canActivateUltimate,
  computeCharacterStatsAtLevel,
  consumeMana,
  consumeStamina,
  getRpgClassSpec,
  RPG_CHARACTER_CLASSES,
  RpgClassId,
  stepHealthRegen,
  stepManaRegen,
  stepStaminaRegen,
} from '../../utils/characterSystemLogic';
import {
  calculateCombatDamage,
  clampPositionToArena,
  CombatCooldowns,
  CombatState,
  CombatTargetCandidate,
  ComboTrackerState,
  computeDodgeVector,
  createArenaEnemies,
  createInitialComboTracker,
  createInitialCooldowns,
  getClassCombatProfile,
  isHitWithinAttackCone,
  resetComboTracker,
  selectBestTargetLock,
  shouldUnlockTarget,
  tickCooldowns,
  transitionCombatState,
  triggerComboInput,
} from '../../utils/combatSystemLogic';
import { GraphicsQualityPreset } from '../../utils/unitySimulatorLogic';
import { playCombatSfx } from './combatAudio';
import {
  ARENA_PILLARS,
  ARENA_RADIUS,
  CombatArenaViewport,
  CombatDamagePopup,
  CombatProjectileLaunch,
  CombatViewportProjection,
  CombatViewportVfxEvent,
} from './CombatArenaViewport';

interface CombatSystemWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onSelectRpgClass: (classId: RpgClassId) => Promise<void> | void;
  onInspectScript: (scriptPath: string) => void;
}

interface CombatLogEntry {
  id: number;
  source: string;
  target: string;
  damageType: string;
  amount: number;
  note: string;
}

type InspectorTab = 'combos' | 'damage_log' | 'scripts';
type TouchScalePreset = 'compact' | 'standard' | 'large';

const STAGE6_SCRIPT_LINKS = [
  { path: 'Assets/Scripts/CombatSystem/Core/CombatManager.cs', label: 'CombatManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/Core/CombatStateManager.cs', label: 'CombatStateManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/Core/CombatController.cs', label: 'CombatController.cs' },
  { path: 'Assets/Scripts/CombatSystem/Data/CombatProfileData.cs', label: 'CombatProfileData.cs' },
  { path: 'Assets/Scripts/CombatSystem/Attacks/BasicAttack.cs', label: 'BasicAttack.cs' },
  { path: 'Assets/Scripts/CombatSystem/Attacks/HeavyAttack.cs', label: 'HeavyAttack.cs' },
  { path: 'Assets/Scripts/CombatSystem/Attacks/ComboAttack.cs', label: 'ComboAttack.cs' },
  { path: 'Assets/Scripts/CombatSystem/Defense/DodgeController.cs', label: 'DodgeController.cs' },
  { path: 'Assets/Scripts/CombatSystem/Defense/BlockController.cs', label: 'BlockController.cs' },
  { path: 'Assets/Scripts/CombatSystem/Targeting/TargetLockManager.cs', label: 'TargetLockManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/Targeting/TargetDetection.cs', label: 'TargetDetection.cs' },
  { path: 'Assets/Scripts/CombatSystem/Skills/SkillAttackController.cs', label: 'SkillAttackController.cs' },
  { path: 'Assets/Scripts/CombatSystem/Skills/SkillHitDetection.cs', label: 'SkillHitDetection.cs' },
  { path: 'Assets/Scripts/CombatSystem/Ultimate/UltimateAttackController.cs', label: 'UltimateAttackController.cs' },
  { path: 'Assets/Scripts/CombatSystem/Damage/DamageCalculator.cs', label: 'DamageCalculator.cs' },
  { path: 'Assets/Scripts/CombatSystem/Damage/DamageReceiver.cs', label: 'DamageReceiver.cs' },
  { path: 'Assets/Scripts/CombatSystem/Damage/CriticalHitSystem.cs', label: 'CriticalHitSystem.cs' },
  { path: 'Assets/Scripts/CombatSystem/Cooldown/CooldownManager.cs', label: 'CooldownManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/Effects/HitEffectManager.cs', label: 'HitEffectManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/Effects/DamageNumberUI.cs', label: 'DamageNumberUI.cs' },
  { path: 'Assets/Scripts/CombatSystem/Effects/CameraShakeController.cs', label: 'CameraShakeController.cs' },
  { path: 'Assets/Scripts/CombatSystem/UI/CombatUIManager.cs', label: 'CombatUIManager.cs' },
  { path: 'Assets/Scripts/CombatSystem/UI/SkillCooldownUI.cs', label: 'SkillCooldownUI.cs' },
  { path: 'Assets/Scripts/CombatSystem/UI/TargetLockUI.cs', label: 'TargetLockUI.cs' },
  { path: 'Assets/Scripts/CombatSystem/UI/TouchCombatController.cs', label: 'TouchCombatController.cs' },
  { path: 'CombatSystemDocumentation.md', label: 'CombatSystemDocumentation.md' },
  { path: 'AttackSystemGuide.md', label: 'AttackSystemGuide.md' },
  { path: 'DamageCalculationGuide.md', label: 'DamageCalculationGuide.md' },
];

export function CombatSystemWorkspace({
  selectedRpgClassId,
  onSelectRpgClass,
  onInspectScript,
}: CombatSystemWorkspaceProps) {
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityPreset>('High');
  const [characterLevel, setCharacterLevel] = useState(5);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('combos');
  const [touchScale, setTouchScale] = useState<TouchScalePreset>('standard');
  const [muted, setMuted] = useState(false);

  const classSpec = useMemo(() => getRpgClassSpec(selectedRpgClassId), [selectedRpgClassId]);
  const combatProfile = useMemo(
    () => getClassCombatProfile(selectedRpgClassId),
    [selectedRpgClassId]
  );
  const stats = useMemo(
    () => computeCharacterStatsAtLevel(classSpec, characterLevel),
    [classSpec, characterLevel]
  );

  // React HUD state
  const [combatState, setCombatState] = useState<CombatState>('Idle');
  const [hp, setHp] = useState(stats.maxHp);
  const [mana, setMana] = useState(stats.maxMana);
  const [stamina, setStamina] = useState(stats.maxStamina);
  const [ultimateEnergy, setUltimateEnergy] = useState(40);
  const [cooldowns, setCooldowns] = useState<CombatCooldowns>(() => createInitialCooldowns());
  const [comboTracker, setComboTracker] = useState<ComboTrackerState>(() =>
    createInitialComboTracker()
  );
  const [lockedTargetId, setLockedTargetId] = useState<string | null>('enemy_crypt_vanguard');
  const [enemiesUi, setEnemiesUi] = useState<CombatTargetCandidate[]>(() => createArenaEnemies());
  const [statusFeed, setStatusFeed] = useState<string>(
    'Combat Arena ready — tap Attack, Dodge, Block, or Skills using Touch HUD or keyboard.'
  );
  const [combatLog, setCombatLog] = useState<CombatLogEntry[]>([]);
  const [ultimateFlash, setUltimateFlash] = useState(false);
  const [projection, setProjection] = useState<CombatViewportProjection>({
    lockedTargetScreen: null,
    damagePopups: [],
  });
  const [vfxEvent, setVfxEvent] = useState<CombatViewportVfxEvent | null>(null);
  const [projectileEvent, setProjectileEvent] = useState<CombatProjectileLaunch | null>(null);

  // Mutable simulation refs for zero-reinit 60fps Three.js loop
  const playerPosRef = useRef({ x: 0, z: -2.2, yaw: 0 });
  const moveInputRef = useRef({ x: 0, z: 0 });
  const keyInputRef = useRef({ up: false, down: false, left: false, right: false });
  const joyInputRef = useRef({ x: 0, z: 0 });
  const enemiesRef = useRef<CombatTargetCandidate[]>(createArenaEnemies());
  const enemyTelegraphRef = useRef<Record<string, number>>({});
  const enemyAttackTimerRef = useRef<Record<string, number>>({
    enemy_crypt_vanguard: 2.2,
    enemy_arcane_sentinel: 3.4,
    enemy_shadow_stalker: 4.1,
  });
  const damagePopupsRef = useRef<CombatDamagePopup[]>([]);

  const stateRef = useRef<CombatState>('Idle');
  const vitalsRef = useRef({
    hp: stats.maxHp,
    mana: stats.maxMana,
    stamina: stats.maxStamina,
    staminaDelay: 0,
    ultimateEnergy: 40,
  });
  const cooldownsRef = useRef<CombatCooldowns>(createInitialCooldowns());
  const comboRef = useRef<ComboTrackerState>(createInitialComboTracker());
  const dodgeStateRef = useRef({
    remaining: 0,
    iframeRemaining: 0,
    dirX: 0,
    dirZ: 1,
    speed: 0,
  });
  const actionLockRef = useRef(0);
  const blockHeldRef = useRef(false);
  const lockedTargetIdRef = useRef<string | null>('enemy_crypt_vanguard');
  const processedHitsRef = useRef<Set<string>>(new Set());
  const tokenCounterRef = useRef(1);
  const logCounterRef = useRef(1);
  const uiSyncAccRef = useRef(0);

  // Virtual Joystick UI state
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });

  const statsRef = useRef(stats);
  statsRef.current = stats;
  const profileRef = useRef(combatProfile);
  profileRef.current = combatProfile;
  const specRef = useRef(classSpec);
  specRef.current = classSpec;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const setStateSynced = useCallback((next: CombatState) => {
    stateRef.current = next;
    setCombatState(next);
  }, []);

  const pushLog = useCallback((entry: Omit<CombatLogEntry, 'id'>) => {
    const id = logCounterRef.current++;
    setCombatLog((prev) => [{ ...entry, id }, ...prev].slice(0, 14));
  }, []);

  const emitVfx = useCallback(
    (
      x: number,
      y: number,
      z: number,
      colorHex: string,
      kind: CombatViewportVfxEvent['kind'],
      shakeIntensity = 0
    ) => {
      tokenCounterRef.current += 1;
      setVfxEvent({
        token: tokenCounterRef.current,
        x,
        y,
        z,
        colorHex,
        kind,
        shakeIntensity,
      });
    },
    []
  );

  const spawnDamagePopup = useCallback(
    (
      worldX: number,
      worldY: number,
      worldZ: number,
      text: string,
      opts: { isCritical?: boolean; isBlocked?: boolean; isGuardBreak?: boolean } = {}
    ) => {
      tokenCounterRef.current += 1;
      damagePopupsRef.current = [
        ...damagePopupsRef.current.slice(-14),
        {
          id: tokenCounterRef.current,
          text,
          isCritical: Boolean(opts.isCritical),
          isBlocked: Boolean(opts.isBlocked),
          isGuardBreak: Boolean(opts.isGuardBreak),
          worldX,
          worldY,
          worldZ,
          age: 0,
        },
      ];
    },
    []
  );

  // Reset vitals cleanly when switching class or level
  useEffect(() => {
    vitalsRef.current = {
      hp: stats.maxHp,
      mana: stats.maxMana,
      stamina: stats.maxStamina,
      staminaDelay: 0,
      ultimateEnergy: 40,
    };
    setHp(stats.maxHp);
    setMana(stats.maxMana);
    setStamina(stats.maxStamina);
    setUltimateEnergy(40);
    cooldownsRef.current = createInitialCooldowns();
    setCooldowns(cooldownsRef.current);
    comboRef.current = resetComboTracker();
    setComboTracker(comboRef.current);
    blockHeldRef.current = false;
    setStateSynced('Idle');
    setStatusFeed(`Equipped ${classSpec.name} (${combatProfile.comboSteps.map((s) => s.name).join(' → ')}).`);
  }, [selectedRpgClassId, characterLevel, stats.maxHp, stats.maxMana, stats.maxStamina, classSpec.name, combatProfile.comboSteps, setStateSynced]);

  const faceLockedOrNearestEnemy = useCallback(() => {
    const p = playerPosRef.current;
    const target = enemiesRef.current.find(
      (e) => e.id === lockedTargetIdRef.current && e.isAlive && e.hp > 0
    );
    if (target) {
      p.yaw = Math.atan2(target.x - p.x, target.z - p.z);
    }
  }, []);

  const applyHitToEnemy = useCallback(
    (
      enemy: CombatTargetCandidate,
      hitEventId: string,
      opts: {
        baseDamage: number;
        damageMultiplier: number;
        usesMagic: boolean;
        isGuardBreak?: boolean;
        knockbackForce: number;
        vfxColor: string;
        vfxKind: CombatViewportVfxEvent['kind'];
        shake?: number;
      }
    ): boolean => {
      const curStats = statsRef.current;
      const result = calculateCombatDamage({
        hitEventId,
        baseDamage: opts.baseDamage,
        physicalAttack: curStats.physicalAttack,
        magicAttack: curStats.magicAttack,
        targetDefense: enemy.defense,
        damageMultiplier: opts.damageMultiplier,
        usesMagic: opts.usesMagic,
        criticalRatePercent: curStats.criticalRate,
        criticalDamagePercent: curStats.criticalDamage,
        isTargetBlocking: enemy.isBlocking,
        targetBlockReduction: 0.55,
        isGuardBreak: opts.isGuardBreak,
        targetValid: enemy.isAlive && enemy.hp > 0,
        processedHitIds: processedHitsRef.current,
      });

      if (!result.applied) return false;

      if (result.guardBroken) {
        enemy.isBlocking = false;
      }
      enemy.hp = Math.max(0, enemy.hp - result.finalDamage);
      if (enemy.hp <= 0) {
        enemy.isAlive = false;
        enemyTelegraphRef.current[enemy.id] = 0;
      } else if (opts.knockbackForce > 0) {
        const dx = enemy.x - playerPosRef.current.x;
        const dz = enemy.z - playerPosRef.current.z;
        const len = Math.hypot(dx, dz) || 1;
        const pushed = clampPositionToArena(
          enemy.x + (dx / len) * (opts.knockbackForce * 0.25),
          enemy.z + (dz / len) * (opts.knockbackForce * 0.25),
          ARENA_RADIUS,
          ARENA_PILLARS
        );
        enemy.x = pushed.x;
        enemy.z = pushed.z;
      }

      // Build Ultimate Energy on successful hit
      vitalsRef.current.ultimateEnergy = Math.min(
        specRef.current.ultimate.requiredEnergy,
        vitalsRef.current.ultimateEnergy + (result.isCritical ? 14 : 10)
      );

      emitVfx(
        enemy.x,
        1.15,
        enemy.z,
        result.isCritical ? '#fbbf24' : opts.vfxColor,
        result.isCritical ? 'ultimate' : opts.vfxKind,
        opts.shake ?? (result.isCritical ? 0.14 : 0.06)
      );

      spawnDamagePopup(
        enemy.x,
        2.05,
        enemy.z,
        result.guardBroken
          ? `BREAK ${result.finalDamage}!`
          : result.isCritical
            ? `${result.finalDamage}!`
            : `${result.finalDamage}`,
        {
          isCritical: result.isCritical,
          isBlocked: result.wasBlocked,
          isGuardBreak: result.guardBroken,
        }
      );

      playCombatSfx(
        result.guardBroken ? 'guard_break' : result.isCritical ? 'hit_crit' : 'hit_normal',
        mutedRef.current
      );

      pushLog({
        source: specRef.current.name,
        target: enemy.name,
        damageType: result.damageType,
        amount: result.finalDamage,
        note: result.guardBroken
          ? 'Guard Break'
          : result.wasBlocked
            ? 'Mitigated by Block'
            : result.isCritical
              ? 'Critical Strike'
              : 'Direct Hit',
      });

      return true;
    },
    [emitVfx, pushLog, spawnDamagePopup]
  );

  const executeComboStep = useCallback(
    (stepOverride?: ReturnType<typeof triggerComboInput>['step'], countLabel?: number) => {
      const prof = profileRef.current;
      const curSpec = specRef.current;
      const curStats = statsRef.current;

      const res = stepOverride
        ? {
            triggered: true,
            queued: false,
            step: stepOverride,
            nextTracker: comboRef.current,
          }
        : triggerComboInput(comboRef.current, prof, curStats.attackSpeed);

      comboRef.current = res.nextTracker;
      setComboTracker(res.nextTracker);

      if (!res.triggered) {
        return;
      }

      const trans = transitionCombatState(
        stateRef.current,
        'Attacking',
        prof.dodgeCanCancelAttack
      );
      if (!trans.allowed) return;

      faceLockedOrNearestEnemy();
      setStateSynced('Attacking');
      actionLockRef.current = res.step.durationSec / Math.max(0.5, curStats.attackSpeed);

      const p = playerPosRef.current;
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);

      playCombatSfx(
        prof.classId === 'warrior'
          ? 'sword_swing'
          : prof.classId === 'mage'
            ? 'magic_cast'
            : prof.classId === 'archer'
              ? 'bow_release'
              : 'dagger_slash',
        mutedRef.current
      );

      if (prof.basicAttackIsRanged) {
        tokenCounterRef.current += 1;
        setProjectileEvent({
          token: tokenCounterRef.current,
          startX: p.x + fx * 0.5,
          startY: 1.25,
          startZ: p.z + fz * 0.5,
          dirX: fx,
          dirZ: fz,
          colorHex: curSpec.accentHex,
          speed: 22,
        });
      }

      const range = prof.basicAttackRange + res.step.rangeBonusMeters;
      const baseEventId = `combo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let hitCount = 0;

      for (const enemy of enemiesRef.current) {
        if (!enemy.isAlive || enemy.hp <= 0) continue;
        if (
          !isHitWithinAttackCone(
            p.x,
            p.z,
            fx,
            fz,
            enemy.x,
            enemy.z,
            range,
            prof.basicAttackArcDeg
          )
        ) {
          continue;
        }
        const ok = applyHitToEnemy(enemy, `${baseEventId}_${enemy.id}`, {
          baseDamage: prof.basicAttackUsesMagic ? 42 : 46,
          damageMultiplier: res.step.damageMultiplier,
          usesMagic: prof.basicAttackUsesMagic,
          isGuardBreak: res.step.isFinisher && curSpec.id === 'warrior',
          knockbackForce: res.step.knockbackForce,
          vfxColor: curSpec.accentHex,
          vfxKind: res.step.isFinisher ? 'levelup' : 'skill',
          shake: res.step.isFinisher ? 0.14 : 0.05,
        });
        if (ok) {
          hitCount++;
          if (prof.basicAttackIsRanged && !res.step.isFinisher) break;
        }
      }

      const labelCount = countLabel ?? res.nextTracker.comboCount;
      setStatusFeed(
        `${res.step.name} (Combo ×${labelCount}) — ${
          hitCount > 0 ? `${hitCount} target hit` : 'swing missed (out of range)'
        }.`
      );
      setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
    },
    [applyHitToEnemy, faceLockedOrNearestEnemy, setStateSynced]
  );

  const handleBasicAttack = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    executeComboStep();
  }, [executeComboStep]);

  const handleHeavyAttack = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const prof = profileRef.current;
    const curSpec = specRef.current;

    if (cooldownsRef.current.heavyAttack > 0.01) {
      setStatusFeed(`Heavy Attack on cooldown (${cooldownsRef.current.heavyAttack.toFixed(1)}s).`);
      return;
    }

    if (vitalsRef.current.stamina < prof.heavyStaminaCost) {
      setStatusFeed(`Not enough Stamina for ${prof.heavyAttackName} (needs ${prof.heavyStaminaCost}).`);
      return;
    }

    const trans = transitionCombatState(stateRef.current, 'HeavyAttacking', prof.dodgeCanCancelAttack);
    if (!trans.allowed) return;

    const stamRes = consumeStamina(
      vitalsRef.current.stamina,
      prof.heavyStaminaCost,
      statsRef.current.staminaRegenDelaySec
    );
    vitalsRef.current.stamina = stamRes.remainingStamina;
    vitalsRef.current.staminaDelay = stamRes.regenDelayRemaining;
    cooldownsRef.current = { ...cooldownsRef.current, heavyAttack: prof.heavyCooldownSec };
    setCooldowns(cooldownsRef.current);

    faceLockedOrNearestEnemy();
    setStateSynced('HeavyAttacking');
    actionLockRef.current = prof.heavyChargeDurationSec + 0.18;
    playCombatSfx('heavy_impact', mutedRef.current);

    const p = playerPosRef.current;
    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);
    const baseEventId = `heavy_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let hits = 0;

    for (const enemy of enemiesRef.current) {
      if (!enemy.isAlive || enemy.hp <= 0) continue;
      if (
        !isHitWithinAttackCone(
          p.x,
          p.z,
          fx,
          fz,
          enemy.x,
          enemy.z,
          prof.basicAttackRange + 1.4,
          150
        )
      ) {
        continue;
      }
      const ok = applyHitToEnemy(enemy, `${baseEventId}_${enemy.id}`, {
        baseDamage: 66,
        damageMultiplier: prof.heavyDamageMultiplier,
        usesMagic: prof.basicAttackUsesMagic,
        isGuardBreak: prof.heavyGuardBreak,
        knockbackForce: prof.heavyKnockbackForce,
        vfxColor: '#f97316',
        vfxKind: 'levelup',
        shake: 0.22,
      });
      if (ok) hits++;
    }

    if (hits === 0) {
      emitVfx(p.x + fx * 1.4, 0.6, p.z + fz * 1.4, '#f97316', 'levelup', 0.12);
    }

    setStatusFeed(
      `${prof.heavyAttackName} (${curSpec.name} Heavy · Guard Break) — ${
        hits > 0 ? `${hits} target(s) crushed` : 'impact shockwave'
      }.`
    );
    setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
  }, [applyHitToEnemy, emitVfx, faceLockedOrNearestEnemy, setStateSynced]);

  const handleDodge = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const prof = profileRef.current;

    if (cooldownsRef.current.dodge > 0.01) {
      setStatusFeed(`Dodge on cooldown (${cooldownsRef.current.dodge.toFixed(1)}s).`);
      return;
    }

    if (vitalsRef.current.stamina < prof.dodgeStaminaCost) {
      setStatusFeed(`Insufficient Stamina for Dodge (needs ${prof.dodgeStaminaCost}).`);
      return;
    }

    const trans = transitionCombatState(stateRef.current, 'Dodging', prof.dodgeCanCancelAttack);
    if (!trans.allowed) return;

    const stamRes = consumeStamina(
      vitalsRef.current.stamina,
      prof.dodgeStaminaCost,
      statsRef.current.staminaRegenDelaySec
    );
    vitalsRef.current.stamina = stamRes.remainingStamina;
    vitalsRef.current.staminaDelay = stamRes.regenDelayRemaining;
    cooldownsRef.current = { ...cooldownsRef.current, dodge: prof.dodgeCooldownSec };
    setCooldowns(cooldownsRef.current);

    comboRef.current = resetComboTracker();
    setComboTracker(comboRef.current);
    blockHeldRef.current = false;

    const dir = computeDodgeVector(
      moveInputRef.current.x,
      moveInputRef.current.z,
      playerPosRef.current.yaw
    );
    playerPosRef.current.yaw = Math.atan2(dir.x, dir.z);

    dodgeStateRef.current = {
      remaining: prof.dodgeDurationSec,
      iframeRemaining: prof.dodgeInvulnerableSec,
      dirX: dir.x,
      dirZ: dir.z,
      speed: prof.dodgeDistanceMeters / prof.dodgeDurationSec,
    };

    setStateSynced('Dodging');
    playCombatSfx('dodge', mutedRef.current);
    emitVfx(playerPosRef.current.x, 0.75, playerPosRef.current.z, '#38bdf8', 'skill', 0);
    setStatusFeed(
      `Dodge dash (${prof.dodgeDistanceMeters}m, ${(prof.dodgeInvulnerableSec * 1000).toFixed(0)}ms i-frames).`
    );
  }, [emitVfx, setStateSynced]);

  const handleSetBlock = useCallback(
    (held: boolean) => {
      if (stateRef.current === 'Dead') return;
      blockHeldRef.current = held;
      if (held) {
        if (vitalsRef.current.stamina < profileRef.current.blockHitStaminaCost) {
          blockHeldRef.current = false;
          setStatusFeed('Stamina too low to raise Guard.');
          return;
        }
        const trans = transitionCombatState(stateRef.current, 'Blocking', true);
        if (trans.allowed) {
          comboRef.current = resetComboTracker();
          setComboTracker(comboRef.current);
          setStateSynced('Blocking');
          playCombatSfx('block', mutedRef.current);
          setStatusFeed(
            `Blocking (${Math.round(profileRef.current.blockDamageReduction * 100)}% Damage Reduction).`
          );
        }
      } else if (stateRef.current === 'Blocking') {
        setStateSynced('Idle');
      }
    },
    [setStateSynced]
  );

  const handleToggleTargetLock = useCallback(() => {
    if (lockedTargetIdRef.current) {
      lockedTargetIdRef.current = null;
      setLockedTargetId(null);
      setStatusFeed('Target Lock cleared.');
      return;
    }

    const p = playerPosRef.current;
    const best = selectBestTargetLock(
      p.x,
      p.z,
      Math.sin(p.yaw),
      Math.cos(p.yaw),
      enemiesRef.current,
      18
    );
    if (best) {
      lockedTargetIdRef.current = best.id;
      setLockedTargetId(best.id);
      setStatusFeed(`Target Locked: ${best.name}.`);
    } else {
      setStatusFeed('No valid enemy targets within 18m.');
    }
  }, []);

  const handleSwitchTarget = useCallback(() => {
    const p = playerPosRef.current;
    const next = selectBestTargetLock(
      p.x,
      p.z,
      Math.sin(p.yaw),
      Math.cos(p.yaw),
      enemiesRef.current,
      18,
      lockedTargetIdRef.current
    );
    if (next) {
      lockedTargetIdRef.current = next.id;
      setLockedTargetId(next.id);
      setStatusFeed(`Switched Target Lock → ${next.name}.`);
    }
  }, []);

  const handleCastSkill = useCallback(
    (slotIdx: 0 | 1 | 2) => {
      if (stateRef.current === 'Dead') return;
      const skill = specRef.current.skills[slotIdx];
      const cdKey = slotIdx === 0 ? 'skill1' : slotIdx === 1 ? 'skill2' : 'skill3';
      const check = canActivateSkill(
        skill,
        characterLevel,
        cooldownsRef.current[cdKey],
        vitalsRef.current.mana,
        vitalsRef.current.stamina
      );
      if (!check.ok) {
        setStatusFeed(`${skill.name}: ${check.reason}`);
        return;
      }

      const trans = transitionCombatState(
        stateRef.current,
        'CastingSkill',
        profileRef.current.dodgeCanCancelAttack
      );
      if (!trans.allowed) return;

      const manaRes = consumeMana(vitalsRef.current.mana, skill.manaCost);
      const stamRes = consumeStamina(
        vitalsRef.current.stamina,
        skill.staminaCost,
        statsRef.current.staminaRegenDelaySec
      );
      vitalsRef.current.mana = manaRes.remainingMana;
      if (skill.staminaCost > 0) {
        vitalsRef.current.stamina = stamRes.remainingStamina;
        vitalsRef.current.staminaDelay = stamRes.regenDelayRemaining;
      }

      cooldownsRef.current = { ...cooldownsRef.current, [cdKey]: skill.cooldownSeconds };
      setCooldowns(cooldownsRef.current);

      faceLockedOrNearestEnemy();
      setStateSynced('CastingSkill');
      actionLockRef.current = 0.55;
      playCombatSfx('skill', mutedRef.current);

      const p = playerPosRef.current;
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      const baseEventId = `skill_${skill.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let hits = 0;

      for (const enemy of enemiesRef.current) {
        if (!enemy.isAlive || enemy.hp <= 0) continue;
        const dist = Math.hypot(enemy.x - p.x, enemy.z - p.z);
        if (dist > skill.rangeMeters + 1.5) continue;
        const ok = applyHitToEnemy(enemy, `${baseEventId}_${enemy.id}`, {
          baseDamage: skill.baseDamage,
          damageMultiplier: skill.scalingMultiplier,
          usesMagic: skill.usesMagic,
          isGuardBreak: skill.id === 'warrior_shield_break',
          knockbackForce: 2.6,
          vfxColor: skill.vfxColorHex,
          vfxKind: 'skill',
          shake: 0.14,
        });
        if (ok) {
          hits++;
          if (slotIdx === 0 && !skill.usesMagic && specRef.current.id === 'rogue') break;
        }
      }

      if (hits === 0) {
        emitVfx(p.x + fx * 2.2, 0.95, p.z + fz * 2.2, skill.vfxColorHex, 'skill', 0.08);
      }

      setStatusFeed(
        `${skill.name} cast (${skill.manaCost} MP) — ${
          hits > 0 ? `hit ${hits} enemy(s)` : 'cast burst unleashed'
        }.`
      );
      setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
    },
    [applyHitToEnemy, characterLevel, emitVfx, faceLockedOrNearestEnemy, setStateSynced]
  );

  const handleCastUltimate = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const ult = specRef.current.ultimate;
    const check = canActivateUltimate(
      vitalsRef.current.ultimateEnergy,
      ult.requiredEnergy,
      cooldownsRef.current.ultimate
    );
    if (!check.ok) {
      setStatusFeed(`${ult.name}: ${check.reason}`);
      return;
    }

    const trans = transitionCombatState(stateRef.current, 'CastingUltimate', false);
    if (!trans.allowed) return;

    vitalsRef.current.ultimateEnergy = 0;
    cooldownsRef.current = { ...cooldownsRef.current, ultimate: ult.cooldownSeconds };
    setCooldowns(cooldownsRef.current);
    setUltimateEnergy(0);

    setStateSynced('CastingUltimate');
    actionLockRef.current = 0.95;
    setUltimateFlash(true);
    window.setTimeout(() => setUltimateFlash(false), 450);
    playCombatSfx('ultimate', mutedRef.current);

    const p = playerPosRef.current;
    emitVfx(p.x, 1.0, p.z, ult.vfxColorHex, 'ultimate', 0.28);

    const baseEventId = `ult_${ult.id}_${Date.now()}`;
    let hits = 0;
    for (const enemy of enemiesRef.current) {
      if (!enemy.isAlive || enemy.hp <= 0) continue;
      if (Math.hypot(enemy.x - p.x, enemy.z - p.z) > ult.effectRadius + 1.5) continue;
      const ok = applyHitToEnemy(enemy, `${baseEventId}_${enemy.id}`, {
        baseDamage: ult.baseDamage,
        damageMultiplier: ult.scalingMultiplier,
        usesMagic: ult.usesMagic,
        isGuardBreak: true,
        knockbackForce: 4.5,
        vfxColor: ult.vfxColorHex,
        vfxKind: 'ultimate',
        shake: 0.28,
      });
      if (ok) hits++;
    }

    setStatusFeed(`${ult.name} unleashed — ${hits} enemy(s) struck!`);
    setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
  }, [applyHitToEnemy, emitVfx, setStateSynced]);

  const handleRespawnArena = useCallback(() => {
    enemiesRef.current = createArenaEnemies();
    enemyTelegraphRef.current = {};
    enemyAttackTimerRef.current = {
      enemy_crypt_vanguard: 2.2,
      enemy_arcane_sentinel: 3.4,
      enemy_shadow_stalker: 4.1,
    };
    setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
    lockedTargetIdRef.current = 'enemy_crypt_vanguard';
    setLockedTargetId('enemy_crypt_vanguard');

    vitalsRef.current = {
      hp: statsRef.current.maxHp,
      mana: statsRef.current.maxMana,
      stamina: statsRef.current.maxStamina,
      staminaDelay: 0,
      ultimateEnergy: 40,
    };
    setHp(statsRef.current.maxHp);
    setMana(statsRef.current.maxMana);
    setStamina(statsRef.current.maxStamina);
    setUltimateEnergy(40);
    cooldownsRef.current = createInitialCooldowns();
    setCooldowns(cooldownsRef.current);
    comboRef.current = resetComboTracker();
    setComboTracker(comboRef.current);
    playerPosRef.current = { x: 0, z: -2.2, yaw: 0 };
    setStateSynced('Idle');
    setStatusFeed('Arena reset — all 3 enemies & Hero vitals restored.');
  }, [setStateSynced]);

  // Keyboard shortcuts for desktop testing alongside Android Touch Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keyInputRef.current.up = true;
      else if (k === 's' || e.key === 'ArrowDown') keyInputRef.current.down = true;
      else if (k === 'a' || e.key === 'ArrowLeft') keyInputRef.current.left = true;
      else if (k === 'd' || e.key === 'ArrowRight') keyInputRef.current.right = true;
      else if (k === 'j') handleBasicAttack();
      else if (k === 'k') handleHeavyAttack();
      else if (k === ' ') {
        e.preventDefault();
        handleDodge();
      } else if (k === 'l') handleSetBlock(true);
      else if (k === 'tab') {
        e.preventDefault();
        handleToggleTargetLock();
      } else if (k === 'q') handleSwitchTarget();
      else if (k === '1') handleCastSkill(0);
      else if (k === '2') handleCastSkill(1);
      else if (k === '3') handleCastSkill(2);
      else if (k === 'r') handleCastUltimate();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keyInputRef.current.up = false;
      else if (k === 's' || e.key === 'ArrowDown') keyInputRef.current.down = false;
      else if (k === 'a' || e.key === 'ArrowLeft') keyInputRef.current.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') keyInputRef.current.right = false;
      else if (k === 'l') handleSetBlock(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    handleBasicAttack,
    handleCastSkill,
    handleCastUltimate,
    handleDodge,
    handleHeavyAttack,
    handleSetBlock,
    handleSwitchTarget,
    handleToggleTargetLock,
  ]);

  // Per-frame Combat Engine tick called by CombatArenaViewport
  const handleTickFrame = useCallback(
    (dt: number) => {
      const curStats = statsRef.current;
      const prof = profileRef.current;

      // Combine keyboard + Android Virtual Joystick input
      const kx = (keyInputRef.current.right ? 1 : 0) - (keyInputRef.current.left ? 1 : 0);
      const kz = (keyInputRef.current.up ? 1 : 0) - (keyInputRef.current.down ? 1 : 0);
      const mx = Math.abs(joyInputRef.current.x) > 0.05 ? joyInputRef.current.x : kx;
      const mz = Math.abs(joyInputRef.current.z) > 0.05 ? joyInputRef.current.z : kz;
      const mag = Math.hypot(mx, mz);
      moveInputRef.current = mag > 1 ? { x: mx / mag, z: mz / mag } : { x: mx, z: mz };

      // Cooldowns & Combo window tick
      cooldownsRef.current = tickCooldowns(cooldownsRef.current, dt);

      if (comboRef.current.activeAttackRemainingSec > 0) {
        comboRef.current = {
          ...comboRef.current,
          activeAttackRemainingSec: Math.max(0, comboRef.current.activeAttackRemainingSec - dt),
        };
      }
      if (comboRef.current.windowRemainingSec > 0) {
        const nextWin = Math.max(0, comboRef.current.windowRemainingSec - dt);
        comboRef.current =
          nextWin <= 0 ? resetComboTracker() : { ...comboRef.current, windowRemainingSec: nextWin };
      }

      // Action locks & Dodge movement
      if (stateRef.current === 'Dodging') {
        const d = dodgeStateRef.current;
        d.remaining -= dt;
        d.iframeRemaining = Math.max(0, d.iframeRemaining - dt);
        const step = d.speed * dt;
        const nextPos = clampPositionToArena(
          playerPosRef.current.x + d.dirX * step,
          playerPosRef.current.z + d.dirZ * step,
          ARENA_RADIUS,
          ARENA_PILLARS
        );
        playerPosRef.current.x = nextPos.x;
        playerPosRef.current.z = nextPos.z;
        if (d.remaining <= 0) {
          setStateSynced(blockHeldRef.current ? 'Blocking' : 'Idle');
        }
      } else if (actionLockRef.current > 0) {
        actionLockRef.current -= dt;
        if (actionLockRef.current <= 0 && stateRef.current !== 'Dead') {
          if (stateRef.current === 'Attacking' && comboRef.current.queuedNextCombo) {
            // Execute buffered combo input seamlessly
            comboRef.current = {
              ...comboRef.current,
              activeAttackRemainingSec: 0,
              queuedNextCombo: false,
            };
            executeComboStep();
          } else {
            setStateSynced(blockHeldRef.current ? 'Blocking' : 'Idle');
          }
        }
      } else if (stateRef.current === 'Blocking') {
        const drain = prof.blockStaminaDrainPerSec * dt;
        const stamRes = consumeStamina(vitalsRef.current.stamina, drain, curStats.staminaRegenDelaySec);
        if (!stamRes.success) {
          blockHeldRef.current = false;
          setStateSynced('Stunned');
          actionLockRef.current = 0.85;
          playCombatSfx('guard_break', mutedRef.current);
          setStatusFeed('Guard Broken — Stamina depleted!');
        } else {
          vitalsRef.current.stamina = stamRes.remainingStamina;
          vitalsRef.current.staminaDelay = stamRes.regenDelayRemaining;
        }
      } else if (stateRef.current === 'Idle' || stateRef.current === 'Moving') {
        if (mag > 0.08) {
          const speed = curStats.movementSpeed * dt;
          const nextPos = clampPositionToArena(
            playerPosRef.current.x + moveInputRef.current.x * speed,
            playerPosRef.current.z + moveInputRef.current.z * speed,
            ARENA_RADIUS,
            ARENA_PILLARS
          );
          playerPosRef.current.x = nextPos.x;
          playerPosRef.current.z = nextPos.z;
          playerPosRef.current.yaw = Math.atan2(moveInputRef.current.x, moveInputRef.current.z);
          if (stateRef.current !== 'Moving') setStateSynced('Moving');
        } else if (stateRef.current !== 'Idle') {
          setStateSynced('Idle');
        }
      }

      // Passive HP, Mana, Stamina regeneration when alive
      if (stateRef.current !== 'Dead') {
        vitalsRef.current.hp = stepHealthRegen(
          vitalsRef.current.hp,
          curStats.maxHp,
          curStats.hpRegenPerSec,
          dt
        );
        vitalsRef.current.mana = stepManaRegen(
          vitalsRef.current.mana,
          curStats.maxMana,
          curStats.manaRegenPerSec,
          dt
        );
        if (stateRef.current !== 'Blocking') {
          const sr = stepStaminaRegen(
            vitalsRef.current.stamina,
            curStats.maxStamina,
            vitalsRef.current.staminaDelay,
            curStats.staminaRegenPerSec,
            dt
          );
          vitalsRef.current.stamina = sr.stamina;
          vitalsRef.current.staminaDelay = sr.regenDelayRemaining;
        }
      }

      // Target Lock auto-unlock if target dead or out of range
      if (lockedTargetIdRef.current) {
        const locked = enemiesRef.current.find((e) => e.id === lockedTargetIdRef.current) ?? null;
        if (shouldUnlockTarget(playerPosRef.current.x, playerPosRef.current.z, locked, 22)) {
          lockedTargetIdRef.current = null;
          setLockedTargetId(null);
        }
      }

      // Enemy AI telegraphing & attacks (so Block, Guard Break, Dodge i-frames, and HitReaction work live)
      for (const enemy of enemiesRef.current) {
        if (!enemy.isAlive || enemy.hp <= 0) continue;
        const dist = Math.hypot(
          playerPosRef.current.x - enemy.x,
          playerPosRef.current.z - enemy.z
        );
        if (dist > 6.5) {
          enemyTelegraphRef.current[enemy.id] = 0;
          continue;
        }

        enemyAttackTimerRef.current[enemy.id] =
          (enemyAttackTimerRef.current[enemy.id] ?? 3.0) - dt;
        const tLeft = enemyAttackTimerRef.current[enemy.id];
        if (tLeft <= 0.75 && tLeft > 0) {
          enemyTelegraphRef.current[enemy.id] = Math.min(1, (0.75 - tLeft) / 0.75);
        } else if (tLeft <= 0) {
          enemyTelegraphRef.current[enemy.id] = 0;
          enemyAttackTimerRef.current[enemy.id] = 3.2;

          // Toggle Vanguard guard stance occasionally to demonstrate Guard Break
          if (enemy.id === 'enemy_crypt_vanguard') {
            enemy.isBlocking = !enemy.isBlocking;
          }

          if (stateRef.current !== 'Dead' && dist <= 3.6) {
            const invuln = dodgeStateRef.current.iframeRemaining > 0;
            const blocking = stateRef.current === 'Blocking';
            const dmgRes = calculateCombatDamage({
              hitEventId: `enemy_${enemy.id}_${Date.now()}`,
              baseDamage: 115,
              physicalAttack: 75,
              magicAttack: 0,
              targetDefense: curStats.defense,
              damageMultiplier: 1.0,
              usesMagic: false,
              criticalRatePercent: 8,
              criticalDamagePercent: 145,
              isTargetBlocking: blocking,
              targetBlockReduction: prof.blockDamageReduction,
              isTargetInvulnerable: invuln,
            });

            if (dmgRes.ignoredReason === 'invulnerable_iframe') {
              spawnDamagePopup(playerPosRef.current.x, 2.2, playerPosRef.current.z, 'EVADE', {
                isBlocked: true,
              });
              setStatusFeed(`Dodged ${enemy.name}'s strike with i-frames!`);
            } else if (dmgRes.applied) {
              if (blocking) {
                const stamCheck = consumeStamina(
                  vitalsRef.current.stamina,
                  prof.blockHitStaminaCost,
                  curStats.staminaRegenDelaySec
                );
                vitalsRef.current.stamina = stamCheck.remainingStamina;
                vitalsRef.current.staminaDelay = stamCheck.regenDelayRemaining;
                playCombatSfx('block', mutedRef.current);
              }
              const hpRes = applyHealthDamage(
                vitalsRef.current.hp,
                curStats.maxHp,
                dmgRes.finalDamage,
                0 // Defense already computed in DamageCalculator
              );
              vitalsRef.current.hp = hpRes.currentHp;
              spawnDamagePopup(
                playerPosRef.current.x,
                2.2,
                playerPosRef.current.z,
                dmgRes.wasBlocked ? `BLOCKED -${dmgRes.finalDamage}` : `-${dmgRes.finalDamage}`,
                { isBlocked: dmgRes.wasBlocked }
              );

              if (hpRes.isDead) {
                blockHeldRef.current = false;
                comboRef.current = resetComboTracker();
                setComboTracker(comboRef.current);
                setStateSynced('Dead');
                setStatusFeed(`${specRef.current.name} defeated — click Respawn Arena to continue.`);
              } else if (!blocking) {
                comboRef.current = resetComboTracker();
                setComboTracker(comboRef.current);
                setStateSynced('TakingDamage');
                actionLockRef.current = 0.25;
              }
            }
          }
        }
      }

      // Age & prune floating damage popups
      if (damagePopupsRef.current.length > 0) {
        damagePopupsRef.current = damagePopupsRef.current
          .map((p) => ({ ...p, age: p.age + dt }))
          .filter((p) => p.age < 0.85);
      }

      // Throttle React HUD bar re-renders to ~15Hz for smooth Android-grade perf
      uiSyncAccRef.current += dt;
      if (uiSyncAccRef.current >= 0.066) {
        uiSyncAccRef.current = 0;
        setHp(Math.round(vitalsRef.current.hp));
        setMana(Math.round(vitalsRef.current.mana));
        setStamina(Math.round(vitalsRef.current.stamina));
        setUltimateEnergy(Math.round(vitalsRef.current.ultimateEnergy));
        setCooldowns({ ...cooldownsRef.current });
        setComboTracker({ ...comboRef.current });
        setEnemiesUi(enemiesRef.current.map((e) => ({ ...e })));
      }
    },
    [executeComboStep, setStateSynced, spawnDamagePopup]
  );

  // Virtual Joystick pointer handlers
  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const maxR = 38;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const nx = dist > 0.01 ? (dx / dist) * clampedDist : 0;
    const ny = dist > 0.01 ? (dy / dist) * clampedDist : 0;
    setJoyKnob({ x: nx, y: ny });
    // Screen right = +X, screen up (-ny) = +Z forward
    joyInputRef.current = { x: nx / maxR, z: -ny / maxR };
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    joyInputRef.current = { x: 0, z: 0 };
  };

  const lockedEnemy = enemiesUi.find((e) => e.id === lockedTargetId) ?? null;
  const ultReady =
    ultimateEnergy >= classSpec.ultimate.requiredEnergy && cooldowns.ultimate <= 0.01;
  const hudScaleClass =
    touchScale === 'compact' ? 'scale-90' : touchScale === 'large' ? 'scale-105' : 'scale-100';

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select RPG Class">
          {RPG_CHARACTER_CLASSES.map((cls) => {
            const active = cls.id === selectedRpgClassId;
            return (
              <button
                key={cls.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRpgClass(cls.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cls.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span>Lv.</span>
            <select
              aria-label="Hero Level"
              value={characterLevel}
              onChange={(e) => setCharacterLevel(Number(e.target.value))}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 tabular-nums"
            >
              {[1, 5, 10, 20, 40, 60].map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
          </label>

          <select
            aria-label="URP Quality Preset"
            value={graphicsQuality}
            onChange={(e) => setGraphicsQuality(e.target.value as GraphicsQualityPreset)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="Low">URP Low</option>
            <option value="Medium">URP Medium</option>
            <option value="High">URP High</option>
          </select>

          <select
            aria-label="Touch Control Scale"
            value={touchScale}
            onChange={(e) => setTouchScale(e.target.value as TouchScalePreset)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="compact">Touch: Compact</option>
            <option value="standard">Touch: Standard</option>
            <option value="large">Touch: Large</option>
          </select>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute Combat SFX' : 'Mute Combat SFX'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{muted ? 'Muted' : 'SFX On'}</span>
          </button>

          <button
            type="button"
            onClick={handleRespawnArena}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Respawn Arena</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D Combat Viewport + Android Landscape Touch HUD */}
      <div className="relative h-[540px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 select-none">
        <CombatArenaViewport
          classId={selectedRpgClassId}
          graphicsQuality={graphicsQuality}
          combatState={combatState}
          playerPosRef={playerPosRef}
          moveInputRef={moveInputRef}
          enemiesRef={enemiesRef}
          enemyTelegraphRef={enemyTelegraphRef}
          lockedTargetId={lockedTargetId}
          isBlocking={combatState === 'Blocking'}
          isInvulnerable={dodgeStateRef.current.iframeRemaining > 0}
          vfxEvent={vfxEvent}
          projectileEvent={projectileEvent}
          damagePopupsRef={damagePopupsRef}
          onProjectionUpdate={setProjection}
          onTickFrame={handleTickFrame}
        />

        {/* Ultimate Screen Flash */}
        {ultimateFlash && (
          <div
            className="pointer-events-none absolute inset-0 bg-amber-400/20 transition-opacity"
            aria-hidden="true"
          />
        )}

        {/* Projected 3D Target Lock Reticle + Floating Damage Numbers */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {projection.lockedTargetScreen?.visible && lockedEnemy && (
            <div
              style={{
                left: `${projection.lockedTargetScreen.xPct}%`,
                top: `${projection.lockedTargetScreen.yPct}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-full pb-2 text-center"
            >
              <div className="rounded bg-slate-950/90 px-2 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-400/50 whitespace-nowrap">
                {lockedEnemy.name} · {lockedEnemy.hp}/{lockedEnemy.maxHp}
              </div>
              <div className="mx-auto mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-900 border border-slate-700">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, (lockedEnemy.hp / lockedEnemy.maxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {projection.damagePopups.map((popup) =>
            popup.visible ? (
              <div
                key={popup.id}
                style={{
                  left: `${popup.xPct}%`,
                  top: `${popup.yPct}%`,
                  opacity: Math.max(0, 1 - popup.age / 0.85),
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 font-display font-bold tabular-nums drop-shadow ${
                  popup.isGuardBreak
                    ? 'text-base text-orange-300'
                    : popup.isCritical
                      ? 'text-xl text-amber-300'
                      : popup.isBlocked
                        ? 'text-xs text-sky-300'
                        : 'text-sm text-white'
                }`}
              >
                {popup.text}
              </div>
            ) : null
          )}
        </div>

        {/* Top-Left Player Vitals HUD */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 w-64 space-y-1.5 rounded-lg border border-slate-700/80 bg-slate-950/85 p-3 text-white">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-semibold">
              {classSpec.name} · Lv.{characterLevel}
            </span>
            <span className="font-mono text-[11px] text-sky-300">{combatState}</span>
          </div>

          <div className="space-y-1 text-[11px] tabular-nums">
            <div>
              <div className="flex justify-between text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3 w-3 text-rose-400" /> HP
                </span>
                <span>
                  {hp} / {stats.maxHp}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500"
                  style={{ width: `${Math.max(0, Math.min(100, (hp / stats.maxHp) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-sky-400" /> Mana
                </span>
                <span>
                  {mana} / {stats.maxMana}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-sky-500"
                  style={{ width: `${Math.max(0, Math.min(100, (mana / stats.maxMana) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3 w-3 text-amber-400" /> Stamina
                </span>
                <span>
                  {stamina} / {stats.maxStamina}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400"
                  style={{
                    width: `${Math.max(0, Math.min(100, (stamina / stats.maxStamina) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right Combo Counter & Live Combat Status */}
        <div className="pointer-events-none absolute top-3 right-3 z-10 max-w-xs space-y-2 text-right">
          {comboTracker.comboCount > 0 && (
            <div className="inline-block rounded-lg border border-amber-400/50 bg-slate-950/90 px-3 py-1.5 text-amber-300">
              <div className="font-display text-sm font-bold tabular-nums">
                {comboTracker.comboCount} HIT COMBO
              </div>
              <div className="text-[11px] text-slate-300">
                {combatProfile.comboSteps[comboTracker.currentStepIndex].name}
              </div>
            </div>
          )}
          <div className="rounded-lg border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-200">
            {statusFeed}
          </div>
        </div>

        {/* Bottom-Left Android Landscape Virtual Joystick */}
        <div
          className={`absolute bottom-4 left-4 z-10 flex flex-col items-center gap-1.5 origin-bottom-left ${hudScaleClass}`}
        >
          <div
            role="application"
            aria-label="Virtual Movement Joystick"
            onPointerDown={handleJoystickDown}
            onPointerMove={handleJoystickMove}
            onPointerUp={handleJoystickUp}
            onPointerCancel={handleJoystickUp}
            className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-slate-500/70 bg-slate-950/70"
          >
            <div
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
              className="h-11 w-11 rounded-full border border-sky-300/80 bg-sky-500/40"
            />
          </div>
          <span className="text-[10px] font-medium text-slate-300">Move (Drag or WASD)</span>
        </div>

        {/* Bottom-Right Android Multi-Touch Action Cluster */}
        <div
          className={`absolute right-4 bottom-4 z-10 flex flex-col items-end gap-2 origin-bottom-right ${hudScaleClass}`}
        >
          {/* Target Lock + Switch + Ultimate Row */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTargetLock}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap ${
                lockedTargetId
                  ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                  : 'border-slate-600 bg-slate-950/85 text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{lockedTargetId ? 'Locked' : 'Lock'}</span>
            </button>

            <button
              type="button"
              onClick={handleSwitchTarget}
              className="inline-flex h-10 items-center rounded-lg border border-slate-600 bg-slate-950/85 px-2.5 text-xs font-semibold text-slate-200 transition-transform active:scale-95 hover:bg-slate-900 whitespace-nowrap"
            >
              Switch [Q]
            </button>

            <button
              type="button"
              onClick={handleCastUltimate}
              className={`relative inline-flex h-11 items-center gap-1.5 overflow-hidden rounded-lg border px-3 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap ${
                ultReady
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-slate-600 bg-slate-950/85 text-slate-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>
                {cooldowns.ultimate > 0.05
                  ? `Ult ${cooldowns.ultimate.toFixed(1)}s`
                  : `Ult ${ultimateEnergy}%`}
              </span>
            </button>
          </div>

          {/* Skills 1-3 Row */}
          <div className="flex items-center gap-2">
            {classSpec.skills.map((skill, idx) => {
              const slot = idx as 0 | 1 | 2;
              const cd =
                slot === 0
                  ? cooldowns.skill1
                  : slot === 1
                    ? cooldowns.skill2
                    : cooldowns.skill3;
              const onCd = cd > 0.05;
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => handleCastSkill(slot)}
                  disabled={onCd}
                  className={`relative flex h-12 min-w-[82px] flex-col items-center justify-center rounded-lg border px-2 text-center transition-transform active:scale-95 ${
                    onCd
                      ? 'border-slate-700 bg-slate-900/90 text-slate-400'
                      : 'border-sky-500/60 bg-slate-950/90 text-white hover:border-sky-400'
                  }`}
                >
                  <span className="text-[11px] font-semibold leading-tight truncate max-w-[74px]">
                    {skill.name}
                  </span>
                  <span className="text-[10px] text-sky-300 tabular-nums">
                    {onCd ? `${cd.toFixed(1)}s` : `${skill.manaCost} MP`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Combat Cluster: Block, Dodge, Heavy, Basic Attack */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => handleSetBlock(true)}
              onPointerUp={() => handleSetBlock(false)}
              onPointerLeave={() => handleSetBlock(false)}
              className={`flex h-12 w-16 flex-col items-center justify-center rounded-lg border text-[11px] font-semibold transition-transform active:scale-95 ${
                combatState === 'Blocking'
                  ? 'border-sky-300 bg-sky-600 text-white'
                  : 'border-slate-600 bg-slate-950/90 text-slate-200'
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>Block</span>
            </button>

            <button
              type="button"
              onClick={handleDodge}
              className="flex h-12 w-16 flex-col items-center justify-center rounded-lg border border-slate-600 bg-slate-950/90 text-[11px] font-semibold text-slate-100 transition-transform active:scale-95 tabular-nums"
            >
              <Wind className="h-4 w-4 text-emerald-400" />
              <span>{cooldowns.dodge > 0.05 ? `${cooldowns.dodge.toFixed(1)}s` : 'Dodge'}</span>
            </button>

            <button
              type="button"
              onClick={handleHeavyAttack}
              className="flex h-13 w-20 flex-col items-center justify-center rounded-lg border border-orange-500/70 bg-slate-950/90 text-[11px] font-semibold text-orange-200 transition-transform active:scale-95 tabular-nums"
            >
              <Swords className="h-4 w-4 text-orange-400" />
              <span>
                {cooldowns.heavyAttack > 0.05
                  ? `${cooldowns.heavyAttack.toFixed(1)}s`
                  : 'Heavy'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBasicAttack}
              className="flex h-16 w-20 flex-col items-center justify-center rounded-xl border-2 border-rose-400 bg-rose-600 text-xs font-bold text-white transition-transform active:scale-95 hover:bg-rose-500"
            >
              <Swords className="h-5 w-5" />
              <span>Attack</span>
            </button>
          </div>
        </div>
      </div>

      {/* Combat Architecture Inspector */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setInspectorTab('combos')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inspectorTab === 'combos'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Class Combat & Combo Profile
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('damage_log')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inspectorTab === 'damage_log'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Damage & Crit Log ({combatLog.length})
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('scripts')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inspectorTab === 'scripts'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unity Stage 6 C# Scripts ({STAGE6_SCRIPT_LINKS.length})
            </button>
          </div>

          <span className="text-xs text-slate-500">
            Keyboard: WASD Move · J Attack · K Heavy · Space Dodge · L Block · Tab/Q Lock · 1-3 Skills · R Ult
          </span>
        </div>

        <div className="p-5">
          {inspectorTab === 'combos' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  {classSpec.name} 3-Step Combo Chain
                </h2>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {combatProfile.comboSteps.map((step) => (
                    <div
                      key={step.stepIndex}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {step.stepIndex + 1}. {step.name}
                        </span>
                        <span className="ml-2 text-slate-500">
                          Trigger: {step.animatorTrigger}
                          {step.isFinisher ? ' · Finisher' : ''}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {step.damageMultiplier.toFixed(2)}× DMG · {step.durationSec}s
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Defense, Dodge & Critical Tuning
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Block Mitigation</div>
                    <div className="mt-1 font-display text-base font-bold text-slate-900">
                      {Math.round(combatProfile.blockDamageReduction * 100)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Dodge Distance / I-Frames</div>
                    <div className="mt-1 font-display text-base font-bold text-slate-900">
                      {combatProfile.dodgeDistanceMeters}m · {Math.round(combatProfile.dodgeInvulnerableSec * 1000)}ms
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Critical Rate / Damage</div>
                    <div className="mt-1 font-display text-base font-bold text-slate-900">
                      {stats.criticalRate}% · {stats.criticalDamage}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-500">Heavy ({combatProfile.heavyAttackName})</div>
                    <div className="mt-1 font-display text-base font-bold text-slate-900">
                      {combatProfile.heavyDamageMultiplier}× · Guard Break
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {inspectorTab === 'damage_log' && (
            <div>
              {combatLog.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Strike any enemy in the 3D Arena above to inspect centralized DamageCalculator & CriticalHit outputs.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Attacker</th>
                        <th className="py-2 pr-4 font-medium">Target</th>
                        <th className="py-2 pr-4 font-medium">Damage Type</th>
                        <th className="py-2 pr-4 font-medium">Final Damage</th>
                        <th className="py-2 font-medium">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {combatLog.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-4 font-medium text-slate-900">{row.source}</td>
                          <td className="py-2 pr-4 text-slate-700">{row.target}</td>
                          <td className="py-2 pr-4 font-mono text-slate-700">{row.damageType}</td>
                          <td className="py-2 pr-4 font-mono font-semibold text-slate-900">
                            {row.amount}
                          </td>
                          <td className="py-2 text-slate-500">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {inspectorTab === 'scripts' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {STAGE6_SCRIPT_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onInspectScript(item.path)}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50/60"
                >
                  <span className="truncate font-mono">{item.label}</span>
                  <span className="ml-2 shrink-0 text-blue-700">Inspect</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Flame,
  Heart,
  Lock,
  Package,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Unlock,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  applyBackendExpGrant,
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
  computeDodgeVector,
  createInitialCooldowns,
  getClassCombatProfile,
  isHitWithinAttackCone,
  tickCooldowns,
  transitionCombatState,
} from '../../utils/combatSystemLogic';
import {
  applyDamageToMonster,
  createEncounterWave,
  DroppedLootItem,
  EncounterPresetId,
  getMonsterArchetype,
  MonsterRuntimeEntity,
  rollMonsterLoot,
  stepMonsterAI,
} from '../../utils/monsterBossLogic';
import { GraphicsQualityPreset } from '../../utils/unitySimulatorLogic';
import { playCombatSfx } from '../combatSystem/combatAudio';
import { ARENA_PILLARS, ARENA_RADIUS } from '../combatSystem/CombatArenaViewport';
import {
  MonsterArenaViewport,
  MonsterDamagePopup,
  MonsterViewportProjection,
  MonsterViewportVfxEvent,
} from './MonsterArenaViewport';

interface MonsterBossWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onSelectRpgClass: (classId: RpgClassId) => Promise<void> | void;
  onInspectScript: (scriptPath: string) => void;
}

type InspectorTab = 'ai_telemetry' | 'loot_drops' | 'scripts';

const ENCOUNTER_PRESETS: Array<{ id: EncounterPresetId; label: string }> = [
  { id: 'corridor_patrol', label: 'Corridor Patrol Wave' },
  { id: 'elite_warden', label: 'Elite Warden Encounter' },
  { id: 'miniboss_gatekeeper', label: 'Mini Boss: Gatekeeper' },
  { id: 'finalboss_sovereign', label: 'Final Boss: Malakor' },
];

const STAGE7_SCRIPT_LINKS = [
  { path: 'Assets/Scripts/MonsterSystem/Core/MonsterManager.cs', label: 'MonsterManager.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Core/MonsterController.cs', label: 'MonsterController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Core/MonsterStateMachine.cs', label: 'MonsterStateMachine.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Spawn/MonsterSpawnManager.cs', label: 'MonsterSpawnManager.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Spawn/MonsterSpawnPoint.cs', label: 'MonsterSpawnPoint.cs' },
  { path: 'Assets/Scripts/MonsterSystem/AI/MonsterPatrolAI.cs', label: 'MonsterPatrolAI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/AI/MonsterChaseAI.cs', label: 'MonsterChaseAI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/AI/MonsterDetection.cs', label: 'MonsterDetection.cs' },
  { path: 'Assets/Scripts/MonsterSystem/AI/MonsterAttackAI.cs', label: 'MonsterAttackAI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/AI/MonsterDefenseAI.cs', label: 'MonsterDefenseAI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Stats/MonsterHealthSystem.cs', label: 'MonsterHealthSystem.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Stats/MonsterStats.cs', label: 'MonsterStats.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Combat/MonsterCombatController.cs', label: 'MonsterCombatController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Combat/MonsterDamageReceiver.cs', label: 'MonsterDamageReceiver.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Loot/MonsterLootManager.cs', label: 'MonsterLootManager.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Loot/MonsterLootTable.cs', label: 'MonsterLootTable.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Elite/EliteMonsterController.cs', label: 'EliteMonsterController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Boss/BossController.cs', label: 'BossController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Boss/MiniBossController.cs', label: 'MiniBossController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Boss/FinalBossController.cs', label: 'FinalBossController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Boss/BossPhaseManager.cs', label: 'BossPhaseManager.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Boss/BossAttackPattern.cs', label: 'BossAttackPattern.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Animation/MonsterAnimationController.cs', label: 'MonsterAnimationController.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Data/MonsterData.cs', label: 'MonsterData.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Data/MonsterAIData.cs', label: 'MonsterAIData.cs' },
  { path: 'Assets/Scripts/MonsterSystem/Data/BossPhaseData.cs', label: 'BossPhaseData.cs' },
  { path: 'Assets/Scripts/MonsterSystem/UI/MonsterHealthUI.cs', label: 'MonsterHealthUI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/UI/BossHealthUI.cs', label: 'BossHealthUI.cs' },
  { path: 'Assets/Scripts/MonsterSystem/UI/BossWarningUI.cs', label: 'BossWarningUI.cs' },
  { path: 'MonsterSystemDocumentation.md', label: 'MonsterSystemDocumentation.md' },
  { path: 'BossSystemDocumentation.md', label: 'BossSystemDocumentation.md' },
  { path: 'MonsterLootDocumentation.md', label: 'MonsterLootDocumentation.md' },
];

export function MonsterBossWorkspace({
  selectedRpgClassId,
  onSelectRpgClass,
  onInspectScript,
}: MonsterBossWorkspaceProps) {
  const [encounterPreset, setEncounterPreset] = useState<EncounterPresetId>('finalboss_sovereign');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityPreset>('High');
  const [characterLevel, setCharacterLevel] = useState(12);
  const [characterExp, setCharacterExp] = useState(0);
  const [goldEarned, setGoldEarned] = useState(0);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('ai_telemetry');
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

  // Initial encounter wave
  const initialWave = useMemo(() => createEncounterWave('finalboss_sovereign'), []);
  const [combatState, setCombatState] = useState<CombatState>('Idle');
  const [hp, setHp] = useState(stats.maxHp);
  const [mana, setMana] = useState(stats.maxMana);
  const [stamina, setStamina] = useState(stats.maxStamina);
  const [ultimateEnergy, setUltimateEnergy] = useState(60);
  const [cooldowns, setCooldowns] = useState<CombatCooldowns>(() => createInitialCooldowns());

  const [monstersUi, setMonstersUi] = useState<MonsterRuntimeEntity[]>(initialWave.monsters);
  const [lootDropsUi, setLootDropsUi] = useState<DroppedLootItem[]>([]);
  const [bossLocked, setBossLocked] = useState(initialWave.bossLocked);
  const [warningBanner, setWarningBanner] = useState<string | null>(initialWave.bannerText);
  const [projection, setProjection] = useState<MonsterViewportProjection>({
    monsterLabels: [],
    damagePopups: [],
  });
  const [vfxEvent, setVfxEvent] = useState<MonsterViewportVfxEvent | null>(null);

  // Simulation Refs
  const playerPosRef = useRef({ x: 0, z: -4.2, yaw: 0 });
  const moveInputRef = useRef({ x: 0, z: 0 });
  const keyInputRef = useRef({ up: false, down: false, left: false, right: false });
  const joyInputRef = useRef({ x: 0, z: 0 });
  const monstersRef = useRef<MonsterRuntimeEntity[]>(initialWave.monsters);
  const lootDropsRef = useRef<DroppedLootItem[]>([]);
  const damagePopupsRef = useRef<MonsterDamagePopup[]>([]);

  const stateRef = useRef<CombatState>('Idle');
  const vitalsRef = useRef({
    hp: stats.maxHp,
    mana: stats.maxMana,
    stamina: stats.maxStamina,
    staminaDelay: 0,
    ultimateEnergy: 60,
  });
  const cooldownsRef = useRef<CombatCooldowns>(createInitialCooldowns());
  const dodgeStateRef = useRef({ remaining: 0, iframeRemaining: 0, dirX: 0, dirZ: 1, speed: 0 });
  const actionLockRef = useRef(0);
  const blockHeldRef = useRef(false);
  const processedHitsRef = useRef<Set<string>>(new Set());
  const tokenCounterRef = useRef(1);
  const uiSyncAccRef = useRef(0);
  const levelRef = useRef(characterLevel);
  levelRef.current = characterLevel;
  const expRef = useRef(characterExp);
  expRef.current = characterExp;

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

  const showWarningTimed = useCallback((msg: string) => {
    setWarningBanner(msg);
  }, []);

  const emitVfx = useCallback(
    (
      x: number,
      y: number,
      z: number,
      colorHex: string,
      kind: MonsterViewportVfxEvent['kind'],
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

  const loadEncounter = useCallback(
    (presetId: EncounterPresetId) => {
      setEncounterPreset(presetId);
      const wave = createEncounterWave(presetId);
      monstersRef.current = wave.monsters;
      lootDropsRef.current = [];
      setMonstersUi(wave.monsters);
      setLootDropsUi([]);
      setBossLocked(wave.bossLocked);
      showWarningTimed(wave.bannerText);

      playerPosRef.current = { x: 0, z: -4.2, yaw: 0 };
      vitalsRef.current = {
        hp: statsRef.current.maxHp,
        mana: statsRef.current.maxMana,
        stamina: statsRef.current.maxStamina,
        staminaDelay: 0,
        ultimateEnergy: 60,
      };
      setHp(statsRef.current.maxHp);
      setMana(statsRef.current.maxMana);
      setStamina(statsRef.current.maxStamina);
      setUltimateEnergy(60);
      cooldownsRef.current = createInitialCooldowns();
      setCooldowns(cooldownsRef.current);
      setStateSynced('Idle');
    },
    [setStateSynced, showWarningTimed]
  );

  // Keep player vitals scaled when switching RPG class or leveling up
  useEffect(() => {
    vitalsRef.current.hp = Math.min(vitalsRef.current.hp, stats.maxHp);
    vitalsRef.current.mana = Math.min(vitalsRef.current.mana, stats.maxMana);
    vitalsRef.current.stamina = Math.min(vitalsRef.current.stamina, stats.maxStamina);
    setHp(Math.round(vitalsRef.current.hp));
    setMana(Math.round(vitalsRef.current.mana));
    setStamina(Math.round(vitalsRef.current.stamina));
  }, [stats.maxHp, stats.maxMana, stats.maxStamina]);

  const faceNearestAliveMonster = useCallback(() => {
    const p = playerPosRef.current;
    let bestDist = Infinity;
    let best: MonsterRuntimeEntity | null = null;
    for (const m of monstersRef.current) {
      if (m.hp <= 0 || m.aiState === 'Dead') continue;
      const d = Math.hypot(m.x - p.x, m.z - p.z);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    if (best) {
      p.yaw = Math.atan2(best.x - p.x, best.z - p.z);
    }
  }, []);

  const hitMonstersInRange = useCallback(
    (opts: {
      baseDamage: number;
      damageMultiplier: number;
      usesMagic: boolean;
      range: number;
      arcDeg: number;
      isGuardBreak?: boolean;
      knockbackForce: number;
      vfxColor: string;
      vfxKind: MonsterViewportVfxEvent['kind'];
      shake?: number;
    }): number => {
      const p = playerPosRef.current;
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      const curStats = statsRef.current;
      const eventPrefix = `p_hit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      let hits = 0;

      const updatedList = monstersRef.current.map((mon) => {
        if (mon.hp <= 0 || mon.aiState === 'Dead') return mon;
        if (!isHitWithinAttackCone(p.x, p.z, fx, fz, mon.x, mon.z, opts.range, opts.arcDeg)) {
          return mon;
        }

        const res = applyDamageToMonster(mon, {
          hitEventId: `${eventPrefix}_${mon.instanceId}`,
          baseDamage: opts.baseDamage,
          physicalAttack: curStats.physicalAttack,
          magicAttack: curStats.magicAttack,
          damageMultiplier: opts.damageMultiplier,
          usesMagic: opts.usesMagic,
          criticalRatePercent: curStats.criticalRate,
          criticalDamagePercent: curStats.criticalDamage,
          isGuardBreak: opts.isGuardBreak,
          knockbackForce: opts.knockbackForce,
          attackerX: p.x,
          attackerZ: p.z,
          arenaRadius: ARENA_RADIUS,
          arenaObstacles: ARENA_PILLARS,
          processedHitIds: processedHitsRef.current,
        });

        if (res.damageResult.ignoredReason === 'invulnerable_iframe') {
          spawnDamagePopup(mon.x, 2.5, mon.z, 'INVULNERABLE', { isBlocked: true });
          return res.monster;
        }

        if (!res.damageResult.applied) return res.monster;

        hits++;
        vitalsRef.current.ultimateEnergy = Math.min(
          specRef.current.ultimate.requiredEnergy,
          vitalsRef.current.ultimateEnergy + (res.damageResult.isCritical ? 14 : 9)
        );

        emitVfx(
          res.monster.x,
          1.2,
          res.monster.z,
          res.damageResult.isCritical ? '#fbbf24' : opts.vfxColor,
          res.damageResult.isCritical ? 'ultimate' : opts.vfxKind,
          opts.shake ?? (res.damageResult.isCritical ? 0.14 : 0.06)
        );
        spawnDamagePopup(
          res.monster.x,
          2.2,
          res.monster.z,
          res.damageResult.guardBroken
            ? `BREAK ${res.damageResult.finalDamage}!`
            : res.damageResult.isCritical
              ? `${res.damageResult.finalDamage}!`
              : `${res.damageResult.finalDamage}`,
          {
            isCritical: res.damageResult.isCritical,
            isBlocked: res.damageResult.wasBlocked,
            isGuardBreak: res.damageResult.guardBroken,
          }
        );

        if (res.phaseAnnouncement) {
          showWarningTimed(res.phaseAnnouncement);
          emitVfx(res.monster.x, 1.4, res.monster.z, '#a855f7', 'ultimate', 0.22);
        }

        let finalMon = res.monster;
        if (res.justDied) {
          const lootRes = rollMonsterLoot(finalMon);
          finalMon = lootRes.monster;
          if (lootRes.drops.length > 0) {
            lootDropsRef.current = [...lootDropsRef.current, ...lootRes.drops];
            setLootDropsUi(lootDropsRef.current);
          }

          if (finalMon.tier === 'MiniBoss' || finalMon.tier === 'FinalBoss') {
            setBossLocked(false);
            showWarningTimed(
              finalMon.tier === 'FinalBoss'
                ? 'VICTORY — Final Boss Defeated! Dungeon Cleared & Boss Gate Unlocked!'
                : 'Mini Boss Defeated — Boss Gate Unlocked!'
            );
          }
        }

        return finalMon;
      });

      monstersRef.current = updatedList;
      setMonstersUi(updatedList);
      return hits;
    },
    [emitVfx, showWarningTimed, spawnDamagePopup]
  );

  const handleBasicAttack = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const prof = profileRef.current;
    const trans = transitionCombatState(stateRef.current, 'Attacking', prof.dodgeCanCancelAttack);
    if (!trans.allowed) return;

    faceNearestAliveMonster();
    setStateSynced('Attacking');
    actionLockRef.current = 0.34;
    playCombatSfx('sword_swing', mutedRef.current);

    hitMonstersInRange({
      baseDamage: 56,
      damageMultiplier: 1.12,
      usesMagic: prof.basicAttackUsesMagic,
      range: prof.basicAttackRange + 0.6,
      arcDeg: prof.basicAttackArcDeg,
      knockbackForce: 1.4,
      vfxColor: specRef.current.accentHex,
      vfxKind: 'skill',
      shake: 0.06,
    });
  }, [faceNearestAliveMonster, hitMonstersInRange, setStateSynced]);

  const handleHeavyAttack = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const prof = profileRef.current;
    if (cooldownsRef.current.heavyAttack > 0.01) return;
    if (vitalsRef.current.stamina < prof.heavyStaminaCost) {
      showWarningTimed(`Need ${prof.heavyStaminaCost} Stamina for Heavy Attack.`);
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

    faceNearestAliveMonster();
    setStateSynced('HeavyAttacking');
    actionLockRef.current = 0.52;
    playCombatSfx('heavy_impact', mutedRef.current);

    hitMonstersInRange({
      baseDamage: 88,
      damageMultiplier: prof.heavyDamageMultiplier,
      usesMagic: prof.basicAttackUsesMagic,
      range: prof.basicAttackRange + 1.5,
      arcDeg: 160,
      isGuardBreak: true,
      knockbackForce: prof.heavyKnockbackForce,
      vfxColor: '#f97316',
      vfxKind: 'levelup',
      shake: 0.2,
    });
  }, [faceNearestAliveMonster, hitMonstersInRange, setStateSynced, showWarningTimed]);

  const handleDodge = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const prof = profileRef.current;
    if (cooldownsRef.current.dodge > 0.01 || vitalsRef.current.stamina < prof.dodgeStaminaCost) return;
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
  }, [setStateSynced]);

  const handleSetBlock = useCallback(
    (held: boolean) => {
      if (stateRef.current === 'Dead') return;
      blockHeldRef.current = held;
      if (held) {
        if (vitalsRef.current.stamina < profileRef.current.blockHitStaminaCost) {
          blockHeldRef.current = false;
          return;
        }
        if (transitionCombatState(stateRef.current, 'Blocking', true).allowed) {
          setStateSynced('Blocking');
          playCombatSfx('block', mutedRef.current);
        }
      } else if (stateRef.current === 'Blocking') {
        setStateSynced('Idle');
      }
    },
    [setStateSynced]
  );

  const handleCastSkill = useCallback(
    (slotIdx: 0 | 1 | 2) => {
      if (stateRef.current === 'Dead') return;
      const skill = specRef.current.skills[slotIdx];
      const cdKey = slotIdx === 0 ? 'skill1' : slotIdx === 1 ? 'skill2' : 'skill3';
      const check = canActivateSkill(
        skill,
        levelRef.current,
        cooldownsRef.current[cdKey],
        vitalsRef.current.mana,
        vitalsRef.current.stamina
      );
      if (!check.ok) {
        showWarningTimed(`${skill.name}: ${check.reason}`);
        return;
      }

      if (!transitionCombatState(stateRef.current, 'CastingSkill', true).allowed) return;
      vitalsRef.current.mana = consumeMana(vitalsRef.current.mana, skill.manaCost).remainingMana;
      cooldownsRef.current = { ...cooldownsRef.current, [cdKey]: skill.cooldownSeconds };
      setCooldowns(cooldownsRef.current);

      faceNearestAliveMonster();
      setStateSynced('CastingSkill');
      actionLockRef.current = 0.5;
      playCombatSfx('skill', mutedRef.current);

      hitMonstersInRange({
        baseDamage: skill.baseDamage + 40,
        damageMultiplier: skill.scalingMultiplier,
        usesMagic: skill.usesMagic,
        range: skill.rangeMeters + 1.8,
        arcDeg: 180,
        isGuardBreak: skill.id === 'warrior_shield_break',
        knockbackForce: 2.8,
        vfxColor: skill.vfxColorHex,
        vfxKind: 'skill',
        shake: 0.14,
      });
    },
    [faceNearestAliveMonster, hitMonstersInRange, setStateSynced, showWarningTimed]
  );

  const handleCastUltimate = useCallback(() => {
    if (stateRef.current === 'Dead') return;
    const ult = specRef.current.ultimate;
    const check = canActivateUltimate(
      vitalsRef.current.ultimateEnergy,
      ult.requiredEnergy,
      cooldownsRef.current.ultimate
    );
    if (!check.ok) return;
    if (!transitionCombatState(stateRef.current, 'CastingUltimate', false).allowed) return;

    vitalsRef.current.ultimateEnergy = 0;
    cooldownsRef.current = { ...cooldownsRef.current, ultimate: ult.cooldownSeconds };
    setCooldowns(cooldownsRef.current);
    setUltimateEnergy(0);

    setStateSynced('CastingUltimate');
    actionLockRef.current = 0.85;
    playCombatSfx('ultimate', mutedRef.current);
    emitVfx(playerPosRef.current.x, 1.0, playerPosRef.current.z, ult.vfxColorHex, 'ultimate', 0.28);

    hitMonstersInRange({
      baseDamage: ult.baseDamage + 95,
      damageMultiplier: ult.scalingMultiplier,
      usesMagic: ult.usesMagic,
      range: ult.effectRadius + 2.2,
      arcDeg: 360,
      isGuardBreak: true,
      knockbackForce: 4.5,
      vfxColor: ult.vfxColorHex,
      vfxKind: 'ultimate',
      shake: 0.26,
    });
  }, [emitVfx, hitMonstersInRange, setStateSynced]);

  const handleCollectLoot = useCallback(() => {
    let pickedCount = 0;
    let totalGold = 0;
    let totalExp = 0;

    const next = lootDropsRef.current.map((drop) => {
      if (drop.pickedUp) return drop;
      pickedCount++;
      totalGold += drop.gold;
      totalExp += drop.exp;
      emitVfx(drop.x, 0.6, drop.z, '#fbbf24', 'levelup', 0);
      return { ...drop, pickedUp: true };
    });

    if (pickedCount > 0) {
      lootDropsRef.current = next;
      setLootDropsUi(next);
      setGoldEarned((g) => g + totalGold);
      if (totalExp > 0) {
        const expRes = applyBackendExpGrant(levelRef.current, expRef.current, expRef.current, totalExp);
        levelRef.current = expRes.level;
        expRef.current = expRes.exp;
        setCharacterLevel(expRes.level);
        setCharacterExp(expRes.exp);
      }
      playCombatSfx('hit_crit', mutedRef.current);
      showWarningTimed(`Collected ${pickedCount} drop(s): +${totalGold} Gold, +${totalExp} Character EXP.`);
    }
  }, [emitVfx, showWarningTimed]);

  // Keyboard shortcuts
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
      else if (k === '1') handleCastSkill(0);
      else if (k === '2') handleCastSkill(1);
      else if (k === '3') handleCastSkill(2);
      else if (k === 'r') handleCastUltimate();
      else if (k === 'e') handleCollectLoot();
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
    handleCollectLoot,
    handleDodge,
    handleHeavyAttack,
    handleSetBlock,
  ]);

  // 60Hz Simulation Loop
  const handleTickFrame = useCallback(
    (dt: number) => {
      const curStats = statsRef.current;
      const prof = profileRef.current;

      const kx = (keyInputRef.current.right ? 1 : 0) - (keyInputRef.current.left ? 1 : 0);
      const kz = (keyInputRef.current.up ? 1 : 0) - (keyInputRef.current.down ? 1 : 0);
      const mx = Math.abs(joyInputRef.current.x) > 0.05 ? joyInputRef.current.x : kx;
      const mz = Math.abs(joyInputRef.current.z) > 0.05 ? joyInputRef.current.z : kz;
      const mag = Math.hypot(mx, mz);
      moveInputRef.current = mag > 1 ? { x: mx / mag, z: mz / mag } : { x: mx, z: mz };

      cooldownsRef.current = tickCooldowns(cooldownsRef.current, dt);

      if (stateRef.current === 'Dodging') {
        const d = dodgeStateRef.current;
        d.remaining -= dt;
        d.iframeRemaining = Math.max(0, d.iframeRemaining - dt);
        const step = d.speed * dt;
        const clamped = clampPositionToArena(
          playerPosRef.current.x + d.dirX * step,
          playerPosRef.current.z + d.dirZ * step,
          ARENA_RADIUS,
          ARENA_PILLARS
        );
        playerPosRef.current.x = clamped.x;
        playerPosRef.current.z = clamped.z;
        if (d.remaining <= 0) {
          setStateSynced(blockHeldRef.current ? 'Blocking' : 'Idle');
        }
      } else if (actionLockRef.current > 0) {
        actionLockRef.current -= dt;
        if (actionLockRef.current <= 0 && stateRef.current !== 'Dead') {
          setStateSynced(blockHeldRef.current ? 'Blocking' : 'Idle');
        }
      } else if (stateRef.current === 'Blocking') {
        const stamRes = consumeStamina(
          vitalsRef.current.stamina,
          prof.blockStaminaDrainPerSec * dt,
          curStats.staminaRegenDelaySec
        );
        if (!stamRes.success) {
          blockHeldRef.current = false;
          setStateSynced('Stunned');
          actionLockRef.current = 0.8;
        } else {
          vitalsRef.current.stamina = stamRes.remainingStamina;
          vitalsRef.current.staminaDelay = stamRes.regenDelayRemaining;
        }
      } else if (stateRef.current === 'Idle' || stateRef.current === 'Moving') {
        if (mag > 0.08) {
          const speed = curStats.movementSpeed * dt;
          const clamped = clampPositionToArena(
            playerPosRef.current.x + moveInputRef.current.x * speed,
            playerPosRef.current.z + moveInputRef.current.z * speed,
            ARENA_RADIUS,
            ARENA_PILLARS
          );
          playerPosRef.current.x = clamped.x;
          playerPosRef.current.z = clamped.z;
          playerPosRef.current.yaw = Math.atan2(moveInputRef.current.x, moveInputRef.current.z);
          if (stateRef.current !== 'Moving') setStateSynced('Moving');
        } else if (stateRef.current !== 'Idle') {
          setStateSynced('Idle');
        }
      }

      if (stateRef.current !== 'Dead') {
        vitalsRef.current.hp = stepHealthRegen(vitalsRef.current.hp, curStats.maxHp, curStats.hpRegenPerSec, dt);
        vitalsRef.current.mana = stepManaRegen(vitalsRef.current.mana, curStats.maxMana, curStats.manaRegenPerSec, dt);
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

      // Auto-pickup loot within 1.5m of player
      let autoCollected = false;
      for (const drop of lootDropsRef.current) {
        if (!drop.pickedUp && Math.hypot(drop.x - playerPosRef.current.x, drop.z - playerPosRef.current.z) <= 1.5) {
          drop.pickedUp = true;
          autoCollected = true;
          setGoldEarned((g) => g + drop.gold);
          if (drop.exp > 0) {
            const expRes = applyBackendExpGrant(levelRef.current, expRef.current, expRef.current, drop.exp);
            levelRef.current = expRes.level;
            expRef.current = expRes.exp;
            setCharacterLevel(expRes.level);
            setCharacterExp(expRes.exp);
          }
          emitVfx(drop.x, 0.5, drop.z, '#fbbf24', 'levelup', 0);
        }
      }
      if (autoCollected) {
        setLootDropsUi([...lootDropsRef.current]);
      }

      // Tick all Monster & Boss AI State Machines
      const playerAlive = stateRef.current !== 'Dead';
      const nextMonsters: MonsterRuntimeEntity[] = [];

      for (const mon of monstersRef.current) {
        const outcome = stepMonsterAI(
          mon,
          dt,
          playerPosRef.current.x,
          playerPosRef.current.z,
          playerAlive,
          ARENA_RADIUS,
          ARENA_PILLARS
        );
        nextMonsters.push(outcome.monster);

        if (outcome.attackTriggered && playerAlive) {
          const atk = outcome.attackTriggered;
          const pDist = Math.hypot(
            playerPosRef.current.x - atk.originX,
            playerPosRef.current.z - atk.originZ
          );
          if (pDist <= atk.range + 0.65) {
            const dmgRes = calculateCombatDamage({
              hitEventId: `mon_${mon.instanceId}_${Date.now()}`,
              baseDamage: atk.baseDamage,
              physicalAttack: atk.attackPower,
              magicAttack: atk.attackPower,
              targetDefense: curStats.defense,
              damageMultiplier: 1.0,
              usesMagic: atk.usesMagic,
              criticalRatePercent: 8,
              criticalDamagePercent: 145,
              isTargetBlocking: stateRef.current === 'Blocking',
              targetBlockReduction: prof.blockDamageReduction,
              isGuardBreak: atk.isGuardBreak,
              isTargetInvulnerable: dodgeStateRef.current.iframeRemaining > 0,
            });

            if (dmgRes.ignoredReason === 'invulnerable_iframe') {
              spawnDamagePopup(playerPosRef.current.x, 2.2, playerPosRef.current.z, 'EVADE', {
                isBlocked: true,
              });
            } else if (dmgRes.applied) {
              const hpRes = applyHealthDamage(
                vitalsRef.current.hp,
                curStats.maxHp,
                dmgRes.finalDamage,
                0
              );
              vitalsRef.current.hp = hpRes.currentHp;
              emitVfx(
                playerPosRef.current.x,
                1.0,
                playerPosRef.current.z,
                atk.attackKind === 'Ultimate' ? '#a855f7' : '#ef4444',
                atk.attackKind === 'Ultimate' ? 'ultimate' : 'skill',
                atk.attackKind === 'Ultimate' ? 0.2 : 0.08
              );
              spawnDamagePopup(
                playerPosRef.current.x,
                2.2,
                playerPosRef.current.z,
                dmgRes.guardBroken
                  ? `GUARD BREAK -${dmgRes.finalDamage}`
                  : dmgRes.wasBlocked
                    ? `BLOCKED -${dmgRes.finalDamage}`
                    : `-${dmgRes.finalDamage}`,
                { isBlocked: dmgRes.wasBlocked, isGuardBreak: dmgRes.guardBroken }
              );

              if (hpRes.isDead) {
                blockHeldRef.current = false;
                setStateSynced('Dead');
                showWarningTimed('Defeated by Dungeon Monster — click Reset Encounter to respawn.');
              } else if (dmgRes.guardBroken) {
                blockHeldRef.current = false;
                setStateSynced('Stunned');
                actionLockRef.current = 0.75;
              }
            }
          }
        }
      }
      monstersRef.current = nextMonsters;

      if (damagePopupsRef.current.length > 0) {
        damagePopupsRef.current = damagePopupsRef.current
          .map((p) => ({ ...p, age: p.age + dt }))
          .filter((p) => p.age < 0.85);
      }

      uiSyncAccRef.current += dt;
      if (uiSyncAccRef.current >= 0.066) {
        uiSyncAccRef.current = 0;
        setHp(Math.round(vitalsRef.current.hp));
        setMana(Math.round(vitalsRef.current.mana));
        setStamina(Math.round(vitalsRef.current.stamina));
        setUltimateEnergy(Math.round(vitalsRef.current.ultimateEnergy));
        setCooldowns({ ...cooldownsRef.current });
        setMonstersUi([...nextMonsters]);
      }
    },
    [emitVfx, setStateSynced, showWarningTimed, spawnDamagePopup]
  );

  // Virtual Joystick handlers
  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const maxR = 36;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const nx = dist > 0.01 ? (dx / dist) * clampedDist : 0;
    const ny = dist > 0.01 ? (dy / dist) * clampedDist : 0;
    setJoyKnob({ x: nx, y: ny });
    joyInputRef.current = { x: nx / maxR, z: -ny / maxR };
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    updateJoystickFromPointer(e.clientX, e.clientY);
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

  const activeBoss =
    monstersUi.find((m) => (m.tier === 'MiniBoss' || m.tier === 'FinalBoss') && m.hp > 0) ?? null;
  const uncollectedLootCount = lootDropsUi.filter((d) => !d.pickedUp).length;
  const ultReady =
    ultimateEnergy >= classSpec.ultimate.requiredEnergy && cooldowns.ultimate <= 0.01;

  return (
    <div className="space-y-6">
      {/* Encounter & Hero Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Encounter Preset">
          {ENCOUNTER_PRESETS.map((preset) => {
            const active = preset.id === encounterPreset;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => loadEncounter(preset.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Hero Class"
            value={selectedRpgClassId}
            onChange={(e) => onSelectRpgClass(e.target.value as RpgClassId)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
          >
            {RPG_CHARACTER_CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                Hero: {c.name}
              </option>
            ))}
          </select>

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

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{muted ? 'Muted' : 'SFX On'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadEncounter(encounterPreset)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Encounter</span>
          </button>
        </div>
      </div>

      {/* 3D Monster & Boss AI Arena Viewport */}
      <div className="relative h-[560px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 select-none">
        <MonsterArenaViewport
          classId={selectedRpgClassId}
          graphicsQuality={graphicsQuality}
          combatState={combatState}
          playerPosRef={playerPosRef}
          moveInputRef={moveInputRef}
          monstersRef={monstersRef}
          lootDropsRef={lootDropsRef}
          bossLocked={bossLocked}
          isBlocking={combatState === 'Blocking'}
          isInvulnerable={dodgeStateRef.current.iframeRemaining > 0}
          vfxEvent={vfxEvent}
          damagePopupsRef={damagePopupsRef}
          onProjectionUpdate={setProjection}
          onTickFrame={handleTickFrame}
        />

        {/* Projected Floating Monster HP Bars & Damage Numbers */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {projection.monsterLabels.map((lbl) => {
            if (!lbl.visible || lbl.tier === 'MiniBoss' || lbl.tier === 'FinalBoss') return null;
            const hpPct = Math.max(0, Math.min(100, (lbl.hp / lbl.maxHp) * 100));
            return (
              <div
                key={lbl.instanceId}
                style={{ left: `${lbl.xPct}%`, top: `${lbl.yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-full pb-1.5 text-center"
              >
                <div className="inline-flex items-center gap-1 rounded bg-slate-950/90 px-2 py-0.5 text-[10px] font-semibold text-white border border-slate-700 whitespace-nowrap">
                  {lbl.tier === 'Elite' && <Crown className="h-3 w-3 text-amber-400" />}
                  <span>
                    {lbl.name} · Lv.{lbl.level}
                  </span>
                  <span className="text-sky-300 font-mono">[{lbl.aiState}]</span>
                </div>
                <div className="mx-auto mt-0.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-900 border border-slate-700">
                  <div
                    className={`h-full ${lbl.tier === 'Elite' ? 'bg-amber-500' : 'bg-rose-500'}`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            );
          })}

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

        {/* Top-Center Boss Health Bar + Phase Indicator */}
        {activeBoss && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-10 w-[min(480px,56%)] -translate-x-1/2 rounded-lg border border-purple-500/50 bg-slate-950/90 px-4 py-2.5 text-white">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-display font-bold">
                <Crown className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {activeBoss.name} · Lv.{activeBoss.level}
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                Phase {activeBoss.bossPhase}
                {activeBoss.isEnraged ? ' · ENRAGED' : ''}
                {activeBoss.isInvulnerable ? ' · INVULNERABLE' : ''}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
              <div
                className={`h-full transition-all ${
                  activeBoss.isEnraged ? 'bg-rose-500' : 'bg-purple-500'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100))}%`,
                }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
              <span>AI State: {activeBoss.aiState}</span>
              <span>
                {Math.round(activeBoss.hp)} / {activeBoss.maxHp} HP
              </span>
            </div>
          </div>
        )}

        {/* Top-Left Hero Vitals & Progression */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 w-60 space-y-1.5 rounded-lg border border-slate-700/80 bg-slate-950/85 p-3 text-white">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-semibold">
              {classSpec.name} · Lv.{characterLevel}
            </span>
            <span className="font-mono text-[11px] text-amber-300 tabular-nums">{goldEarned} G</span>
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

        {/* Top-Right Boss Gate Lock & Warning Status */}
        <div className="pointer-events-none absolute top-3 right-3 z-10 max-w-[230px] space-y-2 text-right">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-white">
            {bossLocked ? (
              <>
                <Lock className="h-3.5 w-3.5 text-rose-400" />
                <span className="text-rose-300">Boss Gate Locked</span>
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Dungeon Gate Open</span>
              </>
            )}
          </div>

          {warningBanner && (
            <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-slate-950/90 px-3 py-1.5 text-left text-[11px] text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{warningBanner}</span>
            </div>
          )}
        </div>

        {/* Bottom-Left Android Landscape Virtual Joystick */}
        <div className="absolute bottom-4 left-4 z-10 flex flex-col items-center gap-1.5">
          <div
            role="application"
            aria-label="Virtual Movement Joystick"
            onPointerDown={handleJoystickDown}
            onPointerMove={handleJoystickMove}
            onPointerUp={handleJoystickUp}
            onPointerCancel={handleJoystickUp}
            className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-slate-500/70 bg-slate-950/75"
          >
            <div
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              className="h-10 w-10 rounded-full border border-sky-300/80 bg-sky-500/40"
            />
          </div>
          <span className="text-[10px] font-medium text-slate-300">Move (Drag / WASD)</span>
        </div>

        {/* Bottom-Right Android Action & Loot Cluster */}
        <div className="absolute right-4 bottom-4 z-10 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {uncollectedLootCount > 0 && (
              <button
                type="button"
                onClick={handleCollectLoot}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-500 px-3 text-xs font-bold text-slate-950 whitespace-nowrap"
              >
                <Package className="h-3.5 w-3.5" />
                <span>Collect Loot ({uncollectedLootCount}) [E]</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCastUltimate}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold whitespace-nowrap ${
                ultReady
                  ? 'border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-slate-600 bg-slate-950/90 text-slate-300'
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

          <div className="flex items-center gap-2">
            {classSpec.skills.map((skill, idx) => {
              const slot = idx as 0 | 1 | 2;
              const cd =
                slot === 0 ? cooldowns.skill1 : slot === 1 ? cooldowns.skill2 : cooldowns.skill3;
              const onCd = cd > 0.05;
              return (
                <button
                  key={skill.id}
                  type="button"
                  disabled={onCd}
                  onClick={() => handleCastSkill(slot)}
                  className={`flex h-11 min-w-[76px] flex-col items-center justify-center rounded-lg border px-2 text-center ${
                    onCd
                      ? 'border-slate-700 bg-slate-900/90 text-slate-400'
                      : 'border-sky-500/60 bg-slate-950/90 text-white hover:border-sky-400'
                  }`}
                >
                  <span className="max-w-[68px] truncate text-[10px] font-semibold">
                    {skill.name}
                  </span>
                  <span className="text-[10px] text-sky-300 tabular-nums">
                    {onCd ? `${cd.toFixed(1)}s` : `${skill.manaCost} MP`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => handleSetBlock(true)}
              onPointerUp={() => handleSetBlock(false)}
              onPointerLeave={() => handleSetBlock(false)}
              className={`flex h-12 w-15 flex-col items-center justify-center rounded-lg border text-[11px] font-semibold ${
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
              className="flex h-12 w-15 flex-col items-center justify-center rounded-lg border border-slate-600 bg-slate-950/90 text-[11px] font-semibold text-slate-100 tabular-nums"
            >
              <Wind className="h-4 w-4 text-emerald-400" />
              <span>{cooldowns.dodge > 0.05 ? `${cooldowns.dodge.toFixed(1)}s` : 'Dodge'}</span>
            </button>

            <button
              type="button"
              onClick={handleHeavyAttack}
              className="flex h-12 w-18 flex-col items-center justify-center rounded-lg border border-orange-500/70 bg-slate-950/90 text-[11px] font-semibold text-orange-200 tabular-nums"
            >
              <Swords className="h-4 w-4 text-orange-400" />
              <span>
                {cooldowns.heavyAttack > 0.05 ? `${cooldowns.heavyAttack.toFixed(1)}s` : 'Heavy'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBasicAttack}
              className="flex h-15 w-20 flex-col items-center justify-center rounded-xl border-2 border-rose-400 bg-rose-600 text-xs font-bold text-white hover:bg-rose-500"
            >
              <Swords className="h-5 w-5" />
              <span>Attack</span>
            </button>
          </div>
        </div>
      </div>

      {/* Monster AI, Loot & C# Scripts Inspector */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setInspectorTab('ai_telemetry')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inspectorTab === 'ai_telemetry'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monster & Boss AI State ({monstersUi.length})
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('loot_drops')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inspectorTab === 'loot_drops'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Loot & EXP Drops ({lootDropsUi.length})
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
              Unity Stage 7 Scripts ({STAGE7_SCRIPT_LINKS.length})
            </button>
          </div>

          <span className="text-xs text-slate-500">
            Keys: WASD Move · J Attack · K Heavy · Space Dodge · L Block · 1-3 Skills · R Ult · E Collect Loot
          </span>
        </div>

        <div className="p-5">
          {inspectorTab === 'ai_telemetry' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Monster</th>
                    <th className="py-2 pr-4 font-medium">Tier</th>
                    <th className="py-2 pr-4 font-medium">AI State</th>
                    <th className="py-2 pr-4 font-medium">HP</th>
                    <th className="py-2 pr-4 font-medium">FOV / Detect</th>
                    <th className="py-2 font-medium">Defense / Phase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {monstersUi.map((m) => {
                    const spec = getMonsterArchetype(m.archetypeId);
                    return (
                      <tr key={m.instanceId}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          {m.name} (Lv.{m.level})
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-700">{m.tier}</td>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-blue-700">
                          {m.aiState}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-800">
                          {Math.round(m.hp)} / {m.maxHp}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {spec.fovDegrees}° · {spec.detectionRadius}m ·{' '}
                          {m.playerDetected ? 'Target Locked' : 'Scanning'}
                        </td>
                        <td className="py-2.5 text-slate-600">
                          DEF {m.defense}
                          {m.isBlocking ? ' · Blocking' : ''}
                          {m.isInvulnerable ? ' · Invulnerable' : ''}
                          {m.tier === 'MiniBoss' || m.tier === 'FinalBoss'
                            ? ` · ${m.bossState}`
                            : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {inspectorTab === 'loot_drops' && (
            <div>
              {lootDropsUi.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Defeat any monster or boss in the 3D Arena above to generate Loot Table drops, Gold, Stage 4 Character EXP, and ServerValidationPayload packets.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Item</th>
                        <th className="py-2 pr-4 font-medium">Rarity</th>
                        <th className="py-2 pr-4 font-medium">Qty</th>
                        <th className="py-2 pr-4 font-medium">Gold / EXP</th>
                        <th className="py-2 pr-4 font-medium">Status</th>
                        <th className="py-2 font-medium">Server Validation Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {lootDropsUi.map((drop) => (
                        <tr key={drop.dropId}>
                          <td className="py-2 pr-4 font-semibold text-slate-900">{drop.itemName}</td>
                          <td className="py-2 pr-4 font-mono text-slate-700">{drop.rarity}</td>
                          <td className="py-2 pr-4 font-mono">{drop.quantity}×</td>
                          <td className="py-2 pr-4 font-mono text-slate-700">
                            {drop.gold} G · {drop.exp} EXP
                          </td>
                          <td className="py-2 pr-4 text-slate-600">
                            {drop.pickedUp ? 'Collected' : 'On Ground (Walk or press E)'}
                          </td>
                          <td className="py-2 font-mono text-[11px] text-slate-500">
                            {drop.serverValidationPayload}
                          </td>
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
              {STAGE7_SCRIPT_LINKS.map((item) => (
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

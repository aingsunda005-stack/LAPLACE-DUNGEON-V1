import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Activity,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  UserCheck,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  fetchCharacterProgressFromFirestore,
  fetchLatestProfile,
  PlayerProfileRecord,
} from '../../services/accountService';
import {
  applyBackendExpGrant,
  applyHealthDamage,
  applyHealthHeal,
  AVAILABLE_STAT_MODIFIERS,
  canActivateSkill,
  canActivateUltimate,
  CharacterAnimationState,
  computeCharacterStatsAtLevel,
  consumeMana,
  consumeStamina,
  getRpgClassSpec,
  MAX_CHARACTER_LEVEL,
  RPG_CHARACTER_CLASSES,
  RpgClassId,
  stepHealthRegen,
  stepManaRegen,
  stepStaminaRegen,
} from '../../utils/characterSystemLogic';
import { loadPersistedQuality } from '../../utils/unitySimulatorLogic';
import { CharacterSystemViewport, VfxBurstRequest } from './CharacterSystemViewport';

interface CharacterSystemWorkspaceProps {
  selectedCharacterId: RpgClassId;
  onConfirmSelectCharacter: (classId: RpgClassId) => Promise<void> | void;
  onInspectScript?: (path: string) => void;
  onEnterLobby?: () => void;
}

type InspectorTab = 'overview' | 'stats' | 'level' | 'skills';

const ANIMATION_BUTTONS: Array<{ state: CharacterAnimationState; label: string }> = [
  { state: 'LobbyIdle', label: 'Lobby Idle' },
  { state: 'Idle', label: 'Idle' },
  { state: 'Walk', label: 'Walk' },
  { state: 'Run', label: 'Run' },
  { state: 'Sprint', label: 'Sprint' },
  { state: 'Jump', label: 'Jump' },
  { state: 'Fall', label: 'Fall' },
  { state: 'Landing', label: 'Land' },
  { state: 'Attack', label: 'Attack' },
  { state: 'HeavyAttack', label: 'Heavy' },
  { state: 'HitReaction', label: 'Hit' },
  { state: 'Death', label: 'Death' },
];

export function CharacterSystemWorkspace({
  selectedCharacterId,
  onConfirmSelectCharacter,
  onInspectScript,
  onEnterLobby,
}: CharacterSystemWorkspaceProps) {
  const [previewClassId, setPreviewClassId] = useState<RpgClassId>(selectedCharacterId);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('overview');
  const [animationState, setAnimationState] = useState<CharacterAnimationState>('Idle');
  const [zoomDelta, setZoomDelta] = useState(0);
  const [rotationResetToken, setRotationResetToken] = useState(0);
  const [vfxRequest, setVfxRequest] = useState<VfxBurstRequest | null>(null);
  const [savingSelection, setSavingSelection] = useState(false);
  const [selectionBanner, setSelectionBanner] = useState<string | null>(null);
  const vfxCounterRef = useRef(1);

  // Account & Firebase backend state
  const [playerProfile, setPlayerProfile] = useState<PlayerProfileRecord | null>(null);
  const [charLevelsById, setCharLevelsById] = useState<
    Record<RpgClassId, { level: number; exp: number; totalExp: number }>
  >({
    warrior: { level: 1, exp: 0, totalExp: 0 },
    mage: { level: 1, exp: 0, totalExp: 0 },
    archer: { level: 1, exp: 0, totalExp: 0 },
    rogue: { level: 1, exp: 0, totalExp: 0 },
  });

  useEffect(() => {
    setPreviewClassId(selectedCharacterId);
  }, [selectedCharacterId]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setPlayerProfile(null);
        return;
      }
      try {
        const profile = await fetchLatestProfile(user.uid);
        setPlayerProfile(profile);
        const prog = await fetchCharacterProgressFromFirestore(user.uid, previewClassId);
        if (prog) {
          setCharLevelsById((prev) => ({
            ...prev,
            [previewClassId]: { level: prog.level, exp: prog.exp, totalExp: prog.totalExp },
          }));
        }
      } catch {
        // Offline / unauthenticated fallback stays active
      }
    });
    return () => unsub();
  }, [previewClassId]);

  const activeSpec = useMemo(() => getRpgClassSpec(previewClassId), [previewClassId]);
  const activeProgression = charLevelsById[previewClassId];

  // Active Buffs & Debuffs
  const [activeModifierIds, setActiveModifierIds] = useState<string[]>([]);
  const activeModifiers = useMemo(
    () => AVAILABLE_STAT_MODIFIERS.filter((m) => activeModifierIds.includes(m.id)),
    [activeModifierIds]
  );

  const computedStats = useMemo(
    () => computeCharacterStatsAtLevel(activeSpec, activeProgression.level, activeModifiers),
    [activeSpec, activeProgression.level, activeModifiers]
  );

  // Live HP / Mana / Stamina / Cooldowns / Ultimate Energy simulation
  const [currentHp, setCurrentHp] = useState(computedStats.maxHp);
  const [currentMana, setCurrentMana] = useState(computedStats.maxMana);
  const [currentStamina, setCurrentStamina] = useState(computedStats.maxStamina);
  const [staminaDelay, setStaminaDelay] = useState(0);
  const [skillCooldowns, setSkillCooldowns] = useState<[number, number, number]>([0, 0, 0]);
  const [ultimateEnergy, setUltimateEnergy] = useState(0);
  const [ultimateCooldown, setUltimateCooldown] = useState(0);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<string | null>(null);

  // Reset runtime vitals smoothly when switching class preview
  useEffect(() => {
    setCurrentHp(computedStats.maxHp);
    setCurrentMana(computedStats.maxMana);
    setCurrentStamina(computedStats.maxStamina);
    setStaminaDelay(0);
    setSkillCooldowns([0, 0, 0]);
    setUltimateEnergy(0);
    setUltimateCooldown(0);
    setAnimationState('Idle');
    setActionMessage(null);
  }, [previewClassId]);

  // Clamp vitals when stats change via level-up or buffs
  useEffect(() => {
    setCurrentHp((prev) => Math.min(computedStats.maxHp, prev));
    setCurrentMana((prev) => Math.min(computedStats.maxMana, prev));
    setCurrentStamina((prev) => Math.min(computedStats.maxStamina, prev));
  }, [computedStats.maxHp, computedStats.maxMana, computedStats.maxStamina]);

  // 10Hz real-time regen & cooldown tick
  useEffect(() => {
    const dt = 0.1;
    const timer = window.setInterval(() => {
      setCurrentHp((hp) =>
        stepHealthRegen(hp, computedStats.maxHp, computedStats.hpRegenPerSec, dt)
      );
      setCurrentMana((mana) =>
        stepManaRegen(mana, computedStats.maxMana, computedStats.manaRegenPerSec, dt)
      );
      setStaminaDelay((delay) => {
        let nextDelay = delay;
        setCurrentStamina((stam) => {
          const res = stepStaminaRegen(
            stam,
            computedStats.maxStamina,
            delay,
            computedStats.staminaRegenPerSec,
            dt
          );
          nextDelay = res.regenDelayRemaining;
          return res.stamina;
        });
        return nextDelay;
      });
      setSkillCooldowns((prev) => [
        Math.max(0, Number((prev[0] - dt).toFixed(1))),
        Math.max(0, Number((prev[1] - dt).toFixed(1))),
        Math.max(0, Number((prev[2] - dt).toFixed(1))),
      ]);
      setUltimateCooldown((c) => Math.max(0, Number((c - dt).toFixed(1))));
    }, 100);
    return () => window.clearInterval(timer);
  }, [
    computedStats.maxHp,
    computedStats.maxMana,
    computedStats.maxStamina,
    computedStats.hpRegenPerSec,
    computedStats.manaRegenPerSec,
    computedStats.staminaRegenPerSec,
  ]);

  const emitVfx = (colorHex: string, kind: VfxBurstRequest['kind']) => {
    vfxCounterRef.current += 1;
    setVfxRequest({ token: vfxCounterRef.current, colorHex, kind });
  };

  const handleTriggerSkill = (slotIdx: 0 | 1 | 2) => {
    const skill = activeSpec.skills[slotIdx];
    const check = canActivateSkill(
      skill,
      activeProgression.level,
      skillCooldowns[slotIdx],
      currentMana,
      currentStamina
    );
    if (!check.ok) {
      setActionMessage(`${skill.name}: ${check.reason}`);
      return;
    }

    const manaRes = consumeMana(currentMana, skill.manaCost);
    const stamRes = consumeStamina(
      currentStamina,
      skill.staminaCost,
      computedStats.staminaRegenDelaySec
    );

    setCurrentMana(manaRes.remainingMana);
    if (skill.staminaCost > 0) {
      setCurrentStamina(stamRes.remainingStamina);
      setStaminaDelay(stamRes.regenDelayRemaining);
    }

    setSkillCooldowns((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[slotIdx] = skill.cooldownSeconds;
      return next;
    });

    setUltimateEnergy((e) => Math.min(activeSpec.ultimate.requiredEnergy, e + 25));
    setAnimationState(skill.trigger);
    emitVfx(skill.vfxColorHex, 'skill');

    const statBase = skill.usesMagic ? computedStats.magicAttack : computedStats.physicalAttack;
    const estDmg = Math.round(skill.baseDamage + statBase * skill.scalingMultiplier);
    setActionMessage(`Cast ${skill.name} (~${estDmg} dmg · +25% Ult Energy)`);
  };

  const handleTriggerUltimate = () => {
    const ult = activeSpec.ultimate;
    const check = canActivateUltimate(ultimateEnergy, ult.requiredEnergy, ultimateCooldown);
    if (!check.ok) {
      setActionMessage(`${ult.name}: ${check.reason}`);
      return;
    }

    setUltimateEnergy(0);
    setUltimateCooldown(ult.cooldownSeconds);
    setAnimationState('Ultimate');
    emitVfx(ult.vfxColorHex, 'ultimate');
    setActionMessage(`ULTIMATE ACTIVATED: ${ult.name}!`);
  };

  const handleBasicAttack = (heavy: boolean) => {
    if (heavy) {
      const stam = consumeStamina(currentStamina, 16, computedStats.staminaRegenDelaySec);
      if (!stam.success) {
        setActionMessage('Heavy Attack requires 16 Stamina');
        return;
      }
      setCurrentStamina(stam.remainingStamina);
      setStaminaDelay(stam.regenDelayRemaining);
    }
    setAnimationState(heavy ? 'HeavyAttack' : 'Attack');
    setUltimateEnergy((e) => Math.min(100, e + (heavy ? 20 : 12)));
    setActionMessage(heavy ? 'Heavy Attack (+20% Ult Energy)' : 'Basic Attack (+12% Ult Energy)');
  };

  const handleTakeTestDamage = () => {
    const res = applyHealthDamage(currentHp, computedStats.maxHp, 340, computedStats.defense);
    setCurrentHp(res.currentHp);
    setAnimationState(res.isDead ? 'Death' : 'HitReaction');
    setActionMessage(
      res.isDead
        ? 'HP reached 0 — Death state triggered'
        : `Took ${res.mitigatedDamage} mitigated damage (Defense ${computedStats.defense})`
    );
  };

  const handleHealFull = () => {
    setCurrentHp((hp) => applyHealthHeal(hp, computedStats.maxHp, computedStats.maxHp));
    if (animationState === 'Death') setAnimationState('Idle');
    setActionMessage('Health restored to 100%');
  };

  const handleDashTest = () => {
    const stam = consumeStamina(currentStamina, 24, computedStats.staminaRegenDelaySec);
    if (!stam.success) {
      setActionMessage('Not enough Stamina to Dash');
      return;
    }
    setCurrentStamina(stam.remainingStamina);
    setStaminaDelay(stam.regenDelayRemaining);
    setAnimationState('Sprint');
    setActionMessage('Dash / Sprint Stamina consumed (-24 Stamina)');
  };

  const handleGrantBackendExp = (deltaExp: number) => {
    const res = applyBackendExpGrant(
      activeProgression.level,
      activeProgression.exp,
      activeProgression.totalExp,
      deltaExp,
      MAX_CHARACTER_LEVEL
    );
    setCharLevelsById((prev) => ({
      ...prev,
      [previewClassId]: { level: res.level, exp: res.exp, totalExp: res.totalExp },
    }));

    if (res.leveledUpBy > 0) {
      const nextStats = computeCharacterStatsAtLevel(activeSpec, res.level, activeModifiers);
      setCurrentHp(nextStats.maxHp);
      setCurrentMana(nextStats.maxMana);
      setLevelUpNotice(`${activeSpec.name} reached Level ${res.level}! Stats upgraded.`);
      emitVfx(activeSpec.accentHex, 'levelup');
      window.setTimeout(() => setLevelUpNotice(null), 3200);
    }
  };

  const handleSelectActiveCharacter = async () => {
    setSavingSelection(true);
    try {
      await onConfirmSelectCharacter(previewClassId);
      setSelectionBanner(
        `${activeSpec.name} selected & synced to Account (${playerProfile?.playerId || 'Local'}) + Lobby 3D!`
      );
      window.setTimeout(() => setSelectionBanner(null), 3000);
    } finally {
      setSavingSelection(false);
    }
  };

  const isSelected = selectedCharacterId === previewClassId;
  const requiredExp = 120 * activeProgression.level * activeProgression.level;
  const expPercent =
    activeProgression.level >= MAX_CHARACTER_LEVEL
      ? 100
      : Math.min(100, Math.round((activeProgression.exp / requiredExp) * 100));
  const ultReady = canActivateUltimate(
    ultimateEnergy,
    activeSpec.ultimate.requiredEnergy,
    ultimateCooldown
  ).ok;
  const graphicsQuality = useMemo(
    () => loadPersistedQuality(typeof window !== 'undefined' ? window.localStorage : null),
    []
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: 3D Character Viewport + Action Hotbar */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <section
            aria-label="3D Character Preview Stage"
            className="relative h-[400px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl sm:h-[490px]"
          >
            <CharacterSystemViewport
              classId={previewClassId}
              animationState={animationState}
              graphicsQuality={graphicsQuality}
              vfxRequest={vfxRequest}
              zoomDelta={zoomDelta}
              rotationResetToken={rotationResetToken}
            />

            {/* Top HUD Overlay */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5 sm:p-4">
              <div className="pointer-events-auto min-w-0 max-w-[calc(100%-7.25rem)] rounded-xl border border-slate-700/80 bg-slate-950/90 px-2.5 py-1.5 text-white shadow-lg sm:max-w-none sm:px-3.5 sm:py-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: activeSpec.accentHex }}
                  />
                  <h2 className="truncate font-display text-xs font-bold sm:text-sm">{activeSpec.name}</h2>
                  <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                    Lv.{activeProgression.level}
                  </span>
                  {isSelected && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-[11px]">
                  {activeSpec.role} · State: <span className="font-mono text-sky-300">{animationState}</span>
                </p>
              </div>

              <div className="pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border border-slate-700/80 bg-slate-950/90 p-1 text-slate-200 shadow-lg sm:gap-1">
                <button
                  type="button"
                  aria-label="Zoom in character"
                  onClick={() => setZoomDelta((z) => Math.max(-1.1, z - 0.35))}
                  className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out character"
                  onClick={() => setZoomDelta((z) => Math.min(1.6, z + 0.35))}
                  className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Reset character angle"
                  onClick={() => {
                    setZoomDelta(0);
                    setRotationResetToken((t) => t + 1);
                  }}
                  className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Level Up Celebration Toast */}
            {levelUpNotice && (
              <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center px-4">
                <div className="rounded-xl border border-amber-400/60 bg-slate-950/95 px-4 py-2 text-xs font-bold text-amber-300 shadow-lg">
                  {levelUpNotice}
                </div>
              </div>
            )}

            {/* Bottom Floating Animation State Selector */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3">
              <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-950/90 p-1.5 shadow-lg">
                {ANIMATION_BUTTONS.map((btn) => {
                  const active = animationState === btn.state;
                  return (
                    <button
                      key={btn.state}
                      type="button"
                      onClick={() => setAnimationState(btn.state)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Resource Bars + Interactive Skill & Ultimate Hotbar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 text-rose-600">
                    <Heart className="h-3.5 w-3.5" /> HP
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.ceil(currentHp)} / {computedStats.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-rose-500 transition-all duration-100"
                    style={{ width: `${Math.min(100, (currentHp / computedStats.maxHp) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 text-sky-600">
                    <Sparkles className="h-3.5 w-3.5" /> Mana
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.ceil(currentMana)} / {computedStats.maxMana}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-sky-500 transition-all duration-100"
                    style={{ width: `${Math.min(100, (currentMana / computedStats.maxMana) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <Zap className="h-3.5 w-3.5" /> Stamina
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.ceil(currentStamina)} / {computedStats.maxStamina}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-amber-500 transition-all duration-100"
                    style={{
                      width: `${Math.min(100, (currentStamina / computedStats.maxStamina) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 3 Skills + 1 Ultimate Hotbar */}
            <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
              {activeSpec.skills.map((skill, idx) => {
                const cd = skillCooldowns[idx];
                const check = canActivateSkill(
                  skill,
                  activeProgression.level,
                  cd,
                  currentMana,
                  currentStamina
                );
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => handleTriggerSkill(idx as 0 | 1 | 2)}
                    className={`relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                      check.ok
                        ? 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/60'
                        : 'border-slate-200 bg-slate-100 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold uppercase text-slate-500">
                        Skill {idx + 1}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-sky-700 tabular-nums">
                        {cd > 0 ? `${cd.toFixed(1)}s` : `${skill.manaCost} MP`}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-display text-xs font-bold text-slate-900">
                      {skill.name}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleTriggerUltimate}
                className={`relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all ${
                  ultReady
                    ? 'border-amber-500 bg-amber-50 shadow-sm hover:bg-amber-100'
                    : 'border-slate-200 bg-slate-100 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-amber-700">
                    <Flame className="h-3 w-3" /> Ultimate
                  </span>
                  <span className="font-mono text-[10px] font-bold text-amber-700 tabular-nums">
                    {ultimateCooldown > 0
                      ? `${ultimateCooldown.toFixed(1)}s`
                      : `${Math.round(ultimateEnergy)}%`}
                  </span>
                </div>
                <p className="mt-1 truncate font-display text-xs font-bold text-slate-900">
                  {activeSpec.ultimate.name}
                </p>
              </button>
            </div>

            {/* Action Sandbox Triggers */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleBasicAttack(false)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Basic Attack
                </button>
                <button
                  type="button"
                  onClick={() => handleBasicAttack(true)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Heavy Attack
                </button>
                <button
                  type="button"
                  onClick={handleDashTest}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Dash (-24 Stam)
                </button>
                <button
                  type="button"
                  onClick={handleTakeTestDamage}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Damage Test
                </button>
                <button
                  type="button"
                  onClick={handleHealFull}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Heal
                </button>
                <button
                  type="button"
                  onClick={() => setUltimateEnergy(100)}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Charge Ult 100%
                </button>
              </div>
              {actionMessage && (
                <p className="font-mono text-[11px] font-medium text-blue-700">{actionMessage}</p>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT: Class Selection + Inspector Tabs */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Class Roster & Account Persistence */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Character Selection (4 Classes)
                </h3>
                <p className="font-mono text-[11px] text-slate-500">
                  Owner ID: {playerProfile?.playerId || 'Guest Local'} · Active:{' '}
                  <span className="font-semibold text-slate-800">
                    {getRpgClassSpec(selectedCharacterId).name}
                  </span>
                </p>
              </div>
              {onEnterLobby && (
                <button
                  type="button"
                  onClick={onEnterLobby}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  View in 3D Lobby →
                </button>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {RPG_CHARACTER_CLASSES.map((cls) => {
                const isPreviewing = cls.id === previewClassId;
                const isAccountActive = cls.id === selectedCharacterId;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setPreviewClassId(cls.id)}
                    className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition-colors ${
                      isPreviewing
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: cls.accentHex }}
                        />
                        <span className="truncate font-display text-xs font-bold text-slate-900">
                          {cls.name}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">{cls.role}</p>
                    </div>
                    {isAccountActive && (
                      <UserCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSelected || savingSelection}
                onClick={handleSelectActiveCharacter}
                className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {savingSelection
                  ? 'Syncing to Backend...'
                  : isSelected
                    ? `Selected (${activeSpec.name})`
                    : `Select ${activeSpec.name}`}
              </button>
            </div>
            {selectionBanner && (
              <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                {selectionBanner}
              </p>
            )}
          </section>

          {/* Inspector Tabs */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-4 gap-1 border-b border-slate-200 pb-2.5">
              {(
                [
                  { id: 'overview', label: 'Overview', icon: Shield },
                  { id: 'stats', label: 'Stats', icon: Activity },
                  { id: 'level', label: 'Level', icon: TrendingUp },
                  { id: 'skills', label: 'Skills', icon: Swords },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = inspectorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setInspectorTab(t.id)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {inspectorTab === 'overview' && (
              <div className="mt-4 space-y-3 text-xs">
                <p className="leading-relaxed text-slate-600">{activeSpec.description}</p>
                <div>
                  <p className="font-semibold text-slate-800">Class Traits</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeSpec.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="font-semibold text-slate-800">Unity Stage 4 Assets</p>
                  <p className="font-mono text-[11px] text-slate-600">
                    Weapon: <span className="text-slate-900">{activeSpec.weaponLabel}</span>
                  </p>
                  <p className="font-mono text-[11px] text-slate-600 truncate">
                    Prefab: {activeSpec.prefabPath}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600 truncate">
                    Animator: {activeSpec.animatorControllerPath}
                  </p>
                </div>
                {onInspectScript && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInspectScript('Assets/Scripts/CharacterSystem/Core/CharacterManager.cs')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Inspect CharacterManager.cs →
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectScript(activeSpec.prefabPath)}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Inspect Prefab →
                    </button>
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'stats' && (
              <div className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['Max HP', `${computedStats.maxHp}`],
                    ['Max Mana', `${computedStats.maxMana}`],
                    ['Max Stamina', `${computedStats.maxStamina}`],
                    ['Physical Attack', `${computedStats.physicalAttack}`],
                    ['Magic Attack', `${computedStats.magicAttack}`],
                    ['Defense', `${computedStats.defense}`],
                    ['Critical Rate', `${computedStats.criticalRate}%`],
                    ['Critical Damage', `${computedStats.criticalDamage}%`],
                    ['Move Speed', `${computedStats.movementSpeed} m/s`],
                    ['Attack Speed', `${computedStats.attackSpeed}x`],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                    >
                      <span className="text-slate-600">{label}</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">{val}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="font-semibold text-slate-800">Timed Buffs &amp; Debuffs</p>
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {AVAILABLE_STAT_MODIFIERS.map((mod) => {
                      const active = activeModifierIds.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() =>
                            setActiveModifierIds((prev) =>
                              prev.includes(mod.id)
                                ? prev.filter((id) => id !== mod.id)
                                : [...prev, mod.id]
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                            active
                              ? mod.kind === 'buff'
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                : 'border-rose-400 bg-rose-50 text-rose-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {mod.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {inspectorTab === 'level' && (
              <div className="mt-4 space-y-4 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-slate-900">
                      {activeSpec.name} · Level {activeProgression.level}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      Total EXP: {activeProgression.totalExp}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-blue-600 transition-all duration-200"
                      style={{ width: `${expPercent}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-600 tabular-nums">
                    <span>
                      {activeProgression.level >= MAX_CHARACTER_LEVEL
                        ? 'MAX LEVEL'
                        : `${activeProgression.exp} / ${requiredExp} EXP`}
                    </span>
                    <span>{expPercent}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleGrantBackendExp(150)}
                    className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Simulate Backend EXP (+150)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrantBackendExp(600)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                  >
                    +600 EXP
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCharLevelsById((prev) => ({
                        ...prev,
                        [previewClassId]: { level: 1, exp: 0, totalExp: 0 },
                      }))
                    }
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Reset Lv.1
                  </button>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-500">
                  EXP calculation (<span className="font-mono">120 * level^2</span>) is enforced by
                  the backend Cloud Function <span className="font-mono">grantCharacterExp</span> and
                  protected by <span className="font-mono">firestore.rules</span>.
                </p>
              </div>
            )}

            {inspectorTab === 'skills' && (
              <div className="mt-4 space-y-2.5 text-xs">
                {activeSpec.skills.map((skill, idx) => (
                  <div
                    key={skill.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-slate-900">
                        Skill {idx + 1}: {skill.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTriggerSkill(idx as 0 | 1 | 2)}
                        className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-blue-700"
                      >
                        Cast
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{skill.description}</p>
                    <p className="mt-1.5 font-mono text-[10px] text-slate-500 tabular-nums">
                      CD: {skill.cooldownSeconds}s · MP: {skill.manaCost} · Stamina: {skill.staminaCost} · Range: {skill.rangeMeters}m
                    </p>
                  </div>
                ))}

                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-amber-950">
                      Ultimate: {activeSpec.ultimate.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setUltimateEnergy(100);
                        setTimeout(() => handleTriggerUltimate(), 0);
                      }}
                      className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-amber-700"
                    >
                      Preview Ult
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-amber-900">{activeSpec.ultimate.description}</p>
                  <p className="mt-1.5 font-mono text-[10px] text-amber-800 tabular-nums">
                    Energy: {activeSpec.ultimate.requiredEnergy} · CD: {activeSpec.ultimate.cooldownSeconds}s · Radius: {activeSpec.ultimate.effectRadius}m
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

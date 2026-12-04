import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Code2,
  Compass,
  DoorOpen,
  Flame,
  Gem,
  Heart,
  KeyRound,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  fetchDungeonProgressFromFirestore,
  fetchLatestProfile,
  saveDungeonProgressToFirestore,
} from '../../services/accountService';
import {
  computeCharacterStatsAtLevel,
  getRpgClassSpec,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import { GraphicsQualityPreset } from '../../utils/unitySimulatorLogic';
import {
  createInitialDungeonProgress,
  DUNGEON_DEFINITIONS,
  DungeonId,
  DungeonProgressSnapshot,
  loadDungeonProgressLocal,
  saveDungeonProgressLocal,
} from '../../utils/worldDungeonLogic';
import { DungeonMiniMap } from './DungeonMiniMap';
import { WorldDungeonTelemetry, WorldDungeonViewport } from './WorldDungeonViewport';

interface WorldDungeonWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onInspectScript: (scriptPath: string) => void;
  onOpenCharacterSystem: () => void;
}

type InspectorSubTab = 'rooms' | 'doors_traps' | 'treasure_secrets' | 'env_save';

export function WorldDungeonWorkspace({
  selectedRpgClassId,
  onInspectScript,
  onOpenCharacterSystem,
}: WorldDungeonWorkspaceProps) {
  const [dungeonId, setDungeonId] = useState<DungeonId>('crimson_crypt');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityPreset>('High');
  const [inspectorTab, setInspectorTab] = useState<InspectorSubTab>('rooms');
  const [miniMapExpanded, setMiniMapExpanded] = useState(false);
  const [miniMapRotate, setMiniMapRotate] = useState(false);

  const definition = DUNGEON_DEFINITIONS[dungeonId];
  const classSpec = useMemo(() => getRpgClassSpec(selectedRpgClassId), [selectedRpgClassId]);
  const scaledStats = useMemo(
    () => computeCharacterStatsAtLevel(classSpec, 1),
    [classSpec]
  );

  const [progress, setProgress] = useState<DungeonProgressSnapshot>(() =>
    loadDungeonProgressLocal(
      'crimson_crypt',
      typeof window !== 'undefined' ? window.localStorage : null
    )
  );

  const [hp, setHp] = useState<number>(scaledStats.maxHp);
  const [mana, setMana] = useState<number>(scaledStats.maxMana);
  const [isDead, setIsDead] = useState(false);

  const [bannerMessage, setBannerMessage] = useState<string>(
    'Explore the 3D Dungeon — use WASD/Arrows or the Android D-Pad, and press [E] to interact.'
  );
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [interactNonce, setInteractNonce] = useState(0);
  const [respawnNonce, setRespawnNonce] = useState(0);
  const [teleportRequest, setTeleportRequest] = useState<{
    token: number;
    x: number;
    z: number;
    yaw?: number;
  } | null>(null);

  const touchMoveRef = useRef<{ forward: number; strafe: number }>({
    forward: 0,
    strafe: 0,
  });

  const [telemetry, setTelemetry] = useState<WorldDungeonTelemetry>({
    x: definition.spawnPosition.x,
    z: definition.spawnPosition.z,
    yaw: definition.spawnPosition.yaw,
    roomId: definition.rooms[0].id,
    roomName: definition.rooms[0].name,
    lightingPreset: definition.rooms[0].lightingPreset,
    fogColorHex: definition.rooms[0].fogColorHex,
    nearest: null,
  });

  // Keep HP/Mana synced cleanly when switching RPG classes
  useEffect(() => {
    setHp(scaledStats.maxHp);
    setMana(scaledStats.maxMana);
    setIsDead(false);
  }, [scaledStats.maxHp, scaledStats.maxMana]);

  // Load saved dungeon state when switching dungeon map
  useEffect(() => {
    const localSnap = loadDungeonProgressLocal(
      dungeonId,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    setProgress(localSnap);
    setIsDead(false);
    setHp(scaledStats.maxHp);
    setMana(scaledStats.maxMana);
    setBannerMessage(`Loaded ${DUNGEON_DEFINITIONS[dungeonId].name}.`);

    const user = auth.currentUser;
    if (user) {
      fetchDungeonProgressFromFirestore(user.uid, dungeonId)
        .then((remote) => {
          if (!remote) return;
          setProgress((prev) => ({
            ...prev,
            currentRoomId: remote.currentRoomId || prev.currentRoomId,
            lastCheckpointId: remote.lastCheckpointId || prev.lastCheckpointId,
            discoveredRoomIds: Array.from(
              new Set([...prev.discoveredRoomIds, ...remote.discoveredRoomIds])
            ),
            openedChestIds: Array.from(
              new Set([...prev.openedChestIds, ...remote.openedChestIds])
            ),
            discoveredSecretRoomIds: Array.from(
              new Set([...prev.discoveredSecretRoomIds, ...remote.discoveredSecretRoomIds])
            ),
            unlockedDoorIds: Array.from(
              new Set([...prev.unlockedDoorIds, ...remote.unlockedDoorIds])
            ),
            collectedKeys: Math.max(prev.collectedKeys, remote.collectedKeys),
            completed: prev.completed || remote.completed,
          }));
        })
        .catch(() => {
          // Retain local snapshot cleanly if offline or unauthenticated
        });
    }
  }, [dungeonId, scaledStats.maxHp, scaledStats.maxMana]);

  const handleProgressChange = useCallback(
    (next: DungeonProgressSnapshot, banner?: string) => {
      setProgress(next);
      saveDungeonProgressLocal(
        next,
        typeof window !== 'undefined' ? window.localStorage : null
      );
      if (banner) setBannerMessage(banner);
    },
    []
  );

  const handleTrapDamage = useCallback(
    (trapName: string, mitigatedDamage: number, nextHp: number, dead: boolean) => {
      setHp(nextHp);
      setIsDead(dead);
      setBannerMessage(
        dead
          ? `${trapName} dealt ${mitigatedDamage} DMG — Hero defeated! Respawn at Checkpoint.`
          : `${trapName} hit for ${mitigatedDamage} DMG (mitigated by ${scaledStats.defense} DEF).`
      );
    },
    [scaledStats.defense]
  );

  const handleCheckpointHeal = useCallback(() => {
    setHp(scaledStats.maxHp);
    setMana(scaledStats.maxMana);
    setIsDead(false);
  }, [scaledStats.maxHp, scaledStats.maxMana]);

  const handleRespawn = () => {
    setHp(scaledStats.maxHp);
    setMana(scaledStats.maxMana);
    setIsDead(false);
    setRespawnNonce((n) => n + 1);
    setBannerMessage('Respawned at Sanctuary Checkpoint with full HP & Mana.');
  };

  const handleSaveProgress = async () => {
    saveDungeonProgressLocal(
      progress,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    const user = auth.currentUser;
    if (!user) {
      setSaveFeedback('Saved locally (Sign in on Account tab for Firestore cloud sync).');
      window.setTimeout(() => setSaveFeedback(null), 3200);
      return;
    }

    try {
      const profile = await fetchLatestProfile(user.uid);
      if (!profile?.playerId) {
        setSaveFeedback('Saved locally (Create profile on Account tab to sync).');
      } else {
        await saveDungeonProgressToFirestore(user.uid, profile.playerId, progress);
        setSaveFeedback(`Synced ${definition.name} progress to Firestore!`);
      }
    } catch {
      setSaveFeedback('Saved locally (Firestore sync unavailable offline).');
    }
    window.setTimeout(() => setSaveFeedback(null), 3200);
  };

  const handleResetDungeon = () => {
    const fresh = createInitialDungeonProgress(dungeonId);
    setProgress(fresh);
    saveDungeonProgressLocal(
      fresh,
      typeof window !== 'undefined' ? window.localStorage : null
    );
    setHp(scaledStats.maxHp);
    setMana(scaledStats.maxMana);
    setIsDead(false);
    setTeleportRequest((prev) => ({
      token: (prev?.token ?? 0) + 1,
      x: definition.spawnPosition.x,
      z: definition.spawnPosition.z,
      yaw: definition.spawnPosition.yaw,
    }));
    setBannerMessage(`Reset ${definition.name} to Starting Room.`);
  };

  const jumpToRoom = (roomId: string) => {
    const room = definition.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const cx = (room.bounds.minX + room.bounds.maxX) * 0.5;
    const cz = (room.bounds.minZ + room.bounds.maxZ) * 0.5;
    setTeleportRequest((prev) => ({
      token: (prev?.token ?? 0) + 1,
      x: cx,
      z: cz,
      yaw: 0,
    }));
    if (!progress.discoveredRoomIds.includes(room.id)) {
      const next: DungeonProgressSnapshot = {
        ...progress,
        currentRoomId: room.id,
        discoveredRoomIds: [...progress.discoveredRoomIds, room.id],
        discoveredSecretRoomIds: room.secretRoom
          ? Array.from(new Set([...progress.discoveredSecretRoomIds, room.id]))
          : progress.discoveredSecretRoomIds,
        updatedAtIso: new Date().toISOString(),
      };
      handleProgressChange(next, `Previewed ${room.name} (${room.lightingPreset})`);
    } else {
      setBannerMessage(`Moved to ${room.name} (${room.lightingPreset})`);
    }
  };

  const bindDPadButton = (forward: number, strafe: number) => ({
    onPointerDown: () => {
      touchMoveRef.current = { forward, strafe };
    },
    onPointerUp: () => {
      touchMoveRef.current = { forward: 0, strafe: 0 };
    },
    onPointerLeave: () => {
      touchMoveRef.current = { forward: 0, strafe: 0 };
    },
    onPointerCancel: () => {
      touchMoveRef.current = { forward: 0, strafe: 0 };
    },
  });

  const hpPct = Math.max(0, Math.min(100, Math.round((hp / scaledStats.maxHp) * 100)));
  const manaPct = Math.max(0, Math.min(100, Math.round((mana / scaledStats.maxMana) * 100)));
  const exploredCount = progress.discoveredRoomIds.length;
  const totalRoomCount = definition.rooms.length;

  return (
    <div className="space-y-5">
      {/* Main 3D Fantasy Dungeon Game Shell */}
      <section className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl sm:h-[580px]">
        <WorldDungeonViewport
          dungeonId={dungeonId}
          selectedClassId={selectedRpgClassId}
          graphicsQuality={graphicsQuality}
          progress={progress}
          hp={hp}
          maxHp={scaledStats.maxHp}
          defense={scaledStats.defense}
          isDead={isDead}
          touchMoveRef={touchMoveRef}
          interactNonce={interactNonce}
          respawnNonce={respawnNonce}
          teleportRequest={teleportRequest}
          onProgressChange={handleProgressChange}
          onTelemetryUpdate={setTelemetry}
          onTrapDamage={handleTrapDamage}
          onCheckpointHeal={handleCheckpointHeal}
        />

        {/* TOP-LEFT HUD: Hero HP/Mana, Keys, Gold & Current Area (Zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex w-[184px] flex-col gap-1.5 sm:top-3 sm:left-3 sm:w-auto sm:max-w-xs sm:gap-2">
          <div className="pointer-events-auto rounded-xl border border-slate-700/90 bg-slate-950/90 px-2.5 py-2 text-slate-100 shadow-lg sm:px-3.5 sm:py-2.5">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 min-w-0 sm:gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: classSpec.accentHex }}
                />
                <span className="truncate font-display text-[11px] font-bold tracking-wide text-white uppercase sm:text-xs">
                  {classSpec.name}
                </span>
                <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
                  DEF {scaledStats.defense}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenCharacterSystem}
                className="text-[10px] font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap sm:text-[11px]"
              >
                Switch
              </button>
            </div>

            {/* HP & Mana Bars */}
            <div className="mt-1.5 space-y-1 sm:mt-2 sm:space-y-1.5">
              <div>
                <div className="mb-0.5 flex items-center justify-between text-[10px] tabular-nums sm:text-[11px]">
                  <span className="inline-flex items-center gap-1 text-rose-300 font-medium">
                    <Heart className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> HP
                  </span>
                  <span className="font-mono text-slate-200">
                    {hp}/{scaledStats.maxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-0.5 flex items-center justify-between text-[10px] tabular-nums sm:text-[11px]">
                  <span className="inline-flex items-center gap-1 text-sky-300 font-medium">
                    <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Mana
                  </span>
                  <span className="font-mono text-slate-200">
                    {mana}/{scaledStats.maxMana}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-sky-500 transition-all duration-150"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Keys, Gold & Current Room */}
            <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-slate-800 pt-1.5 text-[10px] tabular-nums sm:mt-2.5 sm:gap-2 sm:pt-2 sm:text-[11px]">
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                <KeyRound className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> {progress.collectedKeys}
              </span>
              <span className="inline-flex items-center gap-1 text-yellow-300 font-semibold">
                <Gem className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> {progress.totalGoldCollected}g
              </span>
              <span className="text-slate-400">
                {exploredCount}/{totalRoomCount}
              </span>
            </div>
          </div>

          <div
            data-testid="dungeon-room-badge"
            className="rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-[11px] text-slate-200 shadow sm:px-3 sm:py-1.5 sm:text-xs"
          >
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <span className="font-semibold text-white truncate">{telemetry.roomName}</span>
              <span className="hidden font-mono text-[10px] text-amber-300 shrink-0 sm:inline">
                {telemetry.lightingPreset}
              </span>
            </div>
          </div>
        </div>

        {/* TOP-RIGHT HUD: Dungeon Map Switcher & Compact Corner MiniMap */}
        <div className="pointer-events-auto absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1.5 sm:top-3 sm:right-3 sm:gap-2">
          <div className="hidden items-center gap-1 rounded-lg border border-slate-700/90 bg-slate-950/90 p-1 shadow-lg sm:flex">
            {(['crimson_crypt', 'sunken_sanctum'] as DungeonId[]).map((id) => {
              const active = dungeonId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDungeonId(id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {id === 'crimson_crypt' ? 'Crimson Crypt' : 'Sunken Sanctum'}
                </button>
              );
            })}
          </div>

          <DungeonMiniMap
            definition={definition}
            progress={progress}
            playerX={telemetry.x}
            playerZ={telemetry.z}
            playerYaw={telemetry.yaw}
            rotateWithPlayer={miniMapRotate}
            onToggleRotate={() => setMiniMapRotate((r) => !r)}
            expanded={false}
            onToggleExpand={() => setMiniMapExpanded(true)}
          />
        </div>

        {/* BOTTOM-LEFT HUD: Android Landscape Virtual D-Pad */}
        <div
          aria-label="Virtual movement D-pad"
          className="pointer-events-auto absolute bottom-2.5 left-2.5 z-10 grid grid-cols-3 gap-1 rounded-xl border border-slate-700/90 bg-slate-950/88 p-1 shadow-lg sm:bottom-3 sm:left-3 sm:p-1.5"
        >
          <div />
          <button
            type="button"
            aria-label="Move Forward"
            {...bindDPadButton(1, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 active:bg-amber-500 active:text-slate-950 sm:h-10 sm:w-10"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Turn Left"
            {...bindDPadButton(0, 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 active:bg-amber-500 active:text-slate-950 sm:h-10 sm:w-10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Move Backward"
            {...bindDPadButton(-1, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 active:bg-amber-500 active:text-slate-950 sm:h-10 sm:w-10"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Turn Right"
            {...bindDPadButton(0, -1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 active:bg-amber-500 active:text-slate-950 sm:h-10 sm:w-10"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* BOTTOM-CENTER / RIGHT HUD: Context Interact Prompt & Live Event Banner */}
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-32 z-10 flex flex-col items-end gap-1.5 sm:right-3 sm:bottom-3 sm:left-44 sm:gap-2">
          {telemetry.nearest && !isDead && (
            <button
              type="button"
              data-testid="world-interact-btn"
              onClick={() => setInteractNonce((n) => n + 1)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg transition-transform hover:bg-amber-400 active:scale-95 sm:text-sm"
            >
              <DoorOpen className="h-4 w-4 shrink-0" />
              <span>{telemetry.nearest.prompt}</span>
            </button>
          )}

          <div
            data-testid="world-banner"
            className="pointer-events-auto max-w-md rounded-lg border border-slate-700/90 bg-slate-950/90 px-3 py-1.5 text-right text-xs text-slate-200 shadow"
          >
            {bannerMessage}
          </div>
        </div>

        {/* Defeat / Checkpoint Respawn Overlay */}
        {isDead && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4">
            <div className="max-w-sm rounded-2xl border border-rose-500/60 bg-slate-950 p-6 text-center text-white shadow-2xl">
              <ShieldAlert className="mx-auto h-9 w-9 text-rose-400" />
              <h3 className="mt-3 font-display text-lg font-bold">Hero Defeated by Dungeon Trap</h3>
              <p className="mt-1.5 text-xs text-slate-300">
                Opened chests, unlocked doors, and discovered rooms remain saved.
              </p>
              <button
                type="button"
                onClick={handleRespawn}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                <RotateCcw className="h-4 w-4" />
                Respawn at Safe Checkpoint
              </button>
            </div>
          </div>
        )}

        {/* Expanded MiniMap Modal */}
        {miniMapExpanded && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4">
            <DungeonMiniMap
              definition={definition}
              progress={progress}
              playerX={telemetry.x}
              playerZ={telemetry.z}
              playerYaw={telemetry.yaw}
              rotateWithPlayer={miniMapRotate}
              onToggleRotate={() => setMiniMapRotate((r) => !r)}
              expanded={true}
              onToggleExpand={() => setMiniMapExpanded(false)}
            />
          </div>
        )}
      </section>

      {/* Save, Reset, Quality & Unity Stage 5 System Inspector */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              {definition.name} — Modular Dungeon Architecture
            </h2>
            <p className="text-xs text-slate-500">{definition.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 sm:hidden">
              {(['crimson_crypt', 'sunken_sanctum'] as DungeonId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDungeonId(id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                    dungeonId === id ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  {id === 'crimson_crypt' ? 'Crypt' : 'Sanctum'}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>URP Quality</span>
              <select
                value={graphicsQuality}
                onChange={(e) => setGraphicsQuality(e.target.value as GraphicsQualityPreset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
              >
                <option value="Low">Low (Mobile)</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleSaveProgress}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save Progress
            </button>

            <button
              type="button"
              onClick={handleResetDungeon}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Run
            </button>
          </div>
        </div>

        {saveFeedback && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {saveFeedback}
          </div>
        )}

        {/* Inspector Sub-Tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          {(
            [
              { id: 'rooms', label: `Rooms & Corridors (${definition.rooms.length})`, icon: Compass },
              {
                id: 'doors_traps',
                label: `Doors & Traps (${definition.doors.length}/${definition.traps.length})`,
                icon: Flame,
              },
              {
                id: 'treasure_secrets',
                label: `Treasure & Secrets (${progress.openedChestIds.length}/${definition.chests.length})`,
                icon: Gem,
              },
              { id: 'env_save', label: 'Lighting, Fog & C# Scripts', icon: Sun },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = inspectorTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInspectorTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Rooms & Corridors */}
        {inspectorTab === 'rooms' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {definition.rooms.map((room) => {
              const discovered = progress.discoveredRoomIds.includes(room.id);
              const isCurrent = telemetry.roomId === room.id;
              return (
                <div
                  key={room.id}
                  className={`rounded-xl border p-3 text-xs ${
                    isCurrent
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{room.name}</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {discovered ? 'Explored' : 'Fog'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-blue-700">{room.type}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{room.description}</p>
                  <button
                    type="button"
                    onClick={() => jumpToRoom(room.id)}
                    className="mt-2.5 text-[11px] font-semibold text-blue-700 hover:underline"
                  >
                    Preview Area in 3D →
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Doors & Traps */}
        {inspectorTab === 'doors_traps' && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Modular Doors ({definition.doors.length})
              </h3>
              {definition.doors.map((door) => {
                const open = progress.openDoorIds.includes(door.id);
                const unlocked = !door.startsLocked || progress.unlockedDoorIds.includes(door.id);
                return (
                  <div
                    key={door.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{door.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {door.doorType} · {door.requiresKey ? 'Requires Key' : door.unlockedByPuzzleId ? 'Puzzle Seal' : 'Standard'}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        open ? 'text-emerald-700' : unlocked ? 'text-amber-700' : 'text-rose-700'
                      }`}
                    >
                      {open ? 'OPEN' : unlocked ? 'CLOSED' : 'LOCKED'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Hazard Traps (Stage 4 DEF Applied: {scaledStats.defense})
              </h3>
              {definition.traps.map((trap) => (
                <div
                  key={trap.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{trap.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {trap.trapType} · Cycle {(trap.cooldownSeconds + trap.telegraphSeconds + trap.activeSeconds).toFixed(1)}s
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-rose-700">
                    {trap.rawDamage > 0 ? `${trap.rawDamage} RAW` : 'TRAVERSAL'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Treasure & Secrets */}
        {inspectorTab === 'treasure_secrets' && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Treasure Chests
              </h3>
              {definition.chests.map((chest) => {
                const opened = progress.openedChestIds.includes(chest.id);
                return (
                  <div
                    key={chest.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {chest.name} ({chest.tier})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        +{chest.goldReward} Gold · +{chest.expReward} EXP
                        {chest.grantsKey ? ' · +1 Key' : ''}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        opened ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {opened ? 'LOOTED' : 'UNOPENED'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Secret Passages & Puzzle Seals
              </h3>
              {definition.secretWalls.map((wall) => {
                const found = progress.discoveredSecretRoomIds.includes(wall.secretRoomId);
                return (
                  <div
                    key={wall.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{wall.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Conceals {wall.secretRoomId}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        found ? 'text-purple-700' : 'text-slate-500'
                      }`}
                    >
                      {found ? 'DISCOVERED' : 'CONCEALED'}
                    </span>
                  </div>
                );
              })}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold text-slate-900">Dungeon Completion Status</p>
                <p className="mt-1">
                  Exit Portal:{' '}
                  <strong className={progress.completed ? 'text-emerald-700' : 'text-slate-800'}>
                    {progress.completed ? 'Cleared & Synced' : 'Reach Moonlit Exit Room'}
                  </strong>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Environment, Fog & Stage 5 C# Scripts */}
        {inspectorTab === 'env_save' && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-900">Active Area Lighting</p>
                <p className="mt-1 font-mono text-blue-700">{telemetry.lightingPreset}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-900">Exponential Fog Preset</p>
                <p className="mt-1 font-mono text-slate-700">{telemetry.fogColorHex}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-900">Unity Scene Build Index</p>
                <p className="mt-1 font-mono text-slate-700">4 — DungeonScene.unity</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
                Inspect Stage 5 Unity C# WorldSystem Scripts
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'WorldManager.cs', path: 'Assets/Scripts/WorldSystem/Core/WorldManager.cs' },
                  { label: 'DungeonManager.cs', path: 'Assets/Scripts/WorldSystem/Core/DungeonManager.cs' },
                  { label: 'RoomManager.cs', path: 'Assets/Scripts/WorldSystem/Rooms/RoomManager.cs' },
                  { label: 'DoorController.cs', path: 'Assets/Scripts/WorldSystem/Doors/DoorController.cs' },
                  { label: 'TreasureChest.cs', path: 'Assets/Scripts/WorldSystem/Treasure/TreasureChest.cs' },
                  { label: 'TrapDamage.cs', path: 'Assets/Scripts/WorldSystem/Traps/TrapDamage.cs' },
                  { label: 'SecretRoomManager.cs', path: 'Assets/Scripts/WorldSystem/Secrets/SecretRoomManager.cs' },
                  { label: 'MiniMapController.cs', path: 'Assets/Scripts/WorldSystem/Minimap/MiniMapController.cs' },
                  { label: 'DungeonSaveManager.cs', path: 'Assets/Scripts/WorldSystem/SaveSystem/DungeonSaveManager.cs' },
                ].map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => onInspectScript(item.path)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 hover:border-blue-400 hover:text-blue-700"
                  >
                    <Code2 className="h-3.5 w-3.5 text-slate-400" />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

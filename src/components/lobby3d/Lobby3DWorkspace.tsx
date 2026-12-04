import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Backpack,
  Eye,
  EyeOff,
  Maximize2,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { auth } from '../../firebase';
import { fetchLatestProfile, PlayerProfileRecord } from '../../services/accountService';
import { AVATAR_PRESETS } from '../../utils/accountLogic';
import {
  addFriendToList,
  createInitialPartySlots,
  DEFAULT_INVENTORY_ITEMS,
  ExtendedLobbySettings,
  FriendRecord,
  GAME_MODE_OPTIONS,
  GameModeOption,
  InventoryItem,
  inviteFriendToParty,
  kickPartyMember,
  leavePartyToSolo,
  loadExtendedSettings,
  LOBBY_CHARACTERS,
  LobbyCharacterSpec,
  LobbySection,
  PartyMemberSlot,
  removeFriendFromList,
  restoreDefaultExtendedSettings,
  SAMPLE_FRIENDS_DIRECTORY,
  saveExtendedSettings,
  toggleInventoryItemEquip,
} from '../../utils/lobbyLogic';
import { LobbyThreeViewport } from './LobbyThreeViewport';
import { LobbySideDrawer } from './LobbyPanels';
import { getRpgClassSpec, RpgClassId } from '../../utils/characterSystemLogic';

interface Lobby3DWorkspaceProps {
  selectedRpgClassId?: RpgClassId;
  onOpenCharacterSystem?: () => void;
  onInspectScript?: (path: string) => void;
}

const MENU_NAV_ITEMS: Array<{
  id: Exclude<LobbySection, 'play'>;
  en: string;
  idLabel: string;
  icon: typeof Sparkles;
}> = [
  { id: 'home', en: 'Lobby', idLabel: 'Lobi', icon: Sparkles },
  { id: 'character', en: 'Character', idLabel: 'Karakter', icon: UserCheck },
  { id: 'inventory', en: 'Inventory', idLabel: 'Inventaris', icon: Backpack },
  { id: 'shop', en: 'Shop', idLabel: 'Toko', icon: ShoppingBag },
  { id: 'settings', en: 'Settings', idLabel: 'Pengaturan', icon: Settings },
  { id: 'friends', en: 'Friends', idLabel: 'Teman', icon: Users },
  { id: 'party', en: 'Party', idLabel: 'Skuad', icon: Users },
];

export function Lobby3DWorkspace({
  selectedRpgClassId = 'warrior',
  onOpenCharacterSystem,
  onInspectScript,
}: Lobby3DWorkspaceProps) {
  const [activeSection, setActiveSection] = useState<LobbySection>('home');
  const [hudHidden, setHudHidden] = useState(false);
  const [safeAreaPreview, setSafeAreaPreview] = useState(false);
  const [showcaseMode, setShowcaseMode] = useState<'rpg' | 'operator'>('rpg');

  // Linked Stage 2 Firebase player profile (if signed in)
  const [playerProfile, setPlayerProfile] = useState<PlayerProfileRecord | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setPlayerProfile(null);
        return;
      }
      try {
        const profile = await fetchLatestProfile(user.uid);
        setPlayerProfile(profile);
      } catch {
        // Keep guest standby HUD if offline
      }
    });
    return () => unsub();
  }, []);

  const localPlayer = useMemo(
    () => ({
      playerId: playerProfile?.playerId || '1000000001',
      nickname: playerProfile?.nickname || 'Commander',
      avatarPresetId: playerProfile?.avatarPresetId || 'tactical_cyan',
      level: playerProfile?.accountLevel || 1,
      characterId: 'vanguard_01' as const,
    }),
    [playerProfile]
  );

  // Character & Showcase state
  const [activeCharacterId, setActiveCharacterId] = useState<LobbyCharacterSpec['id']>('vanguard_01');
  const [weaponEquipped, setWeaponEquipped] = useState(true);
  const [zoomDelta, setZoomDelta] = useState(0);
  const [rotationResetToken, setRotationResetToken] = useState(0);

  // Switch Lobby pedestal back to RPG mode whenever player selects a new Stage 4 RPG class
  useEffect(() => {
    setShowcaseMode('rpg');
  }, [selectedRpgClassId]);

  // Play mode state
  const [selectedModeId, setSelectedModeId] = useState<GameModeOption['id']>('battle_royale_squad');

  // Inventory state
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(DEFAULT_INVENTORY_ITEMS);

  // Extended settings synced with Stage 1 GraphicsManager
  const [appliedSettings, setAppliedSettings] = useState<ExtendedLobbySettings>(() =>
    loadExtendedSettings(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [settingsDraft, setSettingsDraft] = useState<ExtendedLobbySettings>(() =>
    loadExtendedSettings(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);

  // Friends & Party state
  const [friends, setFriends] = useState<FriendRecord[]>(SAMPLE_FRIENDS_DIRECTORY);
  const [partySlots, setPartySlots] = useState<PartyMemberSlot[]>(() =>
    createInitialPartySlots(localPlayer)
  );

  // Sync Slot 0 leader identity whenever Stage 2 user profile updates
  useEffect(() => {
    setPartySlots((prev) =>
      prev.map((slot, idx) =>
        idx === 0
          ? {
              ...slot,
              playerId: localPlayer.playerId,
              nickname: localPlayer.nickname,
              avatarPresetId: localPlayer.avatarPresetId,
              level: localPlayer.level,
            }
          : slot
      )
    );
  }, [localPlayer]);

  const equippedOutfitAccent = useMemo(() => {
    const equippedOutfit = inventoryItems.find((i) => i.category === 'Outfits' && i.equipped);
    return equippedOutfit?.previewAccentHex;
  }, [inventoryItems]);

  const equippedWeaponActive = useMemo(() => {
    const anyWeaponEquipped = inventoryItems.some((i) => i.category === 'Weapons' && i.equipped);
    return weaponEquipped && anyWeaponEquipped;
  }, [inventoryItems, weaponEquipped]);

  const occupiedPartyCount = useMemo(
    () => partySlots.filter((s) => s.role !== 'Empty').length,
    [partySlots]
  );

  const selectedMode =
    GAME_MODE_OPTIONS.find((m) => m.id === selectedModeId) ?? GAME_MODE_OPTIONS[2];
  const activeCharacter =
    LOBBY_CHARACTERS.find((c) => c.id === activeCharacterId) ?? LOBBY_CHARACTERS[0];
  const activeRpgClass = getRpgClassSpec(selectedRpgClassId);
  const activeDisplayLabel =
    showcaseMode === 'rpg'
      ? `${activeRpgClass.name} (${activeRpgClass.role})`
      : activeCharacter.displayName;
  const avatarPreset =
    AVATAR_PRESETS.find((p) => p.id === localPlayer.avatarPresetId) ?? AVATAR_PRESETS[0];

  const handleSaveSettings = () => {
    saveExtendedSettings(settingsDraft, window.localStorage);
    setAppliedSettings(settingsDraft);
    setSettingsFeedback('Settings saved to PlayerPrefs & URP Quality.');
    window.setTimeout(() => setSettingsFeedback(null), 2600);
  };

  const handleRestoreDefaults = () => {
    const defaults = restoreDefaultExtendedSettings(window.localStorage);
    setSettingsDraft(defaults);
    setAppliedSettings(defaults);
    setSettingsFeedback('Restored default Android Lobby settings.');
    window.setTimeout(() => setSettingsFeedback(null), 2600);
  };

  const handleSettingsDraftLive = (next: ExtendedLobbySettings) => {
    setSettingsDraft(next);
    // Live-apply graphics & sensitivity to 3D viewport immediately
    setAppliedSettings((prev) => ({
      ...prev,
      graphicsQuality: next.graphicsQuality,
      cameraSensitivity: next.cameraSensitivity,
      language: next.language,
    }));
  };

  const handleToggleInventoryEquip = (itemId: string) => {
    setInventoryItems((prev) => toggleInventoryItemEquip(prev, itemId));
  };

  const handleInviteFriend = (friend: FriendRecord): string | null => {
    let errorMsg: string | null = null;
    setPartySlots((prev) => {
      const res = inviteFriendToParty(prev, friend);
      errorMsg = res.error ?? null;
      return res.slots;
    });
    return errorMsg;
  };

  const handleKickMember = (playerId: string) => {
    setPartySlots((prev) => kickPartyMember(prev, playerId, true).slots);
  };

  const handleLeaveParty = () => {
    setPartySlots(leavePartyToSolo(localPlayer));
  };

  const lang = appliedSettings.language;

  return (
    <div className="space-y-6">
      {/* Main 3D Battle Royale Lobby Stage */}
      <section
        aria-label="3D Battle Royale Main Menu & Lobby"
        className="relative h-[560px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl sm:h-[620px]"
      >
        {/* Full-bleed WebGL 3D Scene */}
        <LobbyThreeViewport
          activeSection={activeSection}
          activeCharacterId={activeCharacterId}
          selectedRpgClassId={selectedRpgClassId}
          showcaseMode={showcaseMode}
          outfitAccentOverride={equippedOutfitAccent}
          weaponEquipped={equippedWeaponActive}
          graphicsQuality={appliedSettings.graphicsQuality}
          cameraSensitivity={appliedSettings.cameraSensitivity}
          occupiedPartySlotCount={occupiedPartyCount}
          zoomDelta={zoomDelta}
          rotationResetToken={rotationResetToken}
        />

        {/* SafeArea Landscape Container */}
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col justify-between transition-all duration-200 ${
            safeAreaPreview ? 'p-5 sm:p-8' : 'p-3 sm:p-5'
          }`}
        >
          {safeAreaPreview && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-amber-400/50"
            />
          )}

          {/* Top Bar: Player Identity HUD (left) + Camera & Zen Controls (right) */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            {!hudHidden ? (
              <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-white shadow-lg">
                {playerProfile?.avatarUrl ? (
                  <img
                    src={playerProfile.avatarUrl}
                    alt={localPlayer.nickname}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-lg border border-slate-700 object-cover"
                  />
                ) : (
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 font-display text-sm font-bold"
                    style={{ backgroundColor: avatarPreset.bgHex, color: avatarPreset.accentHex }}
                  >
                    {avatarPreset.monogram}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-sm font-bold text-white">
                      {localPlayer.nickname}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                      Lv.{localPlayer.level}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                    ID: {localPlayer.playerId} · {activeDisplayLabel}
                  </p>
                </div>
                {onOpenCharacterSystem && (
                  <button
                    type="button"
                    onClick={onOpenCharacterSystem}
                    className="ml-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
                  >
                    RPG Class
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            {/* Right Utility Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/90 p-1.5 text-slate-200 shadow-lg">
              <button
                type="button"
                aria-label="Zoom in 3D camera"
                onClick={() => setZoomDelta((z) => Math.max(-1.1, z - 0.35))}
                className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom out 3D camera"
                onClick={() => setZoomDelta((z) => Math.min(1.3, z + 0.35))}
                className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Reset camera and character angle"
                onClick={() => {
                  setZoomDelta(0);
                  setRotationResetToken((t) => t + 1);
                }}
                className="rounded-lg p-1.5 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle Android SafeArea guide"
                onClick={() => setSafeAreaPreview((v) => !v)}
                title="SafeAreaHandler preview"
                className={`rounded-lg p-1.5 transition-colors ${
                  safeAreaPreview ? 'bg-amber-500/20 text-amber-300' : 'hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setHudHidden((v) => !v)}
                aria-label={hudHidden ? 'Show HUD' : 'Hide HUD'}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold hover:bg-slate-800 hover:text-white whitespace-nowrap"
              >
                {hudHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{hudHidden ? 'Show HUD' : 'Hide HUD'}</span>
              </button>
            </div>
          </div>

          {/* Middle Section: Left Menu Rail + Right Functional Panel */}
          {!hudHidden && (
            <div className="my-2 flex min-h-0 flex-1 items-center justify-between gap-3">
              {/* Left Vertical Battle Royale Navigation */}
              <nav
                aria-label="Lobby Main Menu"
                className={`pointer-events-auto flex-col gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/90 p-2 shadow-xl ${
                  activeSection !== 'home' ? 'hidden sm:flex' : 'flex'
                }`}
              >
                {MENU_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{lang === 'ID' ? item.idLabel : item.en}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Right Active Submenu Drawer (leaves 3D character visible on center-left) */}
              {activeSection !== 'home' && (
                <div className="pointer-events-auto w-full sm:w-auto h-full max-h-[420px] min-h-0">
                  <LobbySideDrawer
                    section={activeSection}
                    onClose={() => setActiveSection('home')}
                    language={lang}
                    selectedModeId={selectedModeId}
                    onSelectMode={setSelectedModeId}
                    occupiedPartyCount={occupiedPartyCount}
                    activeCharacterId={activeCharacterId}
                    onSelectCharacter={(id) => {
                      setActiveCharacterId(id);
                      setShowcaseMode('operator');
                    }}
                    weaponEquipped={weaponEquipped}
                    onToggleWeapon={setWeaponEquipped}
                    onResetShowcasePose={() => {
                      setShowcaseMode('rpg');
                      setZoomDelta(0);
                      setRotationResetToken((t) => t + 1);
                    }}
                    inventoryItems={inventoryItems}
                    onToggleInventoryEquip={handleToggleInventoryEquip}
                    settingsDraft={settingsDraft}
                    onChangeSettingsDraft={handleSettingsDraftLive}
                    onSaveSettings={handleSaveSettings}
                    onRestoreDefaultSettings={handleRestoreDefaults}
                    settingsFeedback={settingsFeedback}
                    friends={friends}
                    onAddFriend={(f) => setFriends((prev) => addFriendToList(prev, f))}
                    onRemoveFriend={(pid) => setFriends((prev) => removeFriendFromList(prev, pid))}
                    partySlots={partySlots}
                    onInviteToParty={handleInviteFriend}
                    onKickFromParty={handleKickMember}
                    onLeaveParty={handleLeaveParty}
                  />
                </div>
              )}
            </div>
          )}

          {/* Bottom Bar: Turntable hint (left) + Selected Mode & PLAY CTA (right) */}
          {!hudHidden && (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="pointer-events-none hidden rounded-lg border border-slate-800/80 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300 sm:block">
                Drag 3D viewport to rotate {activeDisplayLabel} · Scroll to zoom · Quality:{' '}
                <span className="font-semibold text-sky-400">{appliedSettings.graphicsQuality}</span>
              </div>

              <div className="pointer-events-auto ml-auto flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSection('play')}
                  className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-left transition-colors hover:border-slate-500"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {lang === 'ID' ? 'Mode Aktif' : 'Active Mode'}
                  </p>
                  <p className="font-display text-xs font-bold text-white whitespace-nowrap">
                    {selectedMode.title} · {occupiedPartyCount}/4
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('play')}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-slate-950 shadow-lg transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{lang === 'ID' ? 'MAIN' : 'PLAY'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Stage 3 Unity C# Script & Asset Shortcuts */}
      <div className="grid gap-4 md:grid-cols-4">
        {[
          {
            title: 'Lobby & Menu Core',
            desc: 'MainMenuManager, LobbyManager, LobbyNavigation, and LobbyUIController state flow.',
            path: 'Assets/Scripts/Lobby/Managers/LobbyManager.cs',
            label: 'LobbyManager.cs',
          },
          {
            title: '3D Camera & Anti-Clip',
            desc: 'LobbyCameraController, CharacterCamera SphereCast anti-clipping, and CameraTransition.',
            path: 'Assets/Scripts/Lobby/Camera/CharacterCamera.cs',
            label: 'CharacterCamera.cs',
          },
          {
            title: '3D Character & Env',
            desc: 'CharacterManager, CharacterPreviewController, LobbyEnvironmentManager particle pooling.',
            path: 'Assets/Scripts/Lobby/Managers/CharacterManager.cs',
            label: 'CharacterManager.cs',
          },
          {
            title: 'Lobby3D Scene & Guide',
            desc: 'Lobby3DScene.unity (Build Index 3), replaceable prefabs, and CharacterSetupGuide.md.',
            path: 'Assets/Lobby/Scenes/Lobby3DScene.unity',
            label: 'Lobby3DScene.unity',
          },
        ].map((card) => (
          <div
            key={card.path}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
            </div>
            {onInspectScript && (
              <button
                type="button"
                onClick={() => onInspectScript(card.path)}
                className="mt-3 self-start text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
              >
                Inspect {card.label} →
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

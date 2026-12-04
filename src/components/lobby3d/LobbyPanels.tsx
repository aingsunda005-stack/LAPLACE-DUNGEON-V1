import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  PackageOpen,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { AVATAR_PRESETS } from '../../utils/accountLogic';
import {
  ExtendedLobbySettings,
  filterInventoryItems,
  filterShopItems,
  FriendRecord,
  GAME_MODE_OPTIONS,
  GameModeOption,
  InventoryCategory,
  InventoryItem,
  isValidTenDigitPlayerId,
  LOBBY_CHARACTERS,
  LobbyCharacterSpec,
  LobbySection,
  PartyMemberSlot,
  ShopCategory,
  SHOP_CATALOG_ITEMS,
} from '../../utils/lobbyLogic';
import { GraphicsQualityPreset, QUALITY_PRESET_SPECS } from '../../utils/unitySimulatorLogic';

interface LobbySideDrawerProps {
  section: Exclude<LobbySection, 'home'>;
  onClose: () => void;
  language: 'EN' | 'ID';

  // Play mode
  selectedModeId: GameModeOption['id'];
  onSelectMode: (id: GameModeOption['id']) => void;
  occupiedPartyCount: number;

  // Character
  activeCharacterId: LobbyCharacterSpec['id'];
  onSelectCharacter: (id: LobbyCharacterSpec['id']) => void;
  weaponEquipped: boolean;
  onToggleWeapon: (equipped: boolean) => void;
  onResetShowcasePose: () => void;

  // Inventory
  inventoryItems: InventoryItem[];
  onToggleInventoryEquip: (itemId: string) => void;

  // Settings
  settingsDraft: ExtendedLobbySettings;
  onChangeSettingsDraft: (next: ExtendedLobbySettings) => void;
  onSaveSettings: () => void;
  onRestoreDefaultSettings: () => void;
  settingsFeedback: string | null;

  // Friends & Party
  friends: FriendRecord[];
  onAddFriend: (friend: FriendRecord) => void;
  onRemoveFriend: (playerId: string) => void;
  partySlots: PartyMemberSlot[];
  onInviteToParty: (friend: FriendRecord) => string | null;
  onKickFromParty: (playerId: string) => void;
  onLeaveParty: () => void;
}

const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'All',
  'Outfits',
  'Weapons',
  'Backpacks',
  'Emotes',
];

const SHOP_CATEGORIES: ShopCategory[] = [
  'All',
  'Bundles',
  'Operators',
  'WeaponSkins',
  'Gear',
];

function MiniAvatar({ presetId, label }: { presetId?: string; label: string }) {
  const preset = AVATAR_PRESETS.find((p) => p.id === presetId) ?? AVATAR_PRESETS[0];
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 font-display text-xs font-bold"
      style={{ backgroundColor: preset.bgHex, color: preset.accentHex }}
      aria-label={`${label} avatar`}
    >
      {preset.monogram}
    </span>
  );
}

export function LobbySideDrawer(props: LobbySideDrawerProps) {
  const {
    section,
    onClose,
    language,
    selectedModeId,
    onSelectMode,
    occupiedPartyCount,
    activeCharacterId,
    onSelectCharacter,
    weaponEquipped,
    onToggleWeapon,
    onResetShowcasePose,
    inventoryItems,
    onToggleInventoryEquip,
    settingsDraft,
    onChangeSettingsDraft,
    onSaveSettings,
    onRestoreDefaultSettings,
    settingsFeedback,
    friends,
    onAddFriend,
    onRemoveFriend,
    partySlots,
    onInviteToParty,
    onKickFromParty,
    onLeaveParty,
  } = props;

  // Play mode preparation state (Stage 4 handoff)
  const [prepState, setPrepState] = useState<'idle' | 'loading' | 'ready'>('idle');
  const [prepProgress, setPrepProgress] = useState(0);

  // Inventory local filter & inspect
  const [invCategory, setInvCategory] = useState<InventoryCategory>('All');
  const [selectedInvId, setSelectedInvId] = useState<string>(inventoryItems[0]?.id ?? '');
  const [showEmptyInventory, setShowEmptyInventory] = useState(false);

  // Shop local filter & inspect
  const [shopCategory, setShopCategory] = useState<ShopCategory>('All');
  const [selectedShopId, setSelectedShopId] = useState<string>(SHOP_CATALOG_ITEMS[0].id);

  // Friends search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<FriendRecord | null>(null);
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [previewFriend, setPreviewFriend] = useState<FriendRecord | null>(null);
  const [partyFeedback, setPartyFeedback] = useState<string | null>(null);

  useEffect(() => {
    setPrepState('idle');
    setPrepProgress(0);
    setPartyFeedback(null);
  }, [section]);

  useEffect(() => {
    if (prepState !== 'loading') return;
    const timer = window.setInterval(() => {
      setPrepProgress((prev) => {
        const next = Math.min(100, prev + 16);
        if (next >= 100) {
          window.clearInterval(timer);
          setPrepState('ready');
        }
        return next;
      });
    }, 85);
    return () => window.clearInterval(timer);
  }, [prepState]);

  const titles: Record<Exclude<LobbySection, 'home'>, string> = {
    play: language === 'ID' ? 'Mode Pertandingan' : 'Deployment Mode',
    character: language === 'ID' ? 'Karakter 3D' : 'Character Showcase',
    inventory: language === 'ID' ? 'Inventaris' : 'Inventory',
    shop: language === 'ID' ? 'Toko (Preview)' : 'Shop Showcase',
    settings: language === 'ID' ? 'Pengaturan' : 'Settings',
    friends: language === 'ID' ? 'Daftar Teman' : 'Friends',
    party: language === 'ID' ? 'Skuad Party' : 'Party Squad',
  };

  const activeCharacter =
    LOBBY_CHARACTERS.find((c) => c.id === activeCharacterId) ?? LOBBY_CHARACTERS[0];

  const handleFriendSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchResult(null);
    setSearchStatus(null);

    if (!trimmed) {
      setSearchStatus('Enter a 10-digit Player ID (e.g., 1000012458) or nickname.');
      return;
    }

    // Check already added friends or known directory first
    const localMatch = friends.find(
      (f) => f.playerId === trimmed || f.nickname.toLowerCase() === trimmed.toLowerCase()
    );
    if (localMatch) {
      setSearchResult(localMatch);
      setSearchStatus('Matched player in your Friends roster.');
      return;
    }

    if (isValidTenDigitPlayerId(trimmed)) {
      if (auth.currentUser) {
        setSearching(true);
        try {
          const idSnap = await getDoc(doc(db, 'playerIds', trimmed));
          if (idSnap.exists()) {
            const uid = String((idSnap.data() as { uid?: string }).uid || '');
            if (uid) {
              const userSnap = await getDoc(doc(db, 'users', uid));
              if (userSnap.exists()) {
                const u = userSnap.data() as {
                  nickname?: string;
                  avatarPresetId?: string;
                  avatarUrl?: string;
                  accountLevel?: number;
                };
                setSearchResult({
                  playerId: trimmed,
                  nickname: u.nickname || `Player_${trimmed.slice(-4)}`,
                  avatarPresetId: u.avatarPresetId || 'tactical_cyan',
                  avatarUrl: u.avatarUrl || '',
                  level: u.accountLevel || 1,
                  status: 'Online',
                  characterId: 'vanguard_01',
                  source: 'firestore',
                });
                setSearchStatus('Found verified Firebase account.');
                setSearching(false);
                return;
              }
            }
          }
          setSearchStatus(`No Firestore account found for Player ID ${trimmed}.`);
        } catch {
          setSearchStatus('Firestore lookup requires an active signed-in session with read access.');
        } finally {
          setSearching(false);
        }
        return;
      }

      // Deterministic unregistered lookup preview if signed out
      setSearchResult({
        playerId: trimmed,
        nickname: `Operator_${trimmed.slice(-4)}`,
        avatarPresetId: 'tactical_cyan',
        level: 4,
        status: 'Online',
        characterId: 'vanguard_01',
        source: 'directory',
      });
      setSearchStatus('Player ID format valid. Sign in via Account System to resolve live Firestore profiles.');
      return;
    }

    setSearchStatus('Enter a valid 10-digit Player ID (starts with 1–9) to add a new player.');
  };

  return (
    <aside
      aria-label={`${titles[section]} panel`}
      className="flex h-full w-full flex-col rounded-xl border border-slate-700/90 bg-slate-950/92 text-slate-100 shadow-2xl sm:w-[370px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
          {titles[section]}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {section === 'play' && (
          <div className="space-y-3">
            <p className="text-slate-400">
              Select a deployment mode. Matchmaking &amp; arena gameplay connect in Stage 4.
            </p>
            <div className="space-y-2">
              {GAME_MODE_OPTIONS.map((mode) => {
                const active = selectedModeId === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      onSelectMode(mode.id);
                      setPrepState('idle');
                    }}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-sky-500 bg-sky-950/50 text-white'
                        : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold">{mode.title}</span>
                      <span className="font-mono text-[11px] text-sky-400 tabular-nums">
                        Max {mode.maxTeamSize}P
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{mode.subtitle}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Map: {mode.mapName}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Active Squad Roster</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {occupiedPartyCount} / 4
                </span>
              </div>

              {prepState === 'idle' && (
                <button
                  type="button"
                  onClick={() => {
                    setPrepProgress(0);
                    setPrepState('loading');
                  }}
                  className="mt-3 w-full rounded-lg bg-amber-500 px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-slate-950 transition-colors hover:bg-amber-400"
                >
                  Prepare Deployment
                </button>
              )}

              {prepState === 'loading' && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-sky-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Validating Lobby Assets &amp; Squad...
                    </span>
                    <span className="font-mono tabular-nums">{prepProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all duration-75"
                      style={{ width: `${prepProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {prepState === 'ready' && (
                <div className="mt-3 rounded-md border border-emerald-500/40 bg-emerald-950/40 p-2.5 text-[11px] text-emerald-200">
                  Mode <strong className="text-white">{selectedModeId}</strong> validated. Ready for Stage 4 Matchmaking &amp; Gameplay scene transition.
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'character' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {LOBBY_CHARACTERS.map((char) => {
                const selected = char.id === activeCharacterId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      selected
                        ? 'border-sky-500 bg-sky-950/50 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-xs font-bold">{char.displayName}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: char.accentColor }}
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{char.roleTitle}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-white">
                  {activeCharacter.displayName}
                </h4>
                <span className="text-[11px] font-medium text-sky-400">
                  {activeCharacter.roleTitle}
                </span>
              </div>
              <p className="leading-relaxed text-slate-300">{activeCharacter.biography}</p>
              <p className="text-[11px] text-slate-400">
                Signature Weapon:{' '}
                <span className="font-semibold text-slate-200">
                  {activeCharacter.signatureWeaponName}
                </span>
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onToggleWeapon(!weaponEquipped)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    weaponEquipped
                      ? 'border-sky-500 bg-sky-950/60 text-sky-200'
                      : 'border-slate-700 bg-slate-800 text-slate-300'
                  }`}
                >
                  {weaponEquipped ? 'Stance: Weapon Ready' : 'Stance: Unarmed Idle'}
                </button>
                <button
                  type="button"
                  onClick={onResetShowcasePose}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Turn</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {section === 'inventory' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {INVENTORY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setInvCategory(cat);
                      setShowEmptyInventory(false);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      invCategory === cat && !showEmptyInventory
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowEmptyInventory((v) => !v)}
                className="text-[11px] font-medium text-slate-400 underline hover:text-slate-200"
              >
                {showEmptyInventory ? 'Show Items' : 'Empty View'}
              </button>
            </div>

            {showEmptyInventory ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/60 px-4 py-8 text-center">
                <PackageOpen className="h-7 w-7 text-slate-500" />
                <p className="mt-2 font-display text-sm font-semibold text-slate-200">
                  Empty Inventory
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  No unlocked items in this backend bucket yet. Ready for Stage 4 database synchronization.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {filterInventoryItems(inventoryItems, invCategory).map((item) => {
                    const selected = item.id === selectedInvId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedInvId(item.id)}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          selected
                            ? 'border-sky-500 bg-slate-800 text-white'
                            : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.previewAccentHex }}
                          />
                          {item.equipped && (
                            <span className="text-[10px] font-bold uppercase text-emerald-400">
                              Equipped
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 font-display text-xs font-semibold">{item.name}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {item.category} · {item.rarity}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {(() => {
                  const detail =
                    inventoryItems.find((i) => i.id === selectedInvId) ?? inventoryItems[0];
                  if (!detail) return null;
                  return (
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-xs font-bold text-white">{detail.name}</h4>
                        <span className="text-[11px] text-slate-400">{detail.rarity}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{detail.description}</p>
                      <button
                        type="button"
                        onClick={() => onToggleInventoryEquip(detail.id)}
                        className={`mt-2.5 w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          detail.equipped
                            ? 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                            : 'bg-sky-600 text-white hover:bg-sky-500'
                        }`}
                      >
                        {detail.equipped ? 'Unequip Preview' : 'Equip & Preview on 3D Model'}
                      </button>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {section === 'shop' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {SHOP_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setShopCategory(cat)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    shopCategory === cat
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filterShopItems(SHOP_CATALOG_ITEMS, shopCategory).map((item) => {
                const selected = item.id === selectedShopId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedShopId(item.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      selected
                        ? 'border-amber-500/70 bg-slate-800/90 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold">{item.title}</span>
                      <span className="font-mono text-[11px] text-amber-300 whitespace-nowrap">
                        {item.pricePlaceholder}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{item.description}</p>
                  </button>
                );
              })}
            </div>

            <p className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-[11px] text-slate-400">
              Shop items show cosmetic structure and price placeholders only; commerce transactions are intentionally excluded in Stage 3.
            </p>
          </div>
        )}

        {section === 'settings' && (
          <div className="space-y-4">
            {/* Graphics Quality synced with Stage 1 GraphicsManager */}
            <div>
              <label className="block font-display text-xs font-semibold text-white">
                URP Graphics Quality (Stage 1 Sync)
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(['Low', 'Medium', 'High'] as GraphicsQualityPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onChangeSettingsDraft({ ...settingsDraft, graphicsQuality: preset })
                    }
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                      settingsDraft.graphicsQuality === preset
                        ? 'border-sky-500 bg-sky-950/60 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Active URP: {QUALITY_PRESET_SPECS[settingsDraft.graphicsQuality].urpAssetName} · Scale{' '}
                {QUALITY_PRESET_SPECS[settingsDraft.graphicsQuality].renderScale.toFixed(2)}x
              </p>
            </div>

            {/* Resolution */}
            <div>
              <label className="block font-display text-xs font-semibold text-white">
                Render Resolution
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(['720p', '900p', '1080p'] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() =>
                      onChangeSettingsDraft({ ...settingsDraft, resolutionScale: res })
                    }
                    className={`rounded-lg border px-2 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      settingsDraft.resolutionScale === res
                        ? 'border-sky-500 bg-sky-950/60 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>

            {/* Audio sliders */}
            <div className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              {[
                { key: 'masterVolume' as const, label: 'Master Volume' },
                { key: 'musicVolume' as const, label: 'Lobby Music' },
                { key: 'sfxVolume' as const, label: 'SFX Volume' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {settingsDraft[key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={label}
                    min={0}
                    max={100}
                    value={settingsDraft[key]}
                    onChange={(e) =>
                      onChangeSettingsDraft({
                        ...settingsDraft,
                        [key]: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-sky-500"
                  />
                </div>
              ))}
            </div>

            {/* Camera Sensitivity */}
            <div>
              <div className="flex justify-between text-[11px]">
                <label htmlFor="lobby-cam-sens" className="font-semibold text-white">
                  Camera Orbit Sensitivity
                </label>
                <span className="font-mono text-sky-300 tabular-nums">
                  {settingsDraft.cameraSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                id="lobby-cam-sens"
                type="range"
                min={0.4}
                max={2.0}
                step={0.1}
                value={settingsDraft.cameraSensitivity}
                onChange={(e) =>
                  onChangeSettingsDraft({
                    ...settingsDraft,
                    cameraSensitivity: Number(e.target.value),
                  })
                }
                className="mt-1 w-full accent-sky-500"
              />
            </div>

            {/* Language */}
            <div>
              <span className="block font-display text-xs font-semibold text-white">Language</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['EN', 'ID'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onChangeSettingsDraft({ ...settingsDraft, language: lang })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      settingsDraft.language === lang
                        ? 'border-sky-500 bg-sky-950/60 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lang === 'EN' ? 'English (EN)' : 'Indonesia (ID)'}
                  </button>
                ))}
              </div>
            </div>

            {settingsFeedback && (
              <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-2 text-[11px] text-emerald-200">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{settingsFeedback}</span>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onSaveSettings}
                className="flex-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Save Settings
              </button>
              <button
                type="button"
                onClick={onRestoreDefaultSettings}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
              >
                Restore Default
              </button>
            </div>
          </div>
        )}

        {section === 'friends' && (
          <div className="space-y-3">
            <form onSubmit={handleFriendSearch} noValidate className="flex gap-1.5">
              <input
                type="text"
                aria-label="Search Player ID or Nickname"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Player ID (e.g. 1000012458)"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={searching}
                aria-label="Search player"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                {searching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
              </button>
            </form>

            {searchStatus && <p className="text-[11px] text-slate-400">{searchStatus}</p>}

            {searchResult && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-sky-500/50 bg-sky-950/30 p-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <MiniAvatar presetId={searchResult.avatarPresetId} label={searchResult.nickname} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{searchResult.nickname}</p>
                    <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                      ID: {searchResult.playerId} · Lv.{searchResult.level}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAddFriend(searchResult);
                    setSearchResult(null);
                    setSearchQuery('');
                    setSearchStatus(`Added ${searchResult.nickname} to Friends list.`);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            )}

            {partyFeedback && (
              <div className="rounded-lg border border-sky-500/40 bg-sky-950/40 px-2.5 py-2 text-[11px] text-sky-200">
                {partyFeedback}
              </div>
            )}

            {previewFriend && (
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-white">
                    Profile Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewFriend(null)}
                    className="text-[11px] text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <p className="text-slate-200">
                  {previewFriend.nickname} · Level {previewFriend.level}
                </p>
                <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                  Player ID: {previewFriend.playerId} · Status: {previewFriend.status}
                </p>
              </div>
            )}

            <div className="space-y-2">
              {friends.length === 0 ? (
                <p className="py-4 text-center text-slate-500">No friends added yet.</p>
              ) : (
                friends.map((friend) => (
                  <div
                    key={friend.playerId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewFriend(friend)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <MiniAvatar presetId={friend.avatarPresetId} label={friend.nickname} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{friend.nickname}</p>
                        <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {friend.playerId} ·{' '}
                          <span
                            className={
                              friend.status === 'Online'
                                ? 'text-emerald-400'
                                : friend.status === 'In Lobby'
                                  ? 'text-amber-300'
                                  : 'text-slate-500'
                            }
                          >
                            {friend.status}
                          </span>
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const err = onInviteToParty(friend);
                          setPartyFeedback(
                            err || `Invited ${friend.nickname} to your Party Squad.`
                          );
                        }}
                        className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-sky-300 hover:bg-slate-700"
                      >
                        Invite
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFriend(friend.playerId)}
                        aria-label={`Remove ${friend.nickname}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-950/60 hover:text-red-300"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {section === 'party' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                Squad Slots ({occupiedPartyCount}/4)
              </span>
              {occupiedPartyCount > 1 && (
                <button
                  type="button"
                  onClick={onLeaveParty}
                  className="font-semibold text-red-300 hover:underline"
                >
                  Leave Party
                </button>
              )}
            </div>

            <div className="space-y-2">
              {partySlots.map((slot) => (
                <div
                  key={slot.slotIndex}
                  className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 ${
                    slot.role === 'Empty'
                      ? 'border-dashed border-slate-800 bg-slate-900/40'
                      : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  {slot.role === 'Empty' ? (
                    <div className="flex w-full items-center justify-between text-slate-500">
                      <span>Empty Slot #{slot.slotIndex + 1}</span>
                      <span className="text-[10px]">Ready for Invite</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <MiniAvatar presetId={slot.avatarPresetId} label={slot.nickname || 'Player'} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold text-white">{slot.nickname}</p>
                            {slot.role === 'Leader' && (
                              <Shield className="h-3 w-3 shrink-0 text-amber-400" />
                            )}
                          </div>
                          <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                            {slot.role} · ID {slot.playerId}
                          </p>
                        </div>
                      </div>
                      {slot.role === 'Member' && slot.playerId && (
                        <button
                          type="button"
                          onClick={() => onKickFromParty(slot.playerId!)}
                          className="shrink-0 rounded-md border border-red-900/60 bg-red-950/40 px-2 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-900/50"
                        >
                          Kick
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Invite Friends into Squad */}
            <div className="border-t border-slate-800 pt-3">
              <p className="mb-2 font-display text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Invite Friend
              </p>
              <div className="space-y-1.5">
                {friends.slice(0, 3).map((friend) => {
                  const alreadyIn = partySlots.some((s) => s.playerId === friend.playerId);
                  return (
                    <div
                      key={friend.playerId}
                      className="flex items-center justify-between rounded-md bg-slate-900/80 px-2.5 py-1.5"
                    >
                      <span className="truncate text-slate-200">{friend.nickname}</span>
                      <button
                        type="button"
                        disabled={alreadyIn || occupiedPartyCount >= 4}
                        onClick={() => {
                          const err = onInviteToParty(friend);
                          setPartyFeedback(err);
                        }}
                        className="rounded px-2 py-0.5 text-[11px] font-semibold text-sky-400 hover:bg-slate-800 disabled:opacity-40"
                      >
                        {alreadyIn ? 'In Squad' : 'Invite'}
                      </button>
                    </div>
                  );
                })}
              </div>
              {partyFeedback && <p className="mt-2 text-[11px] text-amber-300">{partyFeedback}</p>}
            </div>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="border-t border-slate-800 px-4 py-2.5 text-[11px] text-slate-500 flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-sky-400 shrink-0" />
        <span className="truncate">
          {section === 'character'
            ? 'Drag 3D character to rotate 360°'
            : 'Lobby3DScene · SafeArea Landscape HUD'}
        </span>
      </div>
    </aside>
  );
}

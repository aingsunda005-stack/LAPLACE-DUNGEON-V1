import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Backpack,
  Code2,
  Coins,
  Filter,
  Flame,
  Hammer,
  Heart,
  Lock,
  PackagePlus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Split,
  Star,
  Swords,
  Trash2,
  Unlock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  fetchInventoryLoadoutFromFirestore,
  fetchLatestProfile,
  PlayerProfileRecord,
  saveInventoryLoadoutToFirestore,
} from '../../services/accountService';
import {
  CharacterAnimationState,
  RPG_CHARACTER_CLASSES,
  RpgClassId,
} from '../../utils/characterSystemLogic';
import {
  ACCESSORY_SLOT_ORDER,
  ALL_EQUIPMENT_SLOTS,
  compareEquipmentItems,
  computeItemInstanceStats,
  computeTotalCharacterStats,
  computeUpgradeSpec,
  createStarterInventorySnapshot,
  EQUIPMENT_SKIN_CATALOG,
  EquipmentSlotType,
  filterAndSortInventory,
  ITEM_CATALOG,
  ItemCategory,
  InventoryItemInstance,
  InventorySortMode,
  LootDistributionMode,
  LootSourceTier,
  PlayerInventorySnapshot,
  RARITY_CONFIG_MAP,
  RolledLootOutcome,
  UpgradeAttemptRecord,
  validateCanEquipItem,
} from '../../utils/inventoryLogic';
import { EquipmentPreviewViewport, EquipmentVfxPulse } from './EquipmentPreviewViewport';

interface InventoryWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onSelectRpgClass: (classId: RpgClassId) => Promise<void> | void;
  onInspectScript: (scriptPath: string) => void;
}

type StudioSubTab = 'bag' | 'stats' | 'upgrade' | 'skins' | 'loot';

const CATEGORIES: Array<ItemCategory | 'All'> = [
  'All',
  'Weapons',
  'Armor',
  'Helmet',
  'Gloves',
  'Boots',
  'Accessories',
  'Consumables',
  'Materials',
  'UpgradeMaterials',
  'QuestItems',
];

const SORT_OPTIONS: Array<{ id: InventorySortMode; label: string }> = [
  { id: 'RarityDesc', label: 'Rarity (High → Low)' },
  { id: 'Category', label: 'Category' },
  { id: 'RequiredLevelDesc', label: 'Required Level' },
  { id: 'NameAsc', label: 'Name (A → Z)' },
  { id: 'QuantityDesc', label: 'Quantity' },
];

const STAGE9_SCRIPT_LINKS = [
  { path: 'Assets/Scripts/Inventory/Core/InventoryManager.cs', label: 'InventoryManager.cs' },
  { path: 'Assets/Scripts/Inventory/Core/InventoryValidator.cs', label: 'InventoryValidator.cs' },
  { path: 'Assets/Scripts/Inventory/Equipment/EquipmentManager.cs', label: 'EquipmentManager.cs' },
  { path: 'Assets/Scripts/Inventory/Equipment/WeaponManager.cs', label: 'WeaponManager.cs' },
  { path: 'Assets/Scripts/Inventory/Upgrade/EquipmentUpgradeManager.cs', label: 'EquipmentUpgradeManager.cs' },
  { path: 'Assets/Scripts/Inventory/Loot/LootDistributionManager.cs', label: 'LootDistributionManager.cs' },
  { path: 'Assets/Scripts/Inventory/Skins/EquipmentSkinManager.cs', label: 'EquipmentSkinManager.cs' },
  { path: 'Assets/Scripts/Inventory/Synchronization/InventoryNetworkSync.cs', label: 'InventoryNetworkSync.cs' },
  { path: 'Assets/Scripts/Inventory/Synchronization/EquipmentNetworkSync.cs', label: 'EquipmentNetworkSync.cs' },
  { path: 'Assets/Scripts/Inventory/Utilities/ItemStatCalculator.cs', label: 'ItemStatCalculator.cs' },
  { path: 'InventorySystemDocumentation.md', label: 'InventorySystemDocumentation.md' },
  { path: 'InventoryTestingGuide.md', label: 'InventoryTestingGuide.md (19 Cases)' },
];

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/multiplayer`;
}

export function InventoryWorkspace({
  selectedRpgClassId,
  onSelectRpgClass,
  onInspectScript,
}: InventoryWorkspaceProps) {
  const [subTab, setSubTab] = useState<StudioSubTab>('bag');
  const [accountProfile, setAccountProfile] = useState<PlayerProfileRecord | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [wsStatusText, setWsStatusText] = useState('Connecting to authoritative inventory server...');
  const [actionFeedback, setActionFeedback] = useState<{ tone: 'info' | 'error' | 'ok'; text: string } | null>(null);

  const [inventory, setInventory] = useState<PlayerInventorySnapshot>(() =>
    createStarterInventorySnapshot('1000018842', selectedRpgClassId, 12)
  );
  const [selectedInstanceId, setSelectedInstanceId] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<InventorySortMode>('RarityDesc');
  const [moveTargetSlot, setMoveTargetSlot] = useState<number>(0);

  // Upgrade state
  const [useProtectionSigil, setUseProtectionSigil] = useState(true);
  const [lastUpgradeRecord, setLastUpgradeRecord] = useState<UpgradeAttemptRecord | null>(null);

  // Loot lab state
  const [lootSourceTier, setLootSourceTier] = useState<LootSourceTier>('FinalBoss');
  const [lootDifficulty, setLootDifficulty] = useState<'Normal' | 'Hard' | 'Nightmare'>('Normal');
  const [lootMode, setLootMode] = useState<LootDistributionMode>('PersonalLoot');
  const [rolledDrops, setRolledDrops] = useState<RolledLootOutcome[]>([]);

  // 3D Preview state
  const [previewAnim, setPreviewAnim] = useState<CharacterAnimationState>('LobbyIdle');
  const [vfxPulse, setVfxPulse] = useState<EquipmentVfxPulse | null>(null);
  const [cameraResetToken, setCameraResetToken] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const triggerVfx = useCallback((colorHex: string, kind: 'skill' | 'ultimate' | 'levelup') => {
    setVfxPulse({ token: Date.now() + Math.random(), colorHex, kind });
  }, []);

  const persistSnapshotToFirestore = useCallback(
    async (snap: PlayerInventorySnapshot) => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const lockedIds = snap.slots.filter((s) => s.isLocked).map((s) => s.itemId);
        const favIds = snap.slots.filter((s) => s.isFavorite).map((s) => s.itemId);
        await saveInventoryLoadoutToFirestore(user.uid, snap.playerId, {
          characterId: snap.characterId,
          maxAccessorySlots: snap.maxAccessorySlots,
          lockedItemIds: lockedIds,
          favoriteItemIds: favIds,
          appliedWeaponSkinId: snap.appliedSkinBySlot.Weapon ?? '',
          appliedArmorSkinId: snap.appliedSkinBySlot.Armor ?? '',
        });
      } catch {
        // Authoritative WS state remains intact when Firestore offline or unconfigured
      }
    },
    []
  );

  // Sync Firebase Stage 2 Profile & Loadout
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [profile, savedLoadout] = await Promise.all([
          fetchLatestProfile(user.uid),
          fetchInventoryLoadoutFromFirestore(user.uid),
        ]);
        if (!active) return;
        if (profile) {
          setAccountProfile(profile);
        }
        if (savedLoadout) {
          setInventory((prev) => ({
            ...prev,
            characterId: savedLoadout.characterId,
            maxAccessorySlots: savedLoadout.maxAccessorySlots,
            appliedSkinBySlot: {
              ...prev.appliedSkinBySlot,
              ...(savedLoadout.appliedWeaponSkinId ? { Weapon: savedLoadout.appliedWeaponSkinId } : {}),
              ...(savedLoadout.appliedArmorSkinId ? { Armor: savedLoadout.appliedArmorSkinId } : {}),
            },
          }));
        }
      } catch {
        // Ignore offline Firestore read failure
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setActionFeedback({ tone: 'error', text: 'Authoritative server reconnecting. Retry in a moment.' });
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  // Connect & Authenticate to Authoritative Multiplayer/Inventory WebSocket
  useEffect(() => {
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        const pid = accountProfile?.playerId ?? '1000018842';
        const nick = accountProfile?.nickname ?? 'AetherVanguard';
        const lvl = accountProfile?.accountLevel ?? 14;
        ws.send(
          JSON.stringify({
            type: 'auth:login',
            playerId: pid,
            nickname: nick,
            avatarPresetId: accountProfile?.avatarPresetId ?? 'preset_sentinel',
            characterId: selectedRpgClassId,
            level: lvl,
            region: 'ap-southeast',
            firebaseUid: auth.currentUser?.uid,
          })
        );
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const msgType = String(data.type ?? '');

        if (msgType === 'auth:ok') {
          setWsConnected(true);
          setWsStatusText('Connected (Server Authoritative)');
          if (data.inventory) {
            setInventory(data.inventory as PlayerInventorySnapshot);
          }
          return;
        }

        if (msgType === 'inventory:state') {
          const nextInv = data.inventory as PlayerInventorySnapshot;
          setInventory(nextInv);
          void persistSnapshotToFirestore(nextInv);
          return;
        }

        if (msgType === 'inventory:consumed') {
          const nextInv = data.inventory as PlayerInventorySnapshot;
          setInventory(nextInv);
          const itemName = String(data.itemName ?? 'Consumable');
          setActionFeedback({ tone: 'ok', text: `Used ${itemName}.` });
          triggerVfx('#10b981', 'skill');
          return;
        }

        if (msgType === 'inventory:upgrade_result') {
          const nextInv = data.inventory as PlayerInventorySnapshot;
          const record = data.record as UpgradeAttemptRecord;
          setInventory(nextInv);
          setLastUpgradeRecord(record);
          void persistSnapshotToFirestore(nextInv);
          if (record.success) {
            setActionFeedback({
              tone: 'ok',
              text: `Forge Success! ${record.itemName} upgraded to +${record.toLevel}.`,
            });
            triggerVfx('#f59e0b', 'levelup');
          } else {
            setActionFeedback({
              tone: 'error',
              text: record.protectedUsed
                ? `Forge failed on ${record.itemName}. Protection Sigil preserved +${record.toLevel}.`
                : `Forge failed on ${record.itemName} (level now +${record.toLevel}).`,
            });
          }
          return;
        }

        if (msgType === 'inventory:error') {
          setActionFeedback({ tone: 'error', text: String(data.message ?? 'Action rejected by server.') });
          return;
        }

        if (msgType === 'loot:rolled') {
          const drops = (data.drops as RolledLootOutcome[]) ?? [];
          setRolledDrops(drops);
          setActionFeedback({
            tone: 'info',
            text: `Server rolled ${drops.length} drop(s) using ${drops[0]?.distributionMode ?? 'PersonalLoot'}.`,
          });
          triggerVfx('#8b5cf6', 'skill');
          return;
        }

        if (msgType === 'loot:claimed_ok') {
          const claimedDrop = data.drop as RolledLootOutcome;
          const nextInv = data.inventory as PlayerInventorySnapshot;
          setInventory(nextInv);
          setRolledDrops((prev) => prev.map((d) => (d.dropId === claimedDrop.dropId ? claimedDrop : d)));
          setActionFeedback({
            tone: 'ok',
            text: `Claimed ${claimedDrop.itemName} x${claimedDrop.quantity}${claimedDrop.goldReward > 0 ? ` + ${claimedDrop.goldReward} Gold` : ''}.`,
          });
          triggerVfx('#38bdf8', 'ultimate');
          void persistSnapshotToFirestore(nextInv);
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        setWsStatusText('Disconnected — reconnecting...');
        reconnectTimerRef.current = window.setTimeout(connect, 2200);
      };
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [accountProfile, selectedRpgClassId, persistSnapshotToFirestore, triggerVfx]);

  const totalStats = useMemo(() => computeTotalCharacterStats(inventory), [inventory]);

  const filteredBagItems = useMemo(
    () => filterAndSortInventory(inventory.slots, categoryFilter, searchQuery, sortMode),
    [inventory.slots, categoryFilter, searchQuery, sortMode]
  );

  const selectedItem = useMemo(() => {
    const inBag = inventory.slots.find((s) => s.instanceId === selectedInstanceId);
    if (inBag) return inBag;
    for (const slot of ALL_EQUIPMENT_SLOTS) {
      const eq = inventory.equippedBySlot[slot];
      if (eq && eq.instanceId === selectedInstanceId) return eq;
    }
    return filteredBagItems[0] ?? inventory.equippedBySlot.Weapon ?? null;
  }, [inventory, selectedInstanceId, filteredBagItems]);

  const selectedCatalog = selectedItem ? ITEM_CATALOG[selectedItem.itemId] : undefined;
  const selectedIsEquipped = Boolean(
    selectedItem &&
      ALL_EQUIPMENT_SLOTS.some((slot) => inventory.equippedBySlot[slot]?.instanceId === selectedItem.instanceId)
  );
  const selectedComputedStats = useMemo(
    () => computeItemInstanceStats(selectedItem),
    [selectedItem]
  );
  const comparisonDelta = useMemo(() => {
    if (!selectedItem || !selectedCatalog?.equipSlot || selectedIsEquipped) return null;
    const equippedInSlot = inventory.equippedBySlot[selectedCatalog.equipSlot];
    return compareEquipmentItems(selectedItem, equippedInSlot);
  }, [selectedItem, selectedCatalog, selectedIsEquipped, inventory.equippedBySlot]);

  const selectedEquipCheck = useMemo(() => {
    if (!selectedItem) return { valid: false, reason: 'No item selected' };
    return validateCanEquipItem(inventory, selectedItem);
  }, [inventory, selectedItem]);

  const selectedUpgradeSpec = useMemo(
    () => (selectedItem ? computeUpgradeSpec(selectedItem) : null),
    [selectedItem]
  );

  const bagForgeStones = useMemo(
    () =>
      inventory.slots
        .filter((s) => s.itemId === 'upg_forge_stone')
        .reduce((acc, s) => acc + s.quantity, 0),
    [inventory.slots]
  );

  const bagProtectionSigils = useMemo(
    () =>
      inventory.slots
        .filter((s) => s.itemId === 'upg_protection_charm')
        .reduce((acc, s) => acc + s.quantity, 0),
    [inventory.slots]
  );

  const handleEquip = (instanceId: string) => {
    if (sendWs({ type: 'inventory:equip', instanceId })) {
      triggerVfx('#3b82f6', 'skill');
      setPreviewAnim('Skill1');
      window.setTimeout(() => setPreviewAnim('LobbyIdle'), 850);
    }
  };

  const handleUnequip = (slotType: EquipmentSlotType) => {
    sendWs({ type: 'inventory:unequip', slotType });
  };

  const handleSetLevel = (lvl: number) => {
    const clamped = Math.max(1, Math.min(60, lvl));
    setInventory((prev) => ({ ...prev, characterLevel: clamped }));
    sendWs({ type: 'inventory:set_level', level: clamped });
  };

  const handleUpgrade = () => {
    if (!selectedItem) return;
    const txId = `tx_upg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    sendWs({
      type: 'inventory:upgrade',
      instanceId: selectedItem.instanceId,
      useProtection: useProtectionSigil,
      txId,
    });
  };

  const handleRollLoot = () => {
    sendWs({
      type: 'loot:simulate_drop',
      sourceTier: lootSourceTier,
      difficulty: lootDifficulty,
      distributionMode: lootMode,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Operator & Authority Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Backpack className="h-5 w-5 text-blue-700" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Stage 9: RPG Inventory &amp; Equipment Studio
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Server-authoritative bag storage, 7 weapon archetypes, 4 armor slots, configurable accessory cap (2–5), Forge Upgrades (+20), Cosmetic Skins, and Party Loot anti-duplication.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 tabular-nums">
              <Coins className="h-4 w-4 text-amber-600" />
              <span>{inventory.gold.toLocaleString()} Gold</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              {wsConnected ? (
                <Wifi className="h-4 w-4 text-emerald-600" />
              ) : (
                <WifiOff className="h-4 w-4 text-amber-600" />
              )}
              <span>{wsStatusText}</span>
            </div>
          </div>
        </div>

        {/* Class & Level Bar for Required Level / Class Validation */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Class:
            </span>
            {RPG_CHARACTER_CLASSES.map((cls) => {
              const active = selectedRpgClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => void onSelectRpgClass(cls.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <span>Char Level:</span>
              <input
                type="number"
                min={1}
                max={60}
                value={inventory.characterLevel}
                onChange={(e) => handleSetLevel(Number(e.target.value) || 1)}
                className="w-16 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900 tabular-nums"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <span>Accessory Cap:</span>
              <select
                value={inventory.maxAccessorySlots}
                onChange={(e) =>
                  sendWs({
                    type: 'inventory:set_accessory_cap',
                    maxAccessorySlots: Number(e.target.value),
                  })
                }
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900"
              >
                {[2, 3, 4, 5].map((cap) => (
                  <option key={cap} value={cap}>
                    {cap} Slots
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {actionFeedback && (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3.5 py-2 text-xs font-medium ${
              actionFeedback.tone === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : actionFeedback.tone === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-blue-800'
            }`}
          >
            {actionFeedback.text}
          </div>
        )}
      </section>

      {/* Main Two-Column Grid: 3D Equipment Showcase + Interactive Management Panels */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: 3D Equipment & Skin Preview + Paperdoll */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  3D Live Equipment &amp; Skin Preview
                </h3>
                <p className="text-xs text-slate-500">
                  Drag to orbit · Scroll to zoom · Reflects equipped Weapon, Armor, &amp; Skins
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewAnim(previewAnim === 'Attack' ? 'LobbyIdle' : 'Attack')}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  {previewAnim === 'Attack' ? 'Idle Pose' : 'Attack Pose'}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraResetToken((t) => t + 1)}
                  aria-label="Reset 3D camera"
                  className="rounded-md border border-slate-200 bg-slate-50 p-1.5 text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="h-[360px] w-full overflow-hidden rounded-xl border border-slate-800">
              <EquipmentPreviewViewport
                classId={selectedRpgClassId}
                inventory={inventory}
                animationState={previewAnim}
                vfxPulse={vfxPulse}
                resetToken={cameraResetToken}
              />
            </div>

            {/* Compact Combat Vitals & Power Summary */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="text-[11px] font-medium text-slate-500">Attack Power</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                  {totalStats.total.attack}
                  <span className="ml-1 text-[11px] font-medium text-emerald-700">
                    (+{totalStats.bonus.attack})
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="text-[11px] font-medium text-slate-500">Defense</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                  {totalStats.total.defense}
                  <span className="ml-1 text-[11px] font-medium text-emerald-700">
                    (+{totalStats.bonus.defense})
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="text-[11px] font-medium text-slate-500">Max HP</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                  {totalStats.total.hp}
                  <span className="ml-1 text-[11px] font-medium text-emerald-700">
                    (+{totalStats.bonus.hp})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Paperdoll Equipped Slots */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Equipped Loadout Slots
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                Accessories: {ACCESSORY_SLOT_ORDER.filter((s) => Boolean(inventory.equippedBySlot[s])).length}/
                {inventory.maxAccessorySlots}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ALL_EQUIPMENT_SLOTS.map((slot) => {
                const eq = inventory.equippedBySlot[slot];
                const def = eq ? ITEM_CATALOG[eq.itemId] : undefined;
                const skinId = inventory.appliedSkinBySlot[slot];
                const skin = skinId ? EQUIPMENT_SKIN_CATALOG.find((s) => s.skinId === skinId) : undefined;
                const rarityCfg = def ? RARITY_CONFIG_MAP[def.rarity] : undefined;
                const isSelected = eq && selectedItem?.instanceId === eq.instanceId;

                return (
                  <div
                    key={slot}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {slot}
                      </span>
                      {eq && (
                        <button
                          type="button"
                          onClick={() => handleUnequip(slot)}
                          className="text-[11px] font-semibold text-rose-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          Unequip
                        </button>
                      )}
                    </div>
                    {eq && def ? (
                      <button
                        type="button"
                        onClick={() => setSelectedInstanceId(eq.instanceId)}
                        className="mt-1 block w-full text-left"
                      >
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {def.name} {eq.upgradeLevel > 0 ? `+${eq.upgradeLevel}` : ''}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                          <span style={{ color: rarityCfg?.colorHex }} className="font-semibold">
                            {def.rarity}
                          </span>
                          {skin && (
                            <span className="truncate text-amber-700">· Skin: {skin.name}</span>
                          )}
                        </div>
                      </button>
                    ) : (
                      <div className="mt-1 text-xs text-slate-400">Empty Slot</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Management Tabs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
            {(
              [
                { id: 'bag', label: 'Bag & Compare', icon: Backpack },
                { id: 'stats', label: 'Stats Breakdown', icon: Shield },
                { id: 'upgrade', label: 'Upgrade Forge', icon: Hammer },
                { id: 'skins', label: 'Cosmetic Skins', icon: Sparkles },
                { id: 'loot', label: 'Loot & Party Lab', icon: Flame },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: BAG & ITEM DETAILS / COMPARISON */}
          {subTab === 'bag' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                {/* Search, Sort, Capacity */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search weapons, armor, materials..."
                      className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Sort inventory"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as InventorySortMode)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          Sort: {opt.label}
                        </option>
                      ))}
                    </select>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 tabular-nums">
                      Bag: {inventory.slots.length}/{inventory.capacity}
                    </div>

                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'inventory:expand' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      <span>+8 Slots (250G)</span>
                    </button>
                  </div>
                </div>

                {/* 10 Category Filters */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Filter className="mr-1 mt-1.5 h-3.5 w-3.5 text-slate-400" />
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        categoryFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Item Grid */}
                <div className="mt-4 grid max-h-[320px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredBagItems.map((inst) => {
                    const def = ITEM_CATALOG[inst.itemId];
                    if (!def) return null;
                    const rarity = RARITY_CONFIG_MAP[def.rarity];
                    const selected = selectedItem?.instanceId === inst.instanceId;
                    return (
                      <button
                        key={inst.instanceId}
                        type="button"
                        onClick={() => setSelectedInstanceId(inst.instanceId)}
                        className={`flex items-start justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{ backgroundColor: rarity.colorHex }}
                            />
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {def.name}
                              {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                            <span>Slot #{inst.slotIndex}</span>
                            <span>·</span>
                            <span>{def.category}</span>
                            <span>·</span>
                            <span>Lv.{def.requiredLevel}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-xs font-bold text-slate-800 tabular-nums">
                            x{inst.quantity}
                          </span>
                          <div className="flex items-center gap-1">
                            {inst.isLocked && <Lock className="h-3 w-3 text-amber-600" />}
                            {inst.isFavorite && <Star className="h-3 w-3 fill-amber-400 text-amber-500" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredBagItems.length === 0 && (
                    <div className="col-span-full py-8 text-center text-xs text-slate-500">
                      No items match your active category filter or search query.
                    </div>
                  )}
                </div>
              </div>

              {/* Selected Item Details, Actions & Side-by-Side Comparison */}
              {selectedItem && selectedCatalog && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-sm font-bold text-slate-900">
                          {selectedCatalog.name}
                          {selectedItem.upgradeLevel > 0 ? ` +${selectedItem.upgradeLevel}` : ''}
                        </h4>
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-white"
                          style={{ backgroundColor: RARITY_CONFIG_MAP[selectedCatalog.rarity].colorHex }}
                        >
                          {selectedCatalog.rarity}
                        </span>
                        {selectedIsEquipped && (
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-800">
                            Equipped
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{selectedCatalog.description}</p>
                      <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                        Req Level {selectedCatalog.requiredLevel} · Classes:{' '}
                        {selectedCatalog.allowedClasses === 'All'
                          ? 'All Classes'
                          : selectedCatalog.allowedClasses.join(', ')}{' '}
                        · Element: {selectedCatalog.element}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          sendWs({
                            type: 'inventory:toggle_flag',
                            instanceId: selectedItem.instanceId,
                            flag: 'lock',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        {selectedItem.isLocked ? (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            <span>Unlock</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Lock</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          sendWs({
                            type: 'inventory:toggle_flag',
                            instanceId: selectedItem.instanceId,
                            flag: 'favorite',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            selectedItem.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                          }`}
                        />
                        <span>Favorite</span>
                      </button>
                    </div>
                  </div>

                  {/* Stats & Comparison Grid */}
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Item Statistics
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
                        {(
                          [
                            ['Attack', selectedComputedStats.attack],
                            ['Defense', selectedComputedStats.defense],
                            ['HP Bonus', selectedComputedStats.hp],
                            ['Mana Bonus', selectedComputedStats.mana],
                            ['Stamina', selectedComputedStats.stamina],
                            ['Crit %', selectedComputedStats.criticalChance],
                            ['Crit Dmg %', selectedComputedStats.criticalDamage],
                            ['Atk Speed', selectedComputedStats.attackSpeed],
                            ['Move Speed', selectedComputedStats.movementSpeed],
                            ['Elem Dmg', selectedComputedStats.elementalDamage],
                            ['CDR %', selectedComputedStats.cooldownReduction],
                            ['Boss Dmg %', selectedComputedStats.bossDamageBonus],
                          ] as const
                        )
                          .filter(([, val]) => val !== 0)
                          .map(([label, val]) => (
                            <div key={label} className="flex justify-between">
                              <span className="text-slate-600">{label}</span>
                              <span className="font-semibold text-slate-900">+{val}</span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {comparisonDelta ? 'Comparison vs Equipped' : 'Equipment Actions'}
                      </div>
                      {comparisonDelta ? (
                        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
                          {Object.entries(comparisonDelta).map(([k, delta]) => (
                            <div key={k} className="flex justify-between">
                              <span className="capitalize text-slate-600">{k}</span>
                              <span
                                className={`font-semibold ${
                                  (delta ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {(delta ?? 0) >= 0 ? `+${delta}` : delta}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          {selectedIsEquipped
                            ? 'Currently active on character.'
                            : 'Consumables, materials, or items without equip comparison.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    {selectedCatalog.equipSlot && !selectedIsEquipped && (
                      <button
                        type="button"
                        onClick={() => handleEquip(selectedItem.instanceId)}
                        title={selectedEquipCheck.reason}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 ${
                          selectedEquipCheck.valid
                            ? 'bg-blue-700 hover:bg-blue-800'
                            : 'bg-slate-500 hover:bg-slate-600'
                        }`}
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>
                          {selectedEquipCheck.valid
                            ? `Equip to ${selectedCatalog.equipSlot}`
                            : `Try Equip (${selectedEquipCheck.reason?.split('.')[0]})`}
                        </span>
                      </button>
                    )}

                    {selectedCatalog.category === 'Consumables' && (
                      <button
                        type="button"
                        onClick={() =>
                          sendWs({ type: 'inventory:use', instanceId: selectedItem.instanceId })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        <span>Use Consumable</span>
                      </button>
                    )}

                    {!selectedIsEquipped && selectedCatalog.maxStack > 1 && selectedItem.quantity > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          sendWs({
                            type: 'inventory:split',
                            instanceId: selectedItem.instanceId,
                            amount: Math.max(1, Math.floor(selectedItem.quantity / 2)),
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <Split className="h-3.5 w-3.5" />
                        <span>Split Half</span>
                      </button>
                    )}

                    {!selectedIsEquipped && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={Math.max(0, inventory.capacity - 1)}
                          value={moveTargetSlot}
                          onChange={(e) => setMoveTargetSlot(Number(e.target.value) || 0)}
                          className="w-14 rounded-md border border-slate-200 px-2 py-1 text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            sendWs({
                              type: 'inventory:move',
                              instanceId: selectedItem.instanceId,
                              targetSlotIndex: moveTargetSlot,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>Move to Slot</span>
                        </button>
                      </div>
                    )}

                    {!selectedIsEquipped && (
                      <button
                        type="button"
                        onClick={() =>
                          sendWs({ type: 'inventory:discard', instanceId: selectedItem.instanceId })
                        }
                        className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Discard</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: FULL STATS BREAKDOWN */}
          {subTab === 'stats' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Stage 4 CharacterStats + Stage 9 Equipment Modifiers
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Base character stats remain immutable; equipped items apply keyed modifiers (<span className="font-mono">eq_bonus_*</span>) and never stack duplicate bonuses on re-equip.
              </p>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Stat</th>
                      <th className="py-2 font-semibold">Base</th>
                      <th className="py-2 font-semibold">Equipment Bonus</th>
                      <th className="py-2 font-semibold">Final Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(
                      [
                        ['Attack Power', 'attack'],
                        ['Defense', 'defense'],
                        ['Max HP', 'hp'],
                        ['Max Mana', 'mana'],
                        ['Max Stamina', 'stamina'],
                        ['Critical Chance (%)', 'criticalChance'],
                        ['Critical Damage (%)', 'criticalDamage'],
                        ['Attack Speed (x)', 'attackSpeed'],
                        ['Movement Speed (m/s)', 'movementSpeed'],
                        ['Elemental Damage', 'elementalDamage'],
                        ['Elemental Resistance (%)', 'elementalResistance'],
                        ['HP Regen /s', 'hpRegen'],
                        ['Mana Regen /s', 'manaRegen'],
                        ['Cooldown Reduction (%)', 'cooldownReduction'],
                        ['Boss Damage Bonus (%)', 'bossDamageBonus'],
                        ['Monster Damage Bonus (%)', 'monsterDamageBonus'],
                        ['Damage Resistance (%)', 'damageResistance'],
                      ] as const
                    ).map(([label, key]) => (
                      <tr key={key}>
                        <td className="py-1.5 font-medium text-slate-800">{label}</td>
                        <td className="py-1.5 text-slate-600">{totalStats.base[key]}</td>
                        <td className="py-1.5 font-semibold text-emerald-700">
                          +{totalStats.bonus[key]}
                        </td>
                        <td className="py-1.5 font-bold text-slate-900">{totalStats.total[key]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: SERVER-AUTHORITATIVE UPGRADE FORGE */}
          {subTab === 'upgrade' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Server-Authoritative Equipment Upgrade Forge
                    </h3>
                    <p className="text-xs text-slate-500">
                      Materials &amp; Gold are validated and deducted atomically on the server with idempotent transaction IDs.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 tabular-nums">
                    <span>Stones: {bagForgeStones}</span>
                    <span>Protection Sigils: {bagProtectionSigils}</span>
                  </div>
                </div>

                {selectedItem && selectedCatalog && selectedUpgradeSpec ? (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {selectedCatalog.name} +{selectedItem.upgradeLevel}
                        </div>
                        <div className="text-xs text-slate-600">
                          Rarity: {selectedCatalog.rarity} (Max Cap +{selectedUpgradeSpec.maxUpgradeLevel})
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums">
                        <div className="font-semibold text-slate-900">
                          Success Rate: {Math.round(selectedUpgradeSpec.successProbability * 100)}%
                        </div>
                        <div className="text-slate-600">
                          Stat Gain: +{selectedUpgradeSpec.statGainPercent}% per level
                        </div>
                      </div>
                    </div>

                    {selectedUpgradeSpec.canUpgrade ? (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                        <div className="space-y-1 text-xs text-slate-700 tabular-nums">
                          <div>
                            Cost: <strong>{selectedUpgradeSpec.goldCost} Gold</strong> +{' '}
                            <strong>{selectedUpgradeSpec.materialRequired} Forging Stone(s)</strong>
                          </div>
                          <label className="flex items-center gap-2 font-medium">
                            <input
                              type="checkbox"
                              checked={useProtectionSigil}
                              onChange={(e) => setUseProtectionSigil(e.target.checked)}
                            />
                            <span>Use Sovereign Protection Sigil (prevents downgrade above +5)</span>
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={handleUpgrade}
                          className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
                        >
                          <Hammer className="h-4 w-4" />
                          <span>Forge Upgrade (+{selectedUpgradeSpec.nextLevel})</span>
                        </button>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs font-medium text-amber-700">
                        {selectedUpgradeSpec.reason}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    Select any Weapon, Armor, or Accessory from your Bag or Equipped Loadout to upgrade it.
                  </p>
                )}

                {lastUpgradeRecord && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 tabular-nums">
                    Last Ledger Entry <span className="font-mono text-[11px]">{lastUpgradeRecord.txId}</span>:{' '}
                    {lastUpgradeRecord.itemName} (+{lastUpgradeRecord.fromLevel} → +{lastUpgradeRecord.toLevel}) ·{' '}
                    <strong>{lastUpgradeRecord.success ? 'SUCCESS' : 'FAILED'}</strong> · Spent {lastUpgradeRecord.goldSpent}G
                  </div>
                )}

                {inventory.upgradeHistory.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Recent Upgrade History
                    </h4>
                    <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-xs tabular-nums">
                      {inventory.upgradeHistory.map((rec) => (
                        <div
                          key={rec.txId}
                          className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-1.5"
                        >
                          <span>
                            {rec.itemName} (+{rec.fromLevel} → +{rec.toLevel})
                          </span>
                          <span className={rec.success ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                            {rec.success ? 'Success' : 'Failed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB-TAB 4: COSMETIC SKINS WARDROBE */}
          {subTab === 'skins' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Cosmetic Equipment Skins (Zero Combat Stat Impact)
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Unlock and apply visual-only skins to Weapon, Armor, Helmet, Gloves, Boots, or Special aureole without altering character stats.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {EQUIPMENT_SKIN_CATALOG.map((skin) => {
                  const unlocked = inventory.unlockedSkinIds.includes(skin.skinId);
                  const applied = inventory.appliedSkinBySlot[skin.targetSlot] === skin.skinId;
                  return (
                    <div
                      key={skin.skinId}
                      className={`rounded-xl border p-3.5 ${
                        applied ? 'border-amber-500 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: skin.primaryHex }}
                          />
                          <span className="text-xs font-bold text-slate-900">{skin.name}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">{skin.targetSlot}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{skin.description}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{skin.unlockRequirement}</p>

                      <div className="mt-3 flex items-center gap-2">
                        {!unlocked ? (
                          <button
                            type="button"
                            onClick={() =>
                              sendWs({ type: 'inventory:unlock_skin', skinId: skin.skinId })
                            }
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            Unlock ({skin.unlockCostGold}G)
                          </button>
                        ) : applied ? (
                          <button
                            type="button"
                            onClick={() =>
                              sendWs({ type: 'inventory:remove_skin', slotType: skin.targetSlot })
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
                          >
                            Remove Skin
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              sendWs({ type: 'inventory:apply_skin', skinId: skin.skinId })
                            }
                            className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                          >
                            Apply Skin
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 5: SERVER-AUTHORITATIVE LOOT & PARTY DISTRIBUTION LAB */}
          {subTab === 'loot' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Server-Authoritative Loot &amp; Anti-Duplication Lab
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Rolls server-validated LootTable drops for Monsters, Bosses, &amp; Dungeon Chests across 4 multiplayer distribution rules.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-medium text-slate-700">
                    Source Tier
                    <select
                      value={lootSourceTier}
                      onChange={(e) => setLootSourceTier(e.target.value as LootSourceTier)}
                      className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="NormalMonster">Normal Monster</option>
                      <option value="EliteMonster">Elite Monster</option>
                      <option value="MiniBoss">Mini Boss</option>
                      <option value="FinalBoss">Final Boss</option>
                      <option value="DungeonChest">Dungeon Chest</option>
                    </select>
                  </label>

                  <label className="text-xs font-medium text-slate-700">
                    Difficulty Scaling
                    <select
                      value={lootDifficulty}
                      onChange={(e) =>
                        setLootDifficulty(e.target.value as 'Normal' | 'Hard' | 'Nightmare')
                      }
                      className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Hard">Hard (+8% Drop)</option>
                      <option value="Nightmare">Nightmare (+18% Drop)</option>
                    </select>
                  </label>

                  <label className="text-xs font-medium text-slate-700">
                    Distribution Mode
                    <select
                      value={lootMode}
                      onChange={(e) => setLootMode(e.target.value as LootDistributionMode)}
                      className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="PersonalLoot">Personal Loot</option>
                      <option value="PartyLoot">Party Loot</option>
                      <option value="RoundRobin">Round Robin</option>
                      <option value="NeedGreed">Need / Greed</option>
                    </select>
                  </label>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={handleRollLoot}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    <Flame className="h-4 w-4" />
                    <span>Simulate Server Loot Drop</span>
                  </button>
                </div>

                {rolledDrops.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {rolledDrops.map((drop) => (
                      <div
                        key={drop.dropId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {drop.itemName} x{drop.quantity}{' '}
                            {drop.goldReward > 0 ? `(+${drop.goldReward} Gold)` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {drop.rarity} · {drop.distributionMode}
                            {drop.assignedNickname ? ` · Assigned: ${drop.assignedNickname}` : ''}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {drop.distributionMode === 'NeedGreed' && !drop.claimed && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  sendWs({ type: 'loot:need_greed_vote', dropId: drop.dropId, vote: 'Need' })
                                }
                                className="rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                              >
                                Need
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  sendWs({ type: 'loot:need_greed_vote', dropId: drop.dropId, vote: 'Greed' })
                                }
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                              >
                                Greed
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => sendWs({ type: 'loot:claim_drop', dropId: drop.dropId })}
                            className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                              drop.claimed
                                ? 'border border-slate-300 bg-slate-200 text-slate-600 hover:bg-slate-300'
                                : 'bg-emerald-700 text-white hover:bg-emerald-800'
                            }`}
                          >
                            {drop.claimed ? 'Test Duplicate Guard' : 'Claim Drop'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quick Stage 9 Unity Script Inspector */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-2.5 flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-700" />
              <h3 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-700">
                Stage 9 C# Scripts &amp; Guides Quick Inspect
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STAGE9_SCRIPT_LINKS.map((link) => (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => onInspectScript(link.path)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

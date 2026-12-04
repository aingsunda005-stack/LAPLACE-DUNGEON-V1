import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Code2,
  Coins,
  Gem,
  Lock,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trophy,
  Unlock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  fetchEconomyWalletFromFirestore,
  fetchLatestProfile,
  initializeEconomyWalletInFirestore,
  PlayerProfileRecord,
} from '../../services/accountService';
import { RpgClassId } from '../../utils/characterSystemLogic';
import {
  computeMsUntilNextUtcMidnight,
  computeSellPayout,
  computeShopPurchaseTotal,
  CURRENCY_CONFIGS,
  DAILY_REWARD_CALENDAR,
  EconomySnapshot,
  EconomyTransactionType,
  evaluateDailyClaimStatus,
  formatCurrencyAmount,
  NPC_MERCHANTS,
  NpcMerchantType,
  QUEST_REWARD_CATALOG,
  ShopItemListing,
  TREASURE_CHEST_TABLES,
  TreasureChestTier,
} from '../../utils/economyLogic';
import {
  ALL_EQUIPMENT_SLOTS,
  createStarterInventorySnapshot,
  ITEM_CATALOG,
  PlayerInventorySnapshot,
  RARITY_CONFIG_MAP,
} from '../../utils/inventoryLogic';
import { NpcMerchantViewport } from './NpcMerchantViewport';

interface EconomyWorkspaceProps {
  selectedRpgClassId: RpgClassId;
  onInspectScript: (scriptPath: string) => void;
  onOpenMultiplayerTab?: () => void;
}

type EconomySubTab = 'shops' | 'sell' | 'daily' | 'rewards' | 'history';

const TX_FILTER_TYPES: Array<EconomyTransactionType | 'All'> = [
  'All',
  'Buy',
  'Sell',
  'TreasureReward',
  'DailyReward',
  'QuestReward',
  'DungeonReward',
  'CurrencyAdjustment',
];

const TREASURE_TIERS: TreasureChestTier[] = [
  'Normal',
  'Rare',
  'Epic',
  'Legendary',
  'DungeonCompletion',
  'SecretRoom',
  'Boss',
];

const STAGE10_SCRIPT_LINKS = [
  { path: 'Assets/Scripts/Economy/Core/EconomyManager.cs', label: 'EconomyManager.cs' },
  { path: 'Assets/Scripts/Economy/Currency/CurrencyManager.cs', label: 'CurrencyManager.cs' },
  { path: 'Assets/Scripts/Economy/Currency/CurrencyStorage.cs', label: 'CurrencyStorage.cs' },
  { path: 'Assets/Scripts/Economy/Shop/NPCShopManager.cs', label: 'NPCShopManager.cs' },
  { path: 'Assets/Scripts/Economy/Shop/ShopTransactionValidator.cs', label: 'ShopTransactionValidator.cs' },
  { path: 'Assets/Scripts/Economy/Rewards/TreasureRewardManager.cs', label: 'TreasureRewardManager.cs' },
  { path: 'Assets/Scripts/Economy/Rewards/DailyRewardManager.cs', label: 'DailyRewardManager.cs' },
  { path: 'Assets/Scripts/Economy/Rewards/QuestRewardBridge.cs', label: 'QuestRewardBridge.cs' },
  { path: 'Assets/Scripts/Economy/Transactions/TransactionHistoryManager.cs', label: 'TransactionHistoryManager.cs' },
  { path: 'Assets/Scripts/Economy/Database/EconomyDatabaseService.cs', label: 'EconomyDatabaseService.cs' },
  { path: 'EconomySystemDocumentation.md', label: 'EconomySystemDocumentation.md' },
  { path: 'EconomyTestingGuide.md', label: 'EconomyTestingGuide.md (17 Cases)' },
];

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/multiplayer`;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function EconomyWorkspace({
  selectedRpgClassId,
  onInspectScript,
  onOpenMultiplayerTab,
}: EconomyWorkspaceProps) {
  const [subTab, setSubTab] = useState<EconomySubTab>('shops');
  const [accountProfile, setAccountProfile] = useState<PlayerProfileRecord | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [wsStatusText, setWsStatusText] = useState('Connecting to authoritative economy server...');
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error' | 'info'; text: string } | null>(null);

  const [economy, setEconomy] = useState<EconomySnapshot | null>(null);
  const [inventory, setInventory] = useState<PlayerInventorySnapshot>(() =>
    createStarterInventorySnapshot('1000018842', selectedRpgClassId, 12)
  );
  const [firestoreWalletNote, setFirestoreWalletNote] = useState<string>(
    'Session uses authoritative WS backend; sign in under Account tab for persistent Cloud Firestore wallet.'
  );

  // NPC Shop state
  const [activeMerchantType, setActiveMerchantType] = useState<NpcMerchantType>('GeneralMerchant');
  const [shopSearch, setShopSearch] = useState('');
  const [cameraResetToken, setCameraResetToken] = useState(0);
  const [buyModalItem, setBuyModalItem] = useState<ShopItemListing | null>(null);
  const [buyQuantity, setBuyQuantity] = useState(1);

  // Sell state
  const [sellSearch, setSellSearch] = useState('');
  const [sellModalTarget, setSellModalTarget] = useState<{
    instanceId: string;
    itemName: string;
    ownedQty: number;
    unitSellGold: number;
  } | null>(null);
  const [sellQuantity, setSellQuantity] = useState(1);

  // Daily timer tick
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Treasure Chest state
  const [selectedChestTier, setSelectedChestTier] = useState<TreasureChestTier>('Boss');
  const [chestKeyInput, setChestKeyInput] = useState('sanctum_boss_chest_01');
  const [lastChestRewardSummary, setLastChestRewardSummary] = useState<string | null>(null);

  // History filter
  const [txFilter, setTxFilter] = useState<EconomyTransactionType | 'All'>('All');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Load Firebase Account & Firestore Economy Wallet if logged in
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const profile = await fetchLatestProfile(user.uid);
        if (!active) return;
        if (profile) {
          setAccountProfile(profile);
          const existing = await fetchEconomyWalletFromFirestore(user.uid);
          if (!active) return;
          if (existing) {
            setFirestoreWalletNote(
              `Firestore Wallet synced (${formatCurrencyAmount(existing.gold)} Gold · ${formatCurrencyAmount(existing.diamond)} Diamond)`
            );
          } else {
            const created = await initializeEconomyWalletInFirestore(user.uid, profile.playerId);
            if (active && created.success && created.data) {
              setFirestoreWalletNote(
                `Firestore Wallet initialized (${formatCurrencyAmount(created.data.gold)} Gold · ${formatCurrencyAmount(created.data.diamond)} Diamond)`
              );
            }
          }
        }
      } catch {
        // Offline or unprovisioned Firestore keeps authoritative WS economy functional
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setFeedback({ tone: 'error', text: 'Server connection lost. Reconnecting to Economy backend...' });
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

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
        if (msgType === 'auth:ok' || msgType === 'reconnect:ok') {
          setWsConnected(true);
          setWsStatusText('Connected (Server Authoritative)');
          if (data.economy) {
            setEconomy(data.economy as EconomySnapshot);
          } else {
            ws.send(JSON.stringify({ type: 'economy:sync_request' }));
          }
          if (data.inventory) {
            setInventory(data.inventory as PlayerInventorySnapshot);
          }
          return;
        }

        if (msgType === 'economy:state' || msgType === 'inventory:state') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          return;
        }

        if (msgType === 'economy:purchase_ok') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          const tx = data.transaction as { note?: string } | undefined;
          setBuyModalItem(null);
          setFeedback({ tone: 'ok', text: tx?.note ?? 'Purchase committed by server.' });
          return;
        }

        if (msgType === 'economy:sell_ok') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          const tx = data.transaction as { note?: string } | undefined;
          setSellModalTarget(null);
          setFeedback({ tone: 'ok', text: tx?.note ?? 'Item sold and Gold credited.' });
          return;
        }

        if (msgType === 'economy:treasure_ok') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          const tx = data.transaction as { note?: string } | undefined;
          setLastChestRewardSummary(tx?.note ?? 'Treasure Chest opened.');
          setFeedback({ tone: 'ok', text: tx?.note ?? 'Treasure Chest claimed.' });
          return;
        }

        if (msgType === 'economy:daily_ok') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          const tx = data.transaction as { note?: string } | undefined;
          setFeedback({ tone: 'ok', text: tx?.note ?? 'Daily reward claimed!' });
          return;
        }

        if (msgType === 'economy:quest_ok') {
          if (data.economy) setEconomy(data.economy as EconomySnapshot);
          if (data.inventory) setInventory(data.inventory as PlayerInventorySnapshot);
          const tx = data.transaction as { note?: string } | undefined;
          setFeedback({ tone: 'ok', text: tx?.note ?? 'Quest reward claimed.' });
          return;
        }

        if (msgType === 'economy:error' || msgType === 'inventory:error') {
          setFeedback({
            tone: 'error',
            text: String(data.message ?? 'Server rejected economy action.'),
          });
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        setWsStatusText('Disconnected — reconnecting...');
        reconnectTimerRef.current = window.setTimeout(connect, 1800);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [
    accountProfile?.playerId,
    accountProfile?.nickname,
    accountProfile?.avatarPresetId,
    accountProfile?.accountLevel,
    selectedRpgClassId,
  ]);

  const activeMerchant = useMemo(
    () => NPC_MERCHANTS.find((m) => m.merchantType === activeMerchantType) ?? NPC_MERCHANTS[0],
    [activeMerchantType]
  );

  const filteredShopListings = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return activeMerchant.listings.filter((item) => {
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [activeMerchant, shopSearch]);

  const dailyStatus = useMemo(() => {
    if (!economy) {
      return evaluateDailyClaimStatus(
        {
          currentStreakDay: 1,
          completedCycles: 0,
          lastClaimUtcDay: null,
          claimedDaysInCycle: [],
          totalClaims: 0,
        },
        nowMs
      );
    }
    return evaluateDailyClaimStatus(economy.dailyProgress, nowMs);
  }, [economy, nowMs]);

  const utcResetCountdown = useMemo(
    () => formatCountdown(computeMsUntilNextUtcMidnight(nowMs)),
    [nowMs]
  );

  const filteredTransactions = useMemo(() => {
    const list = economy?.transactions ?? [];
    if (txFilter === 'All') return list;
    return list.filter((tx) => tx.transactionType === txFilter);
  }, [economy, txFilter]);

  const filteredBagForSell = useMemo(() => {
    const q = sellSearch.trim().toLowerCase();
    return inventory.slots.filter((slot) => {
      const def = ITEM_CATALOG[slot.itemId];
      if (!def) return false;
      if (!q) return true;
      return def.name.toLowerCase().includes(q) || def.category.toLowerCase().includes(q);
    });
  }, [inventory.slots, sellSearch]);

  const goldBalance = economy?.wallet.gold ?? inventory.gold;
  const diamondBalance = economy?.wallet.diamond ?? 120;
  const freeBagSlots = Math.max(0, inventory.capacity - inventory.slots.length);

  const handleOpenBuyModal = (item: ShopItemListing) => {
    setBuyModalItem(item);
    setBuyQuantity(1);
  };

  const handleConfirmPurchase = () => {
    if (!buyModalItem) return;
    const txId = `ui_buy_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    sendWs({
      type: 'economy:buy_item',
      shopItemId: buyModalItem.shopItemId,
      quantity: buyModalItem.isCosmeticSkin ? 1 : buyQuantity,
      txId,
    });
  };

  const handleConfirmSell = () => {
    if (!sellModalTarget) return;
    const txId = `ui_sell_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    sendWs({
      type: 'economy:sell_item',
      instanceId: sellModalTarget.instanceId,
      quantity: sellQuantity,
      txId,
    });
  };

  const handleClaimTreasure = () => {
    sendWs({
      type: 'economy:claim_treasure',
      chestKey: chestKeyInput.trim(),
      tier: selectedChestTier,
    });
  };

  const handleClaimDaily = () => {
    sendWs({ type: 'economy:claim_daily' });
  };

  const handleClaimQuest = (questId: string) => {
    sendWs({ type: 'economy:claim_quest', questId });
  };

  return (
    <div className="space-y-6">
      {/* Top Economy Wallet & Server Authority Strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2">
              <Coins className="h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-amber-800">
                  Gold Balance
                </p>
                <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {formatCurrencyAmount(goldBalance)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2">
              <Gem className="h-5 w-5 shrink-0 text-sky-600" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-sky-800">
                  Diamond Balance
                </p>
                <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {formatCurrencyAmount(diamondBalance)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Inventory Capacity
              </p>
              <p className="font-mono text-sm font-semibold text-slate-800 tabular-nums">
                {inventory.slots.length} / {inventory.capacity} slots ({freeBagSlots} free)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                wsConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {wsConnected ? <Wifi className="h-3.5 w-3.5 shrink-0" /> : <WifiOff className="h-3.5 w-3.5 shrink-0" />}
              <span>{wsStatusText}</span>
            </span>

            <button
              type="button"
              onClick={() => sendWs({ type: 'economy:sync_request' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>Sync Wallet</span>
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Max Caps: {formatCurrencyAmount(CURRENCY_CONFIGS.gold.maxBalance)} Gold ·{' '}
          {formatCurrencyAmount(CURRENCY_CONFIGS.diamond.maxBalance)} Diamond · {firestoreWalletNote}
        </p>

        {feedback && (
          <div
            role="status"
            className={`mt-3 flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              feedback.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : feedback.tone === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-blue-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { id: 'shops', label: 'NPC Shops (6 Merchants)', icon: Store },
            { id: 'sell', label: 'Sell Inventory', icon: ShoppingBag },
            { id: 'daily', label: 'Daily Calendar (UTC)', icon: CalendarCheck2 },
            { id: 'rewards', label: 'Treasure & Quests', icon: Trophy },
            { id: 'history', label: 'Transaction History', icon: ScrollText },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: NPC SHOPS */}
      {subTab === 'shops' && (
        <div className="space-y-5">
          {/* Merchant Selector Strip */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {NPC_MERCHANTS.map((m) => {
              const selected = m.merchantType === activeMerchantType;
              return (
                <button
                  key={m.npcId}
                  type="button"
                  onClick={() => setActiveMerchantType(m.merchantType)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{m.name}</span>
                    <span className="font-mono text-[11px] font-medium text-slate-500 shrink-0">
                      {m.location === 'DungeonSafeRoom' ? 'Safe Room' : 'Hub Plaza'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{m.title}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 3D NPC Merchant Viewport */}
            <div className="space-y-3 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {activeMerchant.name}
                    </h3>
                    <p className="text-xs text-slate-500">{activeMerchant.greetingTag}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCameraResetToken((n) => n + 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span>Reset View</span>
                  </button>
                </div>

                <div className="h-[310px] w-full overflow-hidden rounded-xl border border-slate-800">
                  <NpcMerchantViewport merchant={activeMerchant} resetToken={cameraResetToken} />
                </div>

                <blockquote className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs italic leading-relaxed text-slate-700">
                  “{activeMerchant.dialogue}”
                </blockquote>
              </div>
            </div>

            {/* Right Shop Item Catalog */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Merchant Inventory ({filteredShopListings.length} items)
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="search"
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      placeholder="Filter merchant catalog..."
                      className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {filteredShopListings.map((item) => {
                    const remainingStock = economy?.shopStockById[item.shopItemId] ?? item.stockLimit;
                    const alreadyOwnedSkin = Boolean(
                      item.isCosmeticSkin && item.skinId && inventory.unlockedSkinIds.includes(item.skinId)
                    );
                    const outOfStock = remainingStock === 0;
                    const rarityColor = RARITY_CONFIG_MAP[item.rarity]?.colorHex ?? '#475569';

                    return (
                      <div
                        key={item.shopItemId}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5 hover:border-slate-300"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{item.itemName}</span>
                            <span
                              className="font-mono text-[11px] font-semibold"
                              style={{ color: rarityColor }}
                            >
                              {item.rarity}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {item.category} · Lv.{item.requiredLevel}+
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 tabular-nums">
                            <span>
                              Stock: {remainingStock === -1 ? 'Unlimited' : `${remainingStock} left`}
                            </span>
                            {item.maxStack > 1 && <span>Max Stack: {item.maxStack}</span>}
                            {alreadyOwnedSkin && (
                              <span className="font-semibold text-emerald-700">Skin Owned</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                              {item.currencyId === 'gold' ? (
                                <Coins className="h-3.5 w-3.5 text-amber-600" />
                              ) : (
                                <Gem className="h-3.5 w-3.5 text-sky-600" />
                              )}
                              <span>{formatCurrencyAmount(item.buyPrice)}</span>
                            </div>
                            <span className="text-[11px] text-slate-500">
                              {item.currencyId === 'gold' ? 'Gold' : 'Diamond'}
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={outOfStock || alreadyOwnedSkin}
                            onClick={() => handleOpenBuyModal(item)}
                            className="rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap shrink-0"
                          >
                            {alreadyOwnedSkin ? 'Unlocked' : outOfStock ? 'Sold Out' : 'Buy'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: SELL INVENTORY */}
      {subTab === 'sell' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Bag Items Available for Merchant Buyback
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Server blocks selling Equipped gear, Locked items, Quest Items, and non-sellable relics.
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="search"
                    value={sellSearch}
                    onChange={(e) => setSellSearch(e.target.value)}
                    placeholder="Filter bag items..."
                    className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredBagForSell.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No matching items inside bag slots.
                  </p>
                ) : (
                  filteredBagForSell.map((slot) => {
                    const def = ITEM_CATALOG[slot.itemId];
                    if (!def) return null;
                    const unitSell =
                      def.sellValueGold > 0
                        ? def.sellValueGold + (slot.upgradeLevel > 0 ? slot.upgradeLevel * 45 : 0)
                        : 0;
                    const isQuest = def.category === 'QuestItems';
                    const blockedReason = slot.isLocked
                      ? 'Locked (Unlock to sell)'
                      : isQuest
                        ? 'Quest Item (Non-sellable)'
                        : unitSell <= 0
                          ? 'Non-sellable'
                          : null;

                    return (
                      <div
                        key={slot.instanceId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {def.name}
                              {slot.upgradeLevel > 0 ? ` +${slot.upgradeLevel}` : ''}
                            </span>
                            <span className="font-mono text-xs text-slate-500 tabular-nums">
                              Qty {slot.quantity} · {def.category}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {blockedReason ?? `Merchant Buyback: ${formatCurrencyAmount(unitSell)} Gold each`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              sendWs({
                                type: 'inventory:toggle_flag',
                                instanceId: slot.instanceId,
                                flag: 'lock',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            {slot.isLocked ? (
                              <>
                                <Lock className="h-3.5 w-3.5 text-amber-600" />
                                <span>Unlock</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5 text-slate-500" />
                                <span>Lock</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSellModalTarget({
                                instanceId: slot.instanceId,
                                itemName: def.name,
                                ownedQty: slot.quantity,
                                unitSellGold: unitSell,
                              });
                              setSellQuantity(1);
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                              blockedReason
                                ? 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                                : 'bg-amber-600 text-white hover:bg-amber-700'
                            }`}
                          >
                            {blockedReason ? 'Sell (Guard Test)' : 'Sell'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right column: Equipped Gear Guard showcase */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Currently Equipped (Protected)
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Equipped weapons, armor, and accessories cannot be sold until unequipped.
              </p>

              <div className="mt-3 space-y-2">
                {ALL_EQUIPMENT_SLOTS.map((slotKey) => {
                  const inst = inventory.equippedBySlot[slotKey];
                  if (!inst) return null;
                  const def = ITEM_CATALOG[inst.itemId];
                  if (!def) return null;
                  return (
                    <div
                      key={slotKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-500">{slotKey}</p>
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {def.name}
                          {inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendWs({ type: 'inventory:unequip', slot: slotKey })}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        Unequip
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DAILY REWARD CALENDAR */}
      {subTab === 'daily' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                7-Day UTC Server-Clock Daily Reward Calendar
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Enforces 1 claim per UTC calendar day (<span className="font-mono">{dailyStatus.todayUtcKey}</span>). Missing a UTC day automatically resets streak to Day 1.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                <span>Next UTC Reset: {utcResetCountdown}</span>
              </div>

              <button
                type="button"
                onClick={handleClaimDaily}
                className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  dailyStatus.canClaim
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {dailyStatus.canClaim
                  ? `Claim Day ${dailyStatus.effectiveDayToClaim} Reward`
                  : 'Test Same-Day UTC Duplicate Guard'}
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DAILY_REWARD_CALENDAR.map((daySpec) => {
              const claimed = economy?.dailyProgress.claimedDaysInCycle.includes(daySpec.day) ?? false;
              const isTodayTarget = dailyStatus.canClaim && dailyStatus.effectiveDayToClaim === daySpec.day;

              return (
                <div
                  key={daySpec.day}
                  className={`rounded-xl border p-4 ${
                    claimed
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : isTodayTarget
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      DAY {daySpec.day}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        claimed
                          ? 'text-emerald-700'
                          : isTodayTarget
                            ? 'text-blue-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {claimed ? 'Claimed' : isTodayTarget ? 'Ready Now' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">{daySpec.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{daySpec.description}</p>
                  <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs font-semibold tabular-nums">
                    {daySpec.goldAmount > 0 && (
                      <span className="text-amber-700">+{formatCurrencyAmount(daySpec.goldAmount)} Gold</span>
                    )}
                    {daySpec.diamondAmount > 0 && (
                      <span className="text-sky-700">+{formatCurrencyAmount(daySpec.diamondAmount)} Diamond</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUB-TAB 4: TREASURE CHESTS & QUEST REWARDS */}
      {subTab === 'rewards' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Treasure Chest Rewards */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Treasure Chest Claim (Server Anti-Duplication Guard)
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Supports Normal, Rare, Epic, Legendary, DungeonCompletion, SecretRoom, and Boss chests. Re-claiming the same Chest Key is rejected.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Chest Tier</label>
                  <select
                    value={selectedChestTier}
                    onChange={(e) => setSelectedChestTier(e.target.value as TreasureChestTier)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {TREASURE_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {TREASURE_CHEST_TABLES[tier].label} ({TREASURE_CHEST_TABLES[tier].goldMin}–
                        {TREASURE_CHEST_TABLES[tier].goldMax} Gold)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Unique Chest Key (World/Room ID)
                  </label>
                  <input
                    type="text"
                    value={chestKeyInput}
                    onChange={(e) => setChestKeyInput(e.target.value)}
                    placeholder="e.g. sanctum_boss_chest_01"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">
                    {TREASURE_CHEST_TABLES[selectedChestTier].label} Drop Range
                  </p>
                  <p className="mt-1 tabular-nums">
                    Gold: {TREASURE_CHEST_TABLES[selectedChestTier].goldMin}–
                    {TREASURE_CHEST_TABLES[selectedChestTier].goldMax} · Diamond Chance:{' '}
                    {Math.round(TREASURE_CHEST_TABLES[selectedChestTier].diamondChance * 100)}% (
                    {TREASURE_CHEST_TABLES[selectedChestTier].diamondMin}–
                    {TREASURE_CHEST_TABLES[selectedChestTier].diamondMax})
                  </p>
                  <p className="mt-0.5">
                    Guaranteed:{' '}
                    {TREASURE_CHEST_TABLES[selectedChestTier].guaranteedItem.quantity}x{' '}
                    {TREASURE_CHEST_TABLES[selectedChestTier].guaranteedItem.itemName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleClaimTreasure}
                  className="w-full rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
                >
                  Open {selectedChestTier} Chest (Server Roll)
                </button>

                {lastChestRewardSummary && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    {lastChestRewardSummary}
                  </div>
                )}

                {economy && economy.claimedTreasureKeys.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Claimed Chest Keys ({economy.claimedTreasureKeys.length})
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-600">
                      {economy.claimedTreasureKeys.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Quest Reward Provider Integration */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-blue-700" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Quest Rewards (IQuestCompletionProvider Gate)
                  </h3>
                </div>
                {onOpenMultiplayerTab && (
                  <button
                    type="button"
                    onClick={onOpenMultiplayerTab}
                    className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                  >
                    Play Raid in Multiplayer →
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Zero fake completions: quests are marked verified only when the authoritative server confirms an Elite or FinalBoss defeat in combat.
              </p>

              <div className="mt-4 space-y-3">
                {QUEST_REWARD_CATALOG.map((quest) => {
                  const verified = economy?.verifiedCompletedQuestIds.includes(quest.questId) ?? false;
                  const claimed = economy?.claimedQuestIds.includes(quest.questId) ?? false;

                  return (
                    <div
                      key={quest.questId}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{quest.title}</span>
                            <span
                              className={`text-[11px] font-semibold ${
                                claimed
                                  ? 'text-emerald-700'
                                  : verified
                                    ? 'text-blue-700'
                                    : 'text-slate-500'
                              }`}
                            >
                              {claimed
                                ? 'Claimed'
                                : verified
                                  ? 'Verified Ready'
                                  : 'Awaiting Server Clear'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{quest.description}</p>
                          <p className="mt-2 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                            +{formatCurrencyAmount(quest.goldReward)} Gold · +
                            {formatCurrencyAmount(quest.diamondReward)} Diamond
                            {quest.itemName ? ` · ${quest.itemQuantity}x ${quest.itemName}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={claimed}
                          onClick={() => handleClaimQuest(quest.questId)}
                          className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                            claimed
                              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              : verified
                                ? 'bg-blue-700 text-white hover:bg-blue-800'
                                : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {claimed ? 'Claimed' : verified ? 'Claim Quest Reward' : 'Verify & Claim'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: TRANSACTION HISTORY */}
      {subTab === 'history' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Immutable Economy Transaction History
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Every committed Buy, Sell, Chest, Daily, Quest, Dungeon, and Forge Gold event recorded by server.
              </p>
            </div>
            <select
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value as EconomyTransactionType | 'All')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {TX_FILTER_TYPES.map((t) => (
                <option key={t} value={t}>
                  Filter: {t}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Tx ID</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Item / Source</th>
                  <th className="px-3 py-2.5">Delta</th>
                  <th className="px-3 py-2.5">Balance (Prev → New)</th>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                      No transactions recorded yet in this session. Buy, sell, or claim rewards to populate the ledger.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.txId} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                        {tx.txId}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-800">
                        {tx.transactionType}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-900">
                          {tx.itemName} ×{tx.quantity}
                        </div>
                        <div className="text-[11px] text-slate-500">{tx.note}</div>
                      </td>
                      <td
                        className={`px-3 py-2.5 font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.amount >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${formatCurrencyAmount(tx.amount)}` : formatCurrencyAmount(tx.amount)}{' '}
                        {tx.currencyType === 'gold' ? 'Gold' : 'Diamond'}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums whitespace-nowrap">
                        {formatCurrencyAmount(tx.previousBalance)} → {formatCurrencyAmount(tx.newBalance)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(tx.timestampMs).toLocaleTimeString()}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{tx.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Stage 10 C# Scripts & Docs Quick Inspector */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-blue-700" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Stage 10 Economy Unity C# Scripts & Documentation (30 Scripts · 9 SOs · 3 Prefabs)
            </h3>
          </div>
          <span className="text-xs text-slate-500">Click any file to open in Project Explorer</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {STAGE10_SCRIPT_LINKS.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => onInspectScript(link.path)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              {link.label}
            </button>
          ))}
        </div>
      </section>

      {/* BUY CONFIRMATION MODAL */}
      {buyModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 id="buy-confirm-title" className="font-display text-base font-bold text-slate-900">
              Confirm Merchant Purchase
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Merchant: {activeMerchant.name} ({activeMerchant.title})
            </p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-900">{buyModalItem.itemName}</p>
              <p className="mt-1 text-xs text-slate-600">{buyModalItem.description}</p>

              {!buyModalItem.isCosmeticSkin && (
                <div className="mt-3 flex items-center justify-between">
                  <label htmlFor="buy-qty" className="text-xs font-semibold text-slate-700">
                    Quantity (1–20)
                  </label>
                  <input
                    id="buy-qty"
                    type="number"
                    min={1}
                    max={20}
                    value={buyQuantity}
                    onChange={(e) => setBuyQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-right font-mono text-xs font-bold text-slate-900 tabular-nums"
                  />
                </div>
              )}

              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Cost</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatCurrencyAmount(
                      computeShopPurchaseTotal(
                        buyModalItem.buyPrice,
                        buyModalItem.isCosmeticSkin ? 1 : buyQuantity
                      )
                    )}{' '}
                    {buyModalItem.currencyId === 'gold' ? 'Gold' : 'Diamond'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Balance After Purchase</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatCurrencyAmount(
                      (buyModalItem.currencyId === 'gold' ? goldBalance : diamondBalance) -
                        computeShopPurchaseTotal(
                          buyModalItem.buyPrice,
                          buyModalItem.isCosmeticSkin ? 1 : buyQuantity
                        )
                    )}{' '}
                    {buyModalItem.currencyId === 'gold' ? 'Gold' : 'Diamond'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setBuyModalItem(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                Confirm Purchase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SELL CONFIRMATION MODAL */}
      {sellModalTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sell-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 id="sell-confirm-title" className="font-display text-base font-bold text-slate-900">
              Confirm Sell to Merchant
            </h3>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-900">{sellModalTarget.itemName}</p>
              <div className="mt-3 flex items-center justify-between">
                <label htmlFor="sell-qty" className="text-xs font-semibold text-slate-700">
                  Sell Quantity (1–{sellModalTarget.ownedQty})
                </label>
                <input
                  id="sell-qty"
                  type="number"
                  min={1}
                  max={sellModalTarget.ownedQty}
                  value={sellQuantity}
                  onChange={(e) =>
                    setSellQuantity(
                      Math.max(1, Math.min(sellModalTarget.ownedQty, Number(e.target.value) || 1))
                    )
                  }
                  className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-right font-mono text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-600">Gold Earned</span>
                  <span className="font-mono font-bold text-amber-700">
                    +{formatCurrencyAmount(computeSellPayout(sellModalTarget.unitSellGold, sellQuantity))} Gold
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Gold After Sale</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatCurrencyAmount(
                      goldBalance + computeSellPayout(sellModalTarget.unitSellGold, sellQuantity)
                    )}{' '}
                    Gold
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSellModalTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSell}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
              >
                Confirm Sell
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

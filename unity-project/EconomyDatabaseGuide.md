# EconomyDatabaseGuide — Firestore Collections & Cloud Functions

## Koleksi Firestore (`users/{uid}/...`)
- `economyWallet/summary`: `gold`, `diamond`, `playerId`, `updatedAt` (mutasi client `update/delete: false`).
- `dailyRewardProgress/active`: `currentStreakDay`, `lastClaimUtcDay`, `claimedDaysInCycle`.
- `treasureClaims/{chestKey}`: Catatan klaim peti satu kali agar reconnect tidak menggandakan hadiah.
- `shopTransactions/{txId}` & `transactionHistory/{txId}`: Buku besar audit permanen (`Buy`, `Sell`, `TreasureReward`, `DailyReward`, `QuestReward`, `DungeonReward`, `CurrencyAdjustment`).

## Cloud Functions (`Firebase/functions/index.js`)
- `processShopPurchaseServer`
- `processShopSellServer`
- `claimDailyRewardServer`
- `claimTreasureChestEconomyServer`

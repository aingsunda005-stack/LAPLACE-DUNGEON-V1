# EconomySystemDocumentation — Tahap 10 (RPG Economy & Currency System)

Sistem ekonomi RPG modular dan server-authoritative untuk **Laplace** (`com.laplace.game`, Unity 2022.3 LTS + URP + Android Landscape).

## 1. Dua Mata Uang Terpisah
- **Gold (`CurrencyType.Gold`)**: Mata uang utama (maksimal `99,999,999`) yang diperoleh dari monster (Tahap 7), dungeon (Tahap 5), quest, dan peti harta; disinkronkan secara otomatis dengan `InventoryManager` (Tahap 9) untuk upgrade dan ekspansi tas.
- **Diamond (`CurrencyType.Diamond`)**: Mata uang premium (maksimal `9,999,999`) yang diperoleh dari Daily Reward hari ke-6 & ke-7, peti tier tinggi, serta quest resmi.

## 2. Arsitektur Script (`Assets/Scripts/Economy/` — 30 Script)
| Folder | Scripts |
| :--- | :--- |
| `Core/` | `EconomyManager`, `EconomyConfig`, `EconomyValidator` |
| `Currency/` | `CurrencyManager`, `CurrencyData`, `CurrencyStorage`, `CurrencyNetworkSync` |
| `Shop/` | `NPCShop`, `ShopManager`, `ShopData`, `ShopItemData`, `PurchaseManager`, `SellManager` |
| `Rewards/` | `TreasureRewardManager`, `DailyRewardManager`, `QuestRewardManager`, `RewardData` |
| `Transactions/` | `TransactionManager`, `TransactionData`, `TransactionHistory`, `TransactionValidator` |
| `Database/` | `EconomyDatabase`, `EconomyRepository` |
| `UI/` | `EconomyUIController`, `ShopUIController`, `DailyRewardUI`, `TreasureRewardUI`, `TransactionHistoryUI` |
| `Utilities/` | `EconomyFormatter`, `CurrencyCalculator` |

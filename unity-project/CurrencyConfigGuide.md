# CurrencyConfigGuide — Konfigurasi Gold & Diamond

1. Buka `Assets/Economy/ScriptableObjects/CurrencyData_Gold.asset` dan `CurrencyData_Diamond.asset`.
2. Atur `maxBalance` dan ikon UI Android. Nilai awal (`starterGold = 1850`, `starterDiamond = 120`) dikunci oleh aturan Firestore `isValidEconomyWalletCreate` agar client tidak dapat memalsukan saldo awal.
3. Seluruh transaksi Upgrade Equipment Tahap 9 dan Buy/Sell NPC Shop Tahap 10 memakai saldo Gold yang sama tanpa desync.

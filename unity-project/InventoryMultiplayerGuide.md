# Panduan Sinkronisasi Inventory Multiplayer (NGO)

## 1. Server Authority & Anti-Cheat
- `InventoryValidator.cs` berjalan di Client (UX pre-check) dan Server (authoritative hard gate).
- `ItemTransactionHandler.cs` menyertakan `txId` unik pada setiap `RequestUpgradeServerRpc` & `ClaimLootServerRpc` sehingga paket duplikat ditolak idempotent.
- Client tidak pernah mengirimkan nominal damage, RNG upgrade, atau daftar drop loot dari sisi client.

## 2. Delta Sync & Optimasi Bandwidth Android
- Perubahan equip hanya menyiarkan ringkasan `EquipmentVisualDelta` (slot, `itemId`, `upgradeLevel`, `skinId`) ke pemain lain di room — bukan seluruh isi tas inventory.

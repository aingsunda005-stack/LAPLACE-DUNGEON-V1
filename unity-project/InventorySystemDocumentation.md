# Laplace — Tahap 9: RPG Inventory & Equipment System

Sistem Inventory dan Equipment Action RPG 3D modular untuk Android Landscape & Online Multiplayer (`Assets/Scripts/Inventory/`).

## 1. Integrasi Lintas Tahap (Tahap 1–8)
- **Tahap 2 & Firestore**: `users/{uid}/inventoryLoadout/active` menyimpan loadout tervalidasi dan transaksi upgrade melalui Cloud Functions (`upgradeEquipmentServer`, `grantValidatedLootServer`).
- **Tahap 3 (Lobby 3D)**: `EquipmentSkinManager` dan `EquipmentManager` memperbarui tampilan senjata/armor karakter secara real-time di `Lobby3DScene`.
- **Tahap 4 (Character Stats)**: `EquipmentManager` menyuntikkan modifier ke `CharacterStats.AddOrReplaceModifier("eq_bonus_*")` tanpa menumpuk bonus duplikat saat equip/unequip berulang.
- **Tahap 5 (Dungeon & Chest)**: `TreasureChest.cs` meneruskan drop ke `LootManager` & `LootNetworkSync`.
- **Tahap 6 (Combat)**: `WeaponManager` meneruskan Attack Power, Crit Chance, Crit Damage, Attack Speed, dan Element ke `DamageCalculator`.
- **Tahap 7 (Monster & Boss)**: `MonsterLootManager` menyambungkan `LootTableData` untuk Normal, Elite, Mini Boss, dan Final Boss.
- **Tahap 8 (Multiplayer NGO)**: Seluruh perubahan slot, upgrade, skin, dan loot divalidasi oleh Server melalui `InventoryNetworkSync`, `EquipmentNetworkSync`, dan `LootNetworkSync`.

## 2. Daftar 31 Script Modular
- **Core**: `InventoryManager.cs`, `InventoryDatabase.cs`, `InventorySlot.cs`, `InventoryValidator.cs`
- **Items**: `ItemData.cs`, `ItemInstance.cs`, `ItemDefinition.cs`, `ItemRarityData.cs`
- **Equipment**: `EquipmentManager.cs`, `EquipmentSlot.cs`, `WeaponManager.cs`, `ArmorManager.cs`, `AccessoryManager.cs`
- **Upgrade**: `EquipmentUpgradeManager.cs`, `UpgradeConfig.cs`, `UpgradeResult.cs`
- **Loot**: `LootManager.cs`, `LootTableData.cs`, `LootDistributionManager.cs`
- **Skins**: `EquipmentSkinManager.cs`, `EquipmentSkinData.cs`
- **Synchronization**: `InventoryNetworkSync.cs`, `EquipmentNetworkSync.cs`, `LootNetworkSync.cs`
- **UI**: `InventoryUIController.cs`, `EquipmentUIController.cs`, `ItemDetailUI.cs`, `EquipmentUpgradeUI.cs`, `EquipmentSkinUI.cs`
- **Utilities**: `ItemStatCalculator.cs`, `ItemTransactionHandler.cs`

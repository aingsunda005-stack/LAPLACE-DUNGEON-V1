# Panduan Setup Equipment & Unity Inspector (Tahap 9)

## 1. Menyiapkan Prefab & Scene
1. Buka `Lobby3DScene.unity` atau `DungeonScene.unity`.
2. Tarik prefab `Assets/Inventory/Prefabs/InventorySystemRig.prefab` ke Hierarchy (akan aktif `DontDestroyOnLoad` bersama `NetworkBootstrap`).
3. Tarik prefab `Assets/Inventory/Prefabs/AndroidInventoryCanvas.prefab` sebagai UI overlay.

## 2. Menghubungkan Socket Model 3D pada Karakter (`RPG_Warrior.prefab`, dst.)
1. Buka setiap prefab karakter di `Assets/Characters/Prefabs/`.
2. Buat child Transform berikut di dalam kerangka tulang karakter:
   - `RightHand_WeaponSocket` (di bawah tangan kanan)
   - `LeftHand_OffhandSocket` (untuk Shield / Dual Blades / Bow)
   - `Head_HelmetSocket`, `Chest_ArmorSocket`, `Gloves_Socket`, `Boots_Socket`, `Accessory_AuraSocket`
3. Pada komponen `WeaponManager`, `ArmorManager`, `AccessoryManager`, dan `EquipmentSkinManager`, seret Transform socket tersebut ke field **Mount Anchor** di Inspector.

## 3. Menghubungkan Referensi ScriptableObject
1. Pilih `InventoryDatabase` pada `InventorySystemRig`:
   - Isi **Item Catalog** dengan `ItemDefinitionCatalog.asset`.
   - Isi **Rarity Table** dengan `RarityTable_Default.asset`.
2. Pilih `EquipmentUpgradeManager`:
   - Isi **Upgrade Config** dengan `UpgradeConfig_Standard.asset`.
3. Pilih `LootManager`:
   - Isi **Boss Loot Table** dengan `LootTable_BossAbyssal.asset`.
4. Pastikan prefab `InventorySystemRig` memiliki komponen `NetworkObject` jika disinkronkan di mode NGO.

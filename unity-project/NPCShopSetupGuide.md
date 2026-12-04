# NPCShopSetupGuide — Setup 6 Jenis NPC Merchant di Unity

## 1. Jenis NPC Merchant yang Tersedia
1. **GeneralMerchant** (`Elara`) — Hub Plaza (Consumables & Enhancement Stones)
2. **WeaponMerchant** (`Vorn`) — Hub Plaza (Class Weapons Tahap 9)
3. **ArmorMerchant** (`Seraphina`) — Hub Plaza (Armor, Helmet, Gloves, Boots)
4. **AccessoryMerchant** (`Lyra`) — Hub Atelier (Ring, Necklace, Bracelet, Earrings)
5. **MaterialMerchant** (`Garrick`) — Dungeon `Room_Safe` (Upgrade Stones & Protection Sigils)
6. **PremiumMerchant** (`Vespera`) — Royal Pavilion (Diamond Skins & Relic Gear)

## 2. Cara Pasang di Scene (`Lobby3DScene` & `DungeonScene`)
1. Drag `Assets/Economy/Prefabs/NPCMerchant_HubRig.prefab` ke Hub atau ke dalam prefab `Room_Safe.prefab`.
2. Buat aset `ShopData` (`Create → Laplace → Economy → NPC Shop Data`) dan hubungkan daftar `ShopItemData`.
3. `NPCShop.cs` mengimplementasikan `IInteractable` dari Tahap 5 (`InteractionDetector`), sehingga tombol interaksi Android otomatis membuka `ShopUIController`.

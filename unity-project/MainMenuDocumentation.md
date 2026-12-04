# Main Menu Documentation (Tahap 3)

## 1. Struktur Menu Utama & Navigasi
`LobbyNavigation.cs` dan `LobbyUIController.cs` menyediakan 7 menu fungsional dalam tata letak **Android Landscape** lengkap dengan `SafeAreaHandler.cs`:

1. **PLAY (`PlayModeUI.cs`)**: Membuka halaman pemilihan mode (Solo, Duo, Squad), animasi loading persiapan, dan event handoff menuju sistem matchmaking Tahap 4 (belum menjalankan matchmaking/gameplay).
2. **CHARACTER (`CharacterManager.cs`, `CharacterPreviewController.cs`)**: Menampilkan karakter 3D di tengah lobby, mendukung rotasi 360°, pergantian karakter, toggle pose memegang senjata, serta deskripsi karakter.
3. **INVENTORY (`InventoryUIManager.cs`)**: Grid item berbasis kategori (`All`, `Outfits`, `Weapons`, `Backpacks`, `Emotes`), panel detail item, dan tampilan *Empty Inventory State* yang siap dihubungkan ke database backend.
4. **SHOP (`ShopUIManager.cs`)**: Tampilan showcase produk, kategori, detail item, dan placeholder harga (tidak ada transaksi pembayaran palsu).
5. **SETTINGS (`ExtendedSettingsUI.cs`)**: Menggabungkan pengaturan **Graphics** (`GraphicsManager.cs` dari Tahap 1), **Audio** (Master/Music/SFX), **Controls** (Camera Sensitivity), **Language**, dan **Display**, dilengkapi **Save Settings** & **Restore Default**.
6. **FRIENDS (`FriendsUIManager.cs`)**: Daftar teman dengan Avatar, Nickname, Player ID, status Online/Offline, pencarian Player ID 10-digit terhubung ke koleksi `playerIds/` Firestore (Tahap 2), Add/Remove Friend, dan Preview Profil.
7. **PARTY (`PartyUIManager.cs`)**: Manajemen slot squad maksimal 4 pemain (Leader, Member, Empty Slot, Invite Friend, Kick khusus Leader, Leave Party) siap integrasi backend multiplayer Tahap 4.

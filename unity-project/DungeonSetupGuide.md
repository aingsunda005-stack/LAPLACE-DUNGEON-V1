# Panduan Setup Dungeon Scene (Tahap 5)

## 1. Memverifikasi Build Settings
1. Buka **File → Build Settings**.
2. Pastikan scene `Assets/Scenes/Dungeon/DungeonScene.unity` terdaftar pada **Build Index 4** setelah `Lobby3DScene.unity` (Index 3).
3. Verifikasi `SceneNames.Dungeon` bernilai `"DungeonScene"`.

## 2. Menyiapkan Prefab Modular di Scene
1. Tarik prefab `Assets/World/Prefabs/Rooms/Room_Starting.prefab` ke posisi `(0, 0, 0)`.
2. Hubungkan antar-ruangan menggunakan prefab dari `Assets/World/Prefabs/Corridors/` (`Straight`, `Corner`, `TJunction`, `Cross`).
3. Tempatkan prefab pintu dari `Assets/World/Prefabs/Doors/` di antara ambang pintu dengan dinding pengapit (jamb) kiri dan kanan yang solid.
4. Pasang `DungeonLightingRig.prefab` lalu daftarkan daftar `RoomController` ke `RoomManager`.

## 3. Menghubungkan Karakter Tahap 4
- Pastikan prefab pemain memiliki tag `Player`, komponen `CharacterController`, `HealthSystem`, `CharacterStats`, dan `WorldInteraction`.
- Saat menekan tombol **Play**, `WorldManager` akan memicu `DungeonData` aktif dan memposisikan pemain menghadap koridor utama.

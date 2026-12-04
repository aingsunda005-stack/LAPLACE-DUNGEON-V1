# Dokumentasi MiniMap & Fog of War (Tahap 5)

## 1. Komponen Utama
- **MiniMapController**: Melacak transformasi dan arah hadap (yaw) pemain setiap frame, menyediakan toggle **Expand / Collapse** serta mode **Fixed vs Rotate With Player**.
- **MiniMapRenderer**: Menampilkan siluet setiap ruangan, koridor penghubung, penanda **Treasure**, **Checkpoint**, **Secret Room**, dan **Exit** lengkap dengan panah arah pemain.
- **FogOfWarController**: Mengungkap grid eksplorasi berdasarkan radius pandang (`explorationRadius`) dan menandai `discoveredRoomIds` saat pemain memasuki ruangan baru.

## 2. Persistensi Fog of War
Daftar ruangan dan secret chamber yang sudah terbuka disimpan oleh `DungeonSaveManager` sehingga pemain tidak kehilangan progres peta saat melanjutkan dungeon.

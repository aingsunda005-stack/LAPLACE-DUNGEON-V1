# Dokumentasi Room, Corridor & Door System (Tahap 5)

## 1. Delapan Tipe Ruangan (`RoomType`)
- **StartingRoom**: Titik awal dungeon yang otomatis terungkap di MiniMap dan memiliki Checkpoint default.
- **CombatRoom**: Ruangan taktis luas (14x14m) siap untuk penempatan musuh pada tahap Combat berikutnya.
- **PuzzleRoom**: Ruangan uji rune dengan pelat tekan dan jalur bercabang.
- **TreasureRoom**: Ruang brankas bercahaya emas (`TreasureGold`) berisi peti Common–Legendary.
- **BossRoomPlaceholder**: Ruang tahta luas (18x18m) dengan pencahayaan dramatis merah (`BossArenaRed`) tanpa AI boss aktif.
- **SecretRoom**: Ruang tersembunyi di balik dinding palsu (`HiddenDoorController.cs`).
- **SafeRoom**: Sanctuary biru tenang (`SafeSanctuaryBlue`) dengan Checkpoint aman.
- **ExitRoom**: Gerbang akhir dungeon yang memicu `DungeonManager.CompleteDungeonExit()`.

## 2. Enam Bentuk Lorong (`CorridorShapeType`)
- `Straight`, `Corner`, `TJunction`, `CrossJunction`, `Narrow`, dan `Wide`. Lebar bersih minimum dipertahankan `>= 3.6–4.0m` agar kamera third-person dan gerak karakter Android tetap nyaman tanpa terjepit.

## 3. Tujuh Tipe Pintu (`DungeonDoorType`)
- `WoodenDoor`, `StoneDoor`, `AncientDoor`, `LockedDoor`, `KeyDoor`, `TreasureDoor`, dan `SecretDoor`. Pintu terkunci mengonsumsi 1 **Dungeon Key** saat berinteraksi melalui `DoorInteraction.cs`.

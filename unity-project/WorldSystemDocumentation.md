# World & Dungeon System Documentation (Tahap 5)

Sistem **World & Dungeon 3D Fantasy Action RPG** untuk project Unity URP Android Landscape (`com.laplace.game`). Arsitektur ini menghubungkan karakter terpilih dari **Tahap 4** ke dalam dungeon modular yang dapat dieksplorasi secara bebas dengan sistem ruangan, lorong, pintu, jebakan, peti harta karun, ruangan rahasia, pencahayaan dinamis, fog, minimap, dan penyimpanan progres.

---

## 1. Struktur Folder Assets/World & Scripts/WorldSystem

```text
Assets/
├── Scenes/Dungeon/DungeonScene.unity (Build Index 4)
├── Scripts/WorldSystem/
│   ├── Core/         (WorldManager, DungeonManager, DungeonData)
│   ├── Rooms/        (RoomManager, RoomController, RoomTrigger)
│   ├── Corridors/    (CorridorController)
│   ├── Doors/        (DoorController, DoorInteraction)
│   ├── Treasure/     (TreasureChest, TreasureRoomManager, TreasureReward)
│   ├── Traps/        (TrapController, TrapTrigger, TrapDamage)
│   ├── Secrets/      (SecretRoomManager, HiddenDoorController)
│   ├── Environment/  (DungeonLighting, DungeonFog, DungeonEnvironment)
│   ├── Minimap/      (MiniMapController, MiniMapRenderer, FogOfWarController)
│   ├── Interaction/  (WorldInteraction, InteractionDetector)
│   └── SaveSystem/   (DungeonSaveManager, DungeonProgressData)
└── World/
    ├── Data/         (DungeonData_CrimsonCrypt.asset, DungeonData_SunkenSanctum.asset)
    ├── Materials/    (10 Material URP dengan GPU Instancing)
    ├── Animations/   (DungeonDoorAnimator, TreasureChestAnimator, HiddenDoorAnimator)
    └── Prefabs/      (Rooms, Corridors, Doors, Treasure, Traps, LightingRig)
```

---

## 2. Alur Integrasi Antar-Tahap

1. **Tahap 2 (Akun Online)**: `DungeonSaveManager` menyinkronkan `DungeonProgressData` ke dokumen Cloud Firestore `users/{uid}/dungeonProgress/{dungeonId}`. Aturan keamanan memblokir pengurangan daftar `openedChestIds` sehingga loot satu kali tidak dapat diduplikasi.
2. **Tahap 3 & 4 (Karakter 3D RPG)**: `WorldManager` memanggil `CharacterManager.Instance.ActiveCharacterController` untuk menempatkan karakter terpilih (Warrior, Mage, Archer, atau Rogue) di **Starting Room** atau checkpoint terakhir.
3. **Interaksi Trap & HealthSystem**: `TrapDamage.cs` membaca `CharacterStats.Defense` lalu memanggil `HealthSystem.ApplyDamage(rawDamage, defense)` dan memicu animasi HitReaction atau Respawn Checkpoint jika HP mencapai 0.

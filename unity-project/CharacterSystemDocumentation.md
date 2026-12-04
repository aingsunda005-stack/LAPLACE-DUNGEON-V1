# Character System Documentation (Tahap 4)

## 1. Arsitektur Modular (`Assets/Scripts/CharacterSystem/`)
Sistem Character System RPG 3D dirancang berbasis komponen dan **ScriptableObject** sehingga developer dapat menambahkan kelas karakter baru tanpa mengubah logika inti:

- **`Core/`**:
  - `CharacterManager.cs`: Mengelola katalog kelas (`Warrior`, `Mage`, `Archer`, `Rogue`), sinkronisasi pilihan karakter ke `users/{uid}/characterState/active` terhubung ke **Player ID** Tahap 2, serta spawning preview ke Lobby 3D Tahap 3.
  - `CharacterController.cs`: Menghubungkan `CharacterData`, `CharacterStats`, `HealthSystem`, `ManaSystem`, `StaminaSystem`, `CharacterLevelSystem`, `SkillManager`, `UltimateManager`, dan `CharacterAnimationController`.
  - `CharacterRuntimeData.cs`: Snapshot data serialisasi untuk sinkronisasi state dengan Firestore.
- **`Data/`**: `CharacterData`, `CharacterStatsData`, `CharacterSkillData`, `CharacterUltimateData`, dan `CharacterAnimationData`.
- **`Animation/`**: Setiap kelas memiliki `AnimatorController` terpisah (`WarriorAnimator.controller`, `MageAnimator.controller`, `ArcherAnimator.controller`, `RogueAnimator.controller`) dengan parameter `MoveSpeed` BlendTree (`Idle`, `Walk`, `Run`, `Sprint`) dan 11 state aksi/reaksi.
- **`UI/`**: `CharacterSelectionUI`, `CharacterStatsUI`, `CharacterLevelUI`, `SkillUI`, dan `UltimateUI`.

## 2. Integrasi Backend Firebase & Lobby 3D
- **Pilihan Karakter Aktif**: Disimpan pada `users/{uid}/characterState/active` dengan validasi enum kelas (`warrior`, `mage`, `archer`, `rogue`) dan `playerId` pada `firestore.rules`.
- **Character Level & EXP**: Koleksi `users/{uid}/characters/{characterId}` bersifat *client read-only* pada field `level`, `exp`, dan `totalExp`; mutasi progresi wajib melalui Cloud Function `grantCharacterExp` (`Firebase/functions/index.js`).
- **Lobby 3D Tahap 3**: Karakter yang dipilih pemain di halaman Character Selection otomatis dimuat di pedestal `Lobby3DScene.unity` dalam state `LobbyIdle`.

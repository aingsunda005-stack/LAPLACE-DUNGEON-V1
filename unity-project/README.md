# Laplace — Unity Android Project (Tahap 1: Project Setup)

Fondasi project Unity Engine (C#) dengan arsitektur modular untuk platform **Android (Landscape)** menggunakan **Universal Render Pipeline (URP)**.

## 1. Spesifikasi Teknis

| Komponen | Konfigurasi |
| :--- | :--- |
| **Game Engine** | Unity 2022.3.40f1 LTS (atau lebih baru) |
| **Render Pipeline** | Universal Render Pipeline (URP 14.0.11) |
| **Bahasa** | C# |
| **Platform Target** | Android |
| **Orientasi** | Landscape Left (Portrait & Auto-Rotation dinonaktifkan) |
| **Minimum API Level** | Android 5.0 Lollipop (API 21) |
| **Target API Level** | Automatic / Latest Google Play Requirement |
| **Scripting Backend** | IL2CPP |
| **Target Architecture** | ARM64 |
| **Graphics API** | Vulkan & OpenGLES3 |
| **Package Name** | `com.laplace.game` |
| **Version** | `1.0.0` |

---

## 2. Struktur Folder Project

```text
Assets/
├── Art/
│   ├── Materials/
│   ├── Textures/
│   ├── Models/
│   ├── Animations/
│   └── Sprites/
├── Audio/
│   ├── Music/
│   └── SFX/
├── Prefabs/
├── Scenes/
│   ├── Boot/           (BootScene.unity)
│   ├── Loading/        (LoadingScene.unity)
│   └── MainMenu/       (MainMenuScene.unity)
├── Scripts/
│   ├── Core/           (GameBootstrap.cs)
│   ├── Managers/       (GraphicsManager.cs)
│   ├── SceneManagement/(SceneController.cs, SceneLoader.cs)
│   ├── Loading/        (LoadingScreenUI.cs, LoadingProgress.cs)
│   ├── Settings/       (QualityPreset.cs, QualityProfileData.cs, QualitySettingsController.cs)
│   └── Utilities/      (PersistentSingleton.cs, SceneNames.cs)
├── Settings/
│   ├── URP/            (URP_Android_Renderer, URP_Android_Low/Medium/High)
│   └── Quality/        (QualityProfile_*.asset, AndroidInputActions.inputactions)
├── UI/
│   ├── Fonts/
│   ├── Sprites/
│   └── Prefabs/
└── Resources/
Packages/
└── manifest.json
ProjectSettings/
```

---

## 3. Cara Instalasi & Membuka Project di Unity

1. **Instalasi Prasyarat**
   - Unduh dan pasang **Unity Hub**.
   - Pasang **Unity Editor 2022.3.40f1 (LTS)** beserta modul **Android Build Support** (termasuk **Android SDK & NDK Tools** serta **OpenJDK**).
2. **Clone Repository**
   ```bash
   git clone https://github.com/<username>/laplace-unity-android.git
   cd laplace-unity-android
   ```
3. **Buka di Unity Hub**
   - Klik **Add > Add project from disk**.
   - Pilih folder root repository ini (yang berisi `Assets/`, `Packages/`, dan `ProjectSettings/`).
   - Unity akan mengunduh paket dari `Packages/manifest.json` secara otomatis dan mengimpor aset.
4. **Verifikasi Build Settings**
   - Buka **File > Build Settings** dan pastikan platform aktif adalah **Android**.
   - Pastikan urutan scene:
     1. `Assets/Scenes/Boot/BootScene.unity` (Index 0)
     2. `Assets/Scenes/Loading/LoadingScene.unity` (Index 1)
     3. `Assets/Scenes/MainMenu/MainMenuScene.unity` (Index 2)

---

## 4. Sistem Inti Tahap 1

### A. Scene Management Flow
`BootScene` (`GameBootstrap.cs`) -> `LoadingScene` (`SceneLoader.cs`) -> `MainMenuScene`.
- Menggunakan `SceneManager.LoadSceneAsync` dengan `allowSceneActivation = false` hingga progres mencapai 100% dan transisi fade-out selesai.
- Dilengkapi guard `IsTransitioning` pada `SceneController.cs` untuk mencegah pemuatan scene ganda.

### B. Android Graphics Quality Presets (URP)
Diatur melalui `GraphicsManager.cs` dan disimpan otomatis di `PlayerPrefs`:

| Preset | Render Scale | Shadow Distance | Anti-Aliasing | Texture Quality | Effects |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **LOW** | `0.70` | `20 m` | `OFF` | Rendah (Mipmap 2) | Minimal |
| **MEDIUM** | `0.85` | `45 m` | `2x MSAA` | Sedang (Mipmap 1) | Sedang |
| **HIGH** | `1.00` | `80 m` | `4x MSAA` | Tinggi (Mipmap 0) | Tinggi |

---

## 5. Tahap 2 — Login & Account System

Lihat dokumentasi lengkap pada:
- [`FirebaseSetup.md`](./FirebaseSetup.md) — Cara membuat Firebase Project, mengaktifkan Auth, Firestore, Storage, dan menempatkan `google-services.json`.
- [`AccountSystemDocumentation.md`](./AccountSystemDocumentation.md) — Arsitektur `AuthManager`, `ProfileManager`, `AccountLevelManager`, skema Firestore `users/{uid}`, dan Security Rules.

---

## 6. Tahap 3 — Main Menu & Lobby 3D

Arsitektur Battle Royale Lobby 3D menggunakan URP Android Landscape (`Lobby3DScene.unity` — Build Index 3):
- [`LobbySystemDocumentation.md`](./LobbySystemDocumentation.md) — Arsitektur Lobby 3D, Camera anti-clipping, Environment Animation, dan optimasi Android.
- [`MainMenuDocumentation.md`](./MainMenuDocumentation.md) — Dokumentasi 7 menu utama (`PLAY`, `CHARACTER`, `INVENTORY`, `SHOP`, `SETTINGS`, `FRIENDS`, `PARTY`) dan `SafeAreaHandler`.
- [`CharacterSetupGuide.md`](./CharacterSetupGuide.md) — Panduan mengganti prefab placeholder karakter 3D dengan model Humanoid FBX/GLTF dan mengisi klip Animator per kelas.
- [`LobbySceneSetup.md`](./LobbySceneSetup.md) — Konfigurasi scene `Lobby3DScene.unity` dan integrasi dari Login Tahap 2.

---

## 7. Tahap 4 — Character System (Action RPG 3D)

Sistem RPG Character System modular terintegrasi ke Lobby 3D & Akun Backend (`Assets/Scripts/CharacterSystem/` & `Assets/Characters/Data/`):
- [`CharacterSystemDocumentation.md`](./CharacterSystemDocumentation.md) — Arsitektur ScriptableObject, CharacterManager, sinkronisasi backend, dan integrasi Lobby 3D.
- [`CharacterClassDocumentation.md`](./CharacterClassDocumentation.md) — Detail kelas **Warrior**, **Mage**, **Archer**, dan **Rogue**.
- [`CharacterStatsDocumentation.md`](./CharacterStatsDocumentation.md) — Kalkulasi stats dinamis, Buff/Debuff, Health/Mana/Stamina, dan kurva EXP Level 1–60.
- [`CharacterSkillDocumentation.md`](./CharacterSkillDocumentation.md) — SkillManager, Cooldown, Object-Pooled VFX, dan Ultimate System.

---

## 8. Tahap 5 — World & Dungeon System (3D Fantasy Dungeon)

Sistem eksplorasi Dungeon 3D modular terintegrasi ke karakter Tahap 4 & Cloud Firestore (`Assets/Scenes/Dungeon/DungeonScene.unity` — Build Index 4):
- [`WorldSystemDocumentation.md`](./WorldSystemDocumentation.md) — Arsitektur `WorldManager`, `DungeonManager`, 27 script C# modular, dan struktur folder `Assets/World/`.
- [`DungeonSetupGuide.md`](./DungeonSetupGuide.md) — Panduan merakit Room & Corridor prefab serta konfigurasi Build Index 4.
- [`RoomSystemDocumentation.md`](./RoomSystemDocumentation.md) — Detail 8 tipe ruangan, 6 bentuk lorong, 7 jenis pintu, dan ruangan rahasia.
- [`TrapSystemDocumentation.md`](./TrapSystemDocumentation.md) — Mekanisme 7 jenis jebakan dan integrasi damage ke `HealthSystem`.
- [`MiniMapDocumentation.md`](./MiniMapDocumentation.md) — MiniMap dinamis, Fog of War, Expand Map, dan rotasi kompas.
- [`EnvironmentSetupGuide.md`](./EnvironmentSetupGuide.md) — 10 material URP GPU-instanced, Lighting, Torch flicker, dan Exponential Fog Android.

---

## 9. Tahap 6 — Combat System (Action RPG 3D)

Sistem pertarungan real-time Action RPG 3D terintegrasi ke Character System Tahap 4, Dungeon Tahap 5, dan kontrol touchscreen Android Landscape (`Assets/Scripts/CombatSystem/` & `Assets/Combat/`):
- [`CombatSystemDocumentation.md`](./CombatSystemDocumentation.md) — Arsitektur Combat System, `CombatStateManager`, dan integrasi Tahap 4 & 5.
- [`AttackSystemGuide.md`](./AttackSystemGuide.md) — Basic Attack, Heavy Attack charging, 3-step Combo per kelas, Dodge i-frames, dan Block Guard Break.
- [`SkillCombatGuide.md`](./SkillCombatGuide.md) — Integrasi Skill 1–3, Ultimate per kelas, dan Object Pooling.
- [`DamageCalculationGuide.md`](./DamageCalculationGuide.md) — Pipeline `DamageCalculator`, `CriticalHitSystem`, deduplikasi hit, dan validasi server.
- [`AndroidCombatControls.md`](./AndroidCombatControls.md) — Layout Virtual Joystick & tombol multi-touch Android Landscape.
- [`AnimatorSetupGuide.md`](./AnimatorSetupGuide.md) — Konfigurasi `CombatPlayerAnimator`, Animation Events, dan urutan setup Inspector.

---

## 10. Tahap 7 — Monster & Boss AI System (Action RPG 3D)

Sistem AI Monster, Elite, Mini Boss, dan Final Boss real-time terintegrasi ke Character System Tahap 4, Dungeon Tahap 5, dan Combat System Tahap 6 (`Assets/Scripts/MonsterSystem/` & `Assets/Monsters/`):
- [`MonsterSystemDocumentation.md`](./MonsterSystemDocumentation.md) — Arsitektur State Machine AI, optimasi Android, dan integrasi Tahap 4–6.
- [`MonsterAISetupGuide.md`](./MonsterAISetupGuide.md) — Setup `MonsterSpawnManager`, Spawn Point, dan Waypoint Patrol.
- [`BossSystemDocumentation.md`](./BossSystemDocumentation.md) — Multi-phase Mini Boss & Final Boss, invulnerability transisi, Enrage, dan Boss Gate Lock.
- [`MonsterLootDocumentation.md`](./MonsterLootDocumentation.md) — Tabel Loot Rarity (Common–Legendary), Gold/EXP drop, dan kesiapan server validation.
- [`NavMeshSetupGuide.md`](./NavMeshSetupGuide.md) — Konfigurasi NavMesh Android Dungeon Room & Corridor.
- [`MonsterAnimationGuide.md`](./MonsterAnimationGuide.md) — Parameter Animator Controller dan Animation Event hit timing.

---

## 11. Tahap 8 — Online Multiplayer System (NGO + UGS)

Sistem Multiplayer Online Client-Server & Server-Authoritative terintegrasi dengan Account (Tahap 2), Character (Tahap 4), Combat (Tahap 6), dan Monster/Boss AI (Tahap 7):
- [`MultiplayerSystemDocumentation.md`](./MultiplayerSystemDocumentation.md) — Arsitektur NGO, Unity Transport, UGS Lobby/Relay, dan Dedicated Server.
- [`UGSSetupGuide.md`](./UGSSetupGuide.md) — Pemasangan paket UPM dan langkah konfigurasi Unity Dashboard.
- [`RelayAndServerGuide.md`](./RelayAndServerGuide.md) — Konfigurasi DTLS Relay & Linux Headless Dedicated Server.
- [`NetworkConfigGuide.md`](./NetworkConfigGuide.md) — Optimasi tick rate, bandwidth Android, interpolasi, dan rate limiter.
- [`MultiplayerSecurityGuide.md`](./MultiplayerSecurityGuide.md) — Server-authoritative damage, anti-speedhack, dan keamanan kredensial.
- [`MultiplayerTestingGuide.md`](./MultiplayerTestingGuide.md) — Panduan pengujian 15 skenario dua client.

---

## 12. Tahap 9 — RPG Inventory & Equipment System

Sistem Inventory, Equipment, Upgrade Forge, Cosmetic Skins, dan Server-Authoritative Loot terintegrasi penuh dengan Tahap 1–8 (`Assets/Scripts/Inventory/` & `Assets/Inventory/`):
- [`InventorySystemDocumentation.md`](./InventorySystemDocumentation.md) — Arsitektur 31 script C#, 10 kategori item, dan integrasi lintas tahap.
- [`EquipmentSetupGuide.md`](./EquipmentSetupGuide.md) — Panduan pemasangan Prefab & socket tulang 3D di Unity Inspector.
- [`LootConfigurationGuide.md`](./LootConfigurationGuide.md) — Konfigurasi Rarity (Common–Mythic), LootTable Boss/Chest, dan mode distribusi Party.
- [`InventoryDatabaseGuide.md`](./InventoryDatabaseGuide.md) — Skema Cloud Firestore, Security Rules, dan Cloud Functions atomik.
- [`InventoryMultiplayerGuide.md`](./InventoryMultiplayerGuide.md) — Sinkronisasi NGO Delta Sync, validasi server, dan anti-duplikasi.
- [`InventoryTestingGuide.md`](./InventoryTestingGuide.md) — 19 test cases verifikasi lengkap sebelum rilis Android.

---

## 13. Tahap 10 — RPG Economy & Currency System

Sistem Ekonomi, Dual Currency (**Gold** & **Diamond**), 6 Jenis **NPC Merchant**, Server-Authoritative Buy/Sell, Treasure Chest, 7-Day Daily Calendar (UTC), Quest Integration (`IQuestCompletionProvider`), dan Immutable Transaction History terintegrasi ke Tahap 1–9 (`Assets/Scripts/Economy/` & `Assets/Economy/`):
- [`EconomySystemDocumentation.md`](./EconomySystemDocumentation.md) — Arsitektur 30 script C# dan sinkronisasi penuh dengan Inventory & Account System.
- [`NPCShopSetupGuide.md`](./NPCShopSetupGuide.md) — Panduan memasang 6 Merchant di Hub Plaza dan Dungeon `Room_Safe`.
- [`CurrencyConfigGuide.md`](./CurrencyConfigGuide.md) — Konfigurasi saldo maksimal Gold/Diamond dan sinkronisasi upgrade Tahap 9.
- [`EconomyDatabaseGuide.md`](./EconomyDatabaseGuide.md) — Skema Cloud Firestore, Security Rules, dan Cloud Functions atomik.
- [`RewardConfigurationGuide.md`](./RewardConfigurationGuide.md) — Konfigurasi 7 tier Treasure Chest, 7-day Daily Reward UTC, dan `IQuestCompletionProvider`.
- [`EconomyMultiplayerGuide.md`](./EconomyMultiplayerGuide.md) — Validasi server, idempotent `txId`, dan sinkronisasi `CurrencyNetworkSync`.
- [`EconomyTestingGuide.md`](./EconomyTestingGuide.md) — 17 test cases verifikasi lengkap sistem ekonomi Android.

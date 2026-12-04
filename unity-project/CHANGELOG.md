# Changelog

All notable changes to this project will be documented in this file.

## [10.0.0] - Tahap 10: RPG Economy & Currency System

### Added
- **30 Script Modular (`Assets/Scripts/Economy/`)**: `EconomyManager`, `EconomyConfig`, `EconomyValidator`, `CurrencyManager`, `CurrencyData`, `CurrencyStorage`, `CurrencyNetworkSync`, `NPCShop`, `ShopManager`, `ShopData`, `ShopItemData`, `PurchaseManager`, `SellManager`, `TreasureRewardManager`, `DailyRewardManager`, `QuestRewardManager`, `RewardData`, `TransactionManager`, `TransactionData`, `TransactionHistory`, `TransactionValidator`, `EconomyDatabase`, `EconomyRepository`, `EconomyUIController`, `ShopUIController`, `DailyRewardUI`, `TreasureRewardUI`, `TransactionHistoryUI`, `EconomyFormatter`, dan `CurrencyCalculator`.
- **ScriptableObject & Prefab (`Assets/Economy/`)**: `EconomyConfig_Master.asset`, `CurrencyData_Gold.asset`, `CurrencyData_Diamond.asset`, `ShopItem_CrimsonPotion.asset`, `ShopItem_SovereignPlate.asset`, `ShopData_HubGeneral.asset`, `ShopData_DungeonSafeMerchant.asset`, `ShopData_PremiumSkins.asset`, `RewardData_EconomyTables.asset`, `EconomySystemRig.prefab`, `AndroidEconomyCanvas.prefab`, dan `NPCMerchant_HubRig.prefab`.
- **Integrasi Penuh Tahap 2–9**: Saldo Gold & Diamond terpisah dengan persistensi Firestore, sinkronisasi Gold dua arah dengan Upgrade/Ekspansi Tahap 9, 6 tipe NPC Merchant (Hub & Safe Room), 7 tier Treasure Chest, 7-day UTC Daily Calendar, antarmuka `IQuestCompletionProvider`, serta Cloud Functions atomik (`processShopPurchaseServer`, `processShopSellServer`, `claimDailyRewardServer`, `claimTreasureChestEconomyServer`).
- **Dokumentasi Tahap 10**: `EconomySystemDocumentation.md`, `NPCShopSetupGuide.md`, `CurrencyConfigGuide.md`, `EconomyDatabaseGuide.md`, `RewardConfigurationGuide.md`, `EconomyMultiplayerGuide.md`, dan `EconomyTestingGuide.md` (17 test cases).

## [9.0.0] - Tahap 9: RPG Inventory & Equipment System

### Added
- **31 Script Modular (`Assets/Scripts/Inventory/`)**: `InventoryManager`, `InventoryDatabase`, `InventorySlot`, `InventoryValidator`, `ItemData`, `ItemInstance`, `ItemDefinition`, `ItemRarityData`, `EquipmentManager`, `EquipmentSlot`, `WeaponManager`, `ArmorManager`, `AccessoryManager`, `EquipmentUpgradeManager`, `UpgradeConfig`, `UpgradeResult`, `LootManager`, `LootTableData`, `LootDistributionManager`, `EquipmentSkinManager`, `EquipmentSkinData`, `InventoryNetworkSync`, `EquipmentNetworkSync`, `LootNetworkSync`, `InventoryUIController`, `EquipmentUIController`, `ItemDetailUI`, `EquipmentUpgradeUI`, `EquipmentSkinUI`, `ItemStatCalculator`, dan `ItemTransactionHandler`.
- **ScriptableObject & Prefab (`Assets/Inventory/`)**: `RarityTable_Default.asset`, `UpgradeConfig_Standard.asset`, `ItemDefinitionCatalog.asset`, `Weapon_CrimsonGreatsword.asset`, `Armor_ValiantCuirass.asset`, `Accessory_RingOfEmbers.asset`, `LootTable_BossAbyssal.asset`, `Skin_SolarAegis.asset`, `InventorySystemRig.prefab`, dan `AndroidInventoryCanvas.prefab`.
- **Integrasi Penuh Tahap 2–8**: `CharacterStats` modifier non-stacking (`eq_bonus_*`), kalkulasi damage senjata Tahap 6, Boss/Chest loot drop Tahap 5 & 7, NGO Delta Sync + Server-Authoritative Upgrade/Loot anti-duplication Tahap 8, serta `firestore.rules` + Cloud Functions (`upgradeEquipmentServer`, `grantValidatedLootServer`).
- **Dokumentasi Tahap 9**: `InventorySystemDocumentation.md`, `EquipmentSetupGuide.md`, `LootConfigurationGuide.md`, `InventoryDatabaseGuide.md`, `InventoryMultiplayerGuide.md`, dan `InventoryTestingGuide.md` (19 test cases).

## [8.0.0] - Tahap 8: Online Multiplayer System (NGO + UGS + Server Authority)

### Added
- **28 Script Modular (`Assets/Scripts/Multiplayer/`)**: `NetworkBootstrap`, `NetworkManagerController`, `NetworkConfig`, `ConnectionManager`, `ConnectionHandler`, `ReconnectManager`, `DisconnectHandler`, `MultiplayerAuthentication`, `SessionValidator`, `MatchmakingManager`, `QuickMatchManager`, `RoomManager`, `RoomCreator`, `RoomJoiner`, `RoomData`, `PartyManager`, `PartyMember`, `PartyInvitation`, `PlayerNetworkSync`, `CharacterNetworkSync`, `MonsterNetworkSync`, `DamageNetworkSync`, `MultiplayerUIController`, `RoomUIController`, `PartyUIController`, `ConnectionUIController`, `NetworkLogger`, dan `NetworkValidator`.
- **Paket UPM & Prefab (`Assets/Multiplayer/`)**: `com.unity.netcode.gameobjects`, `com.unity.transport`, `com.unity.services.core`, `authentication`, `lobby`, `relay`, `NetworkConfig_Android.asset`, `UgsServiceConfig.example.json`, `NetworkPlayerAvatar.prefab`, dan `MultiplayerNetworkRig.prefab`.
- **Server-Authoritative Integrasi Tahap 2–7**: Login tanpa menyimpan password di `PlayerPrefs`, sinkronisasi model & stats karakter Tahap 4, kalkulasi damage sisi server Tahap 6, sinkronisasi HP/Phase/Loot Monster & Boss Tahap 7, serta Reconnect 20 detik & Host Disconnect handling.
- **Dokumentasi Tahap 8**: `MultiplayerSystemDocumentation.md`, `UGSSetupGuide.md`, `RelayAndServerGuide.md`, `NetworkConfigGuide.md`, `MultiplayerSecurityGuide.md`, dan `MultiplayerTestingGuide.md`.

## [7.0.0] - Tahap 7: Monster & Boss AI System (Real-Time 3D Enemy AI)

### Added
- **32 Script Modular (`Assets/Scripts/MonsterSystem/`)**: `MonsterManager`, `MonsterController`, `MonsterStateMachine`, `MonsterSpawnManager`, `MonsterSpawnPoint`, `MonsterPatrolAI`, `MonsterChaseAI`, `MonsterDetection`, `MonsterAttackAI`, `MonsterDefenseAI`, `MonsterHealthSystem`, `MonsterStats`, `MonsterCombatController`, `MonsterDamageReceiver`, `MonsterLootManager`, `MonsterLootTable`, `EliteMonsterController`, `BossController`, `MiniBossController`, `FinalBossController`, `BossPhaseManager`, `BossAttackPattern`, `MonsterAnimationController`, `MonsterData`, `MonsterStatsData`, `MonsterAttackData`, `MonsterLootData`, `MonsterAIData`, `BossPhaseData`, `MonsterHealthUI`, `BossHealthUI`, dan `BossWarningUI`.
- **ScriptableObject, Animator, NavMesh & Prefab (`Assets/Monsters/`)**: 5 profil Monster/Boss (`CryptGhoul`, `ArcaneAcolyte`, `EliteIronWarden`, `MiniBossObsidian`, `FinalBossAbyssal`), 2 Animator Controller, 5 Prefab dengan `LODGroup`, serta `NavMeshConfig_AndroidDungeon.asset`.
- **Integrasi Penuh Tahap 4–6**: Damage monster diproses via `DamageCalculator` Tahap 6, Loot EXP ke `CharacterEXPSystem` Tahap 4, serta `DungeonManager` & `DoorController` Tahap 5 untuk Boss Gate Lock dan Dungeon Completion.
- **Dokumentasi Tahap 7**: `MonsterSystemDocumentation.md`, `MonsterAISetupGuide.md`, `BossSystemDocumentation.md`, `MonsterLootDocumentation.md`, `NavMeshSetupGuide.md`, dan `MonsterAnimationGuide.md`.

## [6.0.0] - Tahap 6: Combat System (Real-Time Action RPG 3D)

### Added
- **25 Script Modular (`Assets/Scripts/CombatSystem/`)**: `CombatManager`, `CombatStateManager`, `CombatController`, `CombatProfileData`, `BasicAttack`, `HeavyAttack`, `ComboAttack`, `DodgeController`, `BlockController`, `TargetLockManager`, `TargetDetection`, `SkillAttackController`, `SkillHitDetection`, `UltimateAttackController`, `DamageCalculator`, `DamageReceiver`, `CriticalHitSystem`, `CooldownManager`, `HitEffectManager`, `DamageNumberUI`, `CameraShakeController`, `CombatUIManager`, `SkillCooldownUI`, `TargetLockUI`, dan `TouchCombatController`.
- **ScriptableObject, Animator & Prefab (`Assets/Combat/`)**: `CombatProfile_Warrior/Mage/Archer/Rogue.asset`, `CombatPlayerAnimator.controller`, `CombatArenaRig.prefab`, `CombatDummyTarget.prefab`, dan `AndroidCombatHUD.prefab`.
- **Integrasi Penuh Tahap 4 & 5**: Memakai `CharacterStats`, `HealthSystem`, `ManaSystem`, `StaminaSystem`, `SkillManager`, dan `UltimateManager` dengan `OverlapSphereNonAlloc`, object pooling, dan multi-touch Android Landscape.
- **Dokumentasi Tahap 6**: `CombatSystemDocumentation.md`, `AttackSystemGuide.md`, `SkillCombatGuide.md`, `DamageCalculationGuide.md`, `AndroidCombatControls.md`, dan `AnimatorSetupGuide.md`.

## [5.0.0] - Tahap 5: World & Dungeon System (3D Fantasy Dungeon)

### Added
- **27 Script Modular (`Assets/Scripts/WorldSystem/`)**: `WorldManager`, `DungeonManager`, `DungeonData`, `RoomManager`, `RoomController`, `RoomTrigger`, `CorridorController`, `DoorController`, `DoorInteraction`, `TreasureChest`, `TreasureRoomManager`, `TreasureReward`, `TrapController`, `TrapTrigger`, `TrapDamage`, `SecretRoomManager`, `HiddenDoorController`, `DungeonLighting`, `DungeonFog`, `DungeonEnvironment`, `MiniMapController`, `MiniMapRenderer`, `FogOfWarController`, `WorldInteraction`, `InteractionDetector`, `DungeonSaveManager`, dan `DungeonProgressData`.
- **Scene & Prefabs Modular (`Assets/Scenes/Dungeon/DungeonScene.unity` — Build Index 4)**: Prefab 8 Room (`Starting`, `Combat`, `Puzzle`, `Treasure`, `BossPlaceholder`, `Secret`, `Safe`, `Exit`), 4 Corridor (`Straight`, `Corner`, `TJunction`, `Cross`), 4 Door (`Wooden`, `Stone`, `Ancient`, `HiddenSecret`), 4 Chest Tier (`Common`–`Legendary`), 3 Trap Prefab, dan `DungeonLightingRig`.
- **10 Material URP & 3 AnimatorController**: GPU Instancing enabled pada seluruh material dungeon plus controller untuk Pintu, Peti Harta Karun, dan Pintu Rahasia.
- **Integrasi Backend & Tahap 4**: Sinkronisasi `users/{uid}/dungeonProgress/{dungeonId}` anti-duplikat loot di Firestore dan damage jebakan langsung menuju `HealthSystem.ApplyDamage()`.
- **Dokumentasi Tahap 5**: `WorldSystemDocumentation.md`, `DungeonSetupGuide.md`, `RoomSystemDocumentation.md`, `TrapSystemDocumentation.md`, `MiniMapDocumentation.md`, dan `EnvironmentSetupGuide.md`.

## [4.0.0] - Tahap 4: Character System (Action RPG 3D)

### Added
- **4 Kelas Utama & Controller Modular**: `WarriorController.cs`, `MageController.cs`, `ArcherController.cs`, dan `RogueController.cs` beserta `CharacterManager.cs`, `CharacterController.cs`, dan `CharacterRuntimeData.cs`.
- **Sistem ScriptableObject Modular (`Data/` & `Assets/Characters/Data/`)**: `CharacterData`, `CharacterStatsData`, `CharacterSkillData`, `CharacterUltimateData`, dan `CharacterAnimationData` untuk seluruh 4 kelas, 12 skill, dan 4 ultimate.
- **Stats, Resource & Progression**: `CharacterStats.cs` (base + level scaling + timed buff/debuff), `HealthSystem.cs`, `ManaSystem.cs`, `StaminaSystem.cs`, `CharacterLevelSystem.cs`, dan `CharacterEXPSystem.cs`.
- **Skills, Object-Pooled VFX & Ultimate**: `SkillManager.cs`, `SkillController.cs`, `SkillCooldown.cs`, `SkillExecutor.cs`, `UltimateManager.cs`, dan `UltimateController.cs`.
- **Animator Terpisah Per Kelas**: `WarriorAnimator.controller`, `MageAnimator.controller`, `ArcherAnimator.controller`, `RogueAnimator.controller`, `CharacterAnimationController.cs`, `CharacterAnimatorManager.cs`, serta 4 prefab `RPG_*.prefab` dengan `LODGroup`.
- **UI & Backend Sync**: `CharacterSelectionUI.cs`, `CharacterStatsUI.cs`, `CharacterLevelUI.cs`, `SkillUI.cs`, `UltimateUI.cs`, aturan Firestore `characterState/active` & `characters/{characterId}`, serta Cloud Function `grantCharacterExp`.
- **Dokumentasi Tahap 4**: `CharacterSystemDocumentation.md`, `CharacterClassDocumentation.md`, `CharacterStatsDocumentation.md`, `CharacterSkillDocumentation.md`, dan pembaruan `CharacterSetupGuide.md`.

## [3.0.0] - Tahap 3: Main Menu & Lobby 3D

### Added
- Environment Lobby 3D URP (`Lobby3DScene.unity`, `LobbyEnvironmentRig.prefab`, `LobbyDynamicSkybox.mat`, `LobbyLightingSettings.lighting`) dengan optimasi Android.
- Sistem karakter 3D & idle animation (`CharacterManager.cs`, `CharacterPreviewController.cs`, `CharacterCatalogData.cs`, `LobbyCharacterAnimator.controller`, 3 prefab placeholder operator).
- Sistem kamera showcase 3D dengan anti-clipping (`LobbyCameraController.cs`, `CharacterCamera.cs`, `CameraTransition.cs`).
- Sistem animasi & pencahayaan dinamis (`LobbyEnvironmentManager.cs` dengan Particle Pooling, `BackgroundAnimationController.cs`, `LobbyLightingController.cs`).
- Antarmuka Main Menu Battle Royale Android Landscape lengkap dengan `SafeAreaHandler.cs`: `MainMenuManager.cs`, `LobbyManager.cs`, `LobbyNavigation.cs`, `LobbyUIController.cs`, `MenuTransitionController.cs`, `PlayModeUI.cs`, `InventoryUIManager.cs`, `ShopUIManager.cs`, `ExtendedSettingsUI.cs`, `FriendsUIManager.cs`, dan `PartyUIManager.cs`.
- Dokumentasi lengkap Tahap 3: `LobbySystemDocumentation.md`, `MainMenuDocumentation.md`, `CharacterSetupGuide.md`, dan `LobbySceneSetup.md`.

## [2.0.0] - Tahap 2: Login & Account System

### Added
- Integrasi Firebase Authentication, Cloud Firestore, dan Firebase Storage (`FirebaseManager.cs`, `FirestoreManager.cs`, `StorageManager.cs`).
- Sistem Autentikasi lengkap: `AuthManager.cs`, `LoginManager.cs`, `RegisterManager.cs`, `LogoutManager.cs`, `AccountVerification.cs`, dan `SessionManager.cs`.
- Sistem Profil & Identitas Pemain: `PlayerData.cs`, `PlayerIDManager.cs` (ID unik 10 digit), `NicknameManager.cs`, `AvatarManager.cs`, dan `ProfileManager.cs`.
- Sistem Level Akun read-only sisi client: `AccountLevelManager.cs` & `AccountEXPManager.cs` dengan validasi mutasi di backend (`Firebase/functions/index.js`).
- Antarmuka Dark Theme responsif: `LoginUI.cs`, `RegisterUI.cs`, `VerificationUI.cs`, `ProfileUI.cs`, dan `AccountLoadingUI.cs`.
- Aturan keamanan produksi: `Firebase/firestore.rules`, `Firebase/storage.rules`, `FirebaseSetup.md`, dan `AccountSystemDocumentation.md`.

## [1.0.0] - Tahap 1: Project Setup

### Added
- Konfigurasi Unity Project 2022.3 LTS dengan Universal Render Pipeline (URP 14.0.11) khusus Android.
- Struktur folder `Assets/` modular lengkap (`Art`, `Audio`, `Prefabs`, `Scenes`, `Scripts`, `Settings`, `UI`, `Resources`).
- Scene Management System (`GameBootstrap.cs`, `SceneController.cs`, `SceneLoader.cs`, `SceneNames.cs`, `PersistentSingleton.cs`).
- Tiga scene utama: `BootScene.unity`, `LoadingScene.unity`, dan `MainMenuScene.unity` terdaftar di `EditorBuildSettings.asset`.
- Loading Screen System responsif (`LoadingScreenUI.cs`, `LoadingProgress.cs`) dengan fade in/out, progress bar, persentase 0–100%, spinner animasi, dan status text.
- Android Graphics Quality System (`GraphicsManager.cs`, `QualitySettingsController.cs`, `QualityPreset.cs`, `QualityProfileData.cs`) untuk preset `LOW`, `MEDIUM`, dan `HIGH` lengkap dengan persistensi `PlayerPrefs`.
- Pengaturan Android Player Settings (`com.laplace.game`, Landscape-only, Min API 21, Target API terbaru, IL2CPP + ARM64, Vulkan & OpenGLES3).
- Kelengkapan repository GitHub (`README.md`, `.gitignore`, `LICENSE`, `CHANGELOG.md`).

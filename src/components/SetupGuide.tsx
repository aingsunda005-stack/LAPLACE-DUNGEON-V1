import { REQUIRED_ASSET_DIRECTORIES } from '../data/unityProjectFiles';

interface SetupGuideProps {
  onDownloadZip: () => void;
}

const FOLDER_TREE = `Assets/
├── Art/
│   ├── Materials/
│   ├── Textures/
│   ├── Models/
│   ├── Animations/
│   └── Sprites/
├── Audio/
│   ├── Music/
│   └── SFX/
├── Characters/
│   ├── Models/
│   ├── Animations/     (LobbyCharacter, Warrior, Mage, Archer, Rogue AnimatorControllers)
│   ├── Materials/
│   ├── Prefabs/        (OperatorPlaceholder_*, RPG_Warrior/Mage/Archer/Rogue.prefab)
│   └── Data/           (CharacterData_*, CharacterStats_*, Skill_*, Ultimate_*.asset)
├── Environment/
│   ├── Models/
│   ├── Materials/
│   ├── Skybox/         (LobbyDynamicSkybox.mat)
│   ├── Lighting/       (LobbyLightingSettings.lighting)
│   └── Particles/
├── Lobby/
│   ├── Scenes/         (Lobby3DScene.unity)
│   ├── Prefabs/        (LobbyEnvironmentRig.prefab)
│   ├── Cameras/
│   └── Animations/
├── Prefabs/
├── Scenes/
│   ├── Boot/           (BootScene.unity)
│   ├── Loading/        (LoadingScene.unity)
│   ├── MainMenu/       (MainMenuScene.unity)
│   └── Dungeon/        (DungeonScene.unity)
├── Scripts/
│   ├── Core/           (GameBootstrap.cs)
│   ├── Managers/       (GraphicsManager.cs)
│   ├── SceneManagement/(SceneController.cs, SceneLoader.cs)
│   ├── Loading/        (LoadingScreenUI.cs, LoadingProgress.cs)
│   ├── Settings/       (QualityPreset.cs, QualityProfileData.cs, QualitySettingsController.cs)
│   ├── Account/        (AuthManager, LoginManager, RegisterManager, LogoutManager, AccountVerification, SessionManager)
│   ├── Profile/        (ProfileManager, PlayerData, NicknameManager, AvatarManager, PlayerIDManager)
│   ├── Level/          (AccountLevelManager, AccountEXPManager)
│   ├── Database/       (FirebaseManager, FirestoreManager, StorageManager)
│   ├── UI/             (LoginUI, RegisterUI, ProfileUI, VerificationUI, AccountLoadingUI)
│   ├── Lobby/
│   │   ├── Managers/   (MainMenuManager, LobbyManager, CharacterManager, LobbyEnvironmentManager)
│   │   ├── Controllers/(LobbyNavigation, MenuTransitionController, LobbyUIController)
│   │   ├── Characters/ (CharacterPreviewController, CharacterCatalogData)
│   │   ├── Camera/     (LobbyCameraController, CharacterCamera, CameraTransition)
│   │   ├── Environment/(BackgroundAnimationController, LobbyLightingController)
│   │   └── UI/         (PlayModeUI, InventoryUIManager, ShopUIManager, ExtendedSettingsUI, FriendsUIManager, PartyUIManager, SafeAreaHandler)
│   ├── CharacterSystem/
│   │   ├── Core/       (CharacterManager, CharacterController, CharacterRuntimeData)
│   │   ├── Classes/    (WarriorController, MageController, ArcherController, RogueController)
│   │   ├── Stats/      (CharacterStats, HealthSystem, ManaSystem, StaminaSystem)
│   │   ├── Progression/(CharacterLevelSystem, CharacterEXPSystem)
│   │   ├── Skills/     (SkillManager, SkillController, SkillCooldown, SkillExecutor)
│   │   ├── Ultimate/   (UltimateManager, UltimateController)
│   │   ├── Animation/  (CharacterAnimationController, CharacterAnimatorManager)
│   │   ├── Data/       (CharacterData, CharacterStatsData, CharacterSkillData, CharacterUltimateData, CharacterAnimationData)
│   │   └── UI/         (CharacterSelectionUI, CharacterStatsUI, CharacterLevelUI, SkillUI, UltimateUI)
│   ├── WorldSystem/
│   │   ├── Core/       (WorldManager, DungeonManager, DungeonData)
│   │   ├── Rooms/      (RoomManager, RoomController, RoomTrigger)
│   │   ├── Corridors/  (CorridorController)
│   │   ├── Doors/      (DoorController, DoorInteraction)
│   │   ├── Treasure/   (TreasureChest, TreasureRoomManager, TreasureReward)
│   │   ├── Traps/      (TrapController, TrapTrigger, TrapDamage)
│   │   ├── Secrets/    (SecretRoomManager, HiddenDoorController)
│   │   ├── Environment/(DungeonLighting, DungeonFog, DungeonEnvironment)
│   │   ├── Minimap/    (MiniMapController, MiniMapRenderer, FogOfWarController)
│   │   ├── Interaction/(WorldInteraction, InteractionDetector)
│   │   └── SaveSystem/ (DungeonSaveManager, DungeonProgressData)
│   ├── CombatSystem/
│   │   ├── Core/       (CombatManager, CombatStateManager, CombatController)
│   │   ├── Data/       (CombatProfileData)
│   │   ├── Attacks/    (BasicAttack, HeavyAttack, ComboAttack)
│   │   ├── Defense/    (DodgeController, BlockController)
│   │   ├── Targeting/  (TargetLockManager, TargetDetection)
│   │   ├── Skills/     (SkillAttackController, SkillHitDetection)
│   │   ├── Ultimate/   (UltimateAttackController)
│   │   ├── Damage/     (DamageCalculator, DamageReceiver, CriticalHitSystem)
│   │   ├── Cooldown/   (CooldownManager)
│   │   ├── Effects/    (HitEffectManager, DamageNumberUI, CameraShakeController)
│   │   └── UI/         (CombatUIManager, SkillCooldownUI, TargetLockUI, TouchCombatController)
│   ├── MonsterSystem/
│   │   ├── Core/       (MonsterManager, MonsterController, MonsterStateMachine)
│   │   ├── Spawn/      (MonsterSpawnManager, MonsterSpawnPoint)
│   │   ├── AI/         (MonsterPatrolAI, MonsterChaseAI, MonsterDetection, MonsterAttackAI, MonsterDefenseAI)
│   │   ├── Stats/      (MonsterHealthSystem, MonsterStats)
│   │   ├── Combat/     (MonsterCombatController, MonsterDamageReceiver)
│   │   ├── Loot/       (MonsterLootManager, MonsterLootTable)
│   │   ├── Elite/      (EliteMonsterController)
│   │   ├── Boss/       (BossController, MiniBossController, FinalBossController, BossPhaseManager, BossAttackPattern)
│   │   ├── Animation/  (MonsterAnimationController)
│   │   ├── Data/       (MonsterData, MonsterStatsData, MonsterAttackData, MonsterLootData, MonsterAIData, BossPhaseData)
│   │   └── UI/         (MonsterHealthUI, BossHealthUI, BossWarningUI)
│   ├── Multiplayer/
│   │   ├── Core/       (NetworkBootstrap, NetworkManagerController, NetworkConfig)
│   │   ├── Connection/ (ConnectionManager, ConnectionHandler, ReconnectManager, DisconnectHandler)
│   │   ├── Auth/       (MultiplayerAuthentication, SessionValidator)
│   │   ├── Matchmaking/(MatchmakingManager, QuickMatchManager)
│   │   ├── Room/       (RoomManager, RoomCreator, RoomJoiner, RoomData)
│   │   ├── Party/      (PartyManager, PartyMember, PartyInvitation)
│   │   ├── Sync/       (PlayerNetworkSync, CharacterNetworkSync, MonsterNetworkSync, DamageNetworkSync)
│   │   ├── UI/         (MultiplayerUIController, RoomUIController, PartyUIController, ConnectionUIController)
│   │   └── Utilities/  (NetworkLogger, NetworkValidator)
│   ├── Inventory/
│   │   ├── Core/       (InventoryManager, InventoryDatabase, InventorySlot, InventoryValidator)
│   │   ├── Items/      (ItemData, ItemInstance, ItemDefinition, ItemRarityData)
│   │   ├── Equipment/  (EquipmentManager, EquipmentSlot, WeaponManager, ArmorManager, AccessoryManager)
│   │   ├── Upgrade/    (EquipmentUpgradeManager, UpgradeConfig, UpgradeResult)
│   │   ├── Loot/       (LootManager, LootTableData, LootDistributionManager)
│   │   ├── Skins/      (EquipmentSkinManager, EquipmentSkinData)
│   │   ├── Sync/       (InventoryNetworkSync, EquipmentNetworkSync, LootNetworkSync)
│   │   ├── UI/         (InventoryUIController, EquipmentUIController, ItemDetailUI, EquipmentUpgradeUI, EquipmentSkinUI)
│   │   └── Utilities/  (ItemStatCalculator, ItemTransactionHandler)
│   ├── Economy/
│   │   ├── Core/       (EconomyManager, EconomyConfigData, CurrencyData)
│   │   ├── Currency/   (CurrencyManager, CurrencyStorage, GoldManager, DiamondManager)
│   │   ├── Shop/       (NPCShopManager, ShopCatalogData, ShopItemData, ShopUIManager, ShopTransactionValidator, BuySellController)
│   │   ├── Rewards/    (TreasureRewardManager, DailyRewardManager, QuestRewardBridge, RewardConfigData)
│   │   ├── Transactions/(TransactionHistoryManager, TransactionRecord, TransactionLogger, TransactionValidator)
│   │   ├── Database/   (EconomyDatabaseService, EconomySyncController)
│   │   ├── UI/         (CurrencyHUDUI, ShopItemSlotUI, ShopConfirmationModal, DailyRewardUI, TransactionHistoryUI)
│   │   └── Utilities/  (CurrencyFormatter, EconomySecurityValidator)
│   └── Utilities/      (PersistentSingleton.cs, SceneNames.cs)
├── Economy/
│   ├── ScriptableObjects/ (CurrencyConfig_*, ShopCatalog_*, DailyRewardCalendar_7Days, TreasureRewardTable_Default.asset)
│   ├── Prefabs/        (EconomySystemRig.prefab, NPC_MerchantStand_Hub.prefab, AndroidEconomyShopCanvas.prefab)
│   ├── Icons/
│   ├── NPC/
│   └── Materials/
├── Inventory/
│   ├── Data/           (RarityTable_Default, UpgradeConfig_Standard, ItemDefinitionCatalog, Weapon_*, Armor_*, Accessory_*, LootTable_*, Skin_*.asset)
│   ├── Prefabs/        (InventorySystemRig.prefab, AndroidInventoryCanvas.prefab)
│   ├── Icons/
│   ├── Models/
│   ├── Materials/
│   └── Animations/
├── Combat/
│   ├── Data/           (CombatProfile_Warrior/Mage/Archer/Rogue.asset)
│   ├── Animations/     (CombatPlayerAnimator.controller)
│   └── Prefabs/        (CombatArenaRig, CombatDummyTarget, AndroidCombatHUD.prefab)
├── Monsters/
│   ├── Data/           (MonsterData_*, MonsterLoot_BossLegendary, BossPhase_AbyssalSovereign.asset)
│   ├── Animations/     (MonsterStandardAnimator, BossSovereignAnimator.controller)
│   ├── Prefabs/        (Monster_CryptGhoul, Monster_EliteIronWarden, Boss_MiniObsidian, Boss_FinalAbyssal, MonsterSpawnRig.prefab)
│   └── NavMesh/        (NavMeshConfig_AndroidDungeon.asset)
├── Multiplayer/
│   ├── Data/           (NetworkConfig_Android.asset, UgsServiceConfig.example.json)
│   └── Prefabs/        (NetworkPlayerAvatar.prefab, MultiplayerNetworkRig.prefab)
├── World/
│   ├── Data/           (DungeonData_*.asset)
│   ├── Materials/      (DungeonStone_Floor/Wall/Moss, DungeonLavaGlow, etc.)
│   ├── Animations/     (Door, TreasureChest, SpikeTrap AnimatorControllers)
│   └── Prefabs/        (Rooms, Corridors, Doors, Chests, Traps, DungeonLightingRig)
├── Settings/
│   ├── URP/            (URP_Android_Renderer, URP_Android_Low/Medium/High)
│   └── Quality/        (QualityProfile_*.asset, AndroidInputActions.inputactions)
├── UI/
│   ├── Fonts/
│   ├── Sprites/
│   ├── Prefabs/
│   ├── MainMenu/
│   ├── Character/
│   ├── Inventory/
│   ├── Shop/
│   ├── Settings/
│   ├── Friends/
│   └── Party/
├── Resources/
└── google-services.example.json
Firebase/
├── firestore.rules
├── storage.rules
└── functions/index.js
Packages/
└── manifest.json
ProjectSettings/`;

export function SetupGuide({ onDownloadZip }: SetupGuideProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              GitHub-Ready Unity Android Setup (Stage 1–10)
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              The complete Unity project resides in the <span className="font-mono text-slate-800">unity-project/</span> directory and can be exported as a clean archive ready for Unity Hub and GitHub without <span className="font-mono text-slate-800">Library/</span>, <span className="font-mono text-slate-800">Temp/</span>, <span className="font-mono text-slate-800">Obj/</span>, <span className="font-mono text-slate-800">Logs/</span>, <span className="font-mono text-slate-800">Build/</span>, or secret <span className="font-mono text-slate-800">google-services.json</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadZip}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
          >
            Download Project (.zip)
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">
              01. Open in Unity Hub &amp; Configure Stage 3 Scene
            </h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
              <li>
                Install <strong className="font-semibold text-slate-800">Unity 2022.3.40f1 LTS</strong> (or newer) with the <strong className="font-semibold text-slate-800">Android Build Support</strong> module (SDK, NDK, OpenJDK).
              </li>
              <li>
                Extract the downloaded archive or clone your repository containing <span className="font-mono text-xs text-slate-800">Assets/</span>, <span className="font-mono text-xs text-slate-800">Packages/</span>, <span className="font-mono text-xs text-slate-800">ProjectSettings/</span>, and <span className="font-mono text-xs text-slate-800">Firebase/</span>.
              </li>
              <li>
                Follow <span className="font-mono text-xs text-slate-800">FirebaseSetup.md</span> and <span className="font-mono text-xs text-slate-800">LobbySceneSetup.md</span> to connect Firebase SDK and inspect <span className="font-mono text-xs text-slate-800">Lobby3DScene.unity</span>.
              </li>
              <li>
                Switch Build Target to <strong className="font-semibold text-slate-800">Android</strong> via <strong className="font-semibold text-slate-800">File → Build Settings</strong> and run <span className="font-mono text-xs text-slate-800">BootScene</span> or <span className="font-mono text-xs text-slate-800">Lobby3DScene</span>.
              </li>
            </ol>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">
              02. Upload to GitHub
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
{`git init
git add .
git commit -m "feat: stage 10 RPG economy, Gold/Diamond, 6 NPC shops & ledger"
git branch -M main
git remote add origin https://github.com/<user>/laplace-unity-android.git
git push -u origin main`}
            </pre>
            <p className="mt-2.5 text-xs text-slate-500">
              Included docs: <span className="font-mono">README.md</span>, <span className="font-mono">EconomySystemDocumentation.md</span>, <span className="font-mono">NPCShopSetupGuide.md</span>, <span className="font-mono">CurrencyConfigGuide.md</span>, <span className="font-mono">EconomyDatabaseGuide.md</span>, <span className="font-mono">RewardConfigurationGuide.md</span>, <span className="font-mono">EconomyMultiplayerGuide.md</span>, <span className="font-mono">EconomyTestingGuide.md</span>, <span className="font-mono">InventorySystemDocumentation.md</span>, <span className="font-mono">MultiplayerSystemDocumentation.md</span>, and <span className="font-mono">CombatSystemDocumentation.md</span>.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Assets Folder Hierarchy
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {REQUIRED_ASSET_DIRECTORIES.length} directories verified
          </span>
        </div>

        <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
          {FOLDER_TREE}
        </pre>
      </section>
    </div>
  );
}

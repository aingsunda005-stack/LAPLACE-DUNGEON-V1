import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE7_CORE_AI_GUIDS } from './unityStage7MonsterCoreAIScripts';
import { STAGE7_BOSS_LOOT_UI_GUIDS } from './unityStage7MonsterBossLootUIScripts';

export const STAGE7_ASSET_GUIDS = {
  MonsterDataCryptGhoul: 'f7a00000000000000000000000000001',
  MonsterDataArcaneAcolyte: 'f7a00000000000000000000000000002',
  MonsterDataEliteIronWarden: 'f7a00000000000000000000000000003',
  MonsterDataMiniBossObsidian: 'f7a00000000000000000000000000004',
  MonsterDataFinalBossAbyssal: 'f7a00000000000000000000000000005',
  MonsterLootBossLegendary: 'f7a00000000000000000000000000006',
  BossPhaseAbyssalSovereign: 'f7a00000000000000000000000000007',
  MonsterStandardAnimator: 'f7a00000000000000000000000000008',
  BossSovereignAnimator: 'f7a00000000000000000000000000009',
  MonsterCryptGhoulPrefab: 'f7a0000000000000000000000000000a',
  MonsterEliteIronWardenPrefab: 'f7a0000000000000000000000000000b',
  BossMiniObsidianPrefab: 'f7a0000000000000000000000000000c',
  BossFinalAbyssalPrefab: 'f7a0000000000000000000000000000d',
  MonsterSpawnRigPrefab: 'f7a0000000000000000000000000000e',
  NavMeshConfigAndroidDungeon: 'f7a0000000000000000000000000000f',
} as const;

export const UNITY_STAGE7_ASSETS_AND_DOCS: UnityFileRecord[] = [
  // =========================================================================
  // SCRIPTABLEOBJECT ASSETS (.asset)
  // =========================================================================
  {
    path: 'Assets/Monsters/Data/MonsterData_CryptGhoul.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterDataCryptGhoul,
    summary: 'MonsterData ScriptableObject asset for Crypt Ghoul Stalker (Normal Melee).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterData}, type: 3}
  m_Name: MonsterData_CryptGhoul
  monsterId: crimson_ghoul
  monsterName: Crypt Ghoul Stalker
  monsterType: 0
  monsterLevel: 6
  monsterPrefab: {fileID: 100001, guid: ${STAGE7_ASSET_GUIDS.MonsterCryptGhoulPrefab}, type: 3}
  animatorController: {fileID: 9100000, guid: ${STAGE7_ASSET_GUIDS.MonsterStandardAnimator}, type: 2}
  maxHp: 460
  attack: 68
  defense: 42
  movementSpeed: 4.1
  detectionRange: 9
  attackRange: 2.35
  attackCooldown: 1.85
`,
  },
  {
    path: 'Assets/Monsters/Data/MonsterData_ArcaneAcolyte.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterDataArcaneAcolyte,
    summary: 'MonsterData ScriptableObject asset for Arcane Crypt Acolyte (Normal Ranged).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterData}, type: 3}
  m_Name: MonsterData_ArcaneAcolyte
  monsterId: arcane_acolyte
  monsterName: Arcane Crypt Acolyte
  monsterType: 0
  monsterLevel: 7
  animatorController: {fileID: 9100000, guid: ${STAGE7_ASSET_GUIDS.MonsterStandardAnimator}, type: 2}
  maxHp: 390
  attack: 82
  defense: 34
  movementSpeed: 3.4
  detectionRange: 11.5
  attackRange: 8.2
  attackCooldown: 2.35
`,
  },
  {
    path: 'Assets/Monsters/Data/MonsterData_EliteIronWarden.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterDataEliteIronWarden,
    summary: 'MonsterData ScriptableObject asset for Ironclad Crypt Warden (Elite Defender).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterData}, type: 3}
  m_Name: MonsterData_EliteIronWarden
  monsterId: ironclad_warden
  monsterName: Ironclad Crypt Warden
  monsterType: 1
  monsterLevel: 11
  monsterPrefab: {fileID: 100001, guid: ${STAGE7_ASSET_GUIDS.MonsterEliteIronWardenPrefab}, type: 3}
  animatorController: {fileID: 9100000, guid: ${STAGE7_ASSET_GUIDS.MonsterStandardAnimator}, type: 2}
  maxHp: 1150
  attack: 112
  defense: 96
  movementSpeed: 3.65
  detectionRange: 11.5
  attackRange: 2.85
  attackCooldown: 2.1
`,
  },
  {
    path: 'Assets/Monsters/Data/MonsterData_MiniBossObsidian.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterDataMiniBossObsidian,
    summary: 'MonsterData ScriptableObject asset for Obsidian Gatekeeper (Mini Boss Lv. 15).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterData}, type: 3}
  m_Name: MonsterData_MiniBossObsidian
  monsterId: obsidian_colossus
  monsterName: Obsidian Gatekeeper
  monsterType: 2
  monsterLevel: 15
  monsterPrefab: {fileID: 100001, guid: ${STAGE7_ASSET_GUIDS.BossMiniObsidianPrefab}, type: 3}
  animatorController: {fileID: 9100000, guid: ${STAGE7_ASSET_GUIDS.BossSovereignAnimator}, type: 2}
  lootTable: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterLootBossLegendary}, type: 2}
  maxHp: 2150
  attack: 138
  defense: 118
  movementSpeed: 3.55
  detectionRange: 14.5
  attackRange: 3.4
  attackCooldown: 2.2
`,
  },
  {
    path: 'Assets/Monsters/Data/MonsterData_FinalBossAbyssal.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterDataFinalBossAbyssal,
    summary: 'MonsterData ScriptableObject asset for Malakor, Abyssal Sovereign (Final Boss Lv. 25).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterData}, type: 3}
  m_Name: MonsterData_FinalBossAbyssal
  monsterId: abyssal_sovereign
  monsterName: Malakor, Abyssal Sovereign
  monsterType: 3
  monsterLevel: 25
  monsterPrefab: {fileID: 100001, guid: ${STAGE7_ASSET_GUIDS.BossFinalAbyssalPrefab}, type: 3}
  animatorController: {fileID: 9100000, guid: ${STAGE7_ASSET_GUIDS.BossSovereignAnimator}, type: 2}
  lootTable: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterLootBossLegendary}, type: 2}
  bossPhaseData: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.BossPhaseAbyssalSovereign}, type: 2}
  maxHp: 3400
  attack: 162
  defense: 132
  movementSpeed: 3.9
  detectionRange: 17.5
  attackRange: 3.8
  attackCooldown: 2.05
`,
  },
  {
    path: 'Assets/Monsters/Data/MonsterLoot_BossLegendary.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterLootBossLegendary,
    summary: 'MonsterLootData ScriptableObject asset configuring Epic/Legendary boss drops, Gold, and EXP rewards.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterLootData}, type: 3}
  m_Name: MonsterLoot_BossLegendary
  expReward: 1650
  minGold: 420
  maxGold: 600
  requireServerVerificationForRareDrops: 1
  entries:
  - itemId: sovereign_crown_shard
    itemName: Abyssal Crown Fragment
    rarity: 3
    dropChance: 1
    minQuantity: 2
    maxQuantity: 3
  - itemId: malakor_runeblade
    itemName: Runeblade of the Sovereign
    rarity: 4
    dropChance: 0.75
    minQuantity: 1
    maxQuantity: 1
`,
  },
  {
    path: 'Assets/Monsters/Data/BossPhase_AbyssalSovereign.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.BossPhaseAbyssalSovereign,
    summary: 'BossPhaseData ScriptableObject asset defining 3 Final Boss phases, invulnerability windows, and 20% Enrage.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.BossPhaseData}, type: 3}
  m_Name: BossPhase_AbyssalSovereign
  isFinalBoss: 1
  enrageHpPercent: 20
  enrageDamageMultiplier: 1.25
  enrageSpeedMultiplier: 1.2
  introDurationSeconds: 1.2
  phases:
  - phaseName: 'Phase 1: Sovereign Edge'
    phaseNumber: 1
    triggerHpPercent: 100
    damageMultiplier: 1
    speedMultiplier: 1
    cooldownMultiplier: 1
    activateDefensiveShield: 0
    transitionInvulnerableSeconds: 0
    phaseAbilityName: Abyssal Cleave
  - phaseName: 'Phase 2: Arcane Dominion'
    phaseNumber: 2
    triggerHpPercent: 65
    damageMultiplier: 1.2
    speedMultiplier: 1.15
    cooldownMultiplier: 0.85
    activateDefensiveShield: 1
    transitionInvulnerableSeconds: 1.2
    phaseAbilityName: Void Spear Barrage
  - phaseName: 'Phase 3: Abyssal Cataclysm'
    phaseNumber: 3
    triggerHpPercent: 30
    damageMultiplier: 1.42
    speedMultiplier: 1.3
    cooldownMultiplier: 0.72
    activateDefensiveShield: 1
    transitionInvulnerableSeconds: 1.35
    phaseAbilityName: Sovereign Judgment Nova
`,
  },

  // =========================================================================
  // ANIMATOR CONTROLLERS
  // =========================================================================
  {
    path: 'Assets/Monsters/Animations/MonsterStandardAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterStandardAnimator,
    summary: 'Standard & Elite Monster Animator Controller with MoveSpeed Blend Tree, Attack, Defend, Stagger, and Death.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_Name: MonsterStandardAnimator
  m_AnimatorParameters:
  - m_Name: MoveSpeed
    m_Type: 1
    m_DefaultFloat: 0
  - m_Name: IsDefending
    m_Type: 4
    m_DefaultBool: 0
  - m_Name: Attack
    m_Type: 9
  - m_Name: Hit
    m_Type: 9
  - m_Name: Stagger
    m_Type: 9
  - m_Name: Die
    m_Type: 9
`,
  },
  {
    path: 'Assets/Monsters/Animations/BossSovereignAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.BossSovereignAnimator,
    summary: 'Mini Boss & Final Boss Animator Controller supporting Intro, PhaseTransition, Ultimate, and Multi-Attack patterns.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_Name: BossSovereignAnimator
  m_AnimatorParameters:
  - m_Name: MoveSpeed
    m_Type: 1
    m_DefaultFloat: 0
  - m_Name: IsDefending
    m_Type: 4
    m_DefaultBool: 0
  - m_Name: Attack
    m_Type: 9
  - m_Name: HeavyAttack
    m_Type: 9
  - m_Name: SpecialAttack
    m_Type: 9
  - m_Name: PhaseTransition
    m_Type: 9
  - m_Name: Die
    m_Type: 9
`,
  },

  // =========================================================================
  // PREFABS & NAVMESH CONFIG
  // =========================================================================
  {
    path: 'Assets/Monsters/Prefabs/Monster_CryptGhoul.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterCryptGhoulPrefab,
    summary: 'Crypt Ghoul Stalker prefab with NavMeshAgent, MonsterController, StateMachine, AI modules, and LODGroup.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: Monster_CryptGhoul
  m_TagString: Enemy
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!195 &100003
NavMeshAgent:
  m_GameObject: {fileID: 100001}
  m_Speed: 4.1
  m_AngularSpeed: 420
  m_StoppingDistance: 1.9
  m_Radius: 0.48
  m_Height: 1.9
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterController}, type: 3}
  monsterData: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterDataCryptGhoul}, type: 2}
--- !u!205 &100005
LODGroup:
  m_GameObject: {fileID: 100001}
  m_FadeMode: 0
`,
  },
  {
    path: 'Assets/Monsters/Prefabs/Monster_EliteIronWarden.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterEliteIronWardenPrefab,
    summary: 'Elite Ironclad Crypt Warden prefab equipped with EliteMonsterController, Shield Block AI, and Elite Health UI.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: Monster_EliteIronWarden
  m_TagString: Enemy
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalScale: {x: 1.22, y: 1.22, z: 1.22}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterController}, type: 3}
  monsterData: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterDataEliteIronWarden}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_BOSS_LOOT_UI_GUIDS.EliteMonsterController}, type: 3}
`,
  },
  {
    path: 'Assets/Monsters/Prefabs/Boss_MiniObsidian.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.BossMiniObsidianPrefab,
    summary: 'Obsidian Gatekeeper Mini Boss prefab with MiniBossController, PhaseManager, and BossHealthUI binding.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: Boss_MiniObsidian
  m_TagString: Enemy
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalScale: {x: 1.45, y: 1.45, z: 1.45}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterController}, type: 3}
  monsterData: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterDataMiniBossObsidian}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_BOSS_LOOT_UI_GUIDS.MiniBossController}, type: 3}
`,
  },
  {
    path: 'Assets/Monsters/Prefabs/Boss_FinalAbyssal.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.BossFinalAbyssalPrefab,
    summary: 'Malakor, Abyssal Sovereign Final Boss prefab with FinalBossController, 3-Phase BossPhaseManager, and Telegraph rig.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: Boss_FinalAbyssal
  m_TagString: Enemy
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalScale: {x: 1.65, y: 1.65, z: 1.65}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterController}, type: 3}
  monsterData: {fileID: 11400000, guid: ${STAGE7_ASSET_GUIDS.MonsterDataFinalBossAbyssal}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_BOSS_LOOT_UI_GUIDS.FinalBossController}, type: 3}
`,
  },
  {
    path: 'Assets/Monsters/Prefabs/MonsterSpawnRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.MonsterSpawnRigPrefab,
    summary: 'Dungeon encounter rig containing MonsterManager and MonsterSpawnManager.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: MonsterSpawnRig
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterManager}, type: 3}
  maxConcurrentMonsters: 18
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE7_CORE_AI_GUIDS.MonsterSpawnManager}, type: 3}
  spawnActivationDistance: 28
  maxMonstersPerArea: 8
`,
  },
  {
    path: 'Assets/Monsters/NavMesh/NavMeshConfig_AndroidDungeon.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE7_ASSET_GUIDS.NavMeshConfigAndroidDungeon,
    summary: 'Baked NavMesh agent settings tuned for Android URP dungeon corridors (Humanoid radius 0.48m, step 0.45m, slope 42 deg).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!196 &1
NavMeshSettings:
  serializedVersion: 2
  m_BuildSettings:
    serializedVersion: 3
    agentTypeID: 0
    agentRadius: 0.48
    agentHeight: 1.95
    agentSlope: 42
    agentClimb: 0.45
    ledgeDropHeight: 0
    maxJumpAcrossDistance: 0
    minRegionArea: 2
    manualCellSize: 1
    cellSize: 0.16
    tileSize: 128
`,
  },

  // =========================================================================
  // STAGE 7 DOCUMENTATION
  // =========================================================================
  {
    path: 'MonsterSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Complete architecture documentation for Stage 7 Monster & Boss AI System and Stages 4/5/6 integration.',
    content: `# Tahap 7 — Monster & Boss AI System Documentation

Arsitektur modular Monster & Boss AI Action RPG 3D untuk **Laplace** (Unity 2022.3 LTS · URP · Android Landscape).

## 1. Integrasi Antar Tahap
- **Tahap 4 (Character System)**: Monster XP Drop memanggil \`CharacterEXPSystem.GrantExperience()\`. Serangan monster mengurangi HP pemain melalui \`DamageReceiver\` + \`HealthSystem\`.
- **Tahap 5 (World & Dungeon System)**: \`MonsterManager\` terhubung ke \`DungeonManager\`, \`RoomController\`, dan \`DoorController\` untuk mengunci pintu Boss Room saat encounter berlangsung dan memicu \`CompleteDungeon()\` setelah Final Boss kalah.
- **Tahap 6 (Combat System)**: Seluruh damage keluar/masuk monster diproses lewat \`DamageCalculator.CalculateDamage()\` dengan dukungan Block, Guard Break, Stagger, Critical Hit, dan Hit Event deduplication.

## 2. Optimasi Android
- **AI Tick Interval**: \`MonsterAIData.aiTickIntervalSeconds\` (default \`0.1s\`) mengurangi beban CPU dibanding kalkulasi pathfinding setiap frame.
- **Object Pooling**: \`MonsterSpawnManager\` menggunakan pool per \`monsterId\` dan membatasi jumlah monster aktif (\`maxConcurrentMonsters = 18\`).
- **Animator Culling & LOD**: \`AnimatorCullingMode.CullUpdateTransforms\` dan \`LODGroup\` di setiap prefab monster.
`,
  },
  {
    path: 'MonsterAISetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step Unity Inspector setup guide for MonsterSpawnManager, MonsterStateMachine, and AI ScriptableObjects.',
    content: `# Monster AI Setup Guide

1. Tempatkan prefab \`Assets/Monsters/Prefabs/MonsterSpawnRig.prefab\` di dalam \`DungeonScene.unity\`.
2. Buat GameObject \`SpawnPoint_Room01\`, pasang \`MonsterSpawnPoint.cs\`, lalu assign \`MonsterData_CryptGhoul.asset\` dan waypoint patroli.
3. Masukkan setiap \`MonsterSpawnPoint\` ke daftar \`spawnPoints\` pada \`MonsterSpawnManager\`.
4. Pastikan player memiliki Tag \`Player\` dan komponen \`DamageReceiver\` (Tahap 6).
`,
  },
  {
    path: 'BossSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Technical specification for Mini Boss & Final Boss multi-phase state machine, invulnerability windows, and Enrage.',
    content: `# Boss & Mini Boss System Documentation

## State Machine Boss
\`BossIdle -> BossIntro -> BossPhase1 -> BossPhase2 -> BossPhase3 -> BossEnrage -> BossDefeated\`

- **Telegraph Jelas**: Setiap serangan spesial memunculkan indikator area di lantai sebelum impact sehingga pemain Android memiliki waktu reaksi \`0.85s – 1.15s\`.
- **Phase Invulnerability**: Saat transisi fase, \`BossPhaseManager\` mengaktifkan \`MonsterDefenseAI.SetInvulnerable(true)\` sementara agar tidak rusak oleh burst damage berlebih sebelum animasi transisi selesai.
- **Boss Room Lock**: \`MonsterManager.SetBossDoorsLocked(true)\` mengunci pintu ruangan hingga Mini Boss atau Final Boss kalah.
`,
  },
  {
    path: 'MonsterLootDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Documentation for MonsterLootData rarity tiers (Common–Legendary), single-grant guarantees, and server validation payloads.',
    content: `# Monster Loot System Documentation

## Tingkatan Rarity
1. **Common** (Abu-abu)
2. **Uncommon** (Hijau)
3. **Rare** (Biru)
4. **Epic** (Ungu)
5. **Legendary** (Emas)

- **Anti-Duplicate Drop**: \`MonsterLootManager._lootGrantedForDeath\` menjamin satu kematian hanya menjatuhkan loot dan EXP tepat satu kali.
- **Kesiapan Server Validation**: Setiap drop menghasilkan \`ServerValidationPayload\` (\`monsterId|itemId|rarity|qty|gold|exp\`) siap kirim ke Cloud Functions saat integrasi Inventory & Economy online diterapkan.
`,
  },
  {
    path: 'NavMeshSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Guide for baking Android-optimized NavMesh surfaces inside Dungeon rooms and corridors.',
    content: `# NavMesh Setup Guide (Dungeon & Corridor)

1. Gunakan konfigurasi pada \`Assets/Monsters/NavMesh/NavMeshConfig_AndroidDungeon.asset\` (\`agentRadius: 0.48\`, \`agentHeight: 1.95\`, \`agentSlope: 42\`).
2. Tandai seluruh lantai Room & Corridor prefab Tahap 5 sebagai **Navigation Static (Walkable)** dan dinding/pilar sebagai **Not Walkable**.
3. Pastikan \`DoorController\` memasang \`NavMeshObstacle (Carve = true)\` saat pintu terkunci sehingga monster tidak menembus pintu tertutup.
`,
  },
  {
    path: 'MonsterAnimationGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Animator parameter reference and Animation Event wiring for MonsterStandardAnimator and BossSovereignAnimator.',
    content: `# Monster & Boss Animation Guide

## Parameter Wajib Animator
- \`MoveSpeed\` (Float): Mengontrol Blend Tree Idle -> Walk/Patrol -> Chase.
- \`IsDefending\` (Bool): Mengaktifkan pose bertahan / perisai.
- \`Attack\`, \`HeavyAttack\`, \`SpecialAttack\` (Trigger): Serangan dengan Animation Event \`AnimEvent_ExecuteAttackHit()\` pada frame impact.
- \`Hit\`, \`Stagger\`, \`PhaseTransition\`, \`Die\` (Trigger): Reaksi kena hit, guard break stagger, transisi fase boss, dan kematian.
`,
  },
];

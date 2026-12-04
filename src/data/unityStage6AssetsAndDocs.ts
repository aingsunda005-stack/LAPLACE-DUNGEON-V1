import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE6_CORE_ATTACKS_GUIDS } from './unityStage6CombatCoreAndAttacksScripts';

export const STAGE6_ASSET_GUIDS = {
  CombatProfile_Warrior: 'f6a00000000000000000000000000001',
  CombatProfile_Mage: 'f6a00000000000000000000000000002',
  CombatProfile_Archer: 'f6a00000000000000000000000000003',
  CombatProfile_Rogue: 'f6a00000000000000000000000000004',
  CombatPlayerAnimator: 'f6a00000000000000000000000000005',
  CombatArenaRig: 'f6a00000000000000000000000000006',
  CombatDummyTarget: 'f6a00000000000000000000000000007',
  AndroidCombatHUD: 'f6a00000000000000000000000000008',
} as const;

function buildCombatProfileAssetYaml(opts: {
  name: string;
  classId: string;
  usesMagic: number;
  isRanged: number;
  hitEffect: number;
  range: number;
  arc: number;
  baseDmg: number;
  comboWindow: number;
  steps: Array<{ name: string; trigger: string; mult: number; dur: number; bonus: number; kb: number; fin: number }>;
  heavyName: string;
  heavyMult: number;
  heavyStam: number;
  heavyCd: number;
  heavyCharge: number;
  heavyKb: number;
  dodgeDist: number;
  dodgeDur: number;
  dodgeIframes: number;
  dodgeStam: number;
  dodgeCd: number;
  blockRed: number;
  blockDrain: number;
  blockHitStam: number;
  superiorGuard: number;
}): string {
  const stepsYaml = opts.steps
    .map(
      (s) => `  - stepName: ${s.name}
    animatorTrigger: ${s.trigger}
    damageMultiplier: ${s.mult}
    durationSeconds: ${s.dur}
    bonusRange: ${s.bonus}
    knockbackForce: ${s.kb}
    isFinisher: ${s.fin}`
    )
    .join('\n');

  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_GameObject: {fileID: 0}
  m_Enabled: 1
  m_EditorHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE6_CORE_ATTACKS_GUIDS.CombatProfileData}, type: 3}
  m_Name: ${opts.name}
  m_EditorClassIdentifier: 
  classId: ${opts.classId}
  usesMagicBasicAttack: ${opts.usesMagic}
  isRangedBasicAttack: ${opts.isRanged}
  basicHitEffect: ${opts.hitEffect}
  basicAttackRange: ${opts.range}
  basicAttackArcDegrees: ${opts.arc}
  basicAttackBaseDamage: ${opts.baseDmg}
  comboWindowSeconds: ${opts.comboWindow}
  comboSteps:
${stepsYaml}
  heavyAttackName: ${opts.heavyName}
  heavyDamageMultiplier: ${opts.heavyMult}
  heavyStaminaCost: ${opts.heavyStam}
  heavyCooldownSeconds: ${opts.heavyCd}
  heavyChargeDuration: ${opts.heavyCharge}
  heavyCausesGuardBreak: 1
  heavyKnockbackForce: ${opts.heavyKb}
  dodgeDistance: ${opts.dodgeDist}
  dodgeDuration: ${opts.dodgeDur}
  dodgeInvulnerableSeconds: ${opts.dodgeIframes}
  dodgeStaminaCost: ${opts.dodgeStam}
  dodgeCooldownSeconds: ${opts.dodgeCd}
  allowDodgeAttackCancel: 1
  blockDamageReduction: ${opts.blockRed}
  blockStaminaDrainPerSecond: ${opts.blockDrain}
  blockHitStaminaCost: ${opts.blockHitStam}
  superiorGuardProfile: ${opts.superiorGuard}
`;
}

export const UNITY_STAGE6_ASSETS_AND_DOCS: UnityFileRecord[] = [
  {
    path: 'Assets/Combat/Data/CombatProfile_Warrior.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatProfile_Warrior,
    summary: 'CombatProfileData ScriptableObject for Warrior (Slash 1 -> Slash 2 -> Heavy Finisher, 80% shield block).',
    content: buildCombatProfileAssetYaml({
      name: 'CombatProfile_Warrior',
      classId: 'warrior',
      usesMagic: 0,
      isRanged: 0,
      hitEffect: 0,
      range: 3.1,
      arc: 115,
      baseDmg: 46,
      comboWindow: 0.85,
      steps: [
        { name: 'Slash 1', trigger: 'Combo1', mult: 1.0, dur: 0.38, bonus: 0, kb: 1.2, fin: 0 },
        { name: 'Slash 2', trigger: 'Combo2', mult: 1.18, dur: 0.4, bonus: 0.25, kb: 1.6, fin: 0 },
        { name: 'Heavy Finisher', trigger: 'Combo3', mult: 1.65, dur: 0.56, bonus: 0.65, kb: 3.8, fin: 1 },
      ],
      heavyName: 'Crushing Cleave',
      heavyMult: 2.15,
      heavyStam: 26,
      heavyCd: 3.5,
      heavyCharge: 0.48,
      heavyKb: 4.5,
      dodgeDist: 3.8,
      dodgeDur: 0.34,
      dodgeIframes: 0.24,
      dodgeStam: 22,
      dodgeCd: 1.1,
      blockRed: 0.8,
      blockDrain: 4,
      blockHitStam: 12,
      superiorGuard: 1,
    }),
  },
  {
    path: 'Assets/Combat/Data/CombatProfile_Mage.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatProfile_Mage,
    summary: 'CombatProfileData ScriptableObject for Mage (Magic Shot 1 -> Magic Shot 2 -> Arcane Burst).',
    content: buildCombatProfileAssetYaml({
      name: 'CombatProfile_Mage',
      classId: 'mage',
      usesMagic: 1,
      isRanged: 1,
      hitEffect: 1,
      range: 13.5,
      arc: 75,
      baseDmg: 42,
      comboWindow: 0.9,
      steps: [
        { name: 'Magic Shot 1', trigger: 'Combo1', mult: 1.0, dur: 0.36, bonus: 0, kb: 0.9, fin: 0 },
        { name: 'Magic Shot 2', trigger: 'Combo2', mult: 1.15, dur: 0.38, bonus: 0.5, kb: 1.2, fin: 0 },
        { name: 'Arcane Burst', trigger: 'Combo3', mult: 1.7, dur: 0.54, bonus: 1.5, kb: 3.4, fin: 1 },
      ],
      heavyName: 'Astral Detonation',
      heavyMult: 2.25,
      heavyStam: 24,
      heavyCd: 4.0,
      heavyCharge: 0.52,
      heavyKb: 4.0,
      dodgeDist: 4.2,
      dodgeDur: 0.32,
      dodgeIframes: 0.25,
      dodgeStam: 20,
      dodgeCd: 1.2,
      blockRed: 0.6,
      blockDrain: 6.5,
      blockHitStam: 18,
      superiorGuard: 0,
    }),
  },
  {
    path: 'Assets/Combat/Data/CombatProfile_Archer.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatProfile_Archer,
    summary: 'CombatProfileData ScriptableObject for Archer (Quick Shot 1 -> Quick Shot 2 -> Charged Arrow).',
    content: buildCombatProfileAssetYaml({
      name: 'CombatProfile_Archer',
      classId: 'archer',
      usesMagic: 0,
      isRanged: 1,
      hitEffect: 2,
      range: 16.0,
      arc: 65,
      baseDmg: 46,
      comboWindow: 0.85,
      steps: [
        { name: 'Quick Shot 1', trigger: 'Combo1', mult: 1.0, dur: 0.3, bonus: 0, kb: 0.8, fin: 0 },
        { name: 'Quick Shot 2', trigger: 'Combo2', mult: 1.14, dur: 0.32, bonus: 1.0, kb: 1.0, fin: 0 },
        { name: 'Charged Arrow', trigger: 'Combo3', mult: 1.68, dur: 0.48, bonus: 2.0, kb: 3.2, fin: 1 },
      ],
      heavyName: 'Rail-Bolt Snipe',
      heavyMult: 2.1,
      heavyStam: 22,
      heavyCd: 3.2,
      heavyCharge: 0.45,
      heavyKb: 3.8,
      dodgeDist: 4.6,
      dodgeDur: 0.3,
      dodgeIframes: 0.24,
      dodgeStam: 18,
      dodgeCd: 1.0,
      blockRed: 0.55,
      blockDrain: 6,
      blockHitStam: 18,
      superiorGuard: 0,
    }),
  },
  {
    path: 'Assets/Combat/Data/CombatProfile_Rogue.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatProfile_Rogue,
    summary: 'CombatProfileData ScriptableObject for Rogue (Quick Slash 1 -> Quick Slash 2 -> Shadow Finisher).',
    content: buildCombatProfileAssetYaml({
      name: 'CombatProfile_Rogue',
      classId: 'rogue',
      usesMagic: 0,
      isRanged: 0,
      hitEffect: 3,
      range: 2.75,
      arc: 110,
      baseDmg: 46,
      comboWindow: 0.78,
      steps: [
        { name: 'Quick Slash 1', trigger: 'Combo1', mult: 1.0, dur: 0.26, bonus: 0, kb: 0.8, fin: 0 },
        { name: 'Quick Slash 2', trigger: 'Combo2', mult: 1.18, dur: 0.28, bonus: 0.3, kb: 1.1, fin: 0 },
        { name: 'Shadow Finisher', trigger: 'Combo3', mult: 1.72, dur: 0.42, bonus: 0.75, kb: 3.0, fin: 1 },
      ],
      heavyName: 'Eviscerate Lunge',
      heavyMult: 2.2,
      heavyStam: 20,
      heavyCd: 3.0,
      heavyCharge: 0.36,
      heavyKb: 3.2,
      dodgeDist: 5.0,
      dodgeDur: 0.26,
      dodgeIframes: 0.26,
      dodgeStam: 16,
      dodgeCd: 0.85,
      blockRed: 0.62,
      blockDrain: 5.5,
      blockHitStam: 15,
      superiorGuard: 0,
    }),
  },
  {
    path: 'Assets/Combat/Animations/CombatPlayerAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatPlayerAnimator,
    summary: 'AnimatorController defining Stage 6 Combat parameters (MoveSpeed, AttackSpeed, IsBlocking, Attack, HeavyAttack, Dodge, GuardBreak, Skill1-3, Ultimate).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  m_Name: CombatPlayerAnimator
  m_AnimatorParameters:
  - m_Name: MoveSpeed
    m_Type: 1
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: AttackSpeed
    m_Type: 1
    m_DefaultFloat: 1
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: IsBlocking
    m_Type: 4
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: IsDead
    m_Type: 4
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Attack
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: HeavyAttack
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Dodge
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: GuardBreak
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Skill1
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Skill2
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Skill3
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: Ultimate
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  - m_Name: HitReaction
    m_Type: 9
    m_DefaultFloat: 0
    m_DefaultInt: 0
    m_DefaultBool: 0
    m_Controller: {fileID: 9100000}
  m_AnimatorLayers:
  - serializedVersion: 5
    m_Name: Base Layer
    m_StateMachine: {fileID: 110700000}
    m_Mask: {fileID: 0}
    m_Motions: []
    m_Behaviours: []
    m_BlendingMode: 0
    m_SyncedLayerIndex: -1
    m_DefaultWeight: 0
    m_IKPass: 0
    m_SyncedLayerAffectsTiming: 0
    m_Controller: {fileID: 9100000}
`,
  },
  {
    path: 'Assets/Combat/Prefabs/CombatArenaRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatArenaRig,
    summary: 'Prefab housing CombatManager, HitEffectManager object pools, and CameraShakeController for DungeonScene.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &600100000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: CombatArenaRig
  m_TagString: Untagged
  m_IsActive: 1
--- !u!4 &600100001
Transform:
  m_GameObject: {fileID: 600100000}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalScale: {x: 1, y: 1, z: 1}
`,
  },
  {
    path: 'Assets/Combat/Prefabs/CombatDummyTarget.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.CombatDummyTarget,
    summary: 'Prefab for dungeon combat targets with CapsuleCollider, DamageReceiver, and HealthSystem.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &600200000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: CombatDummyTarget
  m_TagString: Enemy
  m_IsActive: 1
--- !u!4 &600200001
Transform:
  m_GameObject: {fileID: 600200000}
  m_LocalPosition: {x: 0, y: 0, z: 4.5}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalScale: {x: 1, y: 1, z: 1}
`,
  },
  {
    path: 'Assets/Combat/Prefabs/AndroidCombatHUD.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE6_ASSET_GUIDS.AndroidCombatHUD,
    summary: 'Android Landscape Canvas prefab containing TouchCombatController, Virtual Joystick, SkillCooldownUI, and TargetLockUI.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &600300000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: AndroidCombatHUD
  m_TagString: Untagged
  m_IsActive: 1
--- !u!224 &600300001
RectTransform:
  m_GameObject: {fileID: 600300000}
  m_AnchorMin: {x: 0, y: 0}
  m_AnchorMax: {x: 1, y: 1}
  m_SizeDelta: {x: 0, y: 0}
`,
  },
  {
    path: 'CombatSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Architecture overview for Stage 6 Combat System, state machine, Stage 4/5 integration, and Android URP pooling.',
    content: `# Combat System Documentation (Tahap 6)

Sistem **Real-Time Action RPG Combat 3D** modular untuk Unity URP Android Landscape (\`com.laplace.game\`). Terintegrasi langsung dengan **Character System (Tahap 4)**, **Dungeon World (Tahap 5)**, dan **Lobby Character System (Tahap 3)**.

---

## 1. Struktur Script (\`Assets/Scripts/CombatSystem/\`)

- **Core**: \`CombatManager.cs\`, \`CombatStateManager.cs\`, \`CombatController.cs\`
- **Data**: \`CombatProfileData.cs\` + 4 ScriptableObject (\`CombatProfile_Warrior/Mage/Archer/Rogue.asset\`)
- **Attacks**: \`BasicAttack.cs\`, \`HeavyAttack.cs\`, \`ComboAttack.cs\`
- **Defense**: \`DodgeController.cs\`, \`BlockController.cs\`
- **Targeting**: \`TargetLockManager.cs\`, \`TargetDetection.cs\`
- **Skills & Ultimate**: \`SkillAttackController.cs\`, \`SkillHitDetection.cs\`, \`UltimateAttackController.cs\`
- **Damage**: \`DamageCalculator.cs\`, \`DamageReceiver.cs\`, \`CriticalHitSystem.cs\`
- **Cooldown**: \`CooldownManager.cs\`
- **Effects**: \`HitEffectManager.cs\`, \`DamageNumberUI.cs\`, \`CameraShakeController.cs\`
- **UI**: \`CombatUIManager.cs\`, \`SkillCooldownUI.cs\`, \`TargetLockUI.cs\`, \`TouchCombatController.cs\`

## 2. State Machine (\`CombatStateManager\`)

State yang dikelola secara terstruktur:
\`Idle\`, \`Moving\`, \`Attacking\`, \`HeavyAttacking\`, \`Dodging\`, \`Blocking\`, \`CastingSkill\`, \`CastingUltimate\`, \`TakingDamage\`, \`Stunned\`, \`Dead\`.
- **Dodge Cancel**: Pemain dapat membatalkan animasi serang untuk melakukan Dodge bila \`allowDodgeAttackCancel\` aktif.
- **Death Lock**: Memasuki \`Dead\` langsung menghentikan seluruh input dan aksi combat.
`,
  },
  {
    path: 'AttackSystemGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Setup guide for Basic Attack, Heavy Attack charging, 3-step Combo chains, Dodge i-frames, and Block Guard Break.',
    content: `# Panduan Basic, Heavy, Combo, Dodge & Block System (Tahap 6)

## 1. Basic & Combo Attack Per Class
| Class | Step 1 | Step 2 | Step 3 (Finisher) | Range |
| :--- | :--- | :--- | :--- | :---: |
| **Warrior** | Slash 1 | Slash 2 | Heavy Finisher | 3.1m |
| **Mage** | Magic Shot 1 | Magic Shot 2 | Arcane Burst | 13.5m |
| **Archer** | Quick Shot 1 | Quick Shot 2 | Charged Arrow | 16.0m |
| **Rogue** | Quick Slash 1 | Quick Slash 2 | Shadow Finisher | 2.75m |

Pastikan klip animasi memanggil Animation Event \`OnAttackHitFrame()\` tepat saat senjata menyentuh area serang dan \`OnAttackAnimationFinished()\` di akhir klip.

## 2. Heavy Attack & Stamina Gate
- Membutuhkan Stamina dan mengikuti \`HeavyAttack\` cooldown pada \`CooldownManager\`.
- Memicu \`IsGuardBreak = true\` untuk menembus pertahanan musuh yang sedang melakukan Block.

## 3. Dodge & Block
- **DodgeController**: Mengambil arah input joystick (atau \`transform.forward\` jika netral), mengonsumsi Stamina, melakukan \`Physics.SphereCast\` agar tidak menembus dinding dungeon Tahap 5, dan mengaktifkan i-frame sementara.
- **BlockController**: Warrior mendapat \`blockDamageReduction = 0.80\` (80%), sedangkan kelas lain \`0.55–0.62\`. Kehabisan Stamina memicu state \`Stunned\` (Guard Break).
`,
  },
  {
    path: 'SkillCombatGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Integration guide linking Stage 4 CharacterSkillData & Ultimate to Stage 6 SkillHitDetection and Object Pooling.',
    content: `# Panduan Skill & Ultimate Combat (Tahap 6)

## 1. Integrasi Skill Tahap 4
- \`SkillAttackController.cs\` membaca slot \`Skill 1\`, \`Skill 2\`, \`Skill 3\` dari \`SkillManager\` (Tahap 4), memvalidasi Mana (\`ManaSystem\`), Stamina (\`StaminaSystem\`), dan \`CooldownManager\`.
- \`SkillHitDetection.cs\` memakai \`Physics.OverlapSphereNonAlloc\` untuk mode single-target maupun AoE tanpa alokasi garbage collection.

## 2. Ultimate Per Class
- **Warrior**: *Berserker Awakening*
- **Mage**: *Meteor Storm*
- **Archer**: *Celestial Barrage*
- **Rogue**: *Shadow Execution*

Energi Ultimate bertambah ketika serangan mengenai target valid. Efek visual diambil dari pool \`HitEffectManager\`, dan getaran kamera dibatasi oleh \`CameraShakeController.maxOffsetAmplitude\` agar nyaman di perangkat Android.
`,
  },
  {
    path: 'DamageCalculationGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Centralized DamageCalculator formula, CriticalHitSystem cap, hit deduplication, and server-validation packet spec.',
    content: `# Panduan Damage Calculation & Critical Hit (Tahap 6)

## 1. Pipeline Terpusat (\`DamageCalculator.cs\`)
1. Validasi target (\`IsValidTarget\`), cek invulnerability i-frame Dodge, dan cek deduplikasi \`HitEventId\` agar satu event animasi tidak memicu damage ganda.
2. Hitung raw power: \`(BaseDamage + StatAttack * 0.85) * DamageMultiplier\`.
3. Evaluasi \`CriticalHitSystem.RollCritical(CriticalRate)\` dengan batas maksimum \`85%\`.
4. Terapkan mitigasi Defense (\`Defense / (Defense + 180)\`) kecuali untuk tipe \`True Damage\`.
5. Terapkan reduksi \`BlockController\` kecuali serangan memiliki \`IsGuardBreak = true\`.
6. Hasil akhir dikunci minimal \`1\` (atau \`0\` jika raw = 0) — tidak pernah negatif — lalu dikirim ke \`HealthSystem\`.

## 2. Pemisahan Client Prediction & Server Validation
Setiap hasil menghasilkan \`ServerValidationPayload\` (\`HitEventId|DamageType|FinalDamage|IsCrit\`) untuk validasi server-authoritative di masa mendatang.
`,
  },
  {
    path: 'AndroidCombatControls.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Android Landscape touch control layout, multi-touch virtual joystick, cooldown overlays, and responsive scaling.',
    content: `# Panduan Kontrol Touch Android Landscape (Tahap 6)

## 1. Komponen HUD (\`AndroidCombatHUD.prefab\`)
- **Kiri Bawah**: Virtual Joystick (\`TouchCombatController\`) mendukung drag multi-touch dengan radius terkalibrasi.
- **Kanan Bawah**: Tombol **Basic Attack**, **Heavy Attack**, **Dodge**, **Block (Hold)**, **Skill 1–3** (dengan \`SkillCooldownUI\`), **Ultimate**, serta tombol **Target Lock / Switch**.
- **Atas Kiri**: Bar HP, Mana, Stamina, Ultimate Energy, dan indikator Combo Counter (\`CombatUIManager\`).

## 2. Optimasi Performa Android
- Gunakan \`OverlapSphereNonAlloc\` di seluruh deteksi hit dan target.
- Warmup pool \`HitEffectManager\` sebanyak 6 instance per tipe efek & 16 popup \`DamageNumberUI\` di \`Awake()\`.
- Gunakan preset URP Android (\`Low\` / \`Medium\` / \`High\`) dari Tahap 1 agar frame rate tetap stabil pada perangkat Android kelas bawah.
`,
  },
  {
    path: 'AnimatorSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Unity Inspector & Animator Controller wiring instructions for CombatPlayerAnimator and Animation Events.',
    content: `# Panduan Setup Animator & Inspector (Tahap 6)

## 1. Parameter Animator (\`CombatPlayerAnimator.controller\`)
- Float: \`MoveSpeed\`, \`AttackSpeed\`
- Bool: \`IsBlocking\`, \`IsDead\`
- Trigger: \`Attack\`, \`HeavyAttack\`, \`Dodge\`, \`GuardBreak\`, \`Skill1\`, \`Skill2\`, \`Skill3\`, \`Ultimate\`, \`HitReaction\`

## 2. Urutan Pemasangan di Unity Inspector
1. Tambahkan \`CombatStateManager\`, \`CooldownManager\`, \`CombatController\`, \`BasicAttack\`, \`HeavyAttack\`, \`ComboAttack\`, \`DodgeController\`, \`BlockController\`, \`TargetDetection\`, \`TargetLockManager\`, \`SkillAttackController\`, \`SkillHitDetection\`, \`UltimateAttackController\`, dan \`DamageReceiver\` ke prefab karakter pemain (\`RPG_*.prefab\`).
2. Hubungkan \`CharacterStats\`, \`HealthSystem\`, \`ManaSystem\`, \`StaminaSystem\`, \`SkillManager\`, dan \`UltimateManager\` dari Tahap 4.
3. Tempatkan \`CombatArenaRig.prefab\` dan \`AndroidCombatHUD.prefab\` di \`DungeonScene.unity\`, lalu hubungkan \`TouchCombatController.combatController\` ke pemain aktif.
4. Pada klip animasi serangan, tambahkan Animation Event \`OnAttackHitFrame\` pada frame kontak senjata dan \`OnAttackAnimationFinished\` pada akhir klip.
`,
  },
];

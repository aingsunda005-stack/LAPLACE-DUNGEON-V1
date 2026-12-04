import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE4_DATA_STATS_GUIDS } from './unityStage4CharacterDataScripts';
import { STAGE4_CORE_SKILLS_GUIDS } from './unityStage4CharacterCoreAndSkillsScripts';

export const STAGE4_UI_SCRIPT_GUIDS = {
  CharacterSelectionUI: 'f1000000000000000000000000000027',
  CharacterStatsUI: 'f1000000000000000000000000000028',
  CharacterLevelUI: 'f1000000000000000000000000000029',
  SkillUI: 'f1000000000000000000000000000030',
  UltimateUI: 'f1000000000000000000000000000031',
} as const;

export const STAGE4_ASSET_GUIDS = {
  WarriorAnimator: 'f2000000000000000000000000000001',
  MageAnimator: 'f2000000000000000000000000000002',
  ArcherAnimator: 'f2000000000000000000000000000003',
  RogueAnimator: 'f2000000000000000000000000000004',

  PrefabWarrior: 'f2000000000000000000000000000005',
  PrefabMage: 'f2000000000000000000000000000006',
  PrefabArcher: 'f2000000000000000000000000000007',
  PrefabRogue: 'f2000000000000000000000000000008',

  StatsWarrior: 'f2000000000000000000000000000009',
  StatsMage: 'f2000000000000000000000000000010',
  StatsArcher: 'f2000000000000000000000000000011',
  StatsRogue: 'f2000000000000000000000000000012',

  AnimWarrior: 'f2000000000000000000000000000013',
  AnimMage: 'f2000000000000000000000000000014',
  AnimArcher: 'f2000000000000000000000000000015',
  AnimRogue: 'f2000000000000000000000000000016',

  SkillHeavySlash: 'f2000000000000000000000000000017',
  SkillShieldBreak: 'f2000000000000000000000000000018',
  SkillWhirlwindAttack: 'f2000000000000000000000000000019',
  SkillFireball: 'f2000000000000000000000000000020',
  SkillIceShard: 'f2000000000000000000000000000021',
  SkillArcaneBlast: 'f2000000000000000000000000000022',
  SkillMultiShot: 'f2000000000000000000000000000023',
  SkillPiercingArrow: 'f2000000000000000000000000000024',
  SkillRainOfArrows: 'f2000000000000000000000000000025',
  SkillShadowStrike: 'f2000000000000000000000000000026',
  SkillDash: 'f2000000000000000000000000000027',
  SkillPhantomSlash: 'f2000000000000000000000000000028',

  UltBerserkerAwakening: 'f2000000000000000000000000000029',
  UltMeteorStorm: 'f2000000000000000000000000000030',
  UltCelestialBarrage: 'f2000000000000000000000000000031',
  UltShadowExecution: 'f2000000000000000000000000000032',

  CharDataWarrior: 'f2000000000000000000000000000033',
  CharDataMage: 'f2000000000000000000000000000034',
  CharDataArcher: 'f2000000000000000000000000000035',
  CharDataRogue: 'f2000000000000000000000000000036',
} as const;

function buildRpgAnimatorController(controllerName: string): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!206 &20600001
BlendTree:
  m_ObjectHideFlags: 1
  m_Name: LocomotionBlendTree
  m_Childs:
  - serializedVersion: 2
    m_Motion: {fileID: 0}
    m_Threshold: 0
    m_Position: {x: 0, y: 0}
    m_TimeScale: 1
    m_CycleOffset: 0
  - serializedVersion: 2
    m_Motion: {fileID: 0}
    m_Threshold: 1.8
    m_Position: {x: 0, y: 0}
    m_TimeScale: 1
    m_CycleOffset: 0
  - serializedVersion: 2
    m_Motion: {fileID: 0}
    m_Threshold: 4.6
    m_Position: {x: 0, y: 0}
    m_TimeScale: 1
    m_CycleOffset: 0
  - serializedVersion: 2
    m_Motion: {fileID: 0}
    m_Threshold: 7.2
    m_Position: {x: 0, y: 0}
    m_TimeScale: 1.15
    m_CycleOffset: 0
  m_BlendParameter: MoveSpeed
  m_BlendType: 0
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_Name: ${controllerName}
  m_AnimatorParameters:
  - m_Name: MoveSpeed
    m_Type: 1
    m_DefaultFloat: 0
  - m_Name: IsGrounded
    m_Type: 4
    m_DefaultBool: 1
  - m_Name: VerticalVelocity
    m_Type: 1
    m_DefaultFloat: 0
  - m_Name: Attack
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: HeavyAttack
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Skill1
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Skill2
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Skill3
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Ultimate
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: HitReaction
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Death
    m_Type: 9
    m_DefaultBool: 0
  - m_Name: Dodge
    m_Type: 9
    m_DefaultBool: 0
  m_AnimatorLayers:
  - serializedVersion: 5
    m_Name: Base Layer
    m_StateMachine: {fileID: 110700001}
    m_DefaultWeight: 1
--- !u!1107 &110700001
AnimatorStateMachine:
  m_ObjectHideFlags: 1
  m_Name: Base Layer
  m_ChildStates:
  - state: {fileID: 110200001}
    m_Position: {x: 240, y: 80, z: 0}
  - state: {fileID: 110200002}
    m_Position: {x: 240, y: 150, z: 0}
  - state: {fileID: 110200003}
    m_Position: {x: 240, y: 220, z: 0}
  - state: {fileID: 110200004}
    m_Position: {x: 480, y: 80, z: 0}
  - state: {fileID: 110200005}
    m_Position: {x: 480, y: 140, z: 0}
  - state: {fileID: 110200006}
    m_Position: {x: 480, y: 200, z: 0}
  - state: {fileID: 110200007}
    m_Position: {x: 720, y: 80, z: 0}
  - state: {fileID: 110200008}
    m_Position: {x: 720, y: 140, z: 0}
  - state: {fileID: 110200009}
    m_Position: {x: 720, y: 200, z: 0}
  - state: {fileID: 110200010}
    m_Position: {x: 720, y: 260, z: 0}
  - state: {fileID: 110200011}
    m_Position: {x: 720, y: 320, z: 0}
  - state: {fileID: 110200012}
    m_Position: {x: 480, y: 260, z: 0}
  - state: {fileID: 110200013}
    m_Position: {x: 480, y: 320, z: 0}
  - state: {fileID: 110200014}
    m_Position: {x: 480, y: 380, z: 0}
  - state: {fileID: 110200015}
    m_Position: {x: 240, y: 290, z: 0}
  m_DefaultState: {fileID: 110200001}
--- !u!1102 &110200001
AnimatorState:
  m_Name: Idle
--- !u!1102 &110200002
AnimatorState:
  m_Name: Locomotion
  m_Motion: {fileID: 20600001}
--- !u!1102 &110200003
AnimatorState:
  m_Name: LobbyIdle
--- !u!1102 &110200004
AnimatorState:
  m_Name: Jump
--- !u!1102 &110200005
AnimatorState:
  m_Name: Fall
--- !u!1102 &110200006
AnimatorState:
  m_Name: Landing
--- !u!1102 &110200007
AnimatorState:
  m_Name: Attack
--- !u!1102 &110200008
AnimatorState:
  m_Name: HeavyAttack
--- !u!1102 &110200009
AnimatorState:
  m_Name: Skill1
--- !u!1102 &110200010
AnimatorState:
  m_Name: Skill2
--- !u!1102 &110200011
AnimatorState:
  m_Name: Skill3
--- !u!1102 &110200012
AnimatorState:
  m_Name: Ultimate
--- !u!1102 &110200013
AnimatorState:
  m_Name: HitReaction
--- !u!1102 &110200014
AnimatorState:
  m_Name: Death
--- !u!1102 &110200015
AnimatorState:
  m_Name: Dodge
`;
}

function buildRpgCharacterPrefab(
  prefabName: string,
  animatorGuid: string,
  classControllerGuid: string,
  characterDataGuid: string
): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: ${prefabName}
  m_Layer: 0
  m_IsActive: 1
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 9500000}
  - component: {fileID: 20500000}
  - component: {fileID: 11400001}
  - component: {fileID: 11400002}
  - component: {fileID: 11400003}
  - component: {fileID: 11400004}
  - component: {fileID: 11400005}
  - component: {fileID: 11400006}
  - component: {fileID: 11400007}
  - component: {fileID: 11400008}
  - component: {fileID: 11400009}
  - component: {fileID: 11400010}
  - component: {fileID: 11400011}
  - component: {fileID: 11400012}
  - component: {fileID: 11400013}
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
  m_Children:
  - {fileID: 400001}
  - {fileID: 400002}
--- !u!95 &9500000
Animator:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Controller: {fileID: 9100000, guid: ${animatorGuid}, type: 2}
  m_CullingMode: 1
  m_ApplyRootMotion: 0
--- !u!205 &20500000
LODGroup:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_LODs:
  - screenRelativeHeight: 0.45
    renderers:
    - renderer: {fileID: 2300001}
  - screenRelativeHeight: 0.12
    renderers:
    - renderer: {fileID: 2300001}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.CharacterController}, type: 3}
  characterData: {fileID: 11400000, guid: ${characterDataGuid}, type: 2}
--- !u!114 &11400002
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterStats}, type: 3}
--- !u!114 &11400003
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.HealthSystem}, type: 3}
--- !u!114 &11400004
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.ManaSystem}, type: 3}
--- !u!114 &11400005
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.StaminaSystem}, type: 3}
--- !u!114 &11400006
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterLevelSystem}, type: 3}
--- !u!114 &11400007
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterEXPSystem}, type: 3}
--- !u!114 &11400008
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.SkillManager}, type: 3}
--- !u!114 &11400009
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.SkillExecutor}, type: 3}
--- !u!114 &11400010
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.UltimateManager}, type: 3}
--- !u!114 &11400011
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.UltimateController}, type: 3}
--- !u!114 &11400012
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE4_CORE_SKILLS_GUIDS.CharacterAnimationController}, type: 3}
--- !u!114 &11400013
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${classControllerGuid}, type: 3}
--- !u!1 &100001
GameObject:
  m_Name: ModelRig_ReplaceWithHumanoidFBX
  m_Component:
  - component: {fileID: 400001}
  - component: {fileID: 3300001}
  - component: {fileID: 2300001}
--- !u!4 &400001
Transform:
  m_GameObject: {fileID: 100001}
  m_Father: {fileID: 400000}
  m_LocalPosition: {x: 0, y: 0.9, z: 0}
--- !u!33 &3300001
MeshFilter:
  m_GameObject: {fileID: 100001}
  m_Mesh: {fileID: 10208, guid: 0000000000000000e000000000000000, type: 0}
--- !u!23 &2300001
MeshRenderer:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
--- !u!1 &100002
GameObject:
  m_Name: SkillCastAnchor
  m_Component:
  - component: {fileID: 400002}
--- !u!4 &400002
Transform:
  m_GameObject: {fileID: 100002}
  m_Father: {fileID: 400000}
  m_LocalPosition: {x: 0, y: 1.15, z: 0.55}
`;
}

function buildStatsAsset(params: {
  name: string;
  baseMaxHP: number;
  baseMaxMana: number;
  baseMaxStamina: number;
  basePhysicalAttack: number;
  baseMagicAttack: number;
  baseDefense: number;
  baseCriticalRate: number;
  baseCriticalDamage: number;
  baseMovementSpeed: number;
  baseAttackSpeed: number;
  hpRegen: number;
  manaRegen: number;
  staminaRegen: number;
  hpPerLevel: number;
  manaPerLevel: number;
  staminaPerLevel: number;
  physPerLevel: number;
  magicPerLevel: number;
  defPerLevel: number;
  critPerLevel: number;
}): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: ${params.name}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterStatsData}, type: 3}
  baseMaxHP: ${params.baseMaxHP}
  baseMaxMana: ${params.baseMaxMana}
  baseMaxStamina: ${params.baseMaxStamina}
  basePhysicalAttack: ${params.basePhysicalAttack}
  baseMagicAttack: ${params.baseMagicAttack}
  baseDefense: ${params.baseDefense}
  baseCriticalRate: ${params.baseCriticalRate}
  baseCriticalDamage: ${params.baseCriticalDamage}
  baseMovementSpeed: ${params.baseMovementSpeed}
  baseAttackSpeed: ${params.baseAttackSpeed}
  hpRegenPerSecond: ${params.hpRegen}
  manaRegenPerSecond: ${params.manaRegen}
  staminaRegenPerSecond: ${params.staminaRegen}
  staminaRegenDelaySeconds: 0.85
  hpPerLevel: ${params.hpPerLevel}
  manaPerLevel: ${params.manaPerLevel}
  staminaPerLevel: ${params.staminaPerLevel}
  physicalAttackPerLevel: ${params.physPerLevel}
  magicAttackPerLevel: ${params.magicPerLevel}
  defensePerLevel: ${params.defPerLevel}
  critRatePerLevel: ${params.critPerLevel}
`;
}

function buildAnimationDataAsset(name: string, animatorGuid: string): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: ${name}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterAnimationData}, type: 3}
  animatorController: {fileID: 9100000, guid: ${animatorGuid}, type: 2}
  walkSpeedThreshold: 1.8
  runSpeedThreshold: 4.6
  sprintSpeedThreshold: 7.2
  locomotionDampTime: 0.1
  stateCrossFadeSeconds: 0.12
`;
}

function buildSkillAsset(params: {
  assetName: string;
  skillId: string;
  skillName: string;
  description: string;
  trigger: string;
  usesMagic: number;
  resourceType: number;
  cooldown: number;
  manaCost: number;
  staminaCost: number;
  baseDamage: number;
  scaling: number;
  range: number;
  unlockLevel: number;
}): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: ${params.assetName}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterSkillData}, type: 3}
  skillId: ${params.skillId}
  skillName: ${params.skillName}
  skillDescription: ${params.description}
  animationTrigger: ${params.trigger}
  usesMagicScaling: ${params.usesMagic}
  resourceType: ${params.resourceType}
  cooldownSeconds: ${params.cooldown}
  manaCost: ${params.manaCost}
  staminaCost: ${params.staminaCost}
  baseDamageValue: ${params.baseDamage}
  attackScalingMultiplier: ${params.scaling}
  skillRange: ${params.range}
  skillLevel: 1
  unlockRequiredCharacterLevel: ${params.unlockLevel}
`;
}

function buildUltimateAsset(params: {
  assetName: string;
  ultimateId: string;
  ultimateName: string;
  description: string;
  cooldown: number;
  usesMagic: number;
  baseDamage: number;
  multiplier: number;
  radius: number;
  duration: number;
}): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: ${params.assetName}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterUltimateData}, type: 3}
  ultimateId: ${params.ultimateId}
  ultimateName: ${params.ultimateName}
  description: ${params.description}
  requiredEnergy: 100
  cooldownSeconds: ${params.cooldown}
  animationTrigger: Ultimate
  usesMagicScaling: ${params.usesMagic}
  baseDamageValue: ${params.baseDamage}
  damageScalingMultiplier: ${params.multiplier}
  effectRadius: ${params.radius}
  auraDurationSeconds: ${params.duration}
`;
}

function buildCharacterDataAsset(params: {
  assetName: string;
  characterId: string;
  characterName: string;
  classEnum: number;
  description: string;
  prefabGuid: string;
  accentRgba: string;
  statsGuid: string;
  skillGuids: [string, string, string];
  ultimateGuid: string;
  animDataGuid: string;
  animatorGuid: string;
}): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: ${params.assetName}
  m_Script: {fileID: 11500000, guid: ${STAGE4_DATA_STATS_GUIDS.CharacterData}, type: 3}
  characterId: ${params.characterId}
  characterName: ${params.characterName}
  characterClass: ${params.classEnum}
  characterDescription: ${params.description}
  characterPrefab: {fileID: 100000, guid: ${params.prefabGuid}, type: 3}
  themeAccentColor: ${params.accentRgba}
  characterStats: {fileID: 11400000, guid: ${params.statsGuid}, type: 2}
  characterSkills:
  - {fileID: 11400000, guid: ${params.skillGuids[0]}, type: 2}
  - {fileID: 11400000, guid: ${params.skillGuids[1]}, type: 2}
  - {fileID: 11400000, guid: ${params.skillGuids[2]}, type: 2}
  ultimateSkill: {fileID: 11400000, guid: ${params.ultimateGuid}, type: 2}
  animationData: {fileID: 11400000, guid: ${params.animDataGuid}, type: 2}
  animatorController: {fileID: 9100000, guid: ${params.animatorGuid}, type: 2}
`;
}

export const UNITY_STAGE4_UI_AND_ASSETS: UnityFileRecord[] = [
  // =========================================================================
  // UI SCRIPTS (5)
  // =========================================================================
  {
    path: 'Assets/Scripts/CharacterSystem/UI/CharacterSelectionUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_UI_SCRIPT_GUIDS.CharacterSelectionUI,
    summary: 'RPG Character Selection UI showing all 4 classes, 3D preview rotation, stats preview, and Select Character persistence.',
    content: `using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.Profile;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterSelectionUI : MonoBehaviour
    {
        [Header("Info Labels")]
        [SerializeField] private TMP_Text characterNameText;
        [SerializeField] private TMP_Text characterClassText;
        [SerializeField] private TMP_Text characterDescriptionText;
        [SerializeField] private TMP_Text playerIdOwnerText;
        [SerializeField] private GameObject selectedIndicatorBadge;
        [SerializeField] private Button selectCharacterButton;

        [Header("Class Roster Buttons")]
        [SerializeField] private Button warriorButton;
        [SerializeField] private Button mageButton;
        [SerializeField] private Button archerButton;
        [SerializeField] private Button rogueButton;

        [Header("3D Preview Turntable")]
        [SerializeField] private Transform previewPivot;
        [SerializeField] private float rotateDragSpeed = 0.35f;

        private string _previewingCharacterId = "warrior";

        private void Awake()
        {
            warriorButton?.onClick.AddListener(() => PreviewClass("warrior"));
            mageButton?.onClick.AddListener(() => PreviewClass("mage"));
            archerButton?.onClick.AddListener(() => PreviewClass("archer"));
            rogueButton?.onClick.AddListener(() => PreviewClass("rogue"));
            selectCharacterButton?.onClick.AddListener(ConfirmSelectCharacter);
        }

        private void OnEnable()
        {
            if (CharacterManager.Instance != null)
            {
                CharacterManager.Instance.OnSelectedCharacterChanged += HandleSelectedChanged;
                string activeId = CharacterManager.Instance.ActiveCharacterData != null
                    ? CharacterManager.Instance.ActiveCharacterData.characterId
                    : "warrior";
                PreviewClass(activeId);
            }
            RefreshOwnerLabel();
        }

        private void OnDisable()
        {
            if (CharacterManager.Instance != null)
            {
                CharacterManager.Instance.OnSelectedCharacterChanged -= HandleSelectedChanged;
            }
        }

        public void PreviewClass(string characterId)
        {
            _previewingCharacterId = characterId;
            if (CharacterManager.Instance == null) return;

            CharacterData data = CharacterManager.Instance.FindById(characterId);
            if (data == null) return;

            if (characterNameText != null) characterNameText.text = data.characterName;
            if (characterClassText != null) characterClassText.text = data.characterClass.ToString().ToUpperInvariant();
            if (characterDescriptionText != null) characterDescriptionText.text = data.characterDescription;

            if (previewPivot != null)
            {
                CharacterManager.Instance.SpawnCharacterInstance(data, previewPivot, isLobbyPreview: true);
            }

            UpdateSelectedIndicator();
        }

        public void ConfirmSelectCharacter()
        {
            CharacterManager.Instance?.SelectCharacter(_previewingCharacterId, syncWithBackend: true);
            UpdateSelectedIndicator();
        }

        public void RotatePreviewYaw(float pointerDeltaX)
        {
            if (previewPivot == null) return;
            previewPivot.Rotate(Vector3.up, -pointerDeltaX * rotateDragSpeed, Space.World);
        }

        private void HandleSelectedChanged(CharacterData _) => UpdateSelectedIndicator();

        private void UpdateSelectedIndicator()
        {
            string activeId = CharacterManager.Instance?.ActiveCharacterData?.characterId ?? string.Empty;
            bool isSelected = string.Equals(activeId, _previewingCharacterId, System.StringComparison.OrdinalIgnoreCase);

            if (selectedIndicatorBadge != null) selectedIndicatorBadge.SetActive(isSelected);
            if (selectCharacterButton != null) selectCharacterButton.interactable = !isSelected;
        }

        private void RefreshOwnerLabel()
        {
            if (playerIdOwnerText == null) return;
            string pid = ProfileManager.Instance != null && ProfileManager.Instance.CurrentProfile != null
                ? ProfileManager.Instance.CurrentProfile.playerId
                : "Guest";
            playerIdOwnerText.text = $"Player ID: {pid}";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/UI/CharacterStatsUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_UI_SCRIPT_GUIDS.CharacterStatsUI,
    summary: 'Event-driven HUD displaying HP/Mana/Stamina bars and formatted RPG combat attributes.',
    content: `using Laplace.Game.CharacterSystem.Stats;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterStatsUI : MonoBehaviour
    {
        [Header("Resource Bars")]
        [SerializeField] private Slider hpSlider;
        [SerializeField] private TMP_Text hpText;
        [SerializeField] private Slider manaSlider;
        [SerializeField] private TMP_Text manaText;
        [SerializeField] private Slider staminaSlider;
        [SerializeField] private TMP_Text staminaText;

        [Header("Attribute Readouts")]
        [SerializeField] private TMP_Text physicalAttackText;
        [SerializeField] private TMP_Text magicAttackText;
        [SerializeField] private TMP_Text defenseText;
        [SerializeField] private TMP_Text criticalText;
        [SerializeField] private TMP_Text speedText;

        private CharacterStats _stats;
        private HealthSystem _health;
        private ManaSystem _mana;
        private StaminaSystem _stamina;

        public void Bind(CharacterStats stats, HealthSystem health, ManaSystem mana, StaminaSystem stamina)
        {
            Unbind();
            _stats = stats;
            _health = health;
            _mana = mana;
            _stamina = stamina;

            if (_stats != null) _stats.OnStatsRecalculated += RefreshAttributes;
            if (_health != null) _health.OnHealthChanged += UpdateHealthBar;
            if (_mana != null) _mana.OnManaChanged += UpdateManaBar;
            if (_stamina != null) _stamina.OnStaminaChanged += UpdateStaminaBar;

            RefreshAttributes();
            if (_health != null) UpdateHealthBar(_health.CurrentHP, _health.MaxHP);
            if (_mana != null) UpdateManaBar(_mana.CurrentMana, _mana.MaxMana);
            if (_stamina != null) UpdateStaminaBar(_stamina.CurrentStamina, _stamina.MaxStamina);
        }

        private void OnDestroy() => Unbind();

        private void Unbind()
        {
            if (_stats != null) _stats.OnStatsRecalculated -= RefreshAttributes;
            if (_health != null) _health.OnHealthChanged -= UpdateHealthBar;
            if (_mana != null) _mana.OnManaChanged -= UpdateManaBar;
            if (_stamina != null) _stamina.OnStaminaChanged -= UpdateStaminaBar;
        }

        private void RefreshAttributes()
        {
            if (_stats == null) return;
            if (physicalAttackText != null) physicalAttackText.text = $"{_stats.PhysicalAttack:0}";
            if (magicAttackText != null) magicAttackText.text = $"{_stats.MagicAttack:0}";
            if (defenseText != null) defenseText.text = $"{_stats.Defense:0}";
            if (criticalText != null) criticalText.text = $"{_stats.CriticalRate:0.0}% / {_stats.CriticalDamage:0}%";
            if (speedText != null) speedText.text = $"{_stats.MovementSpeed:0.1} m/s · {_stats.AttackSpeed:0.00}x";
        }

        private void UpdateHealthBar(float current, float max)
        {
            if (hpSlider != null) hpSlider.value = max > 0f ? current / max : 0f;
            if (hpText != null) hpText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }

        private void UpdateManaBar(float current, float max)
        {
            if (manaSlider != null) manaSlider.value = max > 0f ? current / max : 0f;
            if (manaText != null) manaText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }

        private void UpdateStaminaBar(float current, float max)
        {
            if (staminaSlider != null) staminaSlider.value = max > 0f ? current / max : 0f;
            if (staminaText != null) staminaText.text = $"{Mathf.CeilToInt(current)} / {Mathf.CeilToInt(max)}";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/UI/CharacterLevelUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_UI_SCRIPT_GUIDS.CharacterLevelUI,
    summary: 'Displays Character Level, EXP progress bar, and triggers Level Up celebratory feedback.',
    content: `using Laplace.Game.CharacterSystem.Progression;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class CharacterLevelUI : MonoBehaviour
    {
        [SerializeField] private TMP_Text levelLabel;
        [SerializeField] private TMP_Text expFractionLabel;
        [SerializeField] private Slider expSlider;
        [SerializeField] private GameObject levelUpToastBanner;

        private CharacterLevelSystem _levelSystem;
        private CharacterEXPSystem _expSystem;

        public void Bind(CharacterLevelSystem levelSystem, CharacterEXPSystem expSystem)
        {
            Unbind();
            _levelSystem = levelSystem;
            _expSystem = expSystem;

            if (_levelSystem != null) _levelSystem.OnCharacterLevelUp += HandleLevelUp;
            if (_expSystem != null) _expSystem.OnExpChanged += HandleExpChanged;

            RefreshAll();
        }

        private void OnDestroy() => Unbind();

        private void Unbind()
        {
            if (_levelSystem != null) _levelSystem.OnCharacterLevelUp -= HandleLevelUp;
            if (_expSystem != null) _expSystem.OnExpChanged -= HandleExpChanged;
        }

        private void RefreshAll()
        {
            if (_levelSystem != null && levelLabel != null)
            {
                levelLabel.text = $"LV.{_levelSystem.CurrentLevel}";
            }
            if (_expSystem != null)
            {
                HandleExpChanged(_expSystem.CurrentExp, _expSystem.RequiredExp);
            }
        }

        private void HandleLevelUp(int newLevel)
        {
            if (levelLabel != null) levelLabel.text = $"LV.{newLevel}";
            if (levelUpToastBanner != null) levelUpToastBanner.SetActive(true);
        }

        private void HandleExpChanged(int current, int required)
        {
            if (expSlider != null) expSlider.value = required > 0 ? (float)current / required : 1f;
            if (expFractionLabel != null) expFractionLabel.text = $"{current} / {required} EXP";
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/UI/SkillUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_UI_SCRIPT_GUIDS.SkillUI,
    summary: 'Manages the 3 active RPG Skill buttons, cooldown radial fills, mana cost badges, and level-lock overlays.',
    content: `using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Skills;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class SkillUI : MonoBehaviour
    {
        [System.Serializable]
        public struct SkillSlotWidgets
        {
            public Button triggerButton;
            public Image iconImage;
            public Image cooldownFillImage;
            public TMP_Text cooldownText;
            public TMP_Text manaCostText;
            public GameObject lockedOverlay;
        }

        [SerializeField] private SkillSlotWidgets[] slots = new SkillSlotWidgets[3];

        private SkillManager _skillManager;

        public void Bind(SkillManager skillManager)
        {
            if (_skillManager != null) _skillManager.OnSkillCooldownUpdated -= HandleCooldownUpdated;
            _skillManager = skillManager;

            if (_skillManager == null) return;
            _skillManager.OnSkillCooldownUpdated += HandleCooldownUpdated;

            for (int i = 0; i < slots.Length; i++)
            {
                int slotIndex = i;
                slots[i].triggerButton?.onClick.RemoveAllListeners();
                slots[i].triggerButton?.onClick.AddListener(() => _skillManager.TryUseSkill(slotIndex));
                RefreshSlotMetadata(slotIndex);
            }
        }

        private void OnDestroy()
        {
            if (_skillManager != null) _skillManager.OnSkillCooldownUpdated -= HandleCooldownUpdated;
        }

        private void RefreshSlotMetadata(int index)
        {
            CharacterSkillData skill = _skillManager.GetSkill(index);
            if (skill == null) return;

            if (slots[index].iconImage != null && skill.skillIcon != null) slots[index].iconImage.sprite = skill.skillIcon;
            if (slots[index].manaCostText != null) slots[index].manaCostText.text = $"{skill.manaCost:0}";
            if (slots[index].lockedOverlay != null) slots[index].lockedOverlay.SetActive(!_skillManager.IsSkillUnlocked(index));
        }

        private void HandleCooldownUpdated(int slotIndex, float remaining, float total)
        {
            if (slotIndex < 0 || slotIndex >= slots.Length) return;
            bool onCooldown = remaining > 0.01f;

            if (slots[slotIndex].cooldownFillImage != null)
            {
                slots[slotIndex].cooldownFillImage.fillAmount = total > 0f ? Mathf.Clamp01(remaining / total) : 0f;
            }
            if (slots[slotIndex].cooldownText != null)
            {
                slots[slotIndex].cooldownText.text = onCooldown ? $"{remaining:0.0}s" : string.Empty;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/CharacterSystem/UI/UltimateUI.cs',
    category: 'C# Script',
    language: 'csharp',
    guid: STAGE4_UI_SCRIPT_GUIDS.UltimateUI,
    summary: 'Displays Ultimate energy charge percentage (0-100%), glowing ready ring, and click activation.',
    content: `using Laplace.Game.CharacterSystem.Ultimate;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.CharacterSystem.UI
{
    public sealed class UltimateUI : MonoBehaviour
    {
        [SerializeField] private Button ultimateButton;
        [SerializeField] private Image energyFillImage;
        [SerializeField] private TMP_Text energyPercentText;
        [SerializeField] private GameObject readyGlowObject;

        private UltimateManager _ultimateManager;

        public void Bind(UltimateManager ultimateManager)
        {
            if (_ultimateManager != null) _ultimateManager.OnUltimateEnergyChanged -= HandleEnergyChanged;
            _ultimateManager = ultimateManager;

            ultimateButton?.onClick.RemoveAllListeners();
            if (_ultimateManager == null) return;

            ultimateButton?.onClick.AddListener(() => _ultimateManager.TryActivateUltimate());
            _ultimateManager.OnUltimateEnergyChanged += HandleEnergyChanged;

            float req = _ultimateManager.UltimateData != null ? _ultimateManager.UltimateData.requiredEnergy : 100f;
            HandleEnergyChanged(_ultimateManager.CurrentEnergy, req);
        }

        private void OnDestroy()
        {
            if (_ultimateManager != null) _ultimateManager.OnUltimateEnergyChanged -= HandleEnergyChanged;
        }

        private void HandleEnergyChanged(float current, float required)
        {
            float ratio = required > 0f ? Mathf.Clamp01(current / required) : 0f;
            bool ready = _ultimateManager != null && _ultimateManager.IsReady;

            if (energyFillImage != null) energyFillImage.fillAmount = ratio;
            if (energyPercentText != null) energyPercentText.text = ready ? "READY" : $"{Mathf.RoundToInt(ratio * 100f)}%";
            if (readyGlowObject != null) readyGlowObject.SetActive(ready);
            if (ultimateButton != null) ultimateButton.interactable = ready;
        }
    }
}
`,
  },

  // =========================================================================
  // SEPARATE ANIMATOR CONTROLLERS PER CLASS (4)
  // =========================================================================
  {
    path: 'Assets/Characters/Animations/WarriorAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.WarriorAnimator,
    summary: 'Warrior AnimatorController with MoveSpeed BlendTree (Idle/Walk/Run/Sprint), Aerial, Attack/Heavy, Skills 1-3, Ultimate, Hit, Death.',
    content: buildRpgAnimatorController('WarriorAnimator'),
  },
  {
    path: 'Assets/Characters/Animations/MageAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.MageAnimator,
    summary: 'Mage AnimatorController with separate locomotion, ranged cast, Fireball/IceShard/ArcaneBlast, and Meteor Storm states.',
    content: buildRpgAnimatorController('MageAnimator'),
  },
  {
    path: 'Assets/Characters/Animations/ArcherAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.ArcherAnimator,
    summary: 'Archer AnimatorController with agile BlendTree, bow draw Attack/Heavy, MultiShot/PiercingArrow/RainOfArrows, and Celestial Barrage.',
    content: buildRpgAnimatorController('ArcherAnimator'),
  },
  {
    path: 'Assets/Characters/Animations/RogueAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.RogueAnimator,
    summary: 'Rogue Assassin AnimatorController with high-speed sprint BlendTree, dual-dagger strikes, Dash, Shadow Strike, and Shadow Execution.',
    content: buildRpgAnimatorController('RogueAnimator'),
  },

  // =========================================================================
  // REPLACEABLE RPG CHARACTER PREFABS (4)
  // =========================================================================
  {
    path: 'Assets/Characters/Prefabs/RPG_Warrior.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.PrefabWarrior,
    summary: 'Modular Warrior RPG prefab with LODGroup, WarriorAnimator, WarriorController, Stats, Health/Mana/Stamina, Skills & Ultimate.',
    content: buildRpgCharacterPrefab('RPG_Warrior', STAGE4_ASSET_GUIDS.WarriorAnimator, STAGE4_CORE_SKILLS_GUIDS.WarriorController, STAGE4_ASSET_GUIDS.CharDataWarrior),
  },
  {
    path: 'Assets/Characters/Prefabs/RPG_Mage.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.PrefabMage,
    summary: 'Modular Mage RPG prefab with LODGroup, MageAnimator, MageController, Stats, Health/Mana/Stamina, Skills & Ultimate.',
    content: buildRpgCharacterPrefab('RPG_Mage', STAGE4_ASSET_GUIDS.MageAnimator, STAGE4_CORE_SKILLS_GUIDS.MageController, STAGE4_ASSET_GUIDS.CharDataMage),
  },
  {
    path: 'Assets/Characters/Prefabs/RPG_Archer.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.PrefabArcher,
    summary: 'Modular Archer RPG prefab with LODGroup, ArcherAnimator, ArcherController, Stats, Health/Mana/Stamina, Skills & Ultimate.',
    content: buildRpgCharacterPrefab('RPG_Archer', STAGE4_ASSET_GUIDS.ArcherAnimator, STAGE4_CORE_SKILLS_GUIDS.ArcherController, STAGE4_ASSET_GUIDS.CharDataArcher),
  },
  {
    path: 'Assets/Characters/Prefabs/RPG_Rogue.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.PrefabRogue,
    summary: 'Modular Rogue RPG prefab with LODGroup, RogueAnimator, RogueController, Stats, Health/Mana/Stamina, Skills & Ultimate.',
    content: buildRpgCharacterPrefab('RPG_Rogue', STAGE4_ASSET_GUIDS.RogueAnimator, STAGE4_CORE_SKILLS_GUIDS.RogueController, STAGE4_ASSET_GUIDS.CharDataRogue),
  },

  // =========================================================================
  // SCRIPTABLEOBJECT DATA ASSETS (28)
  // =========================================================================
  {
    path: 'Assets/Characters/Data/CharacterStats_Warrior.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.StatsWarrior,
    summary: 'Warrior CharacterStatsData: high HP (1400), high Physical Attack (145), high Defense (115), low Mana (180).',
    content: buildStatsAsset({
      name: 'CharacterStats_Warrior',
      baseMaxHP: 1400, baseMaxMana: 180, baseMaxStamina: 120,
      basePhysicalAttack: 145, baseMagicAttack: 35, baseDefense: 115,
      baseCriticalRate: 14, baseCriticalDamage: 155, baseMovementSpeed: 5.4, baseAttackSpeed: 1.0,
      hpRegen: 8, manaRegen: 6, staminaRegen: 22,
      hpPerLevel: 135, manaPerLevel: 12, staminaPerLevel: 4,
      physPerLevel: 14, magicPerLevel: 3, defPerLevel: 11, critPerLevel: 0.25,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterStats_Mage.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.StatsMage,
    summary: 'Mage CharacterStatsData: high Magic Attack (168), high Mana (460), low HP (820), low Defense (55).',
    content: buildStatsAsset({
      name: 'CharacterStats_Mage',
      baseMaxHP: 820, baseMaxMana: 460, baseMaxStamina: 100,
      basePhysicalAttack: 38, baseMagicAttack: 168, baseDefense: 55,
      baseCriticalRate: 18, baseCriticalDamage: 165, baseMovementSpeed: 5.1, baseAttackSpeed: 1.05,
      hpRegen: 5, manaRegen: 18, staminaRegen: 20,
      hpPerLevel: 76, manaPerLevel: 34, staminaPerLevel: 3,
      physPerLevel: 3, magicPerLevel: 17, defPerLevel: 5, critPerLevel: 0.35,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterStats_Archer.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.StatsArcher,
    summary: 'Archer CharacterStatsData: high Physical Attack (142), high Crit Rate (32%), high Mobility (6.1 m/s), balanced HP/Mana.',
    content: buildStatsAsset({
      name: 'CharacterStats_Archer',
      baseMaxHP: 1020, baseMaxMana: 270, baseMaxStamina: 130,
      basePhysicalAttack: 142, baseMagicAttack: 52, baseDefense: 72,
      baseCriticalRate: 32, baseCriticalDamage: 175, baseMovementSpeed: 6.1, baseAttackSpeed: 1.25,
      hpRegen: 6, manaRegen: 10, staminaRegen: 25,
      hpPerLevel: 96, manaPerLevel: 18, staminaPerLevel: 4,
      physPerLevel: 14, magicPerLevel: 4, defPerLevel: 6.5, critPerLevel: 0.55,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterStats_Rogue.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.StatsRogue,
    summary: 'Rogue CharacterStatsData: lethal Physical Attack (152), high Crit Damage (215%), highest Mobility (6.8 m/s), low Defense (58).',
    content: buildStatsAsset({
      name: 'CharacterStats_Rogue',
      baseMaxHP: 980, baseMaxMana: 230, baseMaxStamina: 150,
      basePhysicalAttack: 152, baseMagicAttack: 42, baseDefense: 58,
      baseCriticalRate: 28, baseCriticalDamage: 215, baseMovementSpeed: 6.8, baseAttackSpeed: 1.38,
      hpRegen: 6, manaRegen: 11, staminaRegen: 29,
      hpPerLevel: 92, manaPerLevel: 15, staminaPerLevel: 5,
      physPerLevel: 15, magicPerLevel: 4, defPerLevel: 5.5, critPerLevel: 0.45,
    }),
  },

  {
    path: 'Assets/Characters/Data/CharacterAnimationData_Warrior.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.AnimWarrior,
    summary: 'Warrior CharacterAnimationData referencing WarriorAnimator.controller.',
    content: buildAnimationDataAsset('CharacterAnimationData_Warrior', STAGE4_ASSET_GUIDS.WarriorAnimator),
  },
  {
    path: 'Assets/Characters/Data/CharacterAnimationData_Mage.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.AnimMage,
    summary: 'Mage CharacterAnimationData referencing MageAnimator.controller.',
    content: buildAnimationDataAsset('CharacterAnimationData_Mage', STAGE4_ASSET_GUIDS.MageAnimator),
  },
  {
    path: 'Assets/Characters/Data/CharacterAnimationData_Archer.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.AnimArcher,
    summary: 'Archer CharacterAnimationData referencing ArcherAnimator.controller.',
    content: buildAnimationDataAsset('CharacterAnimationData_Archer', STAGE4_ASSET_GUIDS.ArcherAnimator),
  },
  {
    path: 'Assets/Characters/Data/CharacterAnimationData_Rogue.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.AnimRogue,
    summary: 'Rogue CharacterAnimationData referencing RogueAnimator.controller.',
    content: buildAnimationDataAsset('CharacterAnimationData_Rogue', STAGE4_ASSET_GUIDS.RogueAnimator),
  },

  // 12 Skills
  {
    path: 'Assets/Characters/Data/Skill_Warrior_HeavySlash.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillHeavySlash,
    summary: 'Warrior Skill 1: Heavy Slash.',
    content: buildSkillAsset({
      assetName: 'Skill_Warrior_HeavySlash',
      skillId: 'warrior_heavy_slash',
      skillName: 'Heavy Slash',
      description: 'Crushing overhead greatsword cleave dealing 155% Physical Attack.',
      trigger: 'Skill1',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 5.5,
      manaCost: 24,
      staminaCost: 12,
      baseDamage: 185,
      scaling: 1.55,
      range: 3.2,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Warrior_ShieldBreak.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillShieldBreak,
    summary: 'Warrior Skill 2: Shield Break.',
    content: buildSkillAsset({
      assetName: 'Skill_Warrior_ShieldBreak',
      skillId: 'warrior_shield_break',
      skillName: 'Shield Break',
      description: 'Forceful bash that shatters enemy guard and reduces Defense.',
      trigger: 'Skill2',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 8,
      manaCost: 30,
      staminaCost: 15,
      baseDamage: 165,
      scaling: 1.3,
      range: 2.8,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Warrior_WhirlwindAttack.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillWhirlwindAttack,
    summary: 'Warrior Skill 3: Whirlwind Attack.',
    content: buildSkillAsset({
      assetName: 'Skill_Warrior_WhirlwindAttack',
      skillId: 'warrior_whirlwind_attack',
      skillName: 'Whirlwind Attack',
      description: '360-degree spinning cyclone strike hitting nearby targets.',
      trigger: 'Skill3',
      usesMagic: 0,
      resourceType: 2,
      cooldown: 10,
      manaCost: 38,
      staminaCost: 22,
      baseDamage: 240,
      scaling: 1.8,
      range: 4.2,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Mage_Fireball.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillFireball,
    summary: 'Mage Skill 1: Fireball.',
    content: buildSkillAsset({
      assetName: 'Skill_Mage_Fireball',
      skillId: 'mage_fireball',
      skillName: 'Fireball',
      description: 'Launches an explosive solar orb dealing heavy Magic Attack.',
      trigger: 'Skill1',
      usesMagic: 1,
      resourceType: 0,
      cooldown: 4.5,
      manaCost: 42,
      staminaCost: 0,
      baseDamage: 215,
      scaling: 1.6,
      range: 14,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Mage_IceShard.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillIceShard,
    summary: 'Mage Skill 2: Ice Shard.',
    content: buildSkillAsset({
      assetName: 'Skill_Mage_IceShard',
      skillId: 'mage_ice_shard',
      skillName: 'Ice Shard',
      description: 'Fires piercing frost lances that chill and slow targets.',
      trigger: 'Skill2',
      usesMagic: 1,
      resourceType: 0,
      cooldown: 6.5,
      manaCost: 52,
      staminaCost: 0,
      baseDamage: 195,
      scaling: 1.45,
      range: 15,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Mage_ArcaneBlast.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillArcaneBlast,
    summary: 'Mage Skill 3: Arcane Blast.',
    content: buildSkillAsset({
      assetName: 'Skill_Mage_ArcaneBlast',
      skillId: 'mage_arcane_blast',
      skillName: 'Arcane Blast',
      description: 'Detonates a concentrated arcane nova around the target zone.',
      trigger: 'Skill3',
      usesMagic: 1,
      resourceType: 0,
      cooldown: 9.5,
      manaCost: 75,
      staminaCost: 0,
      baseDamage: 270,
      scaling: 1.9,
      range: 12,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Archer_MultiShot.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillMultiShot,
    summary: 'Archer Skill 1: Multi Shot.',
    content: buildSkillAsset({
      assetName: 'Skill_Archer_MultiShot',
      skillId: 'archer_multi_shot',
      skillName: 'Multi Shot',
      description: 'Looses five high-velocity arrows in a wide fan.',
      trigger: 'Skill1',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 5,
      manaCost: 28,
      staminaCost: 10,
      baseDamage: 190,
      scaling: 1.4,
      range: 16,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Archer_PiercingArrow.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillPiercingArrow,
    summary: 'Archer Skill 2: Piercing Arrow.',
    content: buildSkillAsset({
      assetName: 'Skill_Archer_PiercingArrow',
      skillId: 'archer_piercing_arrow',
      skillName: 'Piercing Arrow',
      description: 'Charges a penetrating rail-bolt with elevated critical chance.',
      trigger: 'Skill2',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 7.5,
      manaCost: 36,
      staminaCost: 12,
      baseDamage: 235,
      scaling: 1.75,
      range: 20,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Archer_RainOfArrows.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillRainOfArrows,
    summary: 'Archer Skill 3: Rain of Arrows.',
    content: buildSkillAsset({
      assetName: 'Skill_Archer_RainOfArrows',
      skillId: 'archer_rain_of_arrows',
      skillName: 'Rain of Arrows',
      description: 'Showers an aerial volley across a wide tactical radius.',
      trigger: 'Skill3',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 10.5,
      manaCost: 48,
      staminaCost: 16,
      baseDamage: 260,
      scaling: 1.85,
      range: 18,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Rogue_ShadowStrike.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillShadowStrike,
    summary: 'Rogue Skill 1: Shadow Strike.',
    content: buildSkillAsset({
      assetName: 'Skill_Rogue_ShadowStrike',
      skillId: 'rogue_shadow_strike',
      skillName: 'Shadow Strike',
      description: 'Blinks behind the target with a lethal twin-dagger ambush.',
      trigger: 'Skill1',
      usesMagic: 0,
      resourceType: 0,
      cooldown: 5,
      manaCost: 26,
      staminaCost: 14,
      baseDamage: 215,
      scaling: 1.65,
      range: 5.5,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Rogue_Dash.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillDash,
    summary: 'Rogue Skill 2: Dash.',
    content: buildSkillAsset({
      assetName: 'Skill_Rogue_Dash',
      skillId: 'rogue_dash',
      skillName: 'Dash',
      description: 'High-velocity shadow step granting brief evasion and Attack Speed.',
      trigger: 'Skill2',
      usesMagic: 0,
      resourceType: 1,
      cooldown: 4,
      manaCost: 14,
      staminaCost: 22,
      baseDamage: 110,
      scaling: 1.0,
      range: 7.5,
      unlockLevel: 1,
    }),
  },
  {
    path: 'Assets/Characters/Data/Skill_Rogue_PhantomSlash.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.SkillPhantomSlash,
    summary: 'Rogue Skill 3: Phantom Slash.',
    content: buildSkillAsset({
      assetName: 'Skill_Rogue_PhantomSlash',
      skillId: 'rogue_phantom_slash',
      skillName: 'Phantom Slash',
      description: 'Unleashes rapid afterimage cuts amplified by Critical Damage.',
      trigger: 'Skill3',
      usesMagic: 0,
      resourceType: 2,
      cooldown: 8.5,
      manaCost: 34,
      staminaCost: 20,
      baseDamage: 255,
      scaling: 1.95,
      range: 4.5,
      unlockLevel: 1,
    }),
  },

  // 4 Ultimates
  {
    path: 'Assets/Characters/Data/Ultimate_Warrior_BerserkerAwakening.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.UltBerserkerAwakening,
    summary: 'Warrior Ultimate: Berserker Awakening.',
    content: buildUltimateAsset({
      assetName: 'Ultimate_Warrior_BerserkerAwakening',
      ultimateId: 'warrior_berserker_awakening',
      ultimateName: 'Berserker Awakening',
      description: 'Erupts in a seismic crimson shockwave and grants +35% Physical Attack & +20% Defense.',
      cooldown: 28,
      usesMagic: 0,
      baseDamage: 520,
      multiplier: 2.6,
      radius: 6.5,
      duration: 8,
    }),
  },
  {
    path: 'Assets/Characters/Data/Ultimate_Mage_MeteorStorm.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.UltMeteorStorm,
    summary: 'Mage Ultimate: Meteor Storm.',
    content: buildUltimateAsset({
      assetName: 'Ultimate_Mage_MeteorStorm',
      ultimateId: 'mage_meteor_storm',
      ultimateName: 'Meteor Storm',
      description: 'Calls down cascading celestial meteors and surges Magic Attack by +35%.',
      cooldown: 30,
      usesMagic: 1,
      baseDamage: 610,
      multiplier: 3.1,
      radius: 9,
      duration: 7,
    }),
  },
  {
    path: 'Assets/Characters/Data/Ultimate_Archer_CelestialBarrage.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.UltCelestialBarrage,
    summary: 'Archer Ultimate: Celestial Barrage.',
    content: buildUltimateAsset({
      assetName: 'Ultimate_Archer_CelestialBarrage',
      ultimateId: 'archer_celestial_barrage',
      ultimateName: 'Celestial Barrage',
      description: 'Fires an orbital starlight volley and grants +25% Critical Rate.',
      cooldown: 26,
      usesMagic: 0,
      baseDamage: 560,
      multiplier: 2.8,
      radius: 8,
      duration: 7,
    }),
  },
  {
    path: 'Assets/Characters/Data/Ultimate_Rogue_ShadowExecution.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.UltShadowExecution,
    summary: 'Rogue Ultimate: Shadow Execution.',
    content: buildUltimateAsset({
      assetName: 'Ultimate_Rogue_ShadowExecution',
      ultimateId: 'rogue_shadow_execution',
      ultimateName: 'Shadow Execution',
      description: 'Cross-dimensional finisher slashing all targets in shadow sigil range.',
      cooldown: 25,
      usesMagic: 0,
      baseDamage: 590,
      multiplier: 3.0,
      radius: 6,
      duration: 6,
    }),
  },

  // 4 CharacterData Master Assets
  {
    path: 'Assets/Characters/Data/CharacterData_Warrior.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.CharDataWarrior,
    summary: 'Master CharacterData asset for Warrior class.',
    content: buildCharacterDataAsset({
      assetName: 'CharacterData_Warrior',
      characterId: 'warrior',
      characterName: 'Warrior',
      classEnum: 0,
      description: 'Melee Fighter — High HP, high Physical Attack, reinforced Defense, moderate mobility, low Mana.',
      prefabGuid: STAGE4_ASSET_GUIDS.PrefabWarrior,
      accentRgba: '{r: 0.94, g: 0.27, b: 0.27, a: 1}',
      statsGuid: STAGE4_ASSET_GUIDS.StatsWarrior,
      skillGuids: [STAGE4_ASSET_GUIDS.SkillHeavySlash, STAGE4_ASSET_GUIDS.SkillShieldBreak, STAGE4_ASSET_GUIDS.SkillWhirlwindAttack],
      ultimateGuid: STAGE4_ASSET_GUIDS.UltBerserkerAwakening,
      animDataGuid: STAGE4_ASSET_GUIDS.AnimWarrior,
      animatorGuid: STAGE4_ASSET_GUIDS.WarriorAnimator,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterData_Mage.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.CharDataMage,
    summary: 'Master CharacterData asset for Mage class.',
    content: buildCharacterDataAsset({
      assetName: 'CharacterData_Mage',
      characterId: 'mage',
      characterName: 'Mage',
      classEnum: 1,
      description: 'Magic Damage Dealer — High Magic Attack, deep Mana pool, ranged elemental spells, low HP and Defense.',
      prefabGuid: STAGE4_ASSET_GUIDS.PrefabMage,
      accentRgba: '{r: 0.22, g: 0.74, b: 0.97, a: 1}',
      statsGuid: STAGE4_ASSET_GUIDS.StatsMage,
      skillGuids: [STAGE4_ASSET_GUIDS.SkillFireball, STAGE4_ASSET_GUIDS.SkillIceShard, STAGE4_ASSET_GUIDS.SkillArcaneBlast],
      ultimateGuid: STAGE4_ASSET_GUIDS.UltMeteorStorm,
      animDataGuid: STAGE4_ASSET_GUIDS.AnimMage,
      animatorGuid: STAGE4_ASSET_GUIDS.MageAnimator,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterData_Archer.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.CharDataArcher,
    summary: 'Master CharacterData asset for Archer class.',
    content: buildCharacterDataAsset({
      assetName: 'CharacterData_Archer',
      characterId: 'archer',
      characterName: 'Archer',
      classEnum: 2,
      description: 'Ranged Damage Dealer — High Physical Attack, high Critical Rate, agile mobility, balanced HP and Mana.',
      prefabGuid: STAGE4_ASSET_GUIDS.PrefabArcher,
      accentRgba: '{r: 0.13, g: 0.77, b: 0.37, a: 1}',
      statsGuid: STAGE4_ASSET_GUIDS.StatsArcher,
      skillGuids: [STAGE4_ASSET_GUIDS.SkillMultiShot, STAGE4_ASSET_GUIDS.SkillPiercingArrow, STAGE4_ASSET_GUIDS.SkillRainOfArrows],
      ultimateGuid: STAGE4_ASSET_GUIDS.UltCelestialBarrage,
      animDataGuid: STAGE4_ASSET_GUIDS.AnimArcher,
      animatorGuid: STAGE4_ASSET_GUIDS.ArcherAnimator,
    }),
  },
  {
    path: 'Assets/Characters/Data/CharacterData_Rogue.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE4_ASSET_GUIDS.CharDataRogue,
    summary: 'Master CharacterData asset for Rogue Assassin class.',
    content: buildCharacterDataAsset({
      assetName: 'CharacterData_Rogue',
      characterId: 'rogue',
      characterName: 'Rogue',
      classEnum: 3,
      description: 'Assassin — High Attack, lethal Critical Damage, unmatched mobility, moderate HP, light Defense.',
      prefabGuid: STAGE4_ASSET_GUIDS.PrefabRogue,
      accentRgba: '{r: 0.66, g: 0.33, b: 0.97, a: 1}',
      statsGuid: STAGE4_ASSET_GUIDS.StatsRogue,
      skillGuids: [STAGE4_ASSET_GUIDS.SkillShadowStrike, STAGE4_ASSET_GUIDS.SkillDash, STAGE4_ASSET_GUIDS.SkillPhantomSlash],
      ultimateGuid: STAGE4_ASSET_GUIDS.UltShadowExecution,
      animDataGuid: STAGE4_ASSET_GUIDS.AnimRogue,
      animatorGuid: STAGE4_ASSET_GUIDS.RogueAnimator,
    }),
  },

  // =========================================================================
  // STAGE 4 GITHUB DOCUMENTATION (5 DOCS INCLUDING UPDATED CharacterSetupGuide)
  // =========================================================================
  {
    path: 'CharacterSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Master architecture documentation for Stage 4 Action RPG 3D Character System, ScriptableObjects, Firebase sync, and Lobby integration.',
    content: `# Character System Documentation (Tahap 4)

## 1. Arsitektur Modular (\`Assets/Scripts/CharacterSystem/\`)
Sistem Character System RPG 3D dirancang berbasis komponen dan **ScriptableObject** sehingga developer dapat menambahkan kelas karakter baru tanpa mengubah logika inti:

- **\`Core/\`**:
  - \`CharacterManager.cs\`: Mengelola katalog kelas (\`Warrior\`, \`Mage\`, \`Archer\`, \`Rogue\`), sinkronisasi pilihan karakter ke \`users/{uid}/characterState/active\` terhubung ke **Player ID** Tahap 2, serta spawning preview ke Lobby 3D Tahap 3.
  - \`CharacterController.cs\`: Menghubungkan \`CharacterData\`, \`CharacterStats\`, \`HealthSystem\`, \`ManaSystem\`, \`StaminaSystem\`, \`CharacterLevelSystem\`, \`SkillManager\`, \`UltimateManager\`, dan \`CharacterAnimationController\`.
  - \`CharacterRuntimeData.cs\`: Snapshot data serialisasi untuk sinkronisasi state dengan Firestore.
- **\`Data/\`**: \`CharacterData\`, \`CharacterStatsData\`, \`CharacterSkillData\`, \`CharacterUltimateData\`, dan \`CharacterAnimationData\`.
- **\`Animation/\`**: Setiap kelas memiliki \`AnimatorController\` terpisah (\`WarriorAnimator.controller\`, \`MageAnimator.controller\`, \`ArcherAnimator.controller\`, \`RogueAnimator.controller\`) dengan parameter \`MoveSpeed\` BlendTree (\`Idle\`, \`Walk\`, \`Run\`, \`Sprint\`) dan 11 state aksi/reaksi.
- **\`UI/\`**: \`CharacterSelectionUI\`, \`CharacterStatsUI\`, \`CharacterLevelUI\`, \`SkillUI\`, dan \`UltimateUI\`.

## 2. Integrasi Backend Firebase & Lobby 3D
- **Pilihan Karakter Aktif**: Disimpan pada \`users/{uid}/characterState/active\` dengan validasi enum kelas (\`warrior\`, \`mage\`, \`archer\`, \`rogue\`) dan \`playerId\` pada \`firestore.rules\`.
- **Character Level & EXP**: Koleksi \`users/{uid}/characters/{characterId}\` bersifat *client read-only* pada field \`level\`, \`exp\`, dan \`totalExp\`; mutasi progresi wajib melalui Cloud Function \`grantCharacterExp\` (\`Firebase/functions/index.js\`).
- **Lobby 3D Tahap 3**: Karakter yang dipilih pemain di halaman Character Selection otomatis dimuat di pedestal \`Lobby3DScene.unity\` dalam state \`LobbyIdle\`.
`,
  },
  {
    path: 'CharacterClassDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Detailed breakdown of Warrior, Mage, Archer, and Rogue roles, controllers, and class mechanics.',
    content: `# Character Class Documentation (Tahap 4)

Project menyediakan 4 kelas utama RPG Action 3D beserta controller modular di \`Assets/Scripts/CharacterSystem/Classes/\`:

| Kelas | Role | Controller | Prefab & Animator |
| :--- | :--- | :--- | :--- |
| **Warrior** | Melee Fighter | \`WarriorController.cs\` | \`RPG_Warrior.prefab\` · \`WarriorAnimator.controller\` |
| **Mage** | Magic Damage Dealer | \`MageController.cs\` | \`RPG_Mage.prefab\` · \`MageAnimator.controller\` |
| **Archer** | Ranged Damage Dealer | \`ArcherController.cs\` | \`RPG_Archer.prefab\` · \`ArcherAnimator.controller\` |
| **Rogue** | Assassin | \`RogueController.cs\` | \`RPG_Rogue.prefab\` · \`RogueAnimator.controller\` |

## Ringkasan Karakteristik & Skillset
- **Warrior**: HP tinggi, Physical Attack tinggi, Defense tinggi, mobilitas sedang, Mana rendah. Skill: \`Heavy Slash\`, \`Shield Break\`, \`Whirlwind Attack\`. Ultimate: \`Berserker Awakening\`.
- **Mage**: Magic Attack tinggi, Mana tinggi, HP rendah, Defense rendah, serangan jarak jauh. Skill: \`Fireball\`, \`Ice Shard\`, \`Arcane Blast\`. Ultimate: \`Meteor Storm\`.
- **Archer**: Physical Attack tinggi, Critical Rate tinggi, mobilitas tinggi, HP & Mana sedang. Skill: \`Multi Shot\`, \`Piercing Arrow\`, \`Rain of Arrows\`. Ultimate: \`Celestial Barrage\`.
- **Rogue**: Attack tinggi, Critical Damage sangat tinggi, mobilitas sangat tinggi, HP sedang, Defense rendah. Skill: \`Shadow Strike\`, \`Dash\`, \`Phantom Slash\`. Ultimate: \`Shadow Execution\`.
`,
  },
  {
    path: 'CharacterStatsDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Documentation for CharacterStats scaling, Timed Buffs/Debuffs, Health/Mana/Stamina regen, and Level EXP formula.',
    content: `# Character Stats, Resource & Progression Documentation

## 1. Runtime Stat Calculation (\`CharacterStats.cs\`)
Atribut final dihitung hanya saat terjadi perubahan level atau buff/debuff (*dirty-flag calculation*, bukan \`Update()\` polling):

\`\`\`text
FinalStat = (BaseStat + PerLevelGrowth * (Level - 1) + FlatBonus) * (1 + SumPercentModifiers)
\`\`\`

Atribut yang dikelola: \`MaxHP\`, \`MaxMana\`, \`MaxStamina\`, \`PhysicalAttack\`, \`MagicAttack\`, \`Defense\`, \`CriticalRate\` (clamp 0–100%), \`CriticalDamage\`, \`MovementSpeed\`, dan \`AttackSpeed\`.

## 2. Health, Mana & Stamina Systems
- **\`HealthSystem.cs\`**: Menangani \`TakeDamage\` (mitigasi \`Defense / (Defense + 180)\`), \`Heal\`, regenerasi HP pasif, dan event \`OnCharacterDied\`.
- **\`ManaSystem.cs\`**: Validasi \`HasEnoughMana\`, konsumsi biaya skill, dan regenerasi Mana per detik.
- **\`StaminaSystem.cs\`**: Mengelola Sprint dan Dodge/Dash dengan jeda regenerasi (\`staminaRegenDelaySeconds\`) sebelum pulih kembali.

## 3. Character Level & EXP (\`CharacterLevelSystem.cs\` & \`CharacterEXPSystem.cs\`)
- Kurva kebutuhan EXP per level: \`120 * level * level\` (maksimal Level 60).
- Kenaikan level otomatis memperbarui \`CharacterStats.SetLevel(newLevel)\` dan memulihkan HP & Mana penuh.
- Perhitungan EXP permanen pada akun divalidasi oleh backend Cloud Function \`grantCharacterExp\`.
`,
  },
  {
    path: 'CharacterSkillDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Documentation for SkillManager, SkillCooldown, Object-Pooled VFX SkillExecutor, and UltimateManager.',
    content: `# Character Skill & Ultimate System Documentation

## 1. Alur Eksekusi Skill (\`SkillManager.cs\` & \`SkillController.cs\`)
Setiap karakter memiliki 3 Skill Aktif (\`CharacterSkillData\`) dan 1 Ultimate (\`CharacterUltimateData\`). Validasi sebelum skill aktif:
1. Level karakter memenuhi \`unlockRequiredCharacterLevel\`.
2. Cooldown pada \`SkillCooldown.cs\` bernilai \`<= 0\`.
3. \`ManaSystem\` dan \`StaminaSystem\` mencukupi biaya skill.
4. \`CharacterAnimationController\` memicu trigger animasi (\`Skill1\` / \`Skill2\` / \`Skill3\`).
5. \`SkillExecutor.cs\` mengeluarkan efek visual dari **VFX Object Pool** (\`Queue<GameObject>\`) dan menambah +25 energi Ultimate.

## 2. Sistem Ultimate (\`UltimateManager.cs\` & \`UltimateController.cs\`)
- Energi Ultimate terisi \`0..100\` melalui basic attack atau penggunaan skill.
- \`TryActivateUltimate()\` hanya berjalan apabila \`CurrentEnergy >= requiredEnergy\` dan cooldown Ultimate \`<= 0\`.
- \`UltimateController.cs\` memanggil pooled Ultimate VFX dan mengaktifkan aura buff kelas (\`Berserker Awakening\`, \`Arcane Surge\`, \`Hawkeye Focus\`, atau \`Shadow Momentum\`).
`,
  },
  {
    path: 'CharacterSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step guide to replacing Stage 3 & Stage 4 RPG character prefabs with rigged Humanoid 3D FBX models and Animator clips.',
    content: `# Panduan Setup Karakter 3D Lobby & RPG (CharacterSetupGuide)

Project ini menyertakan prefab placeholder Stage 3 (\`OperatorPlaceholder_*.prefab\`) dan 4 prefab RPG Tahap 4 (\`RPG_Warrior.prefab\`, \`RPG_Mage.prefab\`, \`RPG_Archer.prefab\`, \`RPG_Rogue.prefab\`) beserta **4 AnimatorController terpisah** di \`Assets/Characters/Animations/\`.

## 1. Mengganti Model 3D Karakter (FBX / GLTF)
1. Import file \`.fbx\` ke \`Assets/Characters/Models/\` dan atur Rig menjadi **Humanoid**.
2. Buka prefab \`RPG_Warrior.prefab\` (atau Mage/Archer/Rogue) di Prefab Mode.
3. Ganti child \`ModelRig_ReplaceWithHumanoidFBX\` dengan mesh FBX asli Anda dan hubungkan **Animator** ke controller kelasnya:
   - \`Assets/Characters/Animations/WarriorAnimator.controller\`
   - \`Assets/Characters/Animations/MageAnimator.controller\`
   - \`Assets/Characters/Animations/ArcherAnimator.controller\`
   - \`Assets/Characters/Animations/RogueAnimator.controller\`
4. Pertahankan komponen \`LODGroup\` (LOD 0 >= 45%, LOD 1 >= 12%) serta \`SkillCastAnchor\` pada posisi tangan/senjata.

## 2. Mengisi Clip Animasi pada Animator Controller
Setiap Animator Controller sudah memiliki **BlendTree \`Locomotion\`** berbasis parameter \`MoveSpeed\` (\`Idle\`, \`Walk\`, \`Run\`, \`Sprint\`) dan seluruh state aksi:
- Aerial: \`Jump\`, \`Fall\`, \`Landing\`, \`Dodge\`
- Combat & Lobby: \`LobbyIdle\`, \`Attack\`, \`HeavyAttack\`, \`Skill1\`, \`Skill2\`, \`Skill3\`, \`Ultimate\`, \`HitReaction\`, \`Death\`

## 3. Menambah Karakter atau Skill Baru via ScriptableObject
1. Klik kanan di folder \`Assets/Characters/Data/\` -> **Create → Laplace → Character System → Character Data / Stats Data / Skill Data / Ultimate Data / Animation Data**.
2. Daftarkan asset \`CharacterData\` baru ke daftar \`registeredCharacters\` di \`CharacterManager.cs\` tanpa perlu menulis ulang skrip sistem inti.
`,
  },
];

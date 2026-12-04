import { SCRIPT_GUIDS, UnityFileRecord } from './unityCSharpScripts';
import { STAGE3_ASSET_GUIDS } from './unityStage3AssetsAndDocs';
import { STAGE5_ASSET_GUIDS } from './unityStage5WorldAssetsAndDocs';

export const ASSET_GUIDS = {
  UrpRenderer: 'b2000000000000000000000000000001',
  UrpLow: 'b2000000000000000000000000000002',
  UrpMedium: 'b2000000000000000000000000000003',
  UrpHigh: 'b2000000000000000000000000000004',
  InputActions: 'b2000000000000000000000000000005',
  QualityProfileLow: 'b2000000000000000000000000000006',
  QualityProfileMedium: 'b2000000000000000000000000000007',
  QualityProfileHigh: 'b2000000000000000000000000000008',
  BootScene: 'c3000000000000000000000000000001',
  LoadingScene: 'c3000000000000000000000000000002',
  MainMenuScene: 'c3000000000000000000000000000003',
} as const;

export const UNITY_CONFIG_AND_SCENE_FILES: UnityFileRecord[] = [
  // =========================================================================
  // PACKAGES
  // =========================================================================
  {
    path: 'Packages/manifest.json',
    category: 'Packages',
    language: 'json',
    summary: 'Unity Package Manager manifest locking URP, Input System, TextMeshPro, uGUI, NGO, Unity Transport, UGS Core/Auth/Lobby/Relay, and Android JNI modules.',
    content: `{
  "dependencies": {
    "com.unity.inputsystem": "1.7.0",
    "com.unity.netcode.gameobjects": "1.8.1",
    "com.unity.render-pipelines.universal": "14.0.11",
    "com.unity.services.authentication": "3.3.1",
    "com.unity.services.core": "1.12.5",
    "com.unity.services.lobby": "1.2.2",
    "com.unity.services.relay": "1.1.1",
    "com.unity.textmeshpro": "3.0.9",
    "com.unity.transport": "2.2.1",
    "com.unity.ugui": "1.0.0",
    "com.unity.modules.androidjni": "1.0.0",
    "com.unity.modules.animation": "1.0.0",
    "com.unity.modules.audio": "1.0.0",
    "com.unity.modules.imageconversion": "1.0.0",
    "com.unity.modules.imgui": "1.0.0",
    "com.unity.modules.jsonserialize": "1.0.0",
    "com.unity.modules.particlesystem": "1.0.0",
    "com.unity.modules.physics": "1.0.0",
    "com.unity.modules.physics2d": "1.0.0",
    "com.unity.modules.screencapture": "1.0.0",
    "com.unity.modules.ui": "1.0.0",
    "com.unity.modules.uielements": "1.0.0",
    "com.unity.modules.unitywebrequest": "1.0.0"
  }
}
`,
  },

  // =========================================================================
  // PROJECT SETTINGS
  // =========================================================================
  {
    path: 'ProjectSettings/ProjectVersion.txt',
    category: 'ProjectSettings',
    language: 'text',
    summary: 'Locks Unity Editor LTS version (2022.3.40f1) for consistent team collaboration.',
    content: `m_EditorVersion: 2022.3.40f1
m_EditorVersionWithRevision: 2022.3.40f1 (c7c9a12b109c)
`,
  },
  {
    path: 'ProjectSettings/EditorBuildSettings.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Build scene index order: 0 BootScene, 1 LoadingScene, 2 MainMenuScene, 3 Lobby3DScene, 4 DungeonScene.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1045 &1
EditorBuildSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_Scenes:
  - enabled: 1
    path: Assets/Scenes/Boot/BootScene.unity
    guid: ${ASSET_GUIDS.BootScene}
  - enabled: 1
    path: Assets/Scenes/Loading/LoadingScene.unity
    guid: ${ASSET_GUIDS.LoadingScene}
  - enabled: 1
    path: Assets/Scenes/MainMenu/MainMenuScene.unity
    guid: ${ASSET_GUIDS.MainMenuScene}
  - enabled: 1
    path: Assets/Lobby/Scenes/Lobby3DScene.unity
    guid: ${STAGE3_ASSET_GUIDS.Lobby3DScene}
  - enabled: 1
    path: Assets/Scenes/Dungeon/DungeonScene.unity
    guid: ${STAGE5_ASSET_GUIDS.DungeonScene}
  m_configObjects: {}
`,
  },
  {
    path: 'ProjectSettings/GraphicsSettings.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Assigns URP_Android_Medium as the default Custom Render Pipeline Asset.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!30 &1
GraphicsSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 13
  m_Deferred:
    m_Mode: 1
    m_Shader: {fileID: 69, guid: 0000000000000000f000000000000000, type: 0}
  m_DeferredReflections:
    m_Mode: 1
    m_Shader: {fileID: 74, guid: 0000000000000000f000000000000000, type: 0}
  m_ScreenSpaceShadows:
    m_Mode: 1
    m_Shader: {fileID: 64, guid: 0000000000000000f000000000000000, type: 0}
  m_LegacyDeferred:
    m_Mode: 1
    m_Shader: {fileID: 63, guid: 0000000000000000f000000000000000, type: 0}
  m_DepthNormals:
    m_Mode: 1
    m_Shader: {fileID: 62, guid: 0000000000000000f000000000000000, type: 0}
  m_MotionVectors:
    m_Mode: 1
    m_Shader: {fileID: 75, guid: 0000000000000000f000000000000000, type: 0}
  m_LightHalo:
    m_Mode: 1
    m_Shader: {fileID: 105, guid: 0000000000000000f000000000000000, type: 0}
  m_LensFlare:
    m_Mode: 1
    m_Shader: {fileID: 102, guid: 0000000000000000f000000000000000, type: 0}
  m_CustomRenderPipeline: {fileID: 11400000, guid: ${ASSET_GUIDS.UrpMedium}, type: 2}
  m_TransparencySortMode: 0
  m_TransparencySortAxis: {x: 0, y: 0, z: 1}
  m_DefaultRenderingPath: 1
  m_DefaultMobileRenderingPath: 1
  m_TierSettings: []
  m_LightmapStripping: 0
  m_FogStripping: 0
  m_InstancingStripping: 0
  m_VideoShadersIncludeMode: 2
  m_LogWhenShaderIsCompiled: 0
`,
  },
  {
    path: 'ProjectSettings/QualitySettings.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Defines Low, Medium (default Android), and High quality levels linked to dedicated URP Pipeline Assets.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!47 &1
QualitySettings:
  m_ObjectHideFlags: 0
  serializedVersion: 5
  m_CurrentQuality: 1
  m_QualitySettings:
  - serializedVersion: 4
    name: Low
    pixelLightCount: 1
    shadows: 1
    shadowResolution: 1
    shadowProjection: 1
    shadowCascades: 1
    shadowDistance: 20
    shadowNearPlaneOffset: 2
    shadowCascade2Split: 0.33333334
    shadowCascade4Split: {x: 0.06666667, y: 0.2, z: 0.46666667}
    shadowmaskMode: 0
    skinWeights: 2
    textureQuality: 2
    globalTextureMipmapLimit: 2
    anisotropicTextures: 0
    antiAliasing: 0
    softParticles: 0
    softVegetation: 0
    realtimeReflectionProbes: 0
    billboardsFaceCameraPosition: 0
    vSyncCount: 0
    lodBias: 0.7
    maximumLODLevel: 0
    streamingMipmapsActive: 0
    particleRaycastBudget: 16
    asyncUploadTimeSlice: 2
    asyncUploadBufferSize: 16
    asyncUploadPersistentBuffer: 1
    resolutionScalingFixedDPIFactor: 1
    customRenderPipeline: {fileID: 11400000, guid: ${ASSET_GUIDS.UrpLow}, type: 2}
    excludedTargetPlatforms: []
  - serializedVersion: 4
    name: Medium
    pixelLightCount: 2
    shadows: 2
    shadowResolution: 2
    shadowProjection: 1
    shadowCascades: 2
    shadowDistance: 45
    shadowNearPlaneOffset: 2
    shadowCascade2Split: 0.33333334
    shadowCascade4Split: {x: 0.06666667, y: 0.2, z: 0.46666667}
    shadowmaskMode: 0
    skinWeights: 2
    textureQuality: 1
    globalTextureMipmapLimit: 1
    anisotropicTextures: 1
    antiAliasing: 2
    softParticles: 0
    softVegetation: 0
    realtimeReflectionProbes: 0
    billboardsFaceCameraPosition: 1
    vSyncCount: 0
    lodBias: 1.0
    maximumLODLevel: 0
    streamingMipmapsActive: 0
    particleRaycastBudget: 64
    asyncUploadTimeSlice: 2
    asyncUploadBufferSize: 16
    asyncUploadPersistentBuffer: 1
    resolutionScalingFixedDPIFactor: 1
    customRenderPipeline: {fileID: 11400000, guid: ${ASSET_GUIDS.UrpMedium}, type: 2}
    excludedTargetPlatforms: []
  - serializedVersion: 4
    name: High
    pixelLightCount: 4
    shadows: 2
    shadowResolution: 3
    shadowProjection: 1
    shadowCascades: 4
    shadowDistance: 80
    shadowNearPlaneOffset: 2
    shadowCascade2Split: 0.33333334
    shadowCascade4Split: {x: 0.06666667, y: 0.2, z: 0.46666667}
    shadowmaskMode: 0
    skinWeights: 4
    textureQuality: 0
    globalTextureMipmapLimit: 0
    anisotropicTextures: 2
    antiAliasing: 4
    softParticles: 1
    softVegetation: 1
    realtimeReflectionProbes: 1
    billboardsFaceCameraPosition: 1
    vSyncCount: 0
    lodBias: 1.5
    maximumLODLevel: 0
    streamingMipmapsActive: 0
    particleRaycastBudget: 256
    asyncUploadTimeSlice: 2
    asyncUploadBufferSize: 16
    asyncUploadPersistentBuffer: 1
    resolutionScalingFixedDPIFactor: 1
    customRenderPipeline: {fileID: 11400000, guid: ${ASSET_GUIDS.UrpHigh}, type: 2}
    excludedTargetPlatforms: []
  m_PerPlatformDefaultQuality:
    Android: 1
    Standalone: 2
`,
  },
  {
    path: 'ProjectSettings/ProjectSettings.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Android Player Settings: com.laplace.game, v1.0.0, Landscape-only, API 21 min / latest target, IL2CPP ARM64, Vulkan & OpenGLES3.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!129 &1
PlayerSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 26
  companyName: Laplace Studio
  productName: Laplace
  bundleVersion: 1.0.0
  defaultScreenOrientation: 3
  allowedAutorotateToPortrait: 0
  allowedAutorotateToPortraitUpsideDown: 0
  allowedAutorotateToLandscapeRight: 0
  allowedAutorotateToLandscapeLeft: 1
  useOSAutorotation: 0
  AndroidMinSdkVersion: 21
  AndroidTargetSdkVersion: 0
  AndroidTargetArchitectures: 2
  scriptingBackend:
    Android: 1
  applicationIdentifier:
    Android: com.laplace.game
  m_BuildTargetGraphicsAPIs:
  - m_BuildTarget: Android
    m_APIs: 150000000b000000
    m_Automatic: 0
  activeInputHandler: 2
  colorSpace: 1
  stripEngineCode: 1
  managedStrippingLevel:
    Android: 1
  use32BitDisplayBuffer: 1
  preserveFramebufferAlpha: 0
`,
  },
  {
    path: 'ProjectSettings/TagManager.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Standard Unity tags, sorting layers, and rendering layers.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!78 &1
TagManager:
  serializedVersion: 2
  tags: []
  layers:
  - Default
  - TransparentFX
  - Ignore Raycast
  - 
  - Water
  - UI
  m_SortingLayers:
  - name: Default
    uniqueID: 0
    locked: 0
`,
  },
  {
    path: 'ProjectSettings/InputManager.asset',
    category: 'ProjectSettings',
    language: 'yaml',
    summary: 'Fallback legacy axes configuration paired with Input System Package (activeInputHandler: 2).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!13 &1
InputManager:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_Axes:
  - serializedVersion: 3
    m_Name: Horizontal
    negativeButton: left
    positiveButton: right
    altNegativeButton: a
    altPositiveButton: d
    gravity: 3
    dead: 0.001
    sensitivity: 3
    snap: 1
    invert: 0
    type: 0
    axis: 0
    joyNum: 0
  - serializedVersion: 3
    m_Name: Vertical
    negativeButton: down
    positiveButton: up
    altNegativeButton: s
    altPositiveButton: w
    gravity: 3
    dead: 0.001
    sensitivity: 3
    snap: 1
    invert: 0
    type: 0
    axis: 0
    joyNum: 0
  - serializedVersion: 3
    m_Name: Submit
    positiveButton: return
    altPositiveButton: joystick button 0
    gravity: 1000
    dead: 0.001
    sensitivity: 1000
    snap: 0
    invert: 0
    type: 0
    axis: 0
    joyNum: 0
  - serializedVersion: 3
    m_Name: Cancel
    positiveButton: escape
    altPositiveButton: joystick button 1
    gravity: 1000
    dead: 0.001
    sensitivity: 1000
    snap: 0
    invert: 0
    type: 0
    axis: 0
    joyNum: 0
`,
  },

  // =========================================================================
  // URP & QUALITY ASSETS
  // =========================================================================
  {
    path: 'Assets/Settings/URP/URP_Android_Renderer.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.UrpRenderer,
    summary: 'Mobile-optimized UniversalRendererData configured for Forward rendering without expensive post-processing.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: 95264f06b6a54004f97683e9f44d8f2d, type: 3}
  m_Name: URP_Android_Renderer
  m_EditorClassIdentifier: 
  m_RendererFeatures: []
  m_RendererFeatureMap: []
  m_UseNativeRenderPass: 1
  m_RenderingMode: 0
  m_DepthPrimingMode: 0
  m_CopyDepthMode: 0
  m_AccurateGbufferNormals: 0
  m_DefaultStencilState:
    overrideStencilState: 0
    stencilReference: 0
    stencilCompareFunction: 8
    passOperation: 0
    failOperation: 0
    zFailOperation: 0
  m_IntermediateTextureMode: 0
`,
  },
  {
    path: 'Assets/Settings/URP/URP_Android_Low.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.UrpLow,
    summary: 'Android LOW URP Pipeline Asset: Render Scale 0.70, Shadow Distance 20m, Anti-Aliasing OFF (1x), HDR disabled.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: bf2edee5c58d82540a51f03df9d42094, type: 3}
  m_Name: URP_Android_Low
  m_EditorClassIdentifier: 
  m_RendererDataList:
  - {fileID: 11400000, guid: ${ASSET_GUIDS.UrpRenderer}, type: 2}
  m_DefaultRendererIndex: 0
  m_RequireDepthTexture: 0
  m_RequireOpaqueTexture: 0
  m_OpaqueDownsampling: 2
  m_SupportsTerrainHoles: 0
  m_SupportsHDR: 0
  m_MSAA: 1
  m_RenderScale: 0.7
  m_UpscalingFilter: 0
  m_MainLightRenderingMode: 1
  m_MainLightShadowsSupported: 1
  m_MainLightShadowmapResolution: 512
  m_AdditionalLightsRenderingMode: 0
  m_AdditionalLightsPerObjectLimit: 0
  m_AdditionalLightShadowsSupported: 0
  m_ShadowDistance: 20
  m_ShadowCascadeCount: 1
  m_SoftShadowsSupported: 0
  m_UseSRPBatcher: 1
  m_SupportsDynamicBatching: 1
`,
  },
  {
    path: 'Assets/Settings/URP/URP_Android_Medium.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.UrpMedium,
    summary: 'Android MEDIUM URP Pipeline Asset: Render Scale 0.85, Shadow Distance 45m, 2x MSAA, balanced Android default.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: bf2edee5c58d82540a51f03df9d42094, type: 3}
  m_Name: URP_Android_Medium
  m_EditorClassIdentifier: 
  m_RendererDataList:
  - {fileID: 11400000, guid: ${ASSET_GUIDS.UrpRenderer}, type: 2}
  m_DefaultRendererIndex: 0
  m_RequireDepthTexture: 0
  m_RequireOpaqueTexture: 0
  m_OpaqueDownsampling: 1
  m_SupportsTerrainHoles: 0
  m_SupportsHDR: 0
  m_MSAA: 2
  m_RenderScale: 0.85
  m_UpscalingFilter: 0
  m_MainLightRenderingMode: 1
  m_MainLightShadowsSupported: 1
  m_MainLightShadowmapResolution: 1024
  m_AdditionalLightsRenderingMode: 1
  m_AdditionalLightsPerObjectLimit: 2
  m_AdditionalLightShadowsSupported: 0
  m_ShadowDistance: 45
  m_ShadowCascadeCount: 2
  m_SoftShadowsSupported: 1
  m_UseSRPBatcher: 1
  m_SupportsDynamicBatching: 1
`,
  },
  {
    path: 'Assets/Settings/URP/URP_Android_High.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.UrpHigh,
    summary: 'Android HIGH URP Pipeline Asset: Render Scale 1.00, Shadow Distance 80m, 4x MSAA, Soft Shadows & 2048px Shadow Atlas.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: bf2edee5c58d82540a51f03df9d42094, type: 3}
  m_Name: URP_Android_High
  m_EditorClassIdentifier: 
  m_RendererDataList:
  - {fileID: 11400000, guid: ${ASSET_GUIDS.UrpRenderer}, type: 2}
  m_DefaultRendererIndex: 0
  m_RequireDepthTexture: 1
  m_RequireOpaqueTexture: 0
  m_OpaqueDownsampling: 0
  m_SupportsTerrainHoles: 1
  m_SupportsHDR: 1
  m_MSAA: 4
  m_RenderScale: 1
  m_UpscalingFilter: 0
  m_MainLightRenderingMode: 1
  m_MainLightShadowsSupported: 1
  m_MainLightShadowmapResolution: 2048
  m_AdditionalLightsRenderingMode: 1
  m_AdditionalLightsPerObjectLimit: 4
  m_AdditionalLightShadowsSupported: 1
  m_ShadowDistance: 80
  m_ShadowCascadeCount: 4
  m_SoftShadowsSupported: 1
  m_UseSRPBatcher: 1
  m_SupportsDynamicBatching: 0
`,
  },
  {
    path: 'Assets/Settings/Quality/QualityProfile_Low.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.QualityProfileLow,
    summary: 'QualityProfileData ScriptableObject asset for Low preset.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.QualityProfileData}, type: 3}
  m_Name: QualityProfile_Low
  m_EditorClassIdentifier: 
  preset: 0
  unityQualityLevelIndex: 0
  renderScale: 0.7
  shadowDistance: 20
  msaaSampleCount: 1
  textureMipmapLimit: 2
  shadowQuality: 1
  enablePostProcessingEffects: 0
`,
  },
  {
    path: 'Assets/Settings/Quality/QualityProfile_Medium.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.QualityProfileMedium,
    summary: 'QualityProfileData ScriptableObject asset for Medium preset.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.QualityProfileData}, type: 3}
  m_Name: QualityProfile_Medium
  m_EditorClassIdentifier: 
  preset: 1
  unityQualityLevelIndex: 1
  renderScale: 0.85
  shadowDistance: 45
  msaaSampleCount: 2
  textureMipmapLimit: 1
  shadowQuality: 2
  enablePostProcessingEffects: 0
`,
  },
  {
    path: 'Assets/Settings/Quality/QualityProfile_High.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: ASSET_GUIDS.QualityProfileHigh,
    summary: 'QualityProfileData ScriptableObject asset for High preset.',
    content: `%YAML 1.1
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
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.QualityProfileData}, type: 3}
  m_Name: QualityProfile_High
  m_EditorClassIdentifier: 
  preset: 2
  unityQualityLevelIndex: 2
  renderScale: 1
  shadowDistance: 80
  msaaSampleCount: 4
  textureMipmapLimit: 0
  shadowQuality: 2
  enablePostProcessingEffects: 1
`,
  },
  {
    path: 'Assets/Settings/Quality/AndroidInputActions.inputactions',
    category: 'URP & Quality',
    language: 'json',
    guid: ASSET_GUIDS.InputActions,
    summary: 'Unity Input System action map configured for Android Touch, Pointer, and UI Navigation.',
    content: `{
    "name": "AndroidInputActions",
    "maps": [
        {
            "name": "UI",
            "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b101",
            "actions": [
                {
                    "name": "Navigate",
                    "type": "PassThrough",
                    "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b102",
                    "expectedControlType": "Vector2",
                    "processors": "",
                    "interactions": ""
                },
                {
                    "name": "Submit",
                    "type": "Button",
                    "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b103",
                    "expectedControlType": "Button",
                    "processors": "",
                    "interactions": ""
                },
                {
                    "name": "Cancel",
                    "type": "Button",
                    "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b104",
                    "expectedControlType": "Button",
                    "processors": "",
                    "interactions": ""
                },
                {
                    "name": "Point",
                    "type": "PassThrough",
                    "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b105",
                    "expectedControlType": "Vector2",
                    "processors": "",
                    "interactions": ""
                },
                {
                    "name": "Click",
                    "type": "PassThrough",
                    "id": "e4f8b9b2-6f4a-4984-a312-901a0a24b106",
                    "expectedControlType": "Button",
                    "processors": "",
                    "interactions": ""
                }
            ],
            "bindings": [
                {
                    "name": "",
                    "id": "f1000001-0000-0000-0000-000000000001",
                    "path": "<Touchscreen>/touch*/position",
                    "interactions": "",
                    "processors": "",
                    "groups": "Touch",
                    "action": "Point",
                    "isComposite": false,
                    "isPartOfComposite": false
                },
                {
                    "name": "",
                    "id": "f1000001-0000-0000-0000-000000000002",
                    "path": "<Touchscreen>/touch*/press",
                    "interactions": "",
                    "processors": "",
                    "groups": "Touch",
                    "action": "Click",
                    "isComposite": false,
                    "isPartOfComposite": false
                },
                {
                    "name": "",
                    "id": "f1000001-0000-0000-0000-000000000003",
                    "path": "<Pointer>/position",
                    "interactions": "",
                    "processors": "",
                    "groups": "Keyboard&Mouse",
                    "action": "Point",
                    "isComposite": false,
                    "isPartOfComposite": false
                },
                {
                    "name": "",
                    "id": "f1000001-0000-0000-0000-000000000004",
                    "path": "<Pointer>/press",
                    "interactions": "",
                    "processors": "",
                    "groups": "Keyboard&Mouse",
                    "action": "Click",
                    "isComposite": false,
                    "isPartOfComposite": false
                }
            ]
        }
    ],
    "controlSchemes": [
        {
            "name": "Touch",
            "bindingGroup": "Touch",
            "devices": [
                {
                    "devicePath": "<Touchscreen>",
                    "isOptional": false,
                    "isOR": false
                }
            ]
        }
    ]
}
`,
  },

  // =========================================================================
  // SCENES
  // =========================================================================
  {
    path: 'Assets/Scenes/Boot/BootScene.unity',
    category: 'Unity Scene',
    language: 'yaml',
    guid: ASSET_GUIDS.BootScene,
    summary: 'Initial launch scene (Build Index 0) containing Main Camera, GameBootstrap, GraphicsManager, and SceneController.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!29 &1
OcclusionCullingSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_OcclusionBakeSettings:
    smallestOccluder: 5
    smallestHole: 0.25
    backfaceThreshold: 100
  m_SceneGUID: ${ASSET_GUIDS.BootScene}
  m_OcclusionCullingData: {fileID: 0}
--- !u!104 &2
RenderSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 9
  m_Fog: 0
  m_AmbientMode: 3
  m_AmbientSkyColor: {r: 0.08, g: 0.1, b: 0.14, a: 1}
  m_DefaultReflectionMode: 0
--- !u!157 &3
LightmapSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 12
--- !u!196 &4
NavMeshSettings:
  serializedVersion: 2
  m_ObjectHideFlags: 0
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_CorrespondingSourceObject: {fileID: 0}
  m_PrefabInstance: {fileID: 0}
  m_PrefabAsset: {fileID: 0}
  serializedVersion: 6
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  m_Layer: 0
  m_Name: Main Camera
  m_TagString: MainCamera
  m_IsActive: 1
--- !u!4 &100002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 1, z: -10}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!20 &100003
Camera:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_ClearFlags: 2
  m_BackGroundColor: {r: 0.043, g: 0.067, b: 0.125, a: 1}
  orthographic: 0
  field of view: 60
  near clip plane: 0.3
  far clip plane: 1000
--- !u!81 &100004
AudioListener:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
--- !u!114 &100005
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: a79441f348de89743a2939f4d699eac1, type: 3}
  m_RenderPostProcessing: 0
--- !u!1 &200001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  m_Layer: 0
  m_Name: GraphicsManager
  m_IsActive: 1
--- !u!4 &200002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!114 &200003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.GraphicsManager}, type: 3}
  lowProfile: {fileID: 11400000, guid: ${ASSET_GUIDS.QualityProfileLow}, type: 2}
  mediumProfile: {fileID: 11400000, guid: ${ASSET_GUIDS.QualityProfileMedium}, type: 2}
  highProfile: {fileID: 11400000, guid: ${ASSET_GUIDS.QualityProfileHigh}, type: 2}
--- !u!1 &300001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 300002}
  - component: {fileID: 300003}
  m_Layer: 0
  m_Name: SceneController
  m_IsActive: 1
--- !u!4 &300002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!114 &300003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.SceneController}, type: 3}
--- !u!1 &400001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400002}
  - component: {fileID: 400003}
  m_Layer: 0
  m_Name: GameBootstrap
  m_IsActive: 1
--- !u!4 &400002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!114 &400003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.GameBootstrap}, type: 3}
  minimumBootDelaySeconds: 0.25
  targetFrameRate: 60
  graphicsManagerPrefab: {fileID: 200003}
  sceneControllerPrefab: {fileID: 300003}
`,
  },
  {
    path: 'Assets/Scenes/Loading/LoadingScene.unity',
    category: 'Unity Scene',
    language: 'yaml',
    guid: ASSET_GUIDS.LoadingScene,
    summary: 'Asynchronous transition scene (Build Index 1) with responsive 1920x1080 CanvasScaler, CanvasGroup fade, logo placeholder, Slider progress bar, percentage text, and spinner.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!29 &1
OcclusionCullingSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_SceneGUID: ${ASSET_GUIDS.LoadingScene}
--- !u!104 &2
RenderSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 9
  m_AmbientMode: 3
--- !u!157 &3
LightmapSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 12
--- !u!196 &4
NavMeshSettings:
  serializedVersion: 2
  m_ObjectHideFlags: 0
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  m_Layer: 0
  m_Name: Main Camera
  m_TagString: MainCamera
  m_IsActive: 1
--- !u!4 &100002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: -10}
  m_LocalScale: {x: 1, y: 1, z: 1}
--- !u!20 &100003
Camera:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_ClearFlags: 2
  m_BackGroundColor: {r: 0.043, g: 0.067, b: 0.125, a: 1}
--- !u!114 &100004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: a79441f348de89743a2939f4d699eac1, type: 3}
  m_RenderPostProcessing: 0
--- !u!1 &200001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  - component: {fileID: 200004}
  - component: {fileID: 200005}
  - component: {fileID: 200006}
  m_Layer: 5
  m_Name: LoadingCanvas
  m_IsActive: 1
--- !u!224 &200002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Children:
  - {fileID: 210002}
  - {fileID: 220002}
  - {fileID: 230002}
  - {fileID: 240002}
  - {fileID: 250002}
  - {fileID: 260002}
  m_AnchorMin: {x: 0, y: 0}
  m_AnchorMax: {x: 0, y: 0}
  m_Pivot: {x: 0, y: 0}
--- !u!223 &200003
Canvas:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_RenderMode: 0
  m_SortingOrder: 10
--- !u!114 &200004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 0cd44c1031e13a943bb63640046fad76, type: 3}
  m_UiScaleMode: 1
  m_ReferenceResolution: {x: 1920, y: 1080}
  m_ScreenMatchMode: 0
  m_MatchWidthOrHeight: 0.5
--- !u!114 &200005
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: dc42784cf147c0c48a680349fa168899, type: 3}
--- !u!225 &200006
CanvasGroup:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Alpha: 0
  m_Interactable: 0
  m_BlocksRaycasts: 1
--- !u!1 &210001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 210002}
  - component: {fileID: 210003}
  - component: {fileID: 210004}
  m_Layer: 5
  m_Name: Background
  m_IsActive: 1
--- !u!224 &210002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0, y: 0}
  m_AnchorMax: {x: 1, y: 1}
  m_SizeDelta: {x: 0, y: 0}
--- !u!222 &210003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
--- !u!114 &210004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
  m_Color: {r: 0.043, g: 0.067, b: 0.125, a: 1}
--- !u!1 &220001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 220002}
  - component: {fileID: 220003}
  - component: {fileID: 220004}
  m_Layer: 5
  m_Name: LogoPlaceholder
  m_IsActive: 1
--- !u!224 &220002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0.5, y: 0.5}
  m_AnchorMax: {x: 0.5, y: 0.5}
  m_AnchoredPosition: {x: 0, y: 110}
  m_SizeDelta: {x: 240, y: 96}
--- !u!222 &220003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
--- !u!114 &220004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
  m_Color: {r: 0.114, g: 0.306, b: 0.847, a: 1}
--- !u!1 &230001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 230002}
  - component: {fileID: 230003}
  m_Layer: 5
  m_Name: ProgressBar
  m_IsActive: 1
--- !u!224 &230002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 230001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0.5, y: 0.5}
  m_AnchorMax: {x: 0.5, y: 0.5}
  m_AnchoredPosition: {x: 0, y: -60}
  m_SizeDelta: {x: 820, y: 20}
--- !u!114 &230003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 230001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 67db9e8f0e2ae9c40bc1e2b64352a6b4, type: 3}
  m_Interactable: 0
  m_MinValue: 0
  m_MaxValue: 1
  m_Value: 0
--- !u!1 &240001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 240002}
  - component: {fileID: 240003}
  - component: {fileID: 240004}
  m_Layer: 5
  m_Name: PercentageText
  m_IsActive: 1
--- !u!224 &240002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0.5, y: 0.5}
  m_AnchorMax: {x: 0.5, y: 0.5}
  m_AnchoredPosition: {x: 340, y: -108}
  m_SizeDelta: {x: 140, y: 40}
--- !u!222 &240003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
--- !u!114 &240004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 5f7201a12d95ffc409449d95f23cf332, type: 3}
  m_Text: 0%
  m_FontData:
    m_FontSize: 28
    m_Alignment: 5
  m_Color: {r: 0.94, g: 0.96, b: 0.99, a: 1}
--- !u!1 &250001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 250002}
  - component: {fileID: 250003}
  - component: {fileID: 250004}
  m_Layer: 5
  m_Name: LoadingStatusText
  m_IsActive: 1
--- !u!224 &250002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0.5, y: 0.5}
  m_AnchorMax: {x: 0.5, y: 0.5}
  m_AnchoredPosition: {x: -80, y: -108}
  m_SizeDelta: {x: 660, y: 40}
--- !u!222 &250003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
--- !u!114 &250004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 5f7201a12d95ffc409449d95f23cf332, type: 3}
  m_Text: Memuat...
  m_FontData:
    m_FontSize: 24
    m_Alignment: 3
  m_Color: {r: 0.58, g: 0.64, b: 0.72, a: 1}
--- !u!1 &260001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 260002}
  - component: {fileID: 260003}
  - component: {fileID: 260004}
  m_Layer: 5
  m_Name: LoadingSpinner
  m_IsActive: 1
--- !u!224 &260002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
  m_Father: {fileID: 200002}
  m_AnchorMin: {x: 0.5, y: 0.5}
  m_AnchorMax: {x: 0.5, y: 0.5}
  m_AnchoredPosition: {x: 0, y: 12}
  m_SizeDelta: {x: 42, y: 42}
--- !u!222 &260003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
--- !u!114 &260004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
  m_Color: {r: 0.23, g: 0.51, b: 0.96, a: 1}
--- !u!1 &300001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 300002}
  - component: {fileID: 300003}
  - component: {fileID: 300004}
  - component: {fileID: 300005}
  m_Layer: 0
  m_Name: LoadingSystem
  m_IsActive: 1
--- !u!4 &300002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
--- !u!114 &300003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.LoadingProgress}, type: 3}
--- !u!114 &300004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.LoadingScreenUI}, type: 3}
  rootCanvasGroup: {fileID: 200006}
  fadeDuration: 0.35
  backgroundImage: {fileID: 210004}
  logoPlaceholderImage: {fileID: 220004}
  progressBar: {fileID: 230003}
  percentageText: {fileID: 240004}
  loadingStatusText: {fileID: 250004}
  loadingSpinner: {fileID: 260002}
  spinnerDegreesPerSecond: 220
  loadingProgress: {fileID: 300003}
--- !u!114 &300005
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.SceneLoader}, type: 3}
  loadingScreenUI: {fileID: 300004}
  loadingProgress: {fileID: 300003}
  minimumLoadingDuration: 0.9
  progressFillSpeed: 1.6
--- !u!1 &400001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400002}
  - component: {fileID: 400003}
  - component: {fileID: 400004}
  m_Layer: 0
  m_Name: EventSystem
  m_IsActive: 1
--- !u!4 &400002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
--- !u!114 &400003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 76c392e42b5098c458856cdf6ecaaaa1, type: 3}
--- !u!114 &400004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 01614664b831546d2ae94a42149d80ac, type: 3}
  m_ActionsAsset: {fileID: -944628639613478452, guid: ${ASSET_GUIDS.InputActions}, type: 3}
`,
  },
  {
    path: 'Assets/Scenes/MainMenu/MainMenuScene.unity',
    category: 'Unity Scene',
    language: 'yaml',
    guid: ASSET_GUIDS.MainMenuScene,
    summary: 'Target destination scene (Build Index 2) featuring responsive Landscape UI and Graphics Quality Preset selector (Low / Medium / High).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!29 &1
OcclusionCullingSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_SceneGUID: ${ASSET_GUIDS.MainMenuScene}
--- !u!104 &2
RenderSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 9
  m_AmbientMode: 3
--- !u!157 &3
LightmapSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 12
--- !u!196 &4
NavMeshSettings:
  serializedVersion: 2
  m_ObjectHideFlags: 0
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  m_Layer: 0
  m_Name: Main Camera
  m_TagString: MainCamera
  m_IsActive: 1
--- !u!4 &100002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 1.5, z: -8}
--- !u!20 &100003
Camera:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_ClearFlags: 2
  m_BackGroundColor: {r: 0.059, g: 0.09, b: 0.165, a: 1}
--- !u!81 &100004
AudioListener:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
--- !u!114 &100005
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: a79441f348de89743a2939f4d699eac1, type: 3}
  m_RenderPostProcessing: 0
--- !u!1 &150001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 150002}
  - component: {fileID: 150003}
  - component: {fileID: 150004}
  m_Layer: 0
  m_Name: Directional Light
  m_IsActive: 1
--- !u!4 &150002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 150001}
  m_LocalRotation: {x: 0.408, y: -0.234, z: 0.109, w: 0.875}
  m_LocalPosition: {x: 0, y: 5, z: 0}
--- !u!108 &150003
Light:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 150001}
  m_Enabled: 1
  m_Type: 1
  m_Color: {r: 1, g: 0.96, b: 0.9, a: 1}
  m_Intensity: 1.1
  m_Shadows:
    m_Type: 2
--- !u!114 &150004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 150001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 474bcb49853aa07438625e644c072ee6, type: 3}
--- !u!1 &200001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  - component: {fileID: 200004}
  - component: {fileID: 200005}
  m_Layer: 5
  m_Name: MainMenuCanvas
  m_IsActive: 1
--- !u!224 &200002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Children:
  - {fileID: 210002}
  - {fileID: 220002}
  - {fileID: 230002}
  - {fileID: 240002}
  - {fileID: 250002}
  - {fileID: 260002}
  m_AnchorMin: {x: 0, y: 0}
  m_AnchorMax: {x: 0, y: 0}
  m_Pivot: {x: 0, y: 0}
--- !u!223 &200003
Canvas:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_RenderMode: 0
--- !u!114 &200004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 0cd44c1031e13a943bb63640046fad76, type: 3}
  m_UiScaleMode: 1
  m_ReferenceResolution: {x: 1920, y: 1080}
  m_ScreenMatchMode: 0
  m_MatchWidthOrHeight: 0.5
--- !u!114 &200005
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 200001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: dc42784cf147c0c48a680349fa168899, type: 3}
--- !u!1 &210001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 210002}
  - component: {fileID: 210003}
  - component: {fileID: 210004}
  m_Layer: 5
  m_Name: LowButton
  m_IsActive: 1
--- !u!224 &210002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: -240, y: -40}
  m_SizeDelta: {x: 200, y: 72}
--- !u!114 &210003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
--- !u!114 &210004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 210001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 4e29b1a8efbd4b44bb3f3716e73f07ff, type: 3}
  m_TargetGraphic: {fileID: 210003}
--- !u!1 &220001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 220002}
  - component: {fileID: 220003}
  - component: {fileID: 220004}
  m_Layer: 5
  m_Name: MediumButton
  m_IsActive: 1
--- !u!224 &220002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: 0, y: -40}
  m_SizeDelta: {x: 200, y: 72}
--- !u!114 &220003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
--- !u!114 &220004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 220001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 4e29b1a8efbd4b44bb3f3716e73f07ff, type: 3}
  m_TargetGraphic: {fileID: 220003}
--- !u!1 &230001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 230002}
  - component: {fileID: 230003}
  - component: {fileID: 230004}
  m_Layer: 5
  m_Name: HighButton
  m_IsActive: 1
--- !u!224 &230002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 230001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: 240, y: -40}
  m_SizeDelta: {x: 200, y: 72}
--- !u!114 &230003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 230001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: fe87c0e1cc204ed48ad3b37840f39efc, type: 3}
--- !u!114 &230004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 230001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 4e29b1a8efbd4b44bb3f3716e73f07ff, type: 3}
  m_TargetGraphic: {fileID: 230003}
--- !u!1 &240001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 240002}
  - component: {fileID: 240003}
  - component: {fileID: 240004}
  m_Layer: 5
  m_Name: ActivePresetText
  m_IsActive: 1
--- !u!224 &240002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: 0, y: 80}
  m_SizeDelta: {x: 720, y: 48}
--- !u!222 &240003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
--- !u!114 &240004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 240001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 5f7201a12d95ffc409449d95f23cf332, type: 3}
  m_Text: 'Grafis Aktif: MEDIUM'
  m_FontData:
    m_FontSize: 32
    m_Alignment: 4
--- !u!1 &250001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 250002}
  - component: {fileID: 250003}
  - component: {fileID: 250004}
  m_Layer: 5
  m_Name: PresetDetailsText
  m_IsActive: 1
--- !u!224 &250002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: 0, y: -140}
  m_SizeDelta: {x: 1100, y: 48}
--- !u!222 &250003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
--- !u!114 &250004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 250001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 5f7201a12d95ffc409449d95f23cf332, type: 3}
  m_Text: 'Render Scale: 0.85 | Shadow: 45m | AA: 2x MSAA'
  m_FontData:
    m_FontSize: 22
    m_Alignment: 4
--- !u!1 &260001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 260002}
  - component: {fileID: 260003}
  - component: {fileID: 260004}
  m_Layer: 5
  m_Name: HeaderTitle
  m_IsActive: 1
--- !u!224 &260002
RectTransform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
  m_Father: {fileID: 200002}
  m_AnchoredPosition: {x: 0, y: 210}
  m_SizeDelta: {x: 900, y: 64}
--- !u!222 &260003
CanvasRenderer:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
--- !u!114 &260004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 260001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 5f7201a12d95ffc409449d95f23cf332, type: 3}
  m_Text: LAPLACE — MAIN MENU (STAGE 1)
  m_FontData:
    m_FontSize: 40
    m_Alignment: 4
--- !u!1 &300001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 300002}
  - component: {fileID: 300003}
  m_Layer: 0
  m_Name: QualityController
  m_IsActive: 1
--- !u!4 &300002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
--- !u!114 &300003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 300001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${SCRIPT_GUIDS.QualitySettingsController}, type: 3}
  lowButton: {fileID: 210004}
  mediumButton: {fileID: 220004}
  highButton: {fileID: 230004}
  activePresetText: {fileID: 240004}
  presetDetailsText: {fileID: 250004}
--- !u!1 &400001
GameObject:
  m_ObjectHideFlags: 0
  m_Component:
  - component: {fileID: 400002}
  - component: {fileID: 400003}
  - component: {fileID: 400004}
  m_Layer: 0
  m_Name: EventSystem
  m_IsActive: 1
--- !u!4 &400002
Transform:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
--- !u!114 &400003
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 76c392e42b5098c458856cdf6ecaaaa1, type: 3}
--- !u!114 &400004
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_GameObject: {fileID: 400001}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: 01614664b831546d2ae94a42149d80ac, type: 3}
  m_ActionsAsset: {fileID: -944628639613478452, guid: ${ASSET_GUIDS.InputActions}, type: 3}
`,
  },

  // =========================================================================
  // GITHUB REPOSITORY FILES
  // =========================================================================
  {
    path: '.gitignore',
    category: 'GitHub & Docs',
    language: 'text',
    summary: 'Standard Unity .gitignore excluding Library, Temp, Obj, Logs, Build, and IDE artifacts while keeping Assets, Packages, and ProjectSettings.',
    content: `# This .gitignore file should be placed at the root of your Unity project directory
#
# Get latest from https://github.com/github/gitignore/blob/main/Unity.gitignore

/[Ll]ibrary/
/[Tt]emp/
/[Oo]bj/
/[Bb]uild/
/[Bb]uilds/
/[Ll]ogs/
/[Uu]ser[Ss]ettings/

# MemoryCaptures can get excessive in size.
/[Mm]emoryCaptures/

# Recordings can get excessive in size
/[Rr]ecordings/

# Uncomment this line if you wish to ignore the asset store tools plugin
# /[Aa]ssets/AssetStoreTools*

# Autogenerated Jetbrains Rider plugin
/[Aa]ssets/Plugins/Editor/JetBrains*

# Visual Studio cache directory
.vs/

# Gradle cache directory
.gradle/

# Autogenerated VS/MD/Consulo solution and project files
ExportedObj/
.consulo/
*.csproj
*.unityproj
*.sln
*.suo
*.tmp
*.user
*.userprefs
*.pidb
*.booproj
*.svd
*.pdb
*.mdb
*.opendb
*.VC.db

# Unity3D generated meta files
*.pidb.meta
*.pdb.meta
*.mdb.meta

# Unity3D generated file on crash reports
sysinfo.txt

# Builds
*.apk
*.aab
*.unitypackage
*.app

# Crashlytics generated file
crashlytics-build.properties

# Packed Addressables
/[Aa]ssets/[Aa]ddressable[Aa]ssets[Dd]ata/*/*.bin*

# Temporary auto-generated Android Assets
/[Aa]ssets/[Ss]treamingAssets/aa.meta
/[Aa]ssets/[Ss]treamingAssets/aa/*

# OS files
.DS_Store
Thumbs.db

# Firebase credentials (never commit private project configs or service accounts)
Assets/google-services.json
Assets/google-services.json.meta
Assets/GoogleService-Info.plist
Assets/GoogleService-Info.plist.meta
Assets/StreamingAssets/google-services-desktop.json
Firebase/functions/node_modules/
firebase-debug.log

# Multiplayer UGS & Dedicated Server secrets (never commit keys or tokens)
Assets/Multiplayer/Data/UgsServiceConfig.local.json
Assets/Multiplayer/Data/UgsServiceConfig.local.json.meta
DedicatedServerKeys/
*.key
*.pem
`,
  },
  {
    path: 'README.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Complete setup, installation, Android build, URP quality, and GitHub workflow documentation.',
    content: `# Laplace — Unity Android Project (Tahap 1: Project Setup)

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
| **Package Name** | \`com.laplace.game\` |
| **Version** | \`1.0.0\` |

---

## 2. Struktur Folder Project

\`\`\`text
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
\`\`\`

---

## 3. Cara Instalasi & Membuka Project di Unity

1. **Instalasi Prasyarat**
   - Unduh dan pasang **Unity Hub**.
   - Pasang **Unity Editor 2022.3.40f1 (LTS)** beserta modul **Android Build Support** (termasuk **Android SDK & NDK Tools** serta **OpenJDK**).
2. **Clone Repository**
   \`\`\`bash
   git clone https://github.com/<username>/laplace-unity-android.git
   cd laplace-unity-android
   \`\`\`
3. **Buka di Unity Hub**
   - Klik **Add > Add project from disk**.
   - Pilih folder root repository ini (yang berisi \`Assets/\`, \`Packages/\`, dan \`ProjectSettings/\`).
   - Unity akan mengunduh paket dari \`Packages/manifest.json\` secara otomatis dan mengimpor aset.
4. **Verifikasi Build Settings**
   - Buka **File > Build Settings** dan pastikan platform aktif adalah **Android**.
   - Pastikan urutan scene:
     1. \`Assets/Scenes/Boot/BootScene.unity\` (Index 0)
     2. \`Assets/Scenes/Loading/LoadingScene.unity\` (Index 1)
     3. \`Assets/Scenes/MainMenu/MainMenuScene.unity\` (Index 2)

---

## 4. Sistem Inti Tahap 1

### A. Scene Management Flow
\`BootScene\` (\`GameBootstrap.cs\`) -> \`LoadingScene\` (\`SceneLoader.cs\`) -> \`MainMenuScene\`.
- Menggunakan \`SceneManager.LoadSceneAsync\` dengan \`allowSceneActivation = false\` hingga progres mencapai 100% dan transisi fade-out selesai.
- Dilengkapi guard \`IsTransitioning\` pada \`SceneController.cs\` untuk mencegah pemuatan scene ganda.

### B. Android Graphics Quality Presets (URP)
Diatur melalui \`GraphicsManager.cs\` dan disimpan otomatis di \`PlayerPrefs\`:

| Preset | Render Scale | Shadow Distance | Anti-Aliasing | Texture Quality | Effects |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **LOW** | \`0.70\` | \`20 m\` | \`OFF\` | Rendah (Mipmap 2) | Minimal |
| **MEDIUM** | \`0.85\` | \`45 m\` | \`2x MSAA\` | Sedang (Mipmap 1) | Sedang |
| **HIGH** | \`1.00\` | \`80 m\` | \`4x MSAA\` | Tinggi (Mipmap 0) | Tinggi |

---

## 5. Tahap 2 — Login & Account System

Lihat dokumentasi lengkap pada:
- [\`FirebaseSetup.md\`](./FirebaseSetup.md) — Cara membuat Firebase Project, mengaktifkan Auth, Firestore, Storage, dan menempatkan \`google-services.json\`.
- [\`AccountSystemDocumentation.md\`](./AccountSystemDocumentation.md) — Arsitektur \`AuthManager\`, \`ProfileManager\`, \`AccountLevelManager\`, skema Firestore \`users/{uid}\`, dan Security Rules.

---

## 6. Tahap 3 — Main Menu & Lobby 3D

Arsitektur Battle Royale Lobby 3D menggunakan URP Android Landscape (\`Lobby3DScene.unity\` — Build Index 3):
- [\`LobbySystemDocumentation.md\`](./LobbySystemDocumentation.md) — Arsitektur Lobby 3D, Camera anti-clipping, Environment Animation, dan optimasi Android.
- [\`MainMenuDocumentation.md\`](./MainMenuDocumentation.md) — Dokumentasi 7 menu utama (\`PLAY\`, \`CHARACTER\`, \`INVENTORY\`, \`SHOP\`, \`SETTINGS\`, \`FRIENDS\`, \`PARTY\`) dan \`SafeAreaHandler\`.
- [\`CharacterSetupGuide.md\`](./CharacterSetupGuide.md) — Panduan mengganti prefab placeholder karakter 3D dengan model Humanoid FBX/GLTF dan mengisi klip Animator per kelas.
- [\`LobbySceneSetup.md\`](./LobbySceneSetup.md) — Konfigurasi scene \`Lobby3DScene.unity\` dan integrasi dari Login Tahap 2.

---

## 7. Tahap 4 — Character System (Action RPG 3D)

Sistem RPG Character System modular terintegrasi ke Lobby 3D & Akun Backend (\`Assets/Scripts/CharacterSystem/\` & \`Assets/Characters/Data/\`):
- [\`CharacterSystemDocumentation.md\`](./CharacterSystemDocumentation.md) — Arsitektur ScriptableObject, CharacterManager, sinkronisasi backend, dan integrasi Lobby 3D.
- [\`CharacterClassDocumentation.md\`](./CharacterClassDocumentation.md) — Detail kelas **Warrior**, **Mage**, **Archer**, dan **Rogue**.
- [\`CharacterStatsDocumentation.md\`](./CharacterStatsDocumentation.md) — Kalkulasi stats dinamis, Buff/Debuff, Health/Mana/Stamina, dan kurva EXP Level 1–60.
- [\`CharacterSkillDocumentation.md\`](./CharacterSkillDocumentation.md) — SkillManager, Cooldown, Object-Pooled VFX, dan Ultimate System.

---

## 8. Tahap 5 — World & Dungeon System (3D Fantasy Dungeon)

Sistem eksplorasi Dungeon 3D modular terintegrasi ke karakter Tahap 4 & Cloud Firestore (\`Assets/Scenes/Dungeon/DungeonScene.unity\` — Build Index 4):
- [\`WorldSystemDocumentation.md\`](./WorldSystemDocumentation.md) — Arsitektur \`WorldManager\`, \`DungeonManager\`, 27 script C# modular, dan struktur folder \`Assets/World/\`.
- [\`DungeonSetupGuide.md\`](./DungeonSetupGuide.md) — Panduan merakit Room & Corridor prefab serta konfigurasi Build Index 4.
- [\`RoomSystemDocumentation.md\`](./RoomSystemDocumentation.md) — Detail 8 tipe ruangan, 6 bentuk lorong, 7 jenis pintu, dan ruangan rahasia.
- [\`TrapSystemDocumentation.md\`](./TrapSystemDocumentation.md) — Mekanisme 7 jenis jebakan dan integrasi damage ke \`HealthSystem\`.
- [\`MiniMapDocumentation.md\`](./MiniMapDocumentation.md) — MiniMap dinamis, Fog of War, Expand Map, dan rotasi kompas.
- [\`EnvironmentSetupGuide.md\`](./EnvironmentSetupGuide.md) — 10 material URP GPU-instanced, Lighting, Torch flicker, dan Exponential Fog Android.

---

## 9. Tahap 6 — Combat System (Action RPG 3D)

Sistem pertarungan real-time Action RPG 3D terintegrasi ke Character System Tahap 4, Dungeon Tahap 5, dan kontrol touchscreen Android Landscape (\`Assets/Scripts/CombatSystem/\` & \`Assets/Combat/\`):
- [\`CombatSystemDocumentation.md\`](./CombatSystemDocumentation.md) — Arsitektur Combat System, \`CombatStateManager\`, dan integrasi Tahap 4 & 5.
- [\`AttackSystemGuide.md\`](./AttackSystemGuide.md) — Basic Attack, Heavy Attack charging, 3-step Combo per kelas, Dodge i-frames, dan Block Guard Break.
- [\`SkillCombatGuide.md\`](./SkillCombatGuide.md) — Integrasi Skill 1–3, Ultimate per kelas, dan Object Pooling.
- [\`DamageCalculationGuide.md\`](./DamageCalculationGuide.md) — Pipeline \`DamageCalculator\`, \`CriticalHitSystem\`, deduplikasi hit, dan validasi server.
- [\`AndroidCombatControls.md\`](./AndroidCombatControls.md) — Layout Virtual Joystick & tombol multi-touch Android Landscape.
- [\`AnimatorSetupGuide.md\`](./AnimatorSetupGuide.md) — Konfigurasi \`CombatPlayerAnimator\`, Animation Events, dan urutan setup Inspector.

---

## 10. Tahap 7 — Monster & Boss AI System (Action RPG 3D)

Sistem AI Monster, Elite, Mini Boss, dan Final Boss real-time terintegrasi ke Character System Tahap 4, Dungeon Tahap 5, dan Combat System Tahap 6 (\`Assets/Scripts/MonsterSystem/\` & \`Assets/Monsters/\`):
- [\`MonsterSystemDocumentation.md\`](./MonsterSystemDocumentation.md) — Arsitektur State Machine AI, optimasi Android, dan integrasi Tahap 4–6.
- [\`MonsterAISetupGuide.md\`](./MonsterAISetupGuide.md) — Setup \`MonsterSpawnManager\`, Spawn Point, dan Waypoint Patrol.
- [\`BossSystemDocumentation.md\`](./BossSystemDocumentation.md) — Multi-phase Mini Boss & Final Boss, invulnerability transisi, Enrage, dan Boss Gate Lock.
- [\`MonsterLootDocumentation.md\`](./MonsterLootDocumentation.md) — Tabel Loot Rarity (Common–Legendary), Gold/EXP drop, dan kesiapan server validation.
- [\`NavMeshSetupGuide.md\`](./NavMeshSetupGuide.md) — Konfigurasi NavMesh Android Dungeon Room & Corridor.
- [\`MonsterAnimationGuide.md\`](./MonsterAnimationGuide.md) — Parameter Animator Controller dan Animation Event hit timing.

---

## 11. Tahap 8 — Online Multiplayer System (NGO + UGS)

Sistem Multiplayer Online Client-Server & Server-Authoritative terintegrasi dengan Account (Tahap 2), Character (Tahap 4), Combat (Tahap 6), dan Monster/Boss AI (Tahap 7):
- [\`MultiplayerSystemDocumentation.md\`](./MultiplayerSystemDocumentation.md) — Arsitektur NGO, Unity Transport, UGS Lobby/Relay, dan Dedicated Server.
- [\`UGSSetupGuide.md\`](./UGSSetupGuide.md) — Pemasangan paket UPM dan langkah konfigurasi Unity Dashboard.
- [\`RelayAndServerGuide.md\`](./RelayAndServerGuide.md) — Konfigurasi DTLS Relay & Linux Headless Dedicated Server.
- [\`NetworkConfigGuide.md\`](./NetworkConfigGuide.md) — Optimasi tick rate, bandwidth Android, interpolasi, dan rate limiter.
- [\`MultiplayerSecurityGuide.md\`](./MultiplayerSecurityGuide.md) — Server-authoritative damage, anti-speedhack, dan keamanan kredensial.
- [\`MultiplayerTestingGuide.md\`](./MultiplayerTestingGuide.md) — Panduan pengujian 15 skenario dua client.

---

## 12. Tahap 9 — RPG Inventory & Equipment System

Sistem Inventory, Equipment, Upgrade Forge, Cosmetic Skins, dan Server-Authoritative Loot terintegrasi penuh dengan Tahap 1–8 (\`Assets/Scripts/Inventory/\` & \`Assets/Inventory/\`):
- [\`InventorySystemDocumentation.md\`](./InventorySystemDocumentation.md) — Arsitektur 31 script C#, 10 kategori item, dan integrasi lintas tahap.
- [\`EquipmentSetupGuide.md\`](./EquipmentSetupGuide.md) — Panduan pemasangan Prefab & socket tulang 3D di Unity Inspector.
- [\`LootConfigurationGuide.md\`](./LootConfigurationGuide.md) — Konfigurasi Rarity (Common–Mythic), LootTable Boss/Chest, dan mode distribusi Party.
- [\`InventoryDatabaseGuide.md\`](./InventoryDatabaseGuide.md) — Skema Cloud Firestore, Security Rules, dan Cloud Functions atomik.
- [\`InventoryMultiplayerGuide.md\`](./InventoryMultiplayerGuide.md) — Sinkronisasi NGO Delta Sync, validasi server, dan anti-duplikasi.
- [\`InventoryTestingGuide.md\`](./InventoryTestingGuide.md) — 19 test cases verifikasi lengkap sebelum rilis Android.

---

## 13. Tahap 10 — RPG Economy & Currency System

Sistem Ekonomi, Dual Currency (**Gold** & **Diamond**), 6 Jenis **NPC Merchant**, Server-Authoritative Buy/Sell, Treasure Chest, 7-Day Daily Calendar (UTC), Quest Integration (\`IQuestCompletionProvider\`), dan Immutable Transaction History terintegrasi ke Tahap 1–9 (\`Assets/Scripts/Economy/\` & \`Assets/Economy/\`):
- [\`EconomySystemDocumentation.md\`](./EconomySystemDocumentation.md) — Arsitektur 30 script C# dan sinkronisasi penuh dengan Inventory & Account System.
- [\`NPCShopSetupGuide.md\`](./NPCShopSetupGuide.md) — Panduan memasang 6 Merchant di Hub Plaza dan Dungeon \`Room_Safe\`.
- [\`CurrencyConfigGuide.md\`](./CurrencyConfigGuide.md) — Konfigurasi saldo maksimal Gold/Diamond dan sinkronisasi upgrade Tahap 9.
- [\`EconomyDatabaseGuide.md\`](./EconomyDatabaseGuide.md) — Skema Cloud Firestore, Security Rules, dan Cloud Functions atomik.
- [\`RewardConfigurationGuide.md\`](./RewardConfigurationGuide.md) — Konfigurasi 7 tier Treasure Chest, 7-day Daily Reward UTC, dan \`IQuestCompletionProvider\`.
- [\`EconomyMultiplayerGuide.md\`](./EconomyMultiplayerGuide.md) — Validasi server, idempotent \`txId\`, dan sinkronisasi \`CurrencyNetworkSync\`.
- [\`EconomyTestingGuide.md\`](./EconomyTestingGuide.md) — 17 test cases verifikasi lengkap sistem ekonomi Android.
`,
  },
  {
    path: 'LICENSE',
    category: 'GitHub & Docs',
    language: 'text',
    summary: 'MIT License for the Laplace Unity Android repository.',
    content: `MIT License

Copyright (c) 2026 Laplace Studio

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,
  },
  {
    path: 'CHANGELOG.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Release notes documenting Tahap 1 through Tahap 8 deliverables.',
    content: `# Changelog

All notable changes to this project will be documented in this file.

## [10.0.0] - Tahap 10: RPG Economy & Currency System

### Added
- **30 Script Modular (\`Assets/Scripts/Economy/\`)**: \`EconomyManager\`, \`EconomyConfig\`, \`EconomyValidator\`, \`CurrencyManager\`, \`CurrencyData\`, \`CurrencyStorage\`, \`CurrencyNetworkSync\`, \`NPCShop\`, \`ShopManager\`, \`ShopData\`, \`ShopItemData\`, \`PurchaseManager\`, \`SellManager\`, \`TreasureRewardManager\`, \`DailyRewardManager\`, \`QuestRewardManager\`, \`RewardData\`, \`TransactionManager\`, \`TransactionData\`, \`TransactionHistory\`, \`TransactionValidator\`, \`EconomyDatabase\`, \`EconomyRepository\`, \`EconomyUIController\`, \`ShopUIController\`, \`DailyRewardUI\`, \`TreasureRewardUI\`, \`TransactionHistoryUI\`, \`EconomyFormatter\`, dan \`CurrencyCalculator\`.
- **ScriptableObject & Prefab (\`Assets/Economy/\`)**: \`EconomyConfig_Master.asset\`, \`CurrencyData_Gold.asset\`, \`CurrencyData_Diamond.asset\`, \`ShopItem_CrimsonPotion.asset\`, \`ShopItem_SovereignPlate.asset\`, \`ShopData_HubGeneral.asset\`, \`ShopData_DungeonSafeMerchant.asset\`, \`ShopData_PremiumSkins.asset\`, \`RewardData_EconomyTables.asset\`, \`EconomySystemRig.prefab\`, \`AndroidEconomyCanvas.prefab\`, dan \`NPCMerchant_HubRig.prefab\`.
- **Integrasi Penuh Tahap 2–9**: Saldo Gold & Diamond terpisah dengan persistensi Firestore, sinkronisasi Gold dua arah dengan Upgrade/Ekspansi Tahap 9, 6 tipe NPC Merchant (Hub & Safe Room), 7 tier Treasure Chest, 7-day UTC Daily Calendar, antarmuka \`IQuestCompletionProvider\`, serta Cloud Functions atomik (\`processShopPurchaseServer\`, \`processShopSellServer\`, \`claimDailyRewardServer\`, \`claimTreasureChestEconomyServer\`).
- **Dokumentasi Tahap 10**: \`EconomySystemDocumentation.md\`, \`NPCShopSetupGuide.md\`, \`CurrencyConfigGuide.md\`, \`EconomyDatabaseGuide.md\`, \`RewardConfigurationGuide.md\`, \`EconomyMultiplayerGuide.md\`, dan \`EconomyTestingGuide.md\` (17 test cases).

## [9.0.0] - Tahap 9: RPG Inventory & Equipment System

### Added
- **31 Script Modular (\`Assets/Scripts/Inventory/\`)**: \`InventoryManager\`, \`InventoryDatabase\`, \`InventorySlot\`, \`InventoryValidator\`, \`ItemData\`, \`ItemInstance\`, \`ItemDefinition\`, \`ItemRarityData\`, \`EquipmentManager\`, \`EquipmentSlot\`, \`WeaponManager\`, \`ArmorManager\`, \`AccessoryManager\`, \`EquipmentUpgradeManager\`, \`UpgradeConfig\`, \`UpgradeResult\`, \`LootManager\`, \`LootTableData\`, \`LootDistributionManager\`, \`EquipmentSkinManager\`, \`EquipmentSkinData\`, \`InventoryNetworkSync\`, \`EquipmentNetworkSync\`, \`LootNetworkSync\`, \`InventoryUIController\`, \`EquipmentUIController\`, \`ItemDetailUI\`, \`EquipmentUpgradeUI\`, \`EquipmentSkinUI\`, \`ItemStatCalculator\`, dan \`ItemTransactionHandler\`.
- **ScriptableObject & Prefab (\`Assets/Inventory/\`)**: \`RarityTable_Default.asset\`, \`UpgradeConfig_Standard.asset\`, \`ItemDefinitionCatalog.asset\`, \`Weapon_CrimsonGreatsword.asset\`, \`Armor_ValiantCuirass.asset\`, \`Accessory_RingOfEmbers.asset\`, \`LootTable_BossAbyssal.asset\`, \`Skin_SolarAegis.asset\`, \`InventorySystemRig.prefab\`, dan \`AndroidInventoryCanvas.prefab\`.
- **Integrasi Penuh Tahap 2–8**: \`CharacterStats\` modifier non-stacking (\`eq_bonus_*\`), kalkulasi damage senjata Tahap 6, Boss/Chest loot drop Tahap 5 & 7, NGO Delta Sync + Server-Authoritative Upgrade/Loot anti-duplication Tahap 8, serta \`firestore.rules\` + Cloud Functions (\`upgradeEquipmentServer\`, \`grantValidatedLootServer\`).
- **Dokumentasi Tahap 9**: \`InventorySystemDocumentation.md\`, \`EquipmentSetupGuide.md\`, \`LootConfigurationGuide.md\`, \`InventoryDatabaseGuide.md\`, \`InventoryMultiplayerGuide.md\`, dan \`InventoryTestingGuide.md\` (19 test cases).

## [8.0.0] - Tahap 8: Online Multiplayer System (NGO + UGS + Server Authority)

### Added
- **28 Script Modular (\`Assets/Scripts/Multiplayer/\`)**: \`NetworkBootstrap\`, \`NetworkManagerController\`, \`NetworkConfig\`, \`ConnectionManager\`, \`ConnectionHandler\`, \`ReconnectManager\`, \`DisconnectHandler\`, \`MultiplayerAuthentication\`, \`SessionValidator\`, \`MatchmakingManager\`, \`QuickMatchManager\`, \`RoomManager\`, \`RoomCreator\`, \`RoomJoiner\`, \`RoomData\`, \`PartyManager\`, \`PartyMember\`, \`PartyInvitation\`, \`PlayerNetworkSync\`, \`CharacterNetworkSync\`, \`MonsterNetworkSync\`, \`DamageNetworkSync\`, \`MultiplayerUIController\`, \`RoomUIController\`, \`PartyUIController\`, \`ConnectionUIController\`, \`NetworkLogger\`, dan \`NetworkValidator\`.
- **Paket UPM & Prefab (\`Assets/Multiplayer/\`)**: \`com.unity.netcode.gameobjects\`, \`com.unity.transport\`, \`com.unity.services.core\`, \`authentication\`, \`lobby\`, \`relay\`, \`NetworkConfig_Android.asset\`, \`UgsServiceConfig.example.json\`, \`NetworkPlayerAvatar.prefab\`, dan \`MultiplayerNetworkRig.prefab\`.
- **Server-Authoritative Integrasi Tahap 2–7**: Login tanpa menyimpan password di \`PlayerPrefs\`, sinkronisasi model & stats karakter Tahap 4, kalkulasi damage sisi server Tahap 6, sinkronisasi HP/Phase/Loot Monster & Boss Tahap 7, serta Reconnect 20 detik & Host Disconnect handling.
- **Dokumentasi Tahap 8**: \`MultiplayerSystemDocumentation.md\`, \`UGSSetupGuide.md\`, \`RelayAndServerGuide.md\`, \`NetworkConfigGuide.md\`, \`MultiplayerSecurityGuide.md\`, dan \`MultiplayerTestingGuide.md\`.

## [7.0.0] - Tahap 7: Monster & Boss AI System (Real-Time 3D Enemy AI)

### Added
- **32 Script Modular (\`Assets/Scripts/MonsterSystem/\`)**: \`MonsterManager\`, \`MonsterController\`, \`MonsterStateMachine\`, \`MonsterSpawnManager\`, \`MonsterSpawnPoint\`, \`MonsterPatrolAI\`, \`MonsterChaseAI\`, \`MonsterDetection\`, \`MonsterAttackAI\`, \`MonsterDefenseAI\`, \`MonsterHealthSystem\`, \`MonsterStats\`, \`MonsterCombatController\`, \`MonsterDamageReceiver\`, \`MonsterLootManager\`, \`MonsterLootTable\`, \`EliteMonsterController\`, \`BossController\`, \`MiniBossController\`, \`FinalBossController\`, \`BossPhaseManager\`, \`BossAttackPattern\`, \`MonsterAnimationController\`, \`MonsterData\`, \`MonsterStatsData\`, \`MonsterAttackData\`, \`MonsterLootData\`, \`MonsterAIData\`, \`BossPhaseData\`, \`MonsterHealthUI\`, \`BossHealthUI\`, dan \`BossWarningUI\`.
- **ScriptableObject, Animator, NavMesh & Prefab (\`Assets/Monsters/\`)**: 5 profil Monster/Boss (\`CryptGhoul\`, \`ArcaneAcolyte\`, \`EliteIronWarden\`, \`MiniBossObsidian\`, \`FinalBossAbyssal\`), 2 Animator Controller, 5 Prefab dengan \`LODGroup\`, serta \`NavMeshConfig_AndroidDungeon.asset\`.
- **Integrasi Penuh Tahap 4–6**: Damage monster diproses via \`DamageCalculator\` Tahap 6, Loot EXP ke \`CharacterEXPSystem\` Tahap 4, serta \`DungeonManager\` & \`DoorController\` Tahap 5 untuk Boss Gate Lock dan Dungeon Completion.
- **Dokumentasi Tahap 7**: \`MonsterSystemDocumentation.md\`, \`MonsterAISetupGuide.md\`, \`BossSystemDocumentation.md\`, \`MonsterLootDocumentation.md\`, \`NavMeshSetupGuide.md\`, dan \`MonsterAnimationGuide.md\`.

## [6.0.0] - Tahap 6: Combat System (Real-Time Action RPG 3D)

### Added
- **25 Script Modular (\`Assets/Scripts/CombatSystem/\`)**: \`CombatManager\`, \`CombatStateManager\`, \`CombatController\`, \`CombatProfileData\`, \`BasicAttack\`, \`HeavyAttack\`, \`ComboAttack\`, \`DodgeController\`, \`BlockController\`, \`TargetLockManager\`, \`TargetDetection\`, \`SkillAttackController\`, \`SkillHitDetection\`, \`UltimateAttackController\`, \`DamageCalculator\`, \`DamageReceiver\`, \`CriticalHitSystem\`, \`CooldownManager\`, \`HitEffectManager\`, \`DamageNumberUI\`, \`CameraShakeController\`, \`CombatUIManager\`, \`SkillCooldownUI\`, \`TargetLockUI\`, dan \`TouchCombatController\`.
- **ScriptableObject, Animator & Prefab (\`Assets/Combat/\`)**: \`CombatProfile_Warrior/Mage/Archer/Rogue.asset\`, \`CombatPlayerAnimator.controller\`, \`CombatArenaRig.prefab\`, \`CombatDummyTarget.prefab\`, dan \`AndroidCombatHUD.prefab\`.
- **Integrasi Penuh Tahap 4 & 5**: Memakai \`CharacterStats\`, \`HealthSystem\`, \`ManaSystem\`, \`StaminaSystem\`, \`SkillManager\`, dan \`UltimateManager\` dengan \`OverlapSphereNonAlloc\`, object pooling, dan multi-touch Android Landscape.
- **Dokumentasi Tahap 6**: \`CombatSystemDocumentation.md\`, \`AttackSystemGuide.md\`, \`SkillCombatGuide.md\`, \`DamageCalculationGuide.md\`, \`AndroidCombatControls.md\`, dan \`AnimatorSetupGuide.md\`.

## [5.0.0] - Tahap 5: World & Dungeon System (3D Fantasy Dungeon)

### Added
- **27 Script Modular (\`Assets/Scripts/WorldSystem/\`)**: \`WorldManager\`, \`DungeonManager\`, \`DungeonData\`, \`RoomManager\`, \`RoomController\`, \`RoomTrigger\`, \`CorridorController\`, \`DoorController\`, \`DoorInteraction\`, \`TreasureChest\`, \`TreasureRoomManager\`, \`TreasureReward\`, \`TrapController\`, \`TrapTrigger\`, \`TrapDamage\`, \`SecretRoomManager\`, \`HiddenDoorController\`, \`DungeonLighting\`, \`DungeonFog\`, \`DungeonEnvironment\`, \`MiniMapController\`, \`MiniMapRenderer\`, \`FogOfWarController\`, \`WorldInteraction\`, \`InteractionDetector\`, \`DungeonSaveManager\`, dan \`DungeonProgressData\`.
- **Scene & Prefabs Modular (\`Assets/Scenes/Dungeon/DungeonScene.unity\` — Build Index 4)**: Prefab 8 Room (\`Starting\`, \`Combat\`, \`Puzzle\`, \`Treasure\`, \`BossPlaceholder\`, \`Secret\`, \`Safe\`, \`Exit\`), 4 Corridor (\`Straight\`, \`Corner\`, \`TJunction\`, \`Cross\`), 4 Door (\`Wooden\`, \`Stone\`, \`Ancient\`, \`HiddenSecret\`), 4 Chest Tier (\`Common\`–\`Legendary\`), 3 Trap Prefab, dan \`DungeonLightingRig\`.
- **10 Material URP & 3 AnimatorController**: GPU Instancing enabled pada seluruh material dungeon plus controller untuk Pintu, Peti Harta Karun, dan Pintu Rahasia.
- **Integrasi Backend & Tahap 4**: Sinkronisasi \`users/{uid}/dungeonProgress/{dungeonId}\` anti-duplikat loot di Firestore dan damage jebakan langsung menuju \`HealthSystem.ApplyDamage()\`.
- **Dokumentasi Tahap 5**: \`WorldSystemDocumentation.md\`, \`DungeonSetupGuide.md\`, \`RoomSystemDocumentation.md\`, \`TrapSystemDocumentation.md\`, \`MiniMapDocumentation.md\`, dan \`EnvironmentSetupGuide.md\`.

## [4.0.0] - Tahap 4: Character System (Action RPG 3D)

### Added
- **4 Kelas Utama & Controller Modular**: \`WarriorController.cs\`, \`MageController.cs\`, \`ArcherController.cs\`, dan \`RogueController.cs\` beserta \`CharacterManager.cs\`, \`CharacterController.cs\`, dan \`CharacterRuntimeData.cs\`.
- **Sistem ScriptableObject Modular (\`Data/\` & \`Assets/Characters/Data/\`)**: \`CharacterData\`, \`CharacterStatsData\`, \`CharacterSkillData\`, \`CharacterUltimateData\`, dan \`CharacterAnimationData\` untuk seluruh 4 kelas, 12 skill, dan 4 ultimate.
- **Stats, Resource & Progression**: \`CharacterStats.cs\` (base + level scaling + timed buff/debuff), \`HealthSystem.cs\`, \`ManaSystem.cs\`, \`StaminaSystem.cs\`, \`CharacterLevelSystem.cs\`, dan \`CharacterEXPSystem.cs\`.
- **Skills, Object-Pooled VFX & Ultimate**: \`SkillManager.cs\`, \`SkillController.cs\`, \`SkillCooldown.cs\`, \`SkillExecutor.cs\`, \`UltimateManager.cs\`, dan \`UltimateController.cs\`.
- **Animator Terpisah Per Kelas**: \`WarriorAnimator.controller\`, \`MageAnimator.controller\`, \`ArcherAnimator.controller\`, \`RogueAnimator.controller\`, \`CharacterAnimationController.cs\`, \`CharacterAnimatorManager.cs\`, serta 4 prefab \`RPG_*.prefab\` dengan \`LODGroup\`.
- **UI & Backend Sync**: \`CharacterSelectionUI.cs\`, \`CharacterStatsUI.cs\`, \`CharacterLevelUI.cs\`, \`SkillUI.cs\`, \`UltimateUI.cs\`, aturan Firestore \`characterState/active\` & \`characters/{characterId}\`, serta Cloud Function \`grantCharacterExp\`.
- **Dokumentasi Tahap 4**: \`CharacterSystemDocumentation.md\`, \`CharacterClassDocumentation.md\`, \`CharacterStatsDocumentation.md\`, \`CharacterSkillDocumentation.md\`, dan pembaruan \`CharacterSetupGuide.md\`.

## [3.0.0] - Tahap 3: Main Menu & Lobby 3D

### Added
- Environment Lobby 3D URP (\`Lobby3DScene.unity\`, \`LobbyEnvironmentRig.prefab\`, \`LobbyDynamicSkybox.mat\`, \`LobbyLightingSettings.lighting\`) dengan optimasi Android.
- Sistem karakter 3D & idle animation (\`CharacterManager.cs\`, \`CharacterPreviewController.cs\`, \`CharacterCatalogData.cs\`, \`LobbyCharacterAnimator.controller\`, 3 prefab placeholder operator).
- Sistem kamera showcase 3D dengan anti-clipping (\`LobbyCameraController.cs\`, \`CharacterCamera.cs\`, \`CameraTransition.cs\`).
- Sistem animasi & pencahayaan dinamis (\`LobbyEnvironmentManager.cs\` dengan Particle Pooling, \`BackgroundAnimationController.cs\`, \`LobbyLightingController.cs\`).
- Antarmuka Main Menu Battle Royale Android Landscape lengkap dengan \`SafeAreaHandler.cs\`: \`MainMenuManager.cs\`, \`LobbyManager.cs\`, \`LobbyNavigation.cs\`, \`LobbyUIController.cs\`, \`MenuTransitionController.cs\`, \`PlayModeUI.cs\`, \`InventoryUIManager.cs\`, \`ShopUIManager.cs\`, \`ExtendedSettingsUI.cs\`, \`FriendsUIManager.cs\`, dan \`PartyUIManager.cs\`.
- Dokumentasi lengkap Tahap 3: \`LobbySystemDocumentation.md\`, \`MainMenuDocumentation.md\`, \`CharacterSetupGuide.md\`, dan \`LobbySceneSetup.md\`.

## [2.0.0] - Tahap 2: Login & Account System

### Added
- Integrasi Firebase Authentication, Cloud Firestore, dan Firebase Storage (\`FirebaseManager.cs\`, \`FirestoreManager.cs\`, \`StorageManager.cs\`).
- Sistem Autentikasi lengkap: \`AuthManager.cs\`, \`LoginManager.cs\`, \`RegisterManager.cs\`, \`LogoutManager.cs\`, \`AccountVerification.cs\`, dan \`SessionManager.cs\`.
- Sistem Profil & Identitas Pemain: \`PlayerData.cs\`, \`PlayerIDManager.cs\` (ID unik 10 digit), \`NicknameManager.cs\`, \`AvatarManager.cs\`, dan \`ProfileManager.cs\`.
- Sistem Level Akun read-only sisi client: \`AccountLevelManager.cs\` & \`AccountEXPManager.cs\` dengan validasi mutasi di backend (\`Firebase/functions/index.js\`).
- Antarmuka Dark Theme responsif: \`LoginUI.cs\`, \`RegisterUI.cs\`, \`VerificationUI.cs\`, \`ProfileUI.cs\`, dan \`AccountLoadingUI.cs\`.
- Aturan keamanan produksi: \`Firebase/firestore.rules\`, \`Firebase/storage.rules\`, \`FirebaseSetup.md\`, dan \`AccountSystemDocumentation.md\`.

## [1.0.0] - Tahap 1: Project Setup

### Added
- Konfigurasi Unity Project 2022.3 LTS dengan Universal Render Pipeline (URP 14.0.11) khusus Android.
- Struktur folder \`Assets/\` modular lengkap (\`Art\`, \`Audio\`, \`Prefabs\`, \`Scenes\`, \`Scripts\`, \`Settings\`, \`UI\`, \`Resources\`).
- Scene Management System (\`GameBootstrap.cs\`, \`SceneController.cs\`, \`SceneLoader.cs\`, \`SceneNames.cs\`, \`PersistentSingleton.cs\`).
- Tiga scene utama: \`BootScene.unity\`, \`LoadingScene.unity\`, dan \`MainMenuScene.unity\` terdaftar di \`EditorBuildSettings.asset\`.
- Loading Screen System responsif (\`LoadingScreenUI.cs\`, \`LoadingProgress.cs\`) dengan fade in/out, progress bar, persentase 0–100%, spinner animasi, dan status text.
- Android Graphics Quality System (\`GraphicsManager.cs\`, \`QualitySettingsController.cs\`, \`QualityPreset.cs\`, \`QualityProfileData.cs\`) untuk preset \`LOW\`, \`MEDIUM\`, dan \`HIGH\` lengkap dengan persistensi \`PlayerPrefs\`.
- Pengaturan Android Player Settings (\`com.laplace.game\`, Landscape-only, Min API 21, Target API terbaru, IL2CPP + ARM64, Vulkan & OpenGLES3).
- Kelengkapan repository GitHub (\`README.md\`, \`.gitignore\`, \`LICENSE\`, \`CHANGELOG.md\`).
`,
  },
];

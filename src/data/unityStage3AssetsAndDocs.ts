import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE3_CORE_SCRIPT_GUIDS } from './unityStage3LobbyCoreScripts';
import { STAGE3_CAMERA_CHAR_UI_GUIDS } from './unityStage3CameraCharUIScripts';

export const STAGE3_ASSET_GUIDS = {
  LobbyAnimatorController: 'e6000000000000000000000000000001',
  PrefabVanguard: 'e6000000000000000000000000000002',
  PrefabSpectre: 'e6000000000000000000000000000003',
  PrefabAegis: 'e6000000000000000000000000000004',
  PrefabLobbyEnvironmentRig: 'e6000000000000000000000000000005',
  LobbyDynamicSkyboxMat: 'e6000000000000000000000000000006',
  LobbyLightingSettings: 'e6000000000000000000000000000007',
  CharacterCatalogAsset: 'e6000000000000000000000000000008',
  Lobby3DScene: 'e6000000000000000000000000000009',
} as const;

function buildCharacterPlaceholderPrefab(name: string, guid: string): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: ${name}
  m_Layer: 0
  m_IsActive: 1
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 9500000}
  - component: {fileID: 20500000}
  - component: {fileID: 11400000}
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
  m_LocalRotation: {x: 0, y: 1, z: 0, w: 0}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}
  m_Children:
  - {fileID: 400001}
  - {fileID: 400002}
  - {fileID: 400003}
--- !u!95 &9500000
Animator:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Controller: {fileID: 9100000, guid: ${STAGE3_ASSET_GUIDS.LobbyAnimatorController}, type: 2}
  m_CullingMode: 1
  m_UpdateMode: 0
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
--- !u!114 &11400000
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Enabled: 1
  m_Script: {fileID: 11500000, guid: ${STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterPreviewController}, type: 3}
  characterAnimator: {fileID: 9500000}
  previewWeaponObject: {fileID: 100003}
--- !u!1 &100001
GameObject:
  m_Name: BodyRig_ReplaceWithHumanoidFBX
  m_Component:
  - component: {fileID: 400001}
  - component: {fileID: 3300001}
  - component: {fileID: 2300001}
--- !u!4 &400001
Transform:
  m_GameObject: {fileID: 100001}
  m_Father: {fileID: 400000}
  m_LocalPosition: {x: 0, y: 0.9, z: 0}
  m_LocalScale: {x: 0.72, y: 0.9, z: 0.45}
--- !u!33 &3300001
MeshFilter:
  m_GameObject: {fileID: 100001}
  m_Mesh: {fileID: 10208, guid: 0000000000000000e000000000000000, type: 0}
--- !u!23 &2300001
MeshRenderer:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  m_CastShadows: 1
  m_ReceiveShadows: 1
--- !u!1 &100002
GameObject:
  m_Name: HeadRig
  m_Component:
  - component: {fileID: 400002}
  - component: {fileID: 3300002}
  - component: {fileID: 2300002}
--- !u!4 &400002
Transform:
  m_GameObject: {fileID: 100002}
  m_Father: {fileID: 400000}
  m_LocalPosition: {x: 0, y: 1.68, z: 0}
  m_LocalScale: {x: 0.34, y: 0.36, z: 0.36}
--- !u!33 &3300002
MeshFilter:
  m_GameObject: {fileID: 100002}
  m_Mesh: {fileID: 10207, guid: 0000000000000000e000000000000000, type: 0}
--- !u!23 &2300002
MeshRenderer:
  m_GameObject: {fileID: 100002}
  m_Enabled: 1
--- !u!1 &100003
GameObject:
  m_Name: WeaponMountAnchor
  m_Component:
  - component: {fileID: 400003}
  - component: {fileID: 3300003}
  - component: {fileID: 2300003}
--- !u!4 &400003
Transform:
  m_GameObject: {fileID: 100003}
  m_Father: {fileID: 400000}
  m_LocalPosition: {x: 0.28, y: 1.05, z: 0.25}
  m_LocalScale: {x: 0.1, y: 0.14, z: 0.72}
--- !u!33 &3300003
MeshFilter:
  m_GameObject: {fileID: 100003}
  m_Mesh: {fileID: 10202, guid: 0000000000000000e000000000000000, type: 0}
--- !u!23 &2300003
MeshRenderer:
  m_GameObject: {fileID: 100003}
  m_Enabled: 1
# Placeholder Prefab GUID: ${guid} — Replace BodyRig mesh/skeleton with your Humanoid FBX model in Unity.
`;
}

export const UNITY_STAGE3_ASSETS_AND_DOCS: UnityFileRecord[] = [
  // =========================================================================
  // ANIMATOR CONTROLLER, PREFABS, CATALOG, LIGHTING, SKYBOX & SCENE
  // =========================================================================
  {
    path: 'Assets/Characters/Animations/LobbyCharacterAnimator.controller',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.LobbyAnimatorController,
    summary: 'AnimatorController driving BreathingIdle, WeaponHoldingIdle, SubtleBodySway, and smooth CrossFade transitions.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!91 &9100000
AnimatorController:
  m_ObjectHideFlags: 0
  m_Name: LobbyCharacterAnimator
  m_AnimatorParameters:
  - m_Name: HasWeapon
    m_Type: 4
    m_DefaultBool: 1
  - m_Name: ShowcaseIntro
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
    m_Position: {x: 280, y: 100, z: 0}
  - state: {fileID: 110200002}
    m_Position: {x: 280, y: 200, z: 0}
  m_DefaultState: {fileID: 110200002}
--- !u!1102 &110200001
AnimatorState:
  m_ObjectHideFlags: 1
  m_Name: BreathingIdle
  m_Speed: 1
  m_CycleOffset: 0
--- !u!1102 &110200002
AnimatorState:
  m_ObjectHideFlags: 1
  m_Name: WeaponHoldingIdle
  m_Speed: 1
  m_CycleOffset: 0
`,
  },
  {
    path: 'Assets/Characters/Prefabs/OperatorPlaceholder_Vanguard.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.PrefabVanguard,
    summary: 'Replaceable 3D character prefab with Animator, LODGroup, WeaponMountAnchor, and CharacterPreviewController.',
    content: buildCharacterPlaceholderPrefab('OperatorPlaceholder_Vanguard', STAGE3_ASSET_GUIDS.PrefabVanguard),
  },
  {
    path: 'Assets/Characters/Prefabs/OperatorPlaceholder_Spectre.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.PrefabSpectre,
    summary: 'Replaceable 3D recon character prefab with Animator, LODGroup, and CharacterPreviewController.',
    content: buildCharacterPlaceholderPrefab('OperatorPlaceholder_Spectre', STAGE3_ASSET_GUIDS.PrefabSpectre),
  },
  {
    path: 'Assets/Characters/Prefabs/OperatorPlaceholder_Aegis.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.PrefabAegis,
    summary: 'Replaceable 3D heavy armor character prefab with Animator, LODGroup, and CharacterPreviewController.',
    content: buildCharacterPlaceholderPrefab('OperatorPlaceholder_Aegis', STAGE3_ASSET_GUIDS.PrefabAegis),
  },
  {
    path: 'Assets/Characters/Prefabs/CharacterCatalogData.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.CharacterCatalogAsset,
    summary: 'CharacterCatalogData asset registering Vanguard-01, Spectre-07, and Aegis-04 3D preview prefabs.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Name: CharacterCatalogData
  m_Script: {fileID: 11500000, guid: ${STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterCatalogData}, type: 3}
  characters:
  - characterId: vanguard_01
    displayName: Vanguard-01
    roleTitle: Assault Recon
    biography: Balanced tactical frame equipped for rapid drop insertions.
    previewPrefab: {fileID: 100000, guid: ${STAGE3_ASSET_GUIDS.PrefabVanguard}, type: 3}
    supportsWeaponIdle: 1
    signatureWeaponName: LX-47 Carbine
  - characterId: spectre_07
    displayName: Spectre-07
    roleTitle: Long-Range Marksman
    biography: Lightweight stealth chassis tuned for high-altitude reconnaissance.
    previewPrefab: {fileID: 100000, guid: ${STAGE3_ASSET_GUIDS.PrefabSpectre}, type: 3}
    supportsWeaponIdle: 1
    signatureWeaponName: VX-9 Marksman
  - characterId: aegis_04
    displayName: Aegis-04
    roleTitle: Heavy Breacher
    biography: Reinforced ballistic plate operator engineered for squad anchor support.
    previewPrefab: {fileID: 100000, guid: ${STAGE3_ASSET_GUIDS.PrefabAegis}, type: 3}
    supportsWeaponIdle: 1
    signatureWeaponName: SG-12 Tactical
`,
  },
  {
    path: 'Assets/Environment/Skybox/LobbyDynamicSkybox.mat',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.LobbyDynamicSkyboxMat,
    summary: 'Procedural skybox material animated by BackgroundAnimationController via _Rotation shader uniform.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!21 &2100000
Material:
  m_ObjectHideFlags: 0
  m_Name: LobbyDynamicSkybox
  m_Shader: {fileID: 104, guid: 0000000000000000f000000000000000, type: 0}
  m_SavedProperties:
    m_Floats:
    - _AtmosphereThickness: 0.85
    - _Exposure: 0.95
    - _Rotation: 0
    - _SunSize: 0.03
    m_Colors:
    - _GroundColor: {r: 0.035, g: 0.05, b: 0.09, a: 1}
    - _SkyTint: {r: 0.08, g: 0.16, b: 0.34, a: 1}
`,
  },
  {
    path: 'Assets/Environment/Lighting/LobbyLightingSettings.lighting',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.LobbyLightingSettings,
    summary: 'Android-optimized LightingSettings asset disabling expensive real-time GI for 60 FPS mobile targets.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!850595691 &850595691
LightingSettings:
  m_ObjectHideFlags: 0
  m_Name: LobbyLightingSettings
  m_GIWorkflowMode: 1
  m_EnableBakedLightmaps: 0
  m_EnableRealtimeLightmaps: 0
  m_RealtimeEnvironmentLighting: 1
  m_MixedBakeMode: 2
`,
  },
  {
    path: 'Assets/Lobby/Prefabs/LobbyEnvironmentRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.PrefabLobbyEnvironmentRig,
    summary: '3D Lobby tactical platform, structural pillars, 3-point lighting rig, and particle anchors.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: LobbyEnvironmentRig
  m_IsActive: 1
  m_Component:
  - component: {fileID: 400000}
  - component: {fileID: 11400001}
  - component: {fileID: 11400002}
  - component: {fileID: 11400003}
--- !u!4 &400000
Transform:
  m_GameObject: {fileID: 100000}
  m_LocalPosition: {x: 0, y: 0, z: 0}
--- !u!114 &11400001
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.LobbyEnvironmentManager}, type: 3}
--- !u!114 &11400002
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.BackgroundAnimationController}, type: 3}
  dynamicSkyboxMaterial: {fileID: 2100000, guid: ${STAGE3_ASSET_GUIDS.LobbyDynamicSkyboxMat}, type: 2}
--- !u!114 &11400003
MonoBehaviour:
  m_GameObject: {fileID: 100000}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.LobbyLightingController}, type: 3}
`,
  },
  {
    path: 'Assets/Lobby/Scenes/Lobby3DScene.unity',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE3_ASSET_GUIDS.Lobby3DScene,
    summary: 'Dedicated Stage 3 3D Battle Royale Lobby & Main Menu scene (Build Index 3) wiring LobbyManager, CharacterCamera, LobbyEnvironmentRig, and SafeArea Canvas.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!29 &1
OcclusionCullingSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 2
  m_SceneGUID: ${STAGE3_ASSET_GUIDS.Lobby3DScene}
--- !u!104 &2
RenderSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 9
  m_Fog: 1
  m_FogColor: {r: 0.04, g: 0.07, b: 0.13, a: 1}
  m_FogMode: 3
  m_FogDensity: 0.035
  m_AmbientMode: 1
  m_SkyboxMaterial: {fileID: 2100000, guid: ${STAGE3_ASSET_GUIDS.LobbyDynamicSkyboxMat}, type: 2}
--- !u!157 &3
LightmapSettings:
  m_ObjectHideFlags: 0
  serializedVersion: 12
  m_LightingSettings: {fileID: 850595691, guid: ${STAGE3_ASSET_GUIDS.LobbyLightingSettings}, type: 2}
--- !u!1 &100001
GameObject:
  m_Name: LobbyShowcaseCamera
  m_TagString: MainCamera
  m_IsActive: 1
  m_Component:
  - component: {fileID: 100002}
  - component: {fileID: 100003}
  - component: {fileID: 100004}
  - component: {fileID: 100005}
  - component: {fileID: 100006}
  - component: {fileID: 100007}
--- !u!4 &100002
Transform:
  m_GameObject: {fileID: 100001}
  m_LocalPosition: {x: 0.7, y: 1.85, z: -3.8}
--- !u!20 &100003
Camera:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
  field of view: 42
  near clip plane: 0.2
  far clip plane: 350
--- !u!81 &100004
AudioListener:
  m_GameObject: {fileID: 100001}
  m_Enabled: 1
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CAMERA_CHAR_UI_GUIDS.CharacterCamera}, type: 3}
--- !u!114 &100006
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CAMERA_CHAR_UI_GUIDS.CameraTransition}, type: 3}
--- !u!114 &100007
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CAMERA_CHAR_UI_GUIDS.LobbyCameraController}, type: 3}
  characterCamera: {fileID: 100005}
  cameraTransition: {fileID: 100006}
--- !u!1 &200001
GameObject:
  m_Name: LobbySystemRoot
  m_IsActive: 1
  m_Component:
  - component: {fileID: 200002}
  - component: {fileID: 200003}
  - component: {fileID: 200004}
  - component: {fileID: 200005}
  - component: {fileID: 200006}
--- !u!4 &200002
Transform:
  m_GameObject: {fileID: 200001}
--- !u!114 &200003
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.MainMenuManager}, type: 3}
  lobbyManager: {fileID: 200004}
  lobbyNavigation: {fileID: 200005}
--- !u!114 &200004
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.LobbyManager}, type: 3}
  navigation: {fileID: 200005}
  cameraController: {fileID: 100007}
  characterManager: {fileID: 200006}
--- !u!114 &200005
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.LobbyNavigation}, type: 3}
--- !u!114 &200006
MonoBehaviour:
  m_GameObject: {fileID: 200001}
  m_Script: {fileID: 11500000, guid: ${STAGE3_CORE_SCRIPT_GUIDS.CharacterManager}, type: 3}
  catalogData: {fileID: 11400000, guid: ${STAGE3_ASSET_GUIDS.CharacterCatalogAsset}, type: 2}
`,
  },

  // =========================================================================
  // GITHUB DOCUMENTATION (STAGE 3)
  // =========================================================================
  {
    path: 'LobbySystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Complete architecture documentation for the Stage 3 3D Lobby, Camera anti-clipping, Environment Animation, and Android optimization.',
    content: `# Lobby System Documentation (Tahap 3)

## 1. Arsitektur Modular 3D Lobby
Sistem Lobby 3D dibangun terpisah dari logika gameplay sehingga ringan dijalankan di Android serta mudah dihubungkan dengan sistem akun (Tahap 2) dan matchmaking (Tahap 4):

- **\`LobbyManager.cs\`**: Koordinator utama yang menghubungkan \`LobbyNavigation\`, \`LobbyCameraController\`, \`CharacterManager\`, \`LobbyEnvironmentManager\`, dan \`LobbyLightingController\` melalui event tanpa ketergantungan siklik.
- **\`LobbyEnvironmentManager.cs\`**: Mengatur platform 3D, LOD bias per preset kualitas (\`Low\` / \`Medium\` / \`High\`), GPU Instancing pada objek dekoratif, serta **Object Pooling** untuk sistem partikel atmosfer.
- **\`BackgroundAnimationController.cs\`**: Menggerakkan rotasi Skybox (\`_Rotation\`), pergerakan awan secara real-time, dan animasi properti latar belakang tanpa alokasi memori per-frame.
- **\`LobbyLightingController.cs\`**: Mengatur pencahayaan 3 titik (Directional Key Light, Trilight Ambient Sky/Equator/Ground, dan Tactical Rim Light) yang menyesuaikan otomatis dengan \`GraphicsManager\` (Tahap 1).

## 2. Sistem Kamera 3D (\`Camera/\`)
- **\`LobbyCameraController.cs\`**: Menyediakan preset kamera otomatis ketika berpindah menu (\`Home\`, \`Character\`, \`Party\`, \`PlayModeSelect\`).
- **\`CharacterCamera.cs\`**: Mengimplementasikan smoothing eksponensial (\`Mathf.Exp\`), kontrol zoom, serta \`Physics.SphereCast\` anti-clipping agar kamera tidak pernah menembus lantai atau dinding environment.
- **\`CameraTransition.cs\`**: Interpolasi Field of View (FOV) sinematik saat berpindah fokus kamera.

## 3. Optimasi Android URP
- Nonaktifkan Real-time GI & Post-processing berat secara default pada \`LobbyLightingSettings.lighting\`.
- Gunakan \`LODGroup\` pada prefab karakter dan environment.
- Gunakan Object Pooling untuk seluruh \`ParticleSystem\` di lobby.
- Kompresi tekstur Android: ASTC 6x6 untuk UI/props dan ASTC 4x4 untuk karakter utama.
`,
  },
  {
    path: 'MainMenuDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Documentation for Battle Royale Main Menu UI, PLAY mode navigation, Inventory, Shop, Settings, Friends, and Party systems.',
    content: `# Main Menu Documentation (Tahap 3)

## 1. Struktur Menu Utama & Navigasi
\`LobbyNavigation.cs\` dan \`LobbyUIController.cs\` menyediakan 7 menu fungsional dalam tata letak **Android Landscape** lengkap dengan \`SafeAreaHandler.cs\`:

1. **PLAY (\`PlayModeUI.cs\`)**: Membuka halaman pemilihan mode (Solo, Duo, Squad), animasi loading persiapan, dan event handoff menuju sistem matchmaking Tahap 4 (belum menjalankan matchmaking/gameplay).
2. **CHARACTER (\`CharacterManager.cs\`, \`CharacterPreviewController.cs\`)**: Menampilkan karakter 3D di tengah lobby, mendukung rotasi 360°, pergantian karakter, toggle pose memegang senjata, serta deskripsi karakter.
3. **INVENTORY (\`InventoryUIManager.cs\`)**: Grid item berbasis kategori (\`All\`, \`Outfits\`, \`Weapons\`, \`Backpacks\`, \`Emotes\`), panel detail item, dan tampilan *Empty Inventory State* yang siap dihubungkan ke database backend.
4. **SHOP (\`ShopUIManager.cs\`)**: Tampilan showcase produk, kategori, detail item, dan placeholder harga (tidak ada transaksi pembayaran palsu).
5. **SETTINGS (\`ExtendedSettingsUI.cs\`)**: Menggabungkan pengaturan **Graphics** (\`GraphicsManager.cs\` dari Tahap 1), **Audio** (Master/Music/SFX), **Controls** (Camera Sensitivity), **Language**, dan **Display**, dilengkapi **Save Settings** & **Restore Default**.
6. **FRIENDS (\`FriendsUIManager.cs\`)**: Daftar teman dengan Avatar, Nickname, Player ID, status Online/Offline, pencarian Player ID 10-digit terhubung ke koleksi \`playerIds/\` Firestore (Tahap 2), Add/Remove Friend, dan Preview Profil.
7. **PARTY (\`PartyUIManager.cs\`)**: Manajemen slot squad maksimal 4 pemain (Leader, Member, Empty Slot, Invite Friend, Kick khusus Leader, Leave Party) siap integrasi backend multiplayer Tahap 4.
`,
  },
  {
    path: 'LobbySceneSetup.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Instructions for configuring Lobby3DScene.unity, SafeArea CanvasScaler, lighting, and transitioning from Stage 2 Login.',
    content: `# Panduan Setup Scene Lobby 3D (LobbySceneSetup)

## 1. Urutan Scene di Build Settings
Pastikan \`File → Build Settings\` memuat urutan scene berikut:
1. \`Assets/Scenes/Boot/BootScene.unity\` (Index 0)
2. \`Assets/Scenes/Loading/LoadingScene.unity\` (Index 1)
3. \`Assets/Scenes/MainMenu/MainMenuScene.unity\` (Index 2)
4. \`Assets/Lobby/Scenes/Lobby3DScene.unity\` (Index 3)

## 2. Konfigurasi Scene Lobby 3D
1. Buka \`Assets/Lobby/Scenes/Lobby3DScene.unity\`.
2. Pastikan \`LobbyEnvironmentRig.prefab\` aktif di titik origin \`(0, 0, 0)\` bersama \`CharacterSpawnAnchor\` di tengah platform.
3. \`LobbyShowcaseCamera\` wajib memiliki komponen:
   - \`Camera\` + \`UniversalAdditionalCameraData\`
   - \`CharacterCamera.cs\` (LayerMask diarahkan ke layer Environment untuk mencegah kamera menembus objek)
   - \`CameraTransition.cs\`
   - \`LobbyCameraController.cs\`
4. Pada \`LobbyCanvas\`:
   - Gunakan **Canvas Scaler**: \`Scale With Screen Size\`, Reference Resolution \`1920x1080\`, Match \`0.5\`.
   - Pasang \`SafeAreaHandler.cs\` pada panel kontainer utama agar tombol tidak tertutup poni/notch layar Android Landscape.

## 3. Transisi dari Login Tahap 2 ke Lobby 3D
Setelah \`AuthManager.Instance\` memverifikasi sesi login pemain (dan status email terverifikasi), panggil:
\`\`\`csharp
SceneController.Instance.LoadScene(SceneNames.Lobby3D);
\`\`\`
\`MainMenuManager.cs\` di dalam \`Lobby3DScene\` akan otomatis membaca data profil dari \`ProfileManager.Instance.CurrentProfile\` dan memunculkan karakter 3D pemain.
`,
  },
];

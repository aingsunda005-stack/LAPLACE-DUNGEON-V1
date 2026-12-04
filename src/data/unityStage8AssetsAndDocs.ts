import { UnityFileRecord } from './unityCSharpScripts';
import { STAGE8_CORE_AUTH_MATCH_GUIDS } from './unityStage8MultiplayerCoreConnAuthMatchScripts';
import { STAGE8_ROOM_PARTY_SYNC_UI_GUIDS } from './unityStage8MultiplayerRoomPartySyncUIScripts';

export const STAGE8_ASSET_GUIDS = {
  NetworkConfigAndroid: 'f8a00000000000000000000000000001',
  UgsServiceConfigExample: 'f8a00000000000000000000000000002',
  NetworkPlayerAvatarPrefab: 'f8a00000000000000000000000000003',
  MultiplayerNetworkRigPrefab: 'f8a00000000000000000000000000004',
} as const;

export const UNITY_STAGE8_ASSETS_AND_DOCS: UnityFileRecord[] = [
  {
    path: 'Assets/Multiplayer/Data/NetworkConfig_Android.asset',
    category: 'URP & Quality',
    language: 'yaml',
    guid: STAGE8_ASSET_GUIDS.NetworkConfigAndroid,
    summary: 'NetworkConfig ScriptableObject tuned for Android bandwidth (20Hz server tick, 15Hz client send, 20s reconnect grace, empty UGS Project ID until configured).',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!114 &11400000
MonoBehaviour:
  m_ObjectHideFlags: 0
  m_Script: {fileID: 11500000, guid: ${STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkConfig}, type: 3}
  m_Name: NetworkConfig_Android
  ugsProjectId: ""
  ugsEnvironmentName: production
  enableUgsLobby: 1
  enableUgsRelay: 1
  preferDedicatedServer: 1
  dedicatedServerAddress: ""
  dedicatedServerPort: 7777
  defaultRegion: 0
  serverTickRateHz: 20
  clientSendRateHz: 15
  positionThresholdMeters: 0.04
  rotationThresholdDegrees: 3
  connectionTimeoutSeconds: 15
  reconnectGraceSeconds: 20
  maxPartyMembers: 4
  maxMovePacketsPerSecond: 30
  maxCombatRequestsPerSecond: 8
  movementSpeedToleranceMultiplier: 1.65
  hostDisconnectPolicy: 0
`,
  },
  {
    path: 'Assets/Multiplayer/Data/UgsServiceConfig.example.json',
    category: 'URP & Quality',
    language: 'json',
    guid: STAGE8_ASSET_GUIDS.UgsServiceConfigExample,
    summary: 'Sanitized UGS & Dedicated Server template (never commit real UgsServiceConfig.local.json or API secrets to GitHub).',
    content: `{
  "ugsProjectId": "YOUR_UNITY_CLOUD_PROJECT_ID",
  "ugsEnvironmentName": "production",
  "enableLobby": true,
  "enableRelay": true,
  "dedicatedServerEndpoint": "",
  "dedicatedServerPort": 7777,
  "notes": "Copy to UgsServiceConfig.local.json locally. Never commit private keys or server tokens."
}
`,
  },
  {
    path: 'Assets/Multiplayer/Prefabs/NetworkPlayerAvatar.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE8_ASSET_GUIDS.NetworkPlayerAvatarPrefab,
    summary: 'NGO Player Prefab combining NetworkObject, PlayerNetworkSync, CharacterNetworkSync, and server-authoritative DamageNetworkSync.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: NetworkPlayerAvatar
  m_TagString: Player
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
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PlayerNetworkSync}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.CharacterNetworkSync}, type: 3}
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.DamageNetworkSync}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
`,
  },
  {
    path: 'Assets/Multiplayer/Prefabs/MultiplayerNetworkRig.prefab',
    category: 'Unity Scene',
    language: 'yaml',
    guid: STAGE8_ASSET_GUIDS.MultiplayerNetworkRigPrefab,
    summary: 'Master persistent multiplayer rig containing NetworkBootstrap, NetworkManagerController, ConnectionManager, RoomManager, PartyManager, and MatchmakingManager.',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100001
GameObject:
  m_ObjectHideFlags: 0
  m_Name: MultiplayerNetworkRig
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
--- !u!114 &100003
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkBootstrap}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
--- !u!114 &100004
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_CORE_AUTH_MATCH_GUIDS.NetworkManagerController}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
--- !u!114 &100005
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_CORE_AUTH_MATCH_GUIDS.ConnectionManager}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
--- !u!114 &100006
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.RoomManager}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
--- !u!114 &100007
MonoBehaviour:
  m_GameObject: {fileID: 100001}
  m_Script: {fileID: 11500000, guid: ${STAGE8_ROOM_PARTY_SYNC_UI_GUIDS.PartyManager}, type: 3}
  networkConfig: {fileID: 11400000, guid: ${STAGE8_ASSET_GUIDS.NetworkConfigAndroid}, type: 2}
`,
  },

  // =========================================================================
  // STAGE 8 DOCUMENTATION (GITHUB-READY)
  // =========================================================================
  {
    path: 'MultiplayerSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Architecture guide for Stage 8 NGO + UGS Multiplayer, Dedicated Server blueprint, and integration with Stages 1–7.',
    content: `# Laplace — Stage 8: Online Multiplayer System

## 1. Arsitektur Client-Server & Server Authority

Seluruh gameplay multiplayer menggunakan **Unity Netcode for GameObjects (NGO)** di atas **Unity Transport (UTP)** dengan pemisahan tegas antara **Client** dan **Authoritative Server** (mendukung UGS Relay P2P Host maupun **Dedicated Server** production):

- **Account & Auth (Tahap 2)**: \`MultiplayerAuthentication.cs\` membaca \`PlayerData\` (Player ID, Nickname, Avatar, Level) dari \`ProfileManager\`. Password tidak pernah disimpan di \`PlayerPrefs\`.
- **Character Sync (Tahap 4)**: \`CharacterNetworkSync.cs\` menyinkronkan kelas RPG (\`warrior\`, \`mage\`, \`archer\`, \`rogue\`), model prefab, level, dan stats ke seluruh pemain.
- **Combat & Damage Authority (Tahap 6)**: \`DamageNetworkSync.cs\` hanya mengirim *intent* serangan ke server (\`RequestAttackServerRpc\`). Server memvalidasi jarak, cooldown, dan menghitung damage via \`DamageCalculator\`.
- **Monster & Boss Authority (Tahap 7)**: \`MonsterNetworkSync.cs\` menonaktifkan AI lokal di client; hanya Server yang mengeksekusi \`MonsterController\`, \`BossPhaseManager\`, HP, kematian, dan distribusi loot.

## 2. Status Layanan Eksternal

\`\`\`
Penting: Game TIDAK mengklaim layanan online aktif sebelum UGS Project ID, Lobby, Relay,
dan endpoint Dedicated Server dikonfigurasi di NetworkConfig_Android.asset & Unity Dashboard.
\`\`\`
`,
  },
  {
    path: 'UGSSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step installation guide for NGO, Unity Transport, UGS Auth, Lobby, and Relay packages + Unity Dashboard linking.',
    content: `# Unity Gaming Services (UGS) & Package Setup Guide

## 1. Paket UPM Wajib (\`Packages/manifest.json\`)

Pastikan seluruh paket berikut terpasang melalui **Window > Package Manager**:
- \`com.unity.netcode.gameobjects\` (\`1.8.1\`) — Netcode for GameObjects (NGO)
- \`com.unity.transport\` (\`2.2.1\`) — Unity Transport (UTP / DTLS)
- \`com.unity.services.core\` (\`1.12.5\`) — UGS Core SDK
- \`com.unity.services.authentication\` (\`3.3.1\`) — UGS Authentication
- \`com.unity.services.lobby\` (\`1.2.2\`) — UGS Lobby (Matchmaking & Room)
- \`com.unity.services.relay\` (\`1.1.1\`) — UGS Relay (NAT Traversal)

## 2. Langkah Konfigurasi Eksternal di Unity Dashboard

1. Buka [cloud.unity.com](https://cloud.unity.com) dan buat/pilih Project **Laplace**.
2. Di Unity Editor: **Edit > Project Settings > Services**, klik **Link Project ID**.
3. Di Unity Dashboard, aktifkan secara eksplisit:
   - **Authentication** (Anonymous + Custom ID / Firebase Token exchange)
   - **Lobby** (aktifkan Query Index \`S1\` untuk filter Region)
   - **Relay** (aktifkan region \`ap-southeast\`, \`us-east\`, \`eu-west\`)
4. Isi \`ugsProjectId\` dan \`ugsEnvironmentName\` pada \`Assets/Multiplayer/Data/NetworkConfig_Android.asset\`.
5. Jangan pernah meng-commit \`UgsServiceConfig.local.json\` atau Service Account Secret ke GitHub.
`,
  },
  {
    path: 'RelayAndServerGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Guide for configuring UGS Relay DTLS allocations and deploying Dedicated Server Linux Headless builds.',
    content: `# UGS Relay & Dedicated Server Architecture Guide

## 1. UGS Relay Mode (Host / Client Android)
- \`RoomCreator.cs\` memanggil \`RelayService.Instance.CreateAllocationAsync()\` dan menyimpan \`RelayJoinCode\` ke Lobby member data.
- \`RoomJoiner.cs\` memanggil \`RelayService.Instance.JoinAllocationAsync()\` dan mengisi \`UnityTransport.SetRelayServerData(new RelayServerData(alloc, "dtls"))\`.

## 2. Dedicated Server Production Mode
1. Di Unity Build Settings, pilih target **Dedicated Server (Linux x86_64)** atau definisikan compile symbol \`DEDICATED_SERVER\`.
2. \`NetworkBootstrap.cs\` mendeteksi \`IsDedicatedServerBuild\` dan melewati UI client.
3. Jalankan \`NetworkManagerController.StartDedicatedServer()\` pada port UDP \`7777\` dengan firewall UDP terbuka.
4. Isi \`dedicatedServerAddress\` dan \`dedicatedServerPort\` pada \`NetworkConfig_Android.asset\` (atau ambil dinamis dari Matchmaker).
`,
  },
  {
    path: 'NetworkConfigGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Android tick-rate tuning, threshold compression, interpolation, reconnect timer, and rate-limiting settings.',
    content: `# Network Configuration & Android Optimization Guide

| Parameter | Nilai Default Android | Tujuan |
| :--- | :---: | :--- |
| \`serverTickRateHz\` | \`20 Hz\` | Menyeimbangkan akurasi AI Boss dan beban CPU server |
| \`clientSendRateHz\` | \`15 Hz\` | Menghemat baterai dan kuota seluler perangkat Android low-end |
| \`positionThresholdMeters\` | \`0.04 m\` | Tidak mengirim paket posisi jika karakter diam |
| \`rotationThresholdDegrees\` | \`3.0°\` | Mengurangi noise rotasi analog joystick |
| \`connectionTimeoutSeconds\` | \`15 s\` | Mendeteksi koneksi gagal lebih cepat |
| \`reconnectGraceSeconds\` | \`20 s\` | Memberi waktu pemulihan room sebelum slot dibersihkan |
| \`maxMovePacketsPerSecond\` | \`30\` | Rate limiter anti-flood paket movement |
| \`maxCombatRequestsPerSecond\` | \`8\` | Rate limiter anti-spam skill/attack |
`,
  },
  {
    path: 'MultiplayerSecurityGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Security rules covering server-authoritative combat, anti-speedhack validation, room/party ownership, and secret hygiene.',
    content: `# Multiplayer Security Architecture

1. **Zero Client Damage Trust**: Client hanya mengirim \`RequestAttackServerRpc(targetNetworkId, attackKind, aimDir)\`. Seluruh perhitungan damage, critical, block break, dan loot dijalankan di Server.
2. **Movement Anti-Cheat**: \`NetworkValidator.ValidateMovementStep()\` memeriksa jarak perpindahan per frame dan me-rollback posisi jika melewati kecepatan maksimum kelas.
3. **Rate Limiting**: Request movement dan combat dibatasi per-client menggunakan sliding window di server.
4. **Room & Party Ownership**: Hanya \`RoomOwner\` yang dapat Kick/Close Room, dan hanya \`PartyLeader\` yang dapat Invite/Kick/Disband.
5. **Credential Hygiene**: Password tidak pernah disimpan di \`PlayerPrefs\`; komunikasi token akun menggunakan HTTPS/TLS, dan secret layanan tidak masuk GitHub.
`,
  },
  {
    path: 'MultiplayerTestingGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: '15-step Two-Client verification matrix with ParrelSync / dual Android devices and diagnostic log checks.',
    content: `# Panduan Pengujian Multiplayer (Minimal 2 Client)

Gunakan **ParrelSync** (2 Unity Editor), build Windows + Android APK, atau mode **Dual Live WebSocket Client** di tab *Multiplayer Online* pada Studio Web.

## Checklist 15 Skenario Pengujian

1. **Login 2 Akun Berbeda**: Client A & B login dengan Player ID dan Nickname unik -> log \`[NET-INFO] Authenticated\`.
2. **Create Room**: Client A membuat room (Public/Private + Dungeon + Difficulty) -> dapatkan 6-digit \`Room ID\`.
3. **Join via Room ID**: Client B memasukkan \`Room ID\` (+ password jika Private) -> cek Room Full / Not Found / Wrong Password handling.
4. **Visibility Antar Pemain**: Client A dan B melihat avatar dan label nama satu sama lain di Dungeon.
5. **Sinkronisasi Gerak**: Gerakkan Client A -> pastikan di layar Client B gerakan halus (interpolasi, tanpa teleport).
6. **Ganti Karakter (Tahap 4)**: Client B mengganti kelas ke Mage/Rogue -> model dan stats di Client A ikut berubah.
7. **Co-op Melawan Monster**: Kedua client mendekati Elite Warden / Crypt Ghoul -> AI berjalan sinkron dari Server.
8. **Dual Attack**: Client A & B menyerang monster bersamaan -> Server memvalidasi jarak dan cooldown masing-masing.
9. **Konsistensi HP Monster**: Verifikasi angka HP dan damage popup identik di kedua client.
10. **Boss Synchronization**: Uji transisi Phase 1 -> 2 -> 3 & Enrage pada Final Boss Malakor beserta loot drop anti-duplikat.
11. **Party Invitation**: Buat party di Client A -> Invite Client B -> Accept -> Ready Check -> kirim Party Chat.
12. **Simulasi Putus Koneksi**: Putuskan jaringan Client B -> status berubah ke \`Reconnecting\` dengan timer 20 detik.
13. **Reconnect Recovery**: Hubungkan kembali Client B sebelum timer habis -> posisi, karakter, dan room pulih tanpa duplikasi objek.
14. **Player Disconnect**: Biarkan grace timer habis atau Leave Room -> player count berkurang dan daftar party diperbarui.
15. **Host Disconnect**: Putuskan Host (Client A) -> verifikasi apakah kepemimpinan bermigrasi atau room ditutup aman sesuai \`HostMigrationPolicy\`.
`,
  },
];

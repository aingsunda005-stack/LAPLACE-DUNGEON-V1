import { UnityFileRecord } from './unityCSharpScripts';

export const UNITY_STAGE5_DOCS: UnityFileRecord[] = [
  {
    path: 'WorldSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Comprehensive architecture overview for Stage 5 World & Dungeon System (27 scripts, scenes, materials, and Firestore persistence).',
    content: `# World & Dungeon System Documentation (Tahap 5)

Sistem **World & Dungeon 3D Fantasy Action RPG** untuk project Unity URP Android Landscape (\`com.laplace.game\`). Arsitektur ini menghubungkan karakter terpilih dari **Tahap 4** ke dalam dungeon modular yang dapat dieksplorasi secara bebas dengan sistem ruangan, lorong, pintu, jebakan, peti harta karun, ruangan rahasia, pencahayaan dinamis, fog, minimap, dan penyimpanan progres.

---

## 1. Struktur Folder Assets/World & Scripts/WorldSystem

\`\`\`text
Assets/
├── Scenes/Dungeon/DungeonScene.unity (Build Index 4)
├── Scripts/WorldSystem/
│   ├── Core/         (WorldManager, DungeonManager, DungeonData)
│   ├── Rooms/        (RoomManager, RoomController, RoomTrigger)
│   ├── Corridors/    (CorridorController)
│   ├── Doors/        (DoorController, DoorInteraction)
│   ├── Treasure/     (TreasureChest, TreasureRoomManager, TreasureReward)
│   ├── Traps/        (TrapController, TrapTrigger, TrapDamage)
│   ├── Secrets/      (SecretRoomManager, HiddenDoorController)
│   ├── Environment/  (DungeonLighting, DungeonFog, DungeonEnvironment)
│   ├── Minimap/      (MiniMapController, MiniMapRenderer, FogOfWarController)
│   ├── Interaction/  (WorldInteraction, InteractionDetector)
│   └── SaveSystem/   (DungeonSaveManager, DungeonProgressData)
└── World/
    ├── Data/         (DungeonData_CrimsonCrypt.asset, DungeonData_SunkenSanctum.asset)
    ├── Materials/    (10 Material URP dengan GPU Instancing)
    ├── Animations/   (DungeonDoorAnimator, TreasureChestAnimator, HiddenDoorAnimator)
    └── Prefabs/      (Rooms, Corridors, Doors, Treasure, Traps, LightingRig)
\`\`\`

---

## 2. Alur Integrasi Antar-Tahap

1. **Tahap 2 (Akun Online)**: \`DungeonSaveManager\` menyinkronkan \`DungeonProgressData\` ke dokumen Cloud Firestore \`users/{uid}/dungeonProgress/{dungeonId}\`. Aturan keamanan memblokir pengurangan daftar \`openedChestIds\` sehingga loot satu kali tidak dapat diduplikasi.
2. **Tahap 3 & 4 (Karakter 3D RPG)**: \`WorldManager\` memanggil \`CharacterManager.Instance.ActiveCharacterController\` untuk menempatkan karakter terpilih (Warrior, Mage, Archer, atau Rogue) di **Starting Room** atau checkpoint terakhir.
3. **Interaksi Trap & HealthSystem**: \`TrapDamage.cs\` membaca \`CharacterStats.Defense\` lalu memanggil \`HealthSystem.ApplyDamage(rawDamage, defense)\` dan memicu animasi HitReaction atau Respawn Checkpoint jika HP mencapai 0.
`,
  },
  {
    path: 'DungeonSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Step-by-step Unity Editor guide to assemble DungeonScene.unity, assign DungeonData ScriptableObjects, and test Android builds.',
    content: `# Panduan Setup Dungeon Scene (Tahap 5)

## 1. Memverifikasi Build Settings
1. Buka **File → Build Settings**.
2. Pastikan scene \`Assets/Scenes/Dungeon/DungeonScene.unity\` terdaftar pada **Build Index 4** setelah \`Lobby3DScene.unity\` (Index 3).
3. Verifikasi \`SceneNames.Dungeon\` bernilai \`"DungeonScene"\`.

## 2. Menyiapkan Prefab Modular di Scene
1. Tarik prefab \`Assets/World/Prefabs/Rooms/Room_Starting.prefab\` ke posisi \`(0, 0, 0)\`.
2. Hubungkan antar-ruangan menggunakan prefab dari \`Assets/World/Prefabs/Corridors/\` (\`Straight\`, \`Corner\`, \`TJunction\`, \`Cross\`).
3. Tempatkan prefab pintu dari \`Assets/World/Prefabs/Doors/\` di antara ambang pintu dengan dinding pengapit (jamb) kiri dan kanan yang solid.
4. Pasang \`DungeonLightingRig.prefab\` lalu daftarkan daftar \`RoomController\` ke \`RoomManager\`.

## 3. Menghubungkan Karakter Tahap 4
- Pastikan prefab pemain memiliki tag \`Player\`, komponen \`CharacterController\`, \`HealthSystem\`, \`CharacterStats\`, dan \`WorldInteraction\`.
- Saat menekan tombol **Play**, \`WorldManager\` akan memicu \`DungeonData\` aktif dan memposisikan pemain menghadap koridor utama.
`,
  },
  {
    path: 'RoomSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Reference covering the 8 Dungeon Room archetypes, 6 Corridor shapes, Door types, and Secret Room workflow.',
    content: `# Dokumentasi Room, Corridor & Door System (Tahap 5)

## 1. Delapan Tipe Ruangan (\`RoomType\`)
- **StartingRoom**: Titik awal dungeon yang otomatis terungkap di MiniMap dan memiliki Checkpoint default.
- **CombatRoom**: Ruangan taktis luas (14x14m) siap untuk penempatan musuh pada tahap Combat berikutnya.
- **PuzzleRoom**: Ruangan uji rune dengan pelat tekan dan jalur bercabang.
- **TreasureRoom**: Ruang brankas bercahaya emas (\`TreasureGold\`) berisi peti Common–Legendary.
- **BossRoomPlaceholder**: Ruang tahta luas (18x18m) dengan pencahayaan dramatis merah (\`BossArenaRed\`) tanpa AI boss aktif.
- **SecretRoom**: Ruang tersembunyi di balik dinding palsu (\`HiddenDoorController.cs\`).
- **SafeRoom**: Sanctuary biru tenang (\`SafeSanctuaryBlue\`) dengan Checkpoint aman.
- **ExitRoom**: Gerbang akhir dungeon yang memicu \`DungeonManager.CompleteDungeonExit()\`.

## 2. Enam Bentuk Lorong (\`CorridorShapeType\`)
- \`Straight\`, \`Corner\`, \`TJunction\`, \`CrossJunction\`, \`Narrow\`, dan \`Wide\`. Lebar bersih minimum dipertahankan \`>= 3.6–4.0m\` agar kamera third-person dan gerak karakter Android tetap nyaman tanpa terjepit.

## 3. Tujuh Tipe Pintu (\`DungeonDoorType\`)
- \`WoodenDoor\`, \`StoneDoor\`, \`AncientDoor\`, \`LockedDoor\`, \`KeyDoor\`, \`TreasureDoor\`, dan \`SecretDoor\`. Pintu terkunci mengonsumsi 1 **Dungeon Key** saat berinteraksi melalui \`DoorInteraction.cs\`.
`,
  },
  {
    path: 'TrapSystemDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Specification for the 7 modular dungeon traps, telegraph states, cooldown intervals, and HealthSystem defense formula.',
    content: `# Dokumentasi Trap & Hazard System (Tahap 5)

## 1. Tujuh Jenis Jebakan (\`DungeonTrapType\`)
1. **SpikeTrap**: Duri lantai yang muncul berkala setelah jeda *telegraph* 0.45 detik.
2. **PressurePlate**: Pemicu mekanis saat diinjak oleh \`TrapTrigger\`.
3. **FallingRock**: Bahaya reruntuhan dengan indikator peringatan lantai.
4. **DartTrap**: Peluncur panah cepat dari celah dinding lorong.
5. **FireTrap**: Semburan api berkala dari brazier.
6. **PoisonGasTrap**: Zona kabut beracun dengan tick cooldown \`hitCooldownSeconds\`.
7. **MovingPlatform**: Platform bergerak bolak-balik menggunakan interpolasi ping-pong.

## 2. Siklus State & Damage Formula
Setiap jebakan mengikuti state machine \`Armed → Telegraphing → Active → Cooldown\`. Saat mengenai pemain, \`TrapDamage.cs\` memanggil \`HealthSystem.ApplyDamage(rawDamage, characterStats.Defense)\` dengan mitigasi \`Defense / (Defense + 180)\` yang konsisten dengan Tahap 4.
`,
  },
  {
    path: 'MiniMapDocumentation.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Guide to MiniMapController, MiniMapRenderer, FogOfWarController, and Expand Map / Rotation modes.',
    content: `# Dokumentasi MiniMap & Fog of War (Tahap 5)

## 1. Komponen Utama
- **MiniMapController**: Melacak transformasi dan arah hadap (yaw) pemain setiap frame, menyediakan toggle **Expand / Collapse** serta mode **Fixed vs Rotate With Player**.
- **MiniMapRenderer**: Menampilkan siluet setiap ruangan, koridor penghubung, penanda **Treasure**, **Checkpoint**, **Secret Room**, dan **Exit** lengkap dengan panah arah pemain.
- **FogOfWarController**: Mengungkap grid eksplorasi berdasarkan radius pandang (\`explorationRadius\`) dan menandai \`discoveredRoomIds\` saat pemain memasuki ruangan baru.

## 2. Persistensi Fog of War
Daftar ruangan dan secret chamber yang sudah terbuka disimpan oleh \`DungeonSaveManager\` sehingga pemain tidak kehilangan progres peta saat melanjutkan dungeon.
`,
  },
  {
    path: 'EnvironmentSetupGuide.md',
    category: 'GitHub & Docs',
    language: 'markdown',
    summary: 'Android URP lighting, fog, GPU Instancing materials, LODGroup culling, and atmospheric particle optimization guide.',
    content: `# Panduan Environment, Lighting & Optimasi Android (Tahap 5)

## 1. Sepuluh Material URP Standar
Seluruh material di \`Assets/World/Materials/\` (\`StoneWall\`, \`AncientStone\`, \`DungeonFloor\`, \`WoodenDoor\`, \`MetalGate\`, \`MossyStone\`, \`Crystal\`, \`TreasureGold\`, \`AncientRune\`, \`LavaSurface\`) mengaktifkan \`m_EnableInstancingVariants: 1\` agar batching GPU pada chipset mobile Android berjalan optimal.

## 2. Lighting & Area Fog
- **DungeonLighting.cs**: Memadukan ambient lighting per area (\`CryptStandard\`, \`TreasureGold\`, \`BossArenaRed\`, \`LavaChamberWarm\`, \`SecretArcaneViolet\`, \`SafeSanctuaryBlue\`, \`ExitMoonlight\`) dengan animasi flicker obor yang hemat *point light budget*.
- **DungeonFog.cs**: Menggunakan \`FogMode.ExponentialSquared\` yang melakukan transisi halus antar-ruangan untuk mempertahankan kedalaman atmosferik dan menyembunyikan jarak culling pada Android.

## 3. LOD & Occlusion
Setiap prefab ruangan dan koridor menyertakan komponen \`LODGroup\` dan \`BoxCollider\` modular agar Unity Occlusion Culling serta quality preset Low/Medium/High dari Tahap 1 bekerja tanpa hambatan frame rate.
`,
  },
];

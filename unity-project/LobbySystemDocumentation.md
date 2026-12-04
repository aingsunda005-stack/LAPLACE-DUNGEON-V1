# Lobby System Documentation (Tahap 3)

## 1. Arsitektur Modular 3D Lobby
Sistem Lobby 3D dibangun terpisah dari logika gameplay sehingga ringan dijalankan di Android serta mudah dihubungkan dengan sistem akun (Tahap 2) dan matchmaking (Tahap 4):

- **`LobbyManager.cs`**: Koordinator utama yang menghubungkan `LobbyNavigation`, `LobbyCameraController`, `CharacterManager`, `LobbyEnvironmentManager`, dan `LobbyLightingController` melalui event tanpa ketergantungan siklik.
- **`LobbyEnvironmentManager.cs`**: Mengatur platform 3D, LOD bias per preset kualitas (`Low` / `Medium` / `High`), GPU Instancing pada objek dekoratif, serta **Object Pooling** untuk sistem partikel atmosfer.
- **`BackgroundAnimationController.cs`**: Menggerakkan rotasi Skybox (`_Rotation`), pergerakan awan secara real-time, dan animasi properti latar belakang tanpa alokasi memori per-frame.
- **`LobbyLightingController.cs`**: Mengatur pencahayaan 3 titik (Directional Key Light, Trilight Ambient Sky/Equator/Ground, dan Tactical Rim Light) yang menyesuaikan otomatis dengan `GraphicsManager` (Tahap 1).

## 2. Sistem Kamera 3D (`Camera/`)
- **`LobbyCameraController.cs`**: Menyediakan preset kamera otomatis ketika berpindah menu (`Home`, `Character`, `Party`, `PlayModeSelect`).
- **`CharacterCamera.cs`**: Mengimplementasikan smoothing eksponensial (`Mathf.Exp`), kontrol zoom, serta `Physics.SphereCast` anti-clipping agar kamera tidak pernah menembus lantai atau dinding environment.
- **`CameraTransition.cs`**: Interpolasi Field of View (FOV) sinematik saat berpindah fokus kamera.

## 3. Optimasi Android URP
- Nonaktifkan Real-time GI & Post-processing berat secara default pada `LobbyLightingSettings.lighting`.
- Gunakan `LODGroup` pada prefab karakter dan environment.
- Gunakan Object Pooling untuk seluruh `ParticleSystem` di lobby.
- Kompresi tekstur Android: ASTC 6x6 untuk UI/props dan ASTC 4x4 untuk karakter utama.

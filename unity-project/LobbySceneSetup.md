# Panduan Setup Scene Lobby 3D (LobbySceneSetup)

## 1. Urutan Scene di Build Settings
Pastikan `File → Build Settings` memuat urutan scene berikut:
1. `Assets/Scenes/Boot/BootScene.unity` (Index 0)
2. `Assets/Scenes/Loading/LoadingScene.unity` (Index 1)
3. `Assets/Scenes/MainMenu/MainMenuScene.unity` (Index 2)
4. `Assets/Lobby/Scenes/Lobby3DScene.unity` (Index 3)

## 2. Konfigurasi Scene Lobby 3D
1. Buka `Assets/Lobby/Scenes/Lobby3DScene.unity`.
2. Pastikan `LobbyEnvironmentRig.prefab` aktif di titik origin `(0, 0, 0)` bersama `CharacterSpawnAnchor` di tengah platform.
3. `LobbyShowcaseCamera` wajib memiliki komponen:
   - `Camera` + `UniversalAdditionalCameraData`
   - `CharacterCamera.cs` (LayerMask diarahkan ke layer Environment untuk mencegah kamera menembus objek)
   - `CameraTransition.cs`
   - `LobbyCameraController.cs`
4. Pada `LobbyCanvas`:
   - Gunakan **Canvas Scaler**: `Scale With Screen Size`, Reference Resolution `1920x1080`, Match `0.5`.
   - Pasang `SafeAreaHandler.cs` pada panel kontainer utama agar tombol tidak tertutup poni/notch layar Android Landscape.

## 3. Transisi dari Login Tahap 2 ke Lobby 3D
Setelah `AuthManager.Instance` memverifikasi sesi login pemain (dan status email terverifikasi), panggil:
```csharp
SceneController.Instance.LoadScene(SceneNames.Lobby3D);
```
`MainMenuManager.cs` di dalam `Lobby3DScene` akan otomatis membaca data profil dari `ProfileManager.Instance.CurrentProfile` dan memunculkan karakter 3D pemain.

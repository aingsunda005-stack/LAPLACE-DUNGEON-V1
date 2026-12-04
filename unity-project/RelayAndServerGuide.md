# UGS Relay & Dedicated Server Architecture Guide

## 1. UGS Relay Mode (Host / Client Android)
- `RoomCreator.cs` memanggil `RelayService.Instance.CreateAllocationAsync()` dan menyimpan `RelayJoinCode` ke Lobby member data.
- `RoomJoiner.cs` memanggil `RelayService.Instance.JoinAllocationAsync()` dan mengisi `UnityTransport.SetRelayServerData(new RelayServerData(alloc, "dtls"))`.

## 2. Dedicated Server Production Mode
1. Di Unity Build Settings, pilih target **Dedicated Server (Linux x86_64)** atau definisikan compile symbol `DEDICATED_SERVER`.
2. `NetworkBootstrap.cs` mendeteksi `IsDedicatedServerBuild` dan melewati UI client.
3. Jalankan `NetworkManagerController.StartDedicatedServer()` pada port UDP `7777` dengan firewall UDP terbuka.
4. Isi `dedicatedServerAddress` dan `dedicatedServerPort` pada `NetworkConfig_Android.asset` (atau ambil dinamis dari Matchmaker).

# Unity Gaming Services (UGS) & Package Setup Guide

## 1. Paket UPM Wajib (`Packages/manifest.json`)

Pastikan seluruh paket berikut terpasang melalui **Window > Package Manager**:
- `com.unity.netcode.gameobjects` (`1.8.1`) — Netcode for GameObjects (NGO)
- `com.unity.transport` (`2.2.1`) — Unity Transport (UTP / DTLS)
- `com.unity.services.core` (`1.12.5`) — UGS Core SDK
- `com.unity.services.authentication` (`3.3.1`) — UGS Authentication
- `com.unity.services.lobby` (`1.2.2`) — UGS Lobby (Matchmaking & Room)
- `com.unity.services.relay` (`1.1.1`) — UGS Relay (NAT Traversal)

## 2. Langkah Konfigurasi Eksternal di Unity Dashboard

1. Buka [cloud.unity.com](https://cloud.unity.com) dan buat/pilih Project **Laplace**.
2. Di Unity Editor: **Edit > Project Settings > Services**, klik **Link Project ID**.
3. Di Unity Dashboard, aktifkan secara eksplisit:
   - **Authentication** (Anonymous + Custom ID / Firebase Token exchange)
   - **Lobby** (aktifkan Query Index `S1` untuk filter Region)
   - **Relay** (aktifkan region `ap-southeast`, `us-east`, `eu-west`)
4. Isi `ugsProjectId` dan `ugsEnvironmentName` pada `Assets/Multiplayer/Data/NetworkConfig_Android.asset`.
5. Jangan pernah meng-commit `UgsServiceConfig.local.json` atau Service Account Secret ke GitHub.

# Laplace — Stage 8: Online Multiplayer System

## 1. Arsitektur Client-Server & Server Authority

Seluruh gameplay multiplayer menggunakan **Unity Netcode for GameObjects (NGO)** di atas **Unity Transport (UTP)** dengan pemisahan tegas antara **Client** dan **Authoritative Server** (mendukung UGS Relay P2P Host maupun **Dedicated Server** production):

- **Account & Auth (Tahap 2)**: `MultiplayerAuthentication.cs` membaca `PlayerData` (Player ID, Nickname, Avatar, Level) dari `ProfileManager`. Password tidak pernah disimpan di `PlayerPrefs`.
- **Character Sync (Tahap 4)**: `CharacterNetworkSync.cs` menyinkronkan kelas RPG (`warrior`, `mage`, `archer`, `rogue`), model prefab, level, dan stats ke seluruh pemain.
- **Combat & Damage Authority (Tahap 6)**: `DamageNetworkSync.cs` hanya mengirim *intent* serangan ke server (`RequestAttackServerRpc`). Server memvalidasi jarak, cooldown, dan menghitung damage via `DamageCalculator`.
- **Monster & Boss Authority (Tahap 7)**: `MonsterNetworkSync.cs` menonaktifkan AI lokal di client; hanya Server yang mengeksekusi `MonsterController`, `BossPhaseManager`, HP, kematian, dan distribusi loot.

## 2. Status Layanan Eksternal

```
Penting: Game TIDAK mengklaim layanan online aktif sebelum UGS Project ID, Lobby, Relay,
dan endpoint Dedicated Server dikonfigurasi di NetworkConfig_Android.asset & Unity Dashboard.
```

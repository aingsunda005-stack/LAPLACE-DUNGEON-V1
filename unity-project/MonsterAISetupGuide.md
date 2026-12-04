# Monster AI Setup Guide

1. Tempatkan prefab `Assets/Monsters/Prefabs/MonsterSpawnRig.prefab` di dalam `DungeonScene.unity`.
2. Buat GameObject `SpawnPoint_Room01`, pasang `MonsterSpawnPoint.cs`, lalu assign `MonsterData_CryptGhoul.asset` dan waypoint patroli.
3. Masukkan setiap `MonsterSpawnPoint` ke daftar `spawnPoints` pada `MonsterSpawnManager`.
4. Pastikan player memiliki Tag `Player` dan komponen `DamageReceiver` (Tahap 6).

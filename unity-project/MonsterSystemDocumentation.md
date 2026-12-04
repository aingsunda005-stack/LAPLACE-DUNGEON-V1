# Tahap 7 — Monster & Boss AI System Documentation

Arsitektur modular Monster & Boss AI Action RPG 3D untuk **Laplace** (Unity 2022.3 LTS · URP · Android Landscape).

## 1. Integrasi Antar Tahap
- **Tahap 4 (Character System)**: Monster XP Drop memanggil `CharacterEXPSystem.GrantExperience()`. Serangan monster mengurangi HP pemain melalui `DamageReceiver` + `HealthSystem`.
- **Tahap 5 (World & Dungeon System)**: `MonsterManager` terhubung ke `DungeonManager`, `RoomController`, dan `DoorController` untuk mengunci pintu Boss Room saat encounter berlangsung dan memicu `CompleteDungeon()` setelah Final Boss kalah.
- **Tahap 6 (Combat System)**: Seluruh damage keluar/masuk monster diproses lewat `DamageCalculator.CalculateDamage()` dengan dukungan Block, Guard Break, Stagger, Critical Hit, dan Hit Event deduplication.

## 2. Optimasi Android
- **AI Tick Interval**: `MonsterAIData.aiTickIntervalSeconds` (default `0.1s`) mengurangi beban CPU dibanding kalkulasi pathfinding setiap frame.
- **Object Pooling**: `MonsterSpawnManager` menggunakan pool per `monsterId` dan membatasi jumlah monster aktif (`maxConcurrentMonsters = 18`).
- **Animator Culling & LOD**: `AnimatorCullingMode.CullUpdateTransforms` dan `LODGroup` di setiap prefab monster.

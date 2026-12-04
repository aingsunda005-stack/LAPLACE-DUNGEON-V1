# NavMesh Setup Guide (Dungeon & Corridor)

1. Gunakan konfigurasi pada `Assets/Monsters/NavMesh/NavMeshConfig_AndroidDungeon.asset` (`agentRadius: 0.48`, `agentHeight: 1.95`, `agentSlope: 42`).
2. Tandai seluruh lantai Room & Corridor prefab Tahap 5 sebagai **Navigation Static (Walkable)** dan dinding/pilar sebagai **Not Walkable**.
3. Pastikan `DoorController` memasang `NavMeshObstacle (Carve = true)` saat pintu terkunci sehingga monster tidak menembus pintu tertutup.

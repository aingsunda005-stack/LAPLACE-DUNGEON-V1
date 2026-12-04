# Multiplayer Security Architecture

1. **Zero Client Damage Trust**: Client hanya mengirim `RequestAttackServerRpc(targetNetworkId, attackKind, aimDir)`. Seluruh perhitungan damage, critical, block break, dan loot dijalankan di Server.
2. **Movement Anti-Cheat**: `NetworkValidator.ValidateMovementStep()` memeriksa jarak perpindahan per frame dan me-rollback posisi jika melewati kecepatan maksimum kelas.
3. **Rate Limiting**: Request movement dan combat dibatasi per-client menggunakan sliding window di server.
4. **Room & Party Ownership**: Hanya `RoomOwner` yang dapat Kick/Close Room, dan hanya `PartyLeader` yang dapat Invite/Kick/Disband.
5. **Credential Hygiene**: Password tidak pernah disimpan di `PlayerPrefs`; komunikasi token akun menggunakan HTTPS/TLS, dan secret layanan tidak masuk GitHub.

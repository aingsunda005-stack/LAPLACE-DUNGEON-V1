# Monster Loot System Documentation

## Tingkatan Rarity
1. **Common** (Abu-abu)
2. **Uncommon** (Hijau)
3. **Rare** (Biru)
4. **Epic** (Ungu)
5. **Legendary** (Emas)

- **Anti-Duplicate Drop**: `MonsterLootManager._lootGrantedForDeath` menjamin satu kematian hanya menjatuhkan loot dan EXP tepat satu kali.
- **Kesiapan Server Validation**: Setiap drop menghasilkan `ServerValidationPayload` (`monsterId|itemId|rarity|qty|gold|exp`) siap kirim ke Cloud Functions saat integrasi Inventory & Economy online diterapkan.

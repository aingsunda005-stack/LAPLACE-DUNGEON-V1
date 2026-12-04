# Panduan Konfigurasi Loot & Rarity (Tahap 9)

## 1. Skala Rarity (`RarityTable_Default.asset`)
| Rarity | Drop Prob. | Stat Multiplier | Upgrade Cap | Aura VFX |
| :--- | :---: | :---: | :---: | :---: |
| Common | 48.0% | 1.00x | +5 | Tidak |
| Uncommon | 27.0% | 1.18x | +8 | Tidak |
| Rare | 14.0% | 1.40x | +12 | Biru |
| Epic | 7.0% | 1.72x | +15 | Ungu |
| Legendary | 3.2% | 2.15x | +18 | Emas |
| Mythic | 0.8% | 2.65x | +20 | Merah Crimson |

## 2. Mode Distribusi Loot Multiplayer
- **PersonalLoot**: Setiap anggota party mendapat roll drop pribadi terpisah yang langsung dikunci ke `assignedPlayerId`.
- **PartyLoot**: Drop tersedia untuk seluruh anggota party di area dungeon dan diklaim dengan guard anti-duplikasi server.
- **RoundRobin**: Server memutar cursor giliran pemain dalam party secara deterministik.
- **NeedGreed**: Anggota party mengirim vote `Need`, `Greed`, atau `Pass` melalui `LootNetworkSync.SubmitVoteServerRpc()`.

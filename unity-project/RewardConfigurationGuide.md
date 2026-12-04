# RewardConfigurationGuide — Treasure, Daily & Quest Rewards

## 1. Treasure Chest (7 Tier)
Dikonfigurasi di `RewardData_EconomyTables.asset`:
`Normal`, `Rare`, `Epic`, `Legendary`, `DungeonCompletion`, `SecretRoom`, dan `Boss`.

## 2. Daily Reward (Siklus 7 Hari — UTC Server Clock)
- Hari 1: 400 Gold
- Hari 2: 600 Gold + 3x Arcane Enhancement Stone
- Hari 3: 5x Crimson Vitality Flask + 3x Astral Mana Elixir
- Hari 4: 950 Gold
- Hari 5: 6x Arcane Enhancement Stone + 2x Sovereign Protection Sigil
- Hari 6: 85 Diamond
- Hari 7: Rare Equipment Chest (1,200 Gold + 40 Diamond + Valiant Sanctum Cuirass)

Jika pemain melewatkan 1 hari penuh (UTC), `evaluateDailyClaimStatus` otomatis me-reset streak ke Hari 1.

## 3. Quest Reward Integration (`IQuestCompletionProvider`)
`QuestRewardManager` tidak pernah memalsukan quest selesai. Hadiah hanya dicairkan jika `IsQuestCompletedOnServer(questId)` mengembalikan `true` dari server.

# Boss & Mini Boss System Documentation

## State Machine Boss
`BossIdle -> BossIntro -> BossPhase1 -> BossPhase2 -> BossPhase3 -> BossEnrage -> BossDefeated`

- **Telegraph Jelas**: Setiap serangan spesial memunculkan indikator area di lantai sebelum impact sehingga pemain Android memiliki waktu reaksi `0.85s – 1.15s`.
- **Phase Invulnerability**: Saat transisi fase, `BossPhaseManager` mengaktifkan `MonsterDefenseAI.SetInvulnerable(true)` sementara agar tidak rusak oleh burst damage berlebih sebelum animasi transisi selesai.
- **Boss Room Lock**: `MonsterManager.SetBossDoorsLocked(true)` mengunci pintu ruangan hingga Mini Boss atau Final Boss kalah.

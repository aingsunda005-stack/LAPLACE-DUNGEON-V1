# Dokumentasi Trap & Hazard System (Tahap 5)

## 1. Tujuh Jenis Jebakan (`DungeonTrapType`)
1. **SpikeTrap**: Duri lantai yang muncul berkala setelah jeda *telegraph* 0.45 detik.
2. **PressurePlate**: Pemicu mekanis saat diinjak oleh `TrapTrigger`.
3. **FallingRock**: Bahaya reruntuhan dengan indikator peringatan lantai.
4. **DartTrap**: Peluncur panah cepat dari celah dinding lorong.
5. **FireTrap**: Semburan api berkala dari brazier.
6. **PoisonGasTrap**: Zona kabut beracun dengan tick cooldown `hitCooldownSeconds`.
7. **MovingPlatform**: Platform bergerak bolak-balik menggunakan interpolasi ping-pong.

## 2. Siklus State & Damage Formula
Setiap jebakan mengikuti state machine `Armed → Telegraphing → Active → Cooldown`. Saat mengenai pemain, `TrapDamage.cs` memanggil `HealthSystem.ApplyDamage(rawDamage, characterStats.Defense)` dengan mitigasi `Defense / (Defense + 180)` yang konsisten dengan Tahap 4.

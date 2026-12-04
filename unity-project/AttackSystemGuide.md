# Panduan Basic, Heavy, Combo, Dodge & Block System (Tahap 6)

## 1. Basic & Combo Attack Per Class
| Class | Step 1 | Step 2 | Step 3 (Finisher) | Range |
| :--- | :--- | :--- | :--- | :---: |
| **Warrior** | Slash 1 | Slash 2 | Heavy Finisher | 3.1m |
| **Mage** | Magic Shot 1 | Magic Shot 2 | Arcane Burst | 13.5m |
| **Archer** | Quick Shot 1 | Quick Shot 2 | Charged Arrow | 16.0m |
| **Rogue** | Quick Slash 1 | Quick Slash 2 | Shadow Finisher | 2.75m |

Pastikan klip animasi memanggil Animation Event `OnAttackHitFrame()` tepat saat senjata menyentuh area serang dan `OnAttackAnimationFinished()` di akhir klip.

## 2. Heavy Attack & Stamina Gate
- Membutuhkan Stamina dan mengikuti `HeavyAttack` cooldown pada `CooldownManager`.
- Memicu `IsGuardBreak = true` untuk menembus pertahanan musuh yang sedang melakukan Block.

## 3. Dodge & Block
- **DodgeController**: Mengambil arah input joystick (atau `transform.forward` jika netral), mengonsumsi Stamina, melakukan `Physics.SphereCast` agar tidak menembus dinding dungeon Tahap 5, dan mengaktifkan i-frame sementara.
- **BlockController**: Warrior mendapat `blockDamageReduction = 0.80` (80%), sedangkan kelas lain `0.55–0.62`. Kehabisan Stamina memicu state `Stunned` (Guard Break).

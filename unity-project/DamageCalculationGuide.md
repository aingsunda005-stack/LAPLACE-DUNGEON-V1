# Panduan Damage Calculation & Critical Hit (Tahap 6)

## 1. Pipeline Terpusat (`DamageCalculator.cs`)
1. Validasi target (`IsValidTarget`), cek invulnerability i-frame Dodge, dan cek deduplikasi `HitEventId` agar satu event animasi tidak memicu damage ganda.
2. Hitung raw power: `(BaseDamage + StatAttack * 0.85) * DamageMultiplier`.
3. Evaluasi `CriticalHitSystem.RollCritical(CriticalRate)` dengan batas maksimum `85%`.
4. Terapkan mitigasi Defense (`Defense / (Defense + 180)`) kecuali untuk tipe `True Damage`.
5. Terapkan reduksi `BlockController` kecuali serangan memiliki `IsGuardBreak = true`.
6. Hasil akhir dikunci minimal `1` (atau `0` jika raw = 0) — tidak pernah negatif — lalu dikirim ke `HealthSystem`.

## 2. Pemisahan Client Prediction & Server Validation
Setiap hasil menghasilkan `ServerValidationPayload` (`HitEventId|DamageType|FinalDamage|IsCrit`) untuk validasi server-authoritative di masa mendatang.

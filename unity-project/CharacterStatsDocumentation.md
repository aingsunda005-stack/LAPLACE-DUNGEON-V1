# Character Stats, Resource & Progression Documentation

## 1. Runtime Stat Calculation (`CharacterStats.cs`)
Atribut final dihitung hanya saat terjadi perubahan level atau buff/debuff (*dirty-flag calculation*, bukan `Update()` polling):

```text
FinalStat = (BaseStat + PerLevelGrowth * (Level - 1) + FlatBonus) * (1 + SumPercentModifiers)
```

Atribut yang dikelola: `MaxHP`, `MaxMana`, `MaxStamina`, `PhysicalAttack`, `MagicAttack`, `Defense`, `CriticalRate` (clamp 0–100%), `CriticalDamage`, `MovementSpeed`, dan `AttackSpeed`.

## 2. Health, Mana & Stamina Systems
- **`HealthSystem.cs`**: Menangani `TakeDamage` (mitigasi `Defense / (Defense + 180)`), `Heal`, regenerasi HP pasif, dan event `OnCharacterDied`.
- **`ManaSystem.cs`**: Validasi `HasEnoughMana`, konsumsi biaya skill, dan regenerasi Mana per detik.
- **`StaminaSystem.cs`**: Mengelola Sprint dan Dodge/Dash dengan jeda regenerasi (`staminaRegenDelaySeconds`) sebelum pulih kembali.

## 3. Character Level & EXP (`CharacterLevelSystem.cs` & `CharacterEXPSystem.cs`)
- Kurva kebutuhan EXP per level: `120 * level * level` (maksimal Level 60).
- Kenaikan level otomatis memperbarui `CharacterStats.SetLevel(newLevel)` dan memulihkan HP & Mana penuh.
- Perhitungan EXP permanen pada akun divalidasi oleh backend Cloud Function `grantCharacterExp`.

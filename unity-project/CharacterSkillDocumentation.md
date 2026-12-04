# Character Skill & Ultimate System Documentation

## 1. Alur Eksekusi Skill (`SkillManager.cs` & `SkillController.cs`)
Setiap karakter memiliki 3 Skill Aktif (`CharacterSkillData`) dan 1 Ultimate (`CharacterUltimateData`). Validasi sebelum skill aktif:
1. Level karakter memenuhi `unlockRequiredCharacterLevel`.
2. Cooldown pada `SkillCooldown.cs` bernilai `<= 0`.
3. `ManaSystem` dan `StaminaSystem` mencukupi biaya skill.
4. `CharacterAnimationController` memicu trigger animasi (`Skill1` / `Skill2` / `Skill3`).
5. `SkillExecutor.cs` mengeluarkan efek visual dari **VFX Object Pool** (`Queue<GameObject>`) dan menambah +25 energi Ultimate.

## 2. Sistem Ultimate (`UltimateManager.cs` & `UltimateController.cs`)
- Energi Ultimate terisi `0..100` melalui basic attack atau penggunaan skill.
- `TryActivateUltimate()` hanya berjalan apabila `CurrentEnergy >= requiredEnergy` dan cooldown Ultimate `<= 0`.
- `UltimateController.cs` memanggil pooled Ultimate VFX dan mengaktifkan aura buff kelas (`Berserker Awakening`, `Arcane Surge`, `Hawkeye Focus`, atau `Shadow Momentum`).

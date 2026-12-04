# Panduan Skill & Ultimate Combat (Tahap 6)

## 1. Integrasi Skill Tahap 4
- `SkillAttackController.cs` membaca slot `Skill 1`, `Skill 2`, `Skill 3` dari `SkillManager` (Tahap 4), memvalidasi Mana (`ManaSystem`), Stamina (`StaminaSystem`), dan `CooldownManager`.
- `SkillHitDetection.cs` memakai `Physics.OverlapSphereNonAlloc` untuk mode single-target maupun AoE tanpa alokasi garbage collection.

## 2. Ultimate Per Class
- **Warrior**: *Berserker Awakening*
- **Mage**: *Meteor Storm*
- **Archer**: *Celestial Barrage*
- **Rogue**: *Shadow Execution*

Energi Ultimate bertambah ketika serangan mengenai target valid. Efek visual diambil dari pool `HitEffectManager`, dan getaran kamera dibatasi oleh `CameraShakeController.maxOffsetAmplitude` agar nyaman di perangkat Android.

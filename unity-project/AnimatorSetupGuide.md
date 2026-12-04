# Panduan Setup Animator & Inspector (Tahap 6)

## 1. Parameter Animator (`CombatPlayerAnimator.controller`)
- Float: `MoveSpeed`, `AttackSpeed`
- Bool: `IsBlocking`, `IsDead`
- Trigger: `Attack`, `HeavyAttack`, `Dodge`, `GuardBreak`, `Skill1`, `Skill2`, `Skill3`, `Ultimate`, `HitReaction`

## 2. Urutan Pemasangan di Unity Inspector
1. Tambahkan `CombatStateManager`, `CooldownManager`, `CombatController`, `BasicAttack`, `HeavyAttack`, `ComboAttack`, `DodgeController`, `BlockController`, `TargetDetection`, `TargetLockManager`, `SkillAttackController`, `SkillHitDetection`, `UltimateAttackController`, dan `DamageReceiver` ke prefab karakter pemain (`RPG_*.prefab`).
2. Hubungkan `CharacterStats`, `HealthSystem`, `ManaSystem`, `StaminaSystem`, `SkillManager`, dan `UltimateManager` dari Tahap 4.
3. Tempatkan `CombatArenaRig.prefab` dan `AndroidCombatHUD.prefab` di `DungeonScene.unity`, lalu hubungkan `TouchCombatController.combatController` ke pemain aktif.
4. Pada klip animasi serangan, tambahkan Animation Event `OnAttackHitFrame` pada frame kontak senjata dan `OnAttackAnimationFinished` pada akhir klip.

# Combat System Documentation (Tahap 6)

Sistem **Real-Time Action RPG Combat 3D** modular untuk Unity URP Android Landscape (`com.laplace.game`). Terintegrasi langsung dengan **Character System (Tahap 4)**, **Dungeon World (Tahap 5)**, dan **Lobby Character System (Tahap 3)**.

---

## 1. Struktur Script (`Assets/Scripts/CombatSystem/`)

- **Core**: `CombatManager.cs`, `CombatStateManager.cs`, `CombatController.cs`
- **Data**: `CombatProfileData.cs` + 4 ScriptableObject (`CombatProfile_Warrior/Mage/Archer/Rogue.asset`)
- **Attacks**: `BasicAttack.cs`, `HeavyAttack.cs`, `ComboAttack.cs`
- **Defense**: `DodgeController.cs`, `BlockController.cs`
- **Targeting**: `TargetLockManager.cs`, `TargetDetection.cs`
- **Skills & Ultimate**: `SkillAttackController.cs`, `SkillHitDetection.cs`, `UltimateAttackController.cs`
- **Damage**: `DamageCalculator.cs`, `DamageReceiver.cs`, `CriticalHitSystem.cs`
- **Cooldown**: `CooldownManager.cs`
- **Effects**: `HitEffectManager.cs`, `DamageNumberUI.cs`, `CameraShakeController.cs`
- **UI**: `CombatUIManager.cs`, `SkillCooldownUI.cs`, `TargetLockUI.cs`, `TouchCombatController.cs`

## 2. State Machine (`CombatStateManager`)

State yang dikelola secara terstruktur:
`Idle`, `Moving`, `Attacking`, `HeavyAttacking`, `Dodging`, `Blocking`, `CastingSkill`, `CastingUltimate`, `TakingDamage`, `Stunned`, `Dead`.
- **Dodge Cancel**: Pemain dapat membatalkan animasi serang untuk melakukan Dodge bila `allowDodgeAttackCancel` aktif.
- **Death Lock**: Memasuki `Dead` langsung menghentikan seluruh input dan aksi combat.

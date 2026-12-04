# Monster & Boss Animation Guide

## Parameter Wajib Animator
- `MoveSpeed` (Float): Mengontrol Blend Tree Idle -> Walk/Patrol -> Chase.
- `IsDefending` (Bool): Mengaktifkan pose bertahan / perisai.
- `Attack`, `HeavyAttack`, `SpecialAttack` (Trigger): Serangan dengan Animation Event `AnimEvent_ExecuteAttackHit()` pada frame impact.
- `Hit`, `Stagger`, `PhaseTransition`, `Die` (Trigger): Reaksi kena hit, guard break stagger, transisi fase boss, dan kematian.

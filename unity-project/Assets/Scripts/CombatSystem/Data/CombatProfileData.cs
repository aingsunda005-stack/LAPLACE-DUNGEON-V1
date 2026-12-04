using System;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Data
{
    public enum CombatHitEffectType
    {
        SwordSlash,
        MagicImpact,
        ArrowImpact,
        ShadowSlash,
        CriticalHit,
        HeavyImpact,
        UltimateImpact
    }

    [Serializable]
    public struct ComboStepDefinition
    {
        public string stepName;
        public string animatorTrigger;
        [Range(0.5f, 3.0f)] public float damageMultiplier;
        [Min(0.15f)] public float durationSeconds;
        [Range(0f, 3f)] public float bonusRange;
        [Range(0f, 10f)] public float knockbackForce;
        public bool isFinisher;
    }

    [CreateAssetMenu(
        fileName = "CombatProfile_Class",
        menuName = "Laplace/Combat System/Class Combat Profile")]
    public sealed class CombatProfileData : ScriptableObject
    {
        [Header("Identity")]
        public string classId = "warrior";
        public bool usesMagicBasicAttack;
        public bool isRangedBasicAttack;
        public CombatHitEffectType basicHitEffect = CombatHitEffectType.SwordSlash;

        [Header("Basic & Combo Attack")]
        [Min(1f)] public float basicAttackRange = 3.1f;
        [Range(30f, 180f)] public float basicAttackArcDegrees = 115f;
        [Min(1f)] public float basicAttackBaseDamage = 46f;
        [Min(0.2f)] public float comboWindowSeconds = 0.85f;
        public ComboStepDefinition[] comboSteps = new ComboStepDefinition[3];

        [Header("Heavy Attack")]
        public string heavyAttackName = "Crushing Cleave";
        [Min(1f)] public float heavyDamageMultiplier = 2.15f;
        [Min(0f)] public float heavyStaminaCost = 26f;
        [Min(0.5f)] public float heavyCooldownSeconds = 3.5f;
        [Min(0.15f)] public float heavyChargeDuration = 0.48f;
        public bool heavyCausesGuardBreak = true;
        [Min(0f)] public float heavyKnockbackForce = 4.5f;

        [Header("Dodge System")]
        [Min(1f)] public float dodgeDistance = 3.8f;
        [Min(0.15f)] public float dodgeDuration = 0.34f;
        [Min(0.05f)] public float dodgeInvulnerableSeconds = 0.24f;
        [Min(0f)] public float dodgeStaminaCost = 22f;
        [Min(0.2f)] public float dodgeCooldownSeconds = 1.1f;
        public bool allowDodgeAttackCancel = true;

        [Header("Block System")]
        [Range(0.1f, 0.9f)] public float blockDamageReduction = 0.8f;
        [Min(0f)] public float blockStaminaDrainPerSecond = 4f;
        [Min(0f)] public float blockHitStaminaCost = 12f;
        public bool superiorGuardProfile = true;
    }
}

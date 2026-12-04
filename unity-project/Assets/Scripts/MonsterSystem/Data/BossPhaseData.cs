using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Data
{
    [Serializable]
    public struct BossPhaseDefinition
    {
        public string phaseName;
        [Range(1, 3)] public int phaseNumber;
        [Range(5f, 100f)] public float triggerHpPercent;
        [Min(0.5f)] public float damageMultiplier;
        [Min(0.5f)] public float speedMultiplier;
        [Min(0.4f)] public float cooldownMultiplier;
        public bool activateDefensiveShield;
        [Min(0f)] public float transitionInvulnerableSeconds;
        public string phaseAbilityName;
    }

    [CreateAssetMenu(
        fileName = "BossPhase_New",
        menuName = "Laplace/Monster System/Boss Phase Data")]
    public sealed class BossPhaseData : ScriptableObject
    {
        public bool isFinalBoss = false;
        [Range(5f, 40f)] public float enrageHpPercent = 20f;
        [Min(1f)] public float enrageDamageMultiplier = 1.25f;
        [Min(1f)] public float enrageSpeedMultiplier = 1.2f;
        public float introDurationSeconds = 1.2f;
        public List<BossPhaseDefinition> phases = new List<BossPhaseDefinition>();
    }
}

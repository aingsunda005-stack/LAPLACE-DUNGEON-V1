using System;
using Laplace.Game.CharacterSystem.Animation;
using Laplace.Game.CharacterSystem.Data;
using Laplace.Game.CharacterSystem.Stats;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Ultimate
{
    [DisallowMultipleComponent]
    public sealed class UltimateManager : MonoBehaviour
    {
        [SerializeField] private UltimateController ultimateController;

        public event Action<float, float> OnUltimateEnergyChanged; // current, required
        public event Action<CharacterUltimateData> OnUltimateActivated;

        public CharacterUltimateData UltimateData { get; private set; }
        public float CurrentEnergy { get; private set; }
        public float CooldownRemaining { get; private set; }
        public bool IsReady => UltimateData != null && CurrentEnergy >= UltimateData.requiredEnergy && CooldownRemaining <= 0f;

        private CharacterStats _stats;
        private CharacterAnimationController _anim;

        private void Awake()
        {
            ultimateController ??= GetComponent<UltimateController>();
        }

        public void Initialize(CharacterUltimateData ultimateData, CharacterStats stats, CharacterAnimationController anim)
        {
            UltimateData = ultimateData;
            _stats = stats;
            _anim = anim;
            CurrentEnergy = 0f;
            CooldownRemaining = 0f;
            float req = UltimateData != null ? UltimateData.requiredEnergy : 100f;
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, req);
        }

        public void AddEnergy(float amount)
        {
            if (UltimateData == null || amount <= 0f) return;
            CurrentEnergy = Mathf.Clamp(CurrentEnergy + amount, 0f, UltimateData.requiredEnergy);
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, UltimateData.requiredEnergy);
        }

        public void TickCooldown(float deltaTime)
        {
            if (CooldownRemaining <= 0f) return;
            CooldownRemaining = Mathf.Max(0f, CooldownRemaining - deltaTime);
        }

        public bool TryActivateUltimate()
        {
            if (!IsReady) return false;

            CurrentEnergy = 0f;
            CooldownRemaining = UltimateData.cooldownSeconds;
            OnUltimateEnergyChanged?.Invoke(CurrentEnergy, UltimateData.requiredEnergy);

            _anim?.TriggerUltimate(UltimateData.animationTrigger);
            ultimateController?.ExecuteUltimateEffect(UltimateData, _stats);
            OnUltimateActivated?.Invoke(UltimateData);
            return true;
        }
    }
}

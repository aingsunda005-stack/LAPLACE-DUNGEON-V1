using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    public enum StaminaActionType
    {
        SprintPerSecond = 0,
        Dodge = 1,
        Dash = 2,
        PhysicalSkill = 3,
    }

    [DisallowMultipleComponent]
    public sealed class StaminaSystem : MonoBehaviour
    {
        [Header("Configurable Action Costs")]
        [SerializeField] private float sprintCostPerSecond = 18f;
        [SerializeField] private float dodgeCost = 24f;
        [SerializeField] private float dashCost = 20f;

        public event Action<float, float> OnStaminaChanged; // current, max

        public float CurrentStamina { get; private set; }
        public float MaxStamina { get; private set; }
        public float NormalizedStamina => MaxStamina > 0f ? Mathf.Clamp01(CurrentStamina / MaxStamina) : 0f;

        private float _regenPerSecond;
        private float _regenDelaySeconds;
        private float _regenCooldownTimer;

        public void Initialize(float maxStamina, float regenPerSecond, float regenDelaySeconds, bool resetToFull = true)
        {
            MaxStamina = Mathf.Max(1f, maxStamina);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            _regenDelaySeconds = Mathf.Max(0f, regenDelaySeconds);
            CurrentStamina = resetToFull ? MaxStamina : Mathf.Clamp(CurrentStamina, 0f, MaxStamina);
            _regenCooldownTimer = 0f;
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }

        public void UpdateMaxStamina(float newMaxStamina)
        {
            MaxStamina = Mathf.Max(1f, newMaxStamina);
            CurrentStamina = Mathf.Clamp(CurrentStamina, 0f, MaxStamina);
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }

        public float GetActionCost(StaminaActionType action, float customCost = 0f)
        {
            return action switch
            {
                StaminaActionType.SprintPerSecond => sprintCostPerSecond,
                StaminaActionType.Dodge => dodgeCost,
                StaminaActionType.Dash => dashCost,
                _ => Mathf.Max(0f, customCost),
            };
        }

        public bool CanPerformAction(float cost) => CurrentStamina >= Mathf.Max(0f, cost);

        public bool TryConsumeStamina(float cost)
        {
            float safeCost = Mathf.Max(0f, cost);
            if (!CanPerformAction(safeCost)) return false;

            CurrentStamina = Mathf.Clamp(CurrentStamina - safeCost, 0f, MaxStamina);
            _regenCooldownTimer = _regenDelaySeconds;
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
            return true;
        }

        public bool TrySprintStep(float deltaTime)
        {
            float stepCost = sprintCostPerSecond * Mathf.Max(0f, deltaTime);
            return TryConsumeStamina(stepCost);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (_regenCooldownTimer > 0f)
            {
                _regenCooldownTimer = Mathf.Max(0f, _regenCooldownTimer - deltaTime);
                return;
            }

            if (_regenPerSecond <= 0f || CurrentStamina >= MaxStamina) return;
            CurrentStamina = Mathf.Clamp(CurrentStamina + _regenPerSecond * deltaTime, 0f, MaxStamina);
            OnStaminaChanged?.Invoke(CurrentStamina, MaxStamina);
        }
    }
}

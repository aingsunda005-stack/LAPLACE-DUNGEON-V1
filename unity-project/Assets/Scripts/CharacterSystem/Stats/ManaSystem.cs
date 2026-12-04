using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class ManaSystem : MonoBehaviour
    {
        public event Action<float, float> OnManaChanged; // current, max

        public float CurrentMana { get; private set; }
        public float MaxMana { get; private set; }
        public float NormalizedMana => MaxMana > 0f ? Mathf.Clamp01(CurrentMana / MaxMana) : 0f;

        private float _regenPerSecond;

        public void Initialize(float maxMana, float regenPerSecond, bool resetToFull = true)
        {
            MaxMana = Mathf.Max(0f, maxMana);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            CurrentMana = resetToFull ? MaxMana : Mathf.Clamp(CurrentMana, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public void UpdateMaxMana(float newMaxMana, bool preserveRatio = true)
        {
            float ratio = NormalizedMana;
            MaxMana = Mathf.Max(0f, newMaxMana);
            CurrentMana = preserveRatio ? Mathf.Clamp(MaxMana * ratio, 0f, MaxMana) : Mathf.Clamp(CurrentMana, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public bool HasEnoughMana(float cost) => CurrentMana >= Mathf.Max(0f, cost);

        public bool TryConsumeMana(float cost)
        {
            float safeCost = Mathf.Max(0f, cost);
            if (!HasEnoughMana(safeCost)) return false;

            CurrentMana = Mathf.Clamp(CurrentMana - safeCost, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
            return true;
        }

        public void RestoreMana(float amount)
        {
            if (amount <= 0f || CurrentMana >= MaxMana) return;
            CurrentMana = Mathf.Clamp(CurrentMana + amount, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (_regenPerSecond <= 0f || CurrentMana >= MaxMana) return;
            CurrentMana = Mathf.Clamp(CurrentMana + _regenPerSecond * deltaTime, 0f, MaxMana);
            OnManaChanged?.Invoke(CurrentMana, MaxMana);
        }
    }
}

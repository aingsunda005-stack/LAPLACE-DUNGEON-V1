using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class HealthSystem : MonoBehaviour
    {
        public event Action<float, float> OnHealthChanged; // current, max
        public event Action<float> OnDamaged;
        public event Action<float> OnHealed;
        public event Action OnDeath;

        public float CurrentHP { get; private set; }
        public float MaxHP { get; private set; }
        public float NormalizedHP => MaxHP > 0f ? Mathf.Clamp01(CurrentHP / MaxHP) : 0f;
        public bool IsDead { get; private set; }

        private float _regenPerSecond;

        public void Initialize(float maxHP, float regenPerSecond, bool resetToFull = true)
        {
            MaxHP = Mathf.Max(1f, maxHP);
            _regenPerSecond = Mathf.Max(0f, regenPerSecond);
            CurrentHP = resetToFull ? MaxHP : Mathf.Clamp(CurrentHP, 0f, MaxHP);
            IsDead = CurrentHP <= 0f;
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public void UpdateMaxHealth(float newMaxHP, bool preserveRatio = true)
        {
            float ratio = NormalizedHP;
            MaxHP = Mathf.Max(1f, newMaxHP);
            CurrentHP = preserveRatio ? Mathf.Clamp(MaxHP * ratio, 0f, MaxHP) : Mathf.Clamp(CurrentHP, 0f, MaxHP);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public float ApplyDamage(float rawDamage, float targetDefense)
        {
            if (IsDead || rawDamage <= 0f) return 0f;
            float mitigation = 100f / (100f + Mathf.Max(0f, targetDefense));
            float finalDamage = Mathf.Max(1f, rawDamage * mitigation);

            CurrentHP = Mathf.Clamp(CurrentHP - finalDamage, 0f, MaxHP);
            OnDamaged?.Invoke(finalDamage);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);

            if (CurrentHP <= 0f)
            {
                IsDead = true;
                OnDeath?.Invoke();
            }

            return finalDamage;
        }

        public float Heal(float amount)
        {
            if (IsDead || amount <= 0f || CurrentHP >= MaxHP) return 0f;
            float previous = CurrentHP;
            CurrentHP = Mathf.Clamp(CurrentHP + amount, 0f, MaxHP);
            float healed = CurrentHP - previous;
            if (healed > 0f)
            {
                OnHealed?.Invoke(healed);
                OnHealthChanged?.Invoke(CurrentHP, MaxHP);
            }
            return healed;
        }

        public void ReviveFull()
        {
            IsDead = false;
            CurrentHP = MaxHP;
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }

        public void TickRegeneration(float deltaTime)
        {
            if (IsDead || _regenPerSecond <= 0f || CurrentHP >= MaxHP) return;
            CurrentHP = Mathf.Clamp(CurrentHP + _regenPerSecond * deltaTime, 0f, MaxHP);
            OnHealthChanged?.Invoke(CurrentHP, MaxHP);
        }
    }
}

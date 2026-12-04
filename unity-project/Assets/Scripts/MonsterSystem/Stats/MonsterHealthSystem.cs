using System;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.Stats
{
    [DisallowMultipleComponent]
    public sealed class MonsterHealthSystem : MonoBehaviour
    {
        [SerializeField] private ParticleSystem deathVfxPrefab;

        public float CurrentHp { get; private set; }
        public float MaxHp { get; private set; } = 100f;
        public bool IsDead => CurrentHp <= 0f;

        public event Action<float, float> OnHealthChanged;
        public event Action<int, bool> OnDamageTaken;
        public event Action OnMonsterDied;

        public void Initialize(float maxHp)
        {
            MaxHp = Mathf.Max(1f, maxHp);
            CurrentHp = MaxHp;
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);
        }

        public void ApplyDamage(int amount, bool isCritical)
        {
            if (IsDead || amount <= 0) return;

            CurrentHp = Mathf.Clamp(CurrentHp - amount, 0f, MaxHp);
            OnDamageTaken?.Invoke(amount, isCritical);
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);

            if (CurrentHp <= 0f)
            {
                if (deathVfxPrefab != null)
                {
                    Instantiate(deathVfxPrefab, transform.position + Vector3.up * 0.8f, Quaternion.identity);
                }
                OnMonsterDied?.Invoke();
            }
        }

        public void RegenerateOutOfCombat(float regenPerSec, float dt)
        {
            if (IsDead || regenPerSec <= 0f || CurrentHp >= MaxHp) return;
            CurrentHp = Mathf.Clamp(CurrentHp + regenPerSec * dt, 0f, MaxHp);
            OnHealthChanged?.Invoke(CurrentHp, MaxHp);
        }
    }
}

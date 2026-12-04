using System;
using UnityEngine;

namespace Laplace.Game.CharacterSystem.Skills
{
    [DisallowMultipleComponent]
    public sealed class SkillCooldown : MonoBehaviour
    {
        public event Action<int, float, float> OnCooldownUpdated; // slot, remaining, total

        private float[] _remaining = new float[3];
        private float[] _totals = new float[3];
        private bool _hasActiveCooldown;

        public void ResetAll(int slotCount)
        {
            int count = Mathf.Max(1, slotCount);
            if (_remaining.Length != count)
            {
                _remaining = new float[count];
                _totals = new float[count];
            }
            for (int i = 0; i < count; i++)
            {
                _remaining[i] = 0f;
                _totals[i] = 0f;
                OnCooldownUpdated?.Invoke(i, 0f, 0f);
            }
            _hasActiveCooldown = false;
        }

        public bool IsOnCooldown(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length) return false;
            return _remaining[slotIndex] > 0f;
        }

        public float GetRemaining(int slotIndex)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length) return 0f;
            return _remaining[slotIndex];
        }

        public void StartCooldown(int slotIndex, float duration)
        {
            if (slotIndex < 0 || slotIndex >= _remaining.Length || duration <= 0f) return;
            _remaining[slotIndex] = duration;
            _totals[slotIndex] = duration;
            _hasActiveCooldown = true;
            OnCooldownUpdated?.Invoke(slotIndex, duration, duration);
        }

        public void Tick(float deltaTime)
        {
            if (!_hasActiveCooldown) return;
            bool anyLeft = false;

            for (int i = 0; i < _remaining.Length; i++)
            {
                if (_remaining[i] <= 0f) continue;
                _remaining[i] = Mathf.Max(0f, _remaining[i] - deltaTime);
                OnCooldownUpdated?.Invoke(i, _remaining[i], _totals[i]);
                if (_remaining[i] > 0f) anyLeft = true;
            }

            _hasActiveCooldown = anyLeft;
        }
    }
}

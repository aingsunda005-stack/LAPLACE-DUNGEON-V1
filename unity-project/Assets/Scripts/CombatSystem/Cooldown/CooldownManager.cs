using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Cooldown
{
    [DisallowMultipleComponent]
    public sealed class CooldownManager : MonoBehaviour
    {
        private struct CooldownEntry
        {
            public float Remaining;
            public float Duration;
        }

        private readonly Dictionary<string, CooldownEntry> _entries = new Dictionary<string, CooldownEntry>(12);
        private readonly List<string> _keysScratch = new List<string>(12);

        public event Action<string, float, float> OnCooldownUpdated;

        private void Update()
        {
            if (_entries.Count == 0) return;

            float dt = Time.deltaTime;
            _keysScratch.Clear();
            foreach (string key in _entries.Keys)
            {
                _keysScratch.Add(key);
            }

            for (int i = 0; i < _keysScratch.Count; i++)
            {
                string key = _keysScratch[i];
                CooldownEntry entry = _entries[key];
                entry.Remaining = Mathf.Max(0f, entry.Remaining - dt);
                if (entry.Remaining <= 0f)
                {
                    _entries.Remove(key);
                    OnCooldownUpdated?.Invoke(key, 0f, entry.Duration);
                }
                else
                {
                    _entries[key] = entry;
                    OnCooldownUpdated?.Invoke(key, entry.Remaining, entry.Duration);
                }
            }
        }

        public bool IsOnCooldown(string key)
        {
            return _entries.TryGetValue(key, out CooldownEntry entry) && entry.Remaining > 0.01f;
        }

        public float GetRemaining(string key)
        {
            return _entries.TryGetValue(key, out CooldownEntry entry) ? entry.Remaining : 0f;
        }

        public float GetNormalizedProgress(string key)
        {
            if (!_entries.TryGetValue(key, out CooldownEntry entry) || entry.Duration <= 0.001f) return 0f;
            return Mathf.Clamp01(entry.Remaining / entry.Duration);
        }

        public void StartCooldown(string key, float durationSeconds)
        {
            if (string.IsNullOrEmpty(key) || durationSeconds <= 0f) return;
            _entries[key] = new CooldownEntry { Remaining = durationSeconds, Duration = durationSeconds };
            OnCooldownUpdated?.Invoke(key, durationSeconds, durationSeconds);
        }

        public void ResetAllCooldowns()
        {
            _entries.Clear();
        }
    }
}

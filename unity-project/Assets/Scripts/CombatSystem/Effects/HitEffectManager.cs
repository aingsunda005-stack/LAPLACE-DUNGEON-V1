using System.Collections.Generic;
using Laplace.Game.CombatSystem.Core;
using Laplace.Game.CombatSystem.Data;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Effects
{
    [DisallowMultipleComponent]
    public sealed class HitEffectManager : MonoBehaviour
    {
        [Header("Particle Prefabs")]
        [SerializeField] private ParticleSystem swordSlashPrefab;
        [SerializeField] private ParticleSystem magicImpactPrefab;
        [SerializeField] private ParticleSystem arrowImpactPrefab;
        [SerializeField] private ParticleSystem shadowSlashPrefab;
        [SerializeField] private ParticleSystem criticalHitPrefab;
        [SerializeField] private ParticleSystem heavyImpactPrefab;
        [SerializeField] private ParticleSystem ultimateImpactPrefab;

        [Header("Pooled Damage Numbers & Camera Shake")]
        [SerializeField] private DamageNumberUI damageNumberPrefab;
        [SerializeField] private Transform damageNumberCanvasParent;
        [SerializeField] private CameraShakeController cameraShakeController;
        [SerializeField] private int initialPoolPerEffect = 6;

        [Header("Audio")]
        [SerializeField] private AudioSource hitSfxSource;
        [SerializeField] private AudioClip normalHitClip;
        [SerializeField] private AudioClip criticalHitClip;

        private readonly Dictionary<CombatHitEffectType, Queue<ParticleSystem>> _particlePools =
            new Dictionary<CombatHitEffectType, Queue<ParticleSystem>>();
        private readonly Queue<DamageNumberUI> _damageNumberPool = new Queue<DamageNumberUI>();
        private Camera _mainCamera;

        private void Awake()
        {
            _mainCamera = Camera.main;
            WarmupPools();
        }

        private void Start()
        {
            CombatManager.Instance?.RegisterHitEffectManager(this);
        }

        private void WarmupPools()
        {
            WarmupEffect(CombatHitEffectType.SwordSlash, swordSlashPrefab);
            WarmupEffect(CombatHitEffectType.MagicImpact, magicImpactPrefab);
            WarmupEffect(CombatHitEffectType.ArrowImpact, arrowImpactPrefab);
            WarmupEffect(CombatHitEffectType.ShadowSlash, shadowSlashPrefab);
            WarmupEffect(CombatHitEffectType.CriticalHit, criticalHitPrefab);
            WarmupEffect(CombatHitEffectType.HeavyImpact, heavyImpactPrefab);
            WarmupEffect(CombatHitEffectType.UltimateImpact, ultimateImpactPrefab);

            if (damageNumberPrefab != null && damageNumberCanvasParent != null)
            {
                for (int i = 0; i < 16; i++)
                {
                    DamageNumberUI ui = Instantiate(damageNumberPrefab, damageNumberCanvasParent);
                    ui.gameObject.SetActive(false);
                    _damageNumberPool.Enqueue(ui);
                }
            }
        }

        private void WarmupEffect(CombatHitEffectType type, ParticleSystem prefab)
        {
            var queue = new Queue<ParticleSystem>();
            _particlePools[type] = queue;
            if (prefab == null) return;

            for (int i = 0; i < initialPoolPerEffect; i++)
            {
                ParticleSystem ps = Instantiate(prefab, transform);
                ps.gameObject.SetActive(false);
                queue.Enqueue(ps);
            }
        }

        public void SpawnHitEffect(CombatHitEffectType type, Vector3 worldPos, int damageAmount, bool isCritical)
        {
            if (_particlePools.TryGetValue(type, out Queue<ParticleSystem> pool) && pool.Count > 0)
            {
                ParticleSystem ps = pool.Dequeue();
                ps.transform.position = worldPos;
                ps.gameObject.SetActive(true);
                ps.Play(true);
                pool.Enqueue(ps);
            }

            if (hitSfxSource != null)
            {
                AudioClip clip = isCritical && criticalHitClip != null ? criticalHitClip : normalHitClip;
                if (clip != null) hitSfxSource.PlayOneShot(clip);
            }

            if (_damageNumberPool.Count > 0)
            {
                DamageNumberUI popup = _damageNumberPool.Dequeue();
                popup.Initialize(damageAmount, isCritical, worldPos, _mainCamera, item => _damageNumberPool.Enqueue(item));
            }
        }

        public void TriggerCameraShake(float intensity, float duration)
        {
            cameraShakeController?.TriggerShake(intensity, duration);
        }
    }
}

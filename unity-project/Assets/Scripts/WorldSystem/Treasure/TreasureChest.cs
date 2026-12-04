using System;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.Interaction;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Treasure
{
    public enum ChestTier
    {
        Common,
        Rare,
        Epic,
        Legendary
    }

    /// <summary>
    /// Interactive dungeon chest enforcing one-time opening, Animator lid opening,
    /// aura light/particle feedback, and reward payload emission ready for Stage 6 Inventory.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class TreasureChest : MonoBehaviour, IWorldInteractable
    {
        private static readonly int HashOpened = Animator.StringToHash("Opened");

        [Header("Chest Identity & Tier")]
        [SerializeField] private string chestId = "chest_crypt_01";
        [SerializeField] private ChestTier tier = ChestTier.Common;
        [SerializeField] private TreasureReward rewardPayload;
        [SerializeField] private bool grantsDungeonKey;

        [Header("Visual & Audio")]
        [SerializeField] private Animator chestAnimator;
        [SerializeField] private ParticleSystem sparkleVfx;
        [SerializeField] private Light chestGlowLight;
        [SerializeField] private AudioSource audioSource;
        [SerializeField] private AudioClip openClip;
        [SerializeField] private float interactDistance = 2.8f;

        public string ChestId => chestId;
        public ChestTier Tier => tier;
        public bool IsOpened { get; private set; }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => !IsOpened;

        public event Action<TreasureChest, TreasureRewardSnapshot> OnChestOpened;

        public void RestoreOpenedState(bool opened)
        {
            IsOpened = opened;
            if (chestAnimator != null) chestAnimator.SetBool(HashOpened, IsOpened);
            if (chestGlowLight != null) chestGlowLight.enabled = !IsOpened;
            if (sparkleVfx != null)
            {
                if (IsOpened) sparkleVfx.Stop();
                else sparkleVfx.Play();
            }
        }

        public string GetInteractionPrompt()
        {
            return IsOpened ? $"{tier} Chest (Looted)" : $"Open {tier} Chest [E]";
        }

        public void Interact(GameObject interactor)
        {
            if (IsOpened) return;

            var saveManager = FindObjectOfType<DungeonSaveManager>();
            if (saveManager != null && saveManager.HasOpenedChest(chestId))
            {
                RestoreOpenedState(true);
                return;
            }

            IsOpened = true;
            if (chestAnimator != null) chestAnimator.SetBool(HashOpened, true);
            if (sparkleVfx != null) sparkleVfx.Play();
            if (chestGlowLight != null) chestGlowLight.enabled = false;
            if (audioSource != null && openClip != null) audioSource.PlayOneShot(openClip);

            TreasureRewardSnapshot snapshot = rewardPayload != null
                ? rewardPayload.CreateSnapshot(tier)
                : TreasureReward.CreateDefaultSnapshot(tier);

            if (grantsDungeonKey && WorldManager.HasInstance)
            {
                WorldManager.Instance.GrantDungeonKey(1);
            }

            saveManager?.RecordChestOpened(chestId);
            OnChestOpened?.Invoke(this, snapshot);
            WorldManager.Instance?.RaiseWorldBanner($"Looted {tier} Chest: +{snapshot.goldAmount} Gold");
        }
    }
}

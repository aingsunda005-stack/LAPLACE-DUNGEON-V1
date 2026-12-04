using System;
using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Doors
{
    public enum DungeonDoorType
    {
        WoodenDoor,
        StoneDoor,
        AncientDoor,
        LockedDoor,
        KeyDoor,
        TreasureDoor,
        SecretDoor
    }

    /// <summary>
    /// Modular dungeon door controller handling open/close state, key unlocking,
    /// Animator triggers, blocking collider toggle, and SaveSystem sync.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DoorController : MonoBehaviour
    {
        private static readonly int HashIsOpen = Animator.StringToHash("IsOpen");
        private static readonly int HashUnlockTrigger = Animator.StringToHash("Unlock");

        [Header("Door Config")]
        [SerializeField] private string doorId = "door_start_north";
        [SerializeField] private DungeonDoorType doorType = DungeonDoorType.WoodenDoor;
        [SerializeField] private bool startsLocked;
        [SerializeField] private bool startsOpen;
        [SerializeField] private bool requiresKey;

        [Header("References")]
        [SerializeField] private Animator doorAnimator;
        [SerializeField] private Collider blockingCollider;
        [SerializeField] private AudioSource doorAudioSource;
        [SerializeField] private AudioClip openClip;
        [SerializeField] private AudioClip lockedClip;

        public string DoorId => doorId;
        public DungeonDoorType DoorType => doorType;
        public bool IsLocked { get; private set; }
        public bool IsOpen { get; private set; }
        public bool RequiresKey => requiresKey || doorType == DungeonDoorType.KeyDoor || doorType == DungeonDoorType.TreasureDoor;

        public event Action<DoorController, bool> OnDoorStateChanged;

        private void Awake()
        {
            IsLocked = startsLocked || RequiresKey || doorType == DungeonDoorType.LockedDoor;
            IsOpen = startsOpen;
            ApplyPhysicalState();
        }

        public void RestoreSavedState(bool unlocked, bool open)
        {
            if (unlocked) IsLocked = false;
            IsOpen = open;
            ApplyPhysicalState();
        }

        public bool TryInteractOpenOrToggle()
        {
            if (IsLocked)
            {
                if (RequiresKey && WorldManager.HasInstance && WorldManager.Instance.TryConsumeDungeonKey())
                {
                    UnlockDoor();
                }
                else
                {
                    if (doorAudioSource != null && lockedClip != null) doorAudioSource.PlayOneShot(lockedClip);
                    WorldManager.Instance?.RaiseWorldBanner("Door is locked — Key or lever required.");
                    return false;
                }
            }

            SetOpen(!IsOpen);
            return true;
        }

        public void UnlockDoor()
        {
            if (!IsLocked) return;
            IsLocked = false;
            if (doorAnimator != null) doorAnimator.SetTrigger(HashUnlockTrigger);
            FindObjectOfType<DungeonSaveManager>()?.RecordDoorUnlocked(doorId);
            WorldManager.Instance?.RaiseWorldBanner($"Unlocked {doorType}");
        }

        public void SetOpen(bool open)
        {
            if (IsOpen == open) return;
            IsOpen = open;
            ApplyPhysicalState();
            if (doorAudioSource != null && openClip != null) doorAudioSource.PlayOneShot(openClip);
            OnDoorStateChanged?.Invoke(this, IsOpen);
        }

        private void ApplyPhysicalState()
        {
            if (doorAnimator != null) doorAnimator.SetBool(HashIsOpen, IsOpen);
            if (blockingCollider != null) blockingCollider.enabled = !IsOpen;
        }
    }
}

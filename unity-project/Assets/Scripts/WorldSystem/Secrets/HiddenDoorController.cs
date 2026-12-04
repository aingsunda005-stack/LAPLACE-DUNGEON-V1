using UnityEngine;
using Laplace.Game.WorldSystem.Interaction;

namespace Laplace.Game.WorldSystem.Secrets
{
    /// <summary>
    /// Interactive false stone wall concealing a Secret Room until examined or triggered.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class HiddenDoorController : MonoBehaviour, IWorldInteractable
    {
        private static readonly int HashRevealed = Animator.StringToHash("Revealed");

        [SerializeField] private string secretRoomId = "room_secret";
        [SerializeField] private Animator wallAnimator;
        [SerializeField] private Collider secretWallCollider;
        [SerializeField] private ParticleSystem dustRevealVfx;
        [SerializeField] private SecretRoomManager secretRoomManager;
        [SerializeField] private float interactDistance = 3.2f;

        public string SecretRoomId => secretRoomId;
        public bool IsRevealed { get; private set; }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => !IsRevealed;

        public void RestoreRevealedState(bool revealed)
        {
            IsRevealed = revealed;
            if (wallAnimator != null) wallAnimator.SetBool(HashRevealed, revealed);
            if (secretWallCollider != null) secretWallCollider.enabled = !revealed;
        }

        public string GetInteractionPrompt()
        {
            return IsRevealed ? "Secret Passage Open" : "Inspect Cracked Stone Rune [E]";
        }

        public void Interact(GameObject interactor)
        {
            if (IsRevealed) return;
            RestoreRevealedState(true);
            if (dustRevealVfx != null) dustRevealVfx.Play();
            if (secretRoomManager == null) secretRoomManager = FindObjectOfType<SecretRoomManager>();
            secretRoomManager?.NotifySecretDiscovered(secretRoomId);
        }
    }
}

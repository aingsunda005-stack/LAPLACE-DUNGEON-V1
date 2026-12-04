using UnityEngine;
using Laplace.Game.WorldSystem.Interaction;

namespace Laplace.Game.WorldSystem.Doors
{
    /// <summary>
    /// Exposes DoorController to the player WorldInteraction detector with contextual prompt labels.
    /// </summary>
    [RequireComponent(typeof(DoorController))]
    public sealed class DoorInteraction : MonoBehaviour, IWorldInteractable
    {
        [SerializeField] private DoorController doorController;
        [SerializeField] private float interactDistance = 3.0f;

        private void Awake()
        {
            if (doorController == null) doorController = GetComponent<DoorController>();
        }

        public Transform InteractTransform => transform;
        public float MaxInteractDistance => interactDistance;
        public bool CanInteract => doorController != null;

        public string GetInteractionPrompt()
        {
            if (doorController == null) return string.Empty;
            if (doorController.IsLocked)
            {
                return doorController.RequiresKey ? "Unlock with Key [E]" : "Locked Door [E]";
            }
            return doorController.IsOpen ? "Close Door [E]" : "Open Door [E]";
        }

        public void Interact(GameObject interactor)
        {
            doorController?.TryInteractOpenOrToggle();
        }
    }
}

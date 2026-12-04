using System;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Interaction
{
    public interface IWorldInteractable
    {
        Transform InteractTransform { get; }
        float MaxInteractDistance { get; }
        bool CanInteract { get; }
        string GetInteractionPrompt();
        void Interact(GameObject interactor);
    }

    /// <summary>
    /// Executes interaction with the nearest IWorldInteractable detected by InteractionDetector,
    /// supporting keyboard [E] and Android HUD Interact button with cooldown anti-spam.
    /// </summary>
    [DisallowMultipleComponent]
    [RequireComponent(typeof(InteractionDetector))]
    public sealed class WorldInteraction : MonoBehaviour
    {
        [SerializeField] private InteractionDetector detector;
        [SerializeField] private float interactCooldownSeconds = 0.25f;

        private float _lastInteractTime = -10f;

        public IWorldInteractable CurrentTarget => detector != null ? detector.NearestInteractable : null;
        public event Action<string> OnInteractionPromptChanged;

        private void Awake()
        {
            if (detector == null) detector = GetComponent<InteractionDetector>();
        }

        private void Update()
        {
            IWorldInteractable nearest = CurrentTarget;
            string prompt = nearest != null && nearest.CanInteract ? nearest.GetInteractionPrompt() : string.Empty;
            OnInteractionPromptChanged?.Invoke(prompt);
        }

        public bool TriggerPrimaryInteraction()
        {
            if (Time.time - _lastInteractTime < interactCooldownSeconds) return false;
            IWorldInteractable target = CurrentTarget;
            if (target == null || !target.CanInteract) return false;

            _lastInteractTime = Time.time;
            target.Interact(gameObject);
            return true;
        }
    }
}

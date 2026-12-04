using UnityEngine;
using Laplace.WorldSystem.Interaction;

namespace Laplace.Economy.Shop
{
    public class NPCShop : MonoBehaviour, IInteractable
    {
        [Header("Merchant Profile")]
        [SerializeField] private ShopData shopData;
        [SerializeField] private string interactionPrompt = "Trade with Merchant";
        [SerializeField] private Animator npcAnimator;
        [SerializeField] private bool isCurrentlyAvailable = true;

        public ShopData Data => shopData;
        public bool IsAvailable => isCurrentlyAvailable && shopData != null && shopData.isAvailable;

        public string GetPromptText()
        {
            if (shopData == null) return interactionPrompt;
            return $"[{shopData.merchantType}] {shopData.npcName}";
        }

        public bool CanInteract(GameObject interactor)
        {
            return IsAvailable && interactor != null;
        }

        public void Interact(GameObject interactor)
        {
            if (!CanInteract(interactor)) return;

            if (npcAnimator != null)
            {
                npcAnimator.SetTrigger("Greet");
            }

            ShopManager.Instance?.OpenShop(shopData);
        }

        public void SetAvailability(bool available)
        {
            isCurrentlyAvailable = available;
        }
    }
}

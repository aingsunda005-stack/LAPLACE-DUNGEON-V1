using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Database;
using Laplace.Economy.Rewards;
using Laplace.Economy.Utilities;

namespace Laplace.Economy.UI
{
    public class TreasureRewardUI : MonoBehaviour
    {
        [SerializeField] private GameObject popupRoot;
        [SerializeField] private Text chestTierTitleText;
        [SerializeField] private Text rewardSummaryText;

        private void OnEnable()
        {
            var mgr = EconomyManager.Instance?.Treasures;
            if (mgr != null)
            {
                mgr.OnTreasureClaimed += HandleTreasureClaimed;
            }
        }

        private void OnDisable()
        {
            var mgr = EconomyManager.Instance?.Treasures;
            if (mgr != null)
            {
                mgr.OnTreasureClaimed -= HandleTreasureClaimed;
            }
        }

        private void HandleTreasureClaimed(string chestKey, TreasureChestTier tier, TreasureRewardOutcome outcome)
        {
            if (chestTierTitleText != null)
                chestTierTitleText.text = $"{tier} Treasure Unlocked";
            if (rewardSummaryText != null)
                rewardSummaryText.text =
                    $"+{EconomyFormatter.FormatAmount(outcome.goldEarned)} Gold  |  +{EconomyFormatter.FormatAmount(outcome.diamondEarned)} Diamond";
            if (popupRoot != null)
                popupRoot.SetActive(true);
        }

        public void ClosePopup()
        {
            if (popupRoot != null) popupRoot.SetActive(false);
        }
    }
}

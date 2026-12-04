using System;
using UnityEngine;
using UnityEngine.UI;
using Laplace.Economy.Core;
using Laplace.Economy.Rewards;

namespace Laplace.Economy.UI
{
    public class DailyRewardUI : MonoBehaviour
    {
        [SerializeField] private Text streakSummaryText;
        [SerializeField] private Text nextResetTimerText;
        [SerializeField] private Button claimButton;

        private float timerAccumulator;

        private void OnEnable()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr != null)
            {
                mgr.OnDailyProgressUpdated += RefreshCalendar;
                RefreshCalendar(mgr.CurrentProgress);
            }
        }

        private void OnDisable()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr != null)
            {
                mgr.OnDailyProgressUpdated -= RefreshCalendar;
            }
        }

        private void Update()
        {
            timerAccumulator += Time.unscaledDeltaTime;
            if (timerAccumulator < 1f) return;
            timerAccumulator = 0f;
            UpdateCountdownLabel();
        }

        private void RefreshCalendar(DailyProgressSnapshot progress)
        {
            if (streakSummaryText != null)
            {
                streakSummaryText.text = $"Current Streak: Day {progress.currentStreakDay}/7 (Cycles: {progress.completedCycles})";
            }
            if (claimButton != null && EconomyManager.Instance?.DailyRewards != null)
            {
                claimButton.interactable = EconomyManager.Instance.DailyRewards.CanClaimTodayUtc(DateTime.UtcNow);
            }
            UpdateCountdownLabel();
        }

        private void UpdateCountdownLabel()
        {
            var mgr = EconomyManager.Instance?.DailyRewards;
            if (mgr == null || nextResetTimerText == null) return;
            var rem = mgr.GetTimeUntilNextUtcReset(DateTime.UtcNow);
            nextResetTimerText.text = $"Next UTC Reset: {rem.Hours:D2}:{rem.Minutes:D2}:{rem.Seconds:D2}";
        }

        public void OnClickClaimDaily()
        {
            EconomyManager.Instance?.DailyRewards?.RequestClaimDailyReward();
        }
    }
}

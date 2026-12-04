using System.Collections;
using TMPro;
using UnityEngine;

namespace Laplace.Game.MonsterSystem.UI
{
    public sealed class BossWarningUI : MonoBehaviour
    {
        [SerializeField] private CanvasGroup canvasGroup;
        [SerializeField] private TMP_Text warningText;
        [SerializeField] private float displayDuration = 2.6f;

        private Coroutine _activeRoutine;

        public void ShowWarning(string message)
        {
            if (warningText != null) warningText.text = message;
            if (_activeRoutine != null) StopCoroutine(_activeRoutine);
            _activeRoutine = StartCoroutine(ShowRoutine());
        }

        private IEnumerator ShowRoutine()
        {
            if (canvasGroup != null) canvasGroup.alpha = 1f;
            yield return new WaitForSeconds(displayDuration);
            if (canvasGroup != null) canvasGroup.alpha = 0f;
            _activeRoutine = null;
        }
    }
}

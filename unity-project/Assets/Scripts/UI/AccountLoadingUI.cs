using UnityEngine;
using UnityEngine.UI;

namespace Laplace.Game.UI
{
    /// <summary>
    /// Displays a non-blocking or modal loading indicator during online Firebase operations.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AccountLoadingUI : MonoBehaviour
    {
        [SerializeField]
        private GameObject overlayRoot;

        [SerializeField]
        private RectTransform spinnerIcon;

        [SerializeField]
        private Text statusLabel;

        [SerializeField]
        private float spinSpeed = 240f;

        private bool _isVisible;

        private void Update()
        {
            if (_isVisible && spinnerIcon != null)
            {
                spinnerIcon.Rotate(0f, 0f, -spinSpeed * Time.unscaledDeltaTime);
            }
        }

        public void Show(string message = "Memproses...")
        {
            _isVisible = true;
            if (statusLabel != null)
            {
                statusLabel.text = message;
            }

            if (overlayRoot != null)
            {
                overlayRoot.SetActive(true);
            }
        }

        public void Hide()
        {
            _isVisible = false;
            if (overlayRoot != null)
            {
                overlayRoot.SetActive(false);
            }
        }
    }
}

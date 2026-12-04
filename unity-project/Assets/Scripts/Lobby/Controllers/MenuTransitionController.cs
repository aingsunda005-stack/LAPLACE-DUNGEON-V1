using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.Controllers
{
    /// <summary>
    /// Smoothly animates UI panel transitions using CanvasGroup alpha & local anchored slide offsets.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MenuTransitionController : MonoBehaviour
    {
        [System.Serializable]
        public sealed class SectionPanelBinding
        {
            public LobbySection section;
            public CanvasGroup canvasGroup;
        }

        [SerializeField] private List<SectionPanelBinding> panelBindings = new List<SectionPanelBinding>();
        [SerializeField, Range(0.08f, 0.6f)] private float transitionDuration = 0.2f;
        [SerializeField] private float slideOffsetPixels = 28f;

        private Coroutine _activeTransition;

        public void TransitionTo(LobbySection targetSection, bool immediate = false)
        {
            if (_activeTransition != null)
            {
                StopCoroutine(_activeTransition);
                _activeTransition = null;
            }

            if (immediate)
            {
                ApplyImmediate(targetSection);
                return;
            }

            _activeTransition = StartCoroutine(TransitionRoutine(targetSection));
        }

        private void ApplyImmediate(LobbySection targetSection)
        {
            for (int i = 0; i < panelBindings.Count; i++)
            {
                SectionPanelBinding binding = panelBindings[i];
                if (binding.canvasGroup == null) continue;

                bool visible = binding.section == targetSection;
                binding.canvasGroup.gameObject.SetActive(visible);
                binding.canvasGroup.alpha = visible ? 1f : 0f;
                binding.canvasGroup.interactable = visible;
                binding.canvasGroup.blocksRaycasts = visible;
            }
        }

        private IEnumerator TransitionRoutine(LobbySection targetSection)
        {
            CanvasGroup incoming = null;
            var outgoingList = new List<CanvasGroup>();

            for (int i = 0; i < panelBindings.Count; i++)
            {
                SectionPanelBinding binding = panelBindings[i];
                if (binding.canvasGroup == null) continue;

                if (binding.section == targetSection)
                {
                    incoming = binding.canvasGroup;
                }
                else if (binding.canvasGroup.gameObject.activeSelf && binding.canvasGroup.alpha > 0.01f)
                {
                    outgoingList.Add(binding.canvasGroup);
                }
                else
                {
                    binding.canvasGroup.gameObject.SetActive(false);
                }
            }

            float elapsed = 0f;
            if (incoming != null)
            {
                incoming.gameObject.SetActive(true);
                incoming.alpha = 0f;
                incoming.interactable = false;
                incoming.blocksRaycasts = false;
            }

            RectTransform incomingRect = incoming != null ? incoming.transform as RectTransform : null;
            Vector2 targetAnchoredPos = incomingRect != null ? incomingRect.anchoredPosition : Vector2.zero;

            while (elapsed < transitionDuration)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(elapsed / transitionDuration));

                for (int i = 0; i < outgoingList.Count; i++)
                {
                    outgoingList[i].alpha = 1f - t;
                    outgoingList[i].interactable = false;
                    outgoingList[i].blocksRaycasts = false;
                }

                if (incoming != null)
                {
                    incoming.alpha = t;
                    if (incomingRect != null)
                    {
                        incomingRect.anchoredPosition = targetAnchoredPos + new Vector2(Mathf.Lerp(slideOffsetPixels, 0f, t), 0f);
                    }
                }

                yield return null;
            }

            for (int i = 0; i < outgoingList.Count; i++)
            {
                outgoingList[i].alpha = 0f;
                outgoingList[i].gameObject.SetActive(false);
            }

            if (incoming != null)
            {
                incoming.alpha = 1f;
                incoming.interactable = true;
                incoming.blocksRaycasts = true;
                if (incomingRect != null)
                {
                    incomingRect.anchoredPosition = targetAnchoredPos;
                }
            }

            _activeTransition = null;
        }
    }
}

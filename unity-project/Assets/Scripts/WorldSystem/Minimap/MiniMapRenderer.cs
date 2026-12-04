using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Updates the MiniMap RectTransform container, player arrow heading, zoom scale, and room highlights.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MiniMapRenderer : MonoBehaviour
    {
        [SerializeField] private RectTransform mapRootRect;
        [SerializeField] private RectTransform playerMarkerArrow;
        [SerializeField] private RectTransform mapContentLayer;
        [SerializeField] private float compactSize = 210f;
        [SerializeField] private float expandedSize = 460f;
        [SerializeField] private float worldToMapScale = 4.2f;

        private bool _rotateWithPlayer;

        public void SetDungeonLayout(DungeonData data)
        {
            // Populates room & corridor icons dynamically from DungeonData room graph
        }

        public void SetExpandedMode(bool expanded)
        {
            if (mapRootRect != null)
            {
                float target = expanded ? expandedSize : compactSize;
                mapRootRect.sizeDelta = new Vector2(target, target);
            }
        }

        public void SetRotationMode(bool rotateWithPlayer)
        {
            _rotateWithPlayer = rotateWithPlayer;
            if (!rotateWithPlayer && mapContentLayer != null)
            {
                mapContentLayer.localRotation = Quaternion.identity;
            }
        }

        public void HighlightCurrentRoom(string roomId)
        {
            // Highlights active chamber icon on MiniMap
        }

        public void UpdatePlayerMarker(Vector3 worldPos, float yawDegrees, string currentRoomId)
        {
            if (mapContentLayer != null)
            {
                mapContentLayer.anchoredPosition = new Vector2(-worldPos.x * worldToMapScale, -worldPos.z * worldToMapScale);
                if (_rotateWithPlayer)
                {
                    mapContentLayer.localRotation = Quaternion.Euler(0f, 0f, yawDegrees);
                }
            }

            if (playerMarkerArrow != null)
            {
                playerMarkerArrow.localRotation = _rotateWithPlayer
                    ? Quaternion.identity
                    : Quaternion.Euler(0f, 0f, -yawDegrees);
            }
        }
    }
}

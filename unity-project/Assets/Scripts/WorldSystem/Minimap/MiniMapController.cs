using UnityEngine;
using Laplace.Game.WorldSystem.Core;
using Laplace.Game.WorldSystem.SaveSystem;

namespace Laplace.Game.WorldSystem.Minimap
{
    /// <summary>
    /// Controls dungeon MiniMap tracking, expand/collapse UI toggle, and fixed vs player-oriented map rotation.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class MiniMapController : MonoBehaviour
    {
        [SerializeField] private MiniMapRenderer miniMapRenderer;
        [SerializeField] private FogOfWarController fogOfWarController;
        [SerializeField] private bool rotateWithPlayer;
        [SerializeField] private bool isExpanded;

        private Transform _playerTransform;
        private string _currentRoomId;

        public bool RotateWithPlayer => rotateWithPlayer;
        public bool IsExpanded => isExpanded;

        public void InitializeMiniMap(DungeonData data, DungeonProgressData progress)
        {
            _currentRoomId = progress != null ? progress.currentRoomId : data?.startingRoomId;
            miniMapRenderer?.SetDungeonLayout(data);
            miniMapRenderer?.SetExpandedMode(isExpanded);
        }

        public void BindPlayer(Transform player)
        {
            _playerTransform = player;
        }

        public void SetCurrentRoom(string roomId)
        {
            _currentRoomId = roomId;
            miniMapRenderer?.HighlightCurrentRoom(roomId);
        }

        public void ToggleExpanded()
        {
            isExpanded = !isExpanded;
            miniMapRenderer?.SetExpandedMode(isExpanded);
        }

        public void ToggleRotationMode()
        {
            rotateWithPlayer = !rotateWithPlayer;
            miniMapRenderer?.SetRotationMode(rotateWithPlayer);
        }

        private void LateUpdate()
        {
            if (_playerTransform == null || miniMapRenderer == null) return;
            Vector3 pos = _playerTransform.position;
            float yaw = _playerTransform.eulerAngles.y;

            fogOfWarController?.RevealAroundPosition(pos);
            miniMapRenderer.UpdatePlayerMarker(pos, yaw, _currentRoomId);
        }
    }
}

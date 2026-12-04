using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Rooms
{
    /// <summary>
    /// Placed at room interiors or entrance thresholds with isTrigger = true.
    /// Automatically activates RoomController updates or Exit Room completion.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public sealed class RoomTrigger : MonoBehaviour
    {
        [SerializeField] private RoomController targetRoom;
        [SerializeField] private bool isExitCompletionZone;
        [SerializeField] private string playerTag = "Player";

        private BoxCollider _boxCollider;

        private void Awake()
        {
            _boxCollider = GetComponent<BoxCollider>();
            _boxCollider.isTrigger = true;
            if (targetRoom == null)
            {
                targetRoom = GetComponentInParent<RoomController>();
            }
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag(playerTag)) return;

            targetRoom?.HandleTriggerEntered();

            if (isExitCompletionZone)
            {
                var dm = FindObjectOfType<DungeonManager>();
                dm?.CompleteDungeonExit();
            }
        }
    }
}

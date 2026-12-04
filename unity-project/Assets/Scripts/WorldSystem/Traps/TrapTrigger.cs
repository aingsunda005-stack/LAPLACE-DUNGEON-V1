using UnityEngine;

namespace Laplace.Game.WorldSystem.Traps
{
    /// <summary>
    /// Detects player entry or stay inside trap zone to trigger Pressure Plates or apply active trap hits.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public sealed class TrapTrigger : MonoBehaviour
    {
        [SerializeField] private TrapController trapController;
        [SerializeField] private string playerTag = "Player";

        private void Awake()
        {
            GetComponent<BoxCollider>().isTrigger = true;
            if (trapController == null) trapController = GetComponentInParent<TrapController>();
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag(playerTag) || trapController == null) return;
            trapController.ArmAndTrigger();
            trapController.ApplyToVictim(other);
        }

        private void OnTriggerStay(Collider other)
        {
            if (!other.CompareTag(playerTag) || trapController == null) return;
            trapController.ApplyToVictim(other);
        }
    }
}

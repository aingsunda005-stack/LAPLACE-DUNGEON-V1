using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Corridors
{
    public enum CorridorShapeType
    {
        Straight,
        Corner,
        TJunction,
        CrossJunction,
        Narrow,
        Wide
    }

    /// <summary>
    /// Controls modular dungeon corridor geometry variants, dynamic torch lights,
    /// wall decorations, and Android occlusion visibility.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CorridorController : MonoBehaviour
    {
        [Header("Corridor Configuration")]
        [SerializeField] private string corridorId = "corr_01";
        [SerializeField] private CorridorShapeType shapeType = CorridorShapeType.Straight;
        [SerializeField] private float clearWidthMeters = 4.0f;
        [SerializeField] private List<string> linkedRoomIds = new List<string>();

        [Header("Lighting & Decor")]
        [SerializeField] private List<Light> corridorTorches = new List<Light>();
        [SerializeField] private GameObject decorationPropsGroup;

        public string CorridorId => corridorId;
        public CorridorShapeType ShapeType => shapeType;
        public float ClearWidthMeters => clearWidthMeters;
        public IReadOnlyList<string> LinkedRoomIds => linkedRoomIds;

        public void SetDecorationsActive(bool active)
        {
            if (decorationPropsGroup != null)
            {
                decorationPropsGroup.SetActive(active);
            }
        }

        public void SetTorchIntensity(float intensity)
        {
            for (int i = 0; i < corridorTorches.Count; i++)
            {
                if (corridorTorches[i] != null)
                {
                    corridorTorches[i].intensity = intensity;
                }
            }
        }
    }
}

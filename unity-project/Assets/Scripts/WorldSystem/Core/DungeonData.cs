using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.WorldSystem.Core
{
    public enum DungeonThemeType
    {
        AncientStoneCrypt,
        SunkenCrystalSanctum,
        LavaVault
    }

    public enum RoomType
    {
        StartingRoom,
        CombatRoom,
        PuzzleRoom,
        TreasureRoom,
        BossRoomPlaceholder,
        SecretRoom,
        SafeRoom,
        ExitRoom
    }

    [Serializable]
    public struct DungeonRoomDefinition
    {
        public string roomId;
        public string displayName;
        public RoomType roomType;
        public Vector2 minimapCoords;
        public Vector2 minimapSize;
        public string areaLightingPresetId;
        public string checkpointId;
        public bool startsDiscovered;
        public List<string> connectedRoomIds;
    }

    /// <summary>
    /// Modular ScriptableObject describing a dungeon map, visual theme, fog, ambient colors, and room graph.
    /// </summary>
    [CreateAssetMenu(fileName = "DungeonData_New", menuName = "Laplace/World System/Dungeon Data", order = 50)]
    public sealed class DungeonData : ScriptableObject
    {
        [Header("Identity & Theme")]
        public string dungeonId = "crimson_crypt";
        public string dungeonName = "Crimson Stone Crypt";
        [TextArea(2, 4)] public string description;
        public DungeonThemeType themeType = DungeonThemeType.AncientStoneCrypt;
        public string startingRoomId = "room_start";
        public string defaultCheckpointId = "cp_start";

        [Header("World Bounds & Navigation")]
        public Bounds worldBounds = new Bounds(Vector3.zero, new Vector3(110f, 24f, 110f));
        public float explorationRadius = 11f;

        [Header("Lighting & Fog Baseline")]
        public Color ambientLightColor = new Color(0.11f, 0.13f, 0.21f, 1f);
        public Color fogColor = new Color(0.04f, 0.05f, 0.09f, 1f);
        [Range(0.005f, 0.08f)] public float fogDensity = 0.028f;
        public Color torchLightColor = new Color(1f, 0.62f, 0.24f, 1f);
        public float torchBaseIntensity = 2.6f;

        [Header("Room Graph")]
        public List<DungeonRoomDefinition> rooms = new List<DungeonRoomDefinition>();
    }
}

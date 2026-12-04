using System.Collections.Generic;
using Laplace.Game.Lobby.Controllers;
using UnityEngine;

namespace Laplace.Game.Lobby.Camera
{
    /// <summary>
    /// Maps each LobbySection to a dedicated third-person showcase camera target
    /// and drives smooth transitions without abrupt snapping.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class LobbyCameraController : MonoBehaviour
    {
        [System.Serializable]
        public sealed class CameraPosePreset
        {
            public LobbySection section;
            public Vector3 targetOffset = new Vector3(0f, 1.25f, 0f);
            public float distance = 3.8f;
            public float pitchDegrees = 10f;
            public float yawDegrees = 12f;
            public float fieldOfView = 42f;
        }

        [SerializeField] private CharacterCamera characterCamera;
        [SerializeField] private CameraTransition cameraTransition;
        [SerializeField] private List<CameraPosePreset> sectionPresets = new List<CameraPosePreset>();

        public void FocusSection(LobbySection section, bool immediate)
        {
            CameraPosePreset preset = ResolvePreset(section);
            if (characterCamera != null)
            {
                characterCamera.ApplyPreset(preset.targetOffset, preset.distance, preset.pitchDegrees, preset.yawDegrees, immediate);
            }

            if (cameraTransition != null)
            {
                cameraTransition.SetTargetFov(preset.fieldOfView, immediate);
            }
        }

        private CameraPosePreset ResolvePreset(LobbySection section)
        {
            for (int i = 0; i < sectionPresets.Count; i++)
            {
                if (sectionPresets[i].section == section)
                {
                    return sectionPresets[i];
                }
            }

            return section switch
            {
                LobbySection.Character => new CameraPosePreset
                {
                    section = LobbySection.Character,
                    targetOffset = new Vector3(0f, 1.32f, 0f),
                    distance = 2.65f,
                    pitchDegrees = 6f,
                    yawDegrees = 0f,
                    fieldOfView = 36f
                },
                LobbySection.Party => new CameraPosePreset
                {
                    section = LobbySection.Party,
                    targetOffset = new Vector3(0.25f, 1.2f, 0f),
                    distance = 5.1f,
                    pitchDegrees = 12f,
                    yawDegrees = -8f,
                    fieldOfView = 46f
                },
                LobbySection.PlayModeSelect => new CameraPosePreset
                {
                    section = LobbySection.PlayModeSelect,
                    targetOffset = new Vector3(-0.35f, 1.25f, 0f),
                    distance = 3.4f,
                    pitchDegrees = 5f,
                    yawDegrees = 22f,
                    fieldOfView = 39f
                },
                _ => new CameraPosePreset
                {
                    section = section,
                    targetOffset = new Vector3(0.2f, 1.25f, 0f),
                    distance = 3.9f,
                    pitchDegrees = 9f,
                    yawDegrees = 10f,
                    fieldOfView = 42f
                }
            };
        }
    }
}

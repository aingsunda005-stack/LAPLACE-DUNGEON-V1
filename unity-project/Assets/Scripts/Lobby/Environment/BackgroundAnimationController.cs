using UnityEngine;

namespace Laplace.Game.Lobby.Environment
{
    /// <summary>
    /// Animates the 3D Lobby skybox rotation, moving cloud transforms, and subtle environment prop motion.
    /// Zero per-frame heap allocations for steady Android performance.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class BackgroundAnimationController : MonoBehaviour
    {
        [Header("Animated Skybox")]
        [SerializeField] private Material dynamicSkyboxMaterial;
        [SerializeField, Range(0f, 5f)] private float skyboxRotationSpeed = 0.65f;

        [Header("Moving Clouds")]
        [SerializeField] private Transform[] cloudLayerTransforms;
        [SerializeField] private float cloudDriftSpeed = 0.8f;
        [SerializeField] private float cloudWrapRange = 45f;

        [Header("Animated Environment Props")]
        [SerializeField] private Transform[] rotatingRadarOrRingProps;
        [SerializeField] private float propAngularSpeed = 14f;

        private static readonly int RotationShaderId = Shader.PropertyToID("_Rotation");
        private float _skyboxAngle;

        private void Update()
        {
            float dt = Time.deltaTime;
            AnimateSkybox(dt);
            AnimateClouds(dt);
            AnimateEnvironmentProps(dt);
        }

        private void AnimateSkybox(float dt)
        {
            if (dynamicSkyboxMaterial == null || !dynamicSkyboxMaterial.HasProperty(RotationShaderId))
            {
                return;
            }

            _skyboxAngle = (_skyboxAngle + skyboxRotationSpeed * dt) % 360f;
            dynamicSkyboxMaterial.SetFloat(RotationShaderId, _skyboxAngle);
        }

        private void AnimateClouds(float dt)
        {
            if (cloudLayerTransforms == null) return;

            for (int i = 0; i < cloudLayerTransforms.Length; i++)
            {
                Transform cloud = cloudLayerTransforms[i];
                if (cloud == null) continue;

                Vector3 pos = cloud.localPosition;
                pos.x += cloudDriftSpeed * (1f + (i % 2) * 0.25f) * dt;
                if (pos.x > cloudWrapRange)
                {
                    pos.x = -cloudWrapRange;
                }
                cloud.localPosition = pos;
            }
        }

        private void AnimateEnvironmentProps(float dt)
        {
            if (rotatingRadarOrRingProps == null) return;

            for (int i = 0; i < rotatingRadarOrRingProps.Length; i++)
            {
                Transform prop = rotatingRadarOrRingProps[i];
                if (prop != null)
                {
                    prop.Rotate(Vector3.up, propAngularSpeed * dt, Space.Self);
                }
            }
        }
    }
}

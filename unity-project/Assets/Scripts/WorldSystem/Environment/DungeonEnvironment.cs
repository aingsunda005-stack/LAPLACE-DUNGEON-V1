using UnityEngine;
using Laplace.Game.WorldSystem.Core;

namespace Laplace.Game.WorldSystem.Environment
{
    /// <summary>
    /// Coordinates ambient dungeon particles (mist & embers), audio ambience, DungeonLighting, and DungeonFog.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DungeonEnvironment : MonoBehaviour
    {
        [SerializeField] private DungeonLighting dungeonLighting;
        [SerializeField] private DungeonFog dungeonFog;
        [SerializeField] private ParticleSystem ambientDustParticles;
        [SerializeField] private ParticleSystem emberParticles;
        [SerializeField] private AudioSource ambientAudioSource;

        public void ApplyDungeonTheme(DungeonData data)
        {
            dungeonLighting?.ApplyDungeonBaseline(data);
            dungeonFog?.ApplyDungeonBaseline(data);

            if (ambientDustParticles != null && !ambientDustParticles.isPlaying)
            {
                ambientDustParticles.Play();
            }

            if (emberParticles != null)
            {
                if (data != null && (data.themeType == DungeonThemeType.AncientStoneCrypt || data.themeType == DungeonThemeType.LavaVault))
                {
                    emberParticles.Play();
                }
                else
                {
                    emberParticles.Stop();
                }
            }

            if (ambientAudioSource != null && !ambientAudioSource.isPlaying && ambientAudioSource.clip != null)
            {
                ambientAudioSource.loop = true;
                ambientAudioSource.Play();
            }
        }
    }
}

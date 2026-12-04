using System.Collections.Generic;
using Laplace.Game.CharacterSystem.Core;
using Laplace.Game.CombatSystem.Data;
using Laplace.Game.CombatSystem.Effects;
using Laplace.Game.Utilities;
using UnityEngine;

namespace Laplace.Game.CombatSystem.Core
{
    /// <summary>
    /// Global Stage 6 Combat coordinator binding selected Stage 4 RPG class profiles to the active CombatController.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class CombatManager : PersistentSingleton<CombatManager>
    {
        [Header("Class Combat Profiles")]
        [SerializeField] private List<CombatProfileData> classProfiles = new List<CombatProfileData>();

        [Header("Active Scene References")]
        [SerializeField] private CombatController activePlayerCombat;
        [SerializeField] private HitEffectManager hitEffectManager;

        private readonly Dictionary<string, CombatProfileData> _profileLookup =
            new Dictionary<string, CombatProfileData>();

        public CombatController ActivePlayerCombat => activePlayerCombat;
        public HitEffectManager HitEffects => hitEffectManager;

        protected override void Awake()
        {
            base.Awake();
            RebuildLookup();
        }

        private void RebuildLookup()
        {
            _profileLookup.Clear();
            for (int i = 0; i < classProfiles.Count; i++)
            {
                CombatProfileData profile = classProfiles[i];
                if (profile != null && !string.IsNullOrEmpty(profile.classId))
                {
                    _profileLookup[profile.classId.ToLowerInvariant()] = profile;
                }
            }
        }

        public CombatProfileData GetProfileForClass(string classId)
        {
            if (string.IsNullOrEmpty(classId)) return null;
            _profileLookup.TryGetValue(classId.ToLowerInvariant(), out CombatProfileData profile);
            return profile;
        }

        public void RegisterPlayerCombat(CombatController controller)
        {
            activePlayerCombat = controller;
            if (controller != null && CharacterManager.HasInstance && CharacterManager.Instance.ActiveCharacterData != null)
            {
                string id = CharacterManager.Instance.ActiveCharacterData.characterId;
                CombatProfileData profile = GetProfileForClass(id);
                if (profile != null)
                {
                    controller.BindCombatProfile(profile);
                }
            }
        }

        public void RegisterHitEffectManager(HitEffectManager manager)
        {
            hitEffectManager = manager;
        }
    }
}

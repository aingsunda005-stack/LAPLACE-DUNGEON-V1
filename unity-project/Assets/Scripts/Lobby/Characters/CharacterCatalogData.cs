using System;
using System.Collections.Generic;
using UnityEngine;

namespace Laplace.Game.Lobby.Characters
{
    [CreateAssetMenu(fileName = "CharacterCatalogData", menuName = "Laplace/Lobby/Character Catalog Data")]
    public sealed class CharacterCatalogData : ScriptableObject
    {
        [Serializable]
        public sealed class CharacterEntry
        {
            public string characterId = "vanguard_01";
            public string displayName = "Vanguard-01";
            public string roleTitle = "Assault Recon";
            [TextArea(2, 4)]
            public string biography = "Modular tactical operator configured for urban drop zones.";
            public GameObject previewPrefab;
            public bool supportsWeaponIdle = true;
            public string signatureWeaponName = "LX-47 Carbine";
        }

        public List<CharacterEntry> characters = new List<CharacterEntry>();

        public CharacterEntry FindById(string id)
        {
            if (string.IsNullOrEmpty(id)) return null;
            for (int i = 0; i < characters.Count; i++)
            {
                if (characters[i].characterId == id)
                {
                    return characters[i];
                }
            }
            return null;
        }
    }
}

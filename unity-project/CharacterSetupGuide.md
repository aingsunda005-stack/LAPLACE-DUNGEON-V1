# Panduan Setup Karakter 3D Lobby & RPG (CharacterSetupGuide)

Project ini menyertakan prefab placeholder Stage 3 (`OperatorPlaceholder_*.prefab`) dan 4 prefab RPG Tahap 4 (`RPG_Warrior.prefab`, `RPG_Mage.prefab`, `RPG_Archer.prefab`, `RPG_Rogue.prefab`) beserta **4 AnimatorController terpisah** di `Assets/Characters/Animations/`.

## 1. Mengganti Model 3D Karakter (FBX / GLTF)
1. Import file `.fbx` ke `Assets/Characters/Models/` dan atur Rig menjadi **Humanoid**.
2. Buka prefab `RPG_Warrior.prefab` (atau Mage/Archer/Rogue) di Prefab Mode.
3. Ganti child `ModelRig_ReplaceWithHumanoidFBX` dengan mesh FBX asli Anda dan hubungkan **Animator** ke controller kelasnya:
   - `Assets/Characters/Animations/WarriorAnimator.controller`
   - `Assets/Characters/Animations/MageAnimator.controller`
   - `Assets/Characters/Animations/ArcherAnimator.controller`
   - `Assets/Characters/Animations/RogueAnimator.controller`
4. Pertahankan komponen `LODGroup` (LOD 0 >= 45%, LOD 1 >= 12%) serta `SkillCastAnchor` pada posisi tangan/senjata.

## 2. Mengisi Clip Animasi pada Animator Controller
Setiap Animator Controller sudah memiliki **BlendTree `Locomotion`** berbasis parameter `MoveSpeed` (`Idle`, `Walk`, `Run`, `Sprint`) dan seluruh state aksi:
- Aerial: `Jump`, `Fall`, `Landing`, `Dodge`
- Combat & Lobby: `LobbyIdle`, `Attack`, `HeavyAttack`, `Skill1`, `Skill2`, `Skill3`, `Ultimate`, `HitReaction`, `Death`

## 3. Menambah Karakter atau Skill Baru via ScriptableObject
1. Klik kanan di folder `Assets/Characters/Data/` -> **Create → Laplace → Character System → Character Data / Stats Data / Skill Data / Ultimate Data / Animation Data**.
2. Daftarkan asset `CharacterData` baru ke daftar `registeredCharacters` di `CharacterManager.cs` tanpa perlu menulis ulang skrip sistem inti.

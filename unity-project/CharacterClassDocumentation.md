# Character Class Documentation (Tahap 4)

Project menyediakan 4 kelas utama RPG Action 3D beserta controller modular di `Assets/Scripts/CharacterSystem/Classes/`:

| Kelas | Role | Controller | Prefab & Animator |
| :--- | :--- | :--- | :--- |
| **Warrior** | Melee Fighter | `WarriorController.cs` | `RPG_Warrior.prefab` · `WarriorAnimator.controller` |
| **Mage** | Magic Damage Dealer | `MageController.cs` | `RPG_Mage.prefab` · `MageAnimator.controller` |
| **Archer** | Ranged Damage Dealer | `ArcherController.cs` | `RPG_Archer.prefab` · `ArcherAnimator.controller` |
| **Rogue** | Assassin | `RogueController.cs` | `RPG_Rogue.prefab` · `RogueAnimator.controller` |

## Ringkasan Karakteristik & Skillset
- **Warrior**: HP tinggi, Physical Attack tinggi, Defense tinggi, mobilitas sedang, Mana rendah. Skill: `Heavy Slash`, `Shield Break`, `Whirlwind Attack`. Ultimate: `Berserker Awakening`.
- **Mage**: Magic Attack tinggi, Mana tinggi, HP rendah, Defense rendah, serangan jarak jauh. Skill: `Fireball`, `Ice Shard`, `Arcane Blast`. Ultimate: `Meteor Storm`.
- **Archer**: Physical Attack tinggi, Critical Rate tinggi, mobilitas tinggi, HP & Mana sedang. Skill: `Multi Shot`, `Piercing Arrow`, `Rain of Arrows`. Ultimate: `Celestial Barrage`.
- **Rogue**: Attack tinggi, Critical Damage sangat tinggi, mobilitas sangat tinggi, HP sedang, Defense rendah. Skill: `Shadow Strike`, `Dash`, `Phantom Slash`. Ultimate: `Shadow Execution`.

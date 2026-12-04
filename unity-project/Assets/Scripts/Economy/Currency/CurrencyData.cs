using UnityEngine;

namespace Laplace.Economy.Currency
{
    public enum CurrencyType
    {
        Gold = 0,
        Diamond = 1
    }

    [CreateAssetMenu(fileName = "CurrencyData_Gold", menuName = "Laplace/Economy/Currency Data")]
    public class CurrencyData : ScriptableObject
    {
        [Header("Identity")]
        public string currencyId = "gold";
        public string currencyName = "Gold";
        public CurrencyType currencyType = CurrencyType.Gold;

        [Header("Presentation")]
        public Sprite currencyIcon;
        [TextArea(2, 4)]
        public string description = "Primary currency earned from monsters, dungeons, quests, and chests.";
        public Color accentColor = new Color(0.85f, 0.47f, 0.02f, 1f);

        [Header("Limits")]
        [Min(1)] public long maxBalance = 99_999_999L;
        [Min(0)] public long initialBalance = 1850L;
    }
}

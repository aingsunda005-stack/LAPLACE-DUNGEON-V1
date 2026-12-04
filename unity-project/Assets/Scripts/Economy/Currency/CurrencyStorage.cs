using UnityEngine;

namespace Laplace.Economy.Currency
{
    /// <summary>
    /// Stores transient UI read-cache synchronized from Firestore / Dedicated Server.
    /// Never persists authoritative Gold or Diamond balances into PlayerPrefs.
    /// </summary>
    public class CurrencyStorage : MonoBehaviour
    {
        public long LastVerifiedGold { get; private set; }
        public long LastVerifiedDiamond { get; private set; }
        public bool HasVerifiedSnapshot { get; private set; }

        public void CacheServerSnapshot(long gold, long diamond)
        {
            LastVerifiedGold = gold;
            LastVerifiedDiamond = diamond;
            HasVerifiedSnapshot = true;
        }

        public void ClearLocalCache()
        {
            LastVerifiedGold = 0;
            LastVerifiedDiamond = 0;
            HasVerifiedSnapshot = false;
        }
    }
}

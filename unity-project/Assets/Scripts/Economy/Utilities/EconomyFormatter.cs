using System.Globalization;

namespace Laplace.Economy.Utilities
{
    public static class EconomyFormatter
    {
        public static string FormatAmount(long amount)
        {
            return amount.ToString("N0", CultureInfo.InvariantCulture);
        }

        public static string FormatCompact(long amount)
        {
            if (amount >= 1_000_000L)
                return $"{amount / 1_000_000.0:0.##}M";
            if (amount >= 10_000L)
                return $"{amount / 1_000.0:0.#}K";
            return FormatAmount(amount);
        }
    }
}

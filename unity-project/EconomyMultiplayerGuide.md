# EconomyMultiplayerGuide — Validasi Server & Keamanan Transaksi

1. **`CurrencyNetworkSync.cs`**: Menggunakan `NetworkVariableReadPermission.Owner` agar saldo pemain tidak dibocorkan ke pemain lain di dalam room dungeon.
2. **Idempotency (`txId`)**: Setiap permintaan beli/jual menyertakan `txId` unik. Permintaan ulang akibat jitter jaringan ditolak dengan aman oleh server.
3. **Anti-Tamper**: Harga beli, harga jual, waktu UTC harian, dan kelayakan klaim peti ditentukan 100% di server.

# EconomyTestingGuide — 17 Test Cases Verifikasi Tahap 10

1. **Test 1 — Mata Uang Terpisah**: Pastikan saldo Gold dan Diamond tersimpan terpisah dan tidak saling menimpa.
2. **Test 2 — Persistence Saldo**: Beli/jual item lalu logout dan login ulang; pastikan saldo Gold & Diamond tetap tersimpan dari backend.
3. **Test 3 — Pembelian Item NPC Shop**: Beli potion/equipment; pastikan Gold berkurang sesuai harga server, item masuk Inventory Tahap 9, dan `TransactionHistory` bertambah.
4. **Test 4 — Pembelian Saldo Tidak Cukup**: Coba beli item saat Gold/Diamond kurang; pastikan server menolak tanpa mengurangi saldo atau menambah item.
5. **Test 5 — Pembelian Inventory Penuh**: Penuhi seluruh slot bag Tahap 9 lalu coba beli item baru; pastikan transaksi ditolak dan saldo tetap utuh.
6. **Test 6 — Pembelian Multi-Quantity**: Beli `3x` Crimson Flask sekaligus; pastikan total harga dikalikan kuantitas dengan tepat dan masuk stack bag.
7. **Test 7 — Penjualan Item**: Jual item normal dari Inventory; pastikan item berkurang/hilang dan Gold bertambah sesuai harga jual server.
8. **Test 8 — Proteksi Penjualan Item Terpasang**: Coba jual weapon/armor yang sedang equipped; pastikan ditolak sampai di-unequip.
9. **Test 9 — Proteksi Penjualan Item Locked & Quest**: Coba jual item `isLocked = true` atau kategori `QuestItems`; pastikan ditolak.
10. **Test 10 — Klaim Treasure Chest Dungeon**: Buka chest di Dungeon; pastikan hadiah Gold/Diamond/Item masuk Inventory & tercatat di `TransactionHistory`.
11. **Test 11 — Proteksi Klaim Ulang Chest**: Coba klaim chest dengan `chestKey` yang sama atau setelah reconnect; pastikan ditolak.
12. **Test 12 — Klaim Daily Reward**: Klaim hadiah harian Day 1; pastikan masuk saldo/inventory dan status hari berubah menjadi Claimed.
13. **Test 13 — Proteksi Double Claim Harian**: Klaim lagi di hari UTC yang sama (termasuk ubah jam perangkat); pastikan server UTC menolak klaim ganda.
14. **Test 14 — Missed Day Reset Streak**: Uji selisih >= 2 hari UTC pada `evaluateDailyClaimStatus`; pastikan streak reset ke Day 1 dengan bersih.
15. **Test 15 — Quest Reward Validation Gate**: Coba klaim quest yang belum diselesaikan di server; pastikan ditolak oleh `IQuestCompletionProvider`. Hanya quest yang benar-benar selesai di server (mis. mengalahkan Malakor di room multiplayer) yang bisa diklaim.
16. **Test 16 — Transaction History Audit**: Pastikan seluruh transaksi `Buy`, `Sell`, `TreasureReward`, `DailyReward`, `QuestReward`, dan `Upgrade` tercatat lengkap dengan saldo sebelum & sesudah.
17. **Test 17 — Integritas UI Android Landscape**: Verifikasi popup konfirmasi beli/jual, counter mata uang, dan tabel riwayat tidak tumpang tindih atau terpotong.

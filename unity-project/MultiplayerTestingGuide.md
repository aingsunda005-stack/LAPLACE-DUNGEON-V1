# Panduan Pengujian Multiplayer (Minimal 2 Client)

Gunakan **ParrelSync** (2 Unity Editor), build Windows + Android APK, atau mode **Dual Live WebSocket Client** di tab *Multiplayer Online* pada Studio Web.

## Checklist 15 Skenario Pengujian

1. **Login 2 Akun Berbeda**: Client A & B login dengan Player ID dan Nickname unik -> log `[NET-INFO] Authenticated`.
2. **Create Room**: Client A membuat room (Public/Private + Dungeon + Difficulty) -> dapatkan 6-digit `Room ID`.
3. **Join via Room ID**: Client B memasukkan `Room ID` (+ password jika Private) -> cek Room Full / Not Found / Wrong Password handling.
4. **Visibility Antar Pemain**: Client A dan B melihat avatar dan label nama satu sama lain di Dungeon.
5. **Sinkronisasi Gerak**: Gerakkan Client A -> pastikan di layar Client B gerakan halus (interpolasi, tanpa teleport).
6. **Ganti Karakter (Tahap 4)**: Client B mengganti kelas ke Mage/Rogue -> model dan stats di Client A ikut berubah.
7. **Co-op Melawan Monster**: Kedua client mendekati Elite Warden / Crypt Ghoul -> AI berjalan sinkron dari Server.
8. **Dual Attack**: Client A & B menyerang monster bersamaan -> Server memvalidasi jarak dan cooldown masing-masing.
9. **Konsistensi HP Monster**: Verifikasi angka HP dan damage popup identik di kedua client.
10. **Boss Synchronization**: Uji transisi Phase 1 -> 2 -> 3 & Enrage pada Final Boss Malakor beserta loot drop anti-duplikat.
11. **Party Invitation**: Buat party di Client A -> Invite Client B -> Accept -> Ready Check -> kirim Party Chat.
12. **Simulasi Putus Koneksi**: Putuskan jaringan Client B -> status berubah ke `Reconnecting` dengan timer 20 detik.
13. **Reconnect Recovery**: Hubungkan kembali Client B sebelum timer habis -> posisi, karakter, dan room pulih tanpa duplikasi objek.
14. **Player Disconnect**: Biarkan grace timer habis atau Leave Room -> player count berkurang dan daftar party diperbarui.
15. **Host Disconnect**: Putuskan Host (Client A) -> verifikasi apakah kepemimpinan bermigrasi atau room ditutup aman sesuai `HostMigrationPolicy`.

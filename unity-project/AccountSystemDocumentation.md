# Dokumentasi Sistem Akun & Autentikasi (Tahap 2)

## 1. Struktur Database Cloud Firestore

Seluruh data profil akun disimpan di bawah koleksi `users/{uid}` dengan isolasi pemilik ketat:

```text
users/{uid}
├── uid: string               (Identitas Firebase Auth UID)
├── playerId: string          (ID unik 10 digit, contoh: "1000012458", immutable)
├── username: string          (3-20 karakter, unik melalui /usernames/{usernameLower})
├── nickname: string          (3-20 karakter, unik melalui /nicknames/{nicknameLower})
├── email: string             (Email terdaftar)
├── avatarUrl: string         (URL HTTPS dari Firebase Storage atau kosong untuk preset)
├── avatarPresetId: string    (ID avatar bawaan)
├── accountLevel: number      (Dimulai dari 1, hanya dapat diubah backend)
├── accountExp: number        (Progress EXP saat ini, hanya dapat diubah backend)
├── totalExp: number          (Akumulasi EXP total, hanya dapat diubah backend)
├── emailVerified: boolean    (Disinkronkan hanya jika token Firebase verified)
├── registrationDate: timestamp
└── updatedAt: timestamp
```

Koleksi pendukung untuk validasi keunikan atomik tanpa mengekspos PII (email):
- `usernames/{usernameLower}`
- `nicknames/{nicknameLower}`
- `playerIds/{playerId}`

---

## 2. Alur Autentikasi & Keamanan

1. **Pendaftaran (`RegisterManager.cs`)**: Memvalidasi username, email, kekuatan password (minimal 8 karakter + huruf besar + huruf kecil + angka), memeriksa ketersediaan username, menghasilkan Player ID 10-digit unik (`PlayerIDManager.cs`), menulis dokumen profil secara atomik via `WriteBatch`, lalu mengirim email verifikasi resmi.
2. **Verifikasi Email (`AccountVerification.cs`)**: Memanggil `FirebaseUser.ReloadAsync()` untuk membaca status `IsEmailVerified` resmi dari server Firebase. Fitur edit Nickname dan upload Avatar dikunci oleh Security Rules sampai email terverifikasi.
3. **Sesi & Logout (`SessionManager.cs`, `LogoutManager.cs`)**: Password dan access token tidak pernah disimpan di `PlayerPrefs`. Logout membersihkan sesi Firebase SDK dan cache profil lokal sepenuhnya.
4. **Level & EXP (`AccountLevelManager.cs`, `AccountEXPManager.cs`)**: Rumus EXP per level adalah `100 * level^2`. Aturan keamanan Firestore memblokir modifikasi `accountLevel`, `accountExp`, dan `totalExp` dari sisi client.

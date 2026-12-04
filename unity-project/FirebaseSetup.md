# Panduan Setup Firebase untuk Unity Android (Tahap 2)

Ikuti langkah-langkah berikut untuk menghubungkan project Unity (`com.laplace.game`) dengan layanan **Firebase Authentication**, **Cloud Firestore**, dan **Firebase Storage** secara penuh.

---

## 1. Membuat Firebase Project

1. Buka [Firebase Console](https://console.firebase.google.com/).
2. Klik **Add project**, beri nama project (mis. `Laplace-Game`), dan selesaikan pembuatan project.

## 2. Mengaktifkan Firebase Authentication

1. Di menu kiri Firebase Console, buka **Build → Authentication → Get started**.
2. Buka tab **Sign-in method**.
3. Pilih **Email/Password**, aktifkan toggle **Enable**, lalu klik **Save**.

## 3. Membuat Cloud Firestore

1. Buka **Build → Firestore Database → Create database**.
2. Pilih region terdekat (mis. `asia-southeast1` / `asia-east1`).
3. Mulai dalam mode **Production** lalu salin isi `Firebase/firestore.rules` ke tab **Rules** dan klik **Publish**.

## 4. Mengatur Firebase Storage

1. Buka **Build → Storage → Get started**.
2. Salin isi `Firebase/storage.rules` ke tab **Rules** dan klik **Publish**.

## 5. Menghubungkan Firebase dengan Unity

1. Di **Project Overview**, klik ikon **Android** untuk mendaftarkan aplikasi Android:
   - **Android package name**: `com.laplace.game`
   - Unduh file **`google-services.json`**.
2. Letakkan `google-services.json` di dalam folder `Assets/google-services.json` (file ini otomatis diabaikan oleh `.gitignore` agar tidak bocor ke repositori publik).
3. Unduh **Firebase Unity SDK** (.NET 4.x) dari situs resmi Firebase dan import paket berikut ke Unity:
   - `FirebaseAuth.unitypackage`
   - `FirebaseFirestore.unitypackage`
   - `FirebaseStorage.unitypackage`
4. Pastikan **External Dependency Manager (EDM4U)** menyelesaikan dependensi Android Gradle secara otomatis (**Assets → External Dependency Manager → Android Resolver → Force Resolve**).

## 6. Deploy Cloud Functions (Opsional untuk Login Username & EXP Server-Side)

```bash
cd Firebase/functions
npm install
firebase deploy --only functions,firestore:rules,storage
```

## 7. Menguji Login, Register & Build Android

1. Buka `Assets/Scenes/Boot/BootScene.unity` dan tekan **Play** di Unity Editor atau lakukan **Build & Run** ke perangkat Android melalui **File → Build Settings → Android (IL2CPP + ARM64)**.
2. Uji registrasi akun baru, cek inbox untuk mengklik tautan verifikasi email, tekan **Check Verification**, lalu ubah Nickname dan unggah Avatar dari galeri Android.

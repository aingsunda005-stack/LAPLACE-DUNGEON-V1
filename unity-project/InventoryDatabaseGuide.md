# Panduan Database Inventory & Keamanan Cloud Firestore

## 1. Skema Koleksi
- `users/{userId}/inventoryLoadout/{docId}`: Menyimpan `characterId`, `equippedBySlot`, `appliedSkinBySlot`, `capacity`, `maxAccessorySlots`, dan `gold`.
- `users/{userId}/inventoryLedger/{txId}`: Ledger idempotent write-once untuk mencegah transaksi ganda / item duplication.

## 2. Aturan Security Rules & Cloud Functions
- Client **hanya** dapat membaca/menulis dokumen milik `request.auth.uid == userId` dengan validasi skema ketat pada `firestore.rules`.
- Penambahan Gold, Upgrade level tinggi, dan Grant Loot Boss **wajib** melalui server authoritative (`upgradeEquipmentServer` & `grantValidatedLootServer` di `Firebase/functions/index.js`) atau Dedicated Server NGO.

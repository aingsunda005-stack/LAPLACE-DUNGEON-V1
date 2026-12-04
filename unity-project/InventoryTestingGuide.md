# Panduan Pengujian Inventory & Equipment (19 Test Cases — Tahap 9)

Jalankan seluruh 19 skenario verifikasi berikut sebelum merilis build Android:

| # | Test Case | Expected Result |
| :---: | :--- | :--- |
| 1 | Add Item & Capacity Check | Item non-stackable menempati slot terpisah; item baru ditolak saat tas penuh. |
| 2 | Stack Item Limit | Consumable/Material bertambah hingga `maxStack` lalu membuka slot baru bila berlebih. |
| 3 | Split Stack | Membelah stack memindahkan jumlah valid ke slot kosong dan mengurangi slot asal. |
| 4 | Move & Swap Slot | Drag/move memindahkan atau menukar isi slot secara konsisten. |
| 5 | Sort & Filter & Search | Filter 10 kategori, pencarian nama, dan 5 mode sortir berjalan akurat. |
| 6 | Lock & Favorite Guard | Item berstatus `Locked` atau kategori `QuestItems` tidak dapat di-discard. |
| 7 | Equip Weapon Valid Class | Warrior dapat equip Greatsword; penolakan muncul bila class tidak sesuai. |
| 8 | Required Level Validation | Equipment dengan `requiredLevel` lebih tinggi dari level karakter ditolak server. |
| 9 | Equip / Unequip Repeat | Memasang dan melepas equipment berulang tidak menyebabkan stat stacking bug. |
| 10 | Combat Stat Integration | Attack Power & Crit Rate dari Weapon langsung terhitung di `DamageCalculator`. |
| 11 | Armor & Accessory Bonuses | Defense, Max HP, Mana, Stamina, dan Movement Speed diperbarui otomatis. |
| 12 | Configurable Accessory Cap | Mengubah batas slot aksesori (2–5) memblokir equip bila kuota penuh. |
| 13 | Server Upgrade Success/Fail | Gold & Material terpotong atomik; Protected Sigil mencegah penurunan level > +5. |
| 14 | Cosmetic Skin Swap | Memasang skin mengubah visual model tanpa mengubah satu pun stat tempur. |
| 15 | Personal & Party Loot Roll | Drop dari Boss/Chest sesuai tabel rarity dan tingkat kesulitan dungeon. |
| 16 | Round Robin & Need/Greed | Giliran RoundRobin berputar adil; Need/Greed memilih pemenang berdasarkan vote. |
| 17 | Anti-Duplication Claim Guard | Klaim loot kedua pada `dropId` yang sama ditolak server (`Loot already claimed`). |
| 18 | Multiplayer Delta Broadcast | Perubahan weapon/skin Client A langsung terlihat di layar Client B dalam room. |
| 19 | Reconnect & Firestore Persistence | Loadout, skin, dan inventory tetap utuh setelah reconnect atau login ulang. |

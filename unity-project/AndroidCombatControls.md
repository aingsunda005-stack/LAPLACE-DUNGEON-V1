# Panduan Kontrol Touch Android Landscape (Tahap 6)

## 1. Komponen HUD (`AndroidCombatHUD.prefab`)
- **Kiri Bawah**: Virtual Joystick (`TouchCombatController`) mendukung drag multi-touch dengan radius terkalibrasi.
- **Kanan Bawah**: Tombol **Basic Attack**, **Heavy Attack**, **Dodge**, **Block (Hold)**, **Skill 1–3** (dengan `SkillCooldownUI`), **Ultimate**, serta tombol **Target Lock / Switch**.
- **Atas Kiri**: Bar HP, Mana, Stamina, Ultimate Energy, dan indikator Combo Counter (`CombatUIManager`).

## 2. Optimasi Performa Android
- Gunakan `OverlapSphereNonAlloc` di seluruh deteksi hit dan target.
- Warmup pool `HitEffectManager` sebanyak 6 instance per tipe efek & 16 popup `DamageNumberUI` di `Awake()`.
- Gunakan preset URP Android (`Low` / `Medium` / `High`) dari Tahap 1 agar frame rate tetap stabil pada perangkat Android kelas bawah.

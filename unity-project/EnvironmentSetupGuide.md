# Panduan Environment, Lighting & Optimasi Android (Tahap 5)

## 1. Sepuluh Material URP Standar
Seluruh material di `Assets/World/Materials/` (`StoneWall`, `AncientStone`, `DungeonFloor`, `WoodenDoor`, `MetalGate`, `MossyStone`, `Crystal`, `TreasureGold`, `AncientRune`, `LavaSurface`) mengaktifkan `m_EnableInstancingVariants: 1` agar batching GPU pada chipset mobile Android berjalan optimal.

## 2. Lighting & Area Fog
- **DungeonLighting.cs**: Memadukan ambient lighting per area (`CryptStandard`, `TreasureGold`, `BossArenaRed`, `LavaChamberWarm`, `SecretArcaneViolet`, `SafeSanctuaryBlue`, `ExitMoonlight`) dengan animasi flicker obor yang hemat *point light budget*.
- **DungeonFog.cs**: Menggunakan `FogMode.ExponentialSquared` yang melakukan transisi halus antar-ruangan untuk mempertahankan kedalaman atmosferik dan menyembunyikan jarak culling pada Android.

## 3. LOD & Occlusion
Setiap prefab ruangan dan koridor menyertakan komponen `LODGroup` dan `BoxCollider` modular agar Unity Occlusion Culling serta quality preset Low/Medium/High dari Tahap 1 bekerja tanpa hambatan frame rate.

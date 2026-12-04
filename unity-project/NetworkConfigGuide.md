# Network Configuration & Android Optimization Guide

| Parameter | Nilai Default Android | Tujuan |
| :--- | :---: | :--- |
| `serverTickRateHz` | `20 Hz` | Menyeimbangkan akurasi AI Boss dan beban CPU server |
| `clientSendRateHz` | `15 Hz` | Menghemat baterai dan kuota seluler perangkat Android low-end |
| `positionThresholdMeters` | `0.04 m` | Tidak mengirim paket posisi jika karakter diam |
| `rotationThresholdDegrees` | `3.0°` | Mengurangi noise rotasi analog joystick |
| `connectionTimeoutSeconds` | `15 s` | Mendeteksi koneksi gagal lebih cepat |
| `reconnectGraceSeconds` | `20 s` | Memberi waktu pemulihan room sebelum slot dibersihkan |
| `maxMovePacketsPerSecond` | `30` | Rate limiter anti-flood paket movement |
| `maxCombatRequestsPerSecond` | `8` | Rate limiter anti-spam skill/attack |

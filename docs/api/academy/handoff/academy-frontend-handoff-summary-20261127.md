# Ringkasan handoff frontend Academy V2 — 27 November 2026

## APA YANG BERUBAH HARI INI

Tidak ada perubahan source, data bisnis, konfigurasi, atau deployment. Dilakukan verifikasi HTTP terautentikasi langsung ke staging 8070 dan dibuat paket handoff yang memisahkan bukti runtime dari route yang baru terdaftar.

## YANG SUDAH LIVE

Academy `19.0.1.8.1`. Attendance Academy, Fase 2, administrasi jadwal, School Fees berbasis item, dan alias SPP historis merespons GET menurut role uji. Dua OpenAPI identik SHA-256 `bfc9be3a34f19ebde73b5b8a0da69f65d80b88f29f1a2bb63cf14ae1183b63d8`. Ngrok tetap meminta Basic Auth (401 tanpa kredensial).

## YANG TERUJI DI CLONE SAJA

Regresi Academy-only 150/150 PASS sebelum dan sesudah seed demo serta idempotensi seed merupakan hasil clone dari deployment sebelumnya, bukan tes mutasi pada staging hari ini. Route tulis Attendance, tugas, jadwal, dan pembayaran tidak diuji pada staging dalam tugas read-only ini.

## HASIL HTTP STAGING

35 GET HTTP 200; 6 GET HTTP 403 sebagai pembatasan role; 3 GET HTTP 422 pada `my-schedule?scope=semester`; 12 entri route belum diuji HTTP (termasuk 7 metode mutasi). Empat login JSON-RPC akun uji berhasil HTTP 200. Contoh JSON aktual yang disanitasi dan matriks lengkap ada di handoff/evidence. Browser UI belum diuji (`UI_NOT_VERIFIED`).

## AKUN UJI

Admin akademik ID 2569, guru ID 2192, siswa ID 2190/2191 berhasil login uji. Akun `finance_staff` ID 2348 tidak aktif; akun Finance lain adalah owner terlindungi. Akun Wali demo ID 2571 dan siswa demo berjadwal ID 2574–2577 belum memiliki kredensial uji tersedia. Hubungan enrollment/jadwal siswa demo diperiksa read-only; GET jadwal berisi belum dapat dibuktikan melalui sesi siswa. Jangan mengirim kredensial lewat berkas.

## FILE UNTUK DIKIRIM

- `github_handoff/openapi.yaml`
- [`academy-frontend-staging-handoff-20261127.md`](academy-frontend-staging-handoff-20261127.md)
- [`../evidence/academy-frontend-staging-http-evidence-20261127.json`](../evidence/academy-frontend-staging-http-evidence-20261127.json)
- This summary (`academy-frontend-handoff-summary-20261127.md`)

## BLOCKER

Butuh akun testing aktif untuk `finance_staff` serta kredensial uji resmi untuk Wali dan siswa demo berjadwal agar hak akses positif dan tampilan terisi bisa diverifikasi. `scope=semester` memberi 422 pada semester fixture berstatus `draft`. Tidak ada izin mengubah akun atau data pada tugas ini.

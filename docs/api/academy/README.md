# Academy API

## Kontrak canonical

- Backend: addon Odoo `school_academy`.
- Versi addon staging aktif: `19.0.1.14.0` (PostgreSQL 16.16, P1–P3 deployed).
- OpenAPI: [`openapi.yaml`](openapi.yaml), versi `2.8.0-academy.p1p2p3.1`.
- SHA-256: `92260f492223cef8b35d4ca86ba0abb54b49f00ba02f98abb8f3619061615844`.
- Status: **DEPLOYED TO STAGING** (`DEPLOYMENT_PASS_FRONTEND_WRITES_RELEASED` per 2026-12-13; P1 biodata & foto profil, P2 jadwal satu tahun ajaran, P3 detail riwayat kehadiran siswa; P4 tugas & lampiran masih dalam pengembangan).

`openapi.yaml` adalah satu-satunya kontrak Academy yang dipakai untuk implementasi frontend. Periksa `x-implementation-status`, `x-roles`, `x-data-scope`, `x-csrf-required`, dan deskripsi pada operasi.

## Status deployment

Rilis P1–P3 (`school_academy 19.0.1.14.0`, OpenAPI `2.8.0-academy.p1p2p3.1`) telah dideploy ke staging (`https://sizing-prodigy-canister.ngrok-free.dev`) dengan 95/95 regression tests PASS dan 62/62 smoke checks PASS; lihat [`handoff/ACADEMY_P1_P2_P3_STAGING_DEPLOYMENT_RESULT.md`](handoff/ACADEMY_P1_P2_P3_STAGING_DEPLOYMENT_RESULT.md). P4 (tugas pembelajaran & lampiran guru) belum dideploy.

## Dokumen

- [`CHANGELOG.md`](CHANGELOG.md): perubahan kontrak dan keputusan versi.
- [`integration-notes.md`](integration-notes.md): aturan integrasi dan status batas runtime.
- [`handoff/ACADEMY_PROFILE_FRONTEND_HANDOFF.md`](handoff/ACADEMY_PROFILE_FRONTEND_HANDOFF.md): handoff P1 biodata & upload foto profil.
- [`handoff/ACADEMY_SCHEDULE_FRONTEND_HANDOFF.md`](handoff/ACADEMY_SCHEDULE_FRONTEND_HANDOFF.md): handoff P2 jadwal satu tahun ajaran.
- [`handoff/ACADEMY_ATTENDANCE_FRONTEND_HANDOFF.md`](handoff/ACADEMY_ATTENDANCE_FRONTEND_HANDOFF.md): handoff P3 detail riwayat kehadiran siswa.
- [`handoff/ACADEMY_P1_P2_P3_STAGING_DEPLOYMENT_RESULT.md`](handoff/ACADEMY_P1_P2_P3_STAGING_DEPLOYMENT_RESULT.md): hasil migrasi PG16 & deployment staging P1–P3.
- [`handoff/frontend-integration-handoff.md`](handoff/frontend-integration-handoff.md): panduan integrasi untuk frontend (historis 2.4.0).
- [`handoff/backend-change-handoff.md`](handoff/backend-change-handoff.md): kebutuhan backend yang belum terpenuhi.
- [`handoff/revision-result.md`](handoff/revision-result.md): hasil revisi kandidat 2.4.0 pada clone.
- [`evidence/README.md`](evidence/README.md): indeks bukti yang tersedia dan batas pemakaiannya.
- [`archive/README.md`](archive/README.md): daftar kontrak dan dokumen historis.
- [`../../handoff/CODEX_HANDOFF.md`](../../handoff/CODEX_HANDOFF.md): konteks frontend saat ini.

## Kandidat dan historis

OpenAPI 2.2.0 dan kandidat gabungan 30-November berada di `../candidates/`. Kandidat staging 27-November dan changelog sumber disimpan di `archive/`; handoff serta evidence bertanggal dikelompokkan di `handoff/` dan `evidence/`. Salinan root `openapi (2).yaml` telah dipindahkan ke `../candidates/openapi-2.4.0-delivery-copy.yaml`; SHA-256-nya identik dengan canonical, tetapi hanya `openapi.yaml` yang menjadi kontrak aktif.

Handoff 2.4.0 menunjuk mirror `github_handoff/openapi.yaml`, manifest hash, evidence, test harness, dan fixture yang tidak ditemukan pada repository saat inventarisasi ini. Salinan root dibandingkan langsung dengan canonical lokal; mirror eksternal tidak dapat diverifikasi karena filenya tidak tersedia.

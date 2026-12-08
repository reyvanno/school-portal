# Academy API

## Kontrak canonical

- Backend: addon Odoo `school_academy`.
- Kandidat addon: `19.0.1.10.0`.
- OpenAPI: [`openapi.yaml`](openapi.yaml), versi `2.4.0`.
- SHA-256: `b306812898cd26a551ea7855183bde3733b7774756d4c3139263edd3c7d2b07b`.
- Status: kandidat yang diimplementasikan dan diuji pada clone terisolasi; **belum dideploy**. Jangan menyamakan kontrak atau PASS clone dengan staging/runtime.

`openapi.yaml` adalah satu-satunya kontrak Academy yang dipakai untuk implementasi frontend. Periksa `x-implementation-status`, `x-roles`, `x-data-scope`, `x-csrf-required`, dan deskripsi pada operasi. Endpoint yang hanya terdaftar belum tentu tersedia di staging.

## Status deployment

Laporan integrasi 2.4.0 menyebut kandidat addon dan pengujian clone. Tidak ada bukti bahwa staging saat ini telah diperbarui ke `19.0.1.10.0`; karenanya endpoint baru bertanda clone-only berstatus `CONTRACT_VERIFIED` / `IMPLEMENTED_ON_CLONE`, tetapi `STAGING_VERIFIED`, `RUNTIME_VERIFIED`, `UI_VERIFIED`, dan `UAT_VERIFIED` tetap `NOT_TESTED` kecuali ada bukti terpisah.

## Dokumen

- [`CHANGELOG.md`](CHANGELOG.md): perubahan kontrak dan keputusan versi.
- [`integration-notes.md`](integration-notes.md): aturan integrasi dan status batas runtime.
- [`handoff/frontend-integration-handoff.md`](handoff/frontend-integration-handoff.md): panduan integrasi untuk frontend.
- [`handoff/backend-change-handoff.md`](handoff/backend-change-handoff.md): kebutuhan backend yang belum terpenuhi.
- [`handoff/revision-result.md`](handoff/revision-result.md): hasil revisi kandidat 2.4.0 pada clone.
- [`evidence/README.md`](evidence/README.md): indeks bukti yang tersedia dan batas pemakaiannya.
- [`archive/README.md`](archive/README.md): daftar kontrak dan dokumen historis.
- [`../../handoff/CODEX_HANDOFF.md`](../../handoff/CODEX_HANDOFF.md): konteks frontend saat ini.

## Kandidat dan historis

OpenAPI 2.2.0 dan kandidat gabungan 30-November berada di `../candidates/`. Kandidat staging 27-November dan changelog sumber disimpan di `archive/`; handoff serta evidence bertanggal dikelompokkan di `handoff/` dan `evidence/`. Salinan root `openapi (2).yaml` telah dipindahkan ke `../candidates/openapi-2.4.0-delivery-copy.yaml`; SHA-256-nya identik dengan canonical, tetapi hanya `openapi.yaml` yang menjadi kontrak aktif.

Handoff 2.4.0 menunjuk mirror `github_handoff/openapi.yaml`, manifest hash, evidence, test harness, dan fixture yang tidak ditemukan pada repository saat inventarisasi ini. Salinan root dibandingkan langsung dengan canonical lokal; mirror eksternal tidak dapat diverifikasi karena filenya tidak tersedia.

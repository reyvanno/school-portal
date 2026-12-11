# Dokumentasi School Portal

Dokumentasi proyek dipisahkan berdasarkan API aktif, hasil UAT, blueprint frontend, dan arsip sumber historis.

## Acuan aktif

- Backend staging yang dilaporkan pada 30 November 2026: Odoo Academy `19.0.1.8.1`, Library `19.0.1.0.0`, port `8070`.
- URL staging non-secret: `https://sizing-prodigy-canister.ngrok-free.dev` (tetap memerlukan Basic Auth yang diserahkan secara privat).
- Kontrak modul: [Academy](api/academy/README.md) dan [Library](api/library/README.md). Belum ada satu OpenAPI gabungan yang lengkap dan terverifikasi untuk seluruh Library.
- UAT API terbaru: [UAT](uat/README.md), [evidence HTTP](uat/http-evidence.json), dan [audit kesiapan frontend](uat/frontend-readiness-audit.md).
- Rancangan gabungan 30 November disimpan terpisah di [candidates](api/candidates/openapi-uat-combined-20261130.yaml); dokumen tersebut secara eksplisit menyebut dirinya rancangan dan bukan bukti runtime.
- [Blueprint frontend akademik](frontend-academic-blueprint.md) tetap menjadi acuan rancangan dan audit Academy.

## Status verifikasi

Backend melaporkan akun/data fixture deployed, 8/8 sesi login dan 31/31 pemeriksaan HTTP lulus pada staging. Hasil HTTP mencakup respons izin yang diharapkan (403) dan isolasi data (404). Pengujian browser/Vue tetap **NOT_VERIFIED**; jangan menyamakan hasil backend tersebut dengan UAT frontend.

## Arsip

Paket handoff, source Academy, dan salinan OpenAPI duplikat dipertahankan di [archive](archive/README.md). Tidak ada source code yang diekstrak, diubah, atau dihapus; paket referensi backend tetap tersedia dalam arsip.

## Catatan discrepancy

- OpenAPI gabungan kandidat tidak lengkap terhadap dokumentasi Library yang terpisah dan menyebut Library `19.0.0.4.0`, sedangkan deployment UAT melaporkan `19.0.1.0.0`.
- Kandidat gabungan memuat peringatan desain Fase 2 yang perlu diselaraskan dengan bukti runtime 30 November.
- Login staging dibuktikan melalui sesi Odoo; `/api/v1/auth/login` belum tercatat sebagai endpoint yang diuji dalam evidence terbaru.
- Kebijakan password awal menurut requirement owner dan konfigurasi backend harus dibaca bersama; jangan mengambil konfigurasi aktif dari asumsi atau mengirim operasi provisioning sebelum kontraknya diverifikasi.

# Hasil revisi integrasi frontend — 3 Desember 2026

> Delivery report states that a later B03/B10 ClamAV verification was completed (203 tests claimed). The referenced `FRONTEND_REAL_UPLOAD_VERIFICATION_RESULT.md` and its test evidence were not included in this workspace, so that addendum is not independently verifiable here. The claims below remain a handoff report, not evidence that staging or this frontend passed UAT.

Kandidat `school_academy 19.0.1.10.0`, kontrak **2.4.0**. Implementasi terbatas pada kebutuhan yang diminta, memakai model, penugasan, workflow, kalkulasi dan histori existing. Tidak ada dashboard agregat atau deployment. Manifest perubahan source `frontend-revision-source-changes.json` dirujuk oleh delivery report tetapi tidak disertakan pada workspace.

**Status penyelesaian:** 11 kebutuhan API telah diimplementasikan dan diverifikasi pada kandidat clone. Regresi akhir **201 tes lulus** (181 Academy + 20 Library; baseline 182 + 19 baru), failure/error 0; source aplikasi sama sebelum/sesudah run dan saat paket bukti dibuat. UAT HTTP memakai 8 akun existing, **43 pemeriksaan lulus**; fixture ulang created 0, mapping dan versi publikasi stabil. **Blocker upload operasional belum seluruhnya tertutup:** scanner nyata dan corpus kompatibilitas DOC/PPT independen tidak tersedia. Tidak ada klaim GO atau kesiapan produksi.

## Persetujuan dan batas

Acuaannya adalah gap audit/matriks/keputusan/proposal frontend serta hasil TASK-04 terbaru, bukan audit umum baru. Owner secara eksplisit menyetujui: kontrak additive C01–C07/C09 versi 2.4.0; submitted absensi sebagai seal, roster lengkap, reopen admin Academy beralasan; dan clean-only upload dengan penolakan konten aktif/encrypted serta blokir legacy belum dipindai. Review wali hanya draft/generated; finalisasi/publikasi tetap admin. Precedence rapor V1/V2, katalog/bobot global admin, signer existing dan histori legacy tidak diganti.

Target runtime hanya `smk_academy_predeploy_gate_20261203`, port loopback **18096**, cron 0. Backup custom database dan filestore dibuat sebelum perubahan pada `.odoo-frontend-revision-20261203`. Pengujian Library post-install dijalankan tanpa `-u school_library`; tidak ada upgrade Library. Akun sintetis sementara pada tes dibatalkan oleh transaksi test. Fixture permanen hanya tambahan dalam namespace UAT existing pada clone tersebut.

## Hasil per kebutuhan

| No. | Kondisi sebelum | Perubahan / endpoint | Hak akses dan hasil verifikasi | Status kandidat |
| --- | --- | --- | --- | --- |
| 1 | Aktivitas existing belum mengekspos seluruh input/edit/delete yang dibutuhkan; komponen global read-only guru | CRUD `/api/v2/academy/learning-assignments`; `component_id`, `max_score`, jenis existing; DELETE draft tanpa histori. Katalog GET assessment-components; tidak membuka CRUD master bagi guru | Guru hanya load efektif miliknya, kelas/mapel/semester diturunkan dari load. Komponen harus satu mapel; skala/jenis/komponen terbit tidak dapat diubah. Tes own/cross-load/draft/published dan katalog admin-only mutation | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 2 | DTO policy/gradebook hanya ID dan skor minimal | Label/code/sequence komponen, aggregation, score_is_set, label siswa/kelas/mapel, summary_only pada policy/gradebooks | Parent sudah scoped. Mesin mean/manual, bobot dan rounding existing. Tes 18/20 → 90 dan metadata; wali components kosong sebagai summary | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 3 | Rapor V1 minimal; V2 belum lengkap identitas/catatan/predikat | GET report-cards V1/V2 diperkaya student/class/year, lines, letter_grade/description, catatan dan GPA sesuai resource | Scope existing dipertahankan: V1 guru kelas berizin; V2 siswa pemilik published/locked, wali efektif, admin. Draft/foreign tetap ditolak. PDF TASK-04 tetap diuji | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 4 | Field catatan ada tetapi tidak ada aksi wali yang terbatas; review belum tersedia | PATCH V2 report-cards/{id}/homeroom-note; POST .../review; JSON audit internal actor/waktu/alasan pada report existing; field ORM admin-only, wali membaca lewat API terotorisasi, siswa tidak mendapat draft note history | Read access + wali efektif/admin Academy, draft/generated, row lock. Elevasi hanya field yang ditetapkan server. Guru tidak mendapat write umum; finalize/publish wali 403; published note 409 | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 5 | Histori tersimpan, GET publik belum ada | GET V2 report-cards/{id}/revisions (snapshot) dan .../revision-logs (audit koreksi), masing-masing paginated | Izin sama dengan detail V2. Legacy versi 0 tidak di-backfill. Snapshot immutable lama tetap. Tes snapshot own/foreign dan pembacaan old/new score audit | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 6 | Filter gradebook/rapor/kelas diabaikan; V2 search terbatas | Filter resmi per resource pada OpenAPI: tahun, semester, kelas, mapel, load, siswa, state; search/page/per_page | Domain beririsan dengan otorisasi sebelum count/page pada gradebook/rapor/katalog/policy/roster. Assignment semester TASK-01 dipertahankan. Tes ID mustahil, integer invalid, no-match search, page invalid dan halaman disjoint | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 7 | Histori file belum mengekspos seluruh metadata revisi | GET files existing menambah submitted_at UTC, actor_user_id, is_late, reason; content/files tetap | Reuse submission.revision immutable, tidak mengambil waktu/alasan dari nama file. Siswa pemilik/pengampu efektif/admin saja. Tes dua revisi beserta isi/alasan/actor/waktu | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 8 | Submission guru hanya student_id/enrollment_id | DTO submission menambah student_name, class_id/class_name, subject_id | Setelah scope assignment/submission diperiksa; tidak membuka biodata global. Tes roster submission guru dan penolakan file wali non-pengampu | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 9 | Detail absensi hanya marked records | GET canonical attendance/sessions/{id}/students, paginated, dengan siswa eligible belum ditandai berstatus null; detail memberi marked/unmarked counts | Guru sesi/admin existing. Enrollment mengikuti tanggal sesi, tahun dan kelas; bukan penempatan saat ini. Tes dua eligible, satu/dua unmarked | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 10 | Submitted masih editable; submit/reopen API belum ada | POST canonical .../submit dan .../reopen; model seal, row lock dan submission_history append | Semua eligible wajib ditandai, tidak ada absent otomatis. Submitted menolak create/write record dan mutation sesi lewat API/ORM. Reopen admin Academy dengan alasan wajib; guru koreksi sesudah reopen, audit existing tetap | IMPLEMENTED_AND_VERIFIED_ON_CLONE |
| 11 | Wali sudah membaca sebagian roster/ringkasan, kelengkapan belum mencakup missing gradebook | Filter students/class-enrollments, summary gradebooks dan GET V2 gradebook-monitoring dengan semester wajib | Wali kelas efektif read-only, guru hanya gradebook yang dapat dibaca menurut penugasannya, admin scope existing. missing/unconfigured/incomplete/complete dibedakan. Tes pergantian guru mencegah metadata gradebook guru sebelumnya terekspos | IMPLEMENTED_AND_VERIFIED_ON_CLONE |

`missing` pada monitoring berarti tidak ada gradebook yang dapat dibaca dalam scope pengguna. Filter subject_id rapor menyaring keberadaan baris mapel dan tidak memproyeksikan isi rapor. Enam kategori Tugas/Ulangan/Praktik/Proyek/UTS/UAS memakai label komponen/policy admin; enum assignment_type existing tetap empat jenis. Tidak ada ledger atau master baru.

## File diubah

| Area | Path aplikasi |
| --- | --- |
| Manifest | `school_academy/__manifest__.py` |
| Controller | `school_academy/controllers/academy_api.py`, `attendance_api.py`, `phase2_api.py`, `submission_file_api.py`, `frontend_queries.py` |
| Model / service | `school_academy/models/api_service.py`, `attendance.py`, `phase2_learning.py`, `phase2_report.py`, `reports.py`, `submission_files.py`, `submission_validation.py` |
| Tes | `school_academy/tests/__init__.py`, `fixture_documents.py`, `test_frontend_revision.py`, `test_academy_security_accounts.py`, `test_semester_submission_teaching.py` |

Total 18 file aplikasi ditambah/diubah, **0 file Library**. Dua tes existing hanya disesuaikan harness-nya: mock request helper bersama serta PDF sintetis valid/scanner stub terisolasi; assertion baseline dipertahankan. Kontrak: `openapi.yaml`, `github_handoff/openapi.yaml`; inventory/validator dan negative checks pendukung pada `docs/academy-openapi-*` serta `docs/test_academy_openapi_inventory.js`. Dokumentasi: laporan ini, changelog dan handoff yang ditautkan. Harness/fixture/evidence terbatas pada `docs/academy-frontend-revision-*` dan `docs/frontend-revision-*`; log mentah/backup tetap privat di lab clone.

## Integritas dan keamanan upload

Delivery report describes a correction mismatch and says the clone implementation and fixture were corrected. The referenced before/after JSON evidence is not included here; treat those details as reported clone results, not independently reproduced runtime evidence.

Delivery report also records a clone integrity investigation. The referenced integrity JSON artifacts and test harness are not present in this repository, so no independent claim is made here about those clone checks.

| Blocker upload | Perubahan / bukti | Batas status |
| --- | --- | --- |
| B02 struktur/signature/container | Worker parser timeout 15 detik; PDF object/action, image verify/load, ZIP CRC/required part/type/ukuran/path, OLE typed streams, konten aktif/encrypted ditolak; signature-only dihapus | Tes valid PDF/PNG/JPG/JPEG/DOCX dan malformed/type swap/external relationships lulus. Klaim seluruh varian Office tidak dibuat |
| B03 kompatibilitas 10 format | Daftar ekstensi tetap 10; tidak dikurangi diam-diam | **BELUM TERBUKTI penuh**: corpus DOC/PPT yang dapat dibuka ulang secara independen dan LibreOffice tidak tersedia. Acceptance kompatibilitas tidak ditutup hanya dengan parser buatan sendiri |
| B04 konfigurasi/resource caps | Integer positif/cap, file/count/total, pembacaan multipart incremental bounded, seluruh stream tetap rewind pada retry | Regresi konfigurasi invalid dan batas baca lulus. Proxy/ngrok boundary aktual tidak diuji atau diubah |
| B10 scanner/legacy/download | Synchronous ClamAV fail-closed, timeout; clean digest sebelum revisi dibuat. Custom download, standard stream/token dan ORM read bytes menolak legacy tanpa verdict. Aksi RPC admin `ir.attachment.action_scan_submission` memindai bytes existing tanpa mengganti file/revisi | **Scanner operasional belum tersedia**: clamscan tidak ditemukan; status Defender tidak dapat diperiksa karena Access denied. Clean/reject/outage/timeout diuji dengan scanner sintetis terisolasi. File UAT lama tetap unscanned dan tidak diberi verdict palsu |
| B08 crash/orphan | Scanner gagal sebelum revision/attachment, regresi tanpa orphan database; transaksi dan GC Odoo existing dipertahankan | **Crash process setelah commit / physical-orphan recovery belum diuji**. Tidak diklaim tertutup oleh tes rollback atau retry |

Pemeriksaan tipe legacy mengacu pada [MS-DOC FibBase](https://learn.microsoft.com/en-us/openspecs/office_file_formats/ms-doc/26fb6c06-4e5c-4778-ab4e-edbf26a545bb) dan struktur [MS-PPT PowerPoint Document Stream](https://learn.microsoft.com/en-us/openspecs/office_file_formats/ms-ppt/1fc22d56-28f9-4818-bd45-67c2bf721ccf); referensi spesifikasi tidak menggantikan uji kompatibilitas aplikasi atau malware scanner nyata.

## Kontrak dan handoff

The delivery report identifies OpenAPI **2.4.0** and 171 in-scope operations. Use the current canonical [`../openapi.yaml`](../openapi.yaml); the external mirror and inventory artifacts cited by the report were not included here. Thirteen attendance operations marked `historical_not_active` remain in the contract.

SHA-256 root dan mirror:

```text
b306812898cd26a551ea7855183bde3733b7774756d4c3139263edd3c7d2b07b
```

Approval/hash evidence and the delivery artifact hash manifest were referenced by the source report but were not included. See the repository [changelog](../CHANGELOG.md) and [frontend integration handoff](frontend-integration-handoff.md) for the retained project documentation.

## Pengujian dan fixture

Perintah menggunakan Python bundled Odoo, target clone di atas:

```text
python docs/academy-frontend-revision-runner.py baseline
python docs/academy-frontend-revision-runner.py focused
python docs/academy-frontend-revision-runner.py academy
python docs/academy-frontend-revision-runner.py regression
python docs/academy-frontend-revision-runner.py library
python docs/academy-frontend-revision-evidence.py tests
python docs/academy-frontend-revision-runner.py fixture
python docs/academy-frontend-revision-http.py
python docs/academy-frontend-revision-evidence.py fixture
node docs/test_academy_openapi_inventory.js
node docs/academy-openapi-validate.js docs/frontend-revision-http-trace.json
node docs/academy-openapi-validate.js docs/frontend-revision-uat-http-trace.json
python docs/academy-frontend-revision-package.py
```

| Run akhir | Tes unik | Failure | Error | Exit |
| --- | ---: | ---: | ---: | ---: |
| Academy seluruhnya, source dipin | 181 | 0 | 0 | 0 |
| Library seluruhnya, tanpa upgrade | 20 | 0 | 0 | 0 |
| Total, baseline 182 + 19 baru | **201** | **0** | **0** | **0** |

The delivery report records inventory checks, trace counts and clone UAT claims. Its harness, fixture, machine results, and command-results JSON are not included in this workspace and were not independently checked.

The source report states PASS for its clone test scope, with limitations. Machine results, sanitized logs and HTTP UAT evidence referenced there were not included in this workspace and were not independently checked.

The report describes a clone fixture and idempotency checks. Its fixture mapping/evidence file was not included in the repository; no staging data changes or fixture operations were made in this task.

## Batas penyelesaian

Tidak ada keputusan bisnis tambahan yang diterapkan di luar persetujuan percakapan. Seluruh perbaikan tersedia pada source/clone; staging asli tetap tidak di-deploy. Vue repository/build/browser, HTTPS proxy/ngrok, AV nyata, compatibility DOC/PPT independen, dan crash setelah commit belum diverifikasi. Karena blocker eksternal tersebut, laporan ini **tidak menyatakan seluruh blocker upload/produksi selesai**. Langkah berikutnya tetap dalam scope ini: sediakan scanner dan corpus yang dapat diverifikasi untuk menutup acceptance upload yang tersisa; tidak otomatis membuka fase atau deployment lain.

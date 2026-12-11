# Catatan Integrasi Frontend Academy

Kontrak normatif: [`openapi.yaml`](openapi.yaml) 2.4.0. Kandidat addon: `school_academy 19.0.1.10.0`; implementasi/test dilaporkan pada clone, belum deployment staging. Jangan mengirim request mutasi ke staging hanya karena kontrak tersedia.

## Authentication, session, dan CSRF

- Auth tetap memakai `/api/v1/auth/` dan shared Axios client `src/api/client.js` dengan cookie session Odoo dan `withCredentials`.
- Jangan membaca/menulis cookie session dari UI, log, atau dokumentasi.
- Untuk operasi yang menandai `x-csrf-required: true`, gunakan helper CSRF/auth yang sudah tersedia; pertahankan session cookie. Jangan membuat Axios instance lain.
- Mutasi multipart wajib menyertakan field `csrf_token`; jangan set boundary multipart secara manual, biarkan browser/Axios menyusunnya. Tangani kemungkinan respons CSRF/proxy HTML sebelum JSON.

## Role, scope, dan status

- Role portal: `student`, `subject_teacher`, `homeroom_teacher`; role admin Academy/system tetap backend-only untuk halaman portal.
- `x-roles` dan scope endpoint adalah otoritatif. Filter ID harus tetap beririsan dengan scope backend; ID yang dikirim UI tidak memberikan hak akses.
- Kontrak tidak sama dengan deployment. 2.4.0 menyebut banyak operasi `implemented` pada clone, tetapi belum staging. Gunakan status terpisah: `CONTRACT_VERIFIED`, `IMPLEMENTED_ON_CLONE`, `STAGING_VERIFIED`, `API_CONNECTED`, `RUNTIME_VERIFIED`, `UI_VERIFIED`, `UAT_VERIFIED`, `BLOCKED`, `NOT_TESTED`.
- V1 dan V2 hidup berdampingan. Pilih per resource/operasi; jangan mengganti prefix secara global.

## Error, pagination, dan filter

- Pertahankan envelope dan `meta` tepat seperti schema operation. Validasi response sebelum memetakan; response valid kosong bukan kegagalan.
- Gunakan `page`/`per_page` dan filter yang dideklarasikan pada operation saja. Terapkan fetch-all hanya dengan mengikuti `meta.total`/pagination secara benar; jangan menyimpulkan total dari halaman pertama.
- 401/session expired ditangani interceptor/store bersama; 403/404/409/422 tetap menjadi pesan ramah di UI dan error teknis aman di developer log, tanpa raw response atau secret.

## Assignment, submission, dan file

- Aktivitas guru memakai `/api/v2/academy/learning-assignments`; draft memakai POST/PATCH/DELETE dan publish POST sesuai schema. Teaching assignment tetap dipilih dari endpoint scoped.
- Submission teks memakai `/api/v2/academy/learning-assignments/{assignment_id}/my-submission` (GET/PUT); revisi teks memakai `/api/v2/academy/submissions/{submission_id}/revisions` (POST dengan `content` dan `reason`). Riwayat file memakai endpoint files yang terpisah.
- Upload file menggunakan multipart berulang field `files` dan `csrf_token`; kontrak mendukung format dokumen yang diterima backend, bukan hanya PDF. Batas default 5 berkas, 10 MiB per berkas, 25 MiB total; batas konfigurasi dapat berubah. Jangan hardcode cap server lebih tinggi/berbeda sebagai jaminan.
- Unduh melalui session dan route privat; URL buatan frontend tidak diperbolehkan. File lama tanpa verdict clean atau digest cocok tidak boleh dianggap aman/siap diunduh. Scanner harus memberi verdict clean sebelum revisi baru dibuat; outage/reject ditolak.

## Assessment, gradebook, dan rapor

- Gunakan `score_is_set` untuk membedakan nilai nol dari nilai kosong. Jangan menghitung nilai akhir; gunakan hasil backend.
- Guru mapel hanya mengubah operasi nilai yang diizinkan; tidak memiliki CRUD kebijakan/bobot global.
- Monitoring wali memakai endpoint gradebook monitoring dengan `semester_id` wajib dan summary-only. Wali tidak mengubah komponen nilai.
- Wali dapat PATCH `report-cards/{report_id}/homeroom-note` dengan `{note, reason}` dan POST `/review` dengan `{reason}` hanya sesuai status draft/generated. Review bukan finalisasi/publikasi. Finalize/publish dan report revision tetap role Admin Academy.
- Revision snapshots dan revision logs adalah dua GET berbeda. Jangan menyamakan keduanya atau mengarang riwayat legacy yang belum memiliki snapshot.

## Attendance

- Gunakan hanya canonical `/api/v1/academy/attendance/...` untuk integrasi Academy. Tiga belas operasi `/api/v1/attendance/...` yang tersisa di OpenAPI bertanda `historical_not_active`/`documentation_only`; jangan memanggilnya.
- Teacher session roster ada di `/sessions/{session_id}/students`; periksa pagination dan pertahankan siswa tanpa tanda sebagai `null`/unmarked. Jangan mengubah unmarked menjadi absent.
- PUT records memakai nilai `present`, `excused`, `sick`, `absent` dan field `reason`. Submit sesi adalah POST `/submit`, mengunci sesi dan mensyaratkan roster lengkap. Reopen POST `/reopen` hanya `academic_admin` dengan alasan wajib; jangan tampilkan pada role portal.
- Wali hanya membaca rekap homeroom yang discope ke penugasan efektif; tidak mendapat roster sesi guru atau mutasi.

## Batas verifikasi

Laporan 2.4.0 menyatakan 201 tes backend unik PASS, 56 trace regresi + 35 trace UAT API, dan delapan akun/43 pemeriksaan UAT pada clone. Itu adalah bukti clone, bukan staging, browser School Portal, atau integrasi Vue ini. Artefak evidence, mirror GitHub, manifest hash, source 1.10.0, dan harness yang dirujuk tidak ikut tersedia di root saat audit; paket source lama yang tersimpan adalah 1.8.1. Karena itu detail tersebut belum dapat direproduksi di repository ini. Runtime staging dan browser UAT tetap `NOT_TESTED`.

# Academy API Changelog

> Catatan versi historis dipertahankan. Kontrak untuk integrasi frontend adalah OpenAPI 2.4.0 di `openapi.yaml`; kandidat ini belum dibuktikan terdeploy pada staging.

## 3 Desember 2026 — TASK-04 (approval owner)

Kontrak menjadi `2.3.1-report-pdf-attendance-status`. Owner menyetujui proposal metadata dan versi melalui percakapan. SHA-256 root dan mirror: `b67e4e6546bcf0b0233d920436bbba43f8469712dd718ef1db47a17a19f1208d`.

Tiga belas operasi historis `/api/v1/attendance/*` dipertahankan dengan `historical_not_active`, `documentation_only`, dan `x-runtime-verified: false`. Pengganti canonical dicantumkan hanya bila tersedia, dengan cakupan partial; roster, submit/seal, approval koreksi dan audit REST belum tersedia. Tidak ada alias, penghapusan, deprecated baru, perubahan role, request atau response schema. Bukti HTTP 404 adalah bukti negatif, bukan runtime sukses. PDF menggunakan action/template existing dan metadata nama signer terbatas; tidak ada endpoint PDF baru. Manifest Academy tetap `19.0.1.9.0`; belum deployment, NO-GO tetap.

## 3 Desember 2026 — rekonsiliasi pre-deployment

Versi kontrak tetap `2.3.0-semester-submission-files` (koreksi dokumentasi, belum deployment). GET dan POST `assignments/{id}/my-submission/files` khusus identitas siswa pemilik yang diturunkan dari sesi; guru/admin membaca karya melalui GET `submissions/{id}/files` atau download route sesuai scope. Guru/admin tanpa submission sendiri mendapat 404 pada route `my-submission`. Tidak ada perluasan izin backend.

Seluruh empat operasi file diperiksa terhadap controller/service: envelope schema metadata dan error JSON, path parameter, session, multipart `files` berulang, catatan/reason, CSRF HTML/JSON 400, konflik workflow 409, internal 500, serta kemungkinan body ditolak proxy/Odoo 413. Batas array bukan konstanta publik `maxItems: 5` karena parameter operator dapat berubah; default tetap 5 file, 10485760 byte/file dan 26214400 byte total. Tidak ditambahkan endpoint konfigurasi. Signature bukan jaminan dokumen valid/malware-free.

Manifest kandidat `19.0.1.9.0`, upgrade rehearsal hanya clone. Hash root/mirror terbaru disimpan dalam `academy-predeploy-source-hashes.json` dan laporan gate. Handoff frontend dan rencana UAT/deployment diperbarui; UAT Vue belum dijalankan.

Gate HTTP paralel menemukan handler umum menelan `SerializationFailure` dan mengembalikan 500. Handler kini meneruskan exception konkurensi PostgreSQL kepada retry transaksi Odoo; controller multipart me-rewind setiap repeated file stream sebelum membaca agar retry multi-file utuh. Tidak ada endpoint, payload, role, atau hak akses baru. Tes regresi ditambahkan tanpa mengurangi assertion existing; hasil rerun akhir tercatat di laporan gate.

## 2 Desember 2026 ? TASK-01/02/03

Kontrak 2.2.0-itemized-fees-source-test menjadi 2.3.0-semester-submission-files. Versi kerja dipilih untuk perubahan additive dan perilaku scope, tanpa menyatakan deployment/rilis produksi. Owner menyetujui scope semester, filter semester_id, transport file, metadata/download dan batas file melalui percakapan.

- GET semesters list/detail v1 membatasi siswa ke overlap enrollment sah sampai tanggal konteks. Domain sebelum search/count/page; urutan kronologis. Admin/guru/staf mempertahankan precedence. Tidak ada enrollment menghasilkan kosong, ID di luar scope 404. Field master tetap.
- GET assignments v1 dan learning-assignments v2 menerima query opsional semester_id integer positif. Menggunakan grading_semester_id lalu semester_id; audience tetap. Tanpa query mempertahankan daftar existing. Invalid 422, semester tak tersedia 404.
- POST /api/v2/academy/assignments/{id}/my-submission/files menerima multipart files wajib, content/reason opsional, csrf_token wajib. Respons 201 riwayat revisi dengan metadata.
- GET route my-submission/files hanya untuk siswa pemilik sesi. GET /api/v2/academy/submissions/{id}/files menyediakan revisi, catatan dan metadata bagi siswa pemilik, guru pengampu efektif dan admin.
- GET /api/v2/academy/submissions/{id}/revisions/{revision_id}/files/{attachment_id} menghasilkan unduhan privat, no-store, nosniff dan Content-Disposition attachment.
- JSON text-only v1/v2, aksi grading dan nilai nol dipertahankan. Pengumpulan ulang menghasilkan revisi baru; retry bukan idempotency key. Row lock menserialisasi revisi dan publikasi agar tidak balapan.
- TASK-03 mempertahankan multi-rombel dan guru mapel yang sama di kelas berbeda. Publish lock memperkuat pembuatan satu submission per siswa/tugas. Tidak ada endpoint baru untuk penugasan.

Default 5 file, 10 MiB/file, 25 MiB total. Parameter server school_academy.submission.max_files, max_file_bytes, max_total_bytes. Format PDF,DOC,DOCX,XLS,XLSX,PPT,PPTX,JPG,JPEG,PNG. Signature dan struktur OOXML diperiksa; tidak mengklaim malware scanning. File private, immutable dan terikat revisi server. Validasi closed/graded/enrollment mengikuti workflow lama.

Lihat TASK_ACADEMY_SEMESTER_SUBMISSION_TEACHING_RESULT.md untuk hasil test aktual, hash dan status gate. Proposal yang belum disetujui tidak diterbitkan. Tidak ada perubahan field ORM Academy lintas-addon yang dihapus atau diganti nama.
# 2.4.0 — Revisi integrasi frontend pada clone, 3 Desember 2026

Owner menyetujui kontrak additive 2.4.0, seal/reopen absensi, serta upload clean-only dalam percakapan implementasi. Kandidat addon `19.0.1.10.0`; tidak ada deployment. Ringkasan hasil dan hash final ada di [revision result](handoff/revision-result.md).

- Aktivitas guru memakai CRUD `learning-assignments` existing; DELETE hanya draft tanpa histori. `component_id`, jenis existing dan `max_score` dapat diatur pada draft; skala/komponen aktivitas terbit tidak dapat diubah. Katalog komponen read-only bagi guru; kebijakan/bobot global tetap admin.
- Metadata policy, gradebook, submission dan detail rapor diperkaya setelah scope parent diverifikasi. Filter ID/search/pagination beririsan dengan scope; gradebook/rapor memakai domain database sebelum count/page.
- Wali efektif memperoleh aksi note/review khusus pada draft/generated, dengan alasan, actor dan waktu; tidak memperoleh write umum atau kewenangan finalize/publish. Snapshot publikasi dan log koreksi rapor dapat dibaca melalui dua GET terpisah; legacy tanpa snapshot tetap versi 0.
- Roster absensi mengikuti enrollment pada tanggal sesi. Submit mensyaratkan seluruh roster ditandai dan mengunci sesi/record pada API/ORM. Reopen hanya admin Academy, beralasan, dengan jejak append; audit record tetap existing.
- Monitoring gradebook membedakan missing dalam scope, unconfigured, incomplete dan complete. Domain read gradebook tetap diberlakukan, termasuk pergantian guru; wali hanya ringkasan.
- Upload memeriksa struktur dalam worker berbatas waktu, CRC/ukuran container, tipe, konten aktif/encrypted dan konfigurasi batas positif. Pembacaan multipart dibatasi per file serta total sambil mempertahankan rewind retry. Scanner ClamAV wajib clean; unavailable/reject menolak sebelum revisi dibuat. Unduhan legacy tanpa verdict diblokir sampai aksi scan admin; bytes/revisi tidak ditulis ulang. Sertifikasi AV operasional dan corpus DOC/PPT independen belum tersedia di lingkungan ini.
- Alur koreksi rapor menyegarkan snapshot persetujuan gradebook sebelum penguncian ulang, sehingga gradebook, rapor dan snapshot publikasi tidak berbeda setelah koreksi. Tidak ada kalkulasi ulang massal data historis.

Tiga belas operasi Attendance historis beserta metadata TASK-04 tetap dipertahankan; tidak ada alias baru. PDF, semester siswa, CSRF, session cookie, upload privat, dan scope penugasan TASK-01–04 dipertahankan. Library source, staging asli, senator, ngrok dan kredensial tidak diubah.


# Audit Kapabilitas API Odoo — Student, Teacher, Homeroom, dan Library

Tanggal audit: 2026-12-13
Repository branch: `feature/integrate-library` (merge library masih dalam penyelesaian)
Acuan utama: `docs/api/academy/openapi.yaml` Academy 2.4.0 dan `docs/api/library/openapi.yaml` Library 2.1.0.
Audit ini memisahkan kontrak, bukti staging historis, dan percobaan runtime saat ini.

## Ringkasan runtime

- Environment variable staging yang dibutuhkan tersedia dalam proses. Nilainya tidak dicatat atau ditampilkan.
- GET ke root yang dikonfigurasi mencapai server dan memberi HTTP 404 pada root path.
- Satu POST autentikasi ke path resmi `/api/v1/auth/login` memberi HTTP 404. Tidak ada sesi Odoo yang terbentuk; `/api/v1/auth/me` dan GET API terautentikasi tidak dijalankan.
- Tidak ada operasi create/update/delete/upload/pembayaran atau perubahan data yang dilakukan.
- Maka status runtime saat ini **NOT_VERIFIED**. HTTP 404 login dapat berarti route tidak tersedia pada target saat ini atau konfigurasi base path/deployment berbeda; audit tidak menebak penyebabnya.
- `docs/uat/http-evidence.json` adalah bukti tersanitasi bertanggal 2026-11-30, dengan Academy `19.0.1.8.1` dan Library `19.0.1.0.0`. Bukti itu mendukung bahwa beberapa GET pernah berhasil pada saat tersebut, bukan bukti runtime 2026-12-13.
- Source backend Academy tersedia sebagai arsip `docs/archive/source-packages/school-academy-19.0.1.8.1-uat-source-20261130.zip`. Tidak ditemukan source package backend Library pada workspace.

## Matriks kapabilitas

Kategori:

- **AVAILABLE** — operasi ditemukan dalam implementasi frontend dan ada bukti API yang dapat dipakai.
- **CONTRACT_ONLY** — didefinisikan dalam kontrak, tetapi implementasi/deployment runtime saat ini belum dibuktikan.
- **PARTIAL** — sebagian kebutuhan tersedia, namun field, cakupan, operasi, atau bukti belum lengkap.
- **NOT_AVAILABLE** — tidak ditemukan dalam kontrak yang diaudit.
- **NOT_VERIFIED** — tidak dapat dipastikan pada runtime saat audit ini.

| Kebutuhan | Endpoint dan field/request/response relevan | Bukti | Status | Kekurangan / tindakan |
|---|---|---|---|---|
| Profil siswa | `GET /api/v1/auth/me` mengembalikan akun/role dan `student_id`; `GET /api/v1/academy/students/{id}` mengembalikan Student: `name`, `nis`, `nisn`, `gender`, `status`, `department_id`, `class_id`, `class_name`, account fields. | `openapi.yaml` `User`, `Student`, operation detail siswa; frontend profile service/page. | PARTIAL | Field identitas dasar tersedia. Tempat/tanggal lahir, agama, alamat, telepon, email, wali kelas/tahun aktif tidak terdapat dalam DTO yang diperiksa. Pastikan ownership tetap ditentukan backend. |
| Profil guru | `GET /api/v1/auth/me`; `GET /api/v1/academy/teachers/{id}` mengembalikan `name`, `nip`, `nuptk`, account fields, `active`. | `openapi.yaml` `User`, `Teacher`, operation detail guru; frontend profile page. | PARTIAL | Jenis kelamin, tempat/tanggal lahir, agama, alamat, kontak, jabatan/status kepegawaian tidak terdapat dalam DTO yang diperiksa. |
| Foto profil: baca/upload/ganti | Tidak ditemukan field foto pada schema `Student`/`Teacher` atau operation profile photo upload/update pada OpenAPI Academy yang diaudit. | Pencarian OpenAPI; laporan gap `ODOO_BACKEND_GAP_REPORT.md`. | NOT_AVAILABLE | Backend perlu menetapkan model/field, read URL/stream, operasi upload/update, batas MIME/ukuran, CSRF, dan permission self-scope. Tidak ada simulasi frontend. |
| Jadwal personal siswa/guru | `GET /api/v2/academy/my-schedule`, scope session; filter `scope=today|week|semester`, `date`; `ScheduleOccurrence` mencakup `date`, `valid_from/to`, `weekday`, `slot_number`, `start_time/end_time`, `teacher_name`, `effective_teacher_name`, `class_name`, `subject_name`, `occurrence_status`; V2 menambah room name. | OpenAPI operation/schema; frontend `schedule.service.js`/SchedulePage. Evidence 2026-11-30: GET week memberi 200 untuk student (2 records) dan subject_teacher (1). | PARTIAL | Data periode pendek tersedia. Tidak ada `academic_year_id`/scope tahunan, pagination, atau bukti bahwa seluruh tahun dikembalikan. Pengecualian jadwal tercermin sebagai occurrence/status, namun tidak mengubah keterbatasan cakupan tahun. Perlu perluasan kontrak existing. Runtime kini NOT_VERIFIED. |
| Riwayat sesi attendance siswa | `GET /api/v1/academy/attendance/my` menerima `date`, `page`, `per_page`; `AcademyAttendanceRecord`: `session_id`, `student_id`, `enrollment_id`, `status`, `reason`, `marked_by_id`. Status: `present`, `excused`, `sick`, `absent`. | OpenAPI operation/schema. Evidence 2026-11-30: student GET 200, 4 records. | PARTIAL | Response tidak memuat tanggal sesi, mapel, guru, kelas, slot/jam atau nama penanda. Detail sesi yang ada dibatasi role sesi/pengajar; kontrak tidak memberi siswa relasi detail historis. Backend perlu memperkaya DTO self-scoped atau menyediakan relasi aman. Runtime kini NOT_VERIFIED. |
| Rekap attendance siswa | `GET /api/v1/academy/attendance/my/recap?semester_id=...`; `present`, `excused`, `sick`, `absent`, `total_sessions`, `unmarked`, tanggal periode. | OpenAPI operation/schema; service attendance frontend. | CONTRACT_ONLY | Ringkasan tersedia dalam kontrak, tetapi tidak menggantikan rincian tiap sesi. Current authenticated runtime NOT_VERIFIED. |
| Tugas: daftar/detail, kelas/mapel, instruksi | `GET /api/v2/academy/learning-assignments` dan `GET .../{assignment_id}`. DTO memuat `title`, `description`, `due_at`, `state`, `class_name`, `subject_name`, `academic_year_id`, dan `teaching_assignment_id`. | OpenAPI `Phase2LearningAssignment`; frontend assignments service/pages. Evidence 2026-11-30: GET list 200 untuk student dan subject_teacher. OpenAPI 2.4.0 menandai operasi fase ini clone-only/belum tersedia di staging. | PARTIAL | Ada konflik antara evidence staging lama dan catatan kontrak kandidat clone-only. Field `teacher_name` tidak tersedia. Instruksi berupa description tersedia; rubrik terstruktur tidak didefinisikan. Verifikasi deployment dan DTO aktif dengan Odoo. |
| Ketentuan submission: kata/file/format/ukuran | DTO learning assignment tidak mendefinisikan batas kata, maksimum jumlah file, MIME/ekstensi, ukuran per file/total, atau kebijakan submission tersebut. `additionalProperties: false`. | OpenAPI `Phase2LearningAssignment`; `frontend-integration-handoff.md`. | NOT_AVAILABLE | Jangan mengasumsikan file submission memiliki limit yang sama dengan lampiran tugas guru. Perlu kontrak metadata aturan tugas dan validasi otoritatif server. |
| Lampiran tugas guru dan external link | Tidak ditemukan operasi atau field task attachment/link pada request/schema learning assignment; operasi draft hanya menerima field yang tercantum dalam schema. | OpenAPI assignment create/update dan schema; frontend teacher assignment form/service. | NOT_AVAILABLE | Perlu kontrak attach/list/remove/download serta URL external yang divalidasi, atau perluasan operasi tugas existing. Saat ini tidak ada tombol upload/link yang dapat dianggap tersimpan. |
| Upload dan revisi submission siswa | `POST /api/v2/academy/assignments/{id}/my-submission/files`, multipart, field `files` berulang, `csrf_token`, opsional `content`/`reason`; default 5 file, 10 MiB/file, 25 MiB total (dapat dikonfigurasi, cap tercantum). GET riwayat sendiri; GET file reviewer `.../submissions/{id}/files`. | OpenAPI operations dan handoff frontend; frontend service/page. Handoff menjelaskan scan/CSRF/scope. | CONTRACT_ONLY | Mekanisme kontrak ada; tidak diuji saat ini karena autentikasi 404. Batas runtime konfigurabel dan perlu dikonfirmasi. Upload tidak dilakukan dalam audit. |
| Guru menerima submission dan file | `GET /api/v2/academy/learning-assignments/{assignment_id}/submissions` scope teaching assignment; file lewat `GET /api/v2/academy/submissions/{id}/files`, untuk siswa pemilik/guru pengampu efektif/admin. DTO submission membawa identitas relasi sesuai schema. | OpenAPI operation/deskripsi scope; frontend teacher detail; handoff. Evidence historis hanya membuktikan GET daftar tugas, bukan daftar submission/file. | CONTRACT_ONLY | Handoff menyebut tambahan wali kelas pada clone belum deployed; guru pengampu memiliki akses sesuai kontrak. Current runtime dan pembukaan file belum diverifikasi. |
| Penilaian dan feedback | `POST /api/v2/academy/submissions/{submission_id}/grade`, JSON `score` wajib dan `feedback` nullable; role `subject_teacher`/admin, scope assigned, CSRF. | OpenAPI operation; frontend service; handoff menyebut status graded tidak dapat dinilai ulang. | CONTRACT_ONLY | Tidak ditemukan regrade. Operasi mutasi tidak diuji. Wali kelas tidak otomatis menjadi grader. |
| Gradebook baca | `GET /api/v2/academy/gradebooks` dan `GET .../{gradebook_id}`. DTO memuat nama siswa/kelas/mapel, `final_score`, status/configuration dan komponen (`score`, `weight`, `weighted_score`, `score_is_set`). | OpenAPI schema/operations; frontend gradebook; evidence 2026-11-30: GET gradebooks student HTTP 200, 1 record. | PARTIAL | Schema grade component tidak memuat nama guru pemberi nilai. Beberapa operasi V2 ditandai clone-only. Evidence GET historis tidak membuktikan scope teacher/homeroom saat ini. |
| Update nilai komponen manual | `PATCH /api/v2/academy/gradebooks/{gradebook_id}/components`, body `component_id`, `raw_score`, `reason`, CSRF; role subject_teacher/admin, assigned scope. | OpenAPI operation; frontend gradebook service; handoff. | CONTRACT_ONLY | Bukan operasi create/delete definisi komponen. Operasi mutasi tidak dilakukan. Status gradebook terkunci/permission perlu mengikuti backend. |
| Create/delete komponen nilai | Hanya GET `/api/v2/academy/assessment-components` ditemukan; tidak ada POST/PATCH/DELETE definisi komponen untuk guru di OpenAPI 2.4.0. | Pencarian semua paths; service/halaman gradebook. | NOT_AVAILABLE | Konfirmasi pemilik konfigurasi. Jika perlu hak guru, Odoo harus menerbitkan kontrak operasi, scope, integritas nilai, audit dan aturan status terkunci. |
| Nilai final / atribusi guru | `Phase2Gradebook` memberi `final_score` dari backend dan komponen, tetapi `Phase2GradeComponent` tidak mempunyai teacher/actor name. | OpenAPI schema; handoff/frontend. | PARTIAL | Frontend tidak boleh menghitung nilai akhir sendiri. Untuk label guru, tambahkan atribusi/actor yang jelas di DTO; jangan menyamakan author komponen dengan pencatat score. |
| Monitoring wali kelas | `GET /api/v1/academy/homeroom-assignments`, student/enrollment scope, `GET /api/v1/academy/attendance/homeroom/recap`, `GET /api/v2/academy/gradebook-monitoring?semester_id=...`; rapor note/review V2 sesuai role/status. | OpenAPI/handoff; frontend homeroom services/pages. Evidence 2026-11-30: homeroom recap 200 untuk akun dengan role subject_teacher+homeroom_teacher. | PARTIAL | Scope monitoring ada. Operasi mutasi note/review tidak diuji. Finalisasi/publikasi bukan hak wali. Deployment kandidat terkini belum diverifikasi. |
| Regrade submission | Tidak ada operasi regrade/revision nilai setelah state `graded` dalam kontrak; handoff menyatakan penilaian ulang biasa ditolak. | OpenAPI paths dan `frontend-integration-handoff.md`. | NOT_AVAILABLE | Jika kebutuhan bisnis menetapkan regrade, backend harus menyediakan transisi audited, alasan, histori, izin, dan dampak ke gradebook/rapor. |

## Library: kontrak, integrasi, dan ketidakselarasan

Branch `origin/Modul-school_library` membawa halaman `LibraryPage`, katalog, pinjaman, reservasi, denda, notifikasi, service `/api/v1/library/...`, route `/library`, navigasi, dan OpenAPI Library.

| Kemampuan | Endpoint | Bukti/status |
|---|---|---|
| Katalog dan kategori | `GET /api/v1/library/books`, `GET /api/v1/library/categories` | OpenAPI Library 2.1.0; frontend service memanggil keduanya. Evidence staging 2026-11-30: `books` HTTP 200, count 3 untuk role student, subject_teacher dan library_staff. Current runtime NOT_VERIFIED. |
| Peminjaman pribadi | `GET /api/v1/library/my-loans` | OpenAPI; service dan tab Pinjaman Saya. Evidence staging 2026-11-30: student HTTP 200, count 1. Current runtime NOT_VERIFIED. |
| Reservasi, notifikasi, denda | GET self routes dan operasi workflow tercantum dalam OpenAPI dan dipanggil service/components. | CONTRACT_ONLY untuk operasi yang tidak muncul di bukti GET historis; tidak ada mutation yang diuji. |
| Transaksi petugas | Endpoint approve/reject/checkout/return/payment/report didefinisikan, tetapi komponen staff dalam branch diberi status dormant dan tidak didaftarkan sebagai route. | CONTRACT_ONLY; tidak diuji dan tidak ada backend Library source package di workspace. |

Perbedaan dokumentasi yang harus dikonfirmasi:

1. `docs/api/library/openapi.yaml` adalah OpenAPI 3.0.3 versi **2.1.0**, menyebut addon `school_library 19.0.1.0.0`; penghitungan file menghasilkan **39 paths dan 47 HTTP operations**.
2. `docs/api/library/README.md` juga menyebut addon `19.0.1.0.0`, tetapi menyebut **44 operasi**.
3. `docs/api/library/library-vue-handoff.md` menyebut addon `19.0.1.1.0`, Academy `19.0.1.8.1` / OpenAPI **2.5.0**, dan menunjuk file kontrak eksternal `openapi-library.yaml` melalui `file:///...` yang tidak ada di repository. Handoff juga menyebut **47 operasi**.
4. Academy README menetapkan `docs/api/academy/openapi.yaml` versi **2.4.0** sebagai canonical dan menyatakan kandidat addon Academy `19.0.1.10.0` clone-only/belum deployment staging. Ini tidak sama dengan versi Academy yang disebut handoff/evidence Library.
5. OpenAPI Library memakai literal role `teacher` pada sebagian `x-roles`, sementara `/api/v1/auth/me` dan aplikasi menggunakan `subject_teacher` / `homeroom_teacher`. Handoff menyatakan backend memetakan sesi teacher otomatis; evidence 2026-11-30 memang menunjukkan GET buku berhasil untuk akun subject_teacher, tetapi pemetaan untuk semua operasi dan homeroom harus dikonfirmasi.
6. Evidence staging tertanggal 2026-11-30 menyebut deployed Library `19.0.1.0.0`; itu bukti historis, bukan versi runtime hari ini.

## Rekomendasi

1. Tim Odoo menetapkan base path dan deployment aktif karena `/api/v1/auth/login` saat audit mengembalikan 404 meski tunnel merespons.
2. Terbitkan satu handoff Library yang sinkron dengan OpenAPI repository: versi addon, Academy dependency, jumlah operasi, role identifier dan path kontrak canonical.
3. Tambahkan field/fungsi profile, attendance detail, task policy/attachments, grade attribution dan regrade hanya lewat perubahan kontrak Odoo yang disetujui; hindari endpoint duplikat bila resource existing dapat diperluas.
4. Tambahkan pagination/filter tahun ajaran penuh pada jadwal personal jika kebutuhan produk memerlukan seluruh tahun.
5. Setelah route login pulih dan versi deployment dikonfirmasi, jalankan GET per role terpisah. Jangan gunakan akun admin untuk membuktikan akses student/teacher/homeroom.

Tidak ada credential, cookie, token, identitas akun, atau response berisi data pribadi yang disimpan dalam laporan ini.

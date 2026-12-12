# Laporan Gap Backend Odoo untuk School Portal

Tanggal pemeriksaan: 2026-12-12
Acuan kontrak: [`docs/api/academy/openapi.yaml`](../api/academy/openapi.yaml), OpenAPI 2.4.0.
Status deployment: README Academy menyatakan kandidat addon `19.0.1.10.0` diuji pada clone terisolasi dan belum dibuktikan terdeploy ke staging. Laporan ini adalah audit kontrak/source frontend, bukan bukti runtime.

## Ringkasan status

- **Sudah tersedia dan digunakan frontend:** endpoint self-profile/detail yang ada, jadwal personal dengan cakupan terbatas, riwayat dan rekap attendance siswa, tugas/submission, upload file submission siswa, gradebook dan update komponen nilai yang diizinkan, serta operasi monitoring wali kelas yang tercantum di kontrak.
- **Belum tersedia dalam kontrak:** foto profil, jadwal lengkap satu tahun ajaran, detail sesi pada riwayat attendance siswa, beberapa relasi/atribusi manusiawi, metadata batasan tugas dan attachment/link tugas guru, CRUD komponen nilai oleh guru, serta regrade submission.
- **Belum terverifikasi pada runtime:** seluruh endpoint kandidat clone-only dan status deployment staging. Tidak ada request staging yang dijalankan untuk laporan ini.
- **Tidak ada endpoint duplikat yang diminta:** rekomendasi di bawah mengutamakan memperluas schema/operasi yang ada. Bila tim Odoo memilih resource baru, kontrak serta scope/permission-nya perlu disepakati terlebih dahulu.

## Kebutuhan backend

### 1. Foto profil siswa dan guru

**Belum tersedia dalam kontrak.** `GET /api/v1/academy/students/{id}` dan `GET /api/v1/academy/teachers/{id}` tersedia untuk detail sesuai role/scope, tetapi schema `Student` dan `Teacher` tidak mendefinisikan foto profil. Tidak ditemukan operasi upload/update foto profil khusus dalam OpenAPI yang diperiksa.

**Konfirmasi yang diperlukan dari tim Odoo:** apakah foto dikelola oleh model pengguna Odoo atau model siswa/guru; field dan format baca; operasi upload/update; batas MIME/ukuran; perilaku hapus/ganti; serta permission self-only dan scope staf. Lebih baik memperluas resource/profile operation yang sudah ada daripada membuat detail endpoint duplikat.

### 2. Jadwal siswa dan guru untuk satu tahun ajaran

**Belum tersedia dalam kontrak.** `GET /api/v2/academy/my-schedule` sudah tersedia untuk role `student`, `subject_teacher`, dan `homeroom_teacher`, dengan identitas berdasarkan session. Parameter `scope` hanya `today`, `week`, atau `semester`; parameter tanggal tersedia, tetapi tidak ada filter `academic_year_id` maupun cakupan seluruh tahun. Schema occurrence menyediakan informasi jadwal yang tersedia, namun kontrak tidak membuktikan daftar tahunan lengkap.

**Konfirmasi yang diperlukan:** perluas endpoint tersebut dengan filter/cakupan satu `academic_year_id` dan aturan tanggal efektif, slot dibatalkan/pengganti, pagination/kelengkapan hasil, serta relasi nama pengajar, kelas, mata pelajaran, waktu dan ruang. Hindari membuat endpoint jadwal baru jika operasi personal yang ada dapat diperluas.

### 3. Detail riwayat kehadiran siswa

**Sebagian tersedia, detail sesi belum tersedia dalam kontrak.**

- `GET /api/v1/academy/attendance/my` adalah list self-scoped siswa dengan filter tanggal dan pagination.
- `GET /api/v1/academy/attendance/my/recap?semester_id=...` mengembalikan rekap per semester.
- Schema catatan attendance yang diperiksa tidak memuat seluruh konteks yang diminta UI: tanggal/sesi, mata pelajaran, guru, kelas, slot/jam dan detail jadwal. Endpoint detail sesi yang ada ditujukan untuk role pengelola sesi, bukan bukti akses detail historis siswa.

**Konfirmasi yang diperlukan:** tambahkan relasi/label sesi yang aman pada response `attendance/my` (atau kaitan occurrence/session yang setara), termasuk tanggal, kelas, mapel, guru, slot/jam, status dan keterangan. Identitas siswa harus tetap diturunkan dari session; jangan meminta student ID bebas untuk menentukan kepemilikan.

### 4. Informasi guru pemberi tugas

**Belum tersedia pada DTO tugas yang diperiksa.** `GET /api/v2/academy/learning-assignments` dan detail tugas tersedia; `Phase2LearningAssignment` memuat konteks penugasan, kelas dan mata pelajaran, tetapi tidak menyediakan `teacher_name`/label guru. Kontrak penugasan menghubungkan tugas dengan `teaching_assignment_id`; hal itu sendiri bukan nama manusiawi.

**Konfirmasi yang diperlukan:** sertakan nama guru (dan bila perlu label pengganti/team-teaching yang memang berlaku) pada DTO tugas list/detail dengan tetap mengikuti scope teaching assignment. Perluas DTO/serializer yang ada, bukan membuat endpoint list guru untuk setiap tugas.

### 5. Ketentuan tugas, file pendukung, dan link eksternal

**Belum tersedia dalam kontrak tugas.** Schema tugas/create/update yang diperiksa tidak mendefinisikan batas minimum/maksimum kata, jumlah file, daftar MIME/ekstensi, ukuran per file/total, attachment instruksi, maupun URL eksternal. Operasi create/update tugas JSON yang ada tidak boleh dianggap menerima properti tersebut tanpa perubahan kontrak.

**Upload submission siswa sudah tersedia dalam kontrak kandidat** melalui `POST /api/v2/academy/assignments/{id}/my-submission/files` multipart, field `files` berulang, dengan konten/alasan dan CSRF sesuai kontrak. Handoff mendokumentasikan default 5 file, 10 MiB/file, 25 MiB total dan cap konfigurasi server yang lebih tinggi. Batas aktual lingkungan tetap harus dikonfirmasi; kontrak juga mewajibkan pemeriksaan file/scanner. Ini adalah file **submission**, bukan lampiran tugas yang diunggah guru.

**Konfirmasi yang diperlukan:** tambahkan metadata kebijakan pengumpulan pada DTO tugas; tetapkan validasi server sebagai otoritas; dan sediakan operasi attachment tugas guru dengan read/download berscope sesi bila memang diperlukan. URL eksternal perlu validasi skema/protokol dan penyimpanan pada kontrak tugas yang ada. Jangan menganggap batas file submission otomatis berlaku untuk lampiran tugas guru.

### 6. Atribusi nama guru pada gradebook

**Belum tersedia pada DTO komponen gradebook yang diperiksa.** Gradebook list/detail tersedia, termasuk ringkasan nilai dan metadata komponen sesuai scope; PATCH komponen nilai manual tersedia untuk `subject_teacher`/admin dalam scope. Schema komponen tidak menyediakan atribusi nama guru pemasok nilai.

**Konfirmasi yang diperlukan:** bila atribusi memang merupakan kebutuhan produk, sertakan label guru/aktor yang melakukan input atau perubahan pada response komponen/gradebook, dengan aturan privasi serta perbedaan antara pembuat komponen dan pencatat score. Jangan menafsirkan `teacher_id` atau sumber teknis sebagai nama guru.

### 7. Create/delete komponen nilai dan regrade submission

**CRUD komponen penuh belum tersedia.** `GET /api/v2/academy/assessment-components` tersedia untuk role dan scope yang tercantum. Operasi gradebook `PATCH /api/v2/academy/gradebooks/{gradebook_id}/components` mengubah nilai komponen, bukan membuat atau menghapus definisi komponen. Tidak ditemukan operasi create/delete komponen untuk guru dalam kontrak yang diperiksa. Kebijakan/bobot global tetap bukan hak guru.

**Regrade belum tersedia sebagai transisi terkontrak.** Penilaian submission tersedia lewat `POST /api/v2/academy/submissions/{id}/grade`; handoff menyebut submission berstatus `graded` ditolak untuk grading ulang. Tidak ditemukan operasi regrade yang mengatur alasan, histori, izin, dan status transisi.

**Konfirmasi yang diperlukan:** putuskan apakah komponen tetap dikelola konfigurasi akademik/admin. Jika guru memang harus dapat create/delete, definisikan operasi, field, scope teaching assignment, aturan referential integrity saat score sudah ada, status gradebook terkunci, audit trail dan CSRF. Untuk regrade, definisikan role/scope, alasan wajib, histori nilai lama/baru, validasi status serta dampak terhadap gradebook/rapor. Jangan memakai PATCH nilai sebagai pengganti operasi regrade.

## Endpoint yang sudah tersedia (hindari duplikasi)

| Kapabilitas | Operasi kontrak yang ada | Status frontend/runtime |
|---|---|---|
| Detail profil siswa/guru | `GET /api/v1/academy/students/{id}`; `GET /api/v1/academy/teachers/{id}` | Frontend memakai field yang tersedia. Foto dan sebagian biodata tidak ada di schema. Runtime belum diverifikasi. |
| Jadwal personal | `GET /api/v2/academy/my-schedule` | Frontend telah memakai operasi untuk scope yang terkontrak; jadwal tahunan belum didukung. Runtime belum diverifikasi. |
| Riwayat dan rekap attendance siswa | `GET /api/v1/academy/attendance/my`; `GET /api/v1/academy/attendance/my/recap` | Frontend terhubung; detail sesi tidak terdapat dalam DTO yang diperiksa. Runtime belum diverifikasi. |
| Tugas dan detail | `GET /api/v2/academy/learning-assignments`; `GET /api/v2/academy/learning-assignments/{assignment_id}` | Frontend menggunakannya. OpenAPI menyatakan operasi fase ini clone-only/belum tersedia di staging. |
| Submission siswa | `GET /api/v2/academy/learning-assignments/{assignment_id}/my-submission`; `POST /api/v2/academy/assignments/{id}/my-submission/files` | Frontend memakai GET status/riwayat dan POST multipart upload. Runtime dan konfigurasi server belum diverifikasi. |
| File submission untuk reviewer | `GET /api/v2/academy/submissions/{submission_id}/files` | Tersedia untuk scope/role reviewer pada kontrak; runtime belum diverifikasi. |
| Gradebook | `GET /api/v2/academy/gradebooks`; `GET /api/v2/academy/gradebooks/{gradebook_id}` | Frontend menggunakannya untuk nilai/monitoring sesuai role. Runtime belum diverifikasi. |
| Nilai manual komponen | `PATCH /api/v2/academy/gradebooks/{gradebook_id}/components` | Tersedia sesuai scope/permission; bukan create/delete definisi komponen. Runtime belum diverifikasi. |
| Katalog komponen | `GET /api/v2/academy/assessment-components` | Frontend memakai untuk konteks penilaian yang didukung. Bukan CRUD guru. Runtime belum diverifikasi. |
| Nilai submission | `POST /api/v2/academy/submissions/{submission_id}/grade` | Alur penilaian yang ada; regrade belum terkontrak. Runtime belum diverifikasi. |
| Monitoring wali kelas | `GET /api/v1/academy/homeroom-assignments`; `GET /api/v1/academy/students` dengan filter scope; `GET /api/v1/academy/class-enrollments`; `GET /api/v1/academy/attendance/homeroom/recap`; `GET /api/v2/academy/gradebook-monitoring` | Digunakan frontend Wali Kelas untuk kelas binaan, siswa, rekap dan kelengkapan. Runtime belum diverifikasi. |
| Catatan dan review wali kelas | `PATCH /api/v2/academy/report-cards/{report_id}/homeroom-note`; `POST /api/v2/academy/report-cards/{report_id}/review` | Operasi tersedia dan digunakan dengan alasan; bukan finalisasi/publikasi. Runtime belum diverifikasi. |

## Checklist konfirmasi untuk tim Odoo

1. Konfirmasi status deployment OpenAPI/addon 2.4.0 pada staging dan versi yang aktif.
2. Konfirmasi field foto profil serta cara upload/read, atau nyatakan bahwa fitur foto belum didukung.
3. Konfirmasi desain cakupan jadwal tahunan dan pagination/aturan jadwal efektif.
4. Konfirmasi penambahan detail sesi pada riwayat attendance siswa.
5. Konfirmasi atribusi nama guru pada DTO learning assignment dan grade component.
6. Konfirmasi metadata aturan pengumpulan serta mekanisme lampiran/link instruksi tugas.
7. Putuskan kebijakan pemilik CRUD komponen nilai; jika guru diberi hak, terbitkan kontrak dan scope lengkap.
8. Putuskan apakah regrade diperbolehkan; jika ya, definisikan workflow audited tanpa membuka grading ulang biasa.

Tidak ada credential, data pengguna, respons runtime, atau klaim deployment yang dicantumkan dalam laporan ini.

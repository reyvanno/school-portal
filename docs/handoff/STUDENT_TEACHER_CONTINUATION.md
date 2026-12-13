# Handoff Pengembangan Siswa dan Guru

## A. Informasi proyek

School Portal memakai Vue 3, Vite, Vue Router, Pinia, dan Axios. Backend adalah Odoo dan dikelola tim backend. Kontrak Academy canonical ada di `docs/api/academy/openapi.yaml` (OpenAPI 2.4.0); status deployment staging harus diverifikasi terpisah. API client bersama berada di `src/api/`, sedangkan service tersebar di modul dan `src/services/`.

## B. Progress Siswa

| Fitur | Status frontend dan endpoint | Kekurangan / tindak lanjut |
|---|---|---|
| Dashboard | Terimplementasi; memakai service dashboard serta data modul jadwal, tugas, nilai, kehadiran, dan finance sesuai role. | Agregat bergantung endpoint yang tersedia; cek state error/empty per panel. Runtime staging belum diverifikasi. |
| Profil | `src/modules/profile/`; data profil diambil dari service siswa/guru. | Upload foto persisten dan kelengkapan biodata belum dipastikan tersedia pada kontrak aktif. |
| Jadwal | `src/modules/schedule/`; `/api/v2/academy/my-schedule` untuk jadwal personal. | Kontrak menyediakan scope today/week/semester, bukan jaminan seluruh tahun ajaran. |
| Kehadiran | `src/modules/attendance/`; riwayat personal memakai operasi attendance yang tercantum di OpenAPI. | Periksa apakah response memuat sesi/mapel/guru/jam secara lengkap; staging belum diuji. |
| Tugas/submission | `src/modules/assignments/`; list/detail, submit dan revisi mengikuti service serta kontrak V2 yang terpasang. | Lampiran dan batas berkas hanya boleh ditambahkan sesuai kontrak aktif; runtime upload belum diverifikasi. |
| Nilai | `src/modules/grades/`; gradebook personal dan detail melalui `grades.service.js`. | Atribusi guru pada komponen dan visibilitas publikasi rapor perlu dicocokkan dengan response aktual. |
| Tagihan | `src/modules/finance/`; daftar, detail, pembayaran/receipt memakai finance service. | Jangan melakukan transaksi nyata pada pengujian; runtime belum diverifikasi. |

## C. Progress Guru Mata Pelajaran

| Fitur | Status frontend dan endpoint | Kekurangan / tindak lanjut |
|---|---|---|
| Dashboard | `src/modules/dashboard/pages/RoleDashboard.vue`; data ringkasan dari service yang tersedia. | Angka agregat harus bersumber dari response lengkap, bukan pagination parsial. |
| Profil | `src/modules/profile/`; endpoint profil guru melalui service profile/teachers. | Foto dan biodata lengkap belum dipastikan dapat diperbarui secara persisten. |
| Jadwal | `src/modules/schedule/`; `/api/v2/academy/my-schedule` untuk jadwal teaching. | Kontrak menyediakan today/week/semester, tidak membuktikan jadwal tahunan penuh. |
| Kehadiran mengajar | `src/modules/attendance/`; daftar sesi dan detail menggunakan service attendance. | Runtime, roster, serta status sesi perlu diuji dengan akun guru yang berwenang. |
| Tugas | `src/modules/assignments/`; draft, edit, publish sesuai operasi yang tercantum pada kontrak. | Hindari mengizinkan edit/hapus di luar transisi backend. |
| Submission | Halaman detail tugas/submission guru memakai endpoint review yang tersedia. | Upload/download autentikasi dan detail file perlu diverifikasi runtime. |
| Grading/gradebook | `src/modules/grades/`; gradebook list/detail serta PATCH komponen nilai sesuai kontrak. | Regrade dan CRUD definisi komponen tidak boleh diasumsikan tersedia. |

## D. Menunggu konfirmasi Odoo

| Kebutuhan | Status kontrak | Bukti historis / staging saat ini |
|---|---|---|
| Foto profil: baca/upload/update | Belum ditemukan kontrak upload/update yang terkonfirmasi; field baca harus dicocokkan pada schema profile. | Tidak ada verifikasi staging saat ini. |
| Jadwal satu tahun ajaran | Parsial: `/api/v2/academy/my-schedule` memiliki scope today/week/semester dan role student, subject_teacher, homeroom_teacher. | Kontrak bukan bukti deployment; staging tidak terverifikasi. |
| Rincian absensi per sesi, mapel, guru, waktu | Parsial; operasi riwayat tersedia, kelengkapan field harus dikonfirmasi pada schema dan response. | Tidak ada verifikasi staging saat ini. |
| Metadata tugas dan lampiran (batas kata/file/ukuran/format, attachment) | Parsial sesuai schema operasi assignment/submission; jangan mengasumsikan batas upload atau field lampiran yang tidak dinyatakan. | Upload/runtime belum terverifikasi. |
| Atribusi guru komponen nilai | Belum dipastikan tersedia pada schema gradebook; minta field relasi/nama yang resmi. | Tidak ada verifikasi staging saat ini. |
| CRUD definisi komponen nilai oleh guru | Jangan diasumsikan. Kontrak yang tersedia untuk gradebook berfokus pada baca dan PATCH komponen nilai; izin CRUD definisi harus dikonfirmasi. | Belum terverifikasi runtime. |
| Regrade submission graded | Belum ditemukan operasi regrade yang terkonfirmasi; backend sebelumnya mendokumentasikan transisi graded menolak penilaian ulang. | Minta keputusan dan kontrak backend. |

Catatan: dokumen audit lama `ODOO_API_CAPABILITY_AUDIT.md` dan `ODOO_BACKEND_GAP_REPORT.md` tersedia, tetapi isinya harus dibaca bersama OpenAPI canonical dan catatan deployment. Bukti clone/historis bukan bukti staging aktif. Percobaan autentikasi staging sebelumnya menghasilkan HTTP 404; login/session runtime tidak berhasil diverifikasi. Jangan mencoba menyimpulkan endpoint aktif dari OpenAPI saja.

## E. Prioritas lanjutan

1. Minta Odoo mengonfirmasi endpoint/schema terkini dan versi addon yang benar-benar terpasang di staging; tinjau OpenAPI sebelum coding.
2. Lengkapi profil/foto, jadwal tahunan, detail absensi, metadata dan lampiran tugas, atribusi nilai, serta regrade hanya setelah kontrak dan permission jelas.
3. QA terpisah dengan akun student dan subject_teacher: scope session, upload/download, role access, loading/error/empty/retry, dan alur dari awal sampai akhir. Jangan mutasi staging tanpa izin.

## F. Panduan teknis

Modul aktual: `src/modules/dashboard/`, `students/`, `teachers/`, `profile/`, `schedule/`, `attendance/`, `assignments/`, `grades/`, `finance/`; service bersama ada di `src/services/`. Routing dirakit melalui `src/router/` dan `src/modules/index.js`.

- Jangan mengarang endpoint, schema, permission, atau data; jangan menampilkan dummy seolah data nyata.
- Pertahankan fitur lama, session/Axios bersama, serta scope role backend.
- Jangan menampilkan ID internal atau pesan teknis kepada pengguna.
- Pertahankan design system dan tipografi School Portal.
- Bedakan kontrak, implementasi frontend, runtime, dan UAT; build bukan bukti runtime.

## Kondisi repository dan batas branch handoff

Branch handoff dibuat dari HEAD `874236b1fd9e3fcf7d4058163e14204a7c9516fc`, yang juga merupakan HEAD `feature/integrate-library`. Walaupun nama branch kerja saat penyiapan adalah `feature/integrate-wali-kelas`, integrasi tersebut belum memiliki merge commit. Perubahan route/jadwal/SPP dan sejumlah edit halaman Wali Kelas masih lokal dan sengaja tidak dimasukkan karena tidak menjadi dependensi Student/Teacher. Perubahan UI khusus Koperasi/Perpustakaan juga tetap lokal; fitur dasar kedua modul sudah ada di HEAD.

Stash WIP dan snapshot pengaman dipertahankan. Branch handoff berisi perubahan bersama dan Student/Teacher yang dipilih, beserta dokumen ini; jangan menganggap edit lokal yang tidak dicommit atau stash tersedia di remote. Staging autentikasi terakhir menghasilkan HTTP 404; tidak ada sesi atau API terautentikasi yang berhasil diverifikasi. Bukti HTTP 2026-11-30 bersifat historis saja, sedangkan OpenAPI 2.4.0 adalah kontrak kandidat dan bukan bukti deployment staging.

## G. Pemeriksaan handoff dan QA lanjutan

Perubahan visual khusus portal siswa/guru memakai `src/styles/student-teacher-overhaul.css`, yang diimpor oleh `src/style.css`. Jangan mengambil `src/styles/experience-overhaul.css` tanpa memilah selector; file tersebut tetap menjadi WIP lintas modul dan tidak termasuk handoff ini.

Sebelum fitur dinyatakan siap, jalankan checklist berikut dengan akun yang sesuai:
- Student: login/logout dan route guard; profil; jadwal; riwayat kehadiran; daftar, detail, submit/revisi tugas; nilai/rapor; tagihan dan riwayat pembayaran.
- Subject teacher: jadwal mengajar; sesi dan detail kehadiran; draft/publikasi tugas; daftar submission; grading dan gradebook.
- Periksa scope data, loading, empty, error/retry, validasi, dan navigasi detail; uji file hanya jika kontrak dan runtime mendukung.
- Bedakan hasil build, kontrak OpenAPI, runtime staging, browser QA, dan UAT. Bukti kontrak atau build bukan bukti deployment.

Setelah branch dipublikasikan, developer dapat mengambilnya dengan `git fetch origin` lalu `git switch --track origin/feature/student-teacher-handoff`. Saat handoff disiapkan, perubahan lintas Wali Kelas, Koperasi, dan Perpustakaan dipertahankan di working tree, tidak dimasukkan ke perubahan Student/Teacher.

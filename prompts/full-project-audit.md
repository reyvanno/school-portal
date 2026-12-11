# TASK: FULL PROJECT AUDIT AND IMPLEMENTATION — SCHOOL PORTAL

Kamu bekerja pada project School Portal frontend dengan stack Vue 3, Vite, Pinia, Vue Router, Axios, dan Tailwind CSS v4.

Backend menggunakan Odoo 19 Community dengan custom JSON API dan Odoo session authentication.

Project directory:
`D:\Project Magang\school-portal`

## TUJUAN UTAMA

Lakukan audit menyeluruh terhadap frontend, dokumentasi API terbaru, source module Odoo yang tersedia, dan integrasi yang sudah dibuat.

Setelah audit, LANJUTKAN IMPLEMENTASI secara langsung. Jangan berhenti hanya pada laporan audit atau rekomendasi.

Target akhir adalah frontend Vue yang benar-benar terintegrasi dengan backend Odoo, bukan sekadar UI, mockup, atau simulasi data.

## A. ATURAN WAJIB

1. Baca `AGENTS.md` terlebih dahulu dan patuhi seluruh ketentuannya.
2. Periksa semua file dokumentasi terbaru di root project, terutama:
   - `docs/api/candidates/openapi-uat-combined-20261130.yaml`
   - `docs/archive/source-packages/school-academy-19.0.1.8.1-uat-source-20261130.zip`
   - `school_library-latest.zip`
   
   Nama tersebut hanya contoh. Identifikasi file berdasarkan file yang benar-benar tersedia.
3. Jangan mengandalkan dokumentasi lama jika ada dokumentasi terbaru.
4. Jangan mengubah business requirements yang sudah disetujui.
5. Jangan mengarang endpoint, HTTP method, payload, response, field, enum, role, atau permission.
6. Jangan mengganti kontrak API hanya karena implementasi frontend yang ada berbeda.
7. Jika dokumentasi dan source backend bertentangan, laporkan sebagai discrepancy teknis.
8. Jangan mengubah database, konfigurasi staging, password akun, atau source backend Odoo.
9. Jangan menghapus atau menimpa perubahan lokal yang sudah ada.
10. Jangan menjalankan perintah Git destruktif, melakukan force push, atau melakukan commit otomatis.
11. Jangan memasukkan credential, password, session cookie, atau secret ke source code maupun VITE environment variable.
12. Jangan menggunakan dummy data sebagai pengganti API yang sebenarnya.
13. Jangan melakukan refactor besar yang tidak berhubungan dengan kebutuhan integrasi.

## B. FULL PROJECT AUDIT

Periksa seluruh struktur project, termasuk:

- `src/api`
- `src/services`
- `src/stores`
- `src/router`
- `src/config`
- `src/components`
- `src/modules`
- `src/pages`
- seluruh layout, navigation, sidebar, dan komponen terkait
- `package.json` dan konfigurasi Vite
- seluruh file dokumentasi API
- source module Odoo dalam ZIP yang tersedia

Identifikasi:

1. Fitur yang sudah selesai.
2. Fitur yang baru berupa UI.
3. Fitur yang masih menggunakan mock data.
4. Fitur yang sudah terhubung ke API.
5. Fitur yang belum memiliki integrasi.
6. Endpoint yang tersedia dan kontrak request/response-nya.
7. Role dan data scope setiap endpoint.
8. Auth, session cookie, CSRF, dan mekanisme logout.
9. Penanganan HTTP 401, 403, 422, dan error lainnya.
10. Potensi bug, duplikasi logic, konflik routing, dan masalah state management.

Buat matriks fitur dengan status:
- PASS: implementasi dan bukti pengujian tersedia.
- PARTIAL: sebagian sudah berjalan.
- FAIL: implementasi ada tetapi gagal.
- BLOCKED: tidak bisa dilanjutkan karena ketergantungan teknis yang belum tersedia.
- NOT IMPLEMENTED: belum dibuat.

Jangan menyatakan PASS hanya karena endpoint tercantum dalam OpenAPI.

## C. AUTHENTICATION DAN USER SESSION

Implementasikan dan periksa:

- Login siswa menggunakan NISN 10 digit.
- Login guru menggunakan NIP 18 digit.
- Authentication menggunakan Odoo session.
- Pengelolaan cookie session_id.
- Axios menggunakan `withCredentials` sesuai arsitektur.
- CSRF token untuk operasi yang diwajibkan backend.
- Pengambilan profil dan hak akses melalui endpoint yang tersedia.
- Logout dan pembersihan state authentication.
- Protected routes.
- Unauthorized page dan role-based navigation.
- Penanganan session expired.

Jangan membuat JWT atau sistem autentikasi alternatif jika kontrak menggunakan Odoo session.

## D. SCHOOL ACADEMY

Audit dan implementasikan fitur sesuai business requirements yang sudah disetujui.

### Admin
- Manajemen siswa.
- Manajemen guru.
- Manajemen kelas.
- Manajemen mata pelajaran.
- Manajemen kompetensi/kurikulum.
- Periode dan semester.
- Penugasan guru mata pelajaran.
- Penunjukan wali kelas.
- Manajemen jadwal pelajaran.
- Provisioning akun siswa dan guru.

Ketentuan akun:
- Username siswa = NISN.
- Password awal siswa = NISN.
- Username guru = NIP.
- Password awal guru = NIP.
- NISN 10 digit dan NIP 18 digit.
- Cegah duplikasi dan kegagalan pembuatan akun sebagian.

### Guru
- Jadwal mengajar.
- Daftar kelas dan siswa sesuai penugasan.
- Absensi.
- Pembuatan dan pengelolaan tugas.
- Submission siswa.
- Penilaian.
- Feedback.
- Status penilaian.

### Wali Kelas
- Monitoring siswa dalam kelas.
- Monitoring absensi.
- Monitoring progres tugas.
- Rekap nilai lintas mata pelajaran.
- Rekap nilai guru.
- Rapor sesuai kewenangan.

Jangan memberikan hak edit nilai seluruh mata pelajaran secara otomatis kepada wali kelas.

### Siswa
- Profil pribadi.
- Jadwal pelajaran.
- Attendance.
- Tugas dan deadline.
- Submission tugas.
- Status submission.
- Nilai dan feedback.
- Rapor.
- Tagihan sesuai hak akses.

Gunakan endpoint aktual dari kontrak API. Jangan mengarang fitur yang belum didukung backend.

## E. SCHOOL LIBRARY

Audit dan implementasikan:

### Siswa
- Katalog buku.
- Pencarian katalog.
- Pinjaman pribadi.
- Pengajuan pinjaman.
- Reservasi.
- Perpanjangan.
- Notifikasi.
- Tagihan denda.

### Petugas Library
- Persetujuan permintaan.
- Checkout.
- Pengembalian.
- Pencatatan insiden.
- Pengelolaan denda.
- Kuitansi.
- PDF.
- Laporan.
- Konfigurasi sesuai role dan kontrak API.

### Guru yang merangkap pengelola Library
- Tetap mendapatkan seluruh menu guru.
- Mendapatkan menu pengelolaan Library pada akun yang sama.
- Jangan mengganti atau menghilangkan role/menu guru ketika menampilkan hak akses Library.

Guru biasa dan siswa tidak boleh mengakses fungsi petugas Library.

## F. IMPLEMENTATION RULES

Setelah audit, langsung implementasikan fitur yang dapat dikerjakan berdasarkan kontrak aktual.

Prioritas implementasi:

1. Perbaiki fondasi API client dan authentication.
2. Perbaiki routing, permission, dan navigation.
3. Implementasikan integrasi School Academy.
4. Implementasikan integrasi School Library.
5. Implementasikan form, tabel, filter, pagination, dan detail.
6. Implementasikan loading, empty, success, validation, dan error states.
7. Implementasikan role-based access.
8. Pastikan tidak ada mock data yang masih dipakai sebagai pengganti API aktif.

Gunakan arsitektur dan pola kode yang sudah ada apabila masih layak.

Bila ada fitur yang endpoint-nya belum tersedia atau kontraknya tidak lengkap:
- Jangan membuat endpoint sendiri.
- Jangan mengganti dengan mock data.
- Selesaikan bagian frontend yang memang bisa diselesaikan.
- Tandai bagian yang terblokir secara spesifik.
- Sebutkan endpoint, method, payload, atau informasi teknis yang dibutuhkan dari tim Odoo.

Jangan berhenti hanya karena ada satu fitur yang terblokir. Lanjutkan fitur lain yang tidak bergantung pada bagian tersebut.

## G. TESTING DAN VALIDATION

Setelah setiap kelompok implementasi:

1. Jalankan pemeriksaan build menggunakan `npm.cmd run build`.
2. Jalankan `git diff --check`.
3. Periksa error import, route, komponen, dan state management.
4. Periksa konsistensi API request dan response.
5. Pastikan tidak ada credential atau secret yang terekspos.
6. Periksa penanganan HTTP 401, 403, dan 422.
7. Periksa role dan data scope.
8. Periksa seluruh form dan state UI.

Jika staging dapat diakses dan akun testing tersedia, lakukan UAT terhadap backend staging yang disediakan tim Odoo.

Jangan mengklaim UAT berhasil jika hanya build frontend yang berhasil.

Jangan mengubah database, password akun historis, atau konfigurasi backend.

## H. OUTPUT WAJIB

Buat laporan akhir berisi:

1. Ringkasan kondisi project sebelum implementasi.
2. Daftar file yang diubah dan dibuat.
3. Matriks fitur PASS / PARTIAL / FAIL / BLOCKED / NOT IMPLEMENTED.
4. Daftar endpoint yang benar-benar digunakan.
5. Status authentication dan session.
6. Status integrasi Academy.
7. Status integrasi Library.
8. Status role dan permission.
9. Hasil build dan pemeriksaan kode.
10. Hasil UAT staging jika benar-benar dilakukan.
11. Daftar bug frontend.
12. Daftar bug atau discrepancy backend.
13. Daftar fitur yang masih mock atau belum terhubung.
14. Daftar blocker dan kebutuhan tindak lanjut dari tim Odoo.

Pisahkan secara tegas:
- Implementasi selesai.
- Build berhasil.
- API integration berhasil.
- Runtime test berhasil.
- UAT berhasil.

Jangan menyamakan kelima status tersebut.

## I. CARA KERJA

Kerjakan secara sistematis, tetapi jangan terlalu lama berhenti pada perencanaan.

Urutannya:

1. Audit seluruh project dan file terbaru.
2. Buat peta implementasi dan identifikasi dependency.
3. Langsung mulai implementasi dari prioritas tertinggi.
4. Uji setiap kelompok perubahan.
5. Lanjutkan ke kelompok berikutnya.
6. Berikan laporan akhir yang faktual.

Jangan meminta konfirmasi ulang untuk business requirements yang sudah disetujui.

Jika terdapat blocker teknis yang benar-benar membutuhkan informasi dari user atau tim Odoo, lanjutkan pekerjaan lain terlebih dahulu dan catat blocker tersebut.

**TARGET: FRONTEND SCHOOL PORTAL SIAP DIINTEGRASIKAN DAN DIUJI END-TO-END DENGAN BACKEND ODOO STAGING.**

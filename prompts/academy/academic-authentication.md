# TASK: Implement Academy Authentication & Account Management

Kamu bekerja pada project School Portal, frontend Vue 3 + Vite + Pinia + Vue Router + Axios dengan backend Odoo 19 Community.

Lakukan implementasi nyata pada source code. Jangan berhenti pada analisis atau blueprint.

## 1. WAJIB: Audit sebelum implementasi

Baca dan pahami:

1. Seluruh `AGENTS.md`.
2. Seluruh dokumentasi relevan di `docs/api/`, termasuk README dan kontrak Authentication serta Academy.
3. Seluruh prompt relevan dalam folder `prompts/`, termasuk prompt di root project jika ada.
4. Blueprint `docs/frontend-academic-blueprint.md`.
5. Implementasi frontend saat ini, khususnya:
   - `src/api/`
   - `src/services/`
   - `src/stores/`
   - `src/router/`
   - `src/config/`
   - `src/components/`
   - `src/modules/`
   - `src/pages/`

Periksa juga status Git dan perubahan lokal. Jangan menghapus, menimpa, atau mereset pekerjaan yang sudah ada.

Jangan membuat blueprint pengganti. Gunakan dokumen yang sudah tersedia sebagai referensi.

## 2. Otoritas requirement bisnis

Requirement bisnis final dari project owner adalah FINAL dan APPROVED.

Jangan meminta konfirmasi ulang atas hal berikut:

- Admin dapat membuat akun siswa dan guru.
- Username siswa adalah NISN.
- Password awal siswa adalah NISN.
- Username guru adalah NIP.
- Password awal guru adalah NIP.
- NISN dan NIP harus unik.
- Akun harus terhubung dengan tepat ke record siswa atau guru yang bersangkutan.
- Backend bertanggung jawab atas hashing password.
- Role dan tanggung jawab bisnis mengikuti requirement final.

Jika dokumentasi teknis berbeda, catat sebagai documentation/API discrepancy. Jangan mengubah requirement bisnis.

Tetap verifikasi endpoint, parameter, response, session, dan izin melalui kontrak API yang tersedia. Jangan mengarang endpoint atau response.

## 3. Implementasi

### A. Authentication

Audit dan lengkapi mekanisme:

- Login siswa menggunakan NISN.
- Login guru menggunakan NIP.
- Login admin menggunakan mekanisme identitas yang ditetapkan kontrak autentikasi.
- Menyimpan status autentikasi secara konsisten melalui Pinia.
- Mengambil profil pengguna dan role dari backend.
- Memulihkan session saat halaman dimuat ulang.
- Logout dan membersihkan state autentikasi.
- Menangani session expired, unauthorized, dan kegagalan jaringan.
- Memastikan Axios menggunakan konfigurasi session dan `withCredentials` sesuai arsitektur project.

Jangan membuat mekanisme autentikasi kedua jika mekanisme yang ada masih dapat digunakan dan diperbaiki.

### B. Account Management

Implementasikan fitur admin untuk:

- Membuat akun siswa.
- Membuat akun guru.
- Mengirim data sesuai kontrak API.
- Memvalidasi input wajib.
- Memvalidasi format NISN/NIP berdasarkan kontrak yang tersedia tanpa mengubah requirement bisnis.
- Menangani duplikasi NISN/NIP.
- Menampilkan hasil pembuatan akun dan error backend dengan jelas.
- Mencegah double submission.
- Menampilkan informasi kredensial awal hanya jika memang diberikan melalui response resmi backend dan sesuai kebijakan keamanan project.

Jangan menyimpan password mentah di frontend atau local storage.

Jika endpoint provisioning belum tersedia dalam kontrak teknis, jangan membuat endpoint sendiri. Selesaikan bagian yang memang dapat diimplementasikan dan laporkan gap integrasi secara spesifik.

### C. Authorization dan routing

- Gunakan role dari authenticated profile.
- Terapkan route guard berdasarkan role dan kontrak akses yang tersedia.
- Pastikan pengguna yang belum login diarahkan ke login.
- Pastikan pengguna yang tidak berhak tidak dapat mengakses halaman terproteksi.
- Sediakan halaman Unauthorized yang konsisten.
- Jangan hardcode identitas pengguna atau mengarang role.
- Jangan menganggap menyembunyikan menu sebagai pengamanan akses.

### D. UI/UX

Gunakan komponen dan pola desain yang sudah ada.

Pastikan:

- Form login mudah digunakan.
- Form pembuatan akun memiliki validasi dan pesan error.
- Loading state dan disabled state bekerja.
- Error ditampilkan secara informatif.
- Responsive untuk desktop dan mobile.
- Tidak ada dummy data atau data palsu.

Jangan melakukan redesign seluruh aplikasi.

## 4. Batasan implementasi

- Pertahankan arsitektur dan konvensi project.
- Gunakan shared Axios instance.
- Gunakan Pinia untuk state autentikasi.
- Jangan menambah dependency tanpa alasan kuat.
- Jangan mengubah kontrak backend.
- Jangan membuat mock endpoint atau dummy response.
- Jangan mengubah file di luar scope kecuali memang diperlukan untuk integrasi.
- Jangan menghapus perubahan lokal yang sudah ada.
- Jangan menjalankan operasi Git destruktif.
- Jangan mengerjakan modul Academy lain di luar Authentication & Account Management.

## 5. Pengujian dan audit akhir

Setelah implementasi:

1. Jalankan pemeriksaan yang relevan, termasuk build.
2. Jalankan test yang tersedia dan relevan.
3. Periksa console/build errors jika dapat dilakukan.
4. Audit ulang perubahan terhadap AGENTS.md, dokumentasi API, dan prompt terkait.
5. Periksa `git diff` dan `git status --short`.
6. Pastikan tidak ada file di luar scope yang berubah tanpa alasan.

Jangan mengklaim integrasi runtime berhasil jika belum benar-benar diuji terhadap backend.

## 6. Format laporan

Laporkan secara ringkas:

- Fitur yang berhasil diimplementasikan.
- File yang dibuat dan diubah.
- Endpoint yang digunakan beserta sumber kontraknya.
- Pengujian yang dijalankan dan hasilnya.
- Fitur yang belum selesai.
- Documentation/API discrepancy atau gap integrasi.
- Risiko atau masalah yang masih tersisa.

Berikan status akhir:
- PASS: implementasi dan pemeriksaan sesuai scope.
- PARTIAL: sebagian implementasi selesai, ada gap yang dijelaskan.
- FAIL: implementasi gagal atau terdapat masalah kritis.

**Mulai dengan audit, lanjutkan langsung ke implementasi, kemudian lakukan audit akhir. Jangan berhenti setelah memberikan rencana.**
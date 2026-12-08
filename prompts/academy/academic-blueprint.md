# TASK: Revisi dan Finalisasi Academic Frontend Blueprint – School Portal

Saya ingin kamu melakukan revisi dan finalisasi dokumen `docs/frontend-academic-blueprint.md` berdasarkan seluruh kebutuhan terbaru School Portal.

**PENTING:**

- Tugas ini adalah audit, analisis, dan dokumentasi.
- Jangan implementasikan fitur ke source code terlebih dahulu.
- Jangan mengubah konfigurasi autentikasi, API service, routing, atau komponen frontend.
- Jangan membuat endpoint API berdasarkan asumsi.
- Jangan menghapus atau menimpa dokumentasi yang sudah ada tanpa alasan yang jelas.
- Pertahankan seluruh perubahan lokal yang sudah ada.

## 1. Langkah awal: pahami project

Sebelum melakukan perubahan:

1. Baca `AGENTS.md` secara menyeluruh.
2. Baca `docs/api/README.md`.
3. Baca `docs/api/academy/README.md`.
4. Baca seluruh dokumentasi API Academy yang relevan, termasuk:
   - OpenAPI specification.
   - Phase 1 handoff.
   - Finance handoff.
   - Attendance handoff jika tersedia.
   - Staging handoff.
   - HTTP evidence.
   - Handoff summary.
   - Dokumentasi lain yang berkaitan dengan Academy.
5. Periksa dokumentasi yang terdapat di dalam:
   `docs/archive/handoffs/Academy_Frontend_Handoff_20261127.zip`
6. Periksa implementasi frontend yang sudah tersedia di `src/modules/`, `src/router/`, `src/config/`, dan `src/stores/`.
7. Periksa status Git untuk memastikan perubahan lokal tidak tertimpa.

Jangan menganggap file ZIP sudah diekstrak atau diintegrasikan ke dokumentasi lokal. Periksa kondisi sebenarnya terlebih dahulu.

## 2. Gambaran sistem dan teknologi

School Portal menggunakan:

- Frontend: Vue 3, Vite, Pinia, Vue Router, Axios, Tailwind CSS.
- Backend: Odoo 19 Community dengan custom JSON API.
- Frontend dan backend dikembangkan secara terpisah.
- Integrasi dilakukan melalui API yang disediakan backend.

Gunakan arsitektur dan pola kode yang sudah ada. Jangan mengusulkan penggantian teknologi tanpa alasan teknis yang kuat.

## 3. Kebutuhan utama sistem akademik

Fokus utama adalah empat kelompok pengguna:

1. Admin.
2. Guru / Subject Teacher.
3. Wali Kelas / Homeroom Teacher.
4. Siswa / Student.

### A. Admin

Admin bertanggung jawab mengelola data akademik dan konfigurasi utama.

Fitur yang dibutuhkan:

**1. Manajemen akun siswa**

- Admin dapat membuat data siswa sekaligus akun login siswa.
- Username login siswa menggunakan NISN.
- Password awal siswa juga menggunakan NISN.
- Akun harus terhubung dengan tepat ke identitas data siswa.
- NISN wajib unik dan divalidasi.
- Sistem harus mencegah akun atau data siswa ganda.
- Proses pembuatan data siswa dan akun harus konsisten, tidak boleh menghasilkan data setengah jadi.
- Password harus di-hash oleh backend, bukan disimpan dalam bentuk plaintext.

**2. Manajemen akun guru**

- Admin dapat membuat data guru sekaligus akun login guru.
- Username login guru menggunakan NIP.
- Password awal guru juga menggunakan NIP.
- Akun harus terhubung dengan tepat ke identitas data guru.
- NIP wajib unik dan divalidasi.
- Sistem harus mencegah akun atau data guru ganda.
- Proses pembuatan data guru dan akun harus konsisten.
- Password harus di-hash oleh backend.

**3. Manajemen data akademik**

- CRUD data siswa.
- CRUD data guru.
- Manajemen kelas.
- Manajemen mata pelajaran.
- Manajemen kompetensi atau kurikulum jika didukung API.
- Pengaturan penugasan guru.
- Pengaturan wali kelas.
- Pengaturan jadwal pelajaran.
- Pengelolaan periode akademik dan semester.

**4. Pengaturan penugasan guru**

- Admin dapat menetapkan guru untuk mengajar mata pelajaran tertentu.
- Satu mata pelajaran dapat diajar oleh lebih dari satu guru.
- Satu guru hanya memiliki satu mata pelajaran sesuai aturan bisnis yang ditetapkan.
- Satu guru dapat mengajar di beberapa kelas.
- Admin harus dapat melihat daftar penugasan guru dan kelas yang diajar.

**5. Pengaturan wali kelas**

- Admin dapat menunjuk seorang guru menjadi wali kelas.
- Wali kelas harus terhubung dengan kelas yang menjadi tanggung jawabnya.
- Perlu diperhatikan aturan apakah seorang guru hanya boleh menjadi wali untuk satu kelas dalam satu periode akademik.
- Jangan menetapkan aturan tambahan sebagai fakta jika belum dikonfirmasi.

**6. Manajemen jadwal pelajaran**
Admin dapat membuat jadwal berdasarkan:

- Hari.
- Kelas.
- Mata pelajaran.
- Guru pengajar.
- Jam pelajaran atau periode.
- Ruang kelas.
- Masa berlaku jadwal, misalnya satu bulan atau periode tertentu.

Jadwal harus menjadi satu sumber data utama.

Guru melihat jadwal mengajar miliknya berdasarkan data jadwal yang sama.

Siswa melihat jadwal kelasnya berdasarkan data jadwal yang sama.

Hindari membuat dua sistem jadwal terpisah untuk guru dan siswa.

### B. Guru / Subject Teacher

Guru bertanggung jawab terhadap proses pembelajaran dan penilaian.

Fitur yang dibutuhkan:

**1. Jadwal mengajar**

- Melihat jadwal mengajar sendiri.
- Melihat kelas yang diajar.
- Melihat mata pelajaran yang menjadi tanggung jawabnya.
- Melihat waktu dan ruang kelas.

**2. Manajemen tugas**

- Membuat tugas untuk kelas yang diajar.
- Mengatur judul, deskripsi, instruksi, tenggat waktu, dan lampiran jika didukung.
- Mengedit tugas.
- Mengelola status publikasi tugas.
- Melihat daftar siswa yang menerima tugas.
- Melihat status pengumpulan tugas.

**3. Pengumpulan tugas**

- Melihat siswa yang sudah mengumpulkan tugas.
- Melihat siswa yang belum mengumpulkan tugas.
- Membuka detail pengumpulan.
- Memberikan nilai.
- Memberikan feedback atau catatan.
- Memperbarui penilaian jika API mendukung.
- Mengetahui siswa yang sudah dan belum dinilai.

Status tugas dan penilaian harus jelas, misalnya:

- Belum mengumpulkan.
- Sudah mengumpulkan.
- Menunggu penilaian.
- Sudah dinilai.

Sesuaikan dengan status dan enum yang benar-benar tersedia di backend. Jangan membuat status API sendiri.

**4. Pengelolaan nilai**

- Guru dapat melihat daftar nilai siswa untuk mata pelajaran yang diajar.
- Guru dapat mengelola nilai tugas, ujian, dan komponen penilaian lain jika tersedia.
- Guru dapat menyusun atau mengirim rekap nilai mata pelajaran.
- Nilai yang sudah dikirim harus dapat dipantau statusnya jika backend mendukung.

### C. Wali Kelas / Homeroom Teacher

Wali kelas memiliki tanggung jawab pemantauan akademik siswa dalam kelas yang ditugaskan.

Fitur yang dibutuhkan:

- Melihat daftar siswa dalam kelasnya.
- Melihat ringkasan kehadiran siswa.
- Melihat perkembangan tugas siswa.
- Melihat perkembangan nilai dari berbagai mata pelajaran.
- Melihat rekap nilai yang disampaikan guru mata pelajaran.
- Memantau siswa yang belum menyelesaikan tugas.
- Memantau siswa yang memiliki masalah akademik.
- Memantau perkembangan akademik kelas.
- Melihat informasi rapor siswa jika diizinkan oleh API dan hak akses.

Wali kelas bukan otomatis memiliki hak untuk mengubah nilai semua mata pelajaran.

Hak akses wali kelas harus dibedakan dari subject teacher dan admin.

### D. Siswa / Student

Siswa menggunakan akun yang dibuat oleh Admin.

Ketentuan login:

- Username: NISN.
- Password awal: NISN.
- Login menggunakan mekanisme autentikasi yang benar-benar didukung backend.
- Jangan menganggap endpoint login sudah terbukti berfungsi hanya karena tercantum di OpenAPI.

Fitur siswa:

**1. Dashboard**

- Biodata siswa.
- Jadwal pelajaran hari ini.
- Ringkasan tugas.
- Ringkasan nilai.
- Informasi kehadiran.
- Pengumuman jika tersedia.

**2. Jadwal**

- Melihat jadwal pelajaran kelas.
- Melihat mata pelajaran, guru, jam, dan ruang kelas.

**3. Tugas**

- Melihat daftar tugas.
- Melihat detail tugas dan tenggat waktu.
- Mengumpulkan tugas.
- Melihat status pengumpulan.
- Melihat nilai dan feedback dari guru setelah dinilai.

**4. Nilai dan rapor**

- Melihat nilai berdasarkan mata pelajaran.
- Melihat nilai tugas dan ujian jika tersedia.
- Melihat rekap nilai.
- Melihat atau mengunduh rapor jika API mendukung.

**5. Kehadiran**

- Melihat riwayat kehadiran sendiri.
- Melihat rekap kehadiran sendiri jika tersedia.

## 4. Aturan bisnis yang wajib dianalisis

Analisis aturan berikut dan dokumentasikan secara jelas:

1. Satu mata pelajaran dapat memiliki beberapa guru pengajar.
2. Satu guru hanya memiliki satu mata pelajaran sesuai kebutuhan bisnis saat ini.
3. Satu guru dapat mengajar beberapa kelas.
4. Satu kelas dapat memiliki banyak mata pelajaran.
5. Jadwal guru dan jadwal siswa harus berasal dari sumber data jadwal yang sama.
6. Admin dapat menetapkan wali kelas.
7. Wali kelas memiliki akses pemantauan kelas yang ditugaskan.
8. Subject teacher hanya mengelola pembelajaran dan penilaian sesuai penugasan.
9. Siswa hanya dapat melihat dan mengelola data miliknya sendiri sesuai hak akses.
10. Admin membuat akun siswa menggunakan NISN sebagai username dan password awal.
11. Admin membuat akun guru menggunakan NIP sebagai username dan password awal.
12. Identitas akun harus terhubung dengan data siswa atau guru yang benar.
13. NISN dan NIP harus unik.
14. Password awal harus diproses secara aman oleh backend.

Jika ada aturan yang bertentangan dengan model data atau API saat ini, jangan diam-diam mengubah kebutuhan. Catat sebagai konflik atau keputusan yang memerlukan konfirmasi.

## 5. Audit dukungan API backend

Buat pemetaan untuk setiap fitur dengan kategori:

- **SUPPORTED**: Endpoint dan kontrak tersedia, serta ada bukti runtime yang relevan.
- **CONTRACT_ONLY**: Tercantum dalam OpenAPI, tetapi belum ada bukti runtime yang cukup.
- **RUNTIME_UNVERIFIED**: Belum dapat diverifikasi karena staging tidak tersedia atau bukti belum memadai.
- **NOT_SUPPORTED**: Tidak ditemukan dukungan endpoint atau mekanisme backend.
- **CONFLICT**: Dokumentasi, OpenAPI, dan bukti runtime memiliki perbedaan.

Periksa secara khusus:

1. API pembuatan akun siswa.
2. API pembuatan akun guru.
3. API login siswa menggunakan NISN dan password NISN.
4. API login guru menggunakan NIP dan password NIP.
5. API pengambilan profil berdasarkan session login.
6. API manajemen guru.
7. API manajemen siswa.
8. API manajemen kelas.
9. API mata pelajaran.
10. API penugasan guru.
11. API penetapan wali kelas.
12. API jadwal.
13. API pembuatan dan pengelolaan tugas.
14. API pengumpulan tugas.
15. API penilaian dan feedback.
16. API rekap nilai.
17. API rapor.
18. API kehadiran.

Perhatian khusus:

- Bukti `POST /web/session/authenticate` dan `GET /api/v1/auth/me` tidak otomatis membuktikan `POST /api/v1/auth/login`.
- Bukti API V1 tidak otomatis membuktikan API V2 berfungsi.
- Bukti HTTP 403 harus dianalisis sebagai kemungkinan pembatasan role, bukan langsung dianggap API rusak.
- HTTP 422 harus dianalisis berdasarkan payload, validasi, dan kondisi data.
- Endpoint yang terdaftar belum tentu sudah lolos pengujian runtime.
- Jangan menyimpulkan bahwa akun guru bisa login menggunakan NIP sebelum ada bukti.
- Jangan mengasumsikan akun siswa yang berhasil dibuat otomatis berarti akun guru juga didukung.
- Jangan membuat data dummy untuk menutupi endpoint yang belum tersedia.

Untuk setiap endpoint yang relevan, catat:

- HTTP method.
- Path.
- Role yang diizinkan.
- Parameter.
- Request body.
- Response.
- Bukti runtime.
- Keterbatasan atau konflik.

## 6. Audit implementasi frontend saat ini

Periksa fitur yang sudah ada:

- Authentication.
- Students.
- Schedule.
- Attendance.
- Finance jika berkaitan dengan kebutuhan akademik.
- Routing.
- Navigation.
- Pinia stores.
- Axios service.
- Role guard.

Kelompokkan status frontend menjadi:

- Sudah diimplementasikan.
- Diimplementasikan sebagian.
- Belum diimplementasikan.
- Implementasi ada tetapi belum terverifikasi runtime.
- Perlu revisi.

Jangan menganggap fitur selesai hanya karena halaman sudah tersedia.

## 7. Rekomendasi struktur modul frontend

Berikan rekomendasi struktur modul yang konsisten dengan project sekarang, misalnya:

- `modules/auth`
- `modules/students`
- `modules/teachers`
- `modules/classes`
- `modules/subjects`
- `modules/teaching-assignments`
- `modules/homeroom`
- `modules/schedule`
- `modules/assignments`
- `modules/submissions`
- `modules/grades`
- `modules/report-cards`
- `modules/attendance`

Struktur tersebut hanya rekomendasi. Periksa struktur aktual terlebih dahulu dan hindari membuat duplikasi modul.

Untuk setiap modul, jelaskan:

- Tujuan.
- Role pengguna.
- Halaman yang diperlukan.
- Aksi CRUD atau workflow.
- Endpoint yang dibutuhkan.
- Status dukungan backend.
- Ketergantungan dengan modul lain.

Jangan memaksakan operasi DELETE untuk data akademik yang perlu mempertahankan histori. Pertimbangkan status aktif/nonaktif, revisi, penutupan periode, atau mekanisme lain sesuai kontrak backend.

## 8. Prioritas implementasi

Susun roadmap implementasi berdasarkan dependensi:

1. Authentication dan provisioning akun.
2. Master data siswa, guru, kelas, dan mata pelajaran.
3. Teaching assignment dan homeroom assignment.
4. Jadwal pelajaran.
5. Tugas dan pengumpulan tugas.
6. Penilaian dan feedback.
7. Rekap nilai.
8. Pemantauan wali kelas.
9. Rapor.
10. Integrasi dashboard dan penyempurnaan UI.

Jangan hanya menyusun berdasarkan urutan halaman. Perhatikan dependensi data dan API.

## 9. Output yang harus dibuat

Buat atau revisi hanya:

`docs/frontend-academic-blueprint.md`

Dokumen harus berisi:

1. Ringkasan sistem.
2. Kebutuhan berdasarkan role.
3. Aturan bisnis.
4. Alur kerja akademik.
5. Alur pembuatan akun dan autentikasi siswa/guru.
6. Matriks role dan hak akses.
7. Matriks kebutuhan fitur vs dukungan API.
8. Audit implementasi frontend saat ini.
9. Rekomendasi struktur modul.
10. Daftar endpoint yang diperlukan.
11. Gap dan konflik backend.
12. Risiko teknis.
13. Roadmap implementasi berdasarkan prioritas.
14. Daftar pertanyaan yang perlu dikonfirmasi kepada tim backend atau pembimbing.

Jika dokumen sudah ada, revisi secara menyeluruh tanpa menghilangkan informasi lama yang masih relevan.

## 10. Format laporan akhir Codex

Setelah selesai, berikan laporan:

- File yang dibaca.
- File yang dibuat atau diubah.
- Ringkasan hasil audit.
- Fitur yang sudah didukung backend.
- Fitur yang masih contract-only atau belum terverifikasi.
- Fitur yang belum didukung backend.
- Konflik dokumentasi/API.
- Risiko yang harus diperhatikan.
- Prioritas implementasi berikutnya.
- Konfirmasi bahwa tidak ada source code frontend yang diubah.

**Jangan mulai implementasi fitur. Fokus hanya pada blueprint yang akurat, lengkap, dan bisa dijadikan pedoman implementasi frontend berikutnya.**

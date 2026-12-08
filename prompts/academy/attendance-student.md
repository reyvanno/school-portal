# Prompt Implementasi — Attendance Siswa (Student Only)

## Tujuan dan batas cakupan

Implementasikan modul frontend Attendance khusus pengguna dengan role `student`. Modul hanya menyediakan:

1. Riwayat kehadiran pribadi siswa yang sedang login.
2. Rekap kehadiran pribadi siswa yang sedang login untuk semester yang dipilih melalui mekanisme yang memang didukung project/API.

Tidak termasuk dalam cakupan:

- Pencatatan atau pengubahan status kehadiran.
- Pengelolaan sesi absensi, daftar absensi kelas, atau data siswa lain.
- Rekap kelas atau fitur Wali Kelas.
- Fitur untuk guru, admin akademik, atau role lain.
- Data dummy, data simulasi, atau identitas siswa/semester hardcode.

Jangan mengerjakan fitur sebelum kontrak dan bukti runtime pada bagian berikut diperiksa. Jika ada konflik kontrak atau informasi yang dibutuhkan belum tersedia, jangan menebak; sampaikan blocker dan batas implementasi yang aman.

## Dokumentasi dan file yang wajib dibaca

### Dokumentasi API dan handoff

Baca sebelum mengubah source:

1. `AGENTS.md`
2. `docs/api/README.md`
3. `docs/api/academy/README.md`
4. `docs/api/academy/openapi.yaml` — kontrak utama saat ini.
5. `docs/api/academy/openapi-staging-20261127.yaml` — kandidat dari paket staging, bukan pengganti otomatis kontrak utama. Bandingkan definisi Attendance terkait dengan OpenAPI utama. Bila berbeda, laporkan dan jangan memilih kontrak secara diam-diam.
6. `docs/api/academy/academy-frontend-staging-handoff-20261127.md`
7. `docs/api/academy/academy-frontend-staging-http-evidence-20261127.json`
8. `docs/api/academy/academy-frontend-handoff-summary-20261127.md`
9. `docs/api/academy/academy-vue-phase1-handoff.md` untuk konteks integrasi frontend historis dan sesi; tandai sebagai historis dan jangan menggunakannya untuk mengubah kontrak Attendance.

Periksa OpenAPI untuk method, parameter, role, schema sukses, serta respons error kedua endpoint yang dipakai. Periksa evidence dan handoff untuk hasil HTTP **khusus role siswa**. OpenAPI berstatus implemented saja tidak membuktikan runtime. Evidence staging terbaru mencatat HTTP 200 untuk kedua endpoint siswa; endpoint riwayat menghasilkan `data: []` dan `meta.total: 0`, yang merupakan hasil kosong valid. Respons recap dalam evidence disanitasi. Evidence ini membuktikan GET pada waktu pengujian, bukan kebenaran data non-kosong atau UI browser. Jangan menyatakan data live atau UI telah terverifikasi tanpa pengujian terkait.

### Frontend yang wajib diperiksa

Baca file berikut sebelum menentukan struktur modul dan implementasi:

- `src/api/client.js` — Axios bersama, base URL, dan konfigurasi cookie sesi.
- `src/stores/auth.store.js` — user aktif serta `hasRole`.
- `src/services/auth.service.js` — konteks pemeriksaan sesi bila diperlukan; jangan mengubah mekanisme auth.
- `src/router/index.js` — guard route dan metadata role.
- `src/modules/index.js` — registrasi route modul.
- `src/config/navigation.js` dan `src/components/layout/AppSidebar.vue` — pola menu/role jika menu Attendance perlu ditambahkan.
- `src/layouts/DashboardLayout.vue` — layout aplikasi yang digunakan.
- `src/modules/schedule/schedule.routes.js`, `src/modules/schedule/services/schedule.service.js`, dan `src/modules/schedule/pages/SchedulePage.vue` — pola route, service, state async, error/empty, dan UI modul.
- `src/modules/students/students.routes.js`, `src/modules/students/services/students.service.js`, dan `src/modules/students/pages/StudentsPage.vue` — pola service dan daftar berpaginasi.
- Komponen reusable yang relevan sebelum membuat UI baru, terutama `src/components/common/BaseAlert.vue`, `BaseButton.vue`, `BaseCard.vue`, `BaseEmptyState.vue`, `BaseSkeleton.vue`, `BasePagination.vue`, `BaseTable.vue`, dan `BaseSelect.vue`.

Periksa juga `git status` sebelum perubahan; pertahankan seluruh perubahan lokal dan untracked. Jangan menimpa file yang sudah ada tanpa memeriksanya. Ikuti pola direktori modul project dan jangan memindahkan file.

## Kontrak endpoint yang menjadi ruang lingkup

Catatan: ringkasan berikut berasal dari OpenAPI saat prompt ini dibuat. Verifikasi ulang terhadap kedua OpenAPI dan staging evidence sebelum implementasi.

### Riwayat pribadi

- Method dan path: `GET /api/v1/academy/attendance/my`.
- Role pada OpenAPI: `student`.
- Query yang terdokumentasi: `date` (string berformat `date`), `page` (integer minimal 1), `per_page` (integer 1–100). Jangan mengirim parameter lain. Buat filter hanya jika parameter dan semantiknya dikonfirmasi oleh kontrak; jangan menciptakan filter status/rentang tanggal/search.
- Identitas siswa berasal dari sesi Odoo. Jangan mengirim `student_id` atau `enrollment_id` untuk memilih identitas/rekaman.
- Schema 200 yang tercantum: `{ success: true, data: AttendanceRecord[], meta: { page, per_page, total } }`.
- Field wajib setiap record menurut OpenAPI: `id`, `session_id`, `student_id`, `enrollment_id`, `status`, `reason`, `marked_by_id`. `status` salah satu dari `present`, `excused`, `sick`, `absent`; `reason` dan `marked_by_id` nullable sesuai schema. Jangan menampilkan field atau detail sesi lain yang tidak ada pada kontrak respons endpoint ini.
- Error yang tercantum mencakup 401, 403, dan 422; baca definisi response error bersama pada OpenAPI dan tangani secara informatif.

### Rekap pribadi

- Method dan path: `GET /api/v1/academy/attendance/my/recap`.
- Role pada OpenAPI: `student`.
- Query wajib: `semester_id` (integer minimal 1). Tidak ada parameter tambahan yang boleh diasumsikan.
- Identitas siswa berasal dari sesi. Jangan mengirim `student_id`.
- Schema 200 yang tercantum: `{ success: true, data: AttendanceRecap }`.
- Field wajib `AttendanceRecap`: `student_id`, `semester_id`, `class_id` (integer atau `null`), `date_start`, `date_end`, `present`, `excused`, `sick`, `absent`, `total_sessions`, `unmarked`. Tanggal mengikuti format `date`; semua jumlah integer non-negatif. Gunakan nama field dan arti persis sesuai kontrak; jangan menghitung ulang rekap di frontend.
- `student_id` di response adalah data response dari backend, bukan sumber untuk memilih akun lain atau dikirim kembali sebagai parameter.
- Error yang tercantum mencakup 401, 403, 404, dan 422; baca definisi response error bersama pada OpenAPI dan tangani secara informatif.

### Sumber semester

Rekap mensyaratkan `semester_id`. Sebelum membuat pemilih semester atau memanggil recap, cari API/dataset/state yang terdokumentasi dan sudah tersedia di project untuk memperoleh semester yang valid serta konteks semester aktif. Jangan mengarang endpoint, membuat opsi semester, mengambil ID dari contoh evidence sebagai default tetap, atau mengirim nilai kosong/tebakan. Jika frontend tidak memiliki sumber semester yang valid, laporkan kebutuhan integrasi/konfirmasi backend atau produk dan jangan membuat request recap dengan ID hardcode.

Bukti staging dengan `semester_id=605` hanya contoh fixture uji, bukan ID tetap maupun aturan pemilihan semester.

## Aturan implementasi

1. Gunakan Axios instance `src/api/client.js` yang sudah ada dan service feature di dalam modul Attendance mengikuti struktur project. Service hanya boleh menjalankan dua GET di atas. Tidak boleh ada POST, PUT, PATCH, DELETE, atau endpoint lain.
2. Pertahankan autentikasi sesi Odoo, `withCredentials`, base URL, dan proxy yang sudah dikonfigurasi. Jangan membuat Axios instance baru atau mengubah auth store/service, environment, proxy, backend, maupun kontrak API.
3. Daftarkan halaman melalui pola `src/modules/index.js` dan route dengan `requiresAuth: true` serta `allowedRoles: ['student']`. Guard frontend membantu pengalaman akses dan tidak menggantikan otorisasi backend. Pengguna non-siswa harus ditolak oleh guard; jangan memberi akses melalui menu saja.
4. Jika menambahkan menu navigasi, batasi menu dengan role `student` dan gunakan pola yang ada. Jangan mengubah menu/route lain.
5. Gunakan layout dan komponen umum yang tersedia serta pertahankan desain responsif project. Jangan membuat store, client, atau komponen duplikat tanpa kebutuhan yang jelas.
6. Tangani kedua request secara eksplisit. Implementasikan loading, error, empty, retry, dan success state. Cegah respons request lama menimpa state terbaru ketika filter, halaman, semester, atau route berubah; ikuti pola async yang ada.
7. Validasi bentuk response sebelum menyimpan atau merender. Untuk riwayat, pastikan `success === true`, `data` adalah array, `meta` objek, dan properti wajib serta tipe setiap record/meta cocok dengan kontrak. Untuk recap, pastikan `success === true`, `data` objek, seluruh field wajib ada dengan tipe/nullability yang benar, status/angka memenuhi schema. Jangan mengubah response API secara langsung.
8. Response valid dengan `data: []` dan metadata yang valid adalah empty state, bukan kegagalan. Nilai recap nol yang valid tetap merupakan data recap. Response yang hilang, salah tipe, field wajib tidak ada, atau `success` bukan `true` adalah error/kontrak tidak valid; jangan mengubahnya menjadi array kosong atau empty state.
9. Tangani error HTTP dan error validasi kontrak secara terpisah dari empty state. Beri pesan yang dapat dipahami pengguna dan sediakan retry untuk operasi GET yang gagal. Jangan menghapus informasi diagnostik yang membantu developer, dan jangan membocorkan data sensitif.
10. Tampilkan status kehadiran dengan label yang jelas hanya untuk enum terkontrak. Pertahankan nilai `reason` nullable secara aman. Jangan menyimpulkan tanggal sesi, nama mata pelajaran, guru, atau informasi lain dari ID karena endpoint riwayat pada kontrak hanya menjanjikan field di atas. Jika tampilan memerlukan detail tambahan, cari kontrak resmi terlebih dahulu dan minta klarifikasi bila tidak tersedia.
11. Jangan mengirim request apa pun ke backend tanpa instruksi pengujian eksplisit. Bila tugas implementasi hanya meminta coding/build, gunakan hasil staging evidence yang sudah ada dan tulis bahwa pengujian browser dengan data riil belum dilakukan.
12. Jangan menambah dependency tanpa keperluan dan persetujuan. Jangan mengubah source di luar cakupan modul/navigation/route yang benar-benar dibutuhkan.

## Validasi setelah implementasi

1. Periksa diff dan `git status`; pastikan perubahan lokal sebelumnya tidak tertimpa, terhapus, atau tercampur dengan pekerjaan lain.
2. Pastikan service hanya memanggil dua endpoint GET pada scope ini, menggunakan query yang diizinkan, dan tidak mengirim identitas siswa secara manual.
3. Pastikan route benar-benar dibatasi ke role `student` dan layout/navigation konsisten.
4. Pastikan response schema yang divalidasi sesuai kontrak terverifikasi; tidak ada data dummy atau fallback yang menyamarkan response invalid.
5. Jalankan `npm.cmd run build` setelah implementasi dan laporkan hasilnya. Jangan mengklaim build/test berhasil jika tidak dijalankan atau gagal.
6. Jangan melakukan commit, push, reset, checkout, clean, atau operasi Git destruktif. Jangan mengubah backend.

## Laporan wajib

Laporkan secara ringkas:

1. Ringkasan implementasi dan semua file yang dibuat/diubah.
2. Endpoint dan method yang digunakan beserta parameter request.
3. Mapping response yang diterapkan untuk setiap endpoint.
4. Cara pembatasan authorization role `student` pada route dan navigasi.
5. Loading, error, empty, retry, success, validasi schema, dan pencegahan stale response yang tersedia.
6. Hasil `npm.cmd run build` dan pengujian yang benar-benar dijalankan.
7. Hal yang belum terverifikasi, termasuk hasil browser/API non-kosong bila belum diuji, ketersediaan sumber semester, serta konflik atau kekurangan kontrak.
8. Rekomendasi langkah berikutnya.

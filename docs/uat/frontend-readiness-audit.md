# Audit kesiapan UAT frontend

**Tanggal evidence backend:** 30 November 2026. **Status Vue/browser:** `NOT_VERIFIED`.

## Ringkasan

Backend melaporkan deployment akun dan fixture pada Odoo staging port 8070: Academy `19.0.1.8.1`, Library `19.0.1.0.0`. Evidence yang disediakan berisi delapan alias akun, masing-masing dengan sesi Odoo dan `/api/v1/auth/me` HTTP 200, serta 31 pemeriksaan HTTP. Semua 31 memenuhi status yang diharapkan: 24 HTTP 200, enam HTTP 403 untuk pembatasan role, dan satu HTTP 404 untuk isolasi kepemilikan. Hasil ini adalah bukti backend HTTP, bukan UAT browser atau Vue.

Evidence memuat hitungan data, alias uji, path, status, dan kode error yang telah disanitasi; tidak memuat password, Basic Auth, cookie, token, atau body respons sensitif. Salinan disimpan di [http-evidence.json](http-evidence.json). Tidak ada request staging baru yang dikirim selama audit ini.

## Struktur proyek dan cleanup

Sebelum cleanup, root memuat source/build files, artefak Academy, dua nama OpenAPI gabungan, serta tiga dokumen UAT. Source frontend berada di `src/`; kontrak dan handoff lama telah berada di `docs/api/`.

Setelah cleanup, artefak UAT berada di `docs/uat/`, kandidat OpenAPI di `docs/api/candidates/`, dan paket historis di `docs/archive/`. `src/`, konfigurasi build, package files, `.env.example`, `.env.local`, `dist/`, dan `node_modules/` tidak dipindah atau dihapus. File `.env.local` tidak dibaca atau disalin.

### File dipindahkan

| Sumber root | Tujuan |
|---|---|
| `school-portal-frontend-uat-accounts-20261130.md` | `docs/uat/accounts.md` |
| `school-portal-frontend-uat-demo-data-20261130.md` | `docs/uat/demo-data.md` |
| `school-portal-frontend-uat-http-evidence-20261130.json` | `docs/uat/http-evidence.json` |
| `openapi-latest.yaml` | `docs/api/candidates/openapi-uat-combined-20261130.yaml` |
| `openapi(5).yaml` | `docs/archive/openapi-duplicates/openapi-5-identical-to-uat-candidate.yaml` |
| `Academy_Frontend_Handoff_20261127.zip` | `docs/archive/handoffs/Academy_Frontend_Handoff_20261127.zip` |
| `school_academy (7)(2).zip` | `docs/archive/source-packages/school-academy-19.0.1.8.1-uat-source-20261130.zip` |

Tidak ada file yang dihapus. Dua OpenAPI root terbukti byte-identik (SHA-256 sama); keduanya dipertahankan, satu sebagai kandidat UAT dan satu sebagai duplikat arsip. Source ZIP Academy dipertahankan tanpa ekstraksi. Source Library tidak tersedia.

### File dipertahankan

- `AGENTS.md`, source frontend, konfigurasi Vite, `package.json`/lockfile, README root, serta `.env.example` dan `.env.local`.
- Kontrak aktif per modul: `docs/api/academy/openapi.yaml` dan `docs/api/library/openapi.yaml` beserta handoff terkait.
- Handoff/evidence Academy 27 November dan blueprint akademik yang telah ada.
- Semua file lokal modified/untracked yang tidak termasuk perpindahan di atas.

### Kandidat file yang tampak tidak terpakai

Pencarian referensi statis menemukan beberapa komponen umum (`BaseBreadcrumb`, `BaseCheckbox`, `BaseDropdown`, `BaseInput`, `BaseModal`, `BaseRadio`, `BaseSelect`, `BaseTextarea`) dan asset `hero.png`, `vite.svg`, `vue.svg` tanpa rujukan yang jelas pada source/route saat ini. Ini hanya kandidat: pemakaian dinamis, playground, atau kebutuhan desain mendatang belum sepenuhnya dieliminasi. Tidak ada komponen, asset, dependency, atau source file yang dihapus. `dist/` dan `node_modules/` dipertahankan sebagai output build dan dependency lokal.

## Audit OpenAPI

`openapi-latest.yaml` dan `openapi(5).yaml` berukuran/hash byte-identik. Kandidat berformat OpenAPI 3.0.3, versi `2.2.0-itemized-fees-source-test`, memiliki 167 path dan 235 operasi menurut metadata/provenance sebelumnya. Deskripsinya menyebut “rancangan, belum otomatis berjalan”; scope tertulis 20 November 2026, server lokal 8069 dan same-origin, cookie session Odoo, CSRF, serta `x-roles`/`x-data-scope`. Tag mencakup Academy dan Library, juga domain historis lain.

Kandidat memuat 12 path/17 operasi Library, bukan seluruh 20 operasi yang disebut handoff Library. Handoff mencakup workflow reservasi, pembatalan, pembayaran denda dan lainnya yang tidak tercakup seluruhnya dalam kandidat gabungan. Kandidat menyebut spesifikasi Library `19.0.0.4.0`, sedangkan deployment UAT melaporkan `19.0.1.0.0`. Karena perbedaan ini dan status draft-nya, kandidat tidak ditetapkan sebagai OpenAPI aktif.

Kandidat juga memuat `x-phase2-design-warning` yang menyatakan 20 operasi design belum tersedia. Itu tidak selaras dengan bukti UAT 30 November yang menunjukkan sejumlah endpoint Fase 2 mengembalikan 200. Bukti GET tidak membuktikan mutasi, sehingga metadata status implementasi tetap perlu diperbarui backend, bukan diubah oleh frontend.

Kontrak Academy yang berada di `docs/api/academy/` berbeda hash dari kandidat. README Academy tetap merujuk handoff 27 November sebagai status sebelumnya. Evidence 30 November menambah bukti staging untuk role dan route yang berbeda; kandidat gabungan belum menggantikannya. OpenAPI Library tersendiri tetap dipertahankan sebagai kontrak handoff, dengan versi yang perlu diselaraskan.

Parser YAML tidak tersedia tanpa instalasi dependency (PyYAML tidak terpasang; Ruby dan modul Node YAML tidak tersedia). Tidak ada dependency yang diinstal. Sintaks diperiksa secara tekstual, tetapi validasi parse penuh OpenAPI belum dilakukan.

## UAT backend yang dibuktikan

| Cakupan | Hasil evidence 30 November | Batas |
|---|---|---|
| Sesi Odoo dan `/api/v1/auth/me` | 8/8 alias HTTP 200 | Tidak membuktikan Vue login atau endpoint `/api/v1/auth/login`. |
| Pemeriksaan HTTP role/data | 31/31 sesuai expected status: 24×200, 6×403, 1×404 | Hanya GET; tidak menguji operasi tulis. |
| Student | Jadwal minggu 2 record, attendance pribadi 4, tugas 4, pinjaman sendiri 1, katalog 3; report-card satu akun kosong dan akun report lain 1 | Ini hitungan backend pada akun demo tertentu; bukan bukti tampilan Vue. |
| Subject teacher | Jadwal, learning assignments dan katalog HTTP 200; laporan Library HTTP 403 | Role dan data scope perlu diuji lagi melalui route/menu Vue. |
| Homeroom teacher | Profil memiliki `subject_teacher` + `homeroom_teacher`; rekap wali dan report-cards HTTP 200 | Bukan uji tampilan browser. |
| Academic admin | Daftar siswa HTTP 200; Library summary HTTP 403 | Tidak membuktikan form manajemen admin Vue. |
| Library staff | Katalog, loans, summary HTTP 200; daftar siswa Academy HTTP 403 | Operasi petugas mutasi tidak ada di evidence HTTP. |
| Teacher + Library staff | Profil memuat kedua role; jadwal/tugas dan endpoint Library petugas HTTP 200; accounts HTTP 403 | Membuktikan kombinasi role API, bukan menu Vue. |
| Isolasi data | Student request ke biodata siswa lain menghasilkan 404; student ke daftar loans petugas 403 | Hasil backend, bukan route guard frontend. |
| Regresi backend | Dilaporkan Academy 152/152 dan Library 20/20 PASS; staging login 8/8 dan HTTP 31/31 | Rangkaian backend/clone yang dilaporkan, bukan frontend test. |
| PDF | Library regression menyatakan dukungan diuji | PDF browser/Vue tetap `NOT_VERIFIED`. |

Evidence tidak memuat HTTP 422 pada rangkaian baru. Hal itu tidak menghapus hasil handoff lama yang memiliki 422 untuk fixture semester `draft`; kedua tanggal dan fixture harus dibedakan.

## Status integrasi frontend

### Authentication dan session

Shared Axios memakai `/odoo-api` default, `withCredentials: true`, dan interceptor 401 yang mengirim event session expired. Store membaca role dari `/api/v1/auth/me`, guard memeriksa autentikasi serta `allowedRoles`, dan menu menggunakan seluruh role yang dikembalikan. Form menerima NISN 10 digit siswa dan NIP 18 digit guru; admin memakai login identifier generik. Custom `/api/v1/auth/login` belum tercatat dalam evidence UAT, sehingga alur Vue login belum terverifikasi. Source Academy memberi contoh CSRF login melalui query `csrf_token`; parameter itu tidak dinyatakan pada schema login OpenAPI dan harus ditest/dirapikan log-nya.

Source Academy menyebut username siswa NISN, guru NIP atau fallback NUPTK pada konfigurasi normal, dan password acak melalui credential slip. Implementasi source memiliki opsi konfigurasi database untuk memakai identitas sebagai password pada staging; nilai aktif tidak dibuktikan di evidence. Requirement final owner tetap username/password awal siswa=NISN dan guru=NIP. Perlakukan perbedaan sebagai documentation/API discrepancy; jangan aktifkan provisioning tanpa kepastian kontrak/config aktif.

### Academy

Frontend memiliki daftar siswa/guru (GET), jadwal (GET V2), dan attendance pribadi (GET). Rekap attendance tersedia di service namun tidak ditampilkan karena UI belum mendapat pilihan semester yang dapat dibuktikan. Tidak ada halaman dashboard per-role, kelas/subject/semester/assignment, submission, gradebook, e-Rapor, wali kelas, atau fees. Evidence UAT terbaru membuktikan beberapa endpoint terkait tersedia dan berisi data untuk akun demo; fitur-fitur tersebut dapat mulai dibangun dengan kontrak aktif tanpa menganggap hasil backend sama dengan keberhasilan UI.

### Library

Frontend memiliki katalog, pencarian, paginasi, pinjaman pribadi, dan aksi pengajuan pinjaman. GET katalog dan my-loans tercatat di evidence untuk siswa; GET katalog dan loans staff juga tercatat untuk Library Staff. Pengajuan `POST /api/v1/library/loans` memakai shared Axios dan CSRF header, tetapi tidak diuji oleh evidence UAT dan tidak boleh dianggap berhasil.

Belum ada tampilan petugas untuk approval/rejection, checkout, return, fine, kategori/eksemplar, reservasi, kuitansi, laporan, atau PDF. Backend UAT yang melaporkan 20/20 regression tidak membuktikan interaksi Vue atau POST staging.

### Role dan route guards

Route siswa Attendance dibatasi ke `student`; daftar siswa/guru ke `academic_admin` dan `system_admin`; jadwal ke siswa/guru; Library ke siswa, guru, `library_staff`, dan `system_admin`. Guard route tidak hanya mengandalkan sidebar dan membaca profil session. User dengan `subject_teacher` sekaligus `library_staff` seharusnya memperoleh menu dari dua role karena menu dihitung dengan pencocokan OR. Ini belum diuji melalui browser. Data UAT membuktikan endpoint backend menolak peran yang tidak sesuai.

## Matriks kesiapan

`BLOCKED` berarti browser/Vue UAT belum dijalankan; bukan berarti endpoint backend gagal.

| Area | Status | Bukti | Kendala |
|---|---|---|---|
| Login | BLOCKED | 8/8 sesi backend dan `/me` 200; UI NISN/NIP tersedia | `/api/v1/auth/login` dan Vue belum diuji. |
| Session | BLOCKED | Cookie session Odoo dan `/me` 8/8 backend | Persistensi/reload/logout Vue belum diuji browser. |
| Student | BLOCKED | GET jadwal, attendance, tugas, fees, Library memberi hasil pada demo | UI menyajikan hanya sebagian; browser belum diuji. |
| Subject Teacher | BLOCKED | Jadwal, tugas, katalog 200; Library summary 403 | Menu, route, payload dan empty/error state belum diuji browser. |
| Homeroom Teacher | BLOCKED | Re-cap wali dan report-cards 200; role gabungan tercatat | Halaman wali kelas belum dibuat. |
| Academic Admin | BLOCKED | Students 200, Library summary 403 sesuai scope | Administrasi akademik hanya sebagian kecil tersedia; UI belum diuji. |
| Library Staff | BLOCKED | Katalog/loans/summary 200, Academy students 403 | Workflow petugas Vue dan mutasi belum ada/diuji. |
| Teacher + Library Staff | BLOCKED | `/me` memuat dua role; endpoint Academy dan Library sesuai scope 200 | Dual-menu Vue belum diverifikasi. |
| Academy API | BLOCKED | Evidence 30 November berisi GET sesuai expected status | Tidak ada UAT melalui UI; mutasi belum diuji. |
| Library API | BLOCKED | GET role-scoped terbukti; regression backend 20/20 dilaporkan | Tidak ada bukti POST staging/Vue; kontrak gabungan tidak lengkap. |
| Role Guards | BLOCKED | Router meta dan guard ada; API 403/404 role-scope teruji | Tidak ada browser UAT untuk route/menu. |
| PDF | BLOCKED | Regression PDF backend dilaporkan | PDF melalui Vue/browser `NOT_VERIFIED`. |

## Fitur frontend yang terhubung atau belum terhubung

**Sudah memakai API:** autentikasi/profil session, daftar siswa, referensi departemen, daftar guru, jadwal, riwayat attendance siswa, katalog Library, pinjaman pribadi Library, dan pengajuan pinjaman (kode tersedia, belum runtime-tested).

**Belum terhubung/diimplementasikan:** dashboard akademik, rekap attendance UI, kelas/semester/mata pelajaran, tugas dan submission, gradebook, e-Rapor/PDF UI, wali kelas, school fees, provisioning akun, seluruh pengelolaan Library staff dan reservasi. Tidak ditemukan data dummy produk yang dipakai sebagai pengganti API pada source yang diperiksa.

## Risiko dan urutan UAT browser

1. Jalankan Vue melalui origin/proxy staging yang disetujui; kredensial Basic Auth dan akun uji tetap melalui kanal privat.
2. Uji login siswa NISN, guru NIP, admin identifier kontrak, reload session, logout dan 401. Catat endpoint login aktual dan perilaku CSRF tanpa merekam secret.
3. Uji siswa: jadwal minggu nonempty, attendance, tugas, fees, katalog, pinjaman sendiri; pastikan tidak ada ID akun lain dalam request pribadi.
4. Uji Subject Teacher dan Homeroom Teacher pada jadwal/tugas/rekap yang sesuai assignment.
5. Uji Academic Admin untuk daftar siswa/guru dan larangan Library staff.
6. Uji Library Staff untuk katalog, daftar pinjaman, ringkasan, lalu workflow mutasi hanya setelah menyetujui test case dan bukti CSRF/permission.
7. Uji akun Teacher + Library Staff: menu Academy dan Library sama-sama muncul; menu admin Academy tidak muncul; route dan endpoint tetap mematuhi permission.
8. Uji PDF browser dan semua empty/error/403/404 state. Simpan evidence tersanitasi tanpa header rahasia, cookie, password, token, atau data siswa yang tidak diperlukan.

## Blocker/tindak lanjut backend

- Terbitkan OpenAPI gabungan canonical yang cocok dengan Library `19.0.1.0.0`, lengkap dengan semua 20 operasi, role dan schema; jelaskan apakah OpenAPI modul lama digantikan.
- Perbarui warning `x-phase2-design-warning` dan metadata implementasi berdasarkan release/evidence 30 November; bedakan GET teruji dari operasi mutasi.
- Uji atau dokumentasikan secara eksplisit `/api/v1/auth/login`, CSRF pada login, dan kebijakan redaksi query token di access log.
- Catat nilai/policy provisioning staging secara aman tanpa memasukkan credential ke dokumentasi; selaraskan README backend dengan opsi `_staging_identity_password` di source.
- Siapkan bukti HTTP untuk recap Attendance siswa, pengajuan pinjaman, reservasi, siklus petugas, dan PDF jika endpoint-endpoint itu akan diuji di frontend.
- Pastikan endpoint per fitur dan status scope untuk assignment/submission, gradebook, report-card, serta fees tetap merujuk schema yang berlaku pada deployment.


## Implementasi frontend lanjutan — Library Staff (30 November 2026)

### Perubahan

Halaman Library sekarang membedakan tiga area berdasarkan role dari `/api/v1/auth/me`:

- Katalog buku untuk role yang diizinkan membaca katalog.
- Pinjaman saya untuk borrower, termasuk siswa/guru dan akun Library Staff.
- Kelola pinjaman untuk `library_staff` dan `system_admin` sesuai pemetaan grup pada kontrak Library.

Tab petugas menggunakan `GET /api/v1/library/loans` dengan filter `search`, `status`, dan `fine_status`, serta `GET /api/v1/library/reports/summary`. Respons divalidasi terhadap struktur `LibraryLoan`, `PageMeta`, dan `LibrarySummaryReport` pada kontrak Library yang tersedia. Tidak ada operasi mutasi petugas yang ditambahkan.

Akun `subject_teacher` + `library_staff` sekarang dapat melihat menu dan tab pinjaman petugas sekaligus tetap memiliki tab pinjaman pribadi. Otorisasi backend tetap menjadi pengaman utama.

### Validasi dan batas

- Sintaks JavaScript pada service Library dan blok `<script setup>` halaman Library: lulus `node --check`.
- `npm ci` tidak selesai karena proses pengambilan dependency melewati batas waktu; percobaan offline gagal karena paket `webpack-virtual-modules` tidak tersedia di cache. Karena dependency belum terpasang, `npm run build` belum dapat dijalankan pada lingkungan audit ini.
- Tidak ada request staging/browser yang dikirim. Tampilan, filter, dual-role menu, dan data response tetap perlu diuji di browser pada staging.
- Operasi approve/reject/checkout/return/fine/reservation/PDF belum diimplementasikan pada perubahan ini.

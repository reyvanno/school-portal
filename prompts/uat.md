# TASK: SCHOOL PORTAL — BACKEND UAT DOCUMENTATION SYNC & PROJECT CLEANUP

Kamu bekerja pada project frontend School Portal.

Lokasi project:
`D:\Project Magang\school-portal`

Frontend:
- Vue 3
- Vite
- Pinia
- Vue Router
- Axios
- Tailwind CSS v4

Backend:
- Odoo 19 Community
- Staging port 8070
- Odoo session authentication
- Ngrok tunnel dengan Basic Auth

Tujuan pekerjaan:
1. Sinkronkan dokumentasi frontend dengan dokumen UAT backend terbaru dari tim Odoo.
2. Identifikasi dokumentasi lama, duplikat, dan file yang tidak digunakan.
3. Rapikan root project agar tidak dipenuhi file dokumentasi dan artefak sementara.
4. Pastikan tidak ada implementasi frontend yang rusak akibat proses pembersihan.
5. Siapkan fondasi untuk UAT Vue end-to-end seluruh role.

## A. ATURAN WAJIB

Baca `AGENTS.md` terlebih dahulu dan patuhi seluruh ketentuannya.

Ketentuan tambahan:
- Requirement bisnis yang sudah disetujui pemilik proyek bersifat FINAL.
- Jangan meminta konfirmasi ulang requirement bisnis yang telah disetujui.
- Jangan mengubah requirement hanya karena dokumentasi lama berbeda.
- Jangan mengarang endpoint, payload, response, role, permission, atau status.
- Jangan mengubah backend Odoo, database, akun, password, konfigurasi staging, atau data demo.
- Jangan pernah menaruh username/password akun UAT, Basic Auth, cookie, session_id, atau secret di source code, dokumentasi publik, maupun file VITE_ environment.
- Jangan mencetak kredensial dari helper atau vault.
- Jangan mengubah atau menghapus file lokal yang sudah dimodifikasi tanpa memeriksa dampaknya.
- Jangan menjalankan git reset, git clean, checkout --, atau perintah destruktif lainnya.
- Jangan melakukan commit atau push.
- Jangan menghapus file hanya karena namanya terlihat lama atau duplikat.

## B. DOKUMEN UAT BACKEND TERBARU

Gunakan dokumen yang diberikan berikut sebagai bukti dan referensi UAT:

1. `docs/uat/accounts.md`
2. `docs/uat/demo-data.md`
3. `docs/uat/http-evidence.json`
4. `docs/api/candidates/openapi-uat-combined-20261130.yaml`
5. `docs/archive/source-packages/school-academy-19.0.1.8.1-uat-source-20261130.zip` sebagai referensi source module Academy saja, jika memang diperlukan.

Catatan penting:
- Akun UAT dan data demo berstatus DEPLOYED.
- Vue/browser UAT masih NOT_VERIFIED.
- Backend melaporkan 8/8 sesi login, 31/31 pemeriksaan HTTP, Academy 152/152 PASS, dan Library 20/20 PASS.
- Akun UAT mencakup Academic Admin, Subject Teacher, Homeroom Teacher, Library Staff, Teacher + Library Staff, dan student demo.
- Jangan menyalin kredensial dari dokumen privat ke frontend.
- Gunakan alias role dan user ID hanya untuk memahami data demo dan pengujian, bukan hardcode ke aplikasi.

### Peringatan kontrak OpenAPI

Kandidat `docs/api/candidates/openapi-uat-combined-20261130.yaml` perlu diaudit sebelum dijadikan satu-satunya sumber kontrak. Duplikat byte-identik disimpan di `docs/archive/openapi-duplicates/openapi-5-identical-to-uat-candidate.yaml`.

Periksa:
- Judul dan versi OpenAPI.
- Deskripsi dan tanggal scope.
- Jumlah path dan operation.
- Tag Academy dan Library.
- Authentication dan session cookie.
- CSRF.
- Request/response schema.
- Role dan data scope.
- Endpoint yang ditandai design atau belum tersedia.
- Apakah file tersebut benar-benar OpenAPI gabungan Academy + Library terbaru.

Jangan menganggap file ini adalah kontrak gabungan terbaru jika isinya tidak membuktikan hal tersebut.

Jika OpenAPI terbaru yang lengkap belum tersedia, catat sebagai dokumentasi teknis yang belum sinkron. Jangan mengarang atau membuat ulang endpoint Library dari asumsi.

## C. AUDIT KONDISI GIT DAN STRUKTUR PROYEK

Sebelum melakukan perubahan:

1. Jalankan `git status --short`.
2. Catat seluruh file modified, untracked, dan deleted.
3. Jangan mengubah pekerjaan lokal yang sudah ada tanpa alasan teknis yang jelas.
4. Periksa struktur direktori root dan seluruh folder dokumentasi.
5. Periksa `package.json`, `vite.config.js`, `src/`, `public/`, `docs/`, dan konfigurasi lain.
6. Identifikasi file dokumentasi duplikat, file sementara, hasil export, backup, dan artefak yang tidak diperlukan.
7. Periksa apakah file yang akan dipindahkan atau dihapus masih direferensikan oleh source code, konfigurasi, README, script, atau dokumentasi lain.

Jangan menganggap semua file di root tidak penting. Konfigurasi build, package manager, deployment, dan file aturan proyek harus tetap dipertahankan.

## D. SINKRONISASI DOKUMENTASI

Buat struktur dokumentasi yang rapi dan konsisten.

Target yang disarankan:

`docs/api/`
- OpenAPI aktif yang sudah terverifikasi.
- Dokumentasi kontrak Academy.
- Dokumentasi kontrak Library.
- Jika OpenAPI gabungan hanya satu file, simpan satu file tersebut tanpa memecah secara sembarangan.

`docs/uat/`
- accounts.md
- demo-data.md
- http-evidence.json
- UAT checklist atau matriks PASS/FAIL/BLOCKED.

`docs/archive/`
- Dokumentasi lama yang telah terbukti digantikan.
- File OpenAPI versi lama.
- Handoff lama yang tidak lagi menjadi acuan aktif.

Jangan menghapus dokumen lama sebelum:
1. Membandingkan isinya dengan dokumen baru.
2. Memastikan tidak ada informasi unik yang masih dibutuhkan.
3. Memastikan tidak ada referensi aktif ke dokumen tersebut.
4. Menyimpan dokumen yang masih berguna di archive.

Buat atau perbarui `docs/README.md` sebagai indeks dokumentasi:
- Dokumen aktif.
- Versi backend.
- Staging URL.
- Status UAT.
- Sumber kontrak API.
- Dokumen arsip.
- Catatan discrepancy.

Staging URL boleh dicatat sebagai URL non-secret. Basic Auth dan kredensial tidak boleh ditulis.

## E. AUDIT FILE YANG TIDAK DIGUNAKAN

Periksa file dan folder yang berpotensi tidak terpakai:
- Dokumentasi duplikat di root.
- File backup dan temporary.
- File hasil export yang tidak dipakai.
- Komponen Vue yang tidak direferensikan.
- Service atau API client duplikat.
- Store yang tidak dipakai.
- Asset yang tidak dipakai.
- Dependency yang tidak diperlukan.

Sebelum menghapus source code:
1. Cari seluruh referensi dan import.
2. Periksa dynamic import dan lazy route.
3. Periksa pemakaian melalui router, konfigurasi, dan runtime.
4. Pastikan bukan file yang dipakai oleh plugin atau build tooling.
5. Pastikan bukan implementasi yang belum tersambung tetapi masih bagian dari requirement.

Jika tidak dapat dipastikan, jangan hapus. Catat sebagai kandidat penghapusan.

Untuk dokumentasi lama, utamakan pemindahan ke `docs/archive/` daripada penghapusan permanen.

## F. AUDIT INTEGRASI FRONTEND

Periksa implementasi yang sudah ada tanpa melakukan refactor besar.

Audit:
- Axios base URL dan `withCredentials`.
- Odoo session cookie.
- CSRF untuk request mutasi sesuai kontrak aktual.
- Login NISN siswa.
- Login NIP guru.
- Auth store dan `/api/v1/auth/me`.
- Logout.
- Role parsing.
- Route guards.
- Sidebar dan menu berdasarkan role.
- Penanganan 401, 403, 404, 422.
- API services Academy.
- API services Library.
- Dashboard tiap role.
- Guru yang juga Library Staff harus memperoleh menu Academy dan Library pada akun yang sama.
- Guru biasa dan siswa tidak boleh memperoleh akses petugas Library.

Jangan mengubah implementasi hanya berdasarkan nama endpoint. Cocokkan dengan kontrak API dan bukti HTTP terbaru.

Pastikan tidak ada hardcoded user ID, student ID, teacher ID, password, atau token.

## G. HASIL YANG HARUS DIBUAT

Buat laporan:

`docs/uat/frontend-readiness-audit.md`

Isi laporan:

1. Ringkasan kondisi frontend.
2. Struktur root sebelum dan sesudah cleanup.
3. Daftar file yang dipindahkan.
4. Daftar file yang dihapus beserta alasan dan bukti tidak digunakan.
5. Daftar file yang dipertahankan.
6. Status OpenAPI dan discrepancy dokumentasi.
7. Status autentikasi dan session.
8. Status integrasi Academy.
9. Status integrasi Library.
10. Status role dan route guards.
11. Daftar fitur yang sudah terhubung API.
12. Daftar fitur yang masih mock atau belum terhubung.
13. Risiko dan blocker UAT.
14. Rekomendasi urutan pekerjaan selanjutnya.

Buat matriks kesiapan:

| Area | Status | Bukti | Kendala |
|---|---|---|---|
| Login | PASS/FAIL/BLOCKED | | |
| Session | PASS/FAIL/BLOCKED | | |
| Student | PASS/FAIL/BLOCKED | | |
| Subject Teacher | PASS/FAIL/BLOCKED | | |
| Homeroom Teacher | PASS/FAIL/BLOCKED | | |
| Academic Admin | PASS/FAIL/BLOCKED | | |
| Library Staff | PASS/FAIL/BLOCKED | | |
| Teacher + Library Staff | PASS/FAIL/BLOCKED | | |
| Academy API | PASS/FAIL/BLOCKED | | |
| Library API | PASS/FAIL/BLOCKED | | |
| Role Guards | PASS/FAIL/BLOCKED | | |
| PDF | PASS/FAIL/BLOCKED | | |

Jangan memberi status PASS hanya karena file atau endpoint tersedia. PASS memerlukan bukti implementasi dan pengujian yang sesuai.

## H. VALIDASI AKHIR

Setelah perubahan dokumentasi dan cleanup:

1. Jalankan `npm.cmd run build`.
2. Jalankan `git diff --check`.
3. Periksa ulang `git status --short`.
4. Pastikan tidak ada file source yang terhapus tanpa alasan.
5. Pastikan import dan route tidak rusak.
6. Pastikan tidak ada secret atau kredensial yang masuk ke repository.
7. Laporkan hasil build secara jujur.

Jangan mengklaim browser UAT berhasil jika belum benar-benar dijalankan.

## I. FORMAT LAPORAN KE OWNER

Di akhir, laporkan:

- Perubahan yang benar-benar dilakukan.
- File yang dipindahkan.
- File yang dihapus.
- File yang dipertahankan.
- Hasil build.
- Hasil pemeriksaan Git.
- Discrepancy OpenAPI yang ditemukan.
- Status kesiapan UAT.
- Blocker yang membutuhkan dokumen atau akses tambahan dari Odoo.

Jangan mulai implementasi fitur baru atau refactor besar pada tahap ini.

Fokus tahap ini adalah dokumentasi yang benar, struktur proyek bersih, dan kesiapan integrasi yang dapat dipertanggungjawabkan.

# Blueprint Frontend Akademik — School Portal

> **Catatan lokasi dokumentasi (4 Desember 2026):** path OpenAPI, handoff, dan evidence historis yang disebut dalam audit ini menggambarkan lokasi saat blueprint dibuat. Lokasi terkini adalah `docs/api/academy/openapi.yaml` (canonical 2.4.0), `docs/api/academy/archive/openapi-staging-20261127.yaml`, `docs/api/academy/handoff/`, dan `docs/api/academy/evidence/`. Kandidat lain ada di `docs/api/candidates/`; gunakan README API untuk membedakan file aktif dari arsip.

**Status dokumen:** hasil audit dokumentasi dan source frontend lokal.  
**Batas audit:** tidak ada request HTTP ke backend/staging.  
**Sumber status runtime:** evidence tersanitasi, diperiksa 27 November 2026 untuk Academy `19.0.1.8.1` di staging port `8070`. Ini bukan pengujian ulang oleh audit ini.

> **Pembaruan 30 November 2026:** dokumen ini merekam snapshot audit 27 November. Bukti role/data terbaru, kondisi source frontend setelah pekerjaan berikutnya, serta status UAT Vue/browser dicatat di [`uat/frontend-readiness-audit.md`](uat/frontend-readiness-audit.md). Gunakan addendum itu untuk status terkini; tabel dan gap di bawah tidak otomatis diperbarui oleh evidence 30 November.

## 1. Ringkasan sistem

School Portal memakai Vue 3, Vite, Pinia, Vue Router, Axios, dan Tailwind CSS v4 di frontend; backend adalah Odoo 19 Community dengan custom JSON API dan sesi Odoo (`session_id`). Integrasi memakai Axios bersama dan same-origin/reverse proxy yang dikonfigurasi project. Frontend dan backend dikembangkan terpisah.

Source saat ini menyediakan autentikasi, daftar siswa, jadwal pribadi, dan sebagian Attendance. Banyak workflow Admin, Guru, Wali Kelas, penilaian, rapor, dan Finance belum memiliki halaman/service. Dashboard masih placeholder. Endpoint di OpenAPI atau status HTTP 200 tidak dengan sendirinya membuktikan seluruh fitur/UI selesai.

Status di blueprint ini:

- **SUPPORTED**: ada kontrak dan bukti HTTP staging relevan untuk method/role yang disebut. Ini membuktikan route dapat dipanggil, bukan data bisnis selalu tersedia atau alur UI selesai.
- **CONTRACT_ONLY**: terdaftar di OpenAPI/handoff, bukti staging belum cukup.
- **RUNTIME_UNVERIFIED**: pengujian runtime/role/data yang relevan belum ada.
- **NOT_SUPPORTED**: kontrak atau mekanisme tidak ditemukan.
- **CONFLICT**: kebutuhan, dokumentasi, evidence, atau integrasi frontend tidak sejalan.

Status dapat hanya berlaku untuk bagian endpoint/role tertentu, bukan seluruh fitur.

## 2. Sumber yang diperiksa

### Instruksi dan dokumentasi

- `AGENTS.md` dan `prompts/academy/academic-blueprint.md`
- `docs/api/README.md`, `docs/api/academy/README.md`
- `docs/api/academy/openapi.yaml` dan `openapi-staging-20261127.yaml`
- `academy-vue-phase1-handoff.md`, `academy-vue-finance-handoff.md`, `academy-vue-itemized-fees-integration.md`
- `academy-frontend-staging-handoff-20261127.md`, `academy-frontend-staging-http-evidence-20261127.json`, `academy-frontend-handoff-summary-20261127.md`, `README_HANDOFF_FRONTEND_20261127.md`
- Isi `docs/archive/handoffs/Academy_Frontend_Handoff_20261127.zip` dibaca tanpa diekstrak.

ZIP memuat lima file: OpenAPI, staging handoff, evidence JSON, summary, dan README. Empat dokumen selain OpenAPI byte-identik dengan salinan lokal. OpenAPI di ZIP byte-identik dengan `openapi-staging-20261127.yaml`, tetapi berbeda dari `openapi.yaml`. README paket menyatakan kandidat menormalisasi nama anchor dan struktur hasil parse identik; audit ini mencatat klaim provenance tersebut, tetapi tidak menjalankan parser YAML.

### Source frontend

- `src/api/client.js`, `src/services/auth.service.js`, `src/stores/auth.store.js`
- `src/router/index.js`, `src/modules/index.js`, `src/config/navigation.js`, `src/components/layout/AppSidebar.vue`
- `src/pages/Login.vue`, `src/pages/Dashboard.vue`
- `src/modules/students/` (routes, services, page, table)
- `src/modules/schedule/` (route, service, page)
- `src/modules/attendance/` (route, service, page)

Status Git awal menunjukkan banyak perubahan lokal/untracked termasuk source modul, layout/router/store, dokumentasi, dan ZIP. Semua dipertahankan. Hanya dokumen blueprint ini yang dibuat untuk pekerjaan ini.

## 3. Kebutuhan berdasarkan role

### Admin (`academic_admin`, `system_admin`)

Mengelola siswa/guru, kelas, jurusan, mata pelajaran, periode, enrollment, teaching/homeroom assignment, dan jadwal. Operasi akun sensitif tertentu hanya diizinkan untuk `system_admin`. Mengelola tugas, kebijakan penilaian, gradebook, dan rapor hanya sesuai role/endpoint yang dikontrak. Hak `academic_admin` tidak otomatis sama dengan `system_admin` atau Finance.

### Guru Mata Pelajaran (`subject_teacher`)

Melihat jadwal dan penugasan sendiri; mengelola tugas/submission/nilai sesuai assignment; membuka/mengelola sesi Attendance yang memang ditugaskan. Tidak otomatis memperoleh akses semua siswa, wali, rapor, Finance, atau seluruh kelas.

### Wali Kelas (`homeroom_teacher`)

Memantau siswa, Attendance, tugas, nilai dan rapor pada kelas serta masa penugasan efektif. Bukan otomatis berhak mengubah nilai mapel yang tidak diajarnya. Akses positif akun Wali belum dibuktikan di staging karena kredensial uji tidak tersedia.

### Siswa (`student`)

Melihat profil, jadwal, tugas, submission, nilai/rapor, Attendance, dan tagihan miliknya sesuai endpoint. Identitas diambil dari sesi; jangan mengirim `student_id` untuk memilih akun/data. Tidak mengelola Attendance kelas, nilai, tagihan, atau data siswa lain.

## 4. Matriks role dan hak akses

| Area | system_admin | academic_admin | subject_teacher | homeroom_teacher | student |
|---|---|---|---|---|---|
| Profil/sesi | Profil sendiri; administrasi akun tertentu | Profil sendiri | Profil sendiri | Profil sendiri | Profil sendiri |
| Master akademik | Admin sesuai kontrak | Admin sesuai kontrak | Baca terbatas jika diizinkan | Baca terbatas jika diizinkan | Data sendiri/opsi yang diizinkan |
| Teaching assignment | Kelola sesuai API | Kelola sesuai API | Baca penugasan sendiri | Baca sesuai scope | Tidak mengelola |
| Homeroom assignment | Kelola sesuai API | Kelola sesuai API | Baca terbatas | Penugasan sendiri | Tidak mengelola |
| Jadwal | Administrasi sesuai API | Administrasi sesuai API | Jadwal sendiri | Jadwal kelas binaan dengan assignment sah | Jadwal kelas sendiri dari sesi |
| Tugas/nilai | Admin sesuai API | Admin sesuai API | Assignment yang diajar | Monitoring terbatas | Milik sendiri |
| Attendance | Admin sesuai endpoint | Admin sesuai endpoint | Sesi/record yang ditugaskan | Rekap kelas efektif | Riwayat dan rekap pribadi |
| Rapor | Admin sesuai API | Admin sesuai API | Bukan akses otomatis | Baca kelas sesuai API | Rapor sendiri |
| Finance | Sesuai API | Sebagian Fees; SPP lama berbeda | Tidak otomatis | Hanya endpoint yang diizinkan | Tagihan/payment/receipt sendiri |

Ini batas UI, bukan pengganti otorisasi backend. Backend tetap harus menegakkan roles, record rules, dan kepemilikan.

## 5. Aturan bisnis dan keputusan yang belum dikonfirmasi

| Aturan/kebutuhan | Temuan kontrak/evidence | Status |
|---|---|---|
| Satu mapel dapat diajar beberapa guru | Model competency/assignment memuat relasi guru-mapel dan banyak record; constraint kardinalitas tak dibuktikan | Konfirmasi constraint backend |
| Satu guru hanya punya satu mapel | API competency memungkinkan record per guru-mapel; larangan banyak mapel tidak tampak | **CONFLICT / keputusan produk** |
| Satu guru mengajar beberapa kelas | Teaching assignment memuat guru/kelas/mapel/periode; batas kardinalitas tidak diuji | Konfirmasi constraint |
| Satu kelas punya banyak mapel | Relasi assignment/jadwal mendukung desain ini, tetapi constraint tidak diuji | Belum dibuktikan |
| Jadwal guru/siswa dari sumber yang sama | Handoff menyebut assignment/slot efektif yang sama | Prinsip terdokumentasi; data non-kosong siswa belum diuji |
| Admin menetapkan Wali | OpenAPI memiliki `/api/v1/academy/homeroom-assignments` | Contract-only; belum ada HTTP positif |
| Satu guru hanya boleh jadi Wali satu kelas/periode | Tidak ada aturan tegas/evidence khusus | Jangan diasumsikan |
| Teacher hanya mengelola kelas assignment | Scope OpenAPI memakai `assigned`; sebagian GET V2 teruji | Perlu uji hak positif/negatif per endpoint |
| Student hanya melihat data sendiri | Endpoint self dan staging student GET tersedia untuk beberapa route | Didukung hanya untuk endpoint/role yang diuji |
| Password awal siswa=NISN | OpenAPI: login NISN 10 digit; password random via credential slip satu kali | **CONFLICT** |
| Password awal guru=NIP | OpenAPI: login NIP 18 digit atau NUPTK 16 digit; password random via slip | **CONFLICT** |
| NISN/NIP unik | Disebut pada deskripsi provisioning | Kontrak saja, belum diuji runtime |
| Password di-hash backend | Odoo memproses akun; detail algoritme/hash tidak terdapat di evidence | Konfirmasi keamanan backend; jangan kirim/simpan plaintext di Vue |

## 6. Alur kerja akademik

### Provisioning dan autentikasi

1. Admin membuat biodata siswa/guru dengan field schema yang diizinkan.
2. `POST /api/v1/academy/students` dideskripsikan membuat biodata dan akun aktif atomik; NISN menjadi login. Password acak diberikan terpisah melalui credential slip, sekali tampil untuk `system_admin`.
3. `POST /api/v1/academy/teachers` dideskripsikan membuat biodata dan akun aktif; login NIP atau NUPTK bila NIP kosong. Password acak melalui slip.
4. `/api/v1/accounts/provision` adalah alur untuk identitas lama tanpa akun; akun yang sudah tertaut dilewati. Jangan jalankan dua alur tanpa keputusan canonical.
5. Login diikuti verifikasi sesi lewat `/api/v1/auth/me`; role aktif berasal dari profil backend.
6. Staging handoff login melalui `/web/session/authenticate` JSON-RPC lalu `/api/v1/auth/me`. Ini tidak membuktikan `/api/v1/auth/login`, login NISN lewat endpoint itu, atau login guru/NIP.

### Master data, assignment, dan jadwal

Siapkan periode, kelas/mapel, identitas dan enrollment; tetapkan competency/teaching assignment dan homeroom assignment yang efektif; kemudian kelola slot. Teacher/student memakai sumber jadwal yang sama dari sesi dan assignment efektif. Wali memakai view khusus dan `class_id` yang tervalidasi. Refresh state saat enrollment, assignment, wali, slot, atau periode berubah; jangan tampilkan cache lama lintas role.

### Tugas, penilaian, rapor

Teacher membuat/publish tugas pada assignment berhak; student membaca dan mengirim submission; teacher menilai dan memberi feedback; gradebook mengikuti assessment policy; report card menjalani finalize/publish/revision. Wali hanya memantau scope kelas efektif. Ini alur dependensi, bukan bukti seluruh workflow runtime. Operasi bisnis mutasi tersebut tidak diuji pada staging handoff.

### Attendance dan Finance

- Student memakai `/attendance/my` dan `/attendance/my/recap`. Student tidak boleh mengakses daftar sesi kelas. Wali recap terpisah.
- Recap mewajibkan `semester_id`. API `/api/v1/academy/semesters` mencantumkan role student, tetapi GET semester tidak ada dalam evidence staging; source frontend juga belum memiliki service/picker semester. Jangan membuat pilihan palsu atau ID tetap.
- Fees itemized dan SPP historis adalah kontrak/ledger terpisah. Jangan gabungkan saldo atau menganggap infak sebagai tunggakan.

## 7. Alur pembuatan akun dan autentikasi

| Endpoint | Method/role | Request dan response kontrak | Evidence |
|---|---|---|---|
| `/api/v1/auth/login` | POST; OpenAPI tidak menyatakan role pembatas | `{login,password}`; sukses `{success:true,data:User}`, Odoo menetapkan session cookie | Belum diuji langsung |
| `/api/v1/auth/me` | GET; sesi aktif | User: `id`, `login`, `name`, `roles`, `permissions`, relasi nullable `student_id`/`teacher_id` | 200 untuk admin, teacher, student uji |
| `/api/v1/academy/students` | POST; academic/system admin | `CreateStudentRequest`; 201 Student; deskripsi menyebut akun aktif atomik | Tidak diuji |
| `/api/v1/academy/teachers` | POST; academic/system admin | `CreateTeacherRequest`; 201 Teacher; deskripsi menyebut akun aktif atomik | Tidak diuji |
| `/api/v1/accounts/provision` | POST; system_admin | `user_type`, `record_ids`, optional roles/send_activation; hasil accounts/errors tanpa password | Tidak diuji |
| `/api/v1/accounts/{id}/credential-slip` | GET; system_admin | Status slip tanpa password | Tidak diuji |
| `/api/v1/accounts/{id}/credential-slip/claim` | POST; system_admin | Password sementara sekali tampil; audit; masa berlaku 24 jam | Tidak diuji |
| `/api/v1/accounts/{id}/credential-slip/reissue` | POST; system_admin | Mengganti password dan slip lama | Tidak diuji |

### Gap login yang perlu diselesaikan

- `Login.vue` meminta **NIS**, store memanggil `loginStudent(nis, password)`, dan service mengirim nilai itu sebagai `login`. Deskripsi OpenAPI menyatakan **NISN tepat 10 digit**, bukan NIS.
- Tidak ada alur login guru terpisah di frontend. Tidak ada bukti runtime `/api/v1/auth/login`; staging menguji JSON-RPC Odoo.
- Password NISN/NIP sebagai password awal bertentangan dengan password acak dan credential slip pada OpenAPI.
- Jangan mengubah login, membuat akun, atau menampilkan credential sebelum backend/pemilik produk menyelesaikan konflik dan memberikan bukti runtime.

## 8. Audit dukungan API backend

| Fitur | Endpoint/method dan role kontrak | Request/response ringkas | Status evidence |
|---|---|---|---|
| Auth/profile | `POST /api/v1/auth/login`; `GET /api/v1/auth/me` | Login login/password; profile User/session | `/me` 200 admin/guru/siswa. Login hanya JSON-RPC yang diuji. **CONFLICT/RUNTIME_UNVERIFIED** untuk custom login |
| Student account | `POST /api/v1/academy/students` (academic/system admin), `/api/v1/accounts/provision` (system admin), credential-slip GET/POST | Biodata/create atomik; provisioning existing `record_ids`; slip password sekali | Tidak ada request staging. **CONTRACT_ONLY** |
| Teacher account | `POST /api/v1/academy/teachers` (academic/system admin), account provision/credential slip system admin | Biodata NIP/NUPTK; akun aktif; password slip | Tidak ada request staging. **CONTRACT_ONLY**, login NIP belum diuji |
| Siswa | `/api/v1/academy/students` GET/POST, `/{id}` GET/PATCH; student self, teacher/wali assigned, admin; create admin | GET `page/per_page/search`, `{success,data,meta}`; create schema biodata | Tidak ada evidence CRUD. **CONTRACT_ONLY** |
| Guru | `/api/v1/academy/teachers` GET/POST, `/{id}` GET/PATCH; writes admin | List pagination/search; create nama, NIP/NUPTK, active | Tidak ada evidence. **CONTRACT_ONLY** |
| Kelas/jurusan/mapel/periode | `/departments`, `/classes`, `/subjects`, `/academic-years`, `/semesters` GET/POST/detail/PATCH; read role bervariasi, writes admin | Umumnya page/per_page/search; `{success,data,meta}` | Tidak ada evidence untuk master v1. **CONTRACT_ONLY**; semester read student belum runtime-proven |
| Teaching assignment | V1 `/teaching-assignments`; V2 `/teacher-competencies`, `/teaching-assignments`; GET/detail, create/update sesuai role | Guru/mapel/kelas/periode/tanggal efektif dan pagination | V2 GET admin 200 total 18, teacher 200 kosong; V2 competency admin 200 total 3. **SUPPORTED untuk GET teruji**, writes contract-only |
| Homeroom assignment | `/api/v1/academy/homeroom-assignments` GET/POST/detail/PATCH; admin write, teacher read | Relasi wali-kelas/periode sesuai schema | Tidak ada HTTP positif. **CONTRACT_ONLY/RUNTIME_UNVERIFIED** |
| Jadwal admin | V1 slots/exceptions; V2 rooms/competencies/assignments/slots, admin writes | Slot mengandung teacher/class/subject, semester, hari, waktu, ruang, masa berlaku | V2 rooms 200 total 3, competency 3, assignment 18, slots 7; V1 slots 7 oleh admin. Mutasi belum diuji. **SUPPORTED GET admin** |
| Jadwal pribadi | V1 dan V2 `my-schedule` GET; student/teacher/wali sesuai view | scope/date; identitas sesi; homeroom perlu view dan class_id | V1 week student/teacher 200 kosong; V1 semester 422 pada fixture draft. V2 yang dipakai frontend tidak dibuktikan. **CONFLICT versi integrasi** |
| Tugas | V1 `/assignments`; V2 `/learning-assignments`, detail, publish; per role operation | page/per_page; create teaching_assignment/title/due_at dan opsi semester/component/description | V2 GET admin 200 total 29, teacher/student 200 kosong, admin detail 200. POST/publish belum diuji. OpenAPI menyebut clone-only/not-staging, evidence mencatat staging GET 200: **CONFLICT** |
| Submission | V1 submit/my-submission/submissions; V2 my-submission GET/PUT, submissions GET, revisions POST | Assignment/submission sesuai schema; student self; teacher assignment yang sah | GET submissions pada fixture admin 200 total 2. Submission student dan mutasi belum dibuktikan. **Sebagian GET supported** |
| Nilai/gradebook | V1 `/grades`; V2 `/gradebooks`, detail/components, submission grade | Score, feedback, policy, komponen; role sesuai assignment/admin/student | V2 list admin 200 total 2, teacher 200 kosong. Mutasi belum diuji. **SUPPORTED untuk GET itu saja** |
| E-Rapor | V1 report-cards/detail/publish; V2 list/detail/finalize/publish/revisions | page/per_page dan report schema; student sendiri, homeroom, admin | V2 list admin 200 total 5, student 200 kosong. Detail/mutasi belum teruji. **SUPPORTED list GET saja** |
| Attendance | `/attendance/my` GET student; `/my/recap` GET student `semester_id`; sessions/detail/records; homeroom recap | My list: date/page/per_page; recap: semester_id; response record/count sesuai schema | Student my 200 kosong, recap 200 fixture; student sessions 403, teacher my/wali recap 403, admin sessions/detail/recap 200. Mutasi tidak diuji. **SUPPORTED GET yang disebut** |
| School Fees itemized | `/fees/items`, bills/detail, payments, receipts GET; create/open/payment/reverse POST; Finance/admin/student sesuai route | page/per_page; bills/lines/payment/status; student dari sesi | Admin GET items 4, bills 2, detail/payment 200; student bills 200 kosong; teacher bills 403; finance positive belum teruji. Mutasi belum diuji. **SUPPORTED GET tertentu** |
| SPP lama | `/api/v1/academy/spp/*` dan alias `/api/v1/finance/spp/*`; student, finance, homeroom per operation | Bills/payment/receipt/policies/homeroom recap | Student bills kedua namespace 200 kosong; academic_admin bills 403. Finance/wali positif belum terbukti. **SUPPORTED hanya student bills GET** |
| Dashboard | Tidak ditemukan API ringkasan khusus teruji | Perlu kontrak atau komposisi terencana dari API yang siap | Page hanya placeholder. **NOT IMPLEMENTED** |

Evidence summary menyebut 35 GET 200, 6 GET 403, 3 GET 422, 12 entri belum diuji, dan 4 POST login JSON-RPC 200. Evidence JSON memiliki 39 entri HTTP 200 karena total itu mencakup 35 GET serta 4 POST login. Browser UI tidak diuji. 12 entri tidak teruji mencakup tujuh metode bisnis mutasi.

## 9. Audit implementasi frontend saat ini

| Bagian | Status | Temuan |
|---|---|---|
| Axios/authentication | Sudah ada; login perlu revisi/verifikasi | `client.js` memakai `VITE_API_BASE_URL || '/odoo-api'` dan `withCredentials`. Auth store membaca `/api/v1/auth/me`, role, dan `hasRole`. Login meminta NIS vs OpenAPI NISN; endpoint login custom belum staging-tested. |
| Router/role | Sebagian | Guard menggunakan `requiresAuth`/`allowedRoles`. Students route mengizinkan beberapa role; Schedule student/teacher/wali; Attendance student. Menu bukan security boundary. |
| Students | Sebagian | Page/table/service GET list dengan search/pagination. Belum create/edit dan endpoint belum evidence-tested. Response handling `data || []`/meta permissive dapat menyamarkan payload malformed sebagai kosong. |
| Schedule | Sebagian, integrasi runtime belum terverifikasi | Page/service memakai `/api/v2/academy/my-schedule`; tabs today/week/semester, sorting/grouping, loading/error/empty/retry/stale guard ada. Evidence hanya membuktikan V1 jadwal pribadi, bukan V2. Homeroom UI belum mengumpulkan `view=homeroom&class_id`. |
| Attendance | Sebagian | Route/page/service tersedia. Riwayat pribadi/pagination ada; helper recap dan schema validator ada, tetapi halaman belum punya pilihan semester dan tidak memanggil recap. Data list/recap student pernah 200 staging; browser belum diuji. |
| Teachers/classes/subjects/assignments/homeroom | Belum dibuat | Tidak ditemukan halaman/service fitur. `reference.service.js` hanya departments/classes/academic-years helper. |
| Grades/report cards | Belum dibuat | Tidak ada halaman/service. Dashboard shortcut masih statis. |
| Finance | Belum dibuat | Dokumen ada, source feature page/service tidak ditemukan. |
| Dashboard | Placeholder | Menampilkan data akun/tanggal tetapi metrik/shortcut akademik belum mengambil API. |

## 10. Rekomendasi struktur modul

Pertahankan struktur feature-based yang ada; jangan membuat duplikasi `modules/auth` hanya untuk memindahkan autentikasi bersama dari services/store/pages.

| Modul | Tujuan/role dan halaman | Endpoint | Status/dependensi |
|---|---|---|---|
| `students` (ada) | Admin kelola; student/teacher/wali lihat scope; list/detail/create/edit | `/academy/students`, `/{id}`, account provision/slip | List ada, runtime belum; bergantung provisioning/enrollment |
| `teachers` | Admin CRUD; guru profil sendiri | `/academy/teachers`, `/{id}` | Belum ada; credential/NIP perlu keputusan |
| `classes` | Master rombel dan enrollment | `/classes`, `/class-enrollments` | Belum ada; bergantung periode/siswa |
| `subjects` | Master mapel/departemen dan competency | `/subjects`, `/departments`, v2 `/teacher-competencies` | Belum ada; cardinality teacher-mapel perlu keputusan |
| `academic-periods` | Tahun ajaran/semester, opsi semester aktif | `/academic-years`, `/semesters` | Academic year helper ada; semester source belum ada, GET student belum dibuktikan |
| `teaching-assignments` | Pengaturan competency dan penugasan guru-kelas-mapel | V1/V2 teaching assignments dan competencies | Belum ada; perlu master, periode, aturan constraint |
| `homeroom` | Penunjukan wali dan pemantauan kelas efektif | `/homeroom-assignments`, homeroom recap endpoints | Belum ada; positive Wali runtime belum tersedia |
| `schedule` (ada) | Jadwal student/teacher/wali; admin slot/room | V1/V2 my-schedule, slots, exceptions, rooms | Personal page ada; V2 runtime belum dibuktikan, UI admin belum ada |
| `assignments` | Teacher create/update/publish; student browse | V1 assignments; V2 learning-assignments | Belum ada; GET V2 diuji, write belum |
| `submissions` | Student submit/revise; teacher review | V1 submit/my-submission/submissions; V2 submission routes | Belum ada; role flows/write belum diuji |
| `grades` | Kebijakan, gradebook, score/feedback | V1 grades; V2 policies/gradebooks/components/grade | Belum ada; GET sebagian teruji |
| `report-cards` | Workflow E-Rapor dan baca siswa/wali | V1/V2 report-cards dan workflow | Belum ada; list GET diuji, detail/write belum |
| `attendance` (ada) | Student history/recap; kelak teacher/wali hanya jika scope diizinkan | `/attendance/my`, `/my/recap`, session/records/homeroom routes | History ada; recap menunggu semester source; role UI lain belum dibuat |
| `finance` | Tagihan siswa, pengelolaan Finance/admin, monitor wali jika diizinkan | `/fees/*`, historical `/spp/*` | Belum ada; finance positive role dan writes belum diuji; ledger tetap terpisah |

Jangan memaksakan DELETE pada data historis; gunakan active state, revisi, masa efektif, atau penutupan periode hanya jika kontrak mendukungnya.

## 11. Daftar endpoint yang diperlukan

Daftar ini adalah indeks, bukan izin integrasi. Baca ulang OpenAPI aktif, role, parameter, schema, dan evidence sebelum coding.

### Identitas dan master

- Auth: `POST /api/v1/auth/login`, `POST /logout`, `GET /me`, `POST /change-password`.
- Accounts: `GET /api/v1/accounts`; `POST /api/v1/accounts/provision`, credential-slip status/claim/reissue, deactivate, roles (hak admin tertentu; belum dibuktikan staging).
- Identitas: `/api/v1/academy/students`, `/students/{id}`, `/teachers`, `/teachers/{id}`.
- Master: `/departments`, `/classes`, `/subjects`, `/academic-years`, `/semesters`, `/class-enrollments` dan detail masing-masing.
- Assignments: `/teaching-assignments`, `/homeroom-assignments` dan detail.

### Jadwal dan pembelajaran

- V1: `/api/v1/academy/schedule-slots`, `/schedule-exceptions`, `/my-schedule`.
- V2: `/api/v2/academy/my-schedule`, `/rooms`, `/teacher-competencies`, `/teaching-assignments`, `/schedule-slots` dan detail.
- V1 tasks/grades/report: `/api/v1/academy/assignments`, `/grades`, `/report-cards`; submit, my-submission, submissions mengikuti path assignment.
- V2: `/learning-assignments`, detail, publish, my-submission, submissions, submission revisions, grade, assessment-policies, gradebooks, components, report-cards, finalize, publish, revisions.

### Attendance dan Finance

- Attendance V1: `/api/v1/academy/attendance/sessions`, detail, records, `/attendance/my`, `/attendance/my/recap`, `/attendance/homeroom/recap`.
- Itemized Fees: `/api/v1/academy/fees/items`, bills/list/detail/open, payments/list/reverse, receipts.
- SPP historis: `/api/v1/academy/spp/*` serta alias `/api/v1/finance/spp/*`; jangan migrasi/campur ledger tanpa persetujuan.

## 12. Gap dan konflik backend/dokumentasi

1. **NIS vs NISN:** UI login meminta NIS; kebutuhan dan deskripsi OpenAPI menyebut NISN 10 digit. Perlu keputusan dan test `/api/v1/auth/login`.
2. **Guru/NIP:** login guru belum ada di UI/evidence. Kontrak create membolehkan NUPTK fallback; kebutuhan menyebut NIP.
3. **Password awal:** kebutuhan NISN/NIP sebagai password berbeda dari kontrak password acak via one-time credential slip.
4. **Provisioning:** endpoint create student/teacher disebut atomic dan langsung membuat akun; `/accounts/provision` ditujukan ke identitas lama. Tetapkan satu alur canonical dan jamin idempotensi.
5. **Hash password:** aman harus ditangani Odoo/backend; algoritme dan audit tidak dibuktikan evidence.
6. **Phase 2 OpenAPI vs staging:** deskripsi v2 menyatakan clone-only/belum staging, tetapi evidence mencatat GET tugas, gradebook, rapor staging 200. Operasi mutasi belum diuji.
7. **Warning usang:** metadata OpenAPI menyebut 20 operasi design belum ada; handoff README menyebut 0 operasi berstatus `design` dan sebagian GET Phase 2 live. Perlu sinkronisasi canonical.
8. **Hash OpenAPI:** evidence mencatat SHA-256 `bfc9be3a34f19ebde73b5b8a0da69f65d80b88f29f1a2bb63cf14ae1183b63d8`. File lokal `openapi.yaml` hash `f74c844b1b62ac194999c0b5ef0c9337b1e244674e26e49f3f0f42a8eded9063`; kandidat `openapi-staging-20261127.yaml` dan OpenAPI di ZIP hash `f3c4262bc81303fb5de2a206580ef8719b522c59eb0a04b0d2b15758206575c8`. Tidak ada yang sama dengan hash evidence. Paket mengatakan kandidat dinormalisasi; maintainer harus mengonfirmasi sumber canonical sebelum mengganti kontrak.
9. **V1/V2 schedule:** staging membuktikan my-schedule V1 week 200 kosong, semester 422 pada fixture draft. Frontend memakai V2; V2 belum dibuktikan di evidence.
10. **Semester Attendance:** recap student 200 pada fixture `semester_id`; GET semesters belum dites, dan frontend belum menyediakan service/picker.
11. **Empty vs bug:** banyak 200 siswa/guru berisi `data: []`; itu hasil valid dan bukan bukti data non-kosong atau frontend rusak.
12. **Coverage role:** finance_staff tidak aktif; akun Wali dan siswa demo terjadwal tak punya kredensial. Uji admin bukan bukti akses Wali/Finance/student positif.
13. **403/422:** 403 adalah penolakan role untuk kombinasi yang diuji. 422 semester jadwal berasal dari fixture draft; bukan bukti semua semester/query salah.
14. **Student route:** halaman berlabel “Manajemen Siswa” juga memberi akses student; pastikan UI student membatasi konteks ke profil sendiri dan tidak menampilkan aksi admin.

## 13. Risiko teknis

- Salah menentukan NIS/NISN atau credential awal dapat mengunci pengguna atau melanggar kebijakan keamanan.
- Account create/provision/claim adalah mutasi sensitif: CSRF, audit, idempotensi, penyamaran log, penyimpanan sekali tampil, dan tes berizin wajib.
- Session bergantung origin/proxy/`withCredentials`; jangan menaruh Basic Auth tunnel atau rahasia di browser.
- Menu/route role di Vue tidak menggantikan security backend; perlu tes 403 dan akses per role.
- V1/V2 response dapat berbeda. Jangan memakai mapping seragam tanpa melihat schema yang benar.
- Array kosong harus dibedakan dari error; payload malformed tidak boleh disulap menjadi empty. Beberapa frontend saat ini menangani response secara permisif.
- Perubahan semester, kelas, assignment, role, atau sesi memerlukan pencegahan stale response/cache lintas scope.
- Cardinality teacher-subject-class-Wali belum lengkap; jangan menyelesaikan aturan bisnis hanya di frontend.
- Evidence adalah snapshot tersanitasi, bukan browser test atau mutasi staging. Verifikasi deployment lagi sesuai izin saat integrasi.
- Nilai, Attendance, report card, dan Finance adalah data pribadi; tampilkan hanya field kontrak dan scope role.

## 14. Roadmap implementasi berdasarkan dependensi

| Prioritas | Pekerjaan | Gate/dependensi |
|---|---|---|
| 0 — keputusan kontrak | Konfirmasi OpenAPI canonical/hash, NIS vs NISN, login guru, password vs slip, provisioning, cardinality, role | Backend/product; jangan ubah auth atau jalankan provisioning sebelum jelas |
| 1 — verifikasi dasar | Uji `/auth/login`, `/me` per role, create/claim bila berizin, serta master/periode GET untuk role terkait | Akun resmi dan environment khusus; saat ini hanya JSON-RPC + `/me` teruji |
| 2 — master/identitas | Student/teacher list/detail/create/edit, kelas, mapel, periode, enrollment | Keputusan account flow; uji unique, atomic, scope |
| 3 — assignment | Competency/teaching/homeroom assignment | Master data dan constraint kardinalitas; test role/period efektif |
| 4 — schedule | Pastikan V2 yang dipakai FE aktif; student/teacher/homeroom views dan admin slots | Enrollment/assignment, akun siswa berjadwal dan wali untuk bukti positif |
| 5 — Attendance | Buka recap setelah semester source sah; selanjutnya workflow guru/Wali hanya jika disetujui | GET semester student, uji student list/recap; mutasi dengan test plan izin |
| 6 — tugas/submission | Teacher author/publish; student submit/revise; teacher review | V2 GET telah sebagian teruji, semua write/role perlu staging test |
| 7 — nilai dan E-Rapor | Assessment policy, gradebook, feedback, finalize/publish/revision | Submission stabil; backend mengonfirmasi status/formula/scope |
| 8 — monitoring wali | Attendance/tugas/nilai/rapor kelas efektif | Akun Wali dan tes akses setelah masa assignment berakhir/pindah |
| 9 — dashboard/Finance | Dashboard dari API siap; Fees workflows; SPP historis terpisah | Finance staff aktif, hak per role, definisi ledger dan produk jelas |

## 15. Pertanyaan untuk backend/pembimbing

1. OpenAPI mana yang canonical? Mengapa SHA evidence tidak sama dengan file lokal, dan apakah candidate normalisasi boleh menjadi canonical?
2. Login siswa memakai NIS atau NISN, dan apakah `/api/v1/auth/login` sudah live?
3. Apakah guru login memakai NIP atau NUPTK? Apakah endpoint login yang sama berlaku?
4. Password awal harus sama dengan identifier atau random via credential slip? Siapa boleh claim/reissue, dan bagaimana penyampaian aman?
5. Untuk akun baru, apakah create student/teacher langsung membuat account; kapan `/accounts/provision` dipakai? Bagaimana jaminan atomik/idempotent?
6. Apa jaminan backend tentang uniqueness NISN/NIP/NUPTK, rollback atomik, hashing, rate limit, audit, dan password tidak tercatat?
7. Bolehkah guru memiliki banyak mapel competency dan menjadi wali lebih dari satu kelas per periode? Apa constraint assignment?
8. Apakah GET semester untuk siswa sudah live? Bagaimana memilih semester aktif yang sah dan mengaitkannya ke enrollment?
9. Apakah `/api/v2/academy/my-schedule` telah deployed? Dapatkah tersedia fixture siswa dengan jadwal dan sesi Wali yang aman untuk pengujian?
10. Apa status mutakhir GET Phase 2 dibanding deskripsi clone-only? Kapan operasi mutasi boleh dites pada staging/clone berizin?
11. Apa schema/status/role final untuk tugas V1 vs V2, submission, gradebook, report card, serta homeroom monitoring?
12. Kapan akun uji Wali, finance_staff, dan student demo berjadwal tersedia melalui saluran aman?
13. Apakah dashboard punya endpoint ringkasan resmi atau akan menggabungkan API? Data apa yang boleh ditampilkan per role?
14. Kapan Fees itemized menggantikan/mendampingi SPP historis? Apa aturan rekonsiliasi dan penghentian alias?

## 16. Kesimpulan

Fondasi frontend sudah ada untuk sesi autentikasi, daftar siswa, jadwal pribadi, dan sebagian riwayat Attendance. Evidence staging mendukung sejumlah GET Attendance, Phase 2, administrasi jadwal, Fees, SPP historis, dan `/api/v1/auth/me` untuk akun uji yang disebut. Login custom, provisioning, master data umum, mutasi bisnis, akses positif Wali/finance, jadwal V2 yang digunakan frontend, dan sebagian besar UI workflow belum terverifikasi.

Sebelum memperluas implementasi, tetapkan kontrak identitas/password dan file OpenAPI canonical; uji endpoint serta role yang benar-benar dipakai frontend; sediakan akun/fixture staging yang sesuai. Backend tetap menjadi sumber kebenaran. Jangan memakai data dummy atau mengklaim integrasi penuh berdasarkan build maupun HTTP 200 saja.


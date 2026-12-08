# Handoff frontend School Academy V2 — staging 8070

**Diperiksa:** 27 November 2026 14:17:02 UTC. **Database target:** `smk_academy_staging`. **Versi terpasang:** `19.0.1.8.1`. **Base URL HTTP lokal yang diuji:** `http://127.0.0.1:8070`. URL publik memakai ngrok proyek dan Basic Auth; hostname tidak diperlukan untuk integrasi kode.

Dokumen ini memuat respons HTTP aktual dari sesi akun uji yang disetujui. `LIVE_HTTP_VERIFIED` berarti route dipanggil dan statusnya tercatat; HTTP 403/422 tetap berarti panggilan nyata, bukan fitur berhasil. `REGISTERED_NOT_HTTP_VERIFIED` berarti route ada di source tetapi tidak dipanggil karena kredensial role tidak tersedia atau karena metode mutasi dilarang pada tugas ini. Cuplikan body mempertahankan bentuk JSON, status dan hitungan aman; nilai pribadi, ID dalam body, tanggal individu, dan nominal disamarkan. Path dengan ID contoh adalah ID fixture staging, bukan kontrak ID tetap.

## Ringkasan enam pertanyaan frontend

1. **Attendance:** sesi dan detail dapat dibaca admin akademik serta guru uji (200). Siswa hanya bisa membaca `/attendance/my` dan rekap pribadi (200); daftar sesi untuk siswa 403. Rekap Wali tersedia pada route; admin 200, guru biasa 403, akun Wali belum dapat login untuk bukti HTTP positif. Route buka sesi dan koreksi records terdaftar, tetapi mutasi tidak diuji. Fitur ini terpasang pada Academy V2; fixture staging memuat 6 sesi dan 11 record.
2. **Fase 2:** tugas, submission, gradebook, dan E-Rapor dibaca dari `/api/v2/academy/...`. Admin memperoleh tugas 29, submission pada tugas contoh 2, gradebook 2, rapor 5. Guru membaca tugas/gradebook 200. Siswa uji memperoleh tugas/rapor 200 tetapi `data=[]`, sehingga isi siswa demo belum terbukti lewat login siswa tersebut. Mutasi publish/submission/penilaian tidak dicoba.
3. **Jadwal:** `/api/v2/academy/rooms`, `teacher-competencies`, `teaching-assignments`, `schedule-slots` menjawab 200 untuk admin akademik. `/api/v1/academy/schedule-slots` juga hidup; guru dapat membaca penugasan dan jadwal pribadi mingguan. `scope=semester` menghasilkan 422 karena semester fixture masih `draft`; frontend dapat memakai `scope=week&date=YYYY-MM-DD` dan menangani 422.
4. **finance_staff:** akun uji ID 2348 memiliki role ini tetapi tidak aktif. Dua akun lain yang memegang grup Finance adalah akun owner terlindungi dan tidak boleh dipakai. Maka akses HTTP khusus `finance_staff` **BELUM TERVERIFIKASI (auth blocker)**. Admin akademik bisa membaca Fees items (4), bills (2), dan payment pada bill contoh (1). Guru mendapat 403 untuk bills.
5. **Siswa dengan jadwal aktif:** dua akun siswa Vue yang kredensial uji tersedia (ID 2190/2191) tidak mempunyai enrollment atau slot aktif. GET jadwal mingguan 200 dengan `data=[]`; semester 422. Empat siswa demo resmi memiliki user aktif ID 2574–2577 dan enrollment kelas 1337/1338; kelas tersebut memiliki 2/1 slot terkait. Kredensial sesi mereka tidak tersedia, jadi jadwal siswa dengan data aktif **BELUM TERVERIFIKASI lewat HTTP (auth blocker)**. Relasi ORM diperiksa read-only; jangan menganggap jadwal di UI siswa sudah terbukti.
6. **SPP historis vs School Fees:** alias `/api/v1/academy/spp/bills` dan `/api/v1/finance/spp/bills` masih hidup: siswa uji mendapat HTTP 200 `data=[]`, admin akademik HTTP 403 karena bukan pengelola SPP lama. Gunakan `/api/v1/academy/fees/items`, `/fees/bills`, `/fees/payments` untuk UI biaya sekolah baru berbasis item. Jangan menggabungkan angka historis SPP dengan Fees tanpa aturan rekonsiliasi produk; alias lama tetap untuk kompatibilitas.

## Matriks endpoint dan respons aktual

### 1. Attendance

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v1/academy/attendance/sessions` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=6; cuplikan data disanitasi |
| GET | `/api/v1/academy/attendance/sessions/4` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | Objek data disanitasi. |
| GET | `/api/v1/academy/attendance/homeroom/recap?class_id=1337&semester_id=605` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | Objek data disanitasi. |
| GET | `/api/v1/academy/attendance/sessions` | `teacher_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/academy/attendance/my` | `teacher_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/attendance/homeroom/recap?class_id=1337&semester_id=605` | `teacher_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/attendance/sessions` | `student_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/attendance/my` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/academy/attendance/my/recap?semester_id=605` | `student_test` | LIVE_HTTP_VERIFIED | 200 | Objek data disanitasi. |
| GET | `/api/v1/academy/attendance/homeroom/recap?class_id=1337&semester_id=605` | `wali_kelas_test` | REGISTERED_NOT_HTTP_VERIFIED | — | auth blocker: kredensial akun Wali Kelas demo aktif tidak tersedia |
| POST | `/api/v1/academy/attendance/sessions` | `teacher_or_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |
| PUT | `/api/v1/academy/attendance/sessions/{session_id}/records` | `assigned_teacher_or_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |

**Response aktual:** `GET /api/v1/academy/attendance/sessions`, role `academic_admin_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [
    {
      "id": "***REDACTED***",
      "slot_id": "***REDACTED***",
      "date": "***REDACTED***",
      "teacher_id": "***REDACTED***",
      "original_teacher_id": "***REDACTED***",
      "exception_id": null,
      "opened_by_id": "***REDACTED***",
      "is_substitute": "***REDACTED***",
      "class_id": "***REDACTED***",
      "subject_id": "***REDACTED***",
      "semester_id": "***REDACTED***",
      "state": "open"
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 6
  }
}
```

### 2. Fase 2: tugas, submission, gradebook, E-Rapor

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v2/academy/learning-assignments` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=29; cuplikan data disanitasi |
| GET | `/api/v2/academy/learning-assignments/888` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | Objek data disanitasi. |
| GET | `/api/v2/academy/learning-assignments/888/submissions` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=2; cuplikan data disanitasi |
| GET | `/api/v2/academy/gradebooks` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=2; cuplikan data disanitasi |
| GET | `/api/v2/academy/report-cards` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=5; cuplikan data disanitasi |
| GET | `/api/v2/academy/learning-assignments` | `teacher_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v2/academy/gradebooks` | `teacher_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v2/academy/learning-assignments` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v2/academy/report-cards` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| POST | `/api/v2/academy/learning-assignments` | `teacher_or_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |
| POST | `/api/v2/academy/learning-assignments/{assignment_id}/my-submission` | `student` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |

**Response aktual:** `GET /api/v2/academy/learning-assignments`, role `academic_admin_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [
    {
      "id": "***REDACTED***",
      "teaching_assignment_id": "***REDACTED***",
      "class_id": "***REDACTED***",
      "subject_id": "***REDACTED***",
      "semester_id": "***REDACTED***",
      "title": "***REDACTED***",
      "state": "published",
      "due_at": "***REDACTED***",
      "published_at": null
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 29
  }
}
```

### 3. Administrasi jadwal

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v2/academy/rooms` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=3; cuplikan data disanitasi |
| GET | `/api/v2/academy/teacher-competencies` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=3; cuplikan data disanitasi |
| GET | `/api/v2/academy/teaching-assignments` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=18; cuplikan data disanitasi |
| GET | `/api/v2/academy/schedule-slots` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=7; cuplikan data disanitasi |
| GET | `/api/v1/academy/schedule-slots` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=7; cuplikan data disanitasi |
| GET | `/api/v1/academy/my-schedule?scope=semester` | `teacher_test` | LIVE_HTTP_VERIFIED | 422 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/my-schedule?scope=week&date=2026-11-23` | `teacher_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v2/academy/teaching-assignments` | `teacher_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| POST | `/api/v1/academy/schedule-slots` | `academic_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |
| PATCH | `/api/v1/academy/schedule-slots/{slot_id}` | `academic_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |

**Response aktual:** `GET /api/v2/academy/rooms`, role `academic_admin_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [
    {
      "id": "***REDACTED***",
      "code": "***REDACTED***",
      "name": "***REDACTED***",
      "active": "***REDACTED***"
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 3,
    "total_pages": 1
  }
}
```

### 4. School Fees dan finance_staff

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v1/academy/fees/items` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=4; cuplikan data disanitasi |
| GET | `/api/v1/academy/fees/bills` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=2; cuplikan data disanitasi |
| GET | `/api/v1/academy/fees/bills/2` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | Objek data disanitasi. |
| GET | `/api/v1/academy/fees/payments?bill_id=2` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=1; cuplikan data disanitasi |
| GET | `/api/v1/academy/fees/bills` | `teacher_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/fees/bills` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/academy/fees/bills` | `finance_staff_test` | REGISTERED_NOT_HTTP_VERIFIED | — | auth blocker: akun testing finance_staff ID 2348 nonaktif; akun lain terlindungi/nonaktif |
| GET | `/api/v1/academy/fees/payments` | `finance_staff_test` | REGISTERED_NOT_HTTP_VERIFIED | — | auth blocker: akun testing finance_staff ID 2348 nonaktif |
| POST | `/api/v1/academy/fees/payments` | `finance_staff_or_admin` | REGISTERED_NOT_HTTP_VERIFIED | — | mutasi dilarang dalam handoff read-only |

**Response aktual:** `GET /api/v1/academy/fees/bills`, role `academic_admin_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [
    {
      "id": "***REDACTED***",
      "student_id": "***REDACTED***",
      "enrollment_id": "***REDACTED***",
      "period_year": "***REDACTED***",
      "period_month": "***REDACTED***",
      "currency_id": "***REDACTED***",
      "state": "open",
      "required_amount": "***REDACTED***",
      "optional_amount": "***REDACTED***",
      "total_amount": "***REDACTED***",
      "paid_amount": "***REDACTED***",
      "balance_amount": "***REDACTED***",
      "required_balance": "***REDACTED***",
      "arrears_amount": "***REDACTED***",
      "payment_status": "partial"
    }
  ],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 2,
    "total_pages": 1
  }
}
```

### 5. Jadwal siswa aktif

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v1/academy/my-schedule?scope=semester` | `student_test` | LIVE_HTTP_VERIFIED | 422 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/my-schedule?scope=week&date=2026-11-23` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/academy/my-schedule?scope=semester` | `student_test_2` | LIVE_HTTP_VERIFIED | 422 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/my-schedule?scope=week&date=2026-11-23` | `student_test_2` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/academy/my-schedule?scope=week&date=2026-11-23` | `approved_demo_student` | REGISTERED_NOT_HTTP_VERIFIED | — | auth blocker: siswa demo dengan slot terjadwal tidak punya kredensial uji tersedia |

**Response aktual:** `GET /api/v1/academy/my-schedule?scope=week&date=2026-11-23`, role `student_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [],
  "meta": {
    "start": "***REDACTED***",
    "end": "***REDACTED***",
    "total": 0,
    "timezone": "***REDACTED***"
  }
}
```

### 6. SPP historis dan School Fees itemized

| Method | Endpoint | Role akun uji / route | Status | HTTP | Catatan payload |
|---|---|---|---|---:|---|
| GET | `/api/v1/academy/spp/bills` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/finance/spp/bills` | `academic_admin_test` | LIVE_HTTP_VERIFIED | 403 | Penolakan/validasi aktual; lihat evidence JSON. |
| GET | `/api/v1/academy/spp/bills` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/finance/spp/bills` | `student_test` | LIVE_HTTP_VERIFIED | 200 | meta.total=0; data=[] |
| GET | `/api/v1/finance/spp/bills` | `finance_staff_test` | REGISTERED_NOT_HTTP_VERIFIED | — | auth blocker: akun testing finance_staff ID 2348 nonaktif |

**Response aktual:** `GET /api/v1/academy/spp/bills`, role `student_test`, HTTP 200, `application/json; charset=utf-8`. Array objek dibatasi satu item pada evidence; nilainya disanitasi.

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 0,
    "total_pages": 0
  }
}
```

## Auth, session, CSRF, dan tunnel

Login akun uji dilakukan melalui Odoo `/web/session/authenticate` (JSON-RPC) dan dibuktikan dengan `GET /api/v1/auth/me` HTTP 200. API memakai cookie sesi Odoo `session_id`, bukan JWT. Cookie yang diterima beratribut `Secure`, `HttpOnly`, dan `SameSite=Lax`; frontend harus mengirim cookie dengan `credentials: 'include'` pada origin/proxy yang sesuai. Jangan membaca cookie melalui JavaScript. Panggilan via ngrok memerlukan Basic Auth pada lapisan tunnel selain sesi Odoo; tanpa Basic Auth, `GET /web/login` publik menghasilkan HTTP 401. Untuk request mutasi, ikuti token CSRF/session yang dipersyaratkan route Odoo dan konfigurasi origin proyek; metode mutasi belum diuji di staging dalam tugas read-only ini. Hindari menaruh token CSRF pada URL/log.

Route `GET /api/v1/auth/me` untuk admin akademik mengembalikan role `academic_admin` dan `commerce_units=[]`. Ini bukti cleanup Commerce pada identitas uji, bukan pengujian seller provisioning. Semua contoh JSON di dokumen ini disalin dari body HTTP staging yang disanitasi; bukan contoh buatan dari OpenAPI.

## Status role dan kontrol akses

| Skenario | Hasil nyata | Interpretasi |
|---|---|---|
| Siswa → daftar sesi Attendance | 403 | Pembatasan role berjalan. |
| Guru biasa → Attendance pribadi siswa / rekap Wali | 403 / 403 | Endpoint siswa dan Wali dibatasi; Wali positif belum diuji. |
| Guru → Fees bills | 403 | Batas finance berjalan. |
| Admin akademik → SPP historis | 403 | Role ini bukan pengelola SPP lama. |
| Akun `finance_staff` ID 2348 | Tidak aktif | Sesi uji sah tidak tersedia; jangan aktifkan akun demi tes. |
| Wali Kelas demo ID 2571 | Kredensial uji tidak tersedia | HTTP positif Wali dan tampilan UI belum diverifikasi. |
| Siswa demo berjadwal ID 2574–2577 | Kredensial uji tidak tersedia | Hubungan data ada; GET jadwal terisi belum terbukti. |

## Known issues, batas bukti, dan tindak lanjut frontend

- `GET /api/v1/academy/my-schedule?scope=semester` menghasilkan 422 untuk guru dan kedua siswa uji karena semester contoh berstatus `draft`; UI perlu menangani kondisi ini dan memakai rentang minggu/tanggal yang valid.
- Pengujian role `finance_staff`, Wali Kelas, serta siswa demo dengan jadwal terisi memerlukan akun testing aktif dan kredensial yang disalurkan privat. Jangan memakai empat akun owner terlindungi atau menaruh password dalam berkas handoff.
- UI browser per role belum dijalankan pada tugas ini (`UI_NOT_VERIFIED`). Bukti yang ada adalah API HTTP langsung dan pemeriksaan relasi read-only.
- Endpoint mutasi Attendance, tugas/submission, jadwal, dan pembayaran hanya dicatat sebagai route terdaftar. Tidak ada POST/PATCH/PUT/DELETE bisnis yang dijalankan.
- FE dapat mulai mengikat tampilan GET yang sudah 200, menampilkan empty state secara jujur, memisahkan penanganan 403 dan 422, lalu meminta akses testing role khusus secara privat untuk uji alur.

## Kesesuaian kontrak dan paket kirim

Dokumen ini adalah handoff bertanggal 27 November 2026. Hash OpenAPI yang disebut di handoff ini berbeda dari canonical 2.4.0 saat ini; angka dan statusnya hanya berlaku untuk artefak serta tanggal sumbernya. Evidence yang menyertainya berada di [`../evidence/academy-frontend-staging-http-evidence-20261127.json`](../evidence/academy-frontend-staging-http-evidence-20261127.json), dan ringkasannya di [`academy-frontend-handoff-summary-20261127.md`](academy-frontend-handoff-summary-20261127.md). Gunakan [`../openapi.yaml`](../openapi.yaml) untuk kontrak frontend aktif.

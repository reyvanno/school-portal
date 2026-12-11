# Handoff Vue.js — Modul Perpustakaan (`school_library` `19.0.0.4.0`)

Dokumen ini merupakan panduan handoff & integrasi frontend **Vue.js** dengan Custom REST API **`/api/v1/library/...`** pada Odoo 19 (`school_library` `19.0.0.4.0`), selaras dengan pola autentikasi session, CSRF, dan envelope JSON pada `school_academy` dan `school_attendance`.

---

## 1. Status Kesiapan & Bukti Validasi

| Area | Status | Bukti Deliverable |
| :--- | :---: | :--- |
| **Controller REST API (`/api/v1/library/...`)** | **READY (`19.0.0.4.0`)** | `school_library/controllers/library_api.py` & `school_library/models/ir_http.py` (20 operasi HTTP JSON aktif) |
| **Spesifikasi OpenAPI 3.0.3** | **READY (`1.0.0-p1-ready`)** | `docs/openapi-library.yaml` (`school_library/openapi-library.yaml`) |
| **P0 Security (ACL, Record Rules, Isolasi Peminjam)** | **PASS** | `0` dari 6 model memberi CRUD penuh ke `base.group_user`; isolasi kepemilikan `partner_id = user.partner_id.id` |
| **P1 Workflow, ORM State Guard, Reservasi FIFO, & Denda** | **PASS** | Guard `_library_workflow_action`, antrean FIFO `queue_position`, cek stok `available_copies > 0`, kalkulasi otomatis `overdue_days` & `fine_amount` |
| **Automated Runtime Test Suite (Odoo 19 `dbtest1`)** | **PASS** | `tests/test_library_api.py` (`HttpCase`), `tests/test_library_security_and_p1.py`, `tests/test_library_ui_crud.py` |

---

## 2. Autentikasi, Cookie Session, & Proteksi CSRF

1. **Login / Logout / Sesi:**
   - Menggunakan sesi Odoo 19 melalui cookie `session_id` (melalui `/api/v1/auth/login` atau sesi web Odoo).
   - Pada `fetch` / `axios` di Vue.js, wajib aktifkan `credentials: 'include'` (atau `withCredentials: true`).
2. **Token CSRF (`X-CSRF-Token`):**
   - Setiap respons dari `/api/v1/library/...` (maupun `/api/v1/auth/me`) menyertakan header **`X-CSRF-Token`**, `Cache-Control: no-store`, dan `Referrer-Policy: no-referrer`.
   - Seluruh request **`POST`** dan **`PATCH`** wajib mengirimkan kembali token tersebut pada header **`X-CSRF-Token`** (atau query parameter `csrf_token`).
   - Request `POST`/`PATCH` tanpa token CSRF yang valid akan ditolak dengan HTTP `400` dan JSON `{"success": false, "error": {"code": "BAD_REQUEST", "message": "Token CSRF tidak valid."}}`.

---

## 3. Envelope Respons & Kode Error Standar

### 3.1 Respons Sukses (`200 OK` / `201 Created`)
- **Single Object:**
  ```json
  {
    "success": true,
    "data": { ... }
  }
  ```
- **Paginated List (`page`, `per_page` maks `100`):**
  ```json
  {
    "success": true,
    "data": [ ... ],
    "meta": {
      "page": 1,
      "per_page": 20,
      "total": 45,
      "total_pages": 3
    }
  }
  ```

### 3.2 Respons Gagal (`success: false`)
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Operasi ini hanya dapat diakses oleh Petugas atau Administrator Perpustakaan."
  }
}
```

| HTTP Status | `error.code` | Kondisi |
| :-: | :--- | :--- |
| **`400`** | `BAD_REQUEST` | JSON tidak valid, parameter query/paginasi di luar batas (`per_page > 100`), atau `X-CSRF-Token` tidak valid |
| **`401`** | `UNAUTHORIZED` | Belum login atau cookie `session_id` kedaluwarsa |
| **`403`** | `FORBIDDEN` | Siswa/peminjam mengakses endpoint petugas, atau mencoba membaca/mengubah pinjaman/reservasi milik pengguna lain |
| **`404`** | `NOT_FOUND` | ID buku, kategori, eksemplar, pinjaman, atau reservasi tidak ditemukan |
| **`409`** | `CONFLICT` | Kode inventaris eksemplar duplikat atau eksemplar fisik sedang dipinjam (`state != 'available'`) saat checkout |
| **`422`** | `VALIDATION_ERROR` | Pelanggaran aturan bisnis (buku ganda dalam satu pinjaman, transisi status tidak sah, reservasi aktif ganda, stok `available_copies <= 0` saat pemenuhan reservasi, atau melompati urutan antrean FIFO) |

---

## 4. Pemetaan Halaman Vue.js, Role, & Endpoint `/api/v1/library/...`

| Halaman / Komponen Vue | Role | Method & Endpoint |
| :--- | :--- | :--- |
| **Katalog Buku & Pencarian** | `student`, `teacher`, `library_staff` | `GET /api/v1/library/books?page=1&per_page=20&search=...&category_id=...&available_only=true`<br/>`GET /api/v1/library/books/{id}` |
| **Daftar Kategori Buku** | `student`, `teacher`, `library_staff` | `GET /api/v1/library/categories?page=1&per_page=20&search=...` |
| **Kelola Katalog & Kategori** | `library_staff` | `POST /api/v1/library/books`, `PATCH /api/v1/library/books/{id}`<br/>`POST /api/v1/library/categories`, `PATCH /api/v1/library/categories/{id}` |
| **Kelola Eksemplar Fisik** | `library_staff` | `GET /api/v1/library/books/{id}/copies?state=available`<br/>`POST /api/v1/library/books/{id}/copies`<br/>`PATCH /api/v1/library/copies/{copy_id}` (`state`: `available` \| `repair` \| `lost`) |
| **Ajukan Peminjaman Buku** | `student`, `teacher`, `library_staff` | `POST /api/v1/library/loans` |
| **Pinjaman Saya & Batalkan Pengajuan** | `student`, `teacher` | `GET /api/v1/library/my-loans?status=...`<br/>`GET /api/v1/library/loans/{id}`<br/>`POST /api/v1/library/loans/{id}/cancel` |
| **Manajemen Sirkulasi (Petugas)** | `library_staff` | `GET /api/v1/library/loans?status=...&fine_status=...&search=...`<br/>`POST /api/v1/library/loans/{id}/approve`<br/>`POST /api/v1/library/loans/{id}/reject`<br/>`POST /api/v1/library/loans/{id}/checkout`<br/>`POST /api/v1/library/loans/{id}/returns`<br/>`POST /api/v1/library/loans/{id}/pay-fine` |
| **Reservasi Buku & Antrean FIFO** | `student`, `teacher` | `POST /api/v1/library/reservations`<br/>`GET /api/v1/library/my-reservations`<br/>`POST /api/v1/library/reservations/{id}/cancel` |
| **Kelola & Penuhi Reservasi FIFO** | `library_staff` | `GET /api/v1/library/reservations?book_id=...&state=...`<br/>`POST /api/v1/library/reservations/{id}/approve`<br/>`POST /api/v1/library/reservations/{id}/fulfill` |
| **Dashboard / Ringkasan Laporan** | `library_staff` | `GET /api/v1/library/reports/summary?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD` |

---

## 5. Contoh Payload & Respons JSON Utama

### 5.1 Pengajuan Peminjaman Buku (`POST /api/v1/library/loans`)
- **Request:**
  ```json
  {
    "items": [
      {"book_id": 1}
    ],
    "due_date": "2026-11-29",
    "note": "Pinjam untuk praktikum pemrograman"
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "data": {
      "id": 12,
      "name": "PINJAM/2026/0012",
      "borrower_user_id": 15,
      "partner_id": 24,
      "borrower_name": "Ahmad Siswa",
      "status": "requested",
      "requested_at": "2026-11-22T14:30:00Z",
      "due_date": "2026-11-29",
      "approved_at": null,
      "checked_out_at": null,
      "returned_at": null,
      "rejection_reason": null,
      "note": "Pinjam untuk praktikum pemrograman",
      "daily_fine_rate": 1000.0,
      "is_overdue": false,
      "total_overdue_days": 0,
      "total_fine_amount": 0.0,
      "fine_paid": false,
      "fine_paid_at": null,
      "fine_status": "none",
      "items": [
        {
          "id": 18,
          "book_id": 1,
          "book_title": "Dasar Pemrograman",
          "copy_id": null,
          "inventory_code": null,
          "due_date": "2026-11-29",
          "returned_at": null,
          "status": "requested",
          "fine_per_day": 1000.0,
          "overdue_days": 0,
          "fine_amount": 0.0,
          "note": null
        }
      ]
    }
  }
  ```

### 5.2 Penyerahan Buku Fisik / Checkout (`POST /api/v1/library/loans/{id}/checkout`)
- **Request (`library_staff`):**
  ```json
  {
    "items": [
      {"book_id": 1, "copy_id": 10}
    ]
  }
  ```

### 5.3 Pengembalian Buku & Perhitungan Denda Otomatis (`POST /api/v1/library/loans/{id}/returns`)
- **Request (`library_staff`):**
  ```json
  {
    "copy_ids": [10],
    "note": "Kondisi buku baik"
  }
  ```
- Apabila dikembalikan melewati `due_date`, backend otomatis menghitung `overdue_days`, `fine_amount`, `total_fine_amount`, dan mengatur `fine_status: "unpaid"`.
- Pelunasan denda dilakukan oleh petugas melalui `POST /api/v1/library/loans/{id}/pay-fine` (mengubah `fine_status` menjadi `"paid"` dan `fine_paid: true`).

### 5.4 Reservasi Buku & Antrean FIFO (`POST /api/v1/library/reservations`)
- **Request:**
  ```json
  {
    "book_id": 1,
    "note": "Mohon info jika stok sudah kembali"
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "data": {
      "id": 5,
      "name": "RSV/2026/0005",
      "borrower_user_id": 15,
      "partner_id": 24,
      "borrower_name": "Ahmad Siswa",
      "book_id": 1,
      "book_title": "Dasar Pemrograman",
      "available_copies": 0,
      "queue_position": 1,
      "reserved_at": "2026-11-22T14:35:00Z",
      "expiry_date": "2026-11-25",
      "fulfilled_loan_id": null,
      "state": "pending",
      "note": "Mohon info jika stok sudah kembali"
    }
  }
  ```
- **Aturan Konsistensi Reservasi (P1):**
  1. Satu peminjam tidak dapat membuat lebih dari satu reservasi aktif (`pending`/`approved`) untuk `book_id` yang sama (`422 VALIDATION_ERROR`).
  2. `queue_position` dihitung otomatis secara FIFO (`reserved_at asc, id asc`).
  3. `POST /api/v1/library/reservations/{id}/fulfill` hanya berhasil jika `available_copies > 0` **dan** reservasi tersebut berada pada urutan antrean pertama (`queue_position == 1`), lalu otomatis membuat transaksi `school.library.loan` berstatus `approved` (`fulfilled_loan_id`).

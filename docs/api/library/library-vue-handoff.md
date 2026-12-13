# Handoff Vue.js — Modul Perpustakaan (`school_library` `19.0.1.1.0`)

Panduan integrasi frontend **Vue.js** dengan Custom REST API **`/api/v1/library/...`** pada Odoo 19 (`school_library` `19.0.1.1.0`, kompatibel dengan `school_academy` `19.0.1.8.1` / OpenAPI Academy `2.5.0`). Kontrak lengkap tersedia di [`openapi-library.yaml`](file:///C:/odoo-dev/server/odoo/addons/school_library_library-API/docs/openapi-library.yaml) (`47/47` endpoint tervalidasi `PyYAML`).

---

## 1. Autentikasi, CSRF, & Matriks 5 Role

- **Autentikasi:** Menggunakan cookie `session_id` Odoo yang sama dengan login `school_academy` (`withCredentials: true`).
- **Proteksi CSRF:** Setiap request `POST` / `PATCH` wajib menyertakan header `X-CSRF-Token` (diperoleh dari endpoint sesi / halaman login Odoo).
- **5 Role Terintegrasi:**
  1. **Siswa Academy (`student` / `base.group_portal`):** Akses katalog aktif, `my-loans`, `my-reservations`, `my-notifications`, `fines/my-invoices`, pengajuan pinjaman/reservasi/perpanjangan, dan unduh PDF milik sendiri. Durasi standar: **7 hari**.
  2. **Guru Academy (`teacher` / `group_school_teacher`):** Sama dengan peminjam mandiri dengan durasi kebijakan guru (**14 hari**). Ditolak (`403`) mengakses laporan atau data peminjam lain.
  3. **Petugas Perpustakaan (`library_staff` / `group_school_library_officer`):** CRUD katalog/kategori/eksemplar, approval/reject/checkout/return, review perpanjangan & reservasi FIFO, pencatatan insiden & pembayaran denda, serta 6 laporan. **Tetap dilarang menyetujui pinjamannya sendiri (`403`).**
  4. **Administrator Perpustakaan (`group_school_library_administrator`):** Seluruh wewenang Petugas + konfigurasi kebijakan penuh.
  5. **Administrator Academy (`school_admin` / `school_academy.group_school_admin`):** Otomatis mewarisi wewenang penuh Administrator Perpustakaan melalui `implied_ids` (konsisten di HTTP API, ORM, ACL, Record Rules, dan Menu).

---

## 2. Daftar Lengkap Endpoint (`47` Operasi Aktif)

| Kategori | Method & Route | Role | Catatan Penting Vue |
| :--- | :--- | :--- | :--- |
| **Kebijakan** | `GET /api/v1/library/policy`<br/>`PATCH /api/v1/library/policy` | Login (`GET`)<br/>`library_staff`, `school_admin` (`PATCH`) | Membaca durasi siswa (7h), guru (14h), batas perpanjangan, & tarif denda |
| **Katalog & Kategori** | `GET/POST /api/v1/library/books`<br/>`GET/PATCH /api/v1/library/books/{id}`<br/>`GET/POST /api/v1/library/categories`<br/>`PATCH /api/v1/library/categories/{id}` | Login (`GET`)<br/>`library_staff`, `school_admin` (`POST`/`PATCH`) | Siswa/Guru hanya melihat buku `active=true` |
| **Eksemplar & Insiden** | `GET/POST /api/v1/library/books/{id}/copies`<br/>`PATCH /api/v1/library/copies/{id}`<br/>`GET/POST /api/v1/library/incidents` | `library_staff`, `school_admin` | Catat `damage_minor`, `damage_major`, `lost` (ledger permanen `INC/...`) |
| **Sirkulasi & Bukti PDF** | `POST /api/v1/library/loans`<br/>`GET /api/v1/library/my-loans`<br/>`GET /api/v1/library/loans`<br/>`GET /api/v1/library/loans/{id}`<br/>`POST /api/v1/library/loans/{id}/approve`<br/>`POST /api/v1/library/loans/{id}/reject`<br/>`POST /api/v1/library/loans/{id}/checkout`<br/>`POST /api/v1/library/loans/{id}/returns`<br/>`POST /api/v1/library/loans/{id}/cancel`<br/>`GET /api/v1/library/loans/{id}/receipt.pdf` | Peminjam & Petugas | Payload buat pinjaman pakai `items: [{book_id}]` (wajib >= 1). Petugas dapat mengirim `borrower_id` dari proyeksi `/borrowers` (mendukung siswa tanpa akun login). `due_date` baru terisi saat `/checkout`. Bukti PDF tersedia setelah checkout (`responseType: 'blob'`) berformat ringkas **A5 landscape (210 x 148 mm)**. |
| **Perpanjangan** | `POST /api/v1/library/loans/{id}/extensions`<br/>`GET /api/v1/library/extensions`<br/>`POST /api/v1/library/extensions/{id}/approve`<br/>`POST /api/v1/library/extensions/{id}/reject` | Peminjam (`POST`)<br/>Petugas (`GET`/review) | Mematuhi `max_extensions` dan ditolak bila buku sedang diantre reservasi |
| **Reservasi FIFO** | `POST /api/v1/library/reservations`<br/>`GET /api/v1/library/my-reservations`<br/>`GET /api/v1/library/reservations`<br/>`POST /api/v1/library/reservations/{id}/approve`<br/>`POST /api/v1/library/reservations/{id}/fulfill`<br/>`POST /api/v1/library/reservations/{id}/cancel` | Peminjam & Petugas | Wajib urut FIFO (`pending` $\rightarrow$ `approved` $\rightarrow$ `fulfilled`); `/fulfill` ditolak jika belum `/approve` |
| **Invoice & Kuitansi Denda** | `GET /api/v1/library/fines/my-invoices`<br/>`GET /api/v1/library/fines/invoices`<br/>`GET /api/v1/library/fines/invoices/{id}`<br/>`POST /api/v1/library/fines/invoices/{id}/payments`<br/>`GET /api/v1/library/fines/invoices/{id}/pdf`<br/>`GET /api/v1/library/fines/payments/{id}/receipt.pdf`<br/>`POST /api/v1/library/loans/{id}/pay-fine` *(deprecated)* | Peminjam (baca & PDF sendiri)<br/>Petugas (catat bayar) | Gunakan `POST /fines/invoices/{id}/payments` untuk pembayaran parsial/penuh (`payment_method`: `cash`, `bank_transfer`, `qris`, `other`). Mendukung header `Idempotency-Key` atau body `idempotency_key` (serta fingerprint body untuk klien lama) agar retry mengembalikan kuitansi yang sama. Endpoint lama `/loans/{id}/pay-fine` dipertahankan (deprecated). |
| **Notifikasi** | `GET /api/v1/library/my-notifications`<br/>`POST /api/v1/library/notifications/{id}/read` | Semua user login | Menampilkan `due_h3`, `due_h1`, `overdue`, `reservation_ready` berdasarkan akun login |
| **Laporan Periode** | `GET /api/v1/library/reports/summary?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD` | `library_staff`, `school_admin` | Filter periode ketat + label `is_snapshot: true` untuk saldo/inventaris saat ini |
| **Proyeksi Peminjam Academy** | `GET /api/v1/library/borrowers`<br/>`GET /api/v1/library/borrower-options`<br/>`GET /api/v1/library/borrowers/{borrower_id}/photo` | `library_staff`, `school_admin` | Pencarian master peminjam (`student`/`teacher`/`staff`) dengan filter akademik (`class_id`, `major_id`, `academic_year_id`, `semester_id`, `eligible`, `q`) serta foto privat (`Cache-Control: no-store`) |

---

## 3. Contoh JSON Respons Aktual (Tersanitasi)

### A. Pinjaman Saya (`GET /api/v1/library/my-loans`)
```json
{
  "success": true,
  "data": [
    {
      "id": 121,
      "name": "PINJAM/2026/0121",
      "partner_id": 88,
      "partner_name": "Siswa Contoh",
      "borrower_user_id": 45,
      "borrower_type": "student",
      "status": "borrowed",
      "loan_duration_days": 7,
      "requested_at": "2026-11-27 03:10:00",
      "checked_out_at": "2026-11-27 03:15:00",
      "due_date": "2026-12-04",
      "remaining_days": 7,
      "is_overdue": false,
      "total_fine_amount": 0.0,
      "total_paid_fine_amount": 0.0,
      "total_balance_fine_amount": 0.0,
      "fine_status": "none",
      "receipt_pdf_url": "/api/v1/library/loans/121/receipt.pdf",
      "items": [
        {
          "id": 130,
          "book_id": 80,
          "book_title": "Pemrograman Python Dasar",
          "copy_id": 77,
          "inventory_code": "LIB-PY-001",
          "due_date": "2026-12-04",
          "status": "borrowed"
        }
      ]
    }
  ]
}
```

### B. Notifikasi Jatuh Tempo (`GET /api/v1/library/my-notifications`)
```json
{
  "success": true,
  "data": [
    {
      "id": 14,
      "name": "Pengingat H-3 Jatuh Tempo — PINJAM/2026/0121",
      "notification_type": "due_h3",
      "loan_id": 121,
      "reservation_id": null,
      "due_date": "2026-12-04",
      "remaining_days": 3,
      "is_read": false,
      "message": "Pinjaman PINJAM/2026/0121 akan jatuh tempo dalam 3 hari (2026-12-04)."
    }
  ]
}
```

### C. Invoice Denda & Pembayaran Parsial (`GET /api/v1/library/fines/my-invoices`)
```json
{
  "success": true,
  "data": [
    {
      "id": 8,
      "name": "FINE-INV/2026/0008",
      "loan_id": 116,
      "borrower_type": "student",
      "issued_date": "2026-11-26",
      "total_estimated_loss": 0.0,
      "total_assessed_amount": 4000.0,
      "paid_amount": 4000.0,
      "balance_amount": 0.0,
      "state": "paid",
      "invoice_pdf_url": "/api/v1/library/fines/invoices/8/pdf",
      "payments": [
        {
          "id": 5,
          "receipt_number": "FINE-RCP/2026/0005",
          "payment_date": "2026-11-27 06:48:32",
          "amount": 4000.0,
          "payment_method": "cash",
          "reference": "TUNAI-001",
          "receipt_pdf_url": "/api/v1/library/fines/payments/5/receipt.pdf"
        }
      ]
    }
  ]
}
```

### D. Laporan Periode & Snapshot (`GET /api/v1/library/reports/summary?date_from=2026-11-01&date_to=2026-11-30`)
```json
{
  "success": true,
  "data": {
    "period_start": "2026-11-01",
    "period_end": "2026-11-30",
    "transaction_count": 1,
    "revenue": 8000.0,
    "student_activity": [
      {
        "partner_id": 88,
        "name": "Siswa Contoh",
        "borrower_type": "student",
        "total_loans": 1,
        "lost_or_damaged_books": 1,
        "lost_books": 0,
        "minor_damage_books": 1,
        "major_damage_books": 0,
        "assessed_fines": 20000.0,
        "paid_fines": 8000.0,
        "outstanding_fines": 0.0
      }
    ],
    "teacher_activity": [],
    "staff_activity": [],
    "operational": {
      "period_requested_loans": 1,
      "period_checked_out_loans": 1,
      "period_returned_loans": 1,
      "current_snapshot": {
        "is_snapshot": true,
        "snapshot_as_of": "2026-11-28",
        "active_borrowed_loans": 0,
        "pending_approvals": 0
      }
    },
    "inventory_condition": {
      "is_snapshot": true,
      "snapshot_as_of": "2026-11-28",
      "total_titles": 10,
      "total_copies": 25,
      "by_condition": { "good": 23, "minor_damage": 1, "damaged": 1 },
      "by_state": { "available": 23, "borrowed": 0, "repair": 1, "lost": 1 }
    },
    "incidents_report": {
      "period_start": "2026-11-01",
      "period_end": "2026-11-30",
      "total_incidents": 1,
      "damage_minor_count": 1,
      "damage_major_count": 0,
      "lost_count": 0,
      "total_estimated_loss": 30000.0,
      "total_assessed_fine": 20000.0,
      "items": [
        {
          "id": 3,
          "name": "INC/2026/0003",
          "incident_date": "2026-11-12 10:00:00",
          "incident_type": "damage_minor",
          "condition_before": "good",
          "condition_after": "minor_damage",
          "borrower_name": "Siswa Contoh",
          "borrower_type": "student",
          "estimated_loss_amount": 30000.0,
          "assessed_fine_amount": 20000.0,
          "state": "invoiced"
        }
      ]
    },
    "fines_report": {
      "period_start": "2026-11-01",
      "period_end": "2026-11-30",
      "total_estimated_loss": 30000.0,
      "total_assessed_amount": 20000.0,
      "total_cash_received": 8000.0,
      "total_receivable_balance": 0.0,
      "invoice_count": 1,
      "payment_receipt_count": 1,
      "current_receivables_snapshot": {
        "is_snapshot": true,
        "snapshot_as_of": "2026-11-28",
        "total_open_receivables": 0.0
      }
    }
  }
}
```

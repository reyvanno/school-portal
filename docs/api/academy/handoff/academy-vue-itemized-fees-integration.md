# Integrasi Vue — Tagihan Sekolah berbasis item

**Status 20 November 2026:** sembilan operasi API tersedia di staging 8070. Route dan statusnya diperiksa tanpa transaksi keuangan nyata (9/9); kontrak HTTP dengan data sintetis pada clone lulus 9/9. Skenario lima item dan empat pembayaran pada clone lulus dengan transaksi database di-rollback. Gunakan `openapi.yaml` untuk skema lengkap. Seluruh ID dan nominal di bawah adalah **contoh sintetis**, bukan data staging.

## Sesi, CSRF, dan hak akses

Vue memakai URL relatif `/api/v1`, cookie Odoo `session_id`, dan `credentials: 'include'` melalui origin/proxy HTTPS yang disetujui. Basic Auth tunnel ditangani proxy server-side, bukan disimpan di kode browser. Ambil `X-CSRF-Token` dari respons `/api/v1/auth/me` (respons 401 sebelum login tetap menyertakannya), lalu kirim pada query `csrf_token` untuk `POST`; sensor nilainya dari log dan telemetry. Setelah login, panggil `/api/v1/auth/me` lagi untuk role aktif. Cookie sesi tetap `Secure`, `HttpOnly`, `SameSite=Lax` pada HTTPS staging.

| Role | Hak pada API item |
| --- | --- |
| `academic_admin`, `finance_staff` | Baca semua tagihan; buat draf, terbitkan, catat pembayaran, reversal, dan baca kuitansi. `GET /items` tersedia untuk keduanya. |
| `student` | Baca daftar, detail, histori, dan kuitansi **miliknya**. Jangan kirim `student_id`; backend mengambil siswa dari sesi. Tidak dapat membuat pembayaran atau reversal. |
| Guru dan Wali Kelas | Tidak mendapat akses API item hanya karena penugasan mengajar/wali. |

Staging tidak mempunyai pengguna bendahara aktif maupun akun Wali Kelas nonpengelola aktif untuk uji HTTP positif. ACL staging dan tes role sintetis pada clone sudah diperiksa. Admin Academy mendapat `403` pada endpoint **SPP lama** yang khusus bendahara; hal itu tidak mengubah hak admin pada API item baru.

## Operasi yang dipakai frontend

| Method | Path | Parameter/body | Respons sukses |
| --- | --- | --- | --- |
| GET | `/api/v1/academy/fees/items` | `page`, `per_page` | `200`, daftar master item untuk pengelola |
| GET | `/api/v1/academy/fees/bills` | `page`, `per_page`; `student_id` hanya pengelola | `200`, ringkasan dan `meta` pagination |
| GET | `/api/v1/academy/fees/bills/{bill_id}` | ID tagihan | `200`, seluruh baris dan pembayaran |
| POST | `/api/v1/academy/fees/bills` | siswa, enrollment, periode, `lines` | `201`, draf multi-item |
| POST | `/api/v1/academy/fees/bills/{bill_id}/open` | JSON `{}` | `200`, tagihan terbit |
| GET | `/api/v1/academy/fees/payments` | `page`, `per_page`, `bill_id`; `student_id` hanya pengelola | `200`, histori termasuk reversal |
| POST | `/api/v1/academy/fees/payments` | nominal dan alokasi per baris, referensi, kunci idempoten | `201`; retry identik `200` |
| POST | `/api/v1/academy/fees/payments/{payment_id}/reverse` | `{"reason":"..."}` | `200`, histori tetap ada |
| GET | `/api/v1/academy/fees/receipts/{receipt_id}` | ID kuitansi | `200`, nomor unik dan pembayaran |

`page` mulai dari 1; `per_page` 1–100, default 20. Gunakan `meta.total` dan `meta.total_pages` dari respons. Nominal mengikuti pembulatan mata uang tagihan. Jangan hitung saldo, tunggakan, atau status di browser dari riwayat parsial; gunakan nilai respons backend.

## Contoh multi-item dan cicilan

Master contoh: SPP Rp150.000 (`category=spp`, wajib), uang gedung Rp300.000 (wajib), LKS Rp80.000 (wajib), kegiatan Rp40.000 (wajib), serta infak Rp10.000 (`category=donation`, opsional). Total wajib Rp570.000; total opsional Rp10.000. `item_id` diperoleh dari master yang dikonfigurasi pengelola. SPP pada ledger lama untuk siswa dan periode yang sama tidak boleh diterbitkan lagi sebagai item baru.

`POST /api/v1/academy/fees/bills`:

```json
{
  "student_id": 500,
  "enrollment_id": 700,
  "period_year": 2020,
  "period_month": 7,
  "lines": [
    {"item_id": 101},
    {"item_id": 102},
    {"item_id": 103},
    {"item_id": 104},
    {"item_id": 105}
  ]
}
```

Setelah `201`, ambil `data.id` tagihan dan setiap `data.lines[].id`; gunakan **ID baris** itu untuk alokasi. Terbitkan dengan `POST /api/v1/academy/fees/bills/{bill_id}/open` dan body `{}`. Pembayaran pertama mengalokasikan Rp100.000 ke SPP dan Rp100.000 ke uang gedung:

```json
{
  "bill_id": 900,
  "amount": 200000,
  "method": "bank_transfer",
  "reference": "TEST-OP-FEE-PAY-1",
  "idempotency_key": "test-op-fee-key-1",
  "allocations": [
    {"line_id": 201, "amount": 100000},
    {"line_id": 202, "amount": 100000}
  ]
}
```

Contoh bentuk respons `201` (ID dan tanggal ilustratif; seluruh field mengikuti OpenAPI):

```json
{
  "success": true,
  "data": {
    "id": 301,
    "bill_id": 900,
    "amount": 200000,
    "payment_date": "2020-07-15",
    "method": "bank_transfer",
    "reference": "TEST-OP-FEE-PAY-1",
    "state": "posted",
    "receipt_id": 401,
    "allocations": [
      {"line_id": 201, "amount": 100000},
      {"line_id": 202, "amount": 100000}
    ],
    "recorded_by_id": 9,
    "reversal_reason": null,
    "reversed_at": null,
    "reversed_by_id": null
  }
}
```

Gunakan `receipt_id` untuk `GET /api/v1/academy/fees/receipts/{receipt_id}`; respons memuat `number` unik berawalan `FEE/`, `issued_at`, dan objek `payment`. Retry `POST /payments` dengan kunci **dan isi yang sama** mengembalikan ID pembayaran sama dengan HTTP `200`. Kunci sama dengan isi berbeda, nominal tidak valid, alokasi lebih besar dari saldo baris, atau jumlah alokasi yang tidak sama dengan `amount` ditolak.

Skenario clone yang dijalankan (jatuh tempo pada masa lalu agar `arrears_amount` teruji):

| Langkah | Alokasi | `paid_amount` | `required_balance` | `balance_amount` | `arrears_amount` | `payment_status` |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Tagihan dibuka | Belum dibayar | 0 | 570.000 | 580.000 | 570.000 | `unpaid` |
| Cicilan 1 | SPP 100.000; gedung 100.000 | 200.000 | 370.000 | 380.000 | 370.000 | `partial` |
| Cicilan 2 | SPP 50.000; gedung 150.000; LKS 50.000 | 450.000 | 120.000 | 130.000 | 120.000 | `partial` |
| Cicilan 3 | Gedung 50.000; LKS 30.000; kegiatan 40.000 | 570.000 | **0** | 10.000 | **0** | `partial` |
| Infak | Infak opsional 10.000 | 580.000 | 0 | 0 | 0 | `paid` |
| Reversal cicilan 2 | Histori dan kuitansi tetap | 330.000 | 250.000 | 250.000 | 250.000 | `partial` |

Pada cicilan 3, seluruh **kewajiban** sudah lunas walau `payment_status` keseluruhan masih `partial` karena infak belum dibayar. UI harus menampilkan `required_balance=0` dan `arrears_amount=0` secara jelas; infak tidak menjadi tunggakan wajib. Pembayaran yang dibalik tetap muncul dalam histori dengan `state=reversed`, alasan, waktu, pelaku, dan kuitansi historis. Reversal kedua atas transaksi yang sama ditolak.

Contoh ringkasan daftar setelah cicilan 2:

```json
{
  "success": true,
  "data": [{
    "id": 900,
    "student_id": 500,
    "enrollment_id": 700,
    "period_year": 2020,
    "period_month": 7,
    "currency_id": 1,
    "state": "open",
    "required_amount": 570000,
    "optional_amount": 10000,
    "total_amount": 580000,
    "paid_amount": 450000,
    "balance_amount": 130000,
    "required_balance": 120000,
    "arrears_amount": 120000,
    "payment_status": "partial"
  }],
  "meta": {"page": 1, "per_page": 20, "total": 1, "total_pages": 1}
}
```

## Status dan error

`state` tagihan adalah `draft`, `open`, atau `cancelled`. `payment_status` adalah `unpaid`, `partial`, `paid`, atau `cancelled`; nilainya mencakup seluruh item. `state` pembayaran adalah `posted` atau `reversed`. Gunakan `required_balance` dan `arrears_amount` untuk kewajiban, serta `balance_amount` untuk seluruh item. Pembayaran hanya untuk tagihan `open`; reversal memerlukan alasan dan hak pengelola.

| HTTP | `error.code` | Tindakan frontend |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | Periksa JSON, tipe parameter, pagination, dan CSRF. |
| 401 | `UNAUTHORIZED` | Minta login ulang; jangan gunakan cache finansial sesi lama. |
| 403 | `FORBIDDEN` | Sembunyikan aksi terlarang; siswa/guru/Wali tidak boleh mencoba mutasi. |
| 404 | `NOT_FOUND` | Tagihan/kuitansi tidak ada atau tidak boleh diungkap ke pengguna. |
| 409 | `CONFLICT` | Tampilkan konflik bisnis; muat ulang detail sebelum mencoba lagi. |
| 422 | `VALIDATION_ERROR` | Tampilkan validasi nominal, alokasi, duplikasi, atau kunci idempoten. |
| 500 | `INTERNAL_ERROR` | Jangan kirim ulang pembayaran dengan kunci baru; cek status memakai kunci/riwayat yang sama dan eskalasi. |

Tabel kode di atas berlaku untuk respons JSON controller. Penolakan CSRF oleh middleware Odoo dapat terjadi sebelum controller dan tidak perlu berbentuk JSON; periksa status serta `Content-Type` sebelum memanggil parser JSON.

Untuk setiap percobaan pembayaran, pertahankan `idempotency_key` yang sama selama retry jaringan. Jangan membuat kunci baru hanya karena respons hilang. Endpoint SPP lama `/api/v1/academy/spp/...` dan alias `/api/v1/finance/spp/...` tetap membaca ledger historis; UI belum boleh mencampur saldo kedua ledger atau mengalihkan histori tanpa migrasi tersendiri.

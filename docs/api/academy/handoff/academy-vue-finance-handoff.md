# Handoff Vue.js — SPP siswa, wali kelas, dan bendahara

Dokumen sumber ini berisi catatan staging historis 12–20 November 2026 untuk addon `school_academy` `19.0.1.7.0` dan OpenAPI `1.3.0-staging`. Dokumen hasil cutover, proxy, dan laporan staging yang dirujuk tidak tersedia di repository ini. Jangan gunakan klaim tersebut sebagai bukti status runtime saat ini; gunakan kontrak canonical dan evidence bertanggal pada indeks [`../evidence/README.md`](../evidence/README.md).

**Scope 20 November 2026:** sumber ini membahas Tagihan Sekolah berbasis item dan menyatakan operasi yang tidak dapat diverifikasi dari file yang tersedia. Proposal API item, file source, dan laporan clone yang dirujuk tidak tersedia. Jangan menggabungkan ledger item dengan SPP legacy tanpa kontrak serta bukti deployment yang berlaku.

## API Tagihan Sekolah berbasis item

| Status | Bukti |
| --- | --- |
| SOURCE | Sembilan operasi `/api/v1/academy/fees/...` ada di `fee_api.py` dan kedua OpenAPI identik |
| TEST | HTTP sintetis di `smk_academy_test` PASS; validator trace kontrak 9/9 PASS |
| CLONE | Handoff lama melaporkan hasil clone; laporan rinci tidak disertakan dan tidak diverifikasi ulang. |
| STAGING | Aktif pada 8070 dari source kandidat terpin setelah satu upgrade `school_academy`; HTTP lokal 46 cek PASS, HTTPS ngrok PASS, sesi lama 58/58 ditolak, data historis 25 tabel dan 78 filestore cocok. Tagihan dan pembayaran item staging masih kosong. Tidak ada pengguna bendahara aktif pada staging, sehingga uji positif bendahara menggunakan clone sintetis. |

Panduan implementasi halaman Vue untuk sembilan operasi item, autentikasi, pagination, contoh payload, status, serta kode error ada di [integrasi Tagihan Sekolah berbasis item](academy-vue-itemized-fees-integration.md). Laporan validasi operasional 20 November tidak tersedia di paket dokumentasi yang diperiksa; jangan menganggap hasilnya sebagai bukti runtime saat ini.

Siswa membaca tagihan, pembayaran, dan kuitansi miliknya melalui sesi Odoo; identitas siswa diambil dari sesi. Bendahara dan admin akademik dapat membaca semua tagihan, membuat serta menerbitkan tagihan, mencatat pembayaran, dan membalik transaksi. Guru dan wali kelas tidak memiliki akses finansial otomatis. Daftar mendukung `page`/`per_page` maksimal 100; filter `student_id` hanya untuk pengelola. Semua `POST` memerlukan token CSRF dari respons `/api/v1/auth/me`, seperti pola SPP lama.

Contoh pembayaran multi-item sintetis:

```json
{"bill_id":42,"amount":75000,"method":"bank_transfer","reference":"TEST-FEE-001","idempotency_key":"test-fee-uuid-001","allocations":[{"line_id":101,"amount":50000},{"line_id":102,"amount":25000}]}
```

Respons `POST /api/v1/academy/fees/payments` pertama adalah `201`; retry dengan kunci dan isi sama adalah `200` dengan ID pembayaran yang sama. Rincian berbeda dengan kunci yang sama ditolak `422`. Respons contoh tersanitasi:

```json
{"success":true,"data":{"id":70,"bill_id":42,"amount":75000,"payment_date":"2026-11-20","method":"bank_transfer","reference":"TEST-FEE-001","state":"posted","receipt_id":81,"allocations":[{"line_id":101,"amount":50000},{"line_id":102,"amount":25000}],"recorded_by_id":9,"reversal_reason":null,"reversed_at":null,"reversed_by_id":null}}
```

`GET /api/v1/academy/fees/bills/{bill_id}` mengembalikan `lines` dan `payments` serta `required_amount`, `optional_amount`, `total_amount`, `paid_amount`, `balance_amount`, `required_balance`, `arrears_amount`, dan `payment_status`. `GET /api/v1/academy/fees/receipts/{receipt_id}` mengembalikan nomor kuitansi unik dan transaksi terkait. `POST /api/v1/academy/fees/payments/{payment_id}/reverse` menerima `{"reason":"Koreksi sintetis"}` dan mempertahankan kuitansi serta histori. Endpoint SPP lama tetap untuk data SPP historis.

## Endpoint dan komponen

| Halaman/komponen | Role | API |
| --- | --- | --- |
| Daftar/detail tagihan saya | student | `GET /api/v1/academy/spp/bills`, `GET /api/v1/academy/spp/bills/{bill_id}` |
| Riwayat bayar/kuitansi saya | student | `GET /api/v1/academy/spp/payments?bill_id=...`, `GET /api/v1/academy/spp/receipts/{receipt_id}` |
| Monitoring rombel | homeroom_teacher | `GET /api/v1/academy/spp/homeroom-bills?class_id=...`, `GET /api/v1/academy/spp/homeroom-summary?class_id=...`, detail tagihan siswa binaan |
| Kebijakan nominal dan audit | finance_staff | `GET/POST /api/v1/academy/spp/policies`, `GET/PATCH /api/v1/academy/spp/policies/{policy_id}`, `GET /api/v1/academy/spp/policies/{policy_id}/history` |
| Tagihan, pembayaran, laporan | finance_staff | `GET/POST /api/v1/academy/spp/bills`, `GET/POST /api/v1/academy/spp/payments`, `POST /api/v1/academy/spp/payments/{payment_id}/reverse`, `GET /api/v1/academy/spp/summary` |

Contoh tagihan siswa tanpa identitas pribadi:

```json
{"success":true,"data":{"id":10,"student_id":20,"period_year":2026,"period_month":11,"total_amount":150000,"paid_amount":50000,"balance_amount":100000,"due_date":"2026-11-10","payment_status":"partial","overdue":true}}
```

Contoh pembayaran manual (bendahara):

```json
{"bill_id":10,"amount":50000,"method":"bank_transfer","reference":"TEST-REF-001","idempotency_key":"TEST-IDEM-001"}
```

Status pembayaran adalah `unpaid`, `partial`, `paid`, atau `cancelled`; `overdue` terpisah. Potongan hingga seluruh nominal dapat diberikan ketika menerbitkan tagihan; total, saldo, dan status selalu dihitung backend. Perubahan kebijakan nominal tercatat pada `/history` dan tidak mengubah nominal tagihan yang sudah terbit. Pembayaran manual tidak membuat jurnal akuntansi formal, dan reversal mempertahankan riwayat.

Wali kelas hanya melihat data minimum siswa yang *saat request* memiliki enrollment pada rombel binaan efektif. Bila penugasan wali berakhir atau berpindah, abaikan cache data lama di Vue dan minta ulang; backend mengembalikan 403 untuk daftar, detail, dan rekap kelas lama tanpa perlu logout. Guru mata pelajaran biasa tidak memperoleh akses Finance. Wali kelas tidak dapat mencatat pembayaran. Siswa tidak boleh mengirim `student_id` untuk membaca tagihan orang lain.

Daftar memakai `page`/`per_page` maksimal 100. Untuk skenario frontend dengan tagihan nyata, gunakan fixture sintetis terpisah yang memiliki enrollment dan tagihan; akun dummy Vue yang sudah tersedia bisa mengembalikan daftar kosong dan tidak boleh diubah hanya untuk mengisi layar. Guru nonwali mendapat 403, wali melihat rombel binaan, lalu setelah perpindahan wali seluruh akses rombel lama 403. Akun uji integrasi terpisah yang dipakai dalam validasi backend telah diarsipkan; minta admin menyiapkan akun bendahara terverifikasi untuk browser. Tidak ada export file pada tahap ini; laporan berupa JSON `summary`. Checklist browser yang dirujuk laporan sumber tidak disertakan di workspace.

Jalur lama `/api/v1/finance/spp/...` tetap alias sementara pada controller Academy untuk frontend yang belum bermigrasi. Gunakan `/api/v1/academy/spp/...` untuk semua integrasi baru; penghentian alias lama menunggu inventaris konsumen frontend dan pemberitahuan versi kontrak. Tidak ada addon Finance terpisah.

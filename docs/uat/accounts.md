# Akun UAT School Portal — 30 November 2026

**Status: DEPLOYED pada `smk_academy_staging` port 8070.** Lima role frontend tersedia sebagai akun dummy khusus; UAT browser Vue tetap **NOT_VERIFIED**. URL staging: `https://sizing-prodigy-canister.ngrok-free.dev`. Basic Auth lama tetap diperlukan dan diserahkan terpisah melalui jalur privat.

| Alias aman | User ID | Role `/api/v1/auth/me` | Kewenangan yang terbukti |
| --- | ---: | --- | --- |
| `academic_admin` | 2589 | `academic_admin` | Biodata Academy 200; ringkasan Library 403. |
| `subject_teacher` | 2572 | `subject_teacher` | Jadwal dan tugas 200; katalog sebagai peminjam 200; ringkasan Library dan manajemen akun 403. |
| `homeroom_teacher` | 2571 | `subject_teacher`, `homeroom_teacher` | Rekap kelas dan rapor sesuai penugasan 200; bukan admin akademik. |
| `library_staff` | 2590 | `library_staff` | Katalog, daftar pinjaman, ringkasan 200; biodata Academy 403. |
| `teacher_library_staff` | 2591 | `subject_teacher`, `library_staff` | Jadwal, tugas, daftar pinjaman, ringkasan 200 pada satu akun; manajemen akun 403. |

ID 2571/2572 adalah akun guru **demo resmi yang sudah ada**; login, password, grup, dan status aktifnya tidak diubah. Akun 2589/2590 dan guru beserta akun 2591 baru dibuat untuk UAT. Login guru memakai NIP dummy 18 digit ASCII; NIP lengkap dan password tidak ditulis di dokumen ini. Siswa demo terkait memakai NISN 10 digit ASCII, di luar lima role utama. Guru biasa tidak mendapat `library_staff`; Academic Admin UAT tidak mendapat Library Admin. Admin historis 684/1272/2569 dan owner 2493–2496 tidak diubah.

## Penyerahan kredensial privat

Dokumen sumber menyebut helper Windows yang membaca vault DPAPI dan menyalin satu nilai kredensial ke clipboard. Helper tersebut tidak tersedia di repository yang diperiksa, sehingga tidak dijalankan atau direproduksi. Pengambilan/penyerahan kredensial tetap melalui jalur privat pemilik vault; jangan menambahkan nilainya ke repository. Basic Auth ngrok diserahkan secara terpisah; jangan kirim cookie sesi atau hash.

## Hasil keamanan dan regresi

Penyebab dua HTTP 403 semula adalah pembacaan `res.partner.name` peminjam oleh serializer daftar pinjaman dan agregasi laporan Library. Pada akun guru yang juga petugas, aturan privasi kontak Academy menolak kontak siswa di luar cakupan mengajarnya. Patch hanya di `school_library`: `models/library_policy.py::_library_borrower_name` memeriksa grup petugas/admin Library yang diberikan eksplisit dan hak baca transaksi, lalu membaca **hanya field nama** partner terkait; `controllers/library_api.py` memakai helper pada serializer transaksi dan `models/library_loan.py` pada aktivitas laporan. Tidak ada perubahan ACL, record rule, grup global, atau source Academy. Regresi `tests/test_library_api.py` membuktikan kontak siswa langsung tetap ditolak, data peminjam lain tetap tertutup, dan self-approval tetap 403.

Clone: Library **20 PASS / 0 FAIL / 0 ERROR**, Academy **152 PASS / 0 FAIL / 0 ERROR**. HTTP clone **8/8 login dan 31/31 GET PASS**; staging sesudah upgrade/fixture **8/8 login dan 31/31 GET PASS**. Bukti tiap endpoint ada di [`http-evidence.json`](http-evidence.json). Ini adalah tes sesi/API, bukan klaim UAT browser atau Vue.

## Integritas, operasi, dan penutupan

Backup terbaru database/filestore `20261130T092916Z` dipulihkan dan diverifikasi pada clone. Setelah upgrade Library saja dan pemasangan fixture, audit read-only membandingkan **70 tabel historis**: 60 user lama, grupnya, biodata/relasi Academy, transaksi Library lama, dan 230 attachment lama tetap identik. Tiga user dan satu guru baru tercatat. Seluruh **91/91 byte file baseline** cocok pada audit akhir; Odoo sempat membersihkan 5 entri `checklist` dan 1 blob tak tertaut saat aktivitas uji, lalu keenamnya dipulihkan dari backup tanpa menimpa file. Karena tidak tertaut pada `ir.attachment`, garbage collection Odoo dapat membersihkannya lagi; arsip backup tetap menyimpan byte aslinya. Seluruh attachment yang tertaut aman.

Versi terpasang tetap Academy **19.0.1.8.1** dan Library **19.0.1.0.0**. Runner staging 8070 aktif, ngrok lama terdaftar, URL publik tanpa Basic Auth mengembalikan **HTTP 401**, dan byte vault/policy Basic Auth sama seperti sebelum upgrade. Port 8069, database `senator`, dan role `openpg` tidak disentuh.

Setelah UAT selesai dan owner menyetujui penutupan, nonaktifkan **hanya** user baru 2589, 2590, 2591 melalui ORM; pertahankan ID/riwayatnya. Akun guru demo 2571/2572 dan siswa demo lama tidak masuk prosedur penonaktifan tersebut. Belum ada akun dinonaktifkan.

# Data demo terhubung School Portal — 30 November 2026

**Status: DEPLOYED pada staging 8070; UAT browser/Vue NOT_VERIFIED.** Fixture memakai namespace/provenance `school_portal_frontend_uat`, memanfaatkan dua kelas, empat siswa, dua guru, serta School Fees demo resmi yang sudah ada. Penambahan pertama mencatat **30 pembuatan terhitung** melalui ORM/alur bisnis. Ada **3 akun baru**: 2 akun langsung dan 1 akun otomatis dari biodata guru; akun otomatis itu tercatat di kategori guru, bukan hitungan akun langsung. Baris turunan alur Odoo seperti submission, audit, dan attachment juga tercipta. Pemanggilan kedua menghasilkan `created {}`.

## Hubungan data untuk frontend

| Alur | ID staging dan kaitan |
| --- | --- |
| Kelas dan siswa | Kelas 1337/1338, semester 605; siswa demo 2239/2240 pada kelas 1337 dan 2241/2242 pada kelas 1338. Enrollment resmi tetap dipakai. |
| Guru mata pelajaran | Teacher 1018/user 2572, penugasan 295, jadwal 47, tugas terpublikasi 887 pada kelas 1337. |
| Guru Wali Kelas | Teacher 1017/user 2571, wali kelas 1577, penugasan 293, jadwal 45 pada kelas 1337. |
| Guru + Library Staff | Teacher 1021/user 2591, kompetensi dummy, penugasan 296, jadwal aktif 48 pada kelas 1338; satu akun dengan dua role. |
| Tugas dan penilaian | Tugas terpublikasi 889, submission siswa demo, gradebook 390, rapor terbit 315 untuk kelas 1338. Rapor historis 313/314 tidak diubah. |
| Attendance | Sesi 7 dan dua record dengan status berbeda untuk siswa kelas 1338; rekap kelas 1337 tetap tersedia bagi Wali Kelas. |
| School Fees | Bill itemized 1 milik siswa 2239 dipakai ulang tanpa pembayaran baru. Denda Library berada pada model dan endpoint terpisah. |
| Katalog Library | Kategori dummy `SPF-UAT`, buku 1–3 dan eksemplar 1–3. |
| Sirkulasi Library | Pinjaman 1 menunggu approval, 2 checkout, 3 kembali, 4 pengajuan guru Library sendiri. Reservasi 1, perpanjangan 1, notifikasi 1. |
| Insiden/denda | Insiden simulasi 1 dan invoice denda belum dibayar 1. Tidak ada pembayaran atau kuitansi pembayaran fiktif. |

## Matriks aktivitas UAT frontend

| Role | Aktivitas yang memiliki data/izin | Batas yang sudah diuji |
| --- | --- | --- |
| Academic Admin | Buka daftar biodata Academy. | Ringkasan Library 403. |
| Guru mata pelajaran | Jadwal minggu demo, tugas, katalog Library sebagai peminjam. | Ringkasan petugas Library dan manajemen akun 403. |
| Guru Wali Kelas | Rekap Attendance kelas 1337, rapor/penugasan sesuai perannya. | Tidak mendapat admin akademik otomatis. |
| Petugas Library | Katalog, daftar pinjaman, ringkasan, siklus checkout/pengembalian sesuai ACL. | Biodata Academy 403. |
| Guru + Petugas Library | Jadwal/tugas Academy serta daftar pinjaman/ringkasan Library pada user 2591. | Self-approval ditolak; akses manajemen akun 403; tidak memperoleh Library Admin. |
| Siswa demo | Jadwal, Attendance pribadi, tugas, Fees sendiri, pinjaman sendiri, katalog; siswa 2241 melihat gradebook/rapor terbit. | Biodata siswa lain 404; daftar pinjaman petugas 403. |

Sesi Odoo dan `/api/v1/auth/me` PASS **8/8**; 31 GET role/data staging PASS **31/31**. Detail HTTP aktual per alias/path ada di [`http-evidence.json`](http-evidence.json). Library PDF diuji oleh suite regresi Library; browser PDF dan aplikasi Vue belum dijalankan dan tetap **NOT_VERIFIED**. Frontend harus menjalankan UAT browser sendiri melalui URL ngrok staging dengan Basic Auth yang diserahkan privat.

Percobaan awal probe HTTP localhost menghasilkan 401 setelah `/auth/me` karena klien uji tidak menangani cookie `Secure` yang diperbarui; atribut cookie hanya disesuaikan di klien lokal, lalu seluruh 31 GET diulang dan PASS. Cookie server tidak diubah. Satu clone scratch untuk simulasi upgrade dihentikan ketika runner salah memilih Academy; clone bersih baru `smk_academy_library_patch_gate2_20261130` dipulihkan dari backup dan dipakai untuk gate upgrade Library. **Staging hanya meng-upgrade Library.**

## Perubahan dan audit staging

Patch hanya pada fungsi nama peminjam Library; upgrade hanya `school_library`. Academy tidak di-upgrade, tidak ada seed ulang, reset kredensial, perubahan akun owner/admin historis, maupun pembayaran sungguhan. Backup database/filestore terbaru `20261130T092916Z` telah dipulihkan pada clone terpisah; backup source berisi 144 file. Audit pasca-UAT memastikan 70 tabel lama tidak berubah, 60 akun historis dan grupnya identik, 230 attachment lama utuh, dan 91/91 file baseline cocok setelah pemulihan enam file orphan/checklist yang dibersihkan Odoo. Dua guru demo lama tetap memakai akun awal. Ngrok dan Basic Auth tidak berubah.

**Batas yang tersisa:** UAT browser Odoo, PDF melalui browser, dan Vue adalah **NOT_VERIFIED**. File orphan/checklist yang tidak tertaut bisa dibersihkan lagi oleh garbage collection Odoo; seluruh byte baseline tersimpan dalam backup. Status akun/fixture API staging: **DEPLOYED**.

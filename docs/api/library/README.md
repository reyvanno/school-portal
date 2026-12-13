# Dokumentasi API Library (`school_library` `19.0.1.0.0`)

Kontrak canonical Library yang aktif adalah [`openapi.yaml`](openapi.yaml) dan [`library-vue-handoff.md`](library-vue-handoff.md), yang mencerminkan modul Odoo 19 **`school_library` `19.0.1.0.0`** (`44` operasi HTTP JSON & PDF A5 landscape).

## Status & Catatan Integrasi Frontend

1. **Cakupan Portal Web Vue Aktif:**
   - Menu **Perpustakaan** di `school-portal` menggunakan grup `children` dengan 5 sub-route (`/library` Katalog Buku, `/library/loans` Pinjaman Saya, `/library/reservations` Reservasi FIFO, `/library/fines` Tagihan & Denda, `/library/notifications` Notifikasi) khusus peminjam mandiri (**`student`**, **`subject_teacher`**, **`homeroom_teacher`**): Katalog Buku & Kategori, Keranjang Pengajuan Multi-Buku, Pinjaman Saya (status, `due_date`, `remaining_days`, pembatalan, perpanjangan ber-audit, unduh Bukti Peminjaman PDF A5), Reservasi FIFO Saya, Tagihan & Kuitansi Denda Saya + PDF A5, dan Notifikasi Jatuh Tempo (`H-3`, `H-1`, `overdue`, `reservation_ready`).
   - Operasional petugas perpustakaan (`library_staff`) tetap berjalan melalui Odoo Backend UI. Kerangka komponen siaga (dormant, tidak ditampilkan di browser) disiapkan pada `src/modules/library/components/staff/`.
2. **Pemetaan Role:**
   - Role backend `/api/v1/auth/me` untuk guru di `school-portal` adalah `subject_teacher` dan `homeroom_teacher` (bukan string literal `teacher`). Backend `school_library` otomatis mendeteksi status siswa/guru/staf dari sesi login Odoo tanpa frontend mengirim `student_id`/`teacher_id`.
3. **Verifikasi:**
   - Bukti regresi backend `24/24` PASS pada Odoo 19 (`school_academy 19.0.1.8.1` + `school_library 19.0.1.0.0`) dan bukti GET staging tersedia di [`http-evidence.json`](../../uat/http-evidence.json). Pengujian browser end-to-end pada staging tetap perlu diverifikasi terpisah setelah integrasi branch disetujui tim.

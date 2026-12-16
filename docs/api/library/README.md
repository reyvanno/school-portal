# Dokumentasi API Library (`school_library` `19.0.1.2.1`)

Kontrak canonical Library yang aktif adalah [`openapi.yaml`](openapi.yaml) (versi `2.1.0`, SHA-256 `01f4766bbee4edf801a7710a7aa819c38313f89902f856c6878496c17f504a68`) dan [`library-vue-handoff.md`](library-vue-handoff.md), yang terdeploy pada staging Odoo 19 **`school_library` `19.0.1.2.1`** terintegrasi dengan `school_academy 19.0.1.16.1` dan `school_koperasi 19.0.1.3.0`.

## Status & Catatan Integrasi Frontend

1. **Cakupan Portal Web Vue Aktif:**
   - Menu **Perpustakaan** (`/library`) di `school-portal` diaktifkan khusus untuk peminjam mandiri (**`student`**, **`subject_teacher`**, **`homeroom_teacher`**): Katalog Buku & Kategori, Keranjang Pengajuan Multi-Buku, Pinjaman Saya (status, `due_date`, `remaining_days`, pembatalan, perpanjangan ber-audit, unduh Bukti Peminjaman PDF A5), Reservasi FIFO Saya, Tagihan & Kuitansi Denda Saya + PDF A5, dan Notifikasi Jatuh Tempo (`H-3`, `H-1`, `overdue`, `reservation_ready`).
   - Operasional petugas perpustakaan (`library_staff`) tetap berjalan melalui Odoo Backend UI. Kerangka komponen siaga (dormant, tidak ditampilkan di browser) disiapkan pada `src/modules/library/components/staff/`.
2. **Pemetaan Role:**
   - Role backend `/api/v1/auth/me` untuk guru di `school-portal` adalah `subject_teacher` dan `homeroom_teacher` (bukan string literal `teacher`). Backend `school_library` otomatis mendeteksi status siswa/guru/staf dari sesi login Odoo tanpa frontend mengirim `student_id`/`teacher_id`.
3. **Verifikasi:**
   - Bukti regresi backend `24/24` PASS pada Odoo 19 (`school_academy 19.0.1.8.1` + `school_library 19.0.1.0.0`) dan bukti GET staging tersedia di [`http-evidence.json`](../../uat/http-evidence.json). Pengujian browser end-to-end pada staging tetap perlu diverifikasi terpisah setelah integrasi branch disetujui tim.

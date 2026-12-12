# Dormant Staff Templates (`components/staff/`)

Direktori ini menyimpan **template siaga (dormant)** untuk antarmuka petugas perpustakaan (`library_staff`, `system_admin`, `academic_admin`).

## Status Saat Ini

- **TIDAK AKTIF di UI Browser:** Seluruh komponen di folder ini **tidak diimpor dan tidak di-mount** pada `LibraryPage.vue`.
- **Alasan:** Berdasarkan arsitektur proyek saat ini, operasional petugas perpustakaan (persetujuan, checkout fisik, pengembalian, pencatatan insiden, pembayaran denda, dan laporan) dilakukan langsung melalui **Odoo Backend UI**, sementara Web Portal Vue difokuskan sebagai **Borrower Self-Service** untuk `student`, `subject_teacher`, dan `homeroom_teacher`.
- **Data:** Seluruh template menggunakan fungsi API asli di `src/modules/library/services/library.service.js` tanpa data dummy.

## Daftar Template

1. `StaffCirculationQueueTemplate.vue` — Antrean persetujuan, penolakan, checkout, dan pengembalian pinjaman.
2. `StaffCatalogInventoryTemplate.vue` — Pengelolaan inventaris eksemplar fisik dan ledger insiden rusak/hilang.
3. `StaffFinesPaymentsTemplate.vue` — Daftar tagihan denda dan pencatatan pembayaran resmi (`FINE-RCP`).
4. `StaffReportsPolicyTemplate.vue` — Laporan operasional periodik dan konfigurasi kebijakan perpustakaan.

## Cara Mengaktifkan (Jika Tim Memutuskan Staff Web Portal di Masa Depan)

1. Tambahkan role `library_staff` (dan/atau `system_admin`) pada `allowedRoles` di:
   - `src/modules/library/library.routes.js`
   - `src/config/navigation.js`
2. Impor komponen yang diperlukan di `src/modules/library/pages/LibraryPage.vue` dengan guard `auth.hasRole("library_staff") || auth.hasRole("system_admin")`.
3. Lengkapi modal/form aksi tambahan (checkout pemilihan `copy_id`, pengembalian parsial, input insiden, pembayaran dengan `Idempotency-Key`, dan filter tanggal laporan) sesuai kontrak `docs/api/library/openapi.yaml`.

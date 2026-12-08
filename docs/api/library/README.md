# Dokumentasi API Library

Kontrak Library yang tersedia saat ini adalah [`openapi.yaml`](openapi.yaml) dan [`library-vue-handoff.md`](library-vue-handoff.md). Handoff menyebut modul `19.0.0.4.0` dan 20 operasi.

UAT 30 November melaporkan Library `19.0.1.0.0`, 20/20 tes regresi modul lulus, serta GET katalog, pinjaman, dan ringkasan tertentu berhasil pada staging. Hasil spesifik per role ada di [evidence UAT](../../uat/http-evidence.json). Bukti tersebut tidak mencakup operasi mutasi staging atau pengujian Vue/browser.

Kandidat gabungan [OpenAPI UAT 30 November](../candidates/openapi-uat-combined-20261130.yaml) hanya memuat sebagian kontrak Library (12 path/17 operasi Library) dan secara eksplisit berstatus rancangan. Kandidat itu tidak menggantikan kontrak Library lengkap sebelum tim backend menerbitkan spesifikasi canonical yang konsisten dengan versi deployment dan seluruh 20 operasi.

Role `teacher` pada handoff lama tidak sama literalnya dengan role `subject_teacher` dan `homeroom_teacher` pada kandidat gabungan. Gunakan role aktual `/api/v1/auth/me` dan kontrak endpoint; akun teacher-plus-library pada evidence memiliki kedua role secara bersamaan. Tidak ada paket source Library dalam root saat audit ini.

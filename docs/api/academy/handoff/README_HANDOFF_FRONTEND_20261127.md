# Catatan penggunaan paket handoff School Academy — 27 November 2026

Paket ini untuk integrasi **School Academy staging Odoo 19**. Bukti pengujian dibuat oleh tim backend pada 27 November 2026, dan merupakan *hasil runtime yang disanitasi*, bukan pengujian ulang live oleh penyusun paket. Status Academy terlapor: **19.0.1.8.1** pada **8070**.

## Isi paket

1. `openapi.yaml` — **salinan kompatibilitas frontend** dari `openapi(3).yaml` yang diunggah. Anchor YAML yang namanya dipakai ulang diberi nama unik, dan alias terkait disesuaikan. **Data struktur hasil parse identik** dengan dokumen asli; endpoint, metode, role, dan schema tidak diubah.
2. [`academy-frontend-staging-handoff-20261127.md`](academy-frontend-staging-handoff-20261127.md) — matriks metode/role/HTTP, cuplikan respons yang disamarkan, serta status blocker per tanggal sumber.
3. [`../evidence/academy-frontend-staging-http-evidence-20261127.json`](../evidence/academy-frontend-staging-http-evidence-20261127.json) — evidence HTTP historis yang disanitasi.
4. [`academy-frontend-handoff-summary-20261127.md`](academy-frontend-handoff-summary-20261127.md) — ringkasan handoff bertanggal.

## Hal penting untuk frontend

- **GET HTTP 200: 35 request**; **GET HTTP 403: 6** (pembatasan role); **GET HTTP 422: 3** (`scope=semester` dengan semester fixture draft); **12 entri belum diuji HTTP**. Selain GET ada **4 POST login JSON-RPC sukses** melalui `/web/session/authenticate`.
- Pengujian login di dokumen ini menggunakan **`POST /web/session/authenticate`**, kemudian `GET /api/v1/auth/me`; **`POST /api/v1/auth/login` sendiri belum dibuktikan oleh paket ini**. Jangan anggap kedua cara login setara tanpa tes integrasi.
- Banyak respons 200 untuk akun siswa/guru uji berisi `data: []`; ini membuktikan akses route, **bukan** bahwa data jadwal atau tugas siswa demo sudah tampil.
- Akun uji `finance_staff` yang ditemukan tidak aktif. Rekap Wali Kelas dan jadwal siswa demo berisi juga belum terverifikasi lewat sesi akun terkait. Tidak ada akun/credential dalam paket.
- Operasi bisnis POST/PUT/PATCH/DELETE tidak diuji di staging pada handoff read-only ini. Implementasi frontend harus menguji alur tulis secara terpisah dengan izin.
- Gunakan **same-origin / reverse proxy** untuk API atau host staging ngrok dengan Basic Auth dan sesi Odoo yang sah. **JANGAN gunakan contoh server `http://localhost:8069`** dari metadata OpenAPI; 8069 adalah server utama terlindungi milik owner, bukan target staging.
- Metadata top-level `x-phase2-design-warning` pada sumber OpenAPI masih menyatakan '20 operasi design belum tersedia', namun parser menghitung **0 operasi dengan `x-implementation-status: design`** dan beberapa endpoint Fase 2 sudah dibuktikan HTTP 200. Ikuti matriks HTTP di dokumen handoff; tim backend perlu memperbaiki teks metadata usang tersebut pada dua salinan OpenAPI resmi.
- SPP historis masih aktif untuk kompatibilitas; tampilan Tagihan Sekolah baru harus memakai `academy/fees` berbasis item.

## Provenance dan validasi OpenAPI

**OpenAPI sumber resmi sebelum normalisasi anchor:** SHA-256 `bfc9be3a34f19ebde73b5b8a0da69f65d80b88f29f1a2bb63cf14ae1183b63d8` (sesuai evidence JSON dan laporan backend).

**Salinan di paket:** normalisasi *anchor YAML saja*, tanpa perubahan pada hasil parsing struktur. SHA-256 **berbeda** dari sumber resmi. Perbedaan ini memang disengaja agar import menggunakan PyYAML 6.0.3 tidak gagal pada nama anchor yang digunakan ulang. Validasi salinan menghasilkan **167 paths, 235 operations, 2020 referensi `$ref` internal valid**, dan `operationId` unik. Pembandingan hasil parse YAML sumber dengan parser yang mengizinkan anchor digunakan ulang vs salinan normal menunjukkan **struktur identik**.

**Tindak lanjut backend:** perbaiki penggunaan ulang anchor dan metadata usang pada **kedua** file canonical `openapi.yaml` dan `github_handoff/openapi.yaml` secara identik; uji parser/validator yang digunakan frontend; publikasikan SHA-256 canonical baru. Paket ini **tidak mengubah** repository atau staging Odoo.

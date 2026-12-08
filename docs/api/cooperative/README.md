# School Cooperative API Documentation

Folder ini disiapkan untuk dokumentasi kontrak API dan panduan integrasi frontend Vue.js dengan modul School Cooperative pada Odoo 19 Community.

## Current Status

<badge color="warning">Pending Official API Contract</badge>

OpenAPI resmi untuk modul Cooperative belum tersedia di folder ini.

Oleh karena itu, integrasi frontend dengan backend Cooperative belum boleh dilakukan berdasarkan asumsi atau menggunakan endpoint dari modul lain.

## Planned Documentation Structure

```text
cooperative/
├── README.md
└── openapi.yaml
```

File `openapi.yaml` akan ditambahkan setelah tim backend menyediakan kontrak API resmi yang telah disepakati.

## Implementation Restrictions

Sebelum kontrak API resmi tersedia:

1. Jangan membuat endpoint API berdasarkan asumsi.
2. Jangan menggunakan endpoint Academy atau Library sebagai pengganti API Cooperative.
3. Jangan mengarang request body, response schema, maupun parameter.
4. Jangan menghubungkan halaman frontend ke endpoint yang belum dikonfirmasi.
5. Jangan menganggap endpoint yang tercantum pada OpenAPI gabungan lama sebagai endpoint aktif.
6. Jangan menggunakan mock data sebagai bukti bahwa integrasi backend sudah berhasil.

## Required Backend Handoff

Sebelum integrasi frontend dimulai, tim backend perlu menyediakan:

- OpenAPI Specification resmi.
- Daftar endpoint yang telah diimplementasikan.
- Struktur request dan response.
- Informasi autentikasi dan otorisasi.
- Daftar role dan hak akses.
- Mekanisme CSRF untuk operasi mutasi.
- Contoh respons API.
- Informasi server atau staging untuk pengujian.

## Integration Status

| Requirement | Status |
|---|---|
| Official OpenAPI | Pending |
| API endpoint documentation | Pending |
| Authentication and authorization | Pending |
| Request and response schema | Pending |
| Frontend integration | Not started |
| End-to-end testing | Pending |

## Update Policy

README ini harus diperbarui setelah tim backend menyerahkan kontrak API resmi.

Setiap perubahan kontrak harus disinkronkan dengan OpenAPI dan dikonfirmasi sebelum digunakan dalam implementasi frontend.
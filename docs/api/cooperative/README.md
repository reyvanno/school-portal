# School Cooperative API Documentation (`school_koperasi` `19.0.1.3.0`)

Folder ini berisi kontrak API resmi modul **School Cooperative (`school_koperasi`)** pada Odoo 19 Community untuk integrasi frontend Vue.js.

## Kontrak Canonical

- Backend: addon Odoo `school_koperasi`.
- Versi addon staging aktif: `19.0.1.3.0` (terintegrasi dengan `school_academy 19.0.1.16.1` & `school_library 19.0.1.2.1`).
- OpenAPI: [`openapi.yaml`](openapi.yaml), versi `19.0.1.3.0` (`23` paths).
- SHA-256: `1654d16573980d2a6d9d2264fa63d8026959372d49474af0f246004b3e2bfcb7`.
- Status: **DEPLOYED TO STAGING** (`https://sizing-prodigy-canister.ngrok-free.dev`).

## Fitur Utama

- Katalog produk (`/api/v1/koperasi/catalog`, `/api/v1/koperasi/products`, `/api/v1/koperasi/products/{id}/image`)
- Pemesanan siswa & konfirmasi/pembatalan (`/api/v1/koperasi/orders`)
- Invoice & unduh PDF (`/api/v1/koperasi/orders/{id}/invoice/pdf`, `/api/v1/koperasi/invoices/{id}/pdf`)
- Pembayaran, pickup/validasi stok, dan preorder.

## Integration Status

| Requirement | Status |
|---|---|
| Official OpenAPI | Available (`openapi.yaml` `19.0.1.3.0`) |
| Staging Deployment | Deployed (`19.0.1.3.0`, live `200 OK`) |
| Frontend Module | Implemented (`src/modules/cooperative/`) |

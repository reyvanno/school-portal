# API Documentation

Folder ini berisi dokumentasi kontrak API (OpenAPI) dan panduan integrasi frontend Vue.js dengan backend Odoo 19 Community.

Dokumentasi dipisahkan berdasarkan modul backend agar implementasi frontend menggunakan kontrak API yang sesuai dengan modul terkait.

## Module Documentation

| Module | Documentation | Status |
|---|---|---|
| Academy | `./academy/` | Dokumentasi tersedia (`19.0.1.16.1`, OpenAPI `2.11.0-academy.p1p2p3p4p5.koperasi.1`) |
| Library | `./library/` | Dokumentasi tersedia (`19.0.1.2.1`, OpenAPI `2.1.0`) |
| Cooperative | `./cooperative/` | Dokumentasi tersedia (`19.0.1.3.0`, OpenAPI `19.0.1.3.0`) |

## Status Deployment Staging 3 Modul

- Ketiga modul telah diintegrasikan dan dideploy ke staging (`https://sizing-prodigy-canister.ngrok-free.dev`, PostgreSQL 16.16):
  - **Academy:** `19.0.1.16.1` — [`academy/openapi.yaml`](academy/openapi.yaml) (`2.11.0-academy.p1p2p3p4p5.koperasi.1`)
  - **Library:** `19.0.1.2.1` — [`library/openapi.yaml`](library/openapi.yaml) (`2.1.0`)
  - **Cooperative:** `19.0.1.3.0` — [`cooperative/openapi.yaml`](cooperative/openapi.yaml) (`19.0.1.3.0`)
- Kandidat lama tetap di [`candidates/`](candidates/README.md) untuk provenance; jangan gunakan sebagai kontrak aktif Academy.
- Status clone, staging, dan runtime tetap dibaca terpisah pada README/integration-notes tiap modul.

## Documentation Structure

```text
api/
|-- README.md
|-- academy/
|   |-- openapi.yaml        # canonical Academy contract
|   |-- README.md
|   |-- CHANGELOG.md
|   |-- integration-notes.md
|   |-- handoff/             # integration handoffs and revision reports
|   |-- evidence/            # sanitized, dated evidence only
|   `-- archive/             # historical contracts and source documents
|-- candidates/              # preserved non-canonical OpenAPI versions/copies
|-- library/
`-- cooperative/

../archive/                 # preserved duplicate/source/handoff artifacts
```

Academy document pointers: [frontend integration handoff](academy/handoff/frontend-integration-handoff.md), [backend change handoff](academy/handoff/backend-change-handoff.md), [revision result](academy/handoff/revision-result.md), [evidence index](academy/evidence/README.md), and [archive index](academy/archive/README.md).

## Integration Guidelines

Sebelum mengimplementasikan fitur frontend yang terhubung dengan backend:

1. Identifikasi modul backend yang menyediakan fitur tersebut.
2. Baca `README.md` pada folder modul terkait.
3. Periksa kontrak API pada file `openapi.yaml`.
4. Baca dokumen handoff untuk memahami aturan integrasi, autentikasi, otorisasi, parameter, dan format respons.
5. Pastikan endpoint yang digunakan benar-benar tersedia pada runtime backend.
6. Implementasikan integrasi menggunakan API client bersama yang sudah tersedia di frontend.
7. Tangani kondisi loading, empty state, error, autentikasi, dan hak akses.

## Important Notes

- OpenAPI merupakan dokumentasi kontrak API, bukan bukti bahwa seluruh endpoint sudah aktif di server.
- Bedakan endpoint yang sudah diimplementasikan dengan endpoint berstatus desain atau belum tersedia.
- Jangan membuat endpoint, parameter, request body, maupun response schema berdasarkan asumsi.
- Jangan menggunakan mock data sebagai pengganti respons API produksi tanpa persetujuan.
- Jangan mengirim identitas pengguna secara manual jika backend mengambil identitas dari sesi autentikasi.
- Perubahan kontrak API harus dikonfirmasi dengan tim backend sebelum dokumentasi diperbarui.

## For AI Coding Agents

Sebelum melakukan perubahan kode yang berkaitan dengan integrasi API:

- Baca dokumentasi modul yang relevan terlebih dahulu.
- Gunakan OpenAPI sebagai referensi struktur endpoint dan skema data.
- Gunakan dokumen handoff sebagai referensi aturan implementasi dan batasan integrasi.
- Jangan menganggap seluruh endpoint di OpenAPI sudah tersedia.
- Jika terdapat ketidaksesuaian antara dokumentasi dan respons server, hentikan asumsi implementasi dan laporkan perbedaannya untuk diverifikasi bersama tim backend.

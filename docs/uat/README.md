# Backend UAT 30 November 2026

## Dokumen

- [Akun UAT](accounts.md): alias, role, dan status deployment tanpa nilai kredensial.
- [Data demo](demo-data.md): cakupan fixture dan batas pengujiannya.
- [Evidence HTTP](http-evidence.json): 31 pemeriksaan HTTP tersanitasi.
- [Audit kesiapan frontend](frontend-readiness-audit.md): pemetaan evidence backend ke implementasi Vue.

## Batas penggunaan

Akun dan fixture dilaporkan **DEPLOYED**. Backend melaporkan 8/8 sesi login dan 31/31 request HTTP sesuai ekspektasi. Semua HTTP GET dan response role-scoped pada evidence adalah hasil backend; dokumen ini tidak menyatakan UAT Vue/browser selesai. Status Vue/browser, PDF melalui browser, dan seluruh operasi mutasi tetap **NOT_VERIFIED** kecuali ada bukti spesifik yang menyatakan sebaliknya.

Kredensial, token, cookie, dan Basic Auth tidak disimpan dalam dokumentasi ini. Penyerahan kredensial UAT mengikuti kanal privat yang disetujui.

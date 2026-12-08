# Handoff semester, file submission dan penugasan guru

## Delta integrasi frontend 2.4.0 — kandidat clone

Bagian ini menggantikan keterangan kemampuan upload dan DTO lama di bawah. Gunakan satu-satunya kontrak frontend, [OpenAPI Academy](../openapi.yaml) versi **2.4.0**, kandidat addon `19.0.1.10.0`. Hasil per kebutuhan, SHA dan batas verifikasi ada pada [revision result](revision-result.md). Belum ada bukti deployment staging untuk kandidat ini.

| Kebutuhan client | Operasi / perilaku yang dipakai |
| --- | --- |
| Aktivitas guru | GET/POST `/api/v2/academy/learning-assignments`, GET/PATCH/DELETE `/{assignment_id}` dan POST `/{assignment_id}/publish`. Buat pada load efektif milik guru, sertakan semester untuk load sepanjang tahun. PATCH komponen/jenis/max hanya draft; DELETE draft tanpa histori. |
| Katalog dan bobot | GET `/api/v2/academy/assessment-components?subject_id=...` dan GET assessment-policies. Label/code/sequence tersedia. Bobot master dan policy tetap admin. Enam kategori adalah label komponen terkelola; `assignment_type` tetap homework/quiz/project/practicum, UTS/UAS dapat memakai quiz dengan component_id yang sesuai. |
| Gradebook | GET gradebooks list/detail; student/class/subject labels, metadata komponen, score_is_set dan summary_only tersedia. `null` berarti belum lengkap/unconfigured, bukan nilai nol. Mesin mean/manual dan normalisasi existing dipakai. |
| Filter | Gunakan parameter yang dideklarasikan per resource: academic_year_id, semester_id, class_id, subject_id, teaching_assignment_id, student_id, state, search, page/per_page. ID valid yang tidak ada/di luar scope memberi daftar kosong; semester tugas tetap mengikuti aturan TASK-01 (404 bila semester tidak tersedia). Filter subject rapor menyaring keberadaan baris, bukan proyeksi nilai. |
| Detail rapor | V1 diperkaya sesuai izin kelas existing; V2 full official report untuk siswa pemilik published/locked, wali efektif, admin sesuai scope existing. Guru mapel V2 tetap memakai gradebook, bukan full report. Jangan menyimpulkan akses V1 dan V2 identik. |
| Catatan dan review wali | PATCH `/api/v2/academy/report-cards/{report_id}/homeroom-note` dengan `{note, reason}`; POST `.../review` dengan `{reason}`. Hanya draft/generated, alasan wajib. Field review_history berisi actor/waktu/alasan. Finalize/publish tetap admin, review bukan persetujuan final. |
| Histori rapor | GET `.../{report_id}/revisions` untuk snapshot publikasi dan GET `.../{report_id}/revision-logs` untuk audit koreksi existing. Keduanya paginated, izin sama dengan detail V2. Legacy tanpa snapshot tetap array kosong; jangan membuat versi semu di client. |
| Histori submission | GET files existing kini memuat content, submitted_at UTC, actor_user_id, is_late dan reason asli. Submission guru memuat student_name/class_name dari parent yang sudah diotorisasi. |
| Absensi | GET `/api/v1/academy/attendance/sessions/{session_id}/students` adalah roster eligible termasuk status null (belum ditandai). records existing tetap hanya yang ditandai. POST `.../submit` dengan `{}` mewajibkan roster lengkap; 409 bila belum lengkap/terkunci. POST `.../reopen` dengan `{reason}` hanya admin Academy. Tidak ada default absent otomatis. |
| Wali/monitoring | Filter students/class-enrollments untuk roster kelas, gradebooks untuk ringkasan nilai, GET `/api/v2/academy/gradebook-monitoring?semester_id=...` untuk matriks kelengkapan. Status missing berarti belum ada gradebook yang dapat dibaca dalam scope, bukan klaim keberadaan data di luar scope. Wali tidak mendapat akses file submission guru lain. |

Audit `review_history` internal hanya untuk wali efektif/admin. Siswa menerima array kosong dan catatan resmi `homeroom_notes` pada rapor terbit, tanpa isi draft note yang pernah diganti.

Seluruh mutation JSON tetap memakai sesi dan CSRF existing: ambil token dari `GET /api/v1/auth/me`, sertakan query `csrf_token` pada request JSON serta header existing; token hanya di memori, tidak dilog. Untuk multipart, pertahankan field form `csrf_token`, biarkan browser membuat boundary dan tangani respons non-JSON transport.

Upload sekarang fail-closed. Default 5 file/10 MiB per file/25 MiB total, dengan validasi konfigurasi dan cap 20 file/25 MiB per file/100 MiB total. Scanner unavailable/reject dan struktur invalid menghasilkan 422 tanpa revisi/attachment baru. `scan_status=unscanned` pada file lama berarti unduhan 403 sampai admin menjalankan scan resmi; jangan menampilkan tautan tersebut sebagai file siap unduh. `clean` terikat digest bytes; token attachment tidak menggantikan scope sesi. UI tidak boleh menawarkan scanner bypass. Runtime scanner nyata belum tersedia pada lingkungan pengujian ini.

Fixture clone memakai namespace `school_portal_frontend_uat.frontend_revision_20261203_*`; mapping final ada di `frontend-revision-uat-fixture-evidence.json`. Semua akun existing dipertahankan. Histori 1/3/6/6 tidak dibangun ulang; tugas baru hanya periode saat ini. Dashboard agregat tidak dibuat. Vue build/browser/proxy/ngrok dan deployment **NOT_RUN**.

Repo Vue resmi NOT_AVAILABLE. Gunakan hasil HTTP clone dan OpenAPI untuk integrasi; acceptance browser masih NOT_RUN.

Koreksi release gate 3 Desember: GET/POST `assignments/{id}/my-submission/files` mencari identitas siswa pemilik dari sesi. Guru/admin tanpa submission sendiri mendapat 404; baca melalui `submissions/{id}/files` sesuai izin. Default batas file dapat diubah operator lewat tiga parameter server; sinkronkan konfigurasi frontend, jangan menganggap `5` sebagai batas kontrak immutable. Respons konflik workflow adalah 409; CSRF framework 400 dan proxy 413 dapat berupa HTML. Signature file tidak menjamin dokumen valid atau bebas malware. Kandidat manifest 19.0.1.9.0 belum diterapkan ke staging.

Contoh integrasi browser (nilai token hanya di memori, jangan dilog):

```javascript
const me = await fetch('/api/v1/auth/me', { credentials: 'include' });
const form = new FormData();
form.append('csrf_token', me.headers.get('X-CSRF-Token'));
for (const file of selectedFiles) form.append('files', file, file.name);
form.append('content', note);
form.append('reason', revisionReason);
const uploaded = await fetch(`/api/v2/academy/assignments/${assignmentId}/my-submission/files`, {
  method: 'POST', credentials: 'include', body: form,
});
// Browser menetapkan Content-Type/boundary. Tangani non-JSON sebelum parse.
if (!(uploaded.headers.get('content-type') || '').includes('application/json')) {
  throw new Error(`Upload ditolak transport: ${uploaded.status}`);
}
const result = await uploaded.json();
if (!uploaded.ok) throw new Error(result.error?.message || 'Upload gagal');
// Guru/admin:
const history = await fetch(`/api/v2/academy/submissions/${submissionId}/files`, {
  credentials: 'include',
});
```

Gunakan API base/origin deployment existing; contoh relative URL mengasumsikan proxy same-origin. Basic Auth/ngrok tetap konfigurasi privat operator. Jangan menaruh header Basic Auth atau token permanen pada download_url. Rencana lengkap: `academy-uat-extension-plan.md`, `academy-uat-coverage-matrix.md`, `academy-predeploy-deployment-plan.md`.

## Semester dan tugas siswa

GET /api/v1/academy/semesters?page=1&per_page=100. Ambil seluruh halaman sampai meta.total terpenuhi. API mengurutkan date_start/date_end/id untuk siswa. Label Semester 1 dst berdasarkan seluruh daftar, bukan per halaman. Default pilih periode yang memuat hari sekolah, atau histori terakhir. Kosong berarti empty state tanpa fallback global. Reset cache/pilihan saat user berganti. Gunakan ID master.

Scope mengikuti overlap enrolled/transferred/completed dan tanggal hingga hari ini. Enrollment archived diperiksa. Withdrawn perlu bukti lifecycle konfirmasi enrolled; draft langsung withdrawn tidak menjadi dasar histori. Date boundary inklusif. Tanggal fields.Date.context_today memakai timezone konteks/user; selaraskan dengan timezone sekolah.

GET /api/v1/academy/assignments?semester_id=ID atau GET /api/v2/academy/learning-assignments?semester_id=ID memakai semester penilaian, dengan fallback semester load. Tanpa filter perilaku lama tetap. Invalid integer 422, ID di luar scope 404. Dropdown tidak memperluas audience dan tidak mengubah syarat submit.

## Pengumpulan dan pembacaan karya

JSON lama tetap tersedia. POST v1 assignments/{id}/submit menerima content; PUT v2 learning-assignments/{id}/my-submission menerima content dan revision_reason opsional.

POST /api/v2/academy/assignments/{id}/my-submission/files memakai multipart FormData, field files diulang untuk tiap file, csrf_token valid, content dan reason opsional. Biarkan browser menetapkan boundary. credentials include mengikuti sesi Odoo. Default maksimal 5 file, 10 MiB/file, 25 MiB total. Tipe PDF,DOC/DOCX,XLS/XLSX,PPT/PPTX,JPG/JPEG,PNG. Server otoritatif atas batas dan signature.

201 success/data berisi submission_id dan revisions[]. Setiap revisi mempunyai id, number, content, files[]. Metadata file id/name/mimetype/size/download_url. Catatan file-only memakai placeholder server [File submission]. Read-back siswa melalui GET pada route files tersebut; guru pengampu efektif/admin melalui GET /api/v2/academy/submissions/{id}/files. Unduh download_url memakai sesi, tanpa token permanen. Wali kelas tidak otomatis memperoleh akses karya/file.

Invalid file/size 422, CSRF 400, tanpa sesi 401, akses 403 atau data tidak tersedia 404. Closed/graded/placement berakhir ditolak sesuai workflow. Re-submit membuat revisi baru dan mempertahankan file lama. Cegah double-click dan read-back setelah timeout sebelum retry. Satu submission per siswa/tugas.

Grading existing POST /api/v2/academy/submissions/{id}/grade JSON {score: 0, feedback: string}; skor nol valid. Pending berarti belum mengumpulkan. Refresh state/feedback setelah penilaian.

## Pilihan guru dan distribusi

GET /api/v1/academy/teaching-assignments dengan pagination memberi konteks beban. Pilih kelas dan mapel dari penugasan yang sesuai, simpan teaching_assignment_id. Jangan membentuk teacher_id/class_id/subject_id bebas. Daftar existing dapat memuat histori; backend create memvalidasi efektivitas.

POST /api/v2/academy/learning-assignments JSON {teaching_assignment_id: integer, title: string, due_at: ISO8601, semester_id?: integer}. Load tahunan membutuhkan semester_id. Publish memakai POST /api/v2/academy/learning-assignments/{id}/publish dan CSRF. Satu tugas untuk satu konteks kelas/mapel, penerima enrolled efektif saat publish dengan submission berbeda. Masuk setelah publish tidak menambah penerima retroaktif. Admin mengatur kompetensi, penugasan dan jadwal. Team-teaching dan broadcast lintas kelas memerlukan task terpisah.

## Checklist UAT

- Siswa berbeda angkatan, tanpa enrollment, tiga/enam semester, gap, date boundary, transfer, semua halaman, search/detail, akun berganti.
- Teks/file, revisi, dua siswa, guru pengampu, guru kelas lain, direct attachment ID, invalid CSRF, oversized/corrupt file, nilai nol dan closed/graded.
- Dua siswa per rombel, guru multi-rombel/mapel, guru lain mapel sama, draft/publish berulang, jadwal konflik dan penugasan kedaluwarsa.
- Empty/error/loading, reset pilihan, session download dan halaman data. GUI NOT_RUN.

Teruskan root/mirror OpenAPI, changelog API, handoff ini, laporan hasil dan bukti tersanitasi. Data nyata, cookie dan log mentah tetap privat.

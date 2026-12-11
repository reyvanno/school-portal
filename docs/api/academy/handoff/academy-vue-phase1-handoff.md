# Handoff Vue — kompetensi dan jadwal Academy Fase 1

Handoff desain Vue Fase 2 yang dirujuk tidak disertakan. Status API untuk tugas, submission, gradebook, dan rapor harus mengikuti [`../openapi.yaml`](../openapi.yaml) dan bukti runtime bertanggal, bukan status lama dalam dokumen ini.

**Status 17 November 2026:** Fase 1 beserta `GET /api/v2/academy/my-schedule` telah terpasang pada staging 8070. Bukti deployment ada di `docs/academy-phase1-v2-staging-deployment.md`. Kedua OpenAPI identik; versi `2.1.0-phase2-design` menambahkan operasi Fase 2 yang **belum tersedia di runtime**.

## Endpoint dan kompatibilitas

Semua route v1 jadwal, penugasan, pengecualian, serta `my-schedule` tetap tersedia dengan payload lama. `GET /api/v1/academy/my-schedule` menentukan jadwal siswa dari enrollment efektif, guru dari sesi/assignment dan substitusi, serta wali melalui `view=homeroom&class_id=...` dengan pemeriksaan wali aktif. Vue lama boleh tetap memakai v1 selama migrasi.

| UI baru | Endpoint v2 | Role |
| --- | --- | --- |
| Kompetensi guru | `GET/POST /api/v2/academy/teacher-competencies`, `GET/PATCH .../{record_id}` | admin tulis, guru baca miliknya |
| Penugasan berperiode | `GET/POST /api/v2/academy/teaching-assignments`, `GET/PATCH .../{record_id}` | admin tulis, guru baca miliknya |
| Slot dengan ruang | `GET/POST /api/v2/academy/schedule-slots`, `GET/PATCH .../{slot_id}` | admin akademik/sistem |
| Jadwal pribadi dengan ruang | `GET /api/v2/academy/my-schedule` | siswa, guru mapel, wali untuk `view=homeroom` |

Kompetensi memuat `teacher_id`, `subject_id`, `major_id` (wajib bagi mapel produktif), `grade_level` opsional, `date_start`, `date_end`, dan `active`. Mapel produktif hanya berlaku pada jurusan di `school.subject.allowed_major_ids`; mapel umum tanpa daftar jurusan berlaku lintas jurusan **hanya bagi guru yang memiliki kompetensi mapel tersebut**. Penugasan v2 memuat `valid_from` dan `valid_to`. Slot v2 menambah `room_id` wajib saat create; bentrok guru, kelas, dan ruangan pada waktu/periode sama ditolak. Revisi slot memakai `effective_date` dan mempertahankan riwayat.

Contoh **schema desain, belum respons HTTP terverifikasi**:

```json
{"teacher_id":17,"subject_id":5,"major_id":2,"grade_level":"10","date_start":"2026-07-01","date_end":"2027-06-30"}
```

```json
{"teaching_assignment_id":101,"semester_id":20,"room_id":3,"weekday":0,"slot_number":1,"start_time":"08:00","end_time":"09:00","valid_from":"2026-07-01","valid_to":"2026-12-31"}
```

Daftar memakai `page`/`per_page` 1–100 dan `meta`. Respons sukses `{success:true,data,meta?}`; kesalahan `{success:false,error:{code,message}}`. Kode utama: 401 tanpa sesi, 403 di luar role, 404 ID tak terlihat, 409 bentrok, 422 validasi. Semua mutasi menggunakan cookie sesi Odoo dan CSRF sesuai alur v1. Siswa tidak mengirim `student_id` untuk memilih jadwal; wali tidak otomatis mengajar seluruh mapel kelasnya. Setelah perubahan enrollment, assignment, substitusi, atau wali, invalidasi cache jadwal terkait.

Insomnia kini memuat 15 operasi v2 dan contoh respons jadwal v2 dari HTTP clone yang disanitasi; mutasi tetap diarahkan ke clone 8072. Browser Vue asli belum tersedia untuk diuji.

## Jadwal guru dan siswa dengan ruangan

Panggil `GET /api/v2/academy/my-schedule?scope=today&date=2026-11-17` dengan cookie sesi Odoo. Identitas siswa/guru diambil dari sesi; jangan kirim `student_id` atau `teacher_id`. Untuk wali kelas, tambahkan `view=homeroom&class_id=<ID rombel binaan>`; wali hanya dapat memilih kelas dan periode yang diwakilinya. GET tidak memerlukan token CSRF. Endpoint pengelolaan slot v2 tetap hanya untuk admin.

Respons lengkap berikut berasal dari HTTP clone `smk_academy_phase1_verify_20261126` untuk Dini Lestari pada 17 November 2026 (identitas fiktif):

```json
{"success":true,"data":[{"id":48,"teaching_assignment_id":296,"class_id":1339,"class_name":"X AKL 1 — Simulasi","teacher_id":1020,"teacher_name":"Dini Lestari — Guru Akuntansi","subject_id":425,"subject_name":"Dasar Akuntansi dan Keuangan Lembaga","academic_year_id":329,"semester_id":605,"weekday":1,"slot_number":1,"start_time":"08:00","end_time":"09:00","valid_from":"2026-07-01","valid_to":"2026-12-31","status":"scheduled","previous_slot_id":null,"date":"2026-11-17","effective_teacher_id":1020,"effective_teacher_name":"Dini Lestari — Guru Akuntansi","occurrence_status":"scheduled","room_id":4,"room_name":"Laboratorium Akuntansi AKL"}],"meta":{"start":"2026-11-17","end":"2026-11-17","total":1,"timezone":"Asia/Jakarta"}}
```

Untuk slot lama tanpa ruangan, **kedua field tetap ada dengan nilai `null`**: `"room_id":null,"room_name":null`. Vue dapat menampilkan `room_name` bila ada, dan label “Ruangan belum ditetapkan” bila `null`. `GET /api/v1/academy/my-schedule` tetap memakai DTO lama tanpa kedua field itu. Setelah admin merevisi ruangan/jam, guru dan siswa pada kelas efektif menerima ID versi slot yang sama; invalidasi cache jadwal setelah perubahan penugasan, substitusi, enrollment, atau slot.

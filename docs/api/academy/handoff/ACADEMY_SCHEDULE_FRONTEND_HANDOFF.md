# Handoff Academy kumulatif prioritas 1–2

Kandidat review **19.0.1.13.0**, kontrak **2.7.0-academy.p1p2.1**. Baseline profil 19.0.1.12.0 dan ZIP integrasi PG16 tetap terpisah. Belum deployment. OpenAPI kandidat berada di `academy-schedule-candidate-20261213/openapi.yaml`; jangan mengganti kontrak integrasi tiga modul 2.6.0 dengan asumsi keduanya identik.

## Endpoint yang digunakan

`GET /api/v1/academy/my-schedule` dan `/api/v2/academy/my-schedule` diperluas; tidak ada endpoint jadwal pribadi baru. Gunakan sesi Odoo `session_id` dengan `credentials: 'include'`. GET tidak memerlukan CSRF; kebijakan mutasi dan CSRF existing tidak berubah. Identitas siswa/guru diturunkan dari sesi, bukan parameter klien.

| Parameter | Aturan |
| --- | --- |
| academic_year_id | ID positif, maksimum 2147483647; harus ada dalam histori enrollment/penugasan/pengganti pengguna |
| scope | `today`, `week`, `semester`, `year`; default `week`, atau `year` bila academic_year_id diberikan |
| date | YYYY-MM-DD untuk today/week/semester; ditolak untuk year; wajib berada dalam academic_year_id bila filter tahun diberikan |
| page | Default 1; maksimum 2147483647 |
| per_page | Default 20; 1–100 |
| view | Default `teaching`; `homeroom` tetap memerlukan penugasan wali aktif hari ini dan pada tanggal jadwal |
| class_id | Hanya untuk view=homeroom; harus rombel binaan pengguna |

Contoh: `GET /api/v2/academy/my-schedule?academic_year_id=42&scope=year&page=1&per_page=100`. ID 42 hanya ilustrasi; gunakan ID tahun ajaran yang tersedia melalui master kalender existing dan berhak diakses pengguna. Respons aktual sintetis beserta ID valid saat tes disertakan dalam ZIP sebagai `docs/actual-schedule-responses.json`.

Master kalender tetap menggunakan `GET /api/v1/academy/academic-years` dan `GET /api/v1/academy/semesters`, dengan pagination existing. Keterlihatan master tahun tidak otomatis memberikan akses jadwal tahun tersebut: endpoint pribadi memverifikasi histori pengguna secara terpisah. Contoh ringkas respons aktual siswa dan guru juga tersedia di `ACADEMY_SCHEDULE_HTTP_EXAMPLES.json`.

Tanpa parameter baru, today/week/semester mempertahankan bentuk row dan meta lama. V1 legacy tidak menambahkan ruang; V2 tetap memuat ruang. Menambahkan academic_year_id, page, atau per_page mengaktifkan pagination dan row lengkap pada kedua versi. Scope year wajib academic_year_id; batas kalender 732 hari inklusif. Urutan stabil `date,start_time,id`; total adalah jumlah occurrence/cancellation setelah seluruh filter akses dan tanggal, bukan jumlah slot berulang.

## Makna data

Setiap row adalah proyeksi slot berulang pada satu tanggal, bukan pembuatan `school.attendance.session`. Row memuat ID/nama tahun ajaran, semester dan jenisnya, tanggal, weekday (0 Senin–6 Minggu), kelas, mata pelajaran, guru asal, guru efektif, sesi, waktu lokal Asia/Jakarta, ruang nullable, slot, periode berlaku, serta rantai revisi `previous_slot_id`.

`teacher_id/name` adalah guru asal slot historis. Tampilan guru pada tanggal tersebut memakai `effective_teacher_id/name`; substitusi ditandai `occurrence_status=substitute`. `recurrence` menjelaskan pola sumber; `occurrence_key=slot_id:date` adalah key tampilan stabil. `record_type=dated_occurrence` berarti proyeksi tanggal, bukan bukti kelas benar-benar telah terlaksana.

Pembatalan existing muncul sebagai `record_type=cancellation`, `occurrence_status=cancelled`, `is_teaching_session=false` dan guru efektif null. Jangan membuat sesi atau menghitungnya sebagai pertemuan. Alasan internal pengecualian null untuk siswa/guru, hanya admin akademik/sistem dapat melihatnya melalui konteks yang berwenang.

Tanggal di luar slot, semester, tahun, enrollment, penugasan, dan jeda antarsemester tidak menghasilkan row. Model existing tidak menyediakan master hari libur nasional; backend memakai pembatalan yang dicatat admin, tidak mengarang kalender libur. Sekolah harus mencatat pembatalan hari libur melalui mekanisme pengecualian existing agar tanggal tersebut ditandai bukan pertemuan.

Histori mengikuti enrollment pada tanggal bersangkutan, termasuk perpindahan rombel. Penugasan/teacher yang diarsipkan sekarang tetap ditampilkan pada tanggal lampau yang valid. Tanggal hari ini dan masa depan tetap mensyaratkan guru dan penugasan aktif. Revisi slot/penugasan tidak menimpa identitas historis; tidak ada perubahan ORM lintas addon atau ACL.

## Integrasi Vue 3

```js
import { ref } from 'vue'

export function useAnnualSchedule() {
  const rows = ref([]), busy = ref(false), error = ref(null)
  let controller
  async function load(academicYearId) {
    controller?.abort()
    const owned = new AbortController()
    controller = owned
    busy.value = true
    error.value = null
    rows.value = []
    const collected = []
    try {
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({
          academic_year_id: String(academicYearId), scope: 'year',
          page: String(page), per_page: '100'
        })
        const response = await fetch(`/api/v2/academy/my-schedule?${query}`, {
          credentials: 'include', signal: owned.signal
        })
        const body = await response.json()
        if (!response.ok) throw new Error(body.error?.message || `HTTP ${response.status}`)
        collected.push(...body.data)
        if (page >= body.meta.total_pages) break
      }
      if (controller === owned) rows.value = collected
    } catch (e) {
      if (e.name !== 'AbortError' && controller === owned) error.value = e.message
    } finally {
      if (controller === owned) busy.value = false
    }
  }
  const cancel = () => controller?.abort()
  return { rows, busy, error, load, cancel }
}
// v-for key: row.occurrence_key
// Teacher label: row.effective_teacher_name; cancellation label: 'Dibatalkan'
// Treat date as a local calendar date; avoid UTC conversion shifting the day.
```

Pagination bukan snapshot transaksi lintas request; jika admin merevisi jadwal ketika beberapa halaman sedang diambil, muat ulang seluruh halaman. Untuk kalender besar UI boleh mengambil satu halaman dan memakai `meta.total_pages`. Gunakan API base URL konfigurasi frontend dan origin/HTTPS existing; contoh relative URL mengasumsikan proxy yang telah diotorisasi.

## Permission dan error

Siswa hanya histori enrollment sendiri; guru hanya load sendiri atau pengganti efektif. Homeroom tidak memperluas jadwal pribadi guru secara otomatis. Admin tetap memakai endpoint administrasi existing untuk membaca/mengelola slot; endpoint pribadi memerlukan identitas akademik tertaut. Identitas ganda siswa/guru ditolak agar tidak memilih role secara ambigu.

401 sesi tidak valid; 403 role/identitas atau rombel binaan tidak sah; 404 tahun tidak tersedia atau tidak berwenang (pesan sama); 422 parameter tidak dikenal/duplikat/invalid, rentang tanggal salah, atau semester tidak tersedia. Tahun yang berwenang tetapi tidak memiliki slot menghasilkan 200, data kosong dan total_pages=0. Jangan mengirim student_id, teacher_id atau user_id.

## Profil prioritas 1 dan bukti tes

Gunakan [handoff profil](ACADEMY_PROFILE_FRONTEND_HANDOFF.md) untuk biodata, foto privat, multipart, CSRF, batas gambar dan scanner fail-closed; source fitur tersebut dipertahankan. Kontrak kandidat ini juga mencakup seluruh perubahan P1.

Hasil tes aktual, jumlah kasus, hash source, provenance source saat install/upgrade/runtime, cleanup, validasi respons OpenAPI dan hash ZIP dicatat pada `ACADEMY_SCHEDULE_IMPLEMENTATION_RESULT.json`. Log mentah hanya berada pada lab sintetis lokal; cookie, password dan token CSRF tidak dikemas. Paket memuat contoh respons sintetis, bukan data siswa asli.

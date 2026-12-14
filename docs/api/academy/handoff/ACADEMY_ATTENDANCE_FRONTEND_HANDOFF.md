# Handoff riwayat kehadiran — kandidat kumulatif P1–P3

Academy `19.0.1.14.0`, OpenAPI `2.8.0-academy.p1p2p3.1`.
Baseline P1–P2 `19.0.1.13.0`; kandidat review terpisah, belum dideploy.

## Endpoint dan kompatibilitas

`GET /api/v1/academy/attendance/my` memakai sesi `res.users` siswa sendiri.
Response tetap `{success:true,data:[...],meta:{page,per_page,total}}`.
Tujuh field lama (`id`, `session_id`, `student_id`, `enrollment_id`, `status`,
`reason`, `marked_by_id`) dipertahankan. Urutan tetap `id desc`, deterministik;
urutan ID tidak selalu sama dengan tanggal pelajaran untuk impor/backfill.
`GET /api/v1/academy/attendance/my/recap?semester_id=...` tetap tersedia tanpa
perubahan aturan agregasi.

| Query | Perilaku |
| --- | --- |
| `date` | Tanggal sesi persis, YYYY-MM-DD |
| `date_from`, `date_to` | Batas tanggal sesi inklusif, dapat salah satu |
| `academic_year_id`, `semester_id` | Integer positif; relasi slot historis |
| `status` | `present`, `excused`, `sick`, `absent` |
| `page`, `per_page` | Default 1/20; maksimum 100 record per halaman |

Filter diinterseksikan (AND). ID tahun/semester valid tetapi tidak cocok
menghasilkan halaman kosong, termasuk kombinasi tahun-semester berbeda.
Parameter tidak dikenal/duplikat/kosong, status salah, integer nonpositif,
tanggal tidak valid dan rentang terbalik menghasilkan 422. Jangan kirim
`student_id`, `teacher_id`, `user_id`, atau role; identitas berasal dari sesi.
Tanpa sesi 401; akun tanpa profil siswa 403. Halaman di luar hasil tetap 200
dengan `data:[]` dan total sesuai filter. Tidak ada endpoint guru baru.

## Detail setiap record

| Field | Sumber/arti |
| --- | --- |
| `id` | ID record kehadiran, bukan ID sesi |
| `date`, `session_id` | Tanggal dan ID sesi pencatatan existing |
| `subject_id`, `subject_name` | Mata pelajaran dari slot sesi |
| `teacher_id`, `teacher_name` | Guru efektif yang tersimpan pada sesi; termasuk guru pengganti |
| `class_id`, `class_name` | Kelas slot sesi, bukan current class profil siswa |
| `slot_id` | ID jadwal mingguan berversi yang dirujuk sesi |
| `slot_number` | Nomor jam/slot pelajaran, bukan hitungan urut pertemuan |
| `start_time`, `end_time` | HH:mm, waktu lokal sekolah Asia/Jakarta; akhir hari boleh `24:00` |
| `status`, `status_label` | Hadir/present, Izin/excused, Sakit/sick, Alfa/absent |
| `reason` | Keterangan kehadiran existing yang memang ditampilkan kepada siswa |
| `academic_year_id`, `academic_year_name` | Tahun ajaran slot historis |
| `semester_id`, `semester_name` | Semester slot historis |
| `exception_id` | ID pengecualian sesi pengganti, atau null |

Semua field konteks tambahan dikirim eksplisit, bernilai null bila relasinya
tidak tersedia. Jangan mengganti null dengan kelas/guru/tahun current.
Record normal diwajibkan ORM memiliki sesi/enrollment/slot; konteks required
yang hilang diuji dengan record virtual ORM legacy tanpa melonggarkan constraint
database. Legacy optional reason/marked_by/exception kosong diuji melalui HTTP.
Nama adalah label terkini dari entitas historis yang dirujuk, bukan snapshot
ejaan nama ketika absen dicatat. Jadwal revisi membuat slot baru; sesi lama
tetap menunjuk versi lama. Tidak mengarang tanggal libur, jadwal atau guru.
Catatan exception, audit perubahan dan alasan reopen tidak ikut response siswa.
`reason` existing bukan kolom catatan internal terpisah; jangan memasukkan
catatan rahasia ke kolom tersebut dalam workflow pencatatan existing.

Riwayat berisi record yang sudah ditandai. Rekap menghitung semua sesi yang
relevan terhadap enrollment efektif dalam semester, termasuk `unmarked`.
Bandingkan seluruh halaman dengan filter semester sama: jumlah tiap status
sama dengan rekap; `jumlah record + unmarked = total_sessions` untuk data yang
memenuhi invariant enrollment/sesi existing. Filter status/tanggal tambahan
memperkecil history dan tidak mengubah definisi rekap semester.

## Contoh Vue 3

Gunakan origin konfigurasi frontend; autentikasi dan Basic Auth deployment
mengikuti konfigurasi existing. Tidak menyimpan password/token di composable.
GET tidak mengubah data dan tidak memerlukan CSRF mutation token.

```js
import { ref, onBeforeUnmount } from 'vue'

export function useAttendanceHistory(apiOrigin) {
  const rows = ref([])
  const meta = ref({ page: 1, per_page: 20, total: 0 })
  const busy = ref(false)
  const error = ref(null)
  let controller

  async function load(filters = {}) {
    controller?.abort()
    const current = new AbortController()
    controller = current
    busy.value = true
    error.value = null
    try {
      const url = new URL('/api/v1/academy/attendance/my', apiOrigin)
      for (const [key, value] of Object.entries(filters)) {
        if (value !== '' && value != null) url.searchParams.set(key, String(value))
      }
      const response = await fetch(url, {
        credentials: 'include', signal: current.signal,
        headers: { Accept: 'application/json' }
      })
      const body = await response.json()
      if (!response.ok || !body.success) {
        const problem = new Error(body.error?.message ?? 'Gagal membaca kehadiran')
        problem.status = response.status
        throw problem
      }
      if (controller === current) {
        rows.value = body.data
        meta.value = body.meta
      }
    } catch (problem) {
      if (problem.name !== 'AbortError' && controller === current) error.value = problem
    } finally {
      if (controller === current) busy.value = false
    }
  }

  onBeforeUnmount(() => controller?.abort())
  return { rows, meta, busy, error, load }
}
```

Reset `page:1` saat filter berubah. Gunakan `row.id` sebagai key Vue,
`row.status_label` sebagai label status, dan `?? '—'` untuk konteks null.
Tampilkan tanggal sebagai tanggal kalender (jangan konversi otomatis ke zona
waktu browser). Jangan menghitung total semester dari satu halaman.

## Bukti dan paket

`ACADEMY_ATTENDANCE_HTTP_EXAMPLES.json` dihasilkan dari response HTTP aktual
dengan data sintetis; memuat request/query/status/body untuk record lengkap,
guru pengganti, null legacy optional, semua status, filter, pagination, histori
kosong, rekap dan penolakan akses. Trace lengkap berada dalam ZIP kandidat.
Lihat `ACADEMY_ATTENDANCE_IMPLEMENTATION_RESULT.json` dan
`ACADEMY_ATTENDANCE_IMPLEMENTATION_RESULT.md` untuk hasil tes dan cleanup.

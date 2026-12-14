# Handoff profil Academy — kandidat 19.0.1.12.0 / OpenAPI 2.6.0

Kandidat revisi terpisah: `docs/academy-profile-candidate-20261212/school_academy`.
Kontrak kandidat: `docs/academy-profile-candidate-20261212/openapi.yaml` dan salinan
`github_handoff/openapi.yaml` di direktori kandidat yang sama. Source Academy di
root workspace masih versi lama; gunakan direktori kandidat saat review.
Paket PG16 final, source staging, kontrak root 2.5.0, dan addon Library/Koperasi
tidak diubah. Tidak ada deployment ke 8070 atau akses ke senator 8069.

Status pengujian aktual dan lokasi ZIP ada di
`docs/ACADEMY_PROFILE_IMPLEMENTATION_RESULT.json`. Jangan menganggap dokumen ini
sendiri sebagai bukti bahwa regresi runtime sudah lulus.

## Profil dan biodata

Endpoint existing tetap digunakan:

| Operasi | Endpoint | Hak akses |
|---|---|---|
| Identitas sesi | GET `/api/v1/auth/me` | Sesi login; menyediakan `student_id` / `teacher_id` |
| Profil siswa | GET `/api/v1/academy/students/{id}` | Pemilik, admin, guru dalam scope existing |
| Profil guru | GET `/api/v1/academy/teachers/{id}` | Guru sendiri dan admin sesuai scope existing |
| Daftar profil | GET `/api/v1/academy/students` atau `/teachers` | Filter, pagination dan record rules existing |
| Pengelolaan biodata | POST collection / PATCH detail existing | Tetap admin; tidak diberikan kepada self-service |

`name` adalah nama lengkap; tidak dibuat field identitas duplikat. Field response
lama tetap tersedia. Tambahan berikut berlaku pada DTO `Student` dan `Teacher`:

| Field | Bentuk / arti |
|---|---|
| `gender` | `male`, `female`; pada guru dapat `null` untuk data lama |
| `birth_place`, `birth_date` | String / tanggal `YYYY-MM-DD`, nullable sesuai hak akses |
| `religion` | `islam`, `kristen`, `katolik`, `hindu`, `buddha`, `konghucu`, atau null |
| `email`, `phone` | Kontak partner master, nullable |
| `address` | Objek `street`, `street2`, `city`, `zip`, `state_id`, `state_name`, `country_id`, `country_name`; nilai dapat null |
| `profile_details_visible` | True untuk pemilik atau admin. Detail lahir, agama, kontak dan alamat null untuk guru yang hanya membaca siswa dalam penugasannya |
| `photo_url` | URL relatif same-origin dengan sesi; null jika belum ada foto terverifikasi |
| `photo_version` | SHA256 bytes foto tersimpan, nullable; untuk refresh tampilan, bukan access token |
| `academic_info` siswa | `enrollment_id`, `academic_year_id`, `academic_year_name`, `department_name` dari enrollment current |
| `academic_info` guru | `specialization`, `teaching_assignments[]` berisi id, kelas/mapel beserta nama, tahun ajaran, semester nullable, dan active |

Guru belum mempunyai field demografi tersebut pada baseline, sehingga kandidat
menambah field opsional pada `school.teacher`. Kontak/alamat tetap related ke
`res.partner`; siswa memakai field biodata existing. Tidak dibuat master profil
baru. Kelas current di profil tidak menggantikan histori akademik.

Admin dapat memakai input flat `religion`, `email`, `phone`, `street`, `street2`,
`city`, `zip`, `state_id`, `country_id` pada create/PATCH existing. Guru juga
mendukung `gender`, `birth_place`, `birth_date` opsional. Nilai nullable baru dapat
dikosongkan dengan null; field siswa yang sebelumnya wajib tetap wajib. ID
negara/provinsi harus menunjuk record yang ada. Kebijakan NIS/NISN, NIP/NUPTK,
akun, status dan enrollment existing tetap berlaku. Endpoint foto tidak menerima
field-field biodata tersebut.

## Upload dan penggantian foto sendiri

POST `/api/v1/academy/profile/photo`

- Autentikasi cookie Odoo `session_id`; bukan JWT.
- `multipart/form-data`: tepat satu file pada field **`photo`**, dan `csrf_token`.
- Tidak menerima `student_id`, `teacher_id`, `partner_id`, `user_id`, role, field
  biodata, parameter target, atau file tambahan. Identitas diambil dari UID sesi.
- Akun harus mempunyai tepat satu profil siswa/guru aktif yang masih dapat dibaca
  melalui scope resource existing. Role yang dicabut tidak dipulihkan oleh link
  profil. Admin hanya menggunakan route ini untuk profilnya sendiri jika ada.
- Response **200** dengan envelope `success/data` dan DTO profil sesudah perubahan.
  Gunakan `photo_url` dan `photo_version` dari response tersebut.
- Admin tetap dapat mengganti foto target melalui widget backend existing.

| Kebijakan | Nilai |
|---|---|
| Ekstensi | `.jpg`, `.jpeg`, `.png` |
| MIME | `image/jpeg`, `image/png`, harus sesuai konten dan ekstensi |
| Maksimal input | **5 MiB = 5.242.880 byte** per foto |
| Maksimal dimensi | **8.192 px per sisi** dan **16.000.000 pixel total** |
| Animasi | Tidak diizinkan |
| Output | Raster maksimal 1920 × 1920, rasio dipertahankan |
| Metadata | EXIF/orientasi dinormalisasi; EXIF, ICC dan text chunks tidak disimpan |
| Parser | Worker terpisah dengan timeout 15 detik; berkas rusak/bomb ditolak |
| Scanner | Mekanisme ClamAV existing, raw dan hasil normalisasi harus clean; timeout 30 detik, fail-closed |

SVG upload, executable, tipe palsu, file kosong, MIME spoofing, gambar terpotong,
data tambahan yang tidak sah, animasi, dan dimensi berlebih ditolak. MIME dari
klien tidak menjadi bukti konten valid. Tidak ada fallback jika scanner gagal.

Foto disimpan pada **`partner_id.image_1920` existing**, dengan turunan native
Odoo. Response API, foto profil backend, dan avatar terkait memakai master yang
sama. Pembaruan foto dan bukti scan berlangsung atomik; penolakan mempertahankan
foto sebelumnya. ORM Odoo mengelola attachment field milik partner tersebut;
tidak ada unlink berkas manual atau penghapusan attachment record lain. Bytes
lama mengikuti garbage collection filestore native, bukan penghapusan langsung.

Avatar inisial bawaan Odoo tidak dianggap sebagai foto upload. Pembuatan akun
otomatis tetap berjalan tanpa menyimpan SVG bawaan ke field foto; avatar inisial
computed tetap tersedia. Tidak dibuat bukti scan palsu untuk avatar tersebut.

## Membaca foto

GET `/api/v1/academy/students/{id}/photo?v={photo_version}`

GET `/api/v1/academy/teachers/{id}/photo?v={photo_version}`

Gunakan URL yang dikembalikan server. Akses mengikuti role, kepemilikan dan scope
profil existing. Guru hanya melihat foto siswa yang dapat dibacanya; siswa tidak
mendapat katalog/foto seluruh guru. Mengirim cookie saja tidak memperluas scope.

Response sukses berupa `image/png` atau `image/jpeg`, `Cache-Control:
private, no-store`, `Vary: Cookie`, `nosniff`, dan CSP terbatas. Foto tidak memakai
URL publik atau attachment token. Jalur native `/web/image`, `/web/content`,
image/avatar partner/user, dan attachment foto tetap memeriksa pemanggil; token
tidak menggantikan sesi/permission. Alur foto petugas Library yang sudah sah
dipertahankan, tanpa menambah role kepada pengguna portal.

Foto legacy tidak dihapus atau otomatis diberi status clean. API memberikan
`photo_url: null` dan pembacaan foto yang belum mempunyai bukti valid ditolak.
Admin dapat memindai ulang raster legacy melalui method admin
`res.partner.action_scan_academy_photo()` atau menggantinya melalui widget.
SVG legacy harus diganti JPG/PNG; tidak dibuka lewat scanner bypass. Pada route
native Odoo penolakan gambar dapat berupa placeholder; `download=true` digunakan
dalam tes untuk memastikan penolakan HTTP eksplisit.

Pembacaan field binary legacy melalui RPC backend juga fail-closed. Jika form
backend tertolak karena memuat foto belum terverifikasi, admin perlu memindai
raster tersebut terlebih dahulu melalui method admin di atas. Untuk SVG atau
file invalid, admin dapat mengganti `image_1920` melalui ORM terotorisasi dengan
JPG/PNG; write tersebut tetap melewati normalisasi dan scanner yang sama. Jangan
mengisi field bukti scan secara manual. Tidak ada migrasi foto existing yang
dijalankan oleh task ini.

## Error dan kompatibilitas

| Status | Arti |
|---|---|
| 400 | Request/CSRF tidak valid; framework dapat menolak sebelum controller |
| 401 | Sesi tidak valid; pada POST tanpa CSRF, 400 dapat terjadi lebih dahulu |
| 403 | Role/scope tidak sesuai, profil sendiri tidak tersedia, atau foto belum terverifikasi |
| 404 | Profil tidak terlihat atau belum ada foto |
| 409 | Konflik/workflow sesuai mekanisme API existing |
| 413 | Body dapat ditolak framework/proxy; bentuk error lapisan tersebut tidak dijamin |
| 422 | Field/form, format, MIME, ukuran, dimensi atau scanner tidak memenuhi syarat |
| 500 | Error internal dengan pesan generik; jangan tampilkan traceback |

JSON error mengikuti `{success:false,error:{code,message,details?}}` existing.
Frontend yang memakai validator strict perlu mengadopsi schema **2.6.0** agar
mengenali field additive baru. Route dan nama field lama tidak diganti.

## Contoh Vue 3, same-origin setelah login

Tidak mengubah konfigurasi CORS, proxy atau cookie. Untuk frontend yang terpisah,
gunakan konfigurasi origin/session yang sudah disepakati tim. Jangan hardcode
domain tunnel atau memindahkan cookie/token ke localStorage.

```vue
<script setup>
import { ref, onMounted } from 'vue'

const profile = ref(null)
const csrf = ref('')
const busy = ref(false)
const error = ref('')

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options })
  const nextToken = response.headers.get('X-CSRF-Token')
  if (nextToken) csrf.value = nextToken
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.success) {
    throw new Error(body?.error?.message || `Permintaan gagal (${response.status})`)
  }
  return body.data
}

async function loadProfile() {
  const me = await jsonRequest('/api/v1/auth/me')
  if (Boolean(me.student_id) === Boolean(me.teacher_id)) {
    throw new Error('Akun tidak mempunyai satu profil siswa/guru yang sesuai.')
  }
  const resource = me.student_id ? 'students' : 'teachers'
  const id = me.student_id || me.teacher_id
  profile.value = await jsonRequest(`/api/v1/academy/${resource}/${id}`)
}

async function replacePhoto(event) {
  const file = event.target.files?.[0]
  if (!file) return
  error.value = ''
  busy.value = true
  try {
    const extension = file.name.split('.').pop().toLowerCase()
    if (!['jpg', 'jpeg', 'png'].includes(extension) ||
        !['image/jpeg', 'image/png'].includes(file.type) ||
        file.size === 0 || file.size > 5 * 1024 * 1024) {
      throw new Error('Pilih JPG/PNG tidak kosong, maksimal 5 MiB.')
    }
    if (!csrf.value) throw new Error('Muat ulang sesi sebelum mengunggah foto.')
    const form = new FormData()
    form.append('photo', file, file.name)
    form.append('csrf_token', csrf.value)
    // Biarkan browser menetapkan Content-Type dan multipart boundary.
    profile.value = await jsonRequest('/api/v1/academy/profile/photo', {
      method: 'POST', body: form
    })
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
    event.target.value = ''
  }
}

onMounted(() => loadProfile().catch(e => { error.value = e.message }))
</script>

<template>
  <section v-if="profile">
    <h2>{{ profile.name }}</h2>
    <img v-if="profile.photo_url" :src="profile.photo_url"
         :key="profile.photo_version" alt="Foto profil" referrerpolicy="no-referrer" />
    <span v-else>Foto belum tersedia</span>
    <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png"
           :disabled="busy" @change="replacePhoto" />
  </section>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
```

Validasi browser hanya memberi umpan balik cepat; server tetap memeriksa semua
aturan. Jangan menambahkan ID target atau menggunakan endpoint ini untuk edit
biodata. Tidak perlu endpoint profil duplikat, upload attachment generik, atau
akses `/web/image` dengan ID tebakan dari frontend.

## Review dan pengujian

Validasi dilakukan pada database baru berisi fixture sintetis, dengan source
Academy kandidat didahulukan sebelum addon Program Files. Library diuji melalui
jalur install baseline 1.0 lalu upgrade resmi 1.2, tanpa perubahan source Library.
Ini bukan pengulangan 21 gate PG16. Hasil PASS hanya sah bila laporan implementasi
mencatat runtime, kontrak respons aktual, hash source, cleanup, dan ZIP kandidat.

Setelah review, penerapan ke staging memerlukan instruksi terpisah. Tidak ada
deployment, perubahan akun existing, atau perubahan role/ACL umum dalam task ini.

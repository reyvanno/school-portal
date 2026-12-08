<script setup>
import { computed } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";

const auth = useAuthStore();
const user = computed(() => auth.user || {});

const roleLabels = {
  student: "Siswa",
  subject_teacher: "Guru Mata Pelajaran",
};

const visibleRoles = computed(() =>
  (Array.isArray(user.value.roles) ? user.value.roles : []).map((role) => ({
    key: role,
    label: roleLabels[role] || role,
  })),
);

const accountStatus = computed(() => {
  if (user.value.active === true) return "Aktif";
  if (user.value.active === false) return "Nonaktif";
  return "Terverifikasi melalui sesi";
});

const accountType = computed(() => {
  if (auth.hasRole("student")) return "Siswa";
  if (auth.hasRole("subject_teacher")) return "Guru Mata Pelajaran";
  return "Pengguna";
});

const linkedIdentity = computed(() => {
  if (auth.hasRole("student")) {
    return { label: "ID siswa", value: user.value.student_id };
  }
  if (auth.hasRole("subject_teacher")) {
    return { label: "ID guru", value: user.value.teacher_id };
  }
  return null;
});

const initials = computed(() =>
  (user.value.name || user.value.login || "SP")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase(),
);
</script>

<template>
  <DashboardLayout>
    <div class="profile-page">
      <header class="profile-page__heading">
        <div>
          <p class="profile-page__eyebrow">PENGATURAN AKUN</p>
          <h1>Akun Saya</h1>
          <p class="profile-page__description">
            Informasi akun yang sedang terhubung ke sesi School Portal.
          </p>
        </div>
      </header>

      <section class="profile-card">
        <div class="profile-card__identity">
          <div class="profile-card__avatar" aria-hidden="true">{{ initials }}</div>
          <div class="profile-card__identity-copy">
            <h2>{{ user.name || "Nama tidak tersedia" }}</h2>
            <p>{{ accountType }}</p>
            <span class="profile-card__status">
              <span class="profile-card__status-dot"></span>
              {{ accountStatus }}
            </span>
          </div>
        </div>

        <div class="profile-card__divider"></div>

        <dl class="profile-details">
          <div class="profile-details__item">
            <dt>Nama pengguna</dt>
            <dd>{{ user.login || "Tidak tersedia" }}</dd>
          </div>
          <div class="profile-details__item">
            <dt>ID akun</dt>
            <dd>{{ user.id ?? "Tidak tersedia" }}</dd>
          </div>
          <div v-if="linkedIdentity" class="profile-details__item">
            <dt>{{ linkedIdentity.label }}</dt>
            <dd>{{ linkedIdentity.value ?? "Tidak tersedia pada profil sesi" }}</dd>
          </div>
          <div class="profile-details__item profile-details__item--roles">
            <dt>Role aktif</dt>
            <dd>
              <span v-for="role in visibleRoles" :key="role.key" class="profile-role">
                {{ role.label }}
              </span>
              <span v-if="visibleRoles.length === 0">Tidak tersedia</span>
            </dd>
          </div>
        </dl>
      </section>

      <section class="profile-notice">
        <div class="profile-notice__icon" aria-hidden="true">i</div>
        <div>
          <h3>Informasi profil</h3>
          <p>
            Profil menampilkan data akun yang tersedia. Informasi tambahan seperti alamat,
            nomor telepon, tanggal lahir, kelas, atau foto belum ditampilkan.
          </p>
          <p>
            Perubahan biodata dilakukan melalui administrasi sekolah,
            bukan dengan mengedit informasi yang ditampilkan di portal ini.
          </p>
        </div>
      </section>
    </div>
  </DashboardLayout>
</template>

<style scoped>
.profile-page{display:grid;gap:22px;max-width:980px}
.profile-page__heading h1{margin:5px 0 7px;color:#1e2d4a;font:800 25px 'Plus Jakarta Sans',sans-serif}
.profile-page__eyebrow{margin:0;color:#315fe8;font-size:10px;font-weight:800;letter-spacing:1.4px}
.profile-page__description{margin:0;color:#78869d;font-size:12px}
.profile-card{padding:25px;border:1px solid #e7ebf2;border-radius:16px;background:#fff;box-shadow:0 8px 24px #25385808}
.profile-card__identity{display:flex;align-items:center;gap:17px}
.profile-card__avatar{display:grid;place-items:center;width:66px;height:66px;flex:0 0 66px;border-radius:20px;background:#eaf0ff;color:#315fe8;font:800 21px 'Plus Jakarta Sans',sans-serif}
.profile-card__identity-copy h2{margin:0;color:#1e2d4a;font:800 18px 'Plus Jakarta Sans',sans-serif}
.profile-card__identity-copy p{margin:5px 0 8px;color:#78869d;font-size:11px}
.profile-card__status{display:inline-flex;align-items:center;gap:6px;color:#16865d;font-size:10px;font-weight:700}
.profile-card__status-dot{width:7px;height:7px;border-radius:50%;background:#20ad78}
.profile-card__divider{height:1px;margin:23px 0;border:0;background:#edf0f5}
.profile-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 26px;margin:0}
.profile-details__item{min-width:0}
.profile-details__item dt{margin-bottom:7px;color:#8994a7;font-size:10px;font-weight:700}
.profile-details__item dd{margin:0;color:#263654;font-size:12px;font-weight:700;overflow-wrap:anywhere}
.profile-details__item--roles{grid-column:1/-1}
.profile-details__item--roles dd{display:flex;flex-wrap:wrap;gap:7px}
.profile-role{padding:6px 10px;border-radius:20px;background:#eef3ff;color:#315fe8;font-size:10px}
.profile-notice{display:flex;align-items:flex-start;gap:12px;padding:17px 18px;border:1px solid #e8edf5;border-radius:13px;background:#f8faff}
.profile-notice__icon{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:#e8efff;color:#315fe8;font-weight:800}
.profile-notice h3{margin:2px 0 7px;color:#263654;font-size:12px}
.profile-notice p{margin:0 0 7px;color:#728099;font-size:11px;line-height:1.7}
.profile-notice p:last-child{margin-bottom:0}
.profile-notice code{font-size:10px}
@media(max-width:640px){.profile-card{padding:19px}.profile-details{grid-template-columns:1fr;gap:16px}.profile-details__item--roles{grid-column:auto}.profile-page__heading h1{font-size:22px}}
</style>

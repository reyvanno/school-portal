<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { RouterLink } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAuthStore } from "@/stores/auth.store";
import { getDashboardSchedule } from "../services/dashboard.service";

const props = defineProps({
  audience: {
    type: String,
    required: true,
    validator: (value) => ["student", "teacher"].includes(value),
  },
});

const auth = useAuthStore();
const user = computed(() => auth.user || {});
const displayName = computed(() => user.value.name || user.value.display_name || user.value.login || "Pengguna");
const isStudent = computed(() => props.audience === "student");
const today = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
}).format(new Date());

const schedule = ref([]);
const scheduleLoading = ref(true);
const scheduleError = ref("");
let activeRequest = 0;

const greeting = computed(() => isStudent.value ? "Selamat datang kembali" : "Selamat beraktivitas");
const dashboardTitle = computed(() => isStudent.value ? "Dashboard Siswa" : "Dashboard Guru");
const roleLabel = computed(() => isStudent.value ? "Siswa" : "Guru Mata Pelajaran");
const accountStatus = computed(() => {
  if (user.value.active === true) return "Aktif";
  if (user.value.active === false) return "Nonaktif";
  return "Status tidak tersedia";
});

const shortcuts = computed(() => isStudent.value
  ? [
      { title: "Jadwal Pelajaran", description: "Lihat jadwal hari ini dan minggu ini", to: "/schedule", icon: "◷" },
      { title: "Kehadiran Saya", description: "Periksa riwayat kehadiran pribadi", to: "/attendance", icon: "✓" },
      { title: "Tugas Pembelajaran", description: "Lihat tugas dan tenggat pengumpulan", to: "/assignments", icon: "▤" },
      { title: "Nilai Akademik", description: "Periksa hasil penilaian", to: "/grades", icon: "▧" },
      { title: "E-Rapor", description: "Lihat laporan hasil belajar", to: "/report-cards", icon: "▥" },
      { title: "Tagihan Sekolah", description: "Periksa tagihan pendidikan", to: "/finance/bills", icon: "Rp" },
      { title: "Akun Saya", description: "Lihat informasi akun", to: "/profile", icon: "◎" },
    ]
  : [
      { title: "Jadwal Mengajar", description: "Lihat jadwal mengajar pribadi", to: "/schedule", icon: "◷" },
      { title: "Tugas Pembelajaran", description: "Kelola tugas pembelajaran", to: "/assignments", icon: "✓" },
      { title: "Nilai Akademik", description: "Lihat data penilaian yang tersedia", to: "/grades", icon: "▤" },
      { title: "Akun Saya", description: "Lihat informasi akun", to: "/profile", icon: "◎" },
    ]);

async function loadSchedule() {
  const request = ++activeRequest;
  scheduleLoading.value = true;
  scheduleError.value = "";

  try {
    const result = await getDashboardSchedule();
    if (request === activeRequest) schedule.value = result;
  } catch (error) {
    if (request !== activeRequest) return;
    scheduleError.value = error.response?.data?.error?.message || error.message || "Jadwal belum dapat dimuat.";
  } finally {
    if (request === activeRequest) scheduleLoading.value = false;
  }
}

onMounted(loadSchedule);
onBeforeUnmount(() => { activeRequest += 1; });
</script>

<template>
  <DashboardLayout>
    <div class="role-dashboard">
      <section class="role-dashboard__hero">
        <div class="role-dashboard__hero-copy">
          <span class="welcome-kicker">SCHOOL PORTAL · {{ dashboardTitle.toUpperCase() }}</span>
          <h2>{{ greeting }}, {{ displayName }} <span aria-hidden="true">👋</span></h2>
          <p>Semua informasi akademik yang relevan dengan akunmu, dalam satu tempat.</p>
          <div class="role-dashboard__meta">
            <span>{{ today }}</span>
            <span class="role-dashboard__role">{{ roleLabel }}</span>
          </div>
        </div>
        <div class="role-dashboard__hero-mark" aria-hidden="true"><strong>SP</strong><span>✦</span></div>
      </section>

      <section class="role-dashboard__section">
        <div class="role-dashboard__section-heading">
          <div>
            <h2>{{ isStudent ? "Aktivitas akademik" : "Ringkasan mengajar" }}</h2>
            <p>{{ isStudent ? "Jadwal pelajaran yang terhubung dengan akunmu." : "Jadwal mengajar yang terhubung dengan sesi akunmu." }}</p>
          </div>
          <RouterLink class="role-dashboard__text-link" to="/schedule">Lihat jadwal <span aria-hidden="true">↗</span></RouterLink>
        </div>

        <div class="role-dashboard__stat-grid">
          <article class="role-dashboard__stat-card">
            <div class="role-dashboard__stat-icon">◷</div>
            <div>
              <span>{{ isStudent ? "Pelajaran hari ini" : "Sesi mengajar hari ini" }}</span>
              <strong v-if="!scheduleLoading">{{ schedule.length }}</strong>
              <strong v-else class="role-dashboard__loading-value">···</strong>
              <small>Data dari jadwal pribadi</small>
            </div>
          </article>
          <article class="role-dashboard__stat-card role-dashboard__stat-card--secondary">
            <div class="role-dashboard__stat-icon">◎</div>
            <div>
              <span>Status akun</span>
              <strong class="role-dashboard__status">{{ accountStatus }}</strong>
              <small v-if="user.active === true">Status akun</small>
              <small v-else-if="user.active === false">Status akun</small>
              <small v-else>Status akun tidak tersedia pada profil</small>
            </div>
          </article>
        </div>

        <BaseAlert v-if="scheduleError" variant="warning" title="Jadwal belum dapat dimuat">
          <div class="role-dashboard__error">
            <span>{{ scheduleError }}</span>
            <BaseButton size="sm" variant="outline" @click="loadSchedule">Coba lagi</BaseButton>
          </div>
        </BaseAlert>
        <div v-else-if="scheduleLoading" class="role-dashboard__schedule-loading" aria-label="Memuat jadwal">
          <BaseSkeleton variant="rounded" height="76px" :count="2" />
        </div>
        <BaseEmptyState
          v-else-if="schedule.length === 0"
          title="Belum ada jadwal hari ini"
          description="Jadwal hari ini belum tersedia. Periksa halaman jadwal untuk melihat rentang minggu."
          size="sm"
        />
        <div v-else class="role-dashboard__schedule-list">
          <article v-for="(item, index) in schedule.slice(0, 4)" :key="item.id ?? `${item.start_time}-${index}`" class="role-dashboard__schedule-item">
            <div class="role-dashboard__schedule-time">
              <strong>{{ item.start_time || "--:--" }}</strong>
              <span>{{ item.end_time || "--:--" }}</span>
            </div>
            <div class="role-dashboard__schedule-info">
              <strong>{{ item.subject_name || "Mata pelajaran" }}</strong>
              <span>{{ isStudent ? (item.teacher_name || "Guru belum tersedia") : (item.class_name || "Kelas belum tersedia") }}</span>
            </div>
            <span class="role-dashboard__room">{{ item.room_name || "Ruang belum ditetapkan" }}</span>
          </article>
        </div>
      </section>

      <section class="role-dashboard__section">
        <div class="role-dashboard__section-heading">
          <div><h2>Akses cepat</h2><p>Buka layanan yang tersedia untuk peranmu.</p></div>
        </div>
        <div class="role-dashboard__shortcut-grid">
          <RouterLink v-for="item in shortcuts" :key="item.to" :to="item.to" class="role-dashboard__shortcut">
            <span class="role-dashboard__shortcut-icon">{{ item.icon }}</span>
            <span class="role-dashboard__shortcut-copy"><strong>{{ item.title }}</strong><small>{{ item.description }}</small></span>
            <span class="role-dashboard__shortcut-arrow" aria-hidden="true">↗</span>
          </RouterLink>
        </div>
      </section>

    </div>
  </DashboardLayout>
</template>

<style scoped>
.role-dashboard{display:grid;gap:27px}.role-dashboard__hero{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:176px;padding:30px 34px;border:1px solid #e2eaff;border-radius:18px;background:linear-gradient(112deg,#edf3ff 0%,#f7f9ff 68%,#e7efff 100%)}.role-dashboard__hero h2{margin:10px 0 7px;color:#1b2c50;font:800 clamp(20px,2.4vw,26px) 'Plus Jakarta Sans',sans-serif}.role-dashboard__hero p{margin:0;color:#697b9a;font-size:12px}.role-dashboard__meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:17px;color:#526b9a;font-size:10px;font-weight:700}.role-dashboard__role{padding:5px 9px;border-radius:20px;background:#dce7ff;color:#315fe8}.role-dashboard__hero-mark{position:relative;display:grid;place-items:center;width:112px;height:112px;flex:0 0 112px;border:1px solid #cbd9ff;border-radius:32px;background:#ffffffa8;transform:rotate(-7deg)}.role-dashboard__hero-mark strong{color:#315fe8;font:800 30px 'Plus Jakarta Sans',sans-serif}.role-dashboard__hero-mark span{position:absolute;top:7px;right:12px;color:#e8ad39;font-size:22px}.role-dashboard__section{display:grid;gap:15px}.role-dashboard__section-heading{display:flex;align-items:center;justify-content:space-between;gap:14px}.role-dashboard__section-heading h2{margin:0;color:#1c2b49;font:800 15px 'Plus Jakarta Sans',sans-serif}.role-dashboard__section-heading p{margin:5px 0 0;color:#8490a4;font-size:10px}.role-dashboard__text-link{color:#315fe8;font-size:11px;font-weight:700;text-decoration:none;white-space:nowrap}.role-dashboard__stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.role-dashboard__stat-card{display:flex;align-items:center;gap:13px;padding:18px 17px;border:1px solid #e9edf4;border-radius:13px;background:#fff}.role-dashboard__stat-icon,.role-dashboard__shortcut-icon{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:#eaf0ff;color:#315fe8;font-size:17px;font-weight:800}.role-dashboard__stat-card span,.role-dashboard__stat-card strong,.role-dashboard__stat-card small{display:block}.role-dashboard__stat-card span{color:#748198;font-size:10px;font-weight:600}.role-dashboard__stat-card strong{margin:5px 0 3px;color:#1e2d4a;font:800 22px 'Plus Jakarta Sans',sans-serif}.role-dashboard__stat-card small{color:#9aa4b5;font-size:9px}.role-dashboard__stat-card--secondary .role-dashboard__stat-icon{background:#e3f8ef;color:#169766}.role-dashboard__stat-card strong.role-dashboard__status{color:#169766;font-size:17px}.role-dashboard__loading-value{letter-spacing:3px}.role-dashboard__schedule-loading{display:grid;gap:10px}.role-dashboard__error{display:flex;align-items:center;justify-content:space-between;gap:12px}.role-dashboard__schedule-list{display:grid;gap:9px}.role-dashboard__schedule-item{display:flex;align-items:center;gap:16px;padding:14px 16px;border:1px solid #e9edf4;border-radius:12px;background:#fff}.role-dashboard__schedule-time{display:grid;gap:3px;min-width:58px}.role-dashboard__schedule-time strong{color:#263654;font-size:12px}.role-dashboard__schedule-time span{color:#8995a8;font-size:10px}.role-dashboard__schedule-info{display:grid;gap:4px;min-width:0}.role-dashboard__schedule-info strong{overflow:hidden;color:#263654;font-size:11px;text-overflow:ellipsis;white-space:nowrap}.role-dashboard__schedule-info span,.role-dashboard__room{color:#8995a8;font-size:10px}.role-dashboard__room{margin-left:auto;text-align:right}.role-dashboard__shortcut-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.role-dashboard__shortcut{display:flex;align-items:center;gap:11px;min-width:0;padding:16px 14px;border:1px solid #e9edf4;border-radius:13px;background:#fff;text-decoration:none;transition:transform .18s,box-shadow .18s}.role-dashboard__shortcut:hover{transform:translateY(-2px);box-shadow:0 10px 24px #263d6510}.role-dashboard__shortcut-icon{width:36px;height:36px;flex-basis:36px;border-radius:10px;font-size:15px}.role-dashboard__shortcut-copy{display:grid;gap:4px;min-width:0}.role-dashboard__shortcut-copy strong{color:#263654;font-size:11px}.role-dashboard__shortcut-copy small{color:#8995a8;font-size:9px;line-height:1.5}.role-dashboard__shortcut-arrow{margin-left:auto;color:#9aa8bf}.role-dashboard__homeroom-note{display:flex;gap:12px;padding:15px;border:1px solid #dfe9ff;border-radius:12px;background:#f0f5ff}.role-dashboard__note-icon{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:#dce7ff;color:#315fe8;font-weight:800}.role-dashboard__homeroom-note strong{color:#294678;font-size:11px}.role-dashboard__homeroom-note p{margin:5px 0 0;color:#6e7f9e;font-size:10px;line-height:1.7}
@media(max-width:900px){.role-dashboard__shortcut-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.role-dashboard{gap:22px}.role-dashboard__hero{min-height:150px;padding:22px}.role-dashboard__hero-mark{width:76px;height:76px;flex-basis:76px;border-radius:23px}.role-dashboard__hero-mark strong{font-size:22px}.role-dashboard__stat-grid,.role-dashboard__shortcut-grid{grid-template-columns:1fr}.role-dashboard__section-heading{align-items:flex-start}.role-dashboard__schedule-item{gap:10px;padding:12px}.role-dashboard__room{max-width:100px}}
@media(max-width:420px){.role-dashboard__hero-mark{display:none}.role-dashboard__section-heading{flex-direction:column}.role-dashboard__text-link{white-space:normal}}
</style>

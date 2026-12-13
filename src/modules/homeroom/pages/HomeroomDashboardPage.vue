<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { SPP_MOCK_ENABLED, getAllHomeroomAssignments, getHomeroomSchedule, getHomeroomSppSummary, getHomeroomStudents } from "../services/homeroom.service";

const assignments = ref([]);
const loading = ref(false);
const error = ref("");
const schedule = ref([]);
const studentTotal = ref(null);
const scheduleLoading = ref(false);
const scheduleError = ref("");
const selectedClass = ref("");
let assignmentRequest = 0;
let scheduleRequest = 0;
let sppRequest = 0;
const sppSummary = ref(null);
const sppLoading = ref(false);
const sppError = ref("");
const classes = computed(() => [...new Set(assignments.value.map((item) => item.class_id))]);

// Ikon (gaya garis, 24x24) untuk kartu statistik dan pintasan. Konstanta statis, bukan data dari server.
const ICONS = {
  class: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  attendance: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  grades: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  report: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  spp: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
};

const QUICK_LINKS = [
  { label: "Data Siswa", to: "/homeroom/students", icon: "users" },
  { label: "Absensi Kelas", to: "/homeroom/attendance", icon: "attendance" },
  { label: "Monitoring Nilai", to: "/homeroom/grades", icon: "grades" },
  { label: "Rapor Kelas", to: "/homeroom/reports", icon: "report" },
  { label: "Jadwal Kelas", to: "/homeroom/schedule", icon: "clock" },
  { label: "SPP Kelas", to: "/homeroom/spp", icon: "spp" },
];

// Kartu statistik hanya memakai data yang benar-benar dikembalikan server.
const scheduleStat = computed(() => {
  if (error.value || scheduleError.value || !classes.value.length) return "—";
  if (loading.value || scheduleLoading.value) return "…";
  return schedule.value.length;
});

// Ringkasan SPP dimuat terpisah: bila gagal, hanya kartu SPP yang menampilkan "—" dan bagian lain tidak terpengaruh.
const rupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const sppStat = computed(() => {
  if (sppError.value || !selectedClass.value) return "—";
  if (sppLoading.value || !sppSummary.value) return "…";
  return rupiah(sppSummary.value.outstanding_amount);
});

async function loadSpp() {
  const request = ++sppRequest;
  sppSummary.value = null; sppError.value = "";
  if (!selectedClass.value) return;
  sppLoading.value = true;
  try {
    const result = await getHomeroomSppSummary(Number(selectedClass.value));
    if (request === sppRequest) sppSummary.value = result;
  } catch (cause) {
    if (request !== sppRequest) return;
    console.error("Gagal memuat ringkasan SPP kelas:", cause);
    sppError.value = cause.response?.data?.error?.message || cause.message || "Ringkasan SPP belum dapat dimuat.";
  } finally { if (request === sppRequest) sppLoading.value = false; }
}

async function loadAssignments() {
  const request = ++assignmentRequest;
  loading.value = true; error.value = "";
  try {
    const [result, students] = await Promise.all([
      getAllHomeroomAssignments(),
      getHomeroomStudents({ page: 1, perPage: 1 }),
    ]);
    if (request !== assignmentRequest) return;
    assignments.value = result;
    studentTotal.value = students.meta.total;
    if (!classes.value.some((id) => String(id) === selectedClass.value)) {
      selectedClass.value = classes.value.length ? String(classes.value[0]) : "";
    }
  } catch (cause) {
    if (request !== assignmentRequest) return;
    console.error("Gagal memuat penugasan wali kelas:", cause);
    error.value = cause.response?.data?.error?.message || "Informasi kelas belum dapat dimuat. Coba lagi.";
  } finally { if (request === assignmentRequest) loading.value = false; }
}

async function loadSchedule() {
  const request = ++scheduleRequest;
  if (!selectedClass.value) { schedule.value = []; return; }
  scheduleLoading.value = true; scheduleError.value = "";
  try {
    const result = await getHomeroomSchedule(Number(selectedClass.value));
    if (request === scheduleRequest) schedule.value = result;
  } catch (cause) {
    if (request !== scheduleRequest) return;
    console.error("Gagal memuat jadwal kelas:", cause);
    scheduleError.value = cause.response?.data?.error?.message || "Jadwal kelas belum dapat dimuat.";
  } finally { if (request === scheduleRequest) scheduleLoading.value = false; }
}

watch(selectedClass, loadSchedule);
watch(selectedClass, loadSpp);
loadAssignments();
onBeforeUnmount(() => { assignmentRequest++; scheduleRequest++; sppRequest++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <h1>Dashboard Wali Kelas</h1>
        <p>Ringkasan kelas dalam penugasan akun ini.</p>
      </header>

      <BaseAlert v-if="error" variant="danger" title="Kelas belum dapat dimuat"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="loadAssignments">Coba lagi</BaseButton></div></BaseAlert>

      <section class="stat-grid" aria-label="Ringkasan kelas">
        <article class="stat-card">
          <span class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.class"></svg></span>
          <div class="stat-copy"><p class="stat-label">Penugasan tercantum</p><p class="stat-value">{{ error ? "—" : assignments.length }}</p><p class="stat-hint">Jumlah dari seluruh halaman penugasan server</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.users"></svg></span>
          <div class="stat-copy"><p class="stat-label">Siswa dalam cakupan</p><p class="stat-value">{{ error ? "—" : studentTotal ?? "—" }}</p><p class="stat-hint">Total dari metadata daftar siswa server</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.clock"></svg></span>
          <div class="stat-copy"><p class="stat-label">Sesi pelajaran hari ini</p><p class="stat-value">{{ scheduleStat }}</p><p class="stat-hint">Dari jadwal kelas yang dipilih</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.spp"></svg></span>
          <div class="stat-copy"><p class="stat-label">Tunggakan SPP</p><p class="stat-value">{{ sppStat }}</p><p class="stat-hint">{{ SPP_MOCK_ENABLED ? "Data contoh (dummy)" : "Dari ringkasan SPP kelas" }}</p></div>
        </article>
      </section>

      <nav class="quick-links" aria-label="Menu wali kelas">
        <RouterLink v-for="link in QUICK_LINKS" :key="link.to" :to="link.to" class="quick-link">
          <span class="quick-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS[link.icon]"></svg></span>
          {{ link.label }}
        </RouterLink>
      </nav>

      <BaseCard>
        <template #header><div><h2>Kelas dalam penugasan</h2><p class="muted">Penetapan dan masa tugas dikelola oleh sekolah.</p></div><BaseButton variant="outline" size="sm" :loading="loading" @click="loadAssignments">Muat ulang</BaseButton></template>
        <div v-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="70px" :count="2" /></div>
        <BaseEmptyState v-else-if="!error && assignments.length === 0" title="Belum ada kelas terdaftar" description="Belum ada penugasan wali kelas yang dapat ditampilkan untuk akun ini." />
        <div v-else-if="assignments.length" class="class-grid"><article v-for="item in assignments" :key="item.id" class="class-card"><span>Kelas #{{ item.class_id }}</span><small>Tahun ajaran #{{ item.academic_year_id }}</small><strong>{{ item.active ? "Penugasan tercatat" : "Penugasan diarsipkan" }}</strong></article></div>
      </BaseCard>

      <BaseCard v-if="classes.length">
        <template #header><div><h2>Jadwal kelas hari ini</h2><p class="muted">Jadwal mengikuti penugasan dan tanggal efektif dari server.</p></div><label class="class-select">Kelas<select v-model="selectedClass"><option v-for="id in classes" :key="id" :value="String(id)">Kelas #{{ id }}</option></select></label></template>
        <BaseAlert v-if="scheduleError" variant="warning" title="Jadwal belum tersedia"><div class="alert-row"><span>{{ scheduleError }}</span><BaseButton size="sm" variant="outline" @click="loadSchedule">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="scheduleLoading" class="skeletons"><BaseSkeleton variant="rounded" height="62px" :count="2" /></div>
        <BaseEmptyState v-else-if="!schedule.length" title="Tidak ada jadwal hari ini" description="Tidak ada jadwal yang dikembalikan untuk kelas dan tanggal ini." />
        <ul v-else class="schedule-list"><li v-for="(item, index) in schedule" :key="item.id || `${item.start_time}-${index}`"><strong class="schedule-time">{{ item.start_time || "—" }} - {{ item.end_time || "—" }}</strong><div class="schedule-main"><span>{{ item.subject_name || `Mata pelajaran #${item.subject_id || ""}` }}</span><small>{{ item.room_name || "Ruang belum ditentukan" }}</small></div></li></ul>
      </BaseCard>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}

.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.stat-card{display:flex;align-items:center;gap:16px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.stat-icon{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:8px}
.stat-icon svg{width:20px;height:20px}
.stat-icon--blue{background:#dbeafe;color:#1d4ed8}
.stat-icon--red{background:#fee2e2;color:#b91c1c}
.stat-icon--green{background:#dcfce7;color:#15803d}
.stat-icon--amber{background:#fef3c7;color:#b45309}
.stat-copy{min-width:0}
.stat-copy p{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stat-label{color:#64748b;font-size:14px}
.stat-value{color:#0f172a;font-size:20px;font-weight:700;line-height:1.4}
.stat-hint{color:#64748b;font-size:12px}

.quick-links{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
.quick-link{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;color:#334155;font-size:14px;font-weight:500;text-align:center;transition:border-color .15s ease,background-color .15s ease}
.quick-link:hover{border-color:#93c5fd;background:#eff6ff}
.quick-icon{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:8px;background:#dbeafe;color:#1d4ed8}
.quick-icon svg{width:20px;height:20px}

.class-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}
.class-card{display:grid;gap:7px;padding:16px;border:1px solid #e2e8f0;border-radius:12px}
.class-card span{color:#0f172a;font-size:15px;font-weight:700}
.class-card small,.class-card strong{color:#64748b;font-size:12px}
.class-card strong{color:#15803d}

.class-select{display:grid;gap:5px;color:#64748b;font-size:12px}
.class-select select{min-width:145px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a}

.schedule-list{display:grid;margin:0;padding:0;list-style:none}
.schedule-list li{display:flex;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid #e2e8f0}
.schedule-list li:last-child{border-bottom:0}
.schedule-time{flex:0 0 112px;color:#1d4ed8;font-size:14px;font-weight:500}
.schedule-main{display:grid;min-width:0}
.schedule-main span{overflow:hidden;color:#0f172a;font-size:14px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
.schedule-main small{overflow:hidden;color:#64748b;font-size:12px;text-overflow:ellipsis;white-space:nowrap}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:9px}

@media(max-width:1100px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.stat-grid{grid-template-columns:1fr}}
@media(max-width:620px){.alert-row{align-items:flex-start;flex-direction:column}.schedule-list li{align-items:flex-start;flex-direction:column;gap:4px}.schedule-time{flex-basis:auto}.class-select,.class-select select{width:100%}}
</style>
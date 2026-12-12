<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { useAuthStore } from "@/stores/auth.store";
import { userFacingError } from "@/utils/user-facing-error";
import { getAllHomeroomAssignments, getHomeroomSchedule, getHomeroomStudents } from "../services/homeroom.service";

const auth = useAuthStore();
const { classLabel, academicYearLabel, subjectLabel } = useAcademicLabels({ include: ["classes", "academicYears", "subjects"] });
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
const classes = computed(() => [...new Set(assignments.value.map((item) => item.class_id))]);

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
    error.value = userFacingError(cause, "Informasi kelas belum dapat dimuat. Coba lagi.");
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
    scheduleError.value = userFacingError(cause, "Jadwal kelas belum dapat dimuat.");
  } finally { if (request === scheduleRequest) scheduleLoading.value = false; }
}

watch(selectedClass, loadSchedule);
loadAssignments();
onBeforeUnmount(() => { assignmentRequest++; scheduleRequest++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-heading"><div><span class="eyebrow">DASHBOARD KELAS</span><h1>Wali Kelas</h1><p>Ringkasan kelas dalam penugasan akun ini.</p></div><span class="role-chip">{{ auth.user?.name || "Wali Kelas" }}</span></header>
      <BaseAlert v-if="error" variant="danger" title="Kelas belum dapat dimuat"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="loadAssignments">Coba lagi</BaseButton></div></BaseAlert>
      <BaseCard>
        <template #header><div><h2>Kelas dalam penugasan</h2><p class="muted">Penetapan dan masa tugas dikelola oleh sekolah.</p></div><BaseButton variant="outline" size="sm" :loading="loading" @click="loadAssignments">Muat ulang</BaseButton></template>
        <div v-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="70px" :count="2" /></div>
        <BaseEmptyState v-else-if="!error && assignments.length === 0" title="Belum ada kelas terdaftar" description="Belum ada penugasan wali kelas yang dapat ditampilkan untuk akun ini." />
        <div v-else-if="assignments.length" class="class-grid"><article v-for="item in assignments" :key="item.id" class="class-card"><span>{{ classLabel(item.class_id) }}</span><small>{{ academicYearLabel(item.academic_year_id) }}</small><strong>{{ item.active ? "Penugasan tercatat" : "Penugasan diarsipkan" }}</strong></article></div>
      </BaseCard>
      <section class="summary-grid" aria-label="Ringkasan kelas"><article class="summary-card"><span>Penugasan tercantum</span><strong>{{ error ? "—" : assignments.length }}</strong><small>Jumlah dari seluruh halaman penugasan server</small></article><article class="summary-card"><span>Siswa dalam cakupan</span><strong>{{ error ? "—" : studentTotal ?? "—" }}</strong><small>Total dari metadata daftar siswa server</small></article></section>
      <BaseCard v-if="classes.length">
        <template #header><div><h2>Jadwal kelas hari ini</h2><p class="muted">Jadwal mengikuti penugasan dan tanggal efektif dari server.</p></div><label class="class-select">Kelas<select v-model="selectedClass"><option v-for="id in classes" :key="id" :value="String(id)">{{ classLabel(id) }}</option></select></label></template>
        <BaseAlert v-if="scheduleError" variant="warning" title="Jadwal belum tersedia"><div class="alert-row"><span>{{ scheduleError }}</span><BaseButton size="sm" variant="outline" @click="loadSchedule">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="scheduleLoading" class="skeletons"><BaseSkeleton variant="rounded" height="62px" :count="2" /></div>
        <BaseEmptyState v-else-if="!schedule.length" title="Tidak ada jadwal hari ini" description="Tidak ada jadwal yang dikembalikan untuk kelas dan tanggal ini." />
        <ul v-else class="schedule-list"><li v-for="(item, index) in schedule" :key="item.id || `${item.start_time}-${index}`"><strong>{{ item.start_time || "—" }}–{{ item.end_time || "—" }}</strong><span>{{ item.subject_name || "Informasi mata pelajaran belum tersedia" }}</span><small>{{ item.room_name || "Ruang belum ditentukan" }}</small></li></ul>
      </BaseCard>
      <nav class="quick-links" aria-label="Menu wali kelas"><RouterLink to="/homeroom/students">Data Siswa</RouterLink><RouterLink to="/homeroom/attendance">Absensi Kelas</RouterLink><RouterLink to="/homeroom/grades">Monitoring Nilai</RouterLink><RouterLink to="/homeroom/reports">Rapor Kelas</RouterLink></nav>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:20px;min-width:0}.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:14px}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.page-heading h1{margin:7px 0;color:#1b2c50;font-size:24px}.page-heading p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.role-chip{padding:7px 12px;border-radius:999px;background:#eaf0ff;color:#3157d5;font-size:12px;font-weight:700}.class-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}.class-card{display:grid;gap:7px;padding:16px;border:1px solid #e9edf4;border-radius:12px}.class-card span{color:#263654;font-size:15px;font-weight:800}.class-card small,.class-card strong{color:#718096;font-size:11px}.class-card strong{color:#16835e}.summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.summary-card{display:grid;gap:5px;padding:16px;border:1px solid #e9edf4;border-radius:12px;background:white}.summary-card span,.summary-card small{color:#718096;font-size:11px}.summary-card strong{color:#1b2c50;font-size:22px}.class-select{display:grid;gap:5px;color:#697b9a;font-size:11px}.class-select select{min-width:145px;padding:8px;border:1px solid #d7deeb;border-radius:8px;background:white;color:#263654}.schedule-list{display:grid;gap:8px;padding:0;list-style:none}.schedule-list li{display:grid;grid-template-columns:minmax(100px,auto) minmax(0,1fr) auto;align-items:center;gap:14px;padding:12px;border:1px solid #e9edf4;border-radius:10px}.schedule-list strong,.schedule-list span{color:#263654;font-size:12px}.schedule-list small{color:#718096;font-size:11px}.quick-links{display:flex;gap:10px;flex-wrap:wrap}.quick-links a{padding:10px 13px;border:1px solid #e3e9f3;border-radius:9px;background:#fff;color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.skeletons{display:grid;gap:9px}@media(max-width:620px){.page-heading,.alert-row{align-items:flex-start;flex-direction:column}.schedule-list li{grid-template-columns:1fr;gap:5px}.summary-grid{grid-template-columns:1fr}.class-select,.class-select select{width:100%}}
</style>

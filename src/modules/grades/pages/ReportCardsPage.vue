<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useSemesterOptions } from "../composables/useSemesterOptions";
import { getReportCards, getTeacherReportCards } from "../services/grades.service";

const auth = useAuthStore();
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
const detailRouteName = computed(() => isHomeroom.value ? "homeroom-report-detail" : "report-card-detail");
const reportCards = ref([]);
const metadata = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const currentPage = ref(1);
const selectedSemesterId = ref("");
const perPage = 20;
let requestId = 0;
const { semesters, loadingSemesters, semesterError, loadSemesters, semesterLabel } = useSemesterOptions();
const states = {
  draft: { label: "Draft", className: "report-status--draft" },
  generated: { label: "Dibuat", className: "report-status--generated" },
  verified: { label: "Terverifikasi", className: "report-status--verified" },
  published: { label: "Diterbitkan", className: "report-status--published" },
  locked: { label: "Dikunci", className: "report-status--locked" },
};
const teacherStates = {
  draft: { label: "Belum diterbitkan", className: "report-status--draft" },
  published: { label: "Diterbitkan", className: "report-status--published" },
};
function reportState(report) {
  return isTeacher.value ? report.status : report.state;
}
// Tampilan: ikon dokumen dan penanda rapor yang sudah terbit (ubin biru) vs belum (ubin abu-abu).
const FILE_ICON = '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>';
function isIssued(report) {
  return ["published", "locked"].includes(reportState(report));
}
function formatDate(value) {
  if (!value) return "Belum diterbitkan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
}
async function fetchReportCards() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = isTeacher.value
      ? await getTeacherReportCards({ page: currentPage.value, perPage, semester_id: selectedSemesterId.value || undefined })
      : await getReportCards({ page: currentPage.value, perPage, semester_id: selectedSemesterId.value || undefined });
    if (id !== requestId) return;
    reportCards.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    console.error("Gagal memuat rapor:", error);
    errorMessage.value = error.response?.data?.error?.message || error.response?.data?.message || error.message || "Daftar rapor gagal dimuat.";
  } finally { if (id === requestId) loading.value = false; }
}
function changePage(page) { if (page !== currentPage.value) currentPage.value = page; }
watch(currentPage, fetchReportCards, { immediate: true });
watch(selectedSemesterId, () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReportCards();
});
onBeforeUnmount(() => { requestId++; });
</script>

<template>
  <DashboardLayout>
    <section class="report-page">
      <header class="page-header">
        <div>
          <h1>{{ isTeacher ? "Rapor Siswa" : isHomeroom ? "Rapor Kelas" : "E-Rapor" }}</h1>
          <p>{{ isTeacher ? "Pantau status rapor pada ruang lingkup pengajaranmu." : isHomeroom ? "Pantau rapor dalam cakupan kelas binaan." : "Daftar rapor dan status penerbitan sesuai data resmi sekolah." }}</p>
        </div>
        <div v-if="metadata" class="total"><strong>{{ metadata.total }}</strong><span>Rapor</span></div>
      </header>

      <BaseCard>
        <template #header><div><h2>{{ isTeacher ? "Rapor dalam cakupan pengajaran" : isHomeroom ? "Rapor kelas binaan" : "Daftar Rapor" }}</h2><p class="muted">{{ isTeacher ? "Daftar ini menampilkan identitas siswa dan status. Rincian nilai tidak tersedia pada ringkasan rapor guru." : isHomeroom ? "Daftar dan rincian hanya-baca sesuai cakupan backend." : "Semester dan status rapor yang tersedia." }}</p></div><BaseButton variant="outline" size="sm" :loading="loading" @click="fetchReportCards">Muat ulang</BaseButton></template>
        <div class="filters"><label for="report-semester-filter">Semester<select id="report-semester-filter" v-model="selectedSemesterId" :disabled="loadingSemesters"><option value="">Semua semester</option><option v-for="semester in semesters" :key="semester.id" :value="String(semester.id)">{{ semesterLabel(semester) }}</option></select></label></div>
        <BaseAlert v-if="semesterError" variant="info" title="Filter semester tidak tersedia"><div class="error-row"><span>{{ semesterError }}</span><BaseButton size="sm" variant="outline" :loading="loadingSemesters" @click="loadSemesters">Coba lagi</BaseButton></div></BaseAlert>
        <BaseAlert v-if="errorMessage" variant="danger" title="Daftar rapor gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchReportCards">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="skeleton-list"><BaseSkeleton variant="rounded" height="92px" :count="3" /></div>
        <BaseEmptyState v-else-if="metadata && metadata.total === 0" title="Belum ada rapor" description="Rapor belum tersedia untuk akunmu. Jika kamu menggunakan akun siswa demo, pastikan akun tersebut memang memiliki rapor terbit." />
        <ul v-else-if="metadata" class="report-list">
          <li v-for="report in reportCards" :key="report.id" class="report-item">
            <span class="report-icon" :class="{ 'report-icon--issued': isIssued(report) }"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="FILE_ICON"></svg></span>
            <div class="report-item__main">
              <div class="report-item__heading"><h3>{{ isTeacher ? (report.student_name || `Rapor siswa #${report.student_id}`) : isHomeroom ? (report.student_name || `Rapor #${report.id}`) : (report.academic_year_name ? `Rapor ${report.academic_year_name}` : `Rapor Semester #${report.semester_id}`) }}</h3><span class="report-status" :class="(isTeacher ? teacherStates : states)[reportState(report)]?.className">{{ (isTeacher ? teacherStates : states)[reportState(report)]?.label || "Status tidak tersedia" }}</span></div>
              <div class="report-meta"><span>Semester #{{ report.semester_id }}</span><span v-if="report.class_name">{{ report.class_name }}</span><span v-if="!isTeacher">{{ report.lines.length }} mata pelajaran</span></div>
              <p class="report-date">{{ report.published_at ? `Diterbitkan: ${formatDate(report.published_at)}` : "Belum diterbitkan" }}</p>
            </div>
            <RouterLink class="report-action" :to="{ name: detailRouteName, params: { id: report.id } }">{{ isTeacher ? "Lihat status" : "Lihat rapor" }} <span aria-hidden="true">→</span></RouterLink>
          </li>
        </ul>
        <BasePagination v-if="metadata && metadata.total > 0 && !errorMessage" :model-value="currentPage" :total-items="metadata.total" :per-page="metadata.per_page" @page-change="changePage" />
      </BaseCard>
      <BaseAlert v-if="!isTeacher" variant="info" title="Rapor dikelola sekolah">Rapor yang sudah diterbitkan akan tampil di sini. Hubungi pihak sekolah jika rapor yang Anda cari belum tersedia.</BaseAlert>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.report-page{display:flex;flex-direction:column;gap:24px;min-width:0}
.page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}
.total{display:flex;flex-direction:column;align-items:flex-end;color:#64748b;font-size:12px}
.total strong{color:#0f172a;font-size:24px;font-weight:700;line-height:1.2}

.filters{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.filters label{display:grid;gap:5px;min-width:220px;color:#64748b;font-size:12px;font-weight:500}
.filters select{min-height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px}

.skeleton-list{display:grid;gap:12px}
.report-list{display:grid;margin:0;padding:0;list-style:none}
.report-item{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid #e2e8f0}
.report-item:last-child{border-bottom:0}
.report-icon{display:flex;align-items:center;justify-content:center;flex:0 0 40px;width:40px;height:40px;border-radius:8px;background:#f1f5f9;color:#64748b}
.report-icon svg{width:20px;height:20px}
.report-icon--issued{background:#dbeafe;color:#1d4ed8}
.report-item__main{flex:1 1 224px;min-width:0}
.report-item__heading{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.report-item h3{margin:0;color:#0f172a;font-size:14px;font-weight:600}
.report-meta{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px;color:#64748b;font-size:12px}
.report-date{margin:2px 0 0;color:#64748b;font-size:12px}

.report-status{display:inline-flex;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.report-status--draft{border-color:#e2e8f0;background:#f1f5f9;color:#334155}
.report-status--generated{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}
.report-status--verified{border-color:#ddd6fe;background:#f5f3ff;color:#6d28d9}
.report-status--published{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.report-status--locked{border-color:#fde68a;background:#fffbeb;color:#92400e}

.report-action{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:6px;background:#172554;color:#fff;font-size:14px;font-weight:500;text-decoration:none;transition:background-color .15s ease}
.report-action:hover{background:#1e3a8a}

.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
@media(max-width:650px){.report-page .page-header,.error-row{align-items:flex-start;flex-direction:column}.total{align-items:flex-start}.report-action{width:100%;justify-content:center}}
</style>
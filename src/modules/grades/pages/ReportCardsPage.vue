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
import { useAcademicLabels } from "@/composables/useAcademicLabels";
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
const { semesterLabel: academicSemesterLabel } = useAcademicLabels({ include: ["academicYears", "semesters"] });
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
    errorMessage.value = userFacingError(error, "Daftar rapor gagal dimuat.");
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
      <header class="report-page__header"><div><span class="eyebrow">AKADEMIK</span><h1>{{ isTeacher ? "Rapor Siswa" : isHomeroom ? "Rapor Kelas" : "E-Rapor" }}</h1><p>{{ isTeacher ? "Pantau status rapor pada ruang lingkup pengajaranmu." : isHomeroom ? "Pantau rapor dalam cakupan kelas binaan." : "Daftar rapor dan status penerbitan sesuai data resmi sekolah." }}</p></div><div v-if="metadata" class="total"><strong>{{ metadata.total }}</strong><span>Rapor</span></div></header>
      <BaseCard>
        <template #header><div><h2>{{ isTeacher ? "Rapor dalam cakupan pengajaran" : isHomeroom ? "Rapor kelas binaan" : "Daftar Rapor" }}</h2><p class="muted">{{ isTeacher ? "Daftar ini menampilkan identitas siswa dan status. Rincian nilai tidak tersedia pada ringkasan rapor guru." : isHomeroom ? "Daftar dan rincian hanya-baca sesuai hak akses wali kelas." : "Semester dan status rapor yang tersedia." }}</p></div><BaseButton variant="outline" size="sm" :loading="loading" @click="fetchReportCards">Muat ulang</BaseButton></template>
        <div class="filters"><label for="report-semester-filter">Semester<select id="report-semester-filter" v-model="selectedSemesterId" :disabled="loadingSemesters"><option value="">Semua semester</option><option v-for="semester in semesters" :key="semester.id" :value="String(semester.id)">{{ semesterLabel(semester) }}</option></select></label></div>
        <BaseAlert v-if="semesterError" variant="info" title="Filter semester tidak tersedia"><div class="error-row"><span>{{ semesterError }}</span><BaseButton size="sm" variant="outline" :loading="loadingSemesters" @click="loadSemesters">Coba lagi</BaseButton></div></BaseAlert>
        <BaseAlert v-if="errorMessage" variant="danger" title="Daftar rapor gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchReportCards">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="skeleton-list"><BaseSkeleton variant="rounded" height="92px" :count="3" /></div>
        <BaseEmptyState v-else-if="metadata && metadata.total === 0" title="Belum ada rapor" description="Rapor belum tersedia untuk akunmu. Jika kamu menggunakan akun siswa demo, pastikan akun tersebut memang memiliki rapor terbit." />
        <div v-else-if="metadata" class="report-list">
          <article v-for="report in reportCards" :key="report.id" class="report-item">
            <div class="report-item__main"><div class="report-item__heading"><h3>{{ isTeacher ? (report.student_name || "Identitas siswa belum tersedia") : isHomeroom ? (report.student_name || "Rapor siswa") : (report.academic_year_name ? `Rapor ${report.academic_year_name}` : `Rapor ${academicSemesterLabel(report.semester_id)}`) }}</h3><span class="report-status" :class="(isTeacher ? teacherStates : states)[reportState(report)]?.className">{{ (isTeacher ? teacherStates : states)[reportState(report)]?.label || "Status tidak tersedia" }}</span></div><div class="report-meta"><span>{{ academicSemesterLabel(report.semester_id) }}</span><span v-if="report.class_name">{{ report.class_name }}</span><span v-if="!isTeacher">{{ report.lines.length }} mata pelajaran</span></div><p class="report-date">{{ report.published_at ? `Diterbitkan: ${formatDate(report.published_at)}` : "Belum diterbitkan" }}</p></div>
            <RouterLink :to="{ name: detailRouteName, params: { id: report.id } }">{{ isTeacher ? "Lihat status" : "Lihat rapor" }} <span aria-hidden="true">→</span></RouterLink>
          </article>
        </div>
        <BasePagination v-if="metadata && metadata.total > 0 && !errorMessage" :model-value="currentPage" :total-items="metadata.total" :per-page="metadata.per_page" @page-change="changePage" />
      </BaseCard>
      <BaseAlert v-if="!isTeacher" variant="info" title="Rapor dikelola sekolah">Rapor yang sudah diterbitkan akan tampil di sini. Hubungi pihak sekolah jika rapor yang Anda cari belum tersedia.</BaseAlert>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.report-page{display:flex;flex-direction:column;gap:22px;min-width:0}.report-page__header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.report-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.report-page__header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.total{display:flex;flex-direction:column;align-items:flex-end;color:#697b9a;font-size:12px}.total strong{color:#1b2c50;font-size:25px}.report-list,.skeleton-list{display:grid;gap:12px}.report-item{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px;border:1px solid #e9edf4;border-radius:11px}.report-item__main{min-width:0}.report-item__heading{display:flex;align-items:center;flex-wrap:wrap;gap:9px}.report-item h3{margin:0;color:#243653;font-size:14px;font-weight:700}.report-meta{display:flex;flex-wrap:wrap;gap:7px 14px;margin-top:10px;color:#718096;font-size:11px}.report-date{margin:8px 0 0;color:#718096;font-size:11px}.report-status{display:inline-flex;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:700}.report-status--draft{background:#f2f4f7;color:#475467}.report-status--generated{background:#eff8ff;color:#175cd3}.report-status--verified{background:#f4f3ff;color:#5925dc}.report-status--published{background:#ecfdf3;color:#027a48}.report-status--locked{background:#fff6ed;color:#b54708}.report-item>a{flex:0 0 auto;color:#3157d5;font-size:11px;font-weight:700;text-decoration:none}.report-item>a:hover{text-decoration:underline}.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:650px){.report-page__header,.report-item{align-items:flex-start;flex-direction:column}.total{align-items:flex-start}.error-row{align-items:flex-start;flex-direction:column}}
.filters{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:14px}.filters label{display:grid;gap:5px;min-width:220px;color:#667085;font-size:12px;font-weight:600}.filters select{min-height:38px;padding:8px 10px;border:1px solid #d0d5dd;border-radius:8px;background:#fff;color:#344054;font:inherit}
.report-page { gap: 20px; }
.report-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.report-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.filters { padding: 16px; border: 1px solid #e1e8ed; border-radius: 12px; background: #fff; }
.report-list { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
.report-item { min-height: 118px; padding: 17px 18px; border-color: #e0e7ed; border-radius: 12px; background: #fff; }
@media(max-width:680px){.report-list{grid-template-columns:1fr}}
</style>

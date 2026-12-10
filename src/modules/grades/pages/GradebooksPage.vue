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
import { getAllMyTeachingAssignments } from "@/modules/assignments/services/assignments.service";
import { useSemesterOptions } from "../composables/useSemesterOptions";
import { getGradebooks } from "../services/grades.service";

const auth = useAuthStore();
const gradebooks = ref([]);
const metadata = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const currentPage = ref(1);
const selectedSemesterId = ref("");
const selectedTeachingAssignmentId = ref("");
const teachingAssignments = ref([]);
const teachingAssignmentsLoading = ref(false);
const teachingAssignmentsError = ref("");
const searchText = ref("");
const searchQuery = ref("");
const perPage = 20;
let requestId = 0;
let teachingAssignmentsRequestId = 0;
const { semesters, loadingSemesters, semesterError, loadSemesters, semesterLabel } = useSemesterOptions();

const pageDescription = computed(() => auth.hasRole("student")
  ? "Lihat hasil penilaian dan rincian komponen nilai akademikmu."
  : auth.hasRole("homeroom_teacher")
    ? "Pantau gradebook dalam cakupan kelas binaan."
  : "Pantau gradebook sesuai penugasan dan cakupan akses akunmu.");
// Rute rincian gradebook hanya satu: "gradebook-detail" (/grades/:id), dan role wali kelas sudah diizinkan di rute itu.
const detailRouteName = "gradebook-detail";

const stateLabels = { draft: "Draft", submitted: "Diajukan", approved: "Disetujui", locked: "Dikunci" };
const configLabels = { unconfigured: "Belum dikonfigurasi", incomplete: "Belum lengkap", complete: "Lengkap" };
const stateClass = (state) => `grade-status--${state}`;
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

// Tampilan: ikon gradebook (gaya garis, 24x24). Konstanta statis.
const GRADE_ICON = '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>';

async function fetchGradebooks() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getGradebooks({
      page: currentPage.value,
      perPage,
      semester_id: selectedSemesterId.value || undefined,
      teaching_assignment_id: selectedTeachingAssignmentId.value || undefined,
      search: searchQuery.value || undefined,
    });
    if (id !== requestId) return;
    gradebooks.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    console.error("Gagal memuat gradebook:", error);
    errorMessage.value = error.response?.data?.error?.message || error.response?.data?.message || error.message || "Gradebook gagal dimuat.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

async function fetchTeachingAssignments() {
  const current = ++teachingAssignmentsRequestId;
  teachingAssignmentsLoading.value = true;
  teachingAssignmentsError.value = "";
  try {
    const result = await getAllMyTeachingAssignments();
    if (current === teachingAssignmentsRequestId) teachingAssignments.value = result;
  } catch (error) {
    if (current !== teachingAssignmentsRequestId) return;
    console.error("Gagal memuat penugasan mengajar:", error);
    teachingAssignmentsError.value = error.response?.data?.error?.message || error.response?.data?.message || "Daftar penugasan mengajar belum dapat dimuat.";
  } finally {
    if (current === teachingAssignmentsRequestId) teachingAssignmentsLoading.value = false;
  }
}

function changePage(page) { if (page !== currentPage.value) currentPage.value = page; }
function applySearch() {
  searchQuery.value = searchText.value.trim();
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchGradebooks();
}
watch(currentPage, fetchGradebooks, { immediate: true });
watch([selectedSemesterId, selectedTeachingAssignmentId], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchGradebooks();
});
if (auth.hasRole("subject_teacher")) fetchTeachingAssignments();
onBeforeUnmount(() => { requestId++; teachingAssignmentsRequestId++; });
</script>

<template>
  <DashboardLayout>
    <section class="academic-page">
      <header class="academic-page__header">
        <div><h1>Nilai Akademik</h1><p>{{ pageDescription }}</p></div>
        <div v-if="metadata" class="academic-page__total"><strong>{{ metadata.total }}</strong><span>Gradebook</span></div>
      </header>
      <BaseCard>
        <template #header>
          <div><h2>Daftar Gradebook</h2><p class="muted">Daftar nilai sesuai mata pelajaran dan kelas yang tersedia.</p></div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="fetchGradebooks">Muat ulang</BaseButton>
        </template>
        <form class="filters" @submit.prevent="applySearch">
          <label for="grade-semester-filter">Semester<select id="grade-semester-filter" v-model="selectedSemesterId" :disabled="loadingSemesters"><option value="">Semua semester</option><option v-for="semester in semesters" :key="semester.id" :value="String(semester.id)">{{ semesterLabel(semester) }}</option></select></label>
          <label v-if="auth.hasRole('subject_teacher')" for="grade-teaching-assignment-filter">Penugasan mengajar<select id="grade-teaching-assignment-filter" v-model="selectedTeachingAssignmentId" :disabled="teachingAssignmentsLoading"><option value="">Semua penugasan saya</option><option v-for="assignment in teachingAssignments" :key="assignment.id" :value="String(assignment.id)">Kelas #{{ assignment.class_id }} · Mapel #{{ assignment.subject_id }} · Tahun #{{ assignment.academic_year_id }}</option></select></label>
          <label v-if="auth.hasRole('subject_teacher')" for="grade-student-search">Cari gradebook<input id="grade-student-search" v-model="searchText" type="search" placeholder="Cari dalam gradebook yang diizinkan" /></label>
          <BaseButton v-if="auth.hasRole('subject_teacher')" type="submit" variant="outline" :loading="loading">Cari</BaseButton>
        </form>
        <BaseAlert v-if="teachingAssignmentsError" variant="danger" title="Penugasan mengajar gagal dimuat"><div class="error-row"><span>{{ teachingAssignmentsError }}</span><BaseButton size="sm" variant="outline" :loading="teachingAssignmentsLoading" @click="fetchTeachingAssignments">Coba lagi</BaseButton></div></BaseAlert>
        <BaseAlert v-else-if="auth.hasRole('subject_teacher') && !teachingAssignmentsLoading && teachingAssignments.length === 0" variant="info" title="Belum ada penugasan mengajar">Gradebook hanya tersedia untuk penugasan yang dikembalikan akun guru.</BaseAlert>
        <BaseAlert v-if="semesterError" variant="info" title="Filter semester tidak tersedia"><div class="error-row"><span>{{ semesterError }}</span><BaseButton size="sm" variant="outline" :loading="loadingSemesters" @click="loadSemesters">Coba lagi</BaseButton></div></BaseAlert>
        <BaseAlert v-if="errorMessage" variant="danger" title="Gradebook gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchGradebooks">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="skeleton-list"><BaseSkeleton variant="rounded" height="92px" :count="3" /></div>
        <BaseEmptyState v-else-if="metadata && metadata.total === 0" title="Belum ada data nilai" description="Gradebook belum tersedia untuk akunmu pada semester atau penugasan yang aktif." />
        <ul v-else-if="metadata" class="record-list">
          <li v-for="item in gradebooks" :key="item.id" class="record-item">
            <span class="record-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="GRADE_ICON"></svg></span>
            <div class="record-item__main">
              <div class="record-item__heading"><h3>{{ item.subject_name || `Mata pelajaran #${item.subject_id}` }}</h3><span class="grade-status" :class="stateClass(item.state)">{{ stateLabels[item.state] }}</span></div>
              <div class="record-meta"><span>Semester #{{ item.semester_id }}</span><span v-if="item.academic_year_id">Tahun ajaran #{{ item.academic_year_id }}</span><span v-if="!auth.hasRole('student') && item.student_name">Siswa: {{ item.student_name }}</span><span v-if="item.class_name">Kelas: {{ item.class_name }}</span><span>{{ configLabels[item.configuration_status] }}</span></div>
              <p class="record-note">{{ item.score_is_complete ? "Komponen nilai lengkap" : "Komponen nilai belum lengkap" }}</p>
            </div>
            <div class="record-score"><span>Nilai akhir</span><strong>{{ formatScore(item.final_score) }}</strong></div>
            <RouterLink class="record-action" :to="{ name: detailRouteName, params: { id: item.id } }">Lihat rincian <span aria-hidden="true">→</span></RouterLink>
          </li>
        </ul>
        <BasePagination v-if="metadata && metadata.total > 0 && !errorMessage" :model-value="currentPage" :total-items="metadata.total" :per-page="metadata.per_page" @page-change="changePage" />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.academic-page{display:flex;flex-direction:column;gap:24px;min-width:0}
.academic-page__header{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap}
.academic-page__header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.academic-page__header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}
.academic-page__total{display:flex;flex-direction:column;align-items:flex-end;color:#64748b;font-size:12px}
.academic-page__total strong{color:#0f172a;font-size:24px;font-weight:700;line-height:1.2}

.filters{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:16px}
.filters label{display:grid;gap:5px;min-width:220px;color:#64748b;font-size:12px;font-weight:500}
.filters select,.filters input{min-height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px}
.filters select:focus,.filters input:focus{border-color:#2563eb;outline:2px solid #bfdbfe;outline-offset:0}
.filters input::placeholder{color:#94a3b8}

.skeleton-list{display:grid;gap:12px}
.record-list{display:grid;margin:0;padding:0;list-style:none}
.record-item{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid #e2e8f0}
.record-item:last-child{border-bottom:0}
.record-icon{display:flex;align-items:center;justify-content:center;flex:0 0 40px;width:40px;height:40px;border-radius:8px;background:#dbeafe;color:#1d4ed8}
.record-icon svg{width:20px;height:20px}
.record-item__main{flex:1 1 240px;min-width:0}
.record-item__heading{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.record-item h3{margin:0;color:#0f172a;font-size:14px;font-weight:600}
.record-meta{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px;color:#64748b;font-size:12px}
.record-note{margin:2px 0 0;color:#64748b;font-size:12px}
.record-score{display:flex;flex:0 0 90px;flex-direction:column;align-items:flex-end;color:#64748b;font-size:12px}
.record-score strong{color:#0f172a;font-size:20px;font-weight:700;line-height:1.3}
.record-action{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:6px;background:#172554;color:#fff;font-size:14px;font-weight:500;text-decoration:none;transition:background-color .15s ease}
.record-action:hover{background:#1e3a8a}

.grade-status{display:inline-flex;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.grade-status--draft{border-color:#e2e8f0;background:#f1f5f9;color:#334155}
.grade-status--submitted{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}
.grade-status--approved{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.grade-status--locked{border-color:#ddd6fe;background:#f5f3ff;color:#6d28d9}

.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
@media(max-width:650px){.academic-page__header,.error-row{align-items:flex-start;flex-direction:column}.academic-page__total{align-items:flex-start}.record-score{flex-basis:auto;align-items:flex-start}.record-action{width:100%;justify-content:center}.filters label{width:100%}}
</style>
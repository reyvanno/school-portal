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
import { useAcademicLabels } from "@/composables/useAcademicLabels";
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
const { classLabel, academicYearLabel, subjectLabel, semesterLabel: academicSemesterLabel } = useAcademicLabels({ include: ["classes", "academicYears", "semesters", "subjects"] });

const pageDescription = computed(() => auth.hasRole("student")
  ? "Lihat hasil penilaian dan rincian komponen nilaimu."
  : auth.hasRole("homeroom_teacher")
    ? "Pantau nilai dalam cakupan kelas binaan."
  : "Pantau nilai sesuai penugasan mengajar yang tersedia untuk akunmu.");
const detailRouteName = computed(() => auth.hasRole("homeroom_teacher") ? "homeroom-grade-detail" : "gradebook-detail");

const stateLabels = { draft: "Draft", submitted: "Diajukan", approved: "Disetujui", locked: "Dikunci" };
const configLabels = { unconfigured: "Belum dikonfigurasi", incomplete: "Belum lengkap", complete: "Lengkap" };
const stateClass = (state) => `grade-status--${state}`;
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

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
    errorMessage.value = userFacingError(error, "Daftar nilai belum dapat dimuat.");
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
    teachingAssignmentsError.value = userFacingError(error, "Daftar penugasan mengajar belum dapat dimuat.");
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
        <div><span class="academic-page__eyebrow">AKADEMIK</span><h1>Nilai Akademik</h1><p>{{ pageDescription }}</p></div>
        <div v-if="metadata" class="academic-page__total"><strong>{{ metadata.total }}</strong><span>Daftar nilai</span></div>
      </header>
      <BaseCard>
        <template #header>
          <div><h2>Daftar Nilai</h2><p class="muted">Nilai sesuai mata pelajaran dan kelas yang tersedia.</p></div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="fetchGradebooks">Muat ulang</BaseButton>
        </template>
        <form class="filters" @submit.prevent="applySearch">
          <label for="grade-semester-filter">Semester<select id="grade-semester-filter" v-model="selectedSemesterId" :disabled="loadingSemesters"><option value="">Semua semester</option><option v-for="semester in semesters" :key="semester.id" :value="String(semester.id)">{{ semesterLabel(semester) }}</option></select></label>
          <label v-if="auth.hasRole('subject_teacher')" for="grade-teaching-assignment-filter">Penugasan mengajar<select id="grade-teaching-assignment-filter" v-model="selectedTeachingAssignmentId" :disabled="teachingAssignmentsLoading"><option value="">Semua penugasan saya</option><option v-for="assignment in teachingAssignments" :key="assignment.id" :value="String(assignment.id)">{{ classLabel(assignment.class_id) }} · {{ subjectLabel(assignment.subject_id) }} · {{ academicYearLabel(assignment.academic_year_id) }}</option></select></label>
          <label v-if="auth.hasRole('subject_teacher')" for="grade-student-search">Cari nilai<input id="grade-student-search" v-model="searchText" type="search" placeholder="Cari nama siswa atau mata pelajaran" /></label>
          <BaseButton v-if="auth.hasRole('subject_teacher')" type="submit" variant="outline" :loading="loading">Cari</BaseButton>
        </form>
        <BaseAlert v-if="teachingAssignmentsError" variant="danger" title="Penugasan mengajar gagal dimuat"><div class="error-row"><span>{{ teachingAssignmentsError }}</span><BaseButton size="sm" variant="outline" :loading="teachingAssignmentsLoading" @click="fetchTeachingAssignments">Coba lagi</BaseButton></div></BaseAlert>
          <BaseAlert v-else-if="auth.hasRole('subject_teacher') && !teachingAssignmentsLoading && teachingAssignments.length === 0" variant="info" title="Belum ada penugasan mengajar">Nilai akan tersedia setelah ada penugasan mengajar untuk akun guru.</BaseAlert>
        <BaseAlert v-if="semesterError" variant="info" title="Filter semester tidak tersedia"><div class="error-row"><span>{{ semesterError }}</span><BaseButton size="sm" variant="outline" :loading="loadingSemesters" @click="loadSemesters">Coba lagi</BaseButton></div></BaseAlert>
          <BaseAlert v-if="errorMessage" variant="danger" title="Nilai belum dapat dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchGradebooks">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="skeleton-list"><BaseSkeleton variant="rounded" height="92px" :count="3" /></div>
        <BaseEmptyState v-else-if="metadata && metadata.total === 0" title="Belum ada data nilai" description="Nilai belum tersedia pada semester atau penugasan yang aktif." />
        <div v-else-if="metadata" class="record-list">
          <article v-for="item in gradebooks" :key="item.id" class="record-card">
            <div class="record-card__main">
              <div class="record-card__heading"><h3>{{ item.subject_name || subjectLabel(item.subject_id) }}</h3><span class="grade-status" :class="stateClass(item.state)">{{ stateLabels[item.state] }}</span></div>
              <div class="record-meta"><span>{{ academicSemesterLabel(item.semester_id) }}</span><span v-if="item.academic_year_id">{{ academicYearLabel(item.academic_year_id) }}</span><span v-if="!auth.hasRole('student') && item.student_name">Siswa: {{ item.student_name }}</span><span v-if="item.class_name">Kelas: {{ item.class_name }}</span><span>{{ configLabels[item.configuration_status] }}</span></div>
              <p class="record-note">{{ item.score_is_complete ? "Komponen nilai lengkap" : "Komponen nilai belum lengkap" }}</p>
            </div>
            <div class="record-score"><span>Nilai akhir</span><strong>{{ formatScore(item.final_score) }}</strong><RouterLink :to="{ name: detailRouteName, params: { id: item.id } }">Lihat rincian <span aria-hidden="true">→</span></RouterLink></div>
          </article>
        </div>
        <BasePagination v-if="metadata && metadata.total > 0 && !errorMessage" :model-value="currentPage" :total-items="metadata.total" :per-page="metadata.per_page" @page-change="changePage" />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.academic-page{display:flex;flex-direction:column;gap:22px;min-width:0}.academic-page__header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px}.academic-page__eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.academic-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.academic-page__header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.academic-page__total{display:flex;flex-direction:column;align-items:flex-end;color:#697b9a;font-size:12px}.academic-page__total strong{color:#1b2c50;font-size:25px}.record-list,.skeleton-list{display:grid;gap:12px}.record-card{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px;border:1px solid #e9edf4;border-radius:11px}.record-card__main{min-width:0}.record-card__heading{display:flex;align-items:center;flex-wrap:wrap;gap:9px}.record-card h3{margin:0;color:#243653;font-size:14px;font-weight:700}.record-meta{display:flex;flex-wrap:wrap;gap:7px 14px;margin-top:10px;color:#718096;font-size:11px}.record-note{margin:8px 0 0;color:#718096;font-size:11px}.record-score{display:flex;flex:0 0 135px;flex-direction:column;gap:4px;color:#718096;font-size:11px}.record-score strong{color:#1b2c50;font-size:22px}.record-score a{margin-top:4px;color:#3157d5;font-size:11px;font-weight:700;text-decoration:none}.record-score a:hover{text-decoration:underline}.grade-status{display:inline-flex;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:700}.grade-status--draft{background:#f2f4f7;color:#475467}.grade-status--submitted{background:#eff8ff;color:#175cd3}.grade-status--approved{background:#ecfdf3;color:#027a48}.grade-status--locked{background:#f4f3ff;color:#5925dc}.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:650px){.academic-page__header,.record-card{align-items:flex-start;flex-direction:column}.academic-page__total{align-items:flex-start}.record-score{flex-basis:auto}.error-row{align-items:flex-start;flex-direction:column}}
.filters{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:14px}.filters label{display:grid;gap:5px;min-width:220px;color:#667085;font-size:12px;font-weight:600}.filters select,.filters input{min-height:40px;padding:8px 11px;border:1px solid #d0d5dd;border-radius:9px;background:#fff;color:#344054;font:inherit}.filters select:focus,.filters input:focus{border-color:#315fe8;outline:3px solid #315fe822}.filters input::placeholder{color:#98a2b3}
.academic-page { gap: 20px; }
.academic-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.academic-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.filters { padding: 16px; border: 1px solid #e1e8ed; border-radius: 12px; background: #fff; }
.record-list { display: grid; gap: 11px; }
.record-card { min-height: 100px; padding: 18px 20px; border-color: #e0e7ed; border-radius: 12px; background: #fff; }
@media(max-width:620px){.record-card{align-items:flex-start;flex-direction:column}}
</style>

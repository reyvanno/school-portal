<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getAllHomeroomAssignments } from "@/modules/homeroom/services/homeroom.service";
import { useSemesterOptions } from "../composables/useSemesterOptions";
import { getReportCards, getTeacherReportCards } from "../services/grades.service";

const route = useRoute();
const auth = useAuthStore();

const isHomeroomView = computed(() => route.name === "homeroom-reports");
const isStudentView = computed(() => !isHomeroomView.value && auth.hasRole("student"));
const isTeacher = computed(
  () => !isHomeroomView.value && !isStudentView.value && auth.hasRole("subject_teacher"),
);
const isHomeroom = computed(() => isHomeroomView.value);
const detailRouteName = computed(() =>
  isHomeroomView.value ? "homeroom-report-detail" : "report-card-detail",
);

const reportCards = ref([]);
const metadata = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const currentPage = ref(1);
const selectedSemesterId = ref("");
const selectedAssignmentId = ref("");
const selectedState = ref(
  typeof route.query.state === "string" &&
    ["draft", "generated", "verified", "published", "locked"].includes(route.query.state)
    ? route.query.state
    : "",
);
const searchInput = ref("");
const searchQuery = ref("");
const homeroomAssignments = ref([]);
const loadingAssignments = ref(false);
const perPage = 20;
let requestId = 0;
let assignmentsRequestId = 0;

const { semesters, loadingSemesters, semesterError, loadSemesters, semesterLabel } = useSemesterOptions();
const {
  classLabel,
  academicYearLabel,
  semesterLabel: academicSemesterLabel,
} = useAcademicLabels({ include: ["classes", "academicYears", "semesters"] });

const selectedAssignment = computed(
  () =>
    homeroomAssignments.value.find((item) => String(item.id) === selectedAssignmentId.value) ||
    null,
);

const availableSemesters = computed(() => {
  if (!isHomeroomView.value || !selectedAssignment.value) return semesters.value;
  return semesters.value.filter(
    (s) => Number(s.academic_year_id) === Number(selectedAssignment.value.academic_year_id),
  );
});

const states = {
  draft: { label: "Draft", className: "report-status--draft" },
  generated: { label: "Dibuat (Menunggu Review)", className: "report-status--generated" },
  verified: { label: "Terverifikasi", className: "report-status--verified" },
  published: { label: "Diterbitkan", className: "report-status--published" },
  locked: { label: "Dikunci", className: "report-status--locked" },
};

const teacherStates = {
  draft: { label: "Belum diterbitkan", className: "report-status--draft" },
  published: { label: "Diterbitkan", className: "report-status--published" },
};

const stateOptions = [
  { value: "", label: "Semua status" },
  { value: "generated", label: "Dibuat (Menunggu Review)" },
  { value: "draft", label: "Draft" },
  { value: "verified", label: "Terverifikasi" },
  { value: "published", label: "Diterbitkan" },
  { value: "locked", label: "Dikunci" },
];

function reportState(report) {
  return isTeacher.value ? report.status : report.state;
}

function formatDate(value) {
  if (!value) return "Belum diterbitkan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

async function loadHomeroomAssignments() {
  if (!isHomeroomView.value) return;
  const current = ++assignmentsRequestId;
  loadingAssignments.value = true;
  try {
    const rows = await getAllHomeroomAssignments();
    if (current !== assignmentsRequestId) return;
    homeroomAssignments.value = [...rows].sort(
      (a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || b.id - a.id,
    );
  } catch (cause) {
    if (current !== assignmentsRequestId) return;
    console.error("Gagal memuat daftar kelas binaan untuk filter rapor:", cause);
  } finally {
    if (current === assignmentsRequestId) loadingAssignments.value = false;
  }
}

async function fetchReportCards() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = isTeacher.value
      ? await getTeacherReportCards({
          page: currentPage.value,
          perPage,
          semester_id: selectedSemesterId.value || undefined,
        })
      : await getReportCards({
          page: currentPage.value,
          perPage,
          semester_id: selectedSemesterId.value || undefined,
          ...(isHomeroomView.value && selectedAssignment.value
            ? {
                class_id: selectedAssignment.value.class_id,
                academic_year_id: selectedAssignment.value.academic_year_id,
              }
            : {}),
          ...(isHomeroomView.value && selectedState.value ? { state: selectedState.value } : {}),
          ...(isHomeroomView.value && searchQuery.value ? { search: searchQuery.value } : {}),
        });
    if (id !== requestId) return;
    reportCards.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    console.error("Gagal memuat rapor:", error);
    errorMessage.value = userFacingError(error, "Daftar rapor gagal dimuat.");
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function applySearch() {
  searchQuery.value = searchInput.value.trim();
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReportCards();
}

function resetHomeroomFilters() {
  selectedAssignmentId.value = "";
  selectedSemesterId.value = "";
  selectedState.value = "";
  searchInput.value = "";
  searchQuery.value = "";
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReportCards();
}

function changePage(page) {
  if (page !== currentPage.value) currentPage.value = page;
}

watch(selectedAssignmentId, () => {
  if (
    selectedSemesterId.value &&
    !availableSemesters.value.some((s) => String(s.id) === selectedSemesterId.value)
  ) {
    selectedSemesterId.value = "";
  }
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReportCards();
});

watch(
  () => route.query.state,
  (nextState) => {
    if (
      typeof nextState === "string" &&
      ["draft", "generated", "verified", "published", "locked"].includes(nextState)
    ) {
      selectedState.value = nextState;
    }
  },
);
watch(currentPage, fetchReportCards, { immediate: true });
watch([selectedSemesterId, selectedState], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchReportCards();
});
watch(isHomeroomView, (next) => {
  if (next) loadHomeroomAssignments();
}, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
  assignmentsRequestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="report-page">
      <header class="report-page__header">
        <div>
          <span class="eyebrow">{{ isHomeroom ? "WALI KELAS" : "AKADEMIK" }}</span>
          <h1>{{ isHomeroom ? "Rapor Kelas" : isTeacher ? "Rapor Siswa" : "E-Rapor" }}</h1>
          <p>
            {{
              isHomeroom
                ? "Pantau rapor siswa dalam cakupan kelas binaan, tambahkan catatan wali kelas, dan lakukan review pada rapor berstatus Dibuat."
                : isTeacher
                  ? "Pantau status rapor pada ruang lingkup pengajaranmu."
                  : "Daftar rapor dan status penerbitan sesuai data resmi sekolah."
            }}
          </p>
        </div>
        <div v-if="metadata" class="total">
          <strong>{{ metadata.total }}</strong>
          <span>Rapor</span>
        </div>
      </header>

      <BaseCard>
        <template #header>
          <div>
            <h2>
              {{
                isHomeroom
                  ? "Rapor kelas binaan"
                  : isTeacher
                    ? "Rapor dalam cakupan pengajaran"
                    : "Daftar Rapor"
              }}
            </h2>
            <p class="muted">
              {{
                isHomeroom
                  ? "Menampilkan rapor resmi V2 sesuai cakupan kelas perwalian Anda."
                  : isTeacher
                    ? "Daftar ini menampilkan identitas siswa dan status. Rincian nilai tidak tersedia pada ringkasan rapor guru."
                    : "Semester dan status rapor yang tersedia."
              }}
            </p>
          </div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="fetchReportCards">
            Muat ulang
          </BaseButton>
        </template>

        <form class="filters" @submit.prevent="applySearch">
          <label v-if="isHomeroom && homeroomAssignments.length" for="report-class-filter">
            Kelas binaan
            <select
              id="report-class-filter"
              v-model="selectedAssignmentId"
              :disabled="loadingAssignments"
            >
              <option value="">Semua kelas binaan</option>
              <option v-for="item in homeroomAssignments" :key="item.id" :value="String(item.id)">
                {{ classLabel(item.class_id) }} · {{ academicYearLabel(item.academic_year_id) }}
              </option>
            </select>
          </label>

          <label for="report-semester-filter">
            Semester
            <select
              id="report-semester-filter"
              v-model="selectedSemesterId"
              :disabled="loadingSemesters"
            >
              <option value="">Semua semester</option>
              <option
                v-for="semester in availableSemesters"
                :key="semester.id"
                :value="String(semester.id)"
              >
                {{ semesterLabel(semester) }}
              </option>
            </select>
          </label>

          <label v-if="isHomeroom" for="report-state-filter">
            Status rapor
            <select id="report-state-filter" v-model="selectedState">
              <option v-for="opt in stateOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </label>

          <label v-if="isHomeroom" for="report-student-search">
            Cari siswa
            <input
              id="report-student-search"
              v-model="searchInput"
              type="search"
              placeholder="Nama siswa..."
            />
          </label>

          <div v-if="isHomeroom" class="filter-actions">
            <BaseButton type="submit" variant="outline" size="sm" :loading="loading">
              Cari
            </BaseButton>
            <BaseButton
              v-if="selectedAssignmentId || selectedSemesterId || selectedState || searchQuery"
              type="button"
              variant="ghost"
              size="sm"
              @click="resetHomeroomFilters"
            >
              Reset
            </BaseButton>
          </div>
        </form>

        <BaseAlert v-if="semesterError" variant="info" title="Filter semester tidak tersedia">
          <div class="error-row">
            <span>{{ semesterError }}</span>
            <BaseButton size="sm" variant="outline" :loading="loadingSemesters" @click="loadSemesters">
              Coba lagi
            </BaseButton>
          </div>
        </BaseAlert>

        <BaseAlert v-if="errorMessage" variant="danger" title="Daftar rapor gagal dimuat">
          <div class="error-row">
            <span>{{ errorMessage }}</span>
            <BaseButton size="sm" variant="outline" @click="fetchReportCards">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="skeleton-list">
          <BaseSkeleton variant="rounded" height="92px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="metadata && metadata.total === 0"
          title="Belum ada rapor"
          :description="
            isHomeroom
              ? 'Belum ada rapor siswa dalam cakupan kelas binaan dan filter yang dipilih.'
              : 'Rapor belum tersedia untuk akunmu. Jika kamu menggunakan akun siswa demo, pastikan akun tersebut memang memiliki rapor terbit.'
          "
        />

        <div v-else-if="metadata" class="report-list">
          <article v-for="report in reportCards" :key="report.id" class="report-item">
            <div class="report-item__main">
              <div class="report-item__heading">
                <h3>
                  {{
                    isHomeroom
                      ? report.student_name || "Rapor siswa"
                      : isTeacher
                        ? report.student_name || "Identitas siswa belum tersedia"
                        : report.academic_year_name
                          ? `Rapor ${report.academic_year_name}`
                          : `Rapor ${academicSemesterLabel(report.semester_id)}`
                  }}
                </h3>
                <span
                  class="report-status"
                  :class="(isTeacher ? teacherStates : states)[reportState(report)]?.className"
                >
                  {{ (isTeacher ? teacherStates : states)[reportState(report)]?.label || "Status tidak tersedia" }}
                </span>
              </div>
              <div class="report-meta">
                <span>{{ academicSemesterLabel(report.semester_id) }}</span>
                <span v-if="report.class_name">{{ report.class_name }}</span>
                <span v-if="!isTeacher">{{ report.lines?.length ?? 0 }} mata pelajaran</span>
              </div>
              <p class="report-date">
                {{ report.published_at ? `Diterbitkan: ${formatDate(report.published_at)}` : "Belum diterbitkan" }}
              </p>
            </div>
            <RouterLink :to="{ name: detailRouteName, params: { id: report.id } }">
              {{ isTeacher ? "Lihat status" : "Lihat rapor" }} <span aria-hidden="true">→</span>
            </RouterLink>
          </article>
        </div>

        <BasePagination
          v-if="metadata && metadata.total > 0 && !errorMessage"
          :model-value="currentPage"
          :total-items="metadata.total"
          :per-page="metadata.per_page"
          @page-change="changePage"
        />
      </BaseCard>

      <BaseAlert v-if="!isTeacher" variant="info" title="Rapor dikelola sekolah">
        {{
          isHomeroom
            ? "Wali kelas dapat menambahkan catatan dan mencatat review pada rapor berstatus Draft atau Dibuat. Finalisasi dan publikasi tetap kewenangan admin Academy."
            : "Rapor yang sudah diterbitkan akan tampil di sini. Hubungi pihak sekolah jika rapor yang Anda cari belum tersedia."
        }}
      </BaseAlert>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.report-page{display:flex;flex-direction:column;gap:20px;min-width:0}
.report-page__header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;padding-bottom:18px;border-bottom:1px solid #dfe7ed}
.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}
.report-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 clamp(27px,3vw,34px) 'Plus Jakarta Sans',sans-serif;letter-spacing:-.04em}
.report-page__header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}
.total{display:flex;flex-direction:column;align-items:flex-end;color:#697b9a;font-size:12px}
.total strong{color:#1b2c50;font-size:25px}
.filters{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:14px;padding:16px;border:1px solid #e1e8ed;border-radius:12px;background:#fff}
.filters label{display:grid;gap:5px;min-width:190px;flex:1 1 190px;color:#667085;font-size:12px;font-weight:600}
.filters select,.filters input{min-height:38px;padding:8px 10px;border:1px solid #d0d5dd;border-radius:8px;background:#fff;color:#344054;font:inherit}
.filter-actions{display:flex;align-items:center;gap:8px;padding-bottom:1px}
.report-list,.skeleton-list{display:grid;gap:12px}
.report-list{grid-template-columns:repeat(2,minmax(0,1fr))}
.report-item{display:flex;align-items:center;justify-content:space-between;gap:18px;min-height:118px;padding:17px 18px;border:1px solid #e0e7ed;border-radius:12px;background:#fff}
.report-item__main{min-width:0}
.report-item__heading{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
.report-item h3{margin:0;color:#243653;font-size:14px;font-weight:700}
.report-meta{display:flex;flex-wrap:wrap;gap:7px 14px;margin-top:10px;color:#718096;font-size:11px}
.report-date{margin:8px 0 0;color:#718096;font-size:11px}
.report-status{display:inline-flex;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:700}
.report-status--draft{background:#f2f4f7;color:#475467}
.report-status--generated{background:#eff8ff;color:#175cd3}
.report-status--verified{background:#f4f3ff;color:#5925dc}
.report-status--published{background:#ecfdf3;color:#027a48}
.report-status--locked{background:#fff6ed;color:#b54708}
.report-item>a{flex:0 0 auto;color:#3157d5;font-size:11px;font-weight:700;text-decoration:none}
.report-item>a:hover{text-decoration:underline}
.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
@media(max-width:680px){.report-list{grid-template-columns:1fr}}
@media(max-width:650px){.report-page__header,.report-item{align-items:flex-start;flex-direction:column}.total{align-items:flex-start}.error-row{align-items:flex-start;flex-direction:column}}
</style>

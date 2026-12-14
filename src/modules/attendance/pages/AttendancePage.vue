<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { userFacingError } from "@/utils/user-facing-error";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { getAllAcademicYears } from "@/services/academic-reference.service";
import {
  getMyAttendance,
  getMyAttendanceRecap,
  getStudentSemesters,
} from "../services/attendance.service";

const records = ref([]);
const metadata = ref(null);
const attendanceLoading = ref(false);
const attendanceError = ref("");
const currentPage = ref(1);
const perPage = 20;

const filterAcademicYearId = ref("");
const filterSemesterId = ref("");
const filterStatus = ref("");
const filterDateFrom = ref("");
const filterDateTo = ref("");
const dateRangeError = ref("");

let attendanceRequestId = 0;
let attendanceController = null;

const academicYears = ref([]);
const semesters = ref([]);
const selectedSemesterId = ref("");
const semestersLoading = ref(false);
const semestersError = ref("");
let semestersRequestId = 0;

const recap = ref(null);
const recapLoading = ref(false);
const recapError = ref("");
let recapRequestId = 0;
const { academicYearLabel } = useAcademicLabels({ include: ["academicYears"] });

const statusLabels = {
  present: "Hadir",
  excused: "Izin",
  sick: "Sakit",
  absent: "Alfa",
};

const statusFilterOptions = [
  { value: "", label: "Semua status" },
  { value: "present", label: "Hadir" },
  { value: "excused", label: "Izin" },
  { value: "sick", label: "Sakit" },
  { value: "absent", label: "Alfa" },
];

const academicYearFilterOptions = computed(() => [
  { value: "", label: "Semua tahun ajaran" },
  ...academicYears.value.map((year) => ({
    value: String(year.id),
    label: year.is_active ? `${year.name} (Aktif)` : year.name,
  })),
]);

const semesterOptions = computed(() =>
  semesters.value.map((semester) => ({
    value: semester.id,
    label: semesterLabel(semester),
  })),
);

const historySemesterFilterOptions = computed(() => {
  const selectedYear = filterAcademicYearId.value ? Number(filterAcademicYearId.value) : null;
  const visible = selectedYear
    ? semesters.value.filter((semester) => semester.academic_year_id === selectedYear)
    : semesters.value;

  return [
    { value: "", label: "Semua semester" },
    ...visible.map((semester) => ({
      value: String(semester.id),
      label: semesterLabel(semester),
    })),
  ];
});

const hasActiveHistoryFilter = computed(() =>
  Boolean(
    filterAcademicYearId.value ||
    filterSemesterId.value ||
    filterStatus.value ||
    filterDateFrom.value ||
    filterDateTo.value,
  ),
);

const recapMetrics = computed(() => {
  if (!recap.value) return [];
  return [
    { key: "present", label: "Hadir", value: recap.value.present },
    { key: "excused", label: "Izin", value: recap.value.excused },
    { key: "sick", label: "Sakit", value: recap.value.sick },
    { key: "absent", label: "Alfa", value: recap.value.absent },
    { key: "unmarked", label: "Belum ditandai", value: recap.value.unmarked },
    { key: "total_sessions", label: "Total sesi", value: recap.value.total_sessions },
  ];
});

function semesterLabel(semester) {
  const name = semester.name === "odd" ? "Ganjil" : "Genap";
  const year = academicYearLabel(semester.academic_year_id);
  const yearText = year.startsWith("Informasi ") ? "" : `${year} · `;
  if (semester.date_start && semester.date_end) {
    return `${yearText}${name} · ${formatDate(semester.date_start)} – ${formatDate(semester.date_end)}`;
  }
  return `${yearText}Semester ${name}`;
}

function formatDate(value) {
  if (!value || typeof value !== "string") return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTimeRange(record) {
  if (record.start_time && record.end_time) {
    return `${record.start_time} – ${record.end_time}`;
  }
  return record.start_time || record.end_time || "—";
}

function errorText(error, fallback) {
  return userFacingError(error, fallback);
}

async function fetchAttendance() {
  if (filterDateFrom.value && filterDateTo.value && filterDateFrom.value > filterDateTo.value) {
    dateRangeError.value = "Tanggal mulai tidak boleh lebih besar dari tanggal akhir.";
    return;
  }
  dateRangeError.value = "";

  attendanceController?.abort();
  const controller = new AbortController();
  attendanceController = controller;

  const activeRequestId = ++attendanceRequestId;
  attendanceLoading.value = true;
  attendanceError.value = "";

  try {
    const response = await getMyAttendance({
      page: currentPage.value,
      perPage,
      ...(filterAcademicYearId.value ? { academicYearId: Number(filterAcademicYearId.value) } : {}),
      ...(filterSemesterId.value ? { semesterId: Number(filterSemesterId.value) } : {}),
      ...(filterStatus.value ? { status: filterStatus.value } : {}),
      ...(filterDateFrom.value ? { dateFrom: filterDateFrom.value } : {}),
      ...(filterDateTo.value ? { dateTo: filterDateTo.value } : {}),
      signal: controller.signal,
    });

    if (activeRequestId !== attendanceRequestId) return;
    records.value = response.data;
    metadata.value = response.meta;
  } catch (error) {
    if (error?.name === "CanceledError" || error?.name === "AbortError" || activeRequestId !== attendanceRequestId) {
      return;
    }
    console.error("Gagal memuat riwayat kehadiran:", error);
    attendanceError.value = errorText(error, "Terjadi kesalahan saat memuat riwayat kehadiran.");
  } finally {
    if (activeRequestId === attendanceRequestId) attendanceLoading.value = false;
  }
}

async function fetchAcademicYearsList() {
  try {
    const rows = await getAllAcademicYears();
    academicYears.value = [...rows].sort((a, b) => {
      if (Boolean(a.is_active) !== Boolean(b.is_active)) {
        return Number(Boolean(b.is_active)) - Number(Boolean(a.is_active));
      }
      return b.id - a.id;
    });
  } catch (error) {
    console.error("Gagal memuat tahun ajaran untuk filter kehadiran:", error);
  }
}

async function fetchSemesters() {
  const activeRequestId = ++semestersRequestId;
  semestersLoading.value = true;
  semestersError.value = "";

  try {
    const response = await getStudentSemesters({ page: 1, perPage: 100 });
    if (activeRequestId !== semestersRequestId) return;

    semesters.value = [...response.data].sort((a, b) => {
      if (Boolean(a.is_active) !== Boolean(b.is_active)) {
        return Number(Boolean(b.is_active)) - Number(Boolean(a.is_active));
      }
      return b.id - a.id;
    });

    if (!semesters.value.length) {
      selectedSemesterId.value = "";
      recap.value = null;
      return;
    }

    const preferredSemester =
      semesters.value.find((semester) => semester.is_active === true) || semesters.value[0];
    selectedSemesterId.value = preferredSemester.id;
  } catch (error) {
    if (activeRequestId !== semestersRequestId) return;
    console.error("Gagal memuat semester siswa:", error);
    semestersError.value = errorText(error, "Daftar semester belum dapat dimuat.");
  } finally {
    if (activeRequestId === semestersRequestId) semestersLoading.value = false;
  }
}

async function fetchRecap(semesterId) {
  const activeRequestId = ++recapRequestId;
  recap.value = null;
  recapError.value = "";

  if (!semesterId) {
    recapLoading.value = false;
    return;
  }

  recapLoading.value = true;
  try {
    const response = await getMyAttendanceRecap(Number(semesterId));
    if (activeRequestId !== recapRequestId) return;
    recap.value = response.data;
  } catch (error) {
    if (activeRequestId !== recapRequestId) return;
    console.error("Gagal memuat rekap kehadiran:", error);
    recapError.value = errorText(error, "Rekap kehadiran belum dapat dimuat.");
  } finally {
    if (activeRequestId === recapRequestId) recapLoading.value = false;
  }
}

function changePage(page) {
  if (page !== currentPage.value) currentPage.value = page;
}

function applyHistoryFilters() {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchAttendance();
  }
}

function clearHistoryFilters() {
  if (!hasActiveHistoryFilter.value && !dateRangeError.value) return;
  filterAcademicYearId.value = "";
  filterSemesterId.value = "";
  filterStatus.value = "";
  filterDateFrom.value = "";
  filterDateTo.value = "";
  dateRangeError.value = "";
  applyHistoryFilters();
}

watch(filterAcademicYearId, () => {
  if (filterSemesterId.value) {
    const existsInYear = historySemesterFilterOptions.value.some(
      (opt) => opt.value === filterSemesterId.value,
    );
    if (!existsInYear) filterSemesterId.value = "";
  }
  applyHistoryFilters();
});

watch([filterSemesterId, filterStatus], () => {
  applyHistoryFilters();
});

watch(currentPage, fetchAttendance);
watch(selectedSemesterId, fetchRecap);

onMounted(() => {
  fetchAttendance();
  fetchSemesters();
  fetchAcademicYearsList();
});

onBeforeUnmount(() => {
  attendanceController?.abort();
  attendanceRequestId++;
  semestersRequestId++;
  recapRequestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="attendance-page">
      <header class="attendance-page__header">
        <div>
          <span class="welcome-kicker">AKADEMIK</span>
          <h1>Kehadiran Saya</h1>
          <p>Pantau rekap semester dan rincian riwayat kehadiran per sesi pelajaran.</p>
        </div>
      </header>

      <BaseCard>
        <template #header>
          <div class="attendance-page__card-heading">
            <div>
              <h2 class="attendance-page__card-title">Rekap Kehadiran</h2>
              <p class="attendance-page__card-description">
                Ringkasan kehadiran pribadimu dari data semester pada akun aktif.
              </p>
            </div>
            <div class="attendance-page__semester-control">
              <BaseSelect
                v-model="selectedSemesterId"
                aria-label="Pilih semester"
                placeholder="Pilih semester"
                :options="semesterOptions"
                :disabled="semestersLoading || semesters.length === 0"
              />
            </div>
          </div>
        </template>

        <div v-if="semestersLoading" class="attendance-page__loading">
          <BaseSkeleton variant="rounded" height="86px" :count="2" />
        </div>

        <BaseAlert v-else-if="semestersError" variant="danger" title="Semester gagal dimuat">
          <div class="attendance-page__error-content">
            <span>{{ semestersError }}</span>
            <BaseButton variant="outline" size="sm" @click="fetchSemesters">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <BaseEmptyState
          v-else-if="semesters.length === 0"
          title="Belum ada semester"
          description="Belum ada data semester yang tersedia untuk akunmu."
        />

        <BaseAlert v-else-if="recapError" variant="danger" title="Rekap gagal dimuat">
          <div class="attendance-page__error-content">
            <span>{{ recapError }}</span>
            <BaseButton variant="outline" size="sm" @click="fetchRecap(selectedSemesterId)">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="recapLoading" class="attendance-page__loading">
          <BaseSkeleton variant="rounded" height="94px" :count="2" />
        </div>

        <BaseEmptyState
          v-else-if="!recap && selectedSemesterId"
          title="Rekap belum tersedia"
          description="Belum ada ringkasan kehadiran untuk semester yang dipilih."
        />

        <div v-else-if="recap" class="attendance-recap">
          <div class="attendance-recap__period">
            <span>Periode rekap</span>
            <strong>{{ formatDate(recap.date_start) }} – {{ formatDate(recap.date_end) }}</strong>
          </div>
          <div class="attendance-recap__grid">
            <article
              v-for="metric in recapMetrics"
              :key="metric.key"
              class="attendance-metric"
              :class="`attendance-metric--${metric.key}`"
            >
              <span>{{ metric.label }}</span>
              <strong>{{ metric.value }}</strong>
            </article>
          </div>
        </div>
      </BaseCard>

      <BaseCard>
        <template #header>
          <div class="attendance-page__card-heading">
            <div>
              <h2 class="attendance-page__card-title">Riwayat Kehadiran</h2>
              <p class="attendance-page__card-description">
                Rincian kehadiran per sesi mata pelajaran beserta guru, kelas, dan jadwalnya.
              </p>
            </div>
            <span v-if="metadata && !attendanceError" class="attendance-page__total-pill">
              {{ metadata.total }} catatan
            </span>
          </div>
        </template>

        <div class="attendance-page__filters">
          <div class="attendance-page__filter-field">
            <span>Tahun ajaran</span>
            <BaseSelect
              v-model="filterAcademicYearId"
              aria-label="Filter tahun ajaran"
              :options="academicYearFilterOptions"
            />
          </div>

          <div class="attendance-page__filter-field">
            <span>Semester</span>
            <BaseSelect
              v-model="filterSemesterId"
              aria-label="Filter semester riwayat"
              :options="historySemesterFilterOptions"
            />
          </div>

          <div class="attendance-page__filter-field">
            <span>Status</span>
            <BaseSelect
              v-model="filterStatus"
              aria-label="Filter status kehadiran"
              :options="statusFilterOptions"
            />
          </div>

          <label class="attendance-page__date-filter">
            <span>Dari tanggal</span>
            <input v-model="filterDateFrom" type="date" @change="applyHistoryFilters">
          </label>

          <label class="attendance-page__date-filter">
            <span>Sampai tanggal</span>
            <input v-model="filterDateTo" type="date" @change="applyHistoryFilters">
          </label>

          <BaseButton
            v-if="hasActiveHistoryFilter"
            variant="outline"
            size="sm"
            @click="clearHistoryFilters"
          >
            Reset filter
          </BaseButton>
        </div>

        <BaseAlert v-if="dateRangeError" variant="warning" title="Rentang tanggal tidak valid">
          {{ dateRangeError }}
        </BaseAlert>

        <BaseAlert v-if="attendanceError" variant="danger" title="Riwayat gagal dimuat">
          <div class="attendance-page__error-content">
            <span>{{ attendanceError }}</span>
            <BaseButton variant="outline" size="sm" @click="fetchAttendance">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-if="attendanceLoading" class="attendance-page__loading" aria-label="Memuat riwayat kehadiran">
          <BaseSkeleton variant="rounded" height="92px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="!attendanceError && metadata && metadata.total === 0"
          title="Belum ada riwayat kehadiran"
          :description="hasActiveHistoryFilter ? 'Tidak ada catatan kehadiran yang sesuai dengan filter yang dipilih.' : 'Belum ada catatan kehadiran untuk akunmu.'"
        />
        <BaseEmptyState
          v-else-if="!attendanceError && metadata && records.length === 0"
          title="Tidak ada catatan di halaman ini"
          description="Coba buka halaman riwayat lainnya."
        />

        <div v-else-if="!attendanceError && metadata && records.length" class="attendance-list">
          <article v-for="record in records" :key="record.id" class="attendance-record">
            <div class="attendance-record__top">
              <div class="attendance-record__headline">
                <h3 class="attendance-record__subject">{{ record.subject_name ?? "—" }}</h3>
                <p class="attendance-record__datetime">
                  <span>{{ formatDate(record.date) }}</span>
                  <span>·</span>
                  <span v-if="record.slot_number">Jam ke-{{ record.slot_number }} ({{ formatTimeRange(record) }})</span>
                  <span v-else>{{ formatTimeRange(record) }}</span>
                </p>
              </div>
              <span class="attendance-record__status" :class="`attendance-record__status--${record.status}`">
                {{ record.status_label || statusLabels[record.status] || "Status belum tersedia" }}
              </span>
            </div>

            <dl class="attendance-record__meta">
              <div>
                <dt>Pengajar</dt>
                <dd>{{ record.teacher_name ?? "—" }}</dd>
              </div>
              <div>
                <dt>Kelas</dt>
                <dd>{{ record.class_name ?? "—" }}</dd>
              </div>
              <div>
                <dt>Semester</dt>
                <dd>{{ record.semester_name ?? record.academic_year_name ?? "—" }}</dd>
              </div>
            </dl>

            <p v-if="record.reason" class="attendance-record__reason">
              <strong>Keterangan:</strong> {{ record.reason }}
            </p>
          </article>
        </div>

        <BasePagination
          v-if="metadata && metadata.total > 0 && !attendanceError"
          :model-value="currentPage"
          :total-items="metadata.total"
          :per-page="metadata.per_page"
          @page-change="changePage"
        />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.attendance-page { display: flex; flex-direction: column; gap: 20px; }
.attendance-page__header { padding: 0 0 18px; border-bottom: 1px solid #dfe7ed; }
.attendance-page__header h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 clamp(27px,3vw,34px) 'Plus Jakarta Sans', sans-serif; letter-spacing: -.04em; }
.attendance-page__header p, .attendance-page__card-description { margin: 0; color: #697b9a; font-size: 13px; }
.attendance-page__card-heading { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.attendance-page__card-title { margin: 0 0 5px; color: #1e2d4a; font: 700 16px 'Plus Jakarta Sans', sans-serif; }
.attendance-page__semester-control { width: min(100%, 260px); flex: 0 0 260px; }
.attendance-page__total-pill { padding: 5px 10px; border-radius: 999px; background: #f1f5fb; color: #344563; font-size: 11px; font-weight: 700; white-space: nowrap; }
.attendance-page__error-content { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.attendance-page__loading { display: grid; gap: 12px; }

.attendance-recap { display: grid; grid-template-columns: minmax(180px,.7fr) minmax(0,1.3fr); align-items: stretch; gap: 18px; }
.attendance-recap__period { display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 18px; border: 1px solid #e1e8ed; border-radius: 12px; background: #f7fafc; color: #697b9a; font-size: 12px; }
.attendance-recap__period strong { color: #344563; font-weight: 700; }
.attendance-recap__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.attendance-metric { display: flex; flex-direction: column; justify-content: space-between; gap: 9px; min-height: 94px; padding: 14px 16px; border: 1px solid #e9edf4; border-radius: 12px; background: #fff; }
.attendance-metric span { color: #697b9a; font-size: 12px; }
.attendance-metric strong { color: #1e2d4a; font: 800 25px 'Plus Jakarta Sans', sans-serif; }
.attendance-metric--present strong { color: #067647; }
.attendance-metric--excused strong { color: #175cd3; }
.attendance-metric--sick strong { color: #b54708; }
.attendance-metric--absent strong { color: #b42318; }

.attendance-page__filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-bottom: 18px; }
.attendance-page__filter-field, .attendance-page__date-filter { display: flex; flex-direction: column; gap: 6px; min-width: 160px; flex: 1 1 170px; color: #344563; font-size: 12px; font-weight: 600; }
.attendance-page__date-filter input { min-height: 40px; padding: 8px 11px; border: 1px solid #d9e0eb; border-radius: 9px; color: #344563; background: #fff; font: inherit; }

.attendance-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.attendance-record { display: grid; gap: 12px; padding: 16px; border: 1px solid #e6ecf3; border-radius: 12px; background: #fff; }
.attendance-record__top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.attendance-record__headline { min-width: 0; }
.attendance-record__subject { margin: 0 0 4px; color: #1e2d4a; font: 700 14px 'Plus Jakarta Sans', sans-serif; }
.attendance-record__datetime { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; color: #697b9a; font-size: 12px; }
.attendance-record__status { padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.attendance-record__status--present { color: #067647; background: #ecfdf3; }
.attendance-record__status--excused { color: #175cd3; background: #eff8ff; }
.attendance-record__status--sick { color: #b54708; background: #fffaeb; }
.attendance-record__status--absent { color: #b42318; background: #fef3f2; }

.attendance-record__meta { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; padding-top: 10px; border-top: 1px solid #eef2f6; }
.attendance-record__meta dt { margin: 0 0 3px; color: #8994a7; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.attendance-record__meta dd { margin: 0; color: #263654; font-size: 12px; font-weight: 600; overflow-wrap: anywhere; }

.attendance-record__reason { margin: 0; padding: 9px 11px; border-radius: 8px; background: #f8fafc; color: #475467; font-size: 12px; overflow-wrap: anywhere; }

@media (max-width: 900px) {
  .attendance-list { grid-template-columns: 1fr; }
}
@media (max-width: 760px) {
  .attendance-page__card-heading { flex-direction: column; align-items: stretch; }
  .attendance-page__semester-control { width: 100%; flex-basis: auto; }
  .attendance-recap { grid-template-columns: 1fr; }
  .attendance-recap__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 560px) {
  .attendance-page__error-content, .attendance-record__top { align-items: flex-start; flex-direction: column; }
  .attendance-record__meta { grid-template-columns: 1fr; }
  .attendance-page__filters { align-items: stretch; flex-direction: column; }
}
</style>

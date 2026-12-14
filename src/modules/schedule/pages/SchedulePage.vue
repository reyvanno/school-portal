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
import { useAuthStore } from "@/stores/auth.store";
import { getAllAcademicYears } from "@/services/academic-reference.service";
import { getStudentDetail } from "@/modules/students/services/students.service";
import { getTeacherDetail } from "@/modules/teachers/services/teachers.service";
import { userFacingError } from "@/utils/user-facing-error";
import { getMyAnnualSchedule } from "../services/schedule.service";

const auth = useAuthStore();
const isTeacher = computed(() => auth.hasRole("subject_teacher"));

const academicYears = ref([]);
const selectedYearId = ref("");
const yearsLoading = ref(false);
const yearsError = ref("");

const occurrences = ref([]);
const scheduleMeta = ref(null);
const scheduleLoading = ref(false);
const scheduleError = ref("");

const selectedSemester = ref("all");
const selectedMonth = ref("all");
const searchQuery = ref("");
const currentDatePage = ref(1);
const datesPerPage = 10;

let activeController = null;
let scheduleRequestId = 0;

function parseLocalCalendarDate(dateStr) {
  if (typeof dateStr !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatLongCalendarDate(dateStr) {
  const date = parseLocalCalendarDate(dateStr);
  if (!date || Number.isNaN(date.getTime())) return dateStr || "—";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatShortCalendarDate(dateStr) {
  const date = parseLocalCalendarDate(dateStr);
  if (!date || Number.isNaN(date.getTime())) return dateStr || "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatMonthLabel(monthKey) {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(date);
}

function semesterKey(row) {
  const raw = String(row.semester_type || "").toLowerCase();
  if (raw === "ganjil" || raw === "odd") return "ganjil";
  if (raw === "genap" || raw === "even") return "genap";
  const name = String(row.semester_name || "").toLowerCase();
  if (name.includes("ganjil") || name.includes("odd")) return "ganjil";
  if (name.includes("genap") || name.includes("even")) return "genap";
  return "other";
}

function occurrenceKey(row) {
  return row.occurrence_key || `${row.slot_id || row.id}:${row.date}`;
}

const yearOptions = computed(() =>
  academicYears.value.map((year) => ({
    value: year.id,
    label: year.is_active ? `${year.name} (Aktif)` : year.name,
  })),
);

const semesterOptions = [
  { value: "all", label: "Semua semester" },
  { value: "ganjil", label: "Semester Ganjil" },
  { value: "genap", label: "Semester Genap" },
];

const monthOptions = computed(() => {
  const months = new Set();
  for (const row of occurrences.value) {
    if (typeof row.date === "string" && row.date.length >= 7) {
      months.add(row.date.slice(0, 7));
    }
  }
  const sorted = [...months].sort();
  return [
    { value: "all", label: "Semua bulan" },
    ...sorted.map((key) => ({ value: key, label: formatMonthLabel(key) })),
  ];
});

const summaryStats = computed(() => {
  let scheduled = 0;
  let substitute = 0;
  let cancelled = 0;
  for (const row of occurrences.value) {
    if (row.occurrence_status === "cancelled" || row.record_type === "cancellation") {
      cancelled += 1;
    } else if (row.occurrence_status === "substitute") {
      substitute += 1;
    } else {
      scheduled += 1;
    }
  }
  return {
    totalActive: scheduled + substitute,
    scheduled,
    substitute,
    cancelled,
  };
});

const filteredOccurrences = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return occurrences.value.filter((row) => {
    if (selectedSemester.value !== "all" && semesterKey(row) !== selectedSemester.value) {
      return false;
    }
    if (selectedMonth.value !== "all" && !String(row.date || "").startsWith(selectedMonth.value)) {
      return false;
    }
    if (q) {
      const haystack = [
        row.subject_name,
        row.class_name,
        row.effective_teacher_name,
        row.teacher_name,
        row.room_name,
        row.semester_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
});

const groupedByDate = computed(() => {
  const groups = new Map();
  for (const row of filteredOccurrences.value) {
    const key = row.date || "unknown";
    if (!groups.has(key)) {
      groups.set(key, {
        date: key,
        label: formatLongCalendarDate(key),
        semesterName: row.semester_name || "",
        items: [],
      });
    }
    groups.get(key).items.push(row);
  }
  return [...groups.values()];
});

const paginatedDateGroups = computed(() => {
  const start = (currentDatePage.value - 1) * datesPerPage;
  return groupedByDate.value.slice(start, start + datesPerPage);
});

const hasActiveLocalFilter = computed(
  () => selectedSemester.value !== "all" || selectedMonth.value !== "all" || searchQuery.value.trim() !== "",
);

function resetLocalFilters() {
  selectedSemester.value = "all";
  selectedMonth.value = "all";
  searchQuery.value = "";
  currentDatePage.value = 1;
}

async function resolveProfileAcademicYearId() {
  try {
    if (auth.hasRole("student") && auth.user?.student_id) {
      const student = await getStudentDetail(auth.user.student_id);
      const yearId = student?.academic_info?.academic_year_id;
      if (Number.isSafeInteger(yearId) && yearId > 0) return yearId;
    } else if (isTeacher.value && auth.user?.teacher_id) {
      const teacher = await getTeacherDetail(auth.user.teacher_id);
      const assignments = Array.isArray(teacher?.academic_info?.teaching_assignments)
        ? teacher.academic_info.teaching_assignments
        : [];
      const activeAssignment = assignments.find((a) => a?.active !== false && Number.isSafeInteger(a?.academic_year_id))
        || assignments.find((a) => Number.isSafeInteger(a?.academic_year_id));
      if (activeAssignment?.academic_year_id) return activeAssignment.academic_year_id;
    }
  } catch {
    // Fallback ke urutan master tahun ajaran
  }
  return null;
}

async function fetchAcademicYears() {
  yearsLoading.value = true;
  yearsError.value = "";
  try {
    const [rows, profileYearId] = await Promise.all([
      getAllAcademicYears(),
      resolveProfileAcademicYearId(),
    ]);
    academicYears.value = [...rows].sort((a, b) => {
      if (profileYearId) {
        if (a.id === profileYearId) return -1;
        if (b.id === profileYearId) return 1;
      }
      if (Boolean(a.is_active) !== Boolean(b.is_active)) {
        return Number(Boolean(b.is_active)) - Number(Boolean(a.is_active));
      }
      return b.id - a.id;
    });

    if (!academicYears.value.length) {
      selectedYearId.value = "";
      return;
    }

    const preferred =
      (profileYearId && academicYears.value.find((y) => y.id === profileYearId)) ||
      academicYears.value.find((y) => y.is_active === true) ||
      academicYears.value[0];
    selectedYearId.value = preferred.id;
  } catch (error) {
    console.error("Gagal memuat daftar tahun ajaran:", error);
    yearsError.value = userFacingError(error, "Daftar tahun ajaran belum dapat dimuat.");
  } finally {
    yearsLoading.value = false;
  }
}

async function fetchAnnualSchedule(yearId) {
  activeController?.abort();
  const currentId = ++scheduleRequestId;

  if (!yearId) {
    occurrences.value = [];
    scheduleMeta.value = null;
    scheduleError.value = "";
    scheduleLoading.value = false;
    return;
  }

  const controller = new AbortController();
  activeController = controller;
  scheduleLoading.value = true;
  scheduleError.value = "";
  occurrences.value = [];
  scheduleMeta.value = null;
  selectedSemester.value = "all";
  selectedMonth.value = "all";
  searchQuery.value = "";
  currentDatePage.value = 1;

  try {
    const result = await getMyAnnualSchedule(Number(yearId), {
      view: isTeacher.value ? "teaching" : undefined,
      signal: controller.signal,
    });
    if (currentId !== scheduleRequestId) return;
    occurrences.value = result.data;
    scheduleMeta.value = result.meta;
  } catch (error) {
    if (error?.name === "CanceledError" || error?.name === "AbortError" || currentId !== scheduleRequestId) {
      return;
    }
    if (error?.response?.status === 404) {
      scheduleError.value = "Jadwal untuk tahun ajaran ini tidak tersedia pada riwayat akunmu.";
    } else {
      console.error("Gagal memuat jadwal tahunan:", error);
      scheduleError.value = userFacingError(error, "Jadwal tahunan belum dapat dimuat. Coba lagi.");
    }
  } finally {
    if (currentId === scheduleRequestId) {
      scheduleLoading.value = false;
    }
  }
}

watch(selectedYearId, (nextYearId) => {
  fetchAnnualSchedule(nextYearId);
});

watch([selectedSemester, selectedMonth, searchQuery], () => {
  currentDatePage.value = 1;
});

onMounted(fetchAcademicYears);
onBeforeUnmount(() => {
  activeController?.abort();
  scheduleRequestId += 1;
});
</script>

<template>
  <DashboardLayout>
    <section class="schedule-page">
      <header class="schedule-page__header">
        <div>
          <span class="welcome-kicker">AKADEMIK</span>
          <h1>{{ isTeacher ? "Jadwal Mengajar" : "Jadwal Pelajaran" }}</h1>
          <p>Proyeksi jadwal lengkap untuk satu tahun ajaran sesuai riwayat akademikmu.</p>
        </div>
        <div class="schedule-page__year-picker">
          <BaseSelect
            v-model="selectedYearId"
            aria-label="Pilih tahun ajaran"
            placeholder="Pilih tahun ajaran"
            :options="yearOptions"
            :disabled="yearsLoading || academicYears.length === 0"
          />
        </div>
      </header>

      <BaseAlert v-if="yearsError" variant="danger" title="Tahun ajaran gagal dimuat">
        <div class="schedule-page__alert-row">
          <span>{{ yearsError }}</span>
          <BaseButton size="sm" variant="outline" @click="fetchAcademicYears">Coba lagi</BaseButton>
        </div>
      </BaseAlert>

      <div v-if="!yearsError && scheduleMeta && !scheduleLoading && !scheduleError" class="schedule-summary">
        <article class="schedule-summary__card">
          <span>Periode tahun ajaran</span>
          <strong>
            {{ scheduleMeta.start && scheduleMeta.end
              ? `${formatShortCalendarDate(scheduleMeta.start)} – ${formatShortCalendarDate(scheduleMeta.end)}`
              : scheduleMeta.academic_year_name || "—" }}
          </strong>
        </article>
        <article class="schedule-summary__card schedule-summary__card--active">
          <span>Pertemuan terjadwal</span>
          <strong>{{ summaryStats.totalActive }}</strong>
        </article>
        <article class="schedule-summary__card schedule-summary__card--sub">
          <span>Guru pengganti</span>
          <strong>{{ summaryStats.substitute }}</strong>
        </article>
        <article class="schedule-summary__card schedule-summary__card--cancel">
          <span>Dibatalkan</span>
          <strong>{{ summaryStats.cancelled }}</strong>
        </article>
      </div>

      <BaseCard>
        <template #header>
          <div class="schedule-card__heading">
            <div>
              <h2 class="schedule-card__title">Daftar Jadwal Tahunan</h2>
              <p class="schedule-card__description">
                Menampilkan jadwal efektif per tanggal beserta informasi guru pengganti dan pembatalan resmi.
              </p>
            </div>
            <span v-if="!scheduleLoading && occurrences.length" class="schedule-card__count">
              {{ filteredOccurrences.length }} sesi · {{ groupedByDate.length }} hari
            </span>
          </div>
        </template>

        <div v-if="occurrences.length > 0 && !scheduleLoading" class="schedule-filters">
          <div class="schedule-filters__select">
            <BaseSelect
              v-model="selectedSemester"
              aria-label="Filter semester"
              :options="semesterOptions"
            />
          </div>
          <div class="schedule-filters__select">
            <BaseSelect
              v-model="selectedMonth"
              aria-label="Filter bulan"
              :options="monthOptions"
            />
          </div>
          <input
            v-model="searchQuery"
            type="search"
            class="schedule-filters__search"
            :placeholder="isTeacher ? 'Cari mapel, kelas, atau ruang…' : 'Cari mapel, guru, atau ruang…'"
            aria-label="Cari jadwal"
          />
          <BaseButton
            v-if="hasActiveLocalFilter"
            size="sm"
            variant="outline"
            @click="resetLocalFilters"
          >
            Reset filter
          </BaseButton>
        </div>

        <div v-if="yearsLoading || scheduleLoading" class="schedule-page__loading" aria-label="Memuat jadwal tahunan">
          <BaseSkeleton variant="rounded" height="84px" :count="4" />
        </div>

        <BaseAlert v-else-if="scheduleError" variant="info" title="Jadwal belum dapat ditampilkan">
          <div class="schedule-page__alert-row">
            <span>{{ scheduleError }}</span>
            <BaseButton size="sm" variant="outline" @click="fetchAnnualSchedule(selectedYearId)">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <BaseEmptyState
          v-else-if="academicYears.length === 0 && !yearsError"
          title="Belum ada tahun ajaran"
          description="Data tahun ajaran belum tersedia untuk akunmu."
        />

        <BaseEmptyState
          v-else-if="occurrences.length === 0"
          title="Belum ada jadwal pada tahun ajaran ini"
          description="Tidak ada slot jadwal yang tercatat untuk tahun ajaran yang dipilih."
        />

        <BaseEmptyState
          v-else-if="groupedByDate.length === 0"
          title="Tidak ada jadwal sesuai filter"
          description="Coba ubah semester, bulan, atau kata kunci pencarian."
        />

        <div v-else class="schedule-days">
          <section v-for="group in paginatedDateGroups" :key="group.date" class="schedule-day">
            <div class="schedule-day__header">
              <h3>{{ group.label }}</h3>
              <span v-if="group.semesterName">{{ group.semesterName }}</span>
            </div>
            <div class="schedule-day__list">
              <article
                v-for="row in group.items"
                :key="occurrenceKey(row)"
                class="schedule-item"
                :class="{
                  'schedule-item--cancelled': row.occurrence_status === 'cancelled' || row.record_type === 'cancellation',
                  'schedule-item--substitute': row.occurrence_status === 'substitute',
                }"
              >
                <div class="schedule-item__time">
                  <strong>{{ row.start_time || "—" }} – {{ row.end_time || "—" }}</strong>
                  <span v-if="row.slot_number">Jam ke-{{ row.slot_number }}</span>
                </div>

                <div class="schedule-item__body">
                  <div class="schedule-item__title-row">
                    <h4>{{ row.subject_name || "Mata pelajaran tidak tersedia" }}</h4>
                    <span
                      v-if="row.occurrence_status === 'cancelled' || row.record_type === 'cancellation'"
                      class="schedule-badge schedule-badge--cancelled"
                    >
                      Dibatalkan
                    </span>
                    <span
                      v-else-if="row.occurrence_status === 'substitute'"
                      class="schedule-badge schedule-badge--substitute"
                    >
                      Guru Pengganti
                    </span>
                  </div>

                  <div class="schedule-item__meta">
                    <span v-if="row.class_name">Kelas: <strong>{{ row.class_name }}</strong></span>
                    <span v-if="row.occurrence_status !== 'cancelled' && row.record_type !== 'cancellation'">
                      Pengajar: <strong>{{ row.effective_teacher_name || row.teacher_name || "—" }}</strong>
                      <template v-if="row.occurrence_status === 'substitute' && row.teacher_name && row.teacher_name !== row.effective_teacher_name">
                        (menggantikan {{ row.teacher_name }})
                      </template>
                    </span>
                    <span v-if="row.room_name">Ruang: <strong>{{ row.room_name }}</strong></span>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>

        <BasePagination
          v-if="groupedByDate.length > datesPerPage && !scheduleLoading && !scheduleError"
          :model-value="currentDatePage"
          :total-items="groupedByDate.length"
          :per-page="datesPerPage"
          @page-change="(page) => { currentDatePage = page; }"
        />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.schedule-page { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.schedule-page__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.schedule-page__header h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 clamp(27px,3vw,34px) 'Plus Jakarta Sans', sans-serif; letter-spacing: -.04em; }
.schedule-page__header p { margin: 0; color: #697b9a; font-size: 13px; }
.schedule-page__year-picker { width: min(100%, 260px); flex: 0 0 260px; }
.schedule-page__alert-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.schedule-page__loading { display: grid; gap: 12px; }

.schedule-summary { display: grid; grid-template-columns: minmax(200px, 1.3fr) repeat(3, minmax(0, 1fr)); gap: 12px; }
.schedule-summary__card { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding: 15px 16px; border: 1px solid #e4ebf2; border-radius: 12px; background: #fff; }
.schedule-summary__card span { color: #697b9a; font-size: 12px; }
.schedule-summary__card strong { color: #1e2d4a; font: 800 18px 'Plus Jakarta Sans', sans-serif; }
.schedule-summary__card--active strong { color: #1d4ed8; font-size: 23px; }
.schedule-summary__card--sub strong { color: #b54708; font-size: 23px; }
.schedule-summary__card--cancel strong { color: #b42318; font-size: 23px; }

.schedule-card__heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.schedule-card__title { margin: 0 0 4px; color: #1e2d4a; font: 700 16px 'Plus Jakarta Sans', sans-serif; }
.schedule-card__description { margin: 0; color: #697b9a; font-size: 13px; }
.schedule-card__count { padding: 5px 10px; border-radius: 999px; background: #f1f5fb; color: #344563; font-size: 11px; font-weight: 700; white-space: nowrap; }

.schedule-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 18px; }
.schedule-filters__select { width: min(100%, 210px); }
.schedule-filters__search { flex: 1 1 220px; min-height: 40px; padding: 8px 12px; border: 1px solid #d9e0eb; border-radius: 9px; color: #344563; background: #fff; font: inherit; font-size: 13px; }

.schedule-days { display: grid; gap: 18px; }
.schedule-day { display: grid; gap: 10px; }
.schedule-day__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 6px; border-bottom: 1px solid #edf1f5; }
.schedule-day__header h3 { margin: 0; color: #1e2d4a; font: 700 14px 'Plus Jakarta Sans', sans-serif; }
.schedule-day__header span { color: #78869d; font-size: 11px; font-weight: 600; }

.schedule-day__list { display: grid; gap: 10px; }
.schedule-item { display: grid; grid-template-columns: 138px minmax(0, 1fr); gap: 14px; padding: 14px 16px; border: 1px solid #e6ecf3; border-left: 3px solid #315fe8; border-radius: 11px; background: #fff; }
.schedule-item--substitute { border-left-color: #d97706; background: #fffdf7; }
.schedule-item--cancelled { border-left-color: #dc2626; background: #fefafa; opacity: .88; }
.schedule-item__time { display: flex; flex-direction: column; gap: 4px; color: #1e2d4a; font-size: 13px; }
.schedule-item__time span { color: #697b9a; font-size: 11px; font-weight: 600; }
.schedule-item__body { display: grid; gap: 6px; min-width: 0; }
.schedule-item__title-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.schedule-item__title-row h4 { margin: 0; color: #1e2d4a; font: 700 14px 'Plus Jakarta Sans', sans-serif; }
.schedule-item__meta { display: flex; flex-wrap: wrap; gap: 8px 18px; color: #64748b; font-size: 12px; }
.schedule-item__meta strong { color: #334155; font-weight: 600; }

.schedule-badge { padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.schedule-badge--substitute { background: #fffaeb; color: #b54708; }
.schedule-badge--cancelled { background: #fef3f2; color: #b42318; }

@media (max-width: 860px) {
  .schedule-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .schedule-page__header, .schedule-card__heading { flex-direction: column; align-items: stretch; }
  .schedule-page__year-picker { width: 100%; flex-basis: auto; }
  .schedule-item { grid-template-columns: 1fr; gap: 8px; }
}
@media (max-width: 560px) {
  .schedule-summary { grid-template-columns: 1fr; }
  .schedule-page__alert-row, .schedule-day__header { flex-direction: column; align-items: flex-start; }
  .schedule-filters__select { width: 100%; }
}
</style>

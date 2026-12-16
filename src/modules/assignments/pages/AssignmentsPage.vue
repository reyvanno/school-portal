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
import { useToastStore } from "@/stores/toast.store";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { createLearningAssignment, getAssessmentComponents, getLearningAssignments, getMySubmission, getMyTeachingAssignments, publishLearningAssignment } from "../services/assignments.service";

const auth = useAuthStore();
const toast = useToastStore();
const { semesters, classLabel, academicYearLabel, subjectLabel } = useAcademicLabels({ include: ["classes", "academicYears", "semesters", "subjects"] });
const assignments = ref([]);
const metadata = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const currentPage = ref(1);
const perPage = 20;
const teachingAssignments = ref([]);
const teachingAssignmentsLoading = ref(false);
const createOpen = ref(false);
const createLoading = ref(false);
const mutationError = ref("");
const createForm = ref({ teaching_assignment_id: "", semester_id: "", title: "", due_at: "", description: "", component_id: "", assignment_type: "", max_score: "" });
const assessmentComponents = ref([]); const componentsLoading = ref(false); const componentsError = ref("");
const publishingId = ref(null);
const studentSubmissionStates = ref({});
const studentStatusFilter = ref("all");
const studentStatusLoading = ref(false);
let requestId = 0;
let submissionStatusRequestId = 0;

const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isAdmin = computed(() => auth.hasRole("academic_admin") || auth.hasRole("system_admin"));
const pageDescription = computed(() =>
  isTeacher.value
    ? "Pantau tugas pembelajaran yang terhubung dengan penugasan mengajarmu."
    : isAdmin.value ? "Pantau tugas pembelajaran dan pengumpulan siswa." : "Lihat tugas yang diberikan untuk kegiatan belajarmu.",
);
const selectedTeachingAssignment = computed(() => teachingAssignments.value.find((item) => String(item.id) === String(createForm.value.teaching_assignment_id)) || null);
const semesterChoices = computed(() => semesters.value.filter((item) => !selectedTeachingAssignment.value?.academic_year_id || Number(item.academic_year_id) === Number(selectedTeachingAssignment.value.academic_year_id)));
const submissionStatusLabels = { pending: "Belum dikerjakan", submitted: "Menunggu pemeriksaan", late: "Terlambat", graded: "Sudah dinilai" };
const visibleAssignments = computed(() => assignments.value.filter((item) => studentStatusFilter.value === "all" || studentSubmissionStates.value[item.id]?.state === studentStatusFilter.value));

async function loadStudentSubmissionStates(items, activeRequestId) {
  const statusRequest = ++submissionStatusRequestId;
  studentSubmissionStates.value = {};
  if (!auth.hasRole("student") || !items.length) { studentStatusLoading.value = false; return; }
  studentStatusLoading.value = true;
  const settled = await Promise.allSettled(items.map((item) => getMySubmission(item.id)));
  if (activeRequestId !== requestId || statusRequest !== submissionStatusRequestId) return;
  studentSubmissionStates.value = Object.fromEntries(items.map((item, index) => {
    const result = settled[index];
    return [item.id, result.status === "fulfilled" ? { state: result.value.state } : { state: "unknown" }];
  }));
  studentStatusLoading.value = false;
}

watch(() => selectedTeachingAssignment.value?.subject_id, async (subjectId) => {
  assessmentComponents.value = []; componentsError.value = "";
  if (!subjectId) return;
  componentsLoading.value = true;
  try { assessmentComponents.value = (await getAssessmentComponents(subjectId)).data.filter((item) => item.active); }
  catch (cause) { console.error("Katalog komponen penilaian tidak dapat dimuat:", cause); componentsError.value = userFacingError(cause, "Komponen penilaian belum dapat dimuat."); }
  finally { componentsLoading.value = false; }
});

async function loadTeachingAssignments() {
  if (!isTeacher.value) return;
  teachingAssignmentsLoading.value = true;
  try {
    const result = await getMyTeachingAssignments({ perPage: 100 });
    teachingAssignments.value = result.data.filter((item) => item.active);
  } catch (error) {
    mutationError.value = userFacingError(error, "Daftar penugasan mengajar belum dapat dimuat.");
  } finally {
    teachingAssignmentsLoading.value = false;
  }
}

async function createAssignment() {
  mutationError.value = "";
  if (!createForm.value.teaching_assignment_id || !createForm.value.title.trim() || !createForm.value.due_at) {
    mutationError.value = "Pilih penugasan dan isi judul serta tenggat.";
    return;
  }
  if (selectedTeachingAssignment.value && !selectedTeachingAssignment.value.semester_id && !createForm.value.semester_id) {
    mutationError.value = "Pilih semester penilaian untuk penugasan sepanjang tahun.";
    return;
  }
  createLoading.value = true;
  try {
    const due = new Date(createForm.value.due_at);
    await createLearningAssignment({
      teaching_assignment_id: Number(createForm.value.teaching_assignment_id),
      title: createForm.value.title,
      due_at: due.toISOString(),
      description: createForm.value.description,
      assignment_type: createForm.value.assignment_type,
      ...(createForm.value.component_id ? { component_id: Number(createForm.value.component_id) } : {}),
      ...(createForm.value.max_score ? { max_score: Number(createForm.value.max_score) } : {}),
      ...(createForm.value.semester_id ? { semester_id: createForm.value.semester_id } : {}),
    });
    createForm.value = { teaching_assignment_id: "", semester_id: "", title: "", due_at: "", description: "", component_id: "", assignment_type: "", max_score: "" };
    createOpen.value = false;
    toast.success("Tugas berhasil dibuat sebagai draft.");
    await fetchAssignments();
  } catch (error) {
    mutationError.value = "";
    toast.error(userFacingError(error, "Tugas belum berhasil dibuat."));
  } finally {
    createLoading.value = false;
  }
}

async function publishAssignment(assignment) {
  mutationError.value = "";
  publishingId.value = assignment.id;
  try {
    await publishLearningAssignment(assignment.id);
    toast.success("Tugas berhasil dipublikasikan.");
    await fetchAssignments();
  } catch (error) {
    mutationError.value = "";
    toast.error(userFacingError(error, "Tugas belum berhasil dipublikasikan."));
  } finally {
    publishingId.value = null;
  }
}

const stateLabels = {
  draft: "Draft",
  published: "Dipublikasikan",
  closed: "Ditutup",
};

const stateClasses = {
  draft: "assignment-state--draft",
  published: "assignment-state--published",
  closed: "assignment-state--closed",
};

function formatDateTime(value) {
  if (!value) return "Belum ditentukan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

async function fetchAssignments() {
  const activeRequestId = ++requestId;
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await getLearningAssignments({
      page: currentPage.value,
      perPage,
    });

    if (activeRequestId !== requestId) return;
    assignments.value = response.data;
    metadata.value = response.meta;
    void loadStudentSubmissionStates(response.data, activeRequestId);
  } catch (error) {
    if (activeRequestId !== requestId) return;
    console.error("Gagal memuat daftar tugas:", error);
    errorMessage.value = userFacingError(error, "Daftar tugas belum dapat dimuat.");
  } finally {
    if (activeRequestId === requestId) loading.value = false;
  }
}

function changePage(page) {
  if (page !== currentPage.value) currentPage.value = page;
}

watch(currentPage, fetchAssignments, { immediate: true });
loadTeachingAssignments();
onBeforeUnmount(() => {
  requestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="assignments-page">
      <header class="assignments-page__header">
        <div>
          <span class="assignments-page__eyebrow">AKADEMIK</span>
          <h1>Tugas Pembelajaran</h1>
          <p>{{ pageDescription }}</p>
        </div>
        <div v-if="metadata" class="assignments-page__total">
          <strong>{{ metadata.total }}</strong>
          <span>Total tugas</span>
        </div>
      </header>

      <BaseCard>
        <template #header>
          <div>
              <h2 class="assignments-page__card-title">Daftar Tugas</h2>
            <p class="assignments-page__card-description">
              Tugas ditampilkan sesuai kelas dan mata pelajaran yang tersedia untukmu.
            </p>
          </div>
          <div class="assignments-page__actions">
            <BaseButton v-if="isTeacher" size="sm" :disabled="teachingAssignmentsLoading || teachingAssignments.length === 0" @click="createOpen = !createOpen">Buat tugas</BaseButton>
            <BaseButton variant="outline" size="sm" :loading="loading" @click="fetchAssignments">Muat ulang</BaseButton>
          </div>
        </template>

        <BaseAlert v-if="mutationError" variant="danger" title="Operasi tugas gagal">{{ mutationError }}</BaseAlert>
        <BaseAlert v-if="isTeacher" variant="info" title="Informasi tugas">Setelah menyimpan draft, buka detail tugas untuk mengunggah materi lampiran, rubrik, atau tautan referensi sebelum dipublikasikan.</BaseAlert>
        <div v-if="auth.hasRole('student') && assignments.length" class="assignment-status-filters" role="group" aria-label="Filter status tugas">
          <button v-for="filter in [{ key: 'all', label: 'Semua' }, { key: 'pending', label: 'Belum dikerjakan' }, { key: 'submitted', label: 'Menunggu pemeriksaan' }, { key: 'late', label: 'Terlambat' }, { key: 'graded', label: 'Sudah dinilai' }, { key: 'unknown', label: 'Status belum tersedia' }]" :key="filter.key" type="button" :disabled="studentStatusLoading" :aria-pressed="studentStatusFilter === filter.key" :class="{ 'assignment-status-filters__active': studentStatusFilter === filter.key }" @click="studentStatusFilter = filter.key">{{ filter.label }}</button>
        </div>
        <form v-if="createOpen && isTeacher" class="assignment-create-form" @submit.prevent="createAssignment">
          <h3>Buat tugas baru</h3>
          <label>Penugasan mengajar
            <select v-model="createForm.teaching_assignment_id" required>
              <option value="" disabled>Pilih penugasan</option>
              <option v-for="item in teachingAssignments" :key="item.id" :value="String(item.id)">{{ classLabel(item.class_id) }} · {{ subjectLabel(item.subject_id) }} · {{ academicYearLabel(item.academic_year_id) }}</option>
            </select>
          </label>
          <p v-if="selectedTeachingAssignment && !selectedTeachingAssignment.semester_id" class="assignment-create-form__hint">Penugasan berlaku sepanjang tahun. Pilih semester penilaian untuk tugas ini.</p>
          <label v-if="selectedTeachingAssignment && !selectedTeachingAssignment.semester_id">Semester penilaian
            <select v-model="createForm.semester_id" required><option value="" disabled>Pilih semester</option><option v-for="item in semesterChoices" :key="item.id" :value="String(item.id)">{{ academicYearLabel(item.academic_year_id) }} · {{ item.name === "odd" ? "Ganjil" : "Genap" }}</option></select>
          </label>
          <label>Judul tugas<input v-model="createForm.title" required /></label>
          <label>Instruksi<textarea v-model="createForm.description" rows="4" /></label>
          <label>Jenis tugas<select v-model="createForm.assignment_type"><option value="">Tidak ditentukan</option><option value="homework">Pekerjaan rumah</option><option value="quiz">Kuis</option><option value="project">Proyek</option><option value="practicum">Praktik</option></select></label>
          <label>Komponen penilaian<select v-model="createForm.component_id" :disabled="componentsLoading || !!componentsError"><option value="">Tanpa komponen khusus</option><option v-for="item in assessmentComponents" :key="item.id" :value="String(item.id)">{{ item.name }} ({{ item.code }})</option></select></label>
          <p v-if="!componentsError" class="assignment-create-form__hint">Pilih komponen penilaian agar nilai tugas otomatis masuk ke rekap Nilai Akademik (Gradebook) dan Rapor.</p>
          <p v-if="componentsError" class="assignment-create-form__hint">{{ componentsError }}</p>
          <label>Nilai maksimum<input v-model="createForm.max_score" type="number" min="0.01" step="any" /></label>
          <label>Tenggat<input v-model="createForm.due_at" type="datetime-local" required /></label>
          <div class="assignment-create-form__buttons">
            <BaseButton type="submit" :loading="createLoading">Simpan sebagai draft</BaseButton>
            <BaseButton type="button" variant="ghost" @click="createOpen = false">Batal</BaseButton>
          </div>
        </form>

        <BaseAlert v-if="errorMessage" variant="danger" title="Daftar tugas gagal dimuat">
          <div class="assignments-page__error">
            <span>{{ errorMessage }}</span>
            <BaseButton variant="outline" size="sm" @click="fetchAssignments">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="assignments-page__skeleton" aria-label="Memuat daftar tugas">
          <BaseSkeleton variant="rounded" height="104px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="metadata && metadata.total === 0"
          title="Belum ada tugas"
          description="Belum ada tugas yang tersedia untuk akunmu saat ini."
        />

        <BaseEmptyState
          v-else-if="metadata && assignments.length === 0"
          title="Tidak ada tugas di halaman ini"
          description="Coba buka halaman daftar tugas lainnya."
        />

        <div v-else-if="metadata && visibleAssignments.length" class="assignments-list">
          <article v-for="assignment in visibleAssignments" :key="assignment.id" class="assignment-item">
            <div class="assignment-item__main">
              <div class="assignment-item__title-row">
                <h3>{{ assignment.title }}</h3>
                <span class="assignment-state" :class="stateClasses[assignment.state]">
                  {{ auth.hasRole('student') ? (submissionStatusLabels[studentSubmissionStates[assignment.id]?.state] || 'Status belum tersedia') : stateLabels[assignment.state] }}
                </span>
              </div>
              <div class="assignment-item__meta">
                <span>{{ assignment.class_name || classLabel(assignment.class_id) }}</span>
                <span>{{ assignment.subject_name || subjectLabel(assignment.subject_id) }}</span>
                <span>Guru: {{ assignment.teacher_name || "Informasi guru belum tersedia" }}</span>
                <span v-if="assignment.published_at">
                  Diberikan {{ formatDateTime(assignment.published_at) }}
                </span>
                <span v-else>Belum dipublikasikan</span>
              </div>
            </div>
            <div class="assignment-item__deadline">
              <span>Batas pengumpulan</span>
              <strong>{{ formatDateTime(assignment.due_at) }}</strong>
            </div>
            <RouterLink
              class="assignment-item__detail-link"
              :to="{ name: 'assignment-detail', params: { id: assignment.id } }"
            >
              Detail tugas <span aria-hidden="true">→</span>
            </RouterLink>
            <BaseButton v-if="isTeacher && assignment.state === 'draft'" size="sm" variant="outline" :loading="publishingId === assignment.id" @click="publishAssignment(assignment)">Publikasikan</BaseButton>
          </article>
        </div>
        <BaseEmptyState v-else-if="metadata && assignments.length" title="Tidak ada tugas pada status ini" description="Coba pilih status lainnya untuk melihat tugas yang tersedia." />

        <BasePagination
          v-if="metadata && metadata.total > 0 && !errorMessage"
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
.assignments-page { display: flex; flex-direction: column; gap: 22px; min-width: 0; }
.assignment-status-filters{display:flex;flex-wrap:wrap;gap:7px;margin:14px 0}.assignment-status-filters button{padding:8px 11px;border:1px solid #e1e7f0;border-radius:999px;background:#fff;color:#475467;font:inherit;font-size:11px;cursor:pointer}.assignment-status-filters button:hover,.assignment-status-filters .assignment-status-filters__active{border-color:#315fe8;background:#eef3ff;color:#234bd0}
.assignments-page__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; }
.assignments-page__eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .12em; }
.assignments-page__header h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 24px 'Plus Jakarta Sans', sans-serif; }
.assignments-page__header p, .assignments-page__card-description { margin: 0; color: #697b9a; font-size: 13px; line-height: 1.6; }
.assignments-page__total { display: flex; flex-direction: column; align-items: flex-end; color: #697b9a; font-size: 12px; }
.assignments-page__total strong { color: #1b2c50; font-size: 25px; }
.assignments-page__card-title { margin: 0 0 5px; color: #1e2d4a; font: 700 16px 'Plus Jakarta Sans', sans-serif; }
.assignments-page__skeleton, .assignments-list { display: grid; gap: 12px; }
.assignments-page__error { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
.assignments-page__actions,.assignment-create-form__buttons { display:flex;align-items:center;gap:8px;flex-wrap:wrap }
.assignment-create-form{display:grid;gap:12px;margin-bottom:18px;padding:16px;border:1px solid #dce4f0;border-radius:10px;background:#fbfcfe}.assignment-create-form h3{margin:0;color:#263654;font-size:14px}.assignment-create-form label{display:grid;gap:6px;color:#475467;font-size:12px;font-weight:700}.assignment-create-form input,.assignment-create-form select,.assignment-create-form textarea{min-height:38px;padding:8px 10px;border:1px solid #d0d5dd;border-radius:7px;color:#344054;font:inherit}.assignment-create-form__hint{margin:0;color:#9a6700;font-size:12px}
.assignment-item { display: flex; align-items: center; justify-content: space-between; gap: 22px; padding: 17px; border: 1px solid #e9edf4; border-radius: 11px; }
.assignment-item__main { min-width: 0; }
.assignment-item__title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.assignment-item__title-row h3 { margin: 0; color: #243653; font-size: 14px; font-weight: 700; overflow-wrap: anywhere; }
.assignment-item__meta { display: flex; flex-wrap: wrap; gap: 7px 14px; margin-top: 10px; color: #718096; font-size: 11px; }
.assignment-state { display: inline-flex; align-items: center; padding: 4px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; white-space: nowrap; }
.assignment-state--draft { color: #475467; background: #f2f4f7; }
.assignment-state--published { color: #175cd3; background: #eff8ff; }
.assignment-state--closed { color: #b42318; background: #fef3f2; }
.assignment-item__deadline { display: flex; flex: 0 0 190px; flex-direction: column; gap: 5px; color: #718096; font-size: 11px; }
.assignment-item__deadline strong { color: #344054; font-size: 12px; font-weight: 600; }
.assignment-item__detail-link { color: #315fe8; font-size: 11px; font-weight: 700; text-decoration: none; white-space: nowrap; }
.assignment-item__detail-link:hover { text-decoration: underline; }
@media (max-width: 680px) {
  .assignments-page__header, .assignment-item { align-items: flex-start; flex-direction: column; }
  .assignments-page__total { align-items: flex-start; }
  .assignment-item__deadline { flex-basis: auto; }
  .assignments-page__error { align-items: flex-start; flex-direction: column; }
}
.assignments-page { gap: 20px; }
.assignments-page__header { padding: 0 0 18px; border-bottom: 1px solid #dfe7ed; }
.assignments-page__header h1 { font-size: clamp(27px, 3vw, 34px); letter-spacing: -.04em; }
.assignment-status-filters { padding: 4px 0 14px; border-bottom: 1px solid #edf1f4; }
.assignment-status-filters button { min-height: 38px; padding: 8px 13px; }
.assignment-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px 20px; padding: 19px 20px; border-radius: 13px; }
.assignment-item__main { min-width: 0; }
.assignment-item__title-row { align-items: flex-start; gap: 10px; }
.assignment-item__meta { display: flex; flex-wrap: wrap; gap: 7px 14px; }
.assignment-item__deadline { align-self: center; padding: 8px 11px; border: 1px solid #e5ebef; border-radius: 9px; background: #f8fafb; }
@media (max-width: 650px) { .assignment-item { display: flex; align-items: stretch; } .assignment-item__deadline { align-self: flex-start; } }
</style>

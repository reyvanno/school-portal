<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getGradebookMonitoring } from "@/modules/grades/services/grades.service";
import { getAllHomeroomAssignments, getAllHomeroomSemesters } from "../services/homeroom.service";

const assignments = ref([]); const semesters = ref([]); const selectedAssignmentId = ref(""); const selectedSemesterId = ref("");
const { classLabel, academicYearLabel, semesterLabel } = useAcademicLabels({ include: ["classes", "academicYears", "semesters"] });
const rows = ref([]); const meta = ref(null); const page = ref(1); const loadingOptions = ref(true); const loading = ref(false); const error = ref("");
let requestId = 0; let optionsId = 0;
const assignment = computed(() => assignments.value.find((item) => String(item.id) === selectedAssignmentId.value));
const semesterChoices = computed(() => semesters.value.filter((item) => !assignment.value || Number(item.academic_year_id) === Number(assignment.value.academic_year_id)));
const statusLabels = { missing: "Belum tersedia", unconfigured: "Belum dikonfigurasi", incomplete: "Belum lengkap", complete: "Lengkap" };
const score = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);

async function loadOptions() {
  const current = ++optionsId; loadingOptions.value = true; error.value = "";
  try {
    const [assignmentRows, semesterRows] = await Promise.all([getAllHomeroomAssignments(), getAllHomeroomSemesters()]);
    if (current !== optionsId) return;
    assignments.value = [...assignmentRows].sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || b.id - a.id);
    semesters.value = [...semesterRows].sort((a, b) => Number(Boolean(b.is_active)) - Number(Boolean(a.is_active)) || b.id - a.id);
    if (!assignments.value.some((item) => String(item.id) === selectedAssignmentId.value)) selectedAssignmentId.value = assignments.value[0] ? String(assignments.value[0].id) : "";
    const matching = semesters.value.filter((item) => Number(item.academic_year_id) === Number(assignment.value?.academic_year_id));
    const first = matching.find((item) => item.is_active === true) || matching[0];
    if (!semesterChoices.value.some((item) => String(item.id) === selectedSemesterId.value)) selectedSemesterId.value = first ? String(first.id) : "";
  } catch (cause) { if (current !== optionsId) return; console.error("Gagal memuat filter monitoring nilai wali kelas:", cause); error.value = userFacingError(cause, "Pilihan kelas dan semester belum dapat dimuat."); }
  finally { if (current === optionsId) loadingOptions.value = false; }
}

async function load() {
  const current = ++requestId; error.value = ""; rows.value = []; meta.value = null;
  if (!assignment.value || !selectedSemesterId.value) { loading.value = false; return; }
  loading.value = true;
  try {
    const result = await getGradebookMonitoring({ page: page.value, perPage: 20, semester_id: Number(selectedSemesterId.value), class_id: assignment.value.class_id, academic_year_id: assignment.value.academic_year_id });
    if (current !== requestId) return;
    rows.value = result.data; meta.value = result.meta;
  } catch (cause) { if (current !== requestId) return; console.error("Gagal memuat monitoring gradebook wali kelas:", cause); error.value = userFacingError(cause, "Ringkasan nilai belum dapat dimuat."); }
  finally { if (current === requestId) loading.value = false; }
}
watch(selectedAssignmentId, () => {
  page.value = 1;
  if (!semesterChoices.value.some((item) => String(item.id) === selectedSemesterId.value)) {
    const preferred = semesterChoices.value.find((item) => item.is_active === true) || semesterChoices.value[0];
    selectedSemesterId.value = preferred ? String(preferred.id) : "";
  }
});
watch([selectedAssignmentId, selectedSemesterId, page], load);
loadOptions();
onBeforeUnmount(() => { requestId++; optionsId++; });
</script>

<template>
  <DashboardLayout><main class="homeroom-grades">
    <header class="page-heading"><div><span class="eyebrow">WALI KELAS</span><h1>Monitoring Nilai</h1><p>Ringkasan kelengkapan gradebook untuk kelas binaan. Rincian komponen dan perubahan nilai tidak tersedia untuk wali kelas.</p></div><BaseButton size="sm" variant="outline" :loading="loadingOptions || loading" @click="loadOptions">Muat ulang</BaseButton></header>
    <BaseCard>
      <div class="filters"><label>Kelas<select v-model="selectedAssignmentId" :disabled="loadingOptions"><option value="">Pilih kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">{{ classLabel(item.class_id) }} · {{ academicYearLabel(item.academic_year_id) }}</option></select></label><label>Semester<select v-model="selectedSemesterId" :disabled="loadingOptions || !semesterChoices.length"><option value="">Pilih semester</option><option v-for="item in semesterChoices" :key="item.id" :value="String(item.id)">{{ semesterLabel(item.id) }}</option></select></label></div>
      <BaseAlert v-if="error" variant="danger" title="Monitoring nilai belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loadingOptions || loading" class="skeletons"><BaseSkeleton variant="rounded" height="60px" :count="3" /></div>
      <BaseEmptyState v-else-if="!assignments.length" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas pada akun ini." />
      <BaseEmptyState v-else-if="!selectedSemesterId" title="Pilih semester" description="Pilih semester untuk melihat status kelengkapan nilai." />
      <BaseEmptyState v-else-if="meta?.total === 0" title="Belum ada ringkasan nilai" description="Backend tidak mengembalikan gradebook dalam cakupan kelas dan semester ini." />
      <div v-else-if="meta" class="table-wrap"><table><thead><tr><th>Siswa</th><th>Mata pelajaran</th><th>Status kelengkapan</th><th>Status gradebook</th><th>Nilai akhir</th></tr></thead><tbody><tr v-for="item in rows" :key="`${item.enrollment_id}-${item.subject_id}-${item.teaching_assignment_id}`"><td data-label="Siswa">{{ item.student_name }}</td><td data-label="Mata pelajaran">{{ item.subject_name }}</td><td data-label="Kelengkapan"><span class="badge">{{ statusLabels[item.configuration_status] || item.configuration_status }}</span></td><td data-label="Status">{{ item.state || "Belum tersedia" }}</td><td data-label="Nilai akhir">{{ score(item.final_score) }}</td></tr></tbody></table></div>
      <BasePagination v-if="meta?.total > 0 && !error" :model-value="page" :total-items="meta.total" :per-page="meta.per_page" @page-change="page = $event" />
    </BaseCard>
  </main></DashboardLayout>
</template>

<style scoped>
.homeroom-grades{display:grid;gap:18px;min-width:0}.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:15px}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.page-heading h1{margin:7px 0;color:#1b2c50;font-size:24px}.page-heading p{max-width:760px;margin:0;color:#697b9a;font-size:13px;line-height:1.6}.filters{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}.filters label{display:grid;gap:5px;min-width:210px;color:#697b9a;font-size:11px}.filters select{padding:9px;border:1px solid #d7deeb;border-radius:8px;background:#fff;color:#263654}.table-wrap{width:100%;overflow-x:auto}table{width:100%;min-width:760px;border-collapse:collapse}th,td{padding:12px;text-align:left;border-bottom:1px solid #edf0f5;font-size:12px}th{background:#f8f9fc;color:#667085;font-size:11px}td{color:#43516a}.badge{display:inline-block;padding:4px 8px;border-radius:999px;background:#eef2ff;color:#344da1;font-size:10px;font-weight:700}.skeletons{display:grid;gap:8px}.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:720px){.page-heading,.alert-row{align-items:flex-start;flex-direction:column}.table-wrap{overflow:visible}table{min-width:0}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}tbody,tr,td{display:block;width:100%}tr{padding:10px 0;border-bottom:1px solid #e9edf4}td{display:flex;justify-content:space-between;gap:16px;padding:7px 2px;border:0}td::before{content:attr(data-label);color:#7b879b;font-size:11px}.filters,.filters label{width:100%}}
</style>

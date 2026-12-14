<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getAllHomeroomAssignments, getHomeroomStudents } from "../services/homeroom.service";

const students = ref([]); const meta = ref(null); const loading = ref(false); const error = ref("");
const { classLabel, academicYearLabel } = useAcademicLabels({ include: ["classes", "academicYears"] });
const assignments = ref([]); const selectedAssignmentId = ref("");
const selectedAssignment = computed(() => assignments.value.find((item) => String(item.id) === selectedAssignmentId.value));
const search = ref(""); const page = ref(1); const perPage = 20; let requestId = 0; let debounce;
async function load() {
  const request = ++requestId; loading.value = true; error.value = "";
  if (!selectedAssignment.value) { students.value = []; meta.value = null; loading.value = false; return; }
  try { const result = await getHomeroomStudents({ page: page.value, perPage, search: search.value, classId: selectedAssignment.value.class_id, academicYearId: selectedAssignment.value.academic_year_id }); if (request !== requestId) return; students.value = result.data; meta.value = result.meta; }
  catch (cause) { if (request !== requestId) return; console.error("Gagal memuat siswa binaan:", cause); error.value = userFacingError(cause, "Data siswa belum dapat dimuat. Coba lagi."); }
  finally { if (request === requestId) loading.value = false; }
}
function searchChanged(value) { search.value = value; page.value = 1; clearTimeout(debounce); debounce = setTimeout(load, 300); }
const enrollmentStatusLabels = { active: "Aktif", completed: "Selesai", cancelled: "Dibatalkan" };
async function loadAssignments() {
  error.value = "";
  try {
    const rows = await getAllHomeroomAssignments();
    assignments.value = [...rows].sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || b.id - a.id);
    if (!assignments.value.some((item) => String(item.id) === selectedAssignmentId.value)) selectedAssignmentId.value = assignments.value[0] ? String(assignments.value[0].id) : "";
    if (!assignments.value.length) { students.value = []; meta.value = null; }
  } catch (cause) { console.error("Gagal memuat kelas binaan:", cause); error.value = userFacingError(cause, "Daftar kelas binaan belum dapat dimuat."); }
}
watch([page, selectedAssignmentId], load, { immediate: true });
loadAssignments();
onBeforeUnmount(() => { requestId++; clearTimeout(debounce); });
</script>

<template>
  <DashboardLayout><main class="homeroom-page"><header class="page-heading"><div><span class="eyebrow">WALI KELAS</span><h1>Data Siswa</h1><p>Daftar siswa pada cakupan kelas yang diberikan server.</p></div></header>
    <BaseCard><template #header><div><h2>Siswa dalam cakupan kelas</h2><p class="muted">Data hanya untuk dibaca; perubahan biodata dikelola sekolah.</p></div><BaseButton size="sm" variant="outline" :loading="loading" @click="load">Muat ulang</BaseButton></template>
      <div class="toolbar"><label>Kelas dan tahun ajaran<select v-model="selectedAssignmentId" :disabled="!assignments.length"><option value="">Pilih kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">{{ classLabel(item.class_id) }} · {{ academicYearLabel(item.academic_year_id) }}</option></select></label><BaseSearch :model-value="search" placeholder="Cari nama siswa" @update:model-value="searchChanged" /></div>
      <BaseAlert v-if="error" variant="danger" title="Data siswa belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="56px" :count="4" /></div>
      <BaseEmptyState v-else-if="!selectedAssignment" title="Pilih kelas binaan" description="Pilih kelas yang tersedia pada penugasan akun ini." />
      <BaseEmptyState v-else-if="meta?.total === 0" title="Siswa tidak ditemukan" description="Tidak ada siswa yang cocok dalam cakupan kelas dan tahun ajaran ini." />
      <div v-else-if="meta" class="table-wrap"><table><thead><tr><th>Nama</th><th>NIS</th><th>NISN</th><th>Kelas</th><th>Status penempatan</th><th></th></tr></thead><tbody><tr v-for="student in students" :key="student.id"><td data-label="Nama"><strong>{{ student.name }}</strong></td><td data-label="NIS">{{ student.nis || "—" }}</td><td data-label="NISN">{{ student.nisn || "—" }}</td><td data-label="Kelas">{{ student.class_name || classLabel(selectedAssignment.class_id) }}</td><td data-label="Status penempatan">{{ enrollmentStatusLabels[student.enrollment_status] || student.enrollment_status || "Tidak ada penempatan pada tahun ini" }}</td><td><RouterLink :to="{ name: 'homeroom-student-detail', params: { id: student.id } }">Lihat biodata</RouterLink></td></tr></tbody></table></div>
      <BasePagination v-if="meta?.total > 0 && !error" :model-value="page" :total-items="meta.total" :per-page="meta.per_page" @page-change="page = $event" />
    </BaseCard>
  </main></DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:20px;min-width:0}.page-heading h1{margin:7px 0;color:#1b2c50;font-size:24px}.page-heading p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.toolbar{display:grid;gap:12px;max-width:440px;margin-bottom:14px}.toolbar label{display:grid;gap:5px;color:#697b9a;font-size:11px}.toolbar select{padding:9px;border:1px solid #d7deeb;border-radius:8px;background:#fff}.table-wrap{width:100%;overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:660px}th,td{padding:12px;text-align:left;border-bottom:1px solid #edf0f5;font-size:12px;color:#53627a}th{color:#667085;background:#f8f9fc;font-size:11px}td strong{color:#263654}td a{color:#3157d5;font-weight:700;text-decoration:none;white-space:nowrap}.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.skeletons{display:grid;gap:8px}@media(max-width:720px){.table-wrap{overflow:visible}table{min-width:0}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}tbody,tr,td{display:block;width:100%}tr{padding:10px 0;border-bottom:1px solid #e9edf4}td{display:flex;justify-content:space-between;gap:16px;padding:7px 2px;border:0}td::before{content:attr(data-label);color:#7b879b;font-size:11px}.alert-row{align-items:flex-start;flex-direction:column}}
</style>

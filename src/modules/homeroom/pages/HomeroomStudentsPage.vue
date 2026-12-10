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
import { getAllHomeroomAssignments, getHomeroomStudents } from "../services/homeroom.service";

const students = ref([]); const meta = ref(null); const loading = ref(false); const error = ref("");
const assignments = ref([]); const selectedAssignmentId = ref("");
const selectedAssignment = computed(() => assignments.value.find((item) => String(item.id) === selectedAssignmentId.value));
const search = ref(""); const page = ref(1); const perPage = 20; let requestId = 0; let debounce;
async function load() {
  const request = ++requestId; loading.value = true; error.value = "";
  if (!selectedAssignment.value) { students.value = []; meta.value = null; loading.value = false; return; }
  try { const result = await getHomeroomStudents({ page: page.value, perPage, search: search.value, classId: selectedAssignment.value.class_id, academicYearId: selectedAssignment.value.academic_year_id }); if (request !== requestId) return; students.value = result.data; meta.value = result.meta; }
  catch (cause) { if (request !== requestId) return; console.error("Gagal memuat siswa binaan:", cause); error.value = cause.response?.data?.error?.message || "Data siswa belum dapat dimuat. Coba lagi."; }
  finally { if (request === requestId) loading.value = false; }
}
function searchChanged(value) { search.value = value; page.value = 1; clearTimeout(debounce); debounce = setTimeout(load, 300); }
async function loadAssignments() {
  error.value = "";
  try {
    assignments.value = await getAllHomeroomAssignments();
    if (!assignments.value.some((item) => String(item.id) === selectedAssignmentId.value)) selectedAssignmentId.value = assignments.value[0] ? String(assignments.value[0].id) : "";
    if (!assignments.value.length) { students.value = []; meta.value = null; }
  } catch (cause) { console.error("Gagal memuat kelas binaan:", cause); error.value = cause.response?.data?.error?.message || "Daftar kelas binaan belum dapat dimuat."; }
}
watch([page, selectedAssignmentId], load, { immediate: true });
loadAssignments();
onBeforeUnmount(() => { requestId++; clearTimeout(debounce); });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <h1>Data Siswa</h1>
        <p>Daftar siswa pada cakupan kelas yang diberikan server.</p>
      </header>

      <BaseCard>
        <template #header><div><h2>Siswa dalam cakupan kelas</h2><p class="muted">Data hanya untuk dibaca; perubahan biodata dikelola sekolah.</p></div><BaseButton size="sm" variant="outline" :loading="loading" @click="load">Muat ulang</BaseButton></template>

        <div class="toolbar">
          <label>Kelas dan tahun ajaran
            <select v-model="selectedAssignmentId" :disabled="!assignments.length"><option value="">Pilih kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">Kelas #{{ item.class_id }} · Tahun #{{ item.academic_year_id }}</option></select>
          </label>
          <div class="toolbar-search"><BaseSearch :model-value="search" placeholder="Cari nama siswa" @update:model-value="searchChanged" /></div>
        </div>

        <BaseAlert v-if="error" variant="danger" title="Data siswa belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="56px" :count="4" /></div>
        <BaseEmptyState v-else-if="!selectedAssignment" title="Pilih kelas binaan" description="Pilih kelas yang tersedia pada penugasan akun ini." />
        <BaseEmptyState v-else-if="meta?.total === 0" title="Siswa tidak ditemukan" description="Tidak ada siswa yang cocok dalam cakupan kelas dan tahun ajaran ini." />
        <div v-else-if="meta" class="table-wrap">
          <table>
            <thead><tr><th>Nama</th><th>NIS</th><th>NISN</th><th>Kelas</th><th>Status penempatan</th><th><span class="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              <tr v-for="student in students" :key="student.id">
                <td data-label="Nama"><strong>{{ student.name }}</strong></td>
                <td data-label="NIS">{{ student.nis || "—" }}</td>
                <td data-label="NISN">{{ student.nisn || "—" }}</td>
                <td data-label="Kelas">{{ student.class_name || `Kelas #${selectedAssignment.class_id}` }}</td>
                <td data-label="Status penempatan">{{ student.enrollment_status || "Tidak ada penempatan pada tahun ini" }}</td>
                <td class="action-cell"><RouterLink :to="{ name: 'homeroom-student-detail', params: { id: student.id } }">Lihat biodata <span aria-hidden="true">›</span></RouterLink></td>
              </tr>
            </tbody>
          </table>
        </div>
        <BasePagination v-if="meta?.total > 0 && !error" :model-value="page" :total-items="meta.total" :per-page="meta.per_page" @page-change="page = $event" />
      </BaseCard>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}

.toolbar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:16px}
.toolbar label{display:grid;gap:5px;min-width:220px;color:#64748b;font-size:12px;font-weight:500}
.toolbar select{padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px}
.toolbar-search{flex:1 1 240px;max-width:360px}

.table-wrap{width:100%;overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:660px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
td strong{color:#0f172a;font-weight:500}
.action-cell{text-align:right}
td a{color:#1d4ed8;font-weight:500;text-decoration:none;white-space:nowrap}
td a:hover{text-decoration:underline}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:8px}

@media(max-width:720px){
  .toolbar-search{flex-basis:100%;max-width:none}
  .toolbar label{flex:1 1 100%}
  .table-wrap{overflow:visible;border:0;background:transparent}
  table{min-width:0}
  thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
  tbody,tr,td{display:block;width:100%}
  tr{margin-bottom:10px;padding:6px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
  tbody tr{border-top:1px solid #e2e8f0}
  td{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border:0}
  td::before{content:attr(data-label);color:#64748b;font-size:12px}
  tbody tr:hover td{background:transparent}
  .action-cell{justify-content:flex-end}
  .action-cell::before{content:none}
  .alert-row{align-items:flex-start;flex-direction:column}
}
</style>
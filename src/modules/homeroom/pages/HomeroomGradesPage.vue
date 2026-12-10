<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { getGradebookMonitoring } from "@/modules/grades/services/grades.service";
import { getAllHomeroomAssignments, getAllHomeroomSemesters } from "../services/homeroom.service";

const assignments = ref([]); const semesters = ref([]); const selectedAssignmentId = ref(""); const selectedSemesterId = ref("");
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
    assignments.value = assignmentRows; semesters.value = semesterRows;
    if (!assignments.value.some((item) => String(item.id) === selectedAssignmentId.value)) selectedAssignmentId.value = assignmentRows[0] ? String(assignmentRows[0].id) : "";
    const first = semesterRows.find((item) => Number(item.academic_year_id) === Number(assignment.value?.academic_year_id));
    if (!semesterChoices.value.some((item) => String(item.id) === selectedSemesterId.value)) selectedSemesterId.value = first ? String(first.id) : "";
  } catch (cause) { if (current !== optionsId) return; console.error("Gagal memuat filter monitoring nilai wali kelas:", cause); error.value = cause.response?.data?.error?.message || "Pilihan kelas dan semester belum dapat dimuat."; }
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
  } catch (cause) { if (current !== requestId) return; console.error("Gagal memuat monitoring gradebook wali kelas:", cause); error.value = cause.response?.data?.error?.message || "Ringkasan nilai belum dapat dimuat."; }
  finally { if (current === requestId) loading.value = false; }
}

// Warna lencana kelengkapan mengikuti empat status yang sudah dipetakan di statusLabels.
const statusTone = (value) => (value === "complete" ? "success" : value === "incomplete" ? "warning" : "neutral");

// Ringkasan di atas tabel. Daftar nilai dibagi per halaman, jadi hitungan per status hanya untuk halaman yang sedang tampil.
const showSummary = computed(() => !error.value && !loading.value && !loadingOptions.value && Boolean(meta.value) && meta.value.total > 0);
const pageCount = (...statuses) => rows.value.filter((item) => statuses.includes(item.configuration_status)).length;
const completeCount = computed(() => pageCount("complete"));
const incompleteCount = computed(() => pageCount("incomplete"));
const pendingCount = computed(() => pageCount("unconfigured", "missing"));

// Ikon (gaya garis, 24x24) untuk kartu ringkasan. Konstanta statis.
const ICONS = {
  total: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  complete: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  incomplete: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  pending: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.82 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
};
watch([selectedAssignmentId, selectedSemesterId, page], load);
loadOptions();
onBeforeUnmount(() => { requestId++; optionsId++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-grades">
      <header class="page-header">
        <div>
          <h1>Monitoring Nilai</h1>
          <p>Ringkasan kelengkapan gradebook untuk kelas binaan. Rincian komponen dan perubahan nilai tidak tersedia untuk wali kelas.</p>
        </div>
        <BaseButton size="sm" variant="outline" :loading="loadingOptions || loading" @click="loadOptions">Muat ulang</BaseButton>
      </header>

      <section v-if="showSummary" class="stat-grid" aria-label="Ringkasan monitoring nilai">
        <article class="stat-card">
          <span class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.total"></svg></span>
          <div class="stat-copy"><p class="stat-label">Total gradebook</p><p class="stat-value">{{ meta.total }}</p><p class="stat-hint">Dalam kelas dan semester terpilih</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.complete"></svg></span>
          <div class="stat-copy"><p class="stat-label">Lengkap</p><p class="stat-value">{{ completeCount }}</p><p class="stat-hint">Pada halaman ini</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.incomplete"></svg></span>
          <div class="stat-copy"><p class="stat-label">Belum lengkap</p><p class="stat-value">{{ incompleteCount }}</p><p class="stat-hint">Pada halaman ini</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--slate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.pending"></svg></span>
          <div class="stat-copy"><p class="stat-label">Belum dikonfigurasi</p><p class="stat-value">{{ pendingCount }}</p><p class="stat-hint">Termasuk belum tersedia, pada halaman ini</p></div>
        </article>
      </section>

      <BaseCard>
        <div class="filters">
          <label>Kelas<select v-model="selectedAssignmentId" :disabled="loadingOptions"><option value="">Pilih kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">Kelas #{{ item.class_id }} · Tahun #{{ item.academic_year_id }}</option></select></label>
          <label>Semester<select v-model="selectedSemesterId" :disabled="loadingOptions || !semesterChoices.length"><option value="">Pilih semester</option><option v-for="item in semesterChoices" :key="item.id" :value="String(item.id)">{{ item.name === "odd" ? "Ganjil" : "Genap" }} · Semester #{{ item.id }}</option></select></label>
        </div>

        <BaseAlert v-if="error" variant="danger" title="Monitoring nilai belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loadingOptions || loading" class="skeletons"><BaseSkeleton variant="rounded" height="60px" :count="3" /></div>
        <BaseEmptyState v-else-if="!assignments.length" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas pada akun ini." />
        <BaseEmptyState v-else-if="!selectedSemesterId" title="Pilih semester" description="Pilih semester untuk melihat status kelengkapan nilai." />
        <BaseEmptyState v-else-if="meta?.total === 0" title="Belum ada ringkasan nilai" description="Backend tidak mengembalikan gradebook dalam cakupan kelas dan semester ini." />
        <div v-else-if="meta" class="table-wrap">
          <table>
            <thead><tr><th>Siswa</th><th>Mata pelajaran</th><th>Status kelengkapan</th><th>Status gradebook</th><th class="num">Nilai akhir</th></tr></thead>
            <tbody>
              <tr v-for="item in rows" :key="`${item.enrollment_id}-${item.subject_id}-${item.teaching_assignment_id}`">
                <td data-label="Siswa" class="name-cell">{{ item.student_name }}</td>
                <td data-label="Mata pelajaran">{{ item.subject_name }}</td>
                <td data-label="Kelengkapan"><span class="badge" :class="`badge--${statusTone(item.configuration_status)}`">{{ statusLabels[item.configuration_status] || item.configuration_status }}</span></td>
                <td data-label="Status">{{ item.state || "Belum tersedia" }}</td>
                <td data-label="Nilai akhir" class="num score-cell">{{ score(item.final_score) }}</td>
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
.homeroom-grades{display:grid;gap:24px;min-width:0}
.page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{max-width:760px;margin:4px 0 0;color:#64748b;font-size:14px;line-height:1.6}

.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.stat-card{display:flex;align-items:center;gap:16px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.stat-icon{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:8px}
.stat-icon svg{width:20px;height:20px}
.stat-icon--blue{background:#dbeafe;color:#1d4ed8}
.stat-icon--green{background:#dcfce7;color:#15803d}
.stat-icon--amber{background:#fef3c7;color:#b45309}
.stat-icon--slate{background:#f1f5f9;color:#334155}
.stat-copy{min-width:0}
.stat-copy p{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stat-label{color:#64748b;font-size:14px}
.stat-value{color:#0f172a;font-size:20px;font-weight:700;line-height:1.4}
.stat-hint{color:#64748b;font-size:12px}

.filters{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.filters label{display:grid;gap:5px;min-width:210px;color:#64748b;font-size:12px;font-weight:500}
.filters select{padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px}

.table-wrap{width:100%;overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:760px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
.name-cell{color:#0f172a;font-weight:500}
.num{text-align:center}
.score-cell{color:#0f172a;font-weight:600}

.badge{display:inline-block;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.badge--success{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.badge--warning{border-color:#fde68a;background:#fffbeb;color:#92400e}
.badge--neutral{border-color:#e2e8f0;background:#f1f5f9;color:#334155}

.skeletons{display:grid;gap:8px}
.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}

@media(max-width:1100px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:720px){
  .alert-row{align-items:flex-start;flex-direction:column}
  .stat-grid{grid-template-columns:1fr}
  .filters,.filters label{width:100%}
  .table-wrap{overflow:visible;border:0;background:transparent}
  table{min-width:0}
  thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
  tbody,tr,td{display:block;width:100%}
  tr{margin-bottom:10px;padding:6px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
  tbody tr{border-top:1px solid #e2e8f0}
  td{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border:0;text-align:right}
  td::before{content:attr(data-label);color:#64748b;font-size:12px;text-align:left}
  tbody tr:hover td{background:transparent}
}
</style>
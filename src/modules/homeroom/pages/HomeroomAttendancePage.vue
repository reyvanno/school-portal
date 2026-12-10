<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { getAllHomeroomAssignments, getAllHomeroomSemesters, getAllHomeroomStudents, getHomeroomAttendanceRecap } from "../services/homeroom.service";

const assignments = ref([]); const semesters = ref([]); const names = ref(new Map()); const rows = ref([]); const period = ref(null);
const namesError = ref("");
const selectedAssignment = ref(""); const selectedSemester = ref(""); const loadingOptions = ref(true); const loading = ref(false); const error = ref("");
let requestId = 0; let optionsRequestId = 0;
const selectedAssignmentRecord = computed(() => assignments.value.find((item) => String(item.id) === selectedAssignment.value));
const semesterOptions = computed(() => semesters.value.filter((item) => !selectedAssignmentRecord.value || Number(item.academic_year_id) === Number(selectedAssignmentRecord.value.academic_year_id)));
const statusLabels = { present: "Hadir", excused: "Izin", sick: "Sakit", absent: "Alpa" };
async function loadOptions() {
  const request = ++optionsRequestId; loadingOptions.value = true; error.value = "";
  try {
    const [assignmentList, semesterList] = await Promise.all([getAllHomeroomAssignments(), getAllHomeroomSemesters()]);
    if (request !== optionsRequestId) return;
    assignments.value = assignmentList; semesters.value = semesterList;
    if (!assignments.value.some((item) => String(item.id) === selectedAssignment.value)) selectedAssignment.value = assignments.value[0] ? String(assignments.value[0].id) : "";
    const initialSem = semesters.value.find((item) => Number(item.academic_year_id) === Number(selectedAssignmentRecord.value?.academic_year_id));
    if (!semesterOptions.value.some((item) => String(item.id) === selectedSemester.value)) selectedSemester.value = initialSem ? String(initialSem.id) : "";
  } catch (cause) { if (request !== optionsRequestId) return; console.error("Gagal memuat pilihan absensi kelas:", cause); error.value = cause.response?.data?.error?.message || "Pilihan kelas atau semester belum dapat dimuat."; }
  finally { if (request === optionsRequestId) loadingOptions.value = false; }
}
async function loadRecap() {
  const request = ++requestId; error.value = ""; namesError.value = ""; rows.value = []; period.value = null;
  if (!selectedAssignmentRecord.value || !selectedSemester.value) return;
  loading.value = true;
  try {
    const selected = selectedAssignmentRecord.value;
    const [recap, studentResult] = await Promise.all([
      getHomeroomAttendanceRecap(selected.class_id, Number(selectedSemester.value)),
      getAllHomeroomStudents({ classId: selected.class_id, academicYearId: selected.academic_year_id })
        .then((data) => ({ data, error: null }))
        .catch((cause) => ({ data: [], error: cause })),
    ]);
    if (request !== requestId) return;
    if (studentResult.error) {
      console.error("Nama siswa tidak tersedia untuk rekap:", studentResult.error);
      namesError.value = "Nama siswa belum dapat dimuat; angka rekap tetap berasal dari backend.";
    }
    names.value = new Map(studentResult.data.map((student) => [Number(student.id), student.name]));
    period.value = recap; rows.value = recap.students;
  } catch (cause) { if (request !== requestId) return; console.error("Gagal memuat rekap absensi kelas:", cause); error.value = cause.response?.data?.error?.message || "Rekap absensi belum dapat dimuat untuk kelas dan semester ini."; }
  finally { if (request === requestId) loading.value = false; }
}

// Ringkasan di atas tabel: hanya penjumlahan angka yang dikirim backend per siswa, tanpa rumus tambahan.
const showSummary = computed(() => !error.value && !loading.value && !loadingOptions.value && Boolean(period.value) && rows.value.length > 0);
const totals = computed(() => rows.value.reduce((sum, item) => ({
  present: sum.present + (Number(item.present) || 0),
  leave: sum.leave + (Number(item.excused) || 0) + (Number(item.sick) || 0),
  excused: sum.excused + (Number(item.excused) || 0),
  sick: sum.sick + (Number(item.sick) || 0),
  absent: sum.absent + (Number(item.absent) || 0),
  unmarked: sum.unmarked + (Number(item.unmarked) || 0),
}), { present: 0, leave: 0, excused: 0, sick: 0, absent: 0, unmarked: 0 }));

// Ikon (gaya garis, 24x24) untuk kartu ringkasan. Konstanta statis.
const ICONS = {
  present: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  leave: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  absent: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  unmarked: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.82 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
};
watch([selectedAssignment, selectedSemester], loadRecap);
loadOptions(); onBeforeUnmount(() => { requestId++; optionsRequestId++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <div>
          <h1>Absensi Kelas</h1>
          <p>Rekap baca-saja yang dihitung backend dalam masa penugasan wali kelas.</p>
        </div>
        <BaseButton size="sm" variant="outline" :loading="loadingOptions || loading" @click="loadOptions">Muat ulang</BaseButton>
      </header>

      <section v-if="showSummary" class="stat-grid" aria-label="Ringkasan absensi kelas">
        <article class="stat-card">
          <span class="stat-icon stat-icon--green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.present"></svg></span>
          <div class="stat-copy"><p class="stat-label">Hadir</p><p class="stat-value">{{ totals.present }}</p><p class="stat-hint">Total kehadiran seluruh siswa</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.leave"></svg></span>
          <div class="stat-copy"><p class="stat-label">Izin dan sakit</p><p class="stat-value">{{ totals.leave }}</p><p class="stat-hint">{{ totals.excused }} izin, {{ totals.sick }} sakit</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon" :class="totals.absent > 0 ? 'stat-icon--red' : 'stat-icon--green'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.absent"></svg></span>
          <div class="stat-copy"><p class="stat-label">Alpa</p><p class="stat-value">{{ totals.absent }}</p><p class="stat-hint">{{ totals.absent > 0 ? "Tanpa keterangan" : "Tidak ada alpa" }}</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--slate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.unmarked"></svg></span>
          <div class="stat-copy"><p class="stat-label">Belum ditandai</p><p class="stat-value">{{ totals.unmarked }}</p><p class="stat-hint">Sesi tanpa status kehadiran</p></div>
        </article>
      </section>

      <BaseCard>
        <div class="filters">
          <label>Kelas<select v-model="selectedAssignment" :disabled="loadingOptions"><option value="">Pilih penugasan kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">Kelas #{{ item.class_id }} · Tahun #{{ item.academic_year_id }}</option></select></label>
          <label>Semester<select v-model="selectedSemester" :disabled="loadingOptions || !semesterOptions.length"><option value="">Pilih semester</option><option v-for="item in semesterOptions" :key="item.id" :value="String(item.id)">{{ item.name === "odd" ? "Ganjil" : item.name === "even" ? "Genap" : item.name }} · Tahun #{{ item.academic_year_id }}</option></select></label>
        </div>

        <BaseAlert v-if="error" variant="danger" title="Rekap absensi belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="loadRecap">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loadingOptions || loading" class="skeletons"><BaseSkeleton variant="rounded" height="64px" :count="3" /></div>
        <BaseEmptyState v-else-if="assignments.length === 0" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas pada akun ini." />
        <BaseEmptyState v-else-if="!selectedSemester" title="Semester belum tersedia" description="Belum ada semester yang cocok dengan tahun ajaran penugasan kelas." />
        <BaseEmptyState v-else-if="period && !rows.length" title="Belum ada catatan absensi" description="Backend tidak mengembalikan catatan kehadiran untuk periode ini." />
        <template v-else-if="period">
          <BaseAlert v-if="namesError" variant="warning" title="Nama siswa belum tersedia">{{ namesError }}</BaseAlert>
          <p class="period">Periode {{ period.date_start }} – {{ period.date_end }}</p>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Siswa</th><th class="num">Hadir</th><th class="num">Izin</th><th class="num">Sakit</th><th class="num">Alpa</th><th class="num">Belum ditandai</th><th class="num">Total sesi</th></tr></thead>
              <tbody>
                <tr v-for="item in rows" :key="item.student_id">
                  <td data-label="Siswa" class="name-cell">{{ names.get(Number(item.student_id)) || "Nama tidak tersedia" }}</td>
                  <td data-label="Hadir" class="num">{{ item.present }}</td>
                  <td data-label="Izin" class="num">{{ item.excused }}</td>
                  <td data-label="Sakit" class="num">{{ item.sick }}</td>
                  <td data-label="Alpa" class="num" :class="{ 'num--alert': Number(item.absent) > 0 }">{{ item.absent }}</td>
                  <td data-label="Belum ditandai" class="num">{{ item.unmarked }}</td>
                  <td data-label="Total sesi" class="num">{{ item.total_sessions }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </BaseCard>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}

.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.stat-card{display:flex;align-items:center;gap:16px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.stat-icon{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:8px}
.stat-icon svg{width:20px;height:20px}
.stat-icon--blue{background:#dbeafe;color:#1d4ed8}
.stat-icon--green{background:#dcfce7;color:#15803d}
.stat-icon--red{background:#fee2e2;color:#b91c1c}
.stat-icon--slate{background:#f1f5f9;color:#334155}
.stat-copy{min-width:0}
.stat-copy p{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stat-label{color:#64748b;font-size:14px}
.stat-value{color:#0f172a;font-size:20px;font-weight:700;line-height:1.4}
.stat-hint{color:#64748b;font-size:12px}

.filters{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.filters label{display:grid;gap:5px;min-width:210px;color:#64748b;font-size:12px;font-weight:500}
.filters select{padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:14px}
.period{margin:0 0 12px;color:#64748b;font-size:13px}

.table-wrap{width:100%;overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:690px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
.name-cell{color:#0f172a;font-weight:500}
.num{text-align:center}
.num--alert{color:#dc2626;font-weight:600}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:8px}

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
<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getAllHomeroomAssignments, getAllHomeroomSemesters, getAllHomeroomStudents, getHomeroomAttendanceRecap } from "../services/homeroom.service";

const assignments = ref([]); const semesters = ref([]); const names = ref(new Map()); const rows = ref([]); const period = ref(null);
const { classLabel, academicYearLabel, semesterLabel } = useAcademicLabels({ include: ["classes", "academicYears", "semesters"] });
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
    assignments.value = [...assignmentList].sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || b.id - a.id);
    semesters.value = [...semesterList].sort((a, b) => Number(Boolean(b.is_active)) - Number(Boolean(a.is_active)) || b.id - a.id);
    if (!assignments.value.some((item) => String(item.id) === selectedAssignment.value)) selectedAssignment.value = assignments.value[0] ? String(assignments.value[0].id) : "";
    const matchingSemesters = semesters.value.filter((item) => Number(item.academic_year_id) === Number(selectedAssignmentRecord.value?.academic_year_id));
    const initialSem = matchingSemesters.find((item) => item.is_active === true) || matchingSemesters[0];
    if (!semesterOptions.value.some((item) => String(item.id) === selectedSemester.value)) selectedSemester.value = initialSem ? String(initialSem.id) : "";
  } catch (cause) { if (request !== optionsRequestId) return; console.error("Gagal memuat pilihan absensi kelas:", cause); error.value = userFacingError(cause, "Pilihan kelas atau semester belum dapat dimuat."); }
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
  } catch (cause) { if (request !== requestId) return; console.error("Gagal memuat rekap absensi kelas:", cause); error.value = userFacingError(cause, "Rekap absensi belum dapat dimuat untuk kelas dan semester ini."); }
  finally { if (request === requestId) loading.value = false; }
}
watch(selectedAssignment, () => {
  if (!semesterOptions.value.some((item) => String(item.id) === selectedSemester.value)) {
    const preferred = semesterOptions.value.find((item) => item.is_active === true) || semesterOptions.value[0];
    selectedSemester.value = preferred ? String(preferred.id) : "";
  }
});
watch([selectedAssignment, selectedSemester], loadRecap);
loadOptions(); onBeforeUnmount(() => { requestId++; optionsRequestId++; });
</script>

<template><DashboardLayout><main class="homeroom-page"><header class="page-heading"><div><span class="eyebrow">WALI KELAS</span><h1>Absensi Kelas</h1><p>Rekap baca-saja yang dihitung backend dalam masa penugasan wali kelas.</p></div><BaseButton size="sm" variant="outline" :loading="loadingOptions || loading" @click="loadOptions">Muat ulang</BaseButton></header>
  <BaseCard><div class="filters"><label>Kelas<select v-model="selectedAssignment" :disabled="loadingOptions"><option value="">Pilih penugasan kelas</option><option v-for="item in assignments" :key="item.id" :value="String(item.id)">{{ classLabel(item.class_id) }} · {{ academicYearLabel(item.academic_year_id) }}</option></select></label><label>Semester<select v-model="selectedSemester" :disabled="loadingOptions || !semesterOptions.length"><option value="">Pilih semester</option><option v-for="item in semesterOptions" :key="item.id" :value="String(item.id)">{{ semesterLabel(item.id) }}</option></select></label></div>
    <BaseAlert v-if="error" variant="danger" title="Rekap absensi belum tersedia"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="loadRecap">Coba lagi</BaseButton></div></BaseAlert>
    <div v-else-if="loadingOptions || loading" class="skeletons"><BaseSkeleton variant="rounded" height="64px" :count="3" /></div>
    <BaseEmptyState v-else-if="assignments.length === 0" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas pada akun ini." />
    <BaseEmptyState v-else-if="!selectedSemester" title="Semester belum tersedia" description="Belum ada semester yang cocok dengan tahun ajaran penugasan kelas." />
    <BaseEmptyState v-else-if="period && !rows.length" title="Belum ada catatan absensi" description="Backend tidak mengembalikan catatan kehadiran untuk periode ini." />
    <template v-else-if="period"><BaseAlert v-if="namesError" variant="warning" title="Nama siswa belum tersedia">{{ namesError }}</BaseAlert><p class="period">Periode {{ period.date_start }} – {{ period.date_end }}</p><div class="table-wrap"><table><thead><tr><th>Siswa</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>Belum ditandai</th><th>Total sesi</th></tr></thead><tbody><tr v-for="item in rows" :key="item.student_id"><td data-label="Siswa">{{ names.get(Number(item.student_id)) || "Nama tidak tersedia" }}</td><td data-label="Hadir">{{ item.present }}</td><td data-label="Izin">{{ item.excused }}</td><td data-label="Sakit">{{ item.sick }}</td><td data-label="Alpa">{{ item.absent }}</td><td data-label="Belum ditandai">{{ item.unmarked }}</td><td data-label="Total sesi">{{ item.total_sessions }}</td></tr></tbody></table></div></template>
  </BaseCard></main></DashboardLayout></template>

<style scoped>
.homeroom-page{display:grid;gap:18px;min-width:0}.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:15px}.page-heading h1{margin:7px 0;color:#1b2c50;font-size:24px}.page-heading p{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.filters{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}.filters label{display:grid;gap:5px;min-width:210px;color:#697b9a;font-size:11px}.filters select{padding:9px 10px;border:1px solid #d7deeb;border-radius:8px;background:#fff;color:#263654}.period{margin:0 0 12px;color:#697b9a;font-size:12px}.table-wrap{width:100%;overflow:auto}table{width:100%;min-width:690px;border-collapse:collapse}th,td{padding:12px;text-align:left;border-bottom:1px solid #edf0f5;font-size:12px}th{background:#f8f9fc;color:#667085;font-size:11px}td{color:#43516a}.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.skeletons{display:grid;gap:8px}@media(max-width:720px){.page-heading,.alert-row{align-items:flex-start;flex-direction:column}.table-wrap{overflow:visible}table{min-width:0}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}tbody,tr,td{display:block;width:100%}tr{padding:10px 0;border-bottom:1px solid #e9edf4}td{display:flex;justify-content:space-between;gap:15px;padding:6px 2px;border:0}td::before{content:attr(data-label);color:#7b879b;font-size:11px}.filters,.filters label{width:100%}}
</style>

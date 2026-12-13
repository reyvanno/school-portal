<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { useToastStore } from "@/stores/toast.store";
import { getTeachingAttendanceSession, submitTeachingAttendanceSession, updateTeachingAttendanceRecords } from "../services/attendance.service";

const route = useRoute();
const toast = useToastStore();
const { classLabel, subjectLabel, semesterLabel, teacherLabel } = useAcademicLabels({ include: ["classes", "subjects", "semesters", "teachers"] });
const session = ref(null);
const editableRecords = ref([]);
const loading = ref(true);
const saving = ref(false);
const submitting = ref(false);
const errorMessage = ref("");
const mutationError = ref("");
let requestId = 0;

const statusLabels = { present: "Hadir", excused: "Izin", sick: "Sakit", absent: "Alpa" };
const sessionStateLabels = { open: "Belum diserahkan", submitted: "Diserahkan" };
const allMarked = computed(() => editableRecords.value.length > 0 && editableRecords.value.every((record) => record.status));
const hasUnsavedChanges = computed(() => editableRecords.value.some((record) => {
  const persisted = session.value?.roster?.find((entry) => entry.student_id === record.student_id);
  return !persisted || persisted.status !== record.status || (persisted.reason || "") !== record.reason;
}));

function formatDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

async function loadSession() {
  const current = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  mutationError.value = "";
  try {
    const result = await getTeachingAttendanceSession(route.params.id);
    if (current !== requestId) return;
    session.value = result;
    editableRecords.value = result.roster.map((entry) => ({ student_id: entry.student_id, student_name: entry.student_name, record_id: entry.record_id, status: entry.status, reason: entry.reason || "" }));
  } catch (error) {
    if (current !== requestId) return;
    session.value = null;
    errorMessage.value = userFacingError(error, "Detail sesi kehadiran gagal dimuat.");
  } finally { if (current === requestId) loading.value = false; }
}

async function saveAttendance() {
  if (saving.value) return;
  mutationError.value = ""; saving.value = true;
  try {
    const records = editableRecords.value.filter((record) => record.status).map(({ student_id, status, reason }) => ({ student_id, status, reason: reason || null }));
    if (!records.length) throw new Error("Tandai setidaknya satu siswa sebelum menyimpan.");
    await updateTeachingAttendanceRecords(session.value.id, records);
    const refreshed = await getTeachingAttendanceSession(session.value.id);
    session.value = refreshed;
    editableRecords.value = refreshed.roster.map((entry) => ({ student_id: entry.student_id, student_name: entry.student_name, record_id: entry.record_id, status: entry.status, reason: entry.reason || "" }));
    toast.success("Catatan kehadiran berhasil disimpan.");
  } catch (error) {
    mutationError.value = "";
    toast.error(userFacingError(error, "Perubahan kehadiran gagal disimpan."));
  } finally { saving.value = false; }
}

async function submitSession() {
  if (submitting.value || !allMarked.value || session.value?.state !== "open") return;
  submitting.value = true;
  try {
    await submitTeachingAttendanceSession(session.value.id);
    const refreshed = await getTeachingAttendanceSession(session.value.id);
    session.value = refreshed;
    editableRecords.value = refreshed.roster.map((entry) => ({ student_id: entry.student_id, student_name: entry.student_name, record_id: entry.record_id, status: entry.status, reason: entry.reason || "" }));
    toast.success("Sesi kehadiran berhasil diserahkan.");
  } catch (error) {
    toast.error(userFacingError(error, "Sesi kehadiran gagal diserahkan."));
  } finally { submitting.value = false; }
}

watch(() => route.params.id, loadSession, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="attendance-detail">
      <div><RouterLink :to="{ name: 'teaching-attendance' }">← Kembali ke sesi kehadiran</RouterLink></div>
      <header><span class="welcome-kicker">AKADEMIK / GURU</span><h1>Detail Sesi Kehadiran</h1><p>Informasi dan catatan kehadiran untuk sesi ini.</p></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail sesi gagal dimuat"><div class="attendance-detail__actions"><span>{{ errorMessage }}</span><BaseButton variant="outline" size="sm" @click="loadSession">Coba lagi</BaseButton></div></BaseAlert>
      <BaseAlert v-if="mutationError" variant="danger" title="Perubahan gagal disimpan">{{ mutationError }}</BaseAlert>
      <div v-if="loading" class="attendance-detail__loading" aria-label="Memuat detail sesi"><BaseSkeleton variant="rounded" height="160px" :count="2" /></div>
      <BaseEmptyState v-else-if="!session && !errorMessage" title="Sesi tidak tersedia" description="Detail sesi ini belum dapat ditampilkan." />
      <template v-else-if="session">
        <BaseCard>
          <template #header><div><h2>{{ formatDate(session.date) }}</h2><p class="muted">{{ classLabel(session.class_id) }} · {{ subjectLabel(session.subject_id) }}</p></div><span class="state">{{ sessionStateLabels[session.state] }}</span></template>
          <dl class="metadata"><div><dt>Kelas</dt><dd>{{ classLabel(session.class_id) }}</dd></div><div><dt>Mata pelajaran</dt><dd>{{ subjectLabel(session.subject_id) }}</dd></div><div><dt>Semester</dt><dd>{{ semesterLabel(session.semester_id) }}</dd></div><div><dt>Guru pengampu</dt><dd>{{ teacherLabel(session.teacher_id) }}</dd></div><div><dt>Guru sesuai jadwal</dt><dd>{{ teacherLabel(session.original_teacher_id) }}</dd></div><div><dt>Guru pengganti</dt><dd>{{ session.is_substitute ? "Ya" : "Tidak" }}</dd></div></dl>
        </BaseCard>
        <BaseCard>
          <template #header><div><h2>Daftar Kehadiran</h2><p class="muted">{{ editableRecords.length }} siswa · {{ editableRecords.filter((record) => !record.status).length }} belum ditandai</p></div></template>
          <BaseEmptyState v-if="editableRecords.length === 0" title="Daftar siswa belum tersedia" description="Belum ada daftar siswa untuk sesi ini." size="sm" />
          <div v-else class="table-wrap"><table><thead><tr><th>Siswa</th><th>Status</th><th>Catatan</th></tr></thead><tbody>
            <tr v-for="record in editableRecords" :key="record.student_id"><td>{{ record.student_name }}</td>
              <td><select v-if="session.state === 'open'" v-model="record.status"><option :value="null">Belum ditandai</option><option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option></select><span v-else>{{ statusLabels[record.status] || "Belum ditandai" }}</span></td>
              <td><input v-if="session.state === 'open'" v-model="record.reason" aria-label="Catatan kehadiran" /><span v-else>{{ record.reason || "—" }}</span></td>
            </tr>
          </tbody></table></div>
          <div v-if="session.state === 'open' && editableRecords.length" class="attendance-detail__actions"><BaseButton :loading="saving" :disabled="!editableRecords.some((record) => record.status) || !hasUnsavedChanges" @click="saveAttendance">Simpan kehadiran</BaseButton><BaseButton variant="outline" :loading="submitting" :disabled="!allMarked || hasUnsavedChanges || saving" @click="submitSession">Serahkan sesi</BaseButton></div>
          <BaseAlert v-if="session.state === 'open' && allMarked && hasUnsavedChanges" variant="info" title="Simpan perubahan terlebih dahulu">Sesi hanya dapat diserahkan setelah status seluruh siswa tersimpan.</BaseAlert>
          <BaseAlert v-if="session.state === 'open' && editableRecords.some((record) => !record.status)" variant="info" title="Sesi belum lengkap">Siswa yang belum ditandai tetap berstatus belum ditandai. Tandai seluruh roster dan simpan sebelum menyerahkan sesi.</BaseAlert>
        </BaseCard>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.attendance-detail{display:flex;flex-direction:column;gap:20px;min-width:0}.attendance-detail>div:first-child a{color:#315fe8;font-size:12px;font-weight:700;text-decoration:none}.attendance-detail header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.attendance-detail header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.attendance-detail h2{margin:0;color:#263654;font:700 15px 'Plus Jakarta Sans',sans-serif}.attendance-detail__loading{display:grid;gap:12px}.attendance-detail__actions{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px}.state{padding:5px 9px;border-radius:999px;background:#fffaeb;color:#b54708;font-size:10px;font-weight:700}.metadata{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:0}.metadata div{padding:12px;border:1px solid #e9edf4;border-radius:9px}.metadata dt{color:#7b879b;font-size:10px}.metadata dd{margin:5px 0 0;color:#263654;font-size:12px;font-weight:700}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:11px 12px;border-bottom:1px solid #edf0f5;font-size:11px}th{color:#667085;font-weight:700}td{color:#344054}td select,td input{min-height:34px;padding:6px;border:1px solid #d0d5dd;border-radius:6px;color:#344054;font:inherit}@media(max-width:700px){.metadata{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){.metadata{grid-template-columns:1fr}.attendance-detail__actions{align-items:flex-start;flex-direction:column}}
.attendance-detail > div:first-child { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.attendance-detail header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.attendance-detail .metadata div { min-height: 82px; padding: 15px; border-color: #e0e7ed; border-radius: 11px; background: #fff; }
.attendance-detail .table-wrap { border: 1px solid #e1e8ed; border-radius: 12px; }
.attendance-detail table { min-width: 720px; }
.attendance-detail th { padding: 13px 15px; background: #f5f8fa; }
.attendance-detail td { padding: 13px 15px; }
@media(max-width:620px){.attendance-detail__actions{align-items:stretch;flex-direction:column}}
</style>

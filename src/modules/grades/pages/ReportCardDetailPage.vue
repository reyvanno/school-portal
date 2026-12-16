<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import { getReportCard, getTeacherReportCard } from "../services/grades.service";

const route = useRoute();
const auth = useAuthStore();
const { semesterLabel } = useAcademicLabels({ include: ["academicYears", "semesters"] });
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
const listRouteName = computed(() => isHomeroom.value ? "homeroom-reports" : "report-cards");
const report = ref(null);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;
const states = { draft: "Draft", generated: "Dibuat", verified: "Terverifikasi", published: "Diterbitkan", locked: "Dikunci" };
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
const studentLabel = computed(() => report.value?.student_name || (auth.hasRole("student") ? "Profil siswa aktif" : "Identitas siswa belum tersedia"));
function formatDate(value) {
  if (!value) return "Belum diterbitkan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date);
}
async function fetchDetail() {
  const current = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  report.value = null;
  try {
    const result = isTeacher.value
      ? await getTeacherReportCard(route.params.id)
      : await getReportCard(route.params.id);
    if (current === requestId) report.value = result;
  }
  catch (error) { if (current !== requestId) return; console.error("Gagal memuat detail rapor:", error); errorMessage.value = userFacingError(error, "Detail rapor gagal dimuat."); }
  finally { if (current === requestId) loading.value = false; }
}
watch(() => route.params.id, fetchDetail, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="detail-page">
      <div class="back-link"><RouterLink :to="{ name: listRouteName }">← Kembali ke daftar rapor</RouterLink></div>
      <header><span class="eyebrow">AKADEMIK / {{ isTeacher ? "RAPOR SISWA" : isHomeroom ? "RAPOR KELAS" : "E-RAPOR" }}</span><h1>{{ isTeacher ? "Status Rapor Siswa" : isHomeroom ? "Rincian Rapor Kelas" : "Detail Nilai per Mata Pelajaran" }}</h1><p>{{ isTeacher ? "Ringkasan status rapor dalam ruang lingkup pengajaranmu." : isHomeroom ? "Rincian rapor yang tersedia untuk kelas binaan." : "Rincian nilai yang tercatat pada rapor semester ini." }}</p></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail rapor gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchDetail">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="detail-grid"><BaseSkeleton variant="rounded" height="150px" /><BaseSkeleton variant="rounded" height="220px" /></div>
      <template v-else-if="report">
        <template v-if="isTeacher">
          <div class="summary-grid">
            <BaseCard><span class="summary-label">Identitas siswa</span><strong>{{ studentLabel }}</strong><small>{{ report.academic_year_name || semesterLabel(report.semester_id) }}</small></BaseCard>
            <BaseCard><span class="summary-label">Status rapor</span><strong class="status-text">{{ report.status === "published" ? "Diterbitkan" : "Belum diterbitkan" }}</strong><small>{{ formatDate(report.published_at) }}</small></BaseCard>
          </div>
          <BaseAlert variant="info" title="Rincian nilai tidak tersedia">Ringkasan rapor untuk guru mata pelajaran belum memuat baris nilai per mata pelajaran.</BaseAlert>
        </template>
        <template v-else>
        <div class="summary-grid">
          <BaseCard><span class="summary-label">Periode akademik</span><strong>{{ report.academic_year_name || semesterLabel(report.semester_id) }}</strong><small v-if="report.class_name">{{ report.class_name }}</small></BaseCard>
          <BaseCard><span class="summary-label">Status rapor</span><strong class="status-text">{{ states[report.state] }}</strong><small>{{ formatDate(report.published_at) }}</small></BaseCard>
          <BaseCard><span class="summary-label">{{ report.gpa !== undefined && report.gpa !== null ? "Rata-rata nilai" : "Sumber nilai" }}</span><strong>{{ report.gpa !== undefined && report.gpa !== null ? formatScore(report.gpa) : "Rapor resmi" }}</strong><small>Nilai sesuai rapor yang diterbitkan sekolah.</small></BaseCard>
        </div>
        <BaseCard>
          <template #header><div><h2>Nilai Mata Pelajaran</h2><p class="muted">Nilai akhir, batas ketuntasan, dan predikat sesuai snapshot rapor.</p></div></template>
          <BaseEmptyState v-if="report.lines.length === 0" title="Belum ada rincian nilai" description="Snapshot rapor ini belum memiliki baris nilai mata pelajaran." />
          <div v-else class="table-wrap"><table><thead><tr><th>Mata pelajaran</th><th>Nilai akhir</th><th>Nilai ketuntasan</th><th>Predikat</th><th>Keterangan</th></tr></thead><tbody><tr v-for="line in report.lines" :key="line.subject_id"><td>{{ line.subject_name || "Informasi mata pelajaran belum tersedia" }}</td><td><strong>{{ formatScore(line.final_score) }}</strong></td><td>{{ formatScore(line.passing_score) }}</td><td>{{ line.letter_grade || line.predicate || "—" }}</td><td><span v-if="line.final_score === null || line.passing_score === null">Belum dapat ditentukan</span><span v-else-if="line.final_score >= line.passing_score" class="pass">Memenuhi</span><span v-else class="not-pass">Belum memenuhi</span></td></tr></tbody></table></div>
        </BaseCard>
        <BaseCard v-if="report.homeroom_notes">
          <template #header><div><h2>Catatan Wali Kelas</h2><p class="muted">Catatan resmi wali kelas pada rapor semester ini.</p></div></template>
          <p class="homeroom-notes">{{ report.homeroom_notes }}</p>
        </BaseCard>
        </template>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.detail-page{display:flex;flex-direction:column;gap:20px;min-width:0}.back-link a{color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.back-link a:hover{text-decoration:underline}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.detail-page h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.detail-page header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.summary-grid :deep(.base-card__body){display:flex;flex-direction:column;gap:7px}.summary-label{color:#718096;font-size:11px}.summary-grid strong{color:#1b2c50;font-size:23px}.summary-grid small{color:#718096;font-size:11px;overflow-wrap:anywhere}.summary-grid .status-text{font-size:17px}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:650px}th,td{padding:13px 12px;border-bottom:1px solid #edf0f5;text-align:left;font-size:12px}th{color:#667085;font-weight:700;background:#f9fafb}td{color:#344054}td strong{color:#1b2c50}.pass{color:#027a48;font-weight:700}.not-pass{color:#b42318;font-weight:700}.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:700px){.summary-grid{grid-template-columns:1fr}.error-row{align-items:flex-start;flex-direction:column}}
.detail-page { gap: 20px; }
.detail-page > header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.detail-page h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.detail-page .summary-grid { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
.detail-page .summary-grid :deep(.base-card) { min-height: 90px; border: 1px solid #e1e8ed; border-radius: 11px; background: #fff; }
.detail-page .table-wrap { border: 1px solid #e1e8ed; border-radius: 12px; }
.homeroom-notes { margin: 0; color: #344054; font-size: 13px; line-height: 1.65; white-space: pre-wrap; }
@media(max-width:650px){.detail-page .summary-grid{grid-template-columns:1fr}}
</style>

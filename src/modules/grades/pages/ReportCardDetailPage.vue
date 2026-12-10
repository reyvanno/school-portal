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
import { getReportCard, getTeacherReportCard } from "../services/grades.service";

const route = useRoute();
const auth = useAuthStore();
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
const listRouteName = computed(() => isHomeroom.value ? "homeroom-reports" : "report-cards");
const report = ref(null);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;
const states = { draft: "Draft", generated: "Dibuat", verified: "Terverifikasi", published: "Diterbitkan", locked: "Dikunci" };
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
const studentLabel = computed(() => report.value?.student_name || (report.value?.student_id ? `#${report.value.student_id}` : auth.hasRole("student") ? "Akun saya" : "Siswa"));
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
  catch (error) { if (current !== requestId) return; console.error("Gagal memuat detail rapor:", error); errorMessage.value = error.response?.data?.error?.message || error.response?.data?.message || error.message || "Detail rapor gagal dimuat."; }
  finally { if (current === requestId) loading.value = false; }
}
watch(() => route.params.id, fetchDetail, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="detail-page">
      <div class="back-link"><RouterLink :to="{ name: listRouteName }">← Kembali ke daftar rapor</RouterLink></div>
      <header><h1>{{ isTeacher ? "Status Rapor Siswa" : isHomeroom ? "Rincian Rapor Kelas" : "Detail Nilai per Mata Pelajaran" }}</h1><p>{{ isTeacher ? "Ringkasan status rapor dalam ruang lingkup pengajaranmu." : isHomeroom ? "Rincian baca-saja dari snapshot rapor yang diberikan backend." : "Rincian nilai yang tercatat pada rapor semester ini." }}</p></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail rapor gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchDetail">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="detail-grid"><BaseSkeleton variant="rounded" height="96px" /><BaseSkeleton variant="rounded" height="220px" /></div>
      <template v-else-if="report">
        <template v-if="isTeacher">
          <div class="summary-grid summary-grid--two">
            <article class="summary-card"><span class="summary-label">Identitas siswa</span><strong>{{ studentLabel }}</strong><small>{{ report.academic_year_name || `Semester #${report.semester_id}` }}</small></article>
            <article class="summary-card"><span class="summary-label">Status rapor</span><span class="state-badge" :class="report.status === 'published' ? 'state-badge--published' : 'state-badge--draft'">{{ report.status === "published" ? "Diterbitkan" : "Belum diterbitkan" }}</span><small>{{ formatDate(report.published_at) }}</small></article>
          </div>
          <BaseAlert variant="info" title="Rincian nilai tidak tersedia">Ringkasan rapor untuk guru mata pelajaran belum memuat baris nilai per mata pelajaran.</BaseAlert>
        </template>
        <template v-else>
        <div class="summary-grid">
          <article class="summary-card"><span class="summary-label">Semester</span><strong>#{{ report.semester_id }}</strong><small>Enrollment #{{ report.enrollment_id }}</small></article>
          <article class="summary-card"><span class="summary-label">Status rapor</span><span class="state-badge" :class="`state-badge--${report.state}`">{{ states[report.state] || report.state }}</span><small>{{ formatDate(report.published_at) }}</small></article>
          <article class="summary-card"><span class="summary-label">Snapshot</span><strong>v{{ report.snapshot_version }}</strong><small>{{ report.snapshot_hash ? `Hash: ${report.snapshot_hash.slice(0, 12)}…` : "Hash tidak tersedia" }}</small></article>
        </div>
        <BaseCard>
          <template #header><div><h2>Nilai Mata Pelajaran</h2><p class="muted">Nilai akhir, batas ketuntasan, dan predikat sesuai snapshot rapor.</p></div></template>
          <BaseEmptyState v-if="report.lines.length === 0" title="Belum ada rincian nilai" description="Snapshot rapor ini belum memiliki baris nilai mata pelajaran." />
          <div v-else class="table-wrap"><table><thead><tr><th>Mata pelajaran</th><th class="num">Nilai akhir</th><th class="num">Nilai ketuntasan</th><th class="num">Predikat</th><th>Keterangan</th></tr></thead><tbody><tr v-for="line in report.lines" :key="line.subject_id"><td class="name-cell">{{ line.subject_name || `Mata pelajaran #${line.subject_id}` }}</td><td class="num"><strong>{{ formatScore(line.final_score) }}</strong></td><td class="num">{{ formatScore(line.passing_score) }}</td><td class="num">{{ line.predicate || "—" }}</td><td><span v-if="line.final_score === null || line.passing_score === null" class="result result--unknown">Belum dapat ditentukan</span><span v-else-if="line.final_score >= line.passing_score" class="result result--pass">Memenuhi</span><span v-else class="result result--fail">Belum memenuhi</span></td></tr></tbody></table></div>
        </BaseCard>
        </template>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.detail-page{display:flex;flex-direction:column;gap:24px;min-width:0}
.back-link a{color:#1d4ed8;font-size:13px;font-weight:500;text-decoration:none}
.back-link a:hover{text-decoration:underline}
.detail-page h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.detail-page header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}
.detail-grid{display:grid;gap:16px}

.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.summary-grid--two{grid-template-columns:repeat(2,minmax(0,1fr))}
.summary-card{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.summary-label{color:#64748b;font-size:14px}
.summary-card strong{color:#0f172a;font-size:20px;font-weight:700;line-height:1.3}
.summary-card small{color:#64748b;font-size:12px;overflow-wrap:anywhere}

.state-badge{display:inline-flex;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.state-badge--draft{border-color:#e2e8f0;background:#f1f5f9;color:#334155}
.state-badge--generated{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}
.state-badge--verified{border-color:#ddd6fe;background:#f5f3ff;color:#6d28d9}
.state-badge--published{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.state-badge--locked{border-color:#fde68a;background:#fffbeb;color:#92400e}

.table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:650px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
.name-cell{color:#0f172a;font-weight:500}
td strong{color:#0f172a;font-weight:600}
.num{text-align:center}

.result{display:inline-block;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.result--pass{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.result--fail{border-color:#fecaca;background:#fef2f2;color:#b91c1c}
.result--unknown{border-color:#e2e8f0;background:#f1f5f9;color:#334155}

.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
@media(max-width:1000px){.summary-grid,.summary-grid--two{grid-template-columns:1fr}}
@media(max-width:700px){.error-row{align-items:flex-start;flex-direction:column}}
</style>
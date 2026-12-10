<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useToastStore } from "@/stores/toast.store";
import { getReportCard, getReportRevisionLogs, getReportRevisions, reviewHomeroomReport, updateHomeroomNote } from "@/modules/grades/services/grades.service";

const route = useRoute(); const toast = useToastStore();
const report = ref(null); const revisions = ref([]); const revisionLogs = ref([]); const loading = ref(false); const error = ref("");
const note = ref(""); const noteReason = ref(""); const reviewReason = ref(""); const savingNote = ref(false); const reviewing = ref(false);
let requestId = 0;
const canReview = computed(() => report.value && ["draft", "generated"].includes(report.value.state));
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
function formatDate(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? "Tanggal tidak valid" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date); }

// Tampilan: inisial siswa untuk avatar dan label/warna status rapor (lima status yang sama dengan daftar rapor).
const initials = computed(() => (report.value?.student_name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S");
const stateMeta = { draft: { label: "Draft", tone: "draft" }, generated: { label: "Dibuat", tone: "generated" }, verified: { label: "Terverifikasi", tone: "verified" }, published: { label: "Diterbitkan", tone: "published" }, locked: { label: "Dikunci", tone: "locked" } };
const stateInfo = computed(() => stateMeta[report.value?.state] || { label: report.value?.state || "Status tidak tersedia", tone: "draft" });

async function load() {
  const current = ++requestId; loading.value = true; error.value = "";
  try {
    const id = route.params.id;
    const [card, snapshots, logs] = await Promise.all([getReportCard(id), getReportRevisions(id), getReportRevisionLogs(id)]);
    if (current !== requestId) return;
    report.value = card; note.value = card.homeroom_notes || ""; revisions.value = snapshots.data; revisionLogs.value = logs.data;
  } catch (cause) { if (current !== requestId) return; console.error("Gagal memuat rapor kelas dan histori:", cause); error.value = cause.response?.data?.error?.message || cause.message || "Rincian rapor belum dapat dimuat."; }
  finally { if (current === requestId) loading.value = false; }
}

async function saveNote() {
  if (savingNote.value || !noteReason.value.trim()) return;
  savingNote.value = true;
  try { report.value = await updateHomeroomNote(route.params.id, { note: note.value, reason: noteReason.value }); noteReason.value = ""; toast.success("Catatan wali kelas berhasil disimpan."); await load(); }
  catch (cause) { toast.error(cause.response?.data?.error?.message || cause.response?.data?.message || cause.message || "Catatan wali kelas gagal disimpan."); }
  finally { savingNote.value = false; }
}

async function submitReview() {
  if (reviewing.value || !reviewReason.value.trim()) return;
  reviewing.value = true;
  try { report.value = await reviewHomeroomReport(route.params.id, { reason: reviewReason.value }); reviewReason.value = ""; toast.success("Review rapor berhasil dicatat."); await load(); }
  catch (cause) { toast.error(cause.response?.data?.error?.message || cause.response?.data?.message || cause.message || "Review rapor gagal dicatat."); }
  finally { reviewing.value = false; }
}

watch(() => route.params.id, load, { immediate: true });
onBeforeUnmount(() => { requestId++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-report-detail">
      <header class="page-header">
        <RouterLink class="back" :to="{ name: 'homeroom-reports' }">← Kembali ke rapor kelas</RouterLink>
        <h1>Rincian Rapor</h1>
        <p>Catatan dan review tidak memfinalisasi atau menerbitkan rapor.</p>
      </header>

      <BaseAlert v-if="error" variant="danger" title="Rincian rapor belum tersedia"><div class="row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="96px" /><BaseSkeleton variant="rounded" height="220px" /></div>

      <template v-else-if="report">
        <section class="identity-card">
          <span class="identity-avatar" aria-hidden="true">{{ initials }}</span>
          <div class="identity-copy">
            <h2>{{ report.student_name || `Siswa #${report.student_id}` }}</h2>
            <p>{{ report.class_name || `Kelas #${report.class_id}` }} · Semester #{{ report.semester_id }}</p>
          </div>
          <span class="state-badge" :class="`state-badge--${stateInfo.tone}`">{{ stateInfo.label }}</span>
        </section>

        <BaseCard>
          <template #header><div><h2>Nilai dari snapshot backend</h2><p class="muted">Wali kelas mendapat ringkasan baca-saja.</p></div></template>
          <BaseEmptyState v-if="!report.lines?.length" title="Belum ada rincian nilai" description="Rapor ini belum memiliki baris nilai yang dikembalikan backend." />
          <div v-else class="table-wrap">
            <table>
              <thead><tr><th>Mata pelajaran</th><th class="num">Nilai akhir</th><th class="num">Predikat</th></tr></thead>
              <tbody><tr v-for="line in report.lines" :key="line.subject_id"><td class="name-cell">{{ line.subject_name || `Mapel #${line.subject_id}` }}</td><td class="num score-cell">{{ formatScore(line.final_score) }}</td><td class="num">{{ line.letter_grade || line.predicate || "—" }}</td></tr></tbody>
            </table>
          </div>
        </BaseCard>

        <BaseCard v-if="canReview">
          <template #header><div><h2>Catatan wali kelas</h2><p class="muted">Simpan catatan dengan alasan perubahan yang wajib.</p></div></template>
          <form class="form" @submit.prevent="saveNote"><label>Catatan<textarea v-model="note" rows="4" /></label><label>Alasan perubahan<input v-model="noteReason" required /></label><BaseButton type="submit" :loading="savingNote" :disabled="!noteReason.trim()">Simpan catatan</BaseButton></form>
          <form class="form review" @submit.prevent="submitReview"><label>Alasan review<input v-model="reviewReason" required /></label><BaseButton type="submit" variant="outline" :loading="reviewing" :disabled="!reviewReason.trim()">Catat review</BaseButton></form>
        </BaseCard>
        <BaseCard v-else>
          <template #header><div><h2>Catatan wali kelas</h2><p class="muted">Catatan ditampilkan sesuai hak akses dan status rapor.</p></div></template>
          <p class="note-text">{{ report.homeroom_notes || "Tidak ada catatan yang tersedia." }}</p>
          <BaseAlert variant="info" title="Aksi terbatas">Catatan dan review hanya dapat dilakukan pada rapor draft atau generated. Finalisasi dan publikasi tetap kewenangan admin Academy.</BaseAlert>
        </BaseCard>

        <BaseCard>
          <template #header><div><h2>Riwayat review</h2><p class="muted">Aktivitas review yang dikembalikan detail rapor.</p></div></template>
          <BaseEmptyState v-if="!report.review_history?.length" title="Belum ada riwayat review" description="Belum ada catatan review yang dapat ditampilkan." size="sm" />
          <ul v-else class="history"><li v-for="(event,index) in report.review_history" :key="`${event.at}-${index}`"><strong>{{ event.action === "note" ? "Catatan diperbarui" : "Review" }}</strong><span>{{ formatDate(event.at) }} · {{ event.reason }}</span></li></ul>
        </BaseCard>

        <BaseCard>
          <template #header><div><h2>Snapshot publikasi</h2><p class="muted">Snapshot tidak sama dengan log koreksi nilai.</p></div></template>
          <BaseEmptyState v-if="!revisions.length" title="Belum ada snapshot" description="Rapor ini belum memiliki snapshot yang tersedia." size="sm" />
          <ul v-else class="history"><li v-for="item in revisions" :key="item.id"><strong>Versi {{ item.version }}</strong><span>{{ formatDate(item.published_at) }} · {{ item.reason }}</span></li></ul>
        </BaseCard>

        <BaseCard>
          <template #header><div><h2>Riwayat koreksi</h2><p class="muted">Log koreksi akademik yang disediakan backend.</p></div></template>
          <BaseEmptyState v-if="!revisionLogs.length" title="Belum ada riwayat koreksi" description="Backend belum mengembalikan log koreksi untuk rapor ini." size="sm" />
          <ul v-else class="history"><li v-for="item in revisionLogs" :key="item.id"><strong>Revisi {{ item.revision_number }} · {{ item.subject_name || "Perubahan rapor" }}</strong><span>{{ formatDate(item.at) }} · {{ item.reason }} · {{ formatScore(item.old_score) }} → {{ formatScore(item.new_score) }}</span></li></ul>
        </BaseCard>
      </template>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-report-detail{display:grid;gap:24px;min-width:0}
.page-header h1{margin:8px 0 0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.back{color:#1d4ed8;font-size:13px;font-weight:500;text-decoration:none}
.back:hover{text-decoration:underline}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}

.identity-card{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.identity-avatar{display:flex;align-items:center;justify-content:center;flex:0 0 56px;width:56px;height:56px;border-radius:50%;background:#2563eb;color:#fff;font-size:18px;font-weight:600}
.identity-copy{flex:1;min-width:0}
.identity-copy h2{margin:0;overflow:hidden;color:#0f172a;font-size:18px;font-weight:700;text-overflow:ellipsis}
.identity-copy p{margin:2px 0 0;color:#475569;font-size:14px}
.state-badge{display:inline-flex;padding:4px 12px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.state-badge--draft{border-color:#e2e8f0;background:#f1f5f9;color:#334155}
.state-badge--generated{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}
.state-badge--verified{border-color:#ddd6fe;background:#f5f3ff;color:#6d28d9}
.state-badge--published{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.state-badge--locked{border-color:#fde68a;background:#fffbeb;color:#92400e}

.table-wrap{width:100%;overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:420px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
.name-cell{color:#0f172a;font-weight:500}
.num{text-align:center}
.score-cell{color:#0f172a;font-weight:600}

.note-text{margin:0 0 12px;color:#334155;font-size:14px;line-height:1.6}
.form{display:grid;gap:12px;margin-top:12px}
.form label{display:grid;gap:6px;color:#64748b;font-size:12px;font-weight:500}
.form textarea,.form input{width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px}
.form textarea:focus,.form input:focus{border-color:#2563eb;outline:2px solid #bfdbfe;outline-offset:0}
.review{grid-template-columns:minmax(0,1fr) auto;align-items:end;padding-top:16px;border-top:1px solid #e2e8f0}

.history{display:grid;margin:0;padding:0;list-style:none}
.history li{display:grid;gap:2px;padding:12px 0;border-bottom:1px solid #e2e8f0}
.history li:last-child{border-bottom:0}
.history strong{color:#0f172a;font-size:14px;font-weight:600}
.history span{color:#64748b;font-size:12px}

.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:16px}
@media(max-width:700px){.review,.row{align-items:stretch;grid-template-columns:1fr;flex-direction:column}}
</style>
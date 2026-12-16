<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { useNotificationsStore } from "@/stores/notifications.store";
import { useToastStore } from "@/stores/toast.store";
import { userFacingError } from "@/utils/user-facing-error";
import { getReportCard, getReportRevisionLogs, getReportRevisions, reviewHomeroomReport, updateHomeroomNote } from "@/modules/grades/services/grades.service";

const route = useRoute(); const toast = useToastStore(); const notifications = useNotificationsStore();
const { classLabel, semesterLabel } = useAcademicLabels({ include: ["classes", "semesters", "academicYears"] });
const report = ref(null); const revisions = ref([]); const revisionLogs = ref([]); const loading = ref(false); const error = ref(""); const historyWarning = ref("");
const note = ref(""); const noteReason = ref(""); const reviewReason = ref(""); const savingNote = ref(false); const reviewing = ref(false);
let requestId = 0;
const stateLabels = { draft: "Draft", generated: "Dibuat (Menunggu Review)", verified: "Terverifikasi", published: "Diterbitkan", locked: "Dikunci" };
const canReview = computed(() => report.value && ["draft", "generated"].includes(report.value.state));
const formatScore = (value) => value === null || value === undefined ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
function formatDate(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? "Tanggal tidak valid" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date); }

async function load() {
  const current = ++requestId; loading.value = true; error.value = ""; historyWarning.value = "";
  try {
    const id = route.params.id;
    const card = await getReportCard(id);
    if (current !== requestId) return;
    report.value = card;
    note.value = card.homeroom_notes || "";

    const [snapshotsRes, logsRes] = await Promise.allSettled([
      getReportRevisions(id),
      getReportRevisionLogs(id),
    ]);
    if (current !== requestId) return;
    revisions.value = snapshotsRes.status === "fulfilled" ? snapshotsRes.value.data : [];
    revisionLogs.value = logsRes.status === "fulfilled" ? logsRes.value.data : [];
    if (snapshotsRes.status === "rejected" || logsRes.status === "rejected") {
      historyWarning.value = "Sebagian riwayat snapshot atau log koreksi belum dapat dimuat.";
    }
  } catch (cause) { if (current !== requestId) return; console.error("Gagal memuat rapor kelas dan histori:", cause); error.value = userFacingError(cause, "Rincian rapor belum dapat dimuat."); }
  finally { if (current === requestId) loading.value = false; }
}

async function saveNote() {
  if (savingNote.value || !noteReason.value.trim()) return;
  savingNote.value = true;
  try { report.value = await updateHomeroomNote(route.params.id, { note: note.value, reason: noteReason.value }); noteReason.value = ""; toast.success("Catatan wali kelas berhasil disimpan."); notifications.refreshNotifications({ force: true }); await load(); }
  catch (cause) { console.error("Gagal menyimpan catatan wali kelas:", cause); toast.error(userFacingError(cause, "Catatan wali kelas gagal disimpan.")); }
  finally { savingNote.value = false; }
}

async function submitReview() {
  if (reviewing.value || !reviewReason.value.trim()) return;
  reviewing.value = true;
  try { report.value = await reviewHomeroomReport(route.params.id, { reason: reviewReason.value }); reviewReason.value = ""; toast.success("Review rapor berhasil dicatat."); notifications.refreshNotifications({ force: true }); await load(); }
  catch (cause) { console.error("Gagal mencatat review rapor:", cause); toast.error(userFacingError(cause, "Review rapor gagal dicatat.")); }
  finally { reviewing.value = false; }
}

watch(() => route.params.id, load, { immediate: true });
onBeforeUnmount(() => { requestId++; });
</script>

<template>
  <DashboardLayout><main class="homeroom-report-detail">
    <RouterLink class="back" :to="{ name: 'homeroom-reports' }">← Kembali ke rapor kelas</RouterLink>
    <header><span class="eyebrow">WALI KELAS</span><h1>Rincian Rapor</h1><p>Catatan dan review tidak memfinalisasi atau menerbitkan rapor.</p></header>
    <BaseAlert v-if="error" variant="danger" title="Rincian rapor belum tersedia"><div class="row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
    <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="150px"/><BaseSkeleton variant="rounded" height="220px"/></div>
    <template v-else-if="report">
      <BaseCard><div class="summary"><div><small>Siswa</small><strong>{{ report.student_name || "Identitas siswa belum tersedia" }}</strong></div><div><small>Kelas</small><strong>{{ report.class_name || classLabel(report.class_id) }}</strong></div><div><small>Semester</small><strong>{{ semesterLabel(report.semester_id) }}</strong></div><div><small>Status</small><strong>{{ stateLabels[report.state] || report.state }}</strong></div><div v-if="report.gpa !== undefined && report.gpa !== null"><small>Rata-rata (GPA)</small><strong>{{ formatScore(report.gpa) }}</strong></div></div></BaseCard>
      <BaseAlert v-if="historyWarning" variant="warning" title="Sebagian riwayat belum tersedia">{{ historyWarning }}</BaseAlert>
      <BaseCard><template #header><div><h2>Nilai dari snapshot backend</h2><p class="muted">Wali kelas mendapat ringkasan baca-saja.</p></div></template><BaseEmptyState v-if="!report.lines?.length" title="Belum ada rincian nilai" description="Rapor ini belum memiliki baris nilai yang dikembalikan backend."/><div v-else class="table-wrap"><table><thead><tr><th>Mata pelajaran</th><th>Nilai akhir</th><th>Predikat</th></tr></thead><tbody><tr v-for="line in report.lines" :key="line.subject_id"><td>{{ line.subject_name || "Informasi mata pelajaran belum tersedia" }}</td><td>{{ formatScore(line.final_score) }}</td><td>{{ line.letter_grade || line.predicate || "—" }}</td></tr></tbody></table></div></BaseCard>
      <BaseCard v-if="canReview"><template #header><div><h2>Catatan wali kelas</h2><p class="muted">Simpan catatan dengan alasan perubahan yang wajib.</p></div></template><form class="form" @submit.prevent="saveNote"><label>Catatan<textarea v-model="note" rows="4" /></label><label>Alasan perubahan<input v-model="noteReason" required /></label><BaseButton type="submit" :loading="savingNote" :disabled="!noteReason.trim()">Simpan catatan</BaseButton></form><form class="form review" @submit.prevent="submitReview"><label>Alasan review<input v-model="reviewReason" required /></label><BaseButton type="submit" variant="outline" :loading="reviewing" :disabled="!reviewReason.trim()">Catat review</BaseButton></form></BaseCard>
      <BaseCard v-else><template #header><div><h2>Catatan wali kelas</h2><p class="muted">Catatan ditampilkan sesuai hak akses dan status rapor.</p></div></template><p>{{ report.homeroom_notes || "Tidak ada catatan yang tersedia." }}</p><BaseAlert variant="info" title="Aksi terbatas">Catatan dan review hanya dapat dilakukan pada rapor draft atau generated. Finalisasi dan publikasi tetap kewenangan admin Academy.</BaseAlert></BaseCard>
      <BaseCard><template #header><div><h2>Riwayat review</h2><p class="muted">Aktivitas review yang dikembalikan detail rapor.</p></div></template><BaseEmptyState v-if="!report.review_history?.length" title="Belum ada riwayat review" description="Belum ada catatan review yang dapat ditampilkan." size="sm"/><ul v-else class="history"><li v-for="(event,index) in report.review_history" :key="`${event.at}-${index}`"><strong>{{ event.action === "note" ? "Catatan diperbarui" : "Review" }}</strong><span>{{ formatDate(event.at) }} · {{ event.reason }}</span></li></ul></BaseCard>
      <BaseCard><template #header><div><h2>Snapshot publikasi</h2><p class="muted">Snapshot tidak sama dengan log koreksi nilai.</p></div></template><BaseEmptyState v-if="!revisions.length" title="Belum ada snapshot" description="Rapor ini belum memiliki snapshot yang tersedia." size="sm"/><ul v-else class="history"><li v-for="item in revisions" :key="item.id"><strong>Versi {{ item.version }}</strong><span>{{ formatDate(item.published_at) }} · {{ item.reason }}</span></li></ul></BaseCard>
      <BaseCard><template #header><div><h2>Riwayat koreksi</h2><p class="muted">Log koreksi akademik yang disediakan backend.</p></div></template><BaseEmptyState v-if="!revisionLogs.length" title="Belum ada riwayat koreksi" description="Backend belum mengembalikan log koreksi untuk rapor ini." size="sm"/><ul v-else class="history"><li v-for="item in revisionLogs" :key="item.id"><strong>Revisi {{ item.revision_number }} · {{ item.subject_name || "Perubahan rapor" }}</strong><span>{{ formatDate(item.at) }} · {{ item.reason }} · {{ formatScore(item.old_score) }} → {{ formatScore(item.new_score) }}</span></li></ul></BaseCard>
    </template>
  </main></DashboardLayout>
</template>

<style scoped>
.homeroom-report-detail{display:grid;gap:18px;min-width:0}.back{color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.homeroom-report-detail h1{margin:7px 0;color:#1b2c50;font-size:24px}.homeroom-report-detail header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.homeroom-report-detail h2{margin:0;color:#263654;font-size:15px}.summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}.summary div{display:grid;gap:5px}.summary small{color:#718096;font-size:11px}.summary strong{color:#263654;font-size:13px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:420px}th,td{padding:12px;text-align:left;border-bottom:1px solid #edf0f5;font-size:12px}th{color:#667085;background:#f8f9fc}.form{display:grid;gap:12px;margin-top:12px}.form label{display:grid;gap:6px;color:#52617a;font-size:12px;font-weight:600}.form textarea,.form input{width:100%;padding:10px;border:1px solid #d0d5dd;border-radius:8px;font:inherit}.review{grid-template-columns:minmax(0,1fr) auto;align-items:end;padding-top:14px;border-top:1px solid #edf0f5}.history{display:grid;gap:10px;padding:0;list-style:none}.history li{display:grid;gap:5px;padding:12px;border:1px solid #edf0f5;border-radius:9px}.history strong{color:#344054;font-size:12px}.history span{color:#697b9a;font-size:11px}.row{display:flex;align-items:center;justify-content:space-between;gap:12px}.skeletons{display:grid;gap:10px}@media(max-width:700px){.summary{grid-template-columns:repeat(2,minmax(0,1fr))}.review,.row{align-items:stretch;grid-template-columns:1fr;flex-direction:column}}
</style>

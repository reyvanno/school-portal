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
import { useAuthStore } from "@/stores/auth.store";
import { useToastStore } from "@/stores/toast.store";
import { userFacingError } from "@/utils/user-facing-error";
import { getGradebook, updateGradebookComponent } from "../services/grades.service";

const route = useRoute();
const gradebook = ref(null);
const auth = useAuthStore();
const toast = useToastStore();
const { subjectLabel, academicYearLabel, semesterLabel } = useAcademicLabels({ include: ["academicYears", "semesters", "subjects"] });
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
const listRouteName = computed(() =>
  isHomeroom.value && !isTeacher.value ? "homeroom-grades" : "grades",
);
const componentForms = ref({});
const mutationError = ref("");
const savingComponentId = ref(null);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;
const formatScore = (value) => value === null || value === undefined ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
function formatDateTime(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));
}
function componentTeacherLabel(component) {
  if (component?.teacher_name) return component.teacher_name;
  if (Array.isArray(component?.sources) && component.sources.length) {
    const names = [...new Set(component.sources.map((s) => s.graded_by_name || s.teacher_name).filter(Boolean))];
    if (names.length) return names.join(", ");
  }
  return gradebook.value?.teacher_name || "—";
}
function componentScoreIsSet(component) {
  return typeof component.score_is_set === "boolean" ? component.score_is_set : component.score !== null;
}
const formatComponentScore = (component) => !componentScoreIsSet(component) ? "Belum diisi" : formatScore(component.score);
function isUnchanged(component) {
  const value = componentForms.value[component.component_id]?.score;
  return componentScoreIsSet(component) && value !== "" && value !== undefined && Number(value) === component.score;
}

async function fetchDetail() {
  const current = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  gradebook.value = null;
  try {
    const result = await getGradebook(route.params.id);
    if (current === requestId) {
      gradebook.value = result;
      componentForms.value = Object.fromEntries(result.components.map((component) => [component.component_id, {
        score: componentScoreIsSet(component) ? component.score : "",
        reason: "",
      }]));
    }
  } catch (error) {
    if (current !== requestId) return;
    console.error("Gagal memuat detail gradebook:", error);
    errorMessage.value = userFacingError(error, "Rincian nilai belum dapat dimuat.");
  } finally { if (current === requestId) loading.value = false; }
}

async function saveComponent(component) {
  if (savingComponentId.value !== null) return;
  mutationError.value = ""; savingComponentId.value = component.component_id;
  if (!isTeacher.value || gradebook.value?.state !== "draft" || component.source_type !== "manual") {
    savingComponentId.value = null;
    return;
  }
  const form = componentForms.value[component.component_id];
  const score = Number(form.score);
  if (!Number.isFinite(score) || score < 0) {
    mutationError.value = "Nilai harus berupa angka nol atau lebih.";
    savingComponentId.value = null;
    return;
  }
  if (isUnchanged(component)) {
    savingComponentId.value = null;
    return;
  }
  if (!form.reason.trim()) {
    mutationError.value = "Alasan perubahan wajib diisi untuk audit penilaian.";
    savingComponentId.value = null;
    return;
  }
  try {
    gradebook.value = await updateGradebookComponent(gradebook.value.id, {
      component_id: component.component_id,
      raw_score: score,
      reason: form.reason,
    });
    componentForms.value = Object.fromEntries(gradebook.value.components.map((item) => [item.component_id, {
      score: componentScoreIsSet(item) ? item.score : "",
      reason: "",
    }]));
    toast.success("Komponen penilaian berhasil diperbarui.");
  } catch (error) {
    mutationError.value = "";
    toast.error(userFacingError(error, "Perubahan nilai belum berhasil disimpan."));
  } finally { savingComponentId.value = null; }
}
watch(() => route.params.id, fetchDetail, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="detail-page">
      <div class="detail-page__back"><RouterLink :to="{ name: listRouteName }">← Kembali ke nilai akademik</RouterLink></div>
      <header class="detail-page__header"><div><span class="eyebrow">AKADEMIK / NILAI</span><h1>Rincian Komponen Nilai</h1><p>Rincian nilai untuk mata pelajaran dan semester ini.</p></div></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail nilai gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchDetail">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="detail-grid"><BaseSkeleton variant="rounded" height="150px" /><BaseSkeleton variant="rounded" height="220px" /></div>
      <template v-else-if="gradebook">
        <BaseAlert v-if="mutationError" variant="danger" title="Pembaruan nilai gagal">{{ mutationError }}</BaseAlert>
        <div class="summary-grid">
          <BaseCard><span class="summary-label">Mata pelajaran</span><strong>{{ gradebook.subject_name || subjectLabel(gradebook.subject_id) }}</strong><small>{{ gradebook.semester_name || semesterLabel(gradebook.semester_id) }}<template v-if="gradebook.academic_year_name || gradebook.academic_year_id"> · {{ gradebook.academic_year_name || academicYearLabel(gradebook.academic_year_id) }}</template></small><small v-if="gradebook.student_name">{{ gradebook.student_name }}<template v-if="gradebook.class_name"> · {{ gradebook.class_name }}</template></small></BaseCard>
          <BaseCard><span class="summary-label">Nilai akhir</span><strong>{{ formatScore(gradebook.final_score) }}</strong><small>{{ gradebook.score_is_complete ? "Nilai lengkap" : "Nilai belum lengkap" }}</small></BaseCard>
          <BaseCard><span class="summary-label">Status nilai</span><strong class="summary-state">{{ gradebook.state === 'draft' ? 'Dalam proses' : gradebook.state === 'locked' ? 'Dikunci' : gradebook.state === 'approved' ? 'Disetujui' : gradebook.state === 'submitted' ? 'Menunggu pemeriksaan' : 'Informasi belum tersedia' }}</strong><small>{{ gradebook.is_locked ? "Nilai terkunci" : (gradebook.score_is_complete ? "Seluruh komponen telah terisi" : "Masih ada komponen yang belum lengkap") }}</small></BaseCard>
        </div>
        <BaseCard>
          <template #header><div><h2>Komponen Penilaian</h2><p class="muted">Bobot dan nilai untuk mata pelajaran ini.</p></div></template>
          <BaseEmptyState v-if="gradebook.components.length === 0" title="Belum ada komponen nilai" description="Belum ada komponen penilaian untuk mata pelajaran ini." />
          <div v-else class="table-wrap"><table><thead><tr><th>Komponen</th><th>Nama Guru</th><th>Nilai</th><th>Bobot</th><th>Nilai berbobot</th><th v-if="isTeacher && gradebook.state === 'draft'">Pembaruan manual</th></tr></thead><tbody><tr v-for="component in gradebook.components" :key="component.component_id"><td><strong>{{ component.component_name || component.component_code || "Komponen penilaian" }}</strong><small v-if="component.component_code" class="component-code">{{ component.component_code }}</small></td><td>{{ componentTeacherLabel(component) }}</td><td>{{ formatComponentScore(component) }}</td><td>{{ formatScore(component.weight) }}%</td><td><strong>{{ formatComponentScore({ score: component.weighted_score, score_is_set: component.score_is_set }) }}</strong></td><td v-if="isTeacher && gradebook.state === 'draft'"><form v-if="component.source_type === 'manual'" class="component-edit-form" @submit.prevent="saveComponent(component)"><label>Nilai<input v-model="componentForms[component.component_id].score" type="number" min="0" step="any" required /><small>Nilai maksimum mengikuti ketentuan penilaian mata pelajaran.</small></label><label>Alasan<input v-model="componentForms[component.component_id].reason" required /></label><BaseButton type="submit" size="sm" :disabled="savingComponentId !== null || isUnchanged(component)" :loading="savingComponentId === component.component_id">Simpan</BaseButton></form><span v-else>Nilai tugas dikelola pada penilaian tugas.</span></td></tr></tbody></table></div>
        </BaseCard>
        <BaseCard v-if="Array.isArray(gradebook.change_history) && gradebook.change_history.length">
          <template #header><div><h2>Riwayat Perubahan Nilai</h2><p class="muted">Catatan audit perubahan nilai komponen pada buku nilai ini.</p></div></template>
          <ul class="history-list">
            <li v-for="(ev, idx) in gradebook.change_history" :key="idx">
              <strong>{{ formatScore(ev.old_score) }} → {{ formatScore(ev.new_score) }}</strong>
              <span>{{ ev.reason || "Pembaruan nilai" }}</span>
              <small>{{ formatDateTime(ev.changed_at) }}</small>
            </li>
          </ul>
        </BaseCard>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.detail-page{display:flex;flex-direction:column;gap:20px;min-width:0}.detail-page__back a{color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.detail-page__back a:hover{text-decoration:underline}.eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.detail-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.detail-page__header p,.muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.summary-grid :deep(.base-card__body){display:flex;flex-direction:column;gap:7px}.summary-label{color:#718096;font-size:11px}.summary-grid strong{color:#1b2c50;font-size:23px}.summary-grid small{color:#718096;font-size:11px}.summary-grid .summary-state{font-size:17px;text-transform:capitalize}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:620px}th,td{padding:13px 12px;border-bottom:1px solid #edf0f5;text-align:left;font-size:12px}th{color:#667085;font-weight:700;background:#f9fafb}td{color:#344054}td strong{color:#1b2c50}.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:700px){.summary-grid{grid-template-columns:1fr}.error-row{align-items:flex-start;flex-direction:column}}
.component-edit-form{display:grid;gap:7px;min-width:170px}.component-edit-form label{display:grid;gap:3px;color:#667085;font-size:10px}.component-edit-form input{min-height:32px;padding:5px;border:1px solid #d0d5dd;border-radius:5px;font:inherit}
.component-code{display:block;margin-top:4px;color:#7b879b;font-size:10px}
.detail-page { gap: 20px; }
.detail-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.detail-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.detail-grid { grid-template-columns: repeat(4,minmax(0,1fr)); gap: 12px; }
.detail-grid > * { min-height: 90px; padding: 15px; border: 1px solid #e1e8ed; border-radius: 11px; background: #fff; }
.table-wrap { border: 1px solid #e1e8ed; border-radius: 12px; }
.history-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.history-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 11px 14px; border: 1px solid #e9edf4; border-radius: 10px; font-size: 12px; }
.history-list small { color: #718096; }
@media(max-width:760px){.detail-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.detail-grid{grid-template-columns:1fr}}
</style>

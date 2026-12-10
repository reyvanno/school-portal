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
import { useToastStore } from "@/stores/toast.store";
import { getGradebook, updateGradebookComponent } from "../services/grades.service";

const route = useRoute();
const gradebook = ref(null);
const auth = useAuthStore();
const toast = useToastStore();
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const isHomeroom = computed(() => auth.hasRole("homeroom_teacher"));
const listRouteName = computed(() => isHomeroom.value ? "homeroom-grades" : "grades");
const componentForms = ref({});
const mutationError = ref("");
const savingComponentId = ref(null);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;
const formatScore = (value) => value === null ? "—" : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
const sourceLabels = { submission: "Berasal dari pengumpulan tugas", manual: "Input penilaian manual" };
function componentScoreIsSet(component) {
  return typeof component.score_is_set === "boolean" ? component.score_is_set : component.score !== null;
}
const formatComponentScore = (component) => !componentScoreIsSet(component) ? "Belum diisi" : formatScore(component.score);
function isUnchanged(component) {
  const value = componentForms.value[component.component_id]?.score;
  return componentScoreIsSet(component) && value !== "" && value !== undefined && Number(value) === component.score;
}

// Tampilan: label dan warna lencana status gradebook (sama dengan daftar Nilai Akademik) serta label konfigurasi.
const stateLabels = { draft: "Draft", submitted: "Diajukan", approved: "Disetujui", locked: "Dikunci" };
const configLabels = { unconfigured: "Belum dikonfigurasi", incomplete: "Belum lengkap", complete: "Lengkap" };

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
    errorMessage.value = error.response?.data?.error?.message || error.response?.data?.message || error.message || "Detail gradebook gagal dimuat.";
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
    toast.error(error.response?.data?.error?.message || error.response?.data?.message || error.message || "Komponen nilai gagal diperbarui.");
  } finally { savingComponentId.value = null; }
}
watch(() => route.params.id, fetchDetail, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="detail-page">
      <div class="detail-page__back"><RouterLink :to="{ name: listRouteName }">← Kembali ke nilai akademik</RouterLink></div>
      <header class="detail-page__header"><h1>Rincian Komponen Nilai</h1><p>Rincian nilai untuk mata pelajaran dan semester ini.</p></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail nilai gagal dimuat"><div class="error-row"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="fetchDetail">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="detail-grid"><BaseSkeleton variant="rounded" height="96px" /><BaseSkeleton variant="rounded" height="220px" /></div>
      <template v-else-if="gradebook">
        <BaseAlert v-if="mutationError" variant="danger" title="Pembaruan nilai gagal">{{ mutationError }}</BaseAlert>
        <div class="summary-grid">
          <article class="summary-card"><span class="summary-label">Mata pelajaran</span><strong>{{ gradebook.subject_name || `#${gradebook.subject_id}` }}</strong><small>Semester #{{ gradebook.semester_id }}<template v-if="gradebook.academic_year_id"> · Tahun ajaran #{{ gradebook.academic_year_id }}</template></small><small v-if="gradebook.student_name">{{ gradebook.student_name }}<template v-if="gradebook.class_name"> · {{ gradebook.class_name }}</template></small></article>
          <article class="summary-card"><span class="summary-label">Nilai akhir</span><strong class="summary-score">{{ formatScore(gradebook.final_score) }}</strong><small>{{ gradebook.score_is_complete ? "Nilai lengkap" : "Nilai belum lengkap" }}</small></article>
          <article class="summary-card"><span class="summary-label">Status gradebook</span><span class="grade-status" :class="`grade-status--${gradebook.state}`">{{ stateLabels[gradebook.state] || gradebook.state }}</span><small>Konfigurasi: {{ configLabels[gradebook.configuration_status] || gradebook.configuration_status }}</small></article>
        </div>
        <BaseCard>
          <template #header><div><h2>Komponen Penilaian</h2><p class="muted">Bobot dan nilai untuk mata pelajaran ini.</p></div></template>
          <BaseEmptyState v-if="gradebook.components.length === 0" title="Belum ada komponen nilai" description="Belum ada komponen penilaian pada gradebook ini." />
          <div v-else class="table-wrap"><table><thead><tr><th>Komponen</th><th>Sumber</th><th class="num">Nilai</th><th class="num">Bobot</th><th class="num">Nilai berbobot</th><th v-if="isTeacher && gradebook.state === 'draft'">Pembaruan manual</th></tr></thead><tbody><tr v-for="component in gradebook.components" :key="component.component_id"><td><strong>{{ component.component_name || `Komponen #${component.component_id}` }}</strong><small v-if="component.component_code" class="component-code">{{ component.component_code }}</small></td><td>{{ sourceLabels[component.source_type] }}</td><td class="num">{{ formatComponentScore(component) }}</td><td class="num">{{ formatScore(component.weight) }}%</td><td class="num"><strong>{{ formatComponentScore({ score: component.weighted_score, score_is_set: component.score_is_set }) }}</strong></td><td v-if="isTeacher && gradebook.state === 'draft'"><form v-if="component.source_type === 'manual'" class="component-edit-form" @submit.prevent="saveComponent(component)"><label>Nilai<input v-model="componentForms[component.component_id].score" type="number" min="0" step="any" required /><small>Nilai maksimum mengikuti kebijakan penilaian aktif dan akan diverifikasi backend.</small></label><label>Alasan<input v-model="componentForms[component.component_id].reason" required /></label><BaseButton type="submit" size="sm" :disabled="savingComponentId !== null || isUnchanged(component)" :loading="savingComponentId === component.component_id">Simpan</BaseButton></form><span v-else>Nilai submission dikelola dari penilaian tugas.</span></td></tr></tbody></table></div>
        </BaseCard>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.detail-page{display:flex;flex-direction:column;gap:24px;min-width:0}
.detail-page__back a{color:#1d4ed8;font-size:13px;font-weight:500;text-decoration:none}
.detail-page__back a:hover{text-decoration:underline}
.detail-page__header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.detail-page__header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}
.detail-grid{display:grid;gap:16px}

.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.summary-card{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.summary-label{color:#64748b;font-size:14px}
.summary-card strong{color:#0f172a;font-size:18px;font-weight:700;line-height:1.3}
.summary-card .summary-score{font-size:24px}
.summary-card small{color:#64748b;font-size:12px}

.grade-status{display:inline-flex;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.grade-status--draft{border-color:#e2e8f0;background:#f1f5f9;color:#334155}
.grade-status--submitted{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}
.grade-status--approved{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.grade-status--locked{border-color:#ddd6fe;background:#f5f3ff;color:#6d28d9}

.table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:620px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
td strong{color:#0f172a;font-weight:500}
.num{text-align:center}
.component-code{display:block;margin-top:2px;color:#94a3b8;font-size:12px}

.component-edit-form{display:grid;gap:8px;min-width:180px}
.component-edit-form label{display:grid;gap:3px;color:#64748b;font-size:12px}
.component-edit-form input{min-height:34px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;font:inherit;font-size:14px}
.component-edit-form input:focus{border-color:#2563eb;outline:2px solid #bfdbfe;outline-offset:0}
.component-edit-form small{color:#94a3b8;font-size:11px}

.error-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
@media(max-width:1000px){.summary-grid{grid-template-columns:1fr}}
@media(max-width:700px){.error-row{align-items:flex-start;flex-direction:column}}
</style>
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
import { useNotificationsStore } from "@/stores/notifications.store";
import { useToastStore } from "@/stores/toast.store";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { userFacingError } from "@/utils/user-facing-error";
import {
  getAssignmentSubmissions,
  getAssignmentMaterials,
  uploadAssignmentMaterials,
  deleteAssignmentMaterial,
  downloadAssignmentMaterial,
  getAssignmentMaterialPreviewUrl,
  getSubmissionFilePreviewUrl,
  getLearningAssignment,
  getMySubmission,
  getMySubmissionFiles,
  getAssessmentComponents,
  getSubmissionFiles,
  downloadSubmissionFile,
  uploadMySubmissionFiles,
  deleteLearningAssignment,
  gradeSubmission,
  publishLearningAssignment,
  reviseMySubmission,
  submitMyWork,
  supportedSubmissionExtensions,
  isSupportedSubmissionFile,
  submissionFileLimits,
  updateLearningAssignment,
} from "../services/assignments.service";

const route = useRoute();
const auth = useAuthStore();
const notifications = useNotificationsStore();
const toast = useToastStore();
const { classLabel, subjectLabel, semesterLabel } = useAcademicLabels({ include: ["semesters", "subjects", "classes"] });
const isTeacher = computed(() => auth.hasRole("subject_teacher"));
const canMonitorSubmissions = computed(() => isTeacher.value || auth.hasRole("academic_admin") || auth.hasRole("system_admin"));
const wordCount = computed(() => answer.value.trim() ? answer.value.trim().split(/\s+/).filter(Boolean).length : 0);
const allowedFileAccept = computed(() => supportedSubmissionExtensions.map((extension) => `.${extension}`).join(","));
const readableAssignmentDescription = computed(() => htmlToPlainText(assignment.value?.description || ""));
const assignment = ref(null);
const submission = ref(null);
const submissions = ref([]);
const submissionsTotal = ref(null);
const submissionStatusFilter = ref("all");
const loading = ref(true);
const errorMessage = ref("");
const submissionError = ref("");
const actionError = ref("");
const editForm = ref({ title: "", due_at: "", description: "", component_id: "", assignment_type: "", max_score: "", rubric: "", min_words: "", max_words: "", external_links: [] });
const materials = ref([]);
const materialUploading = ref(false);
const materialDeletingId = ref(null);
const materialInput = ref(null);
const regradingIds = ref({});
const assessmentComponents = ref([]); const componentError = ref("");
const answer = ref("");
const revisionReason = ref("");
const selectedFiles = ref([]);
const fileInput = ref(null);
const myFileHistory = ref(null);
const submissionFileHistories = ref({});
const fileHistoryLoading = ref(null);
const gradeForms = ref({});
const editing = ref(false);
const saving = ref(false);
const publishing = ref(false);
const submitting = ref(false);
const gradingId = ref(null);
let requestId = 0;

function htmlToPlainText(value) {
  if (typeof value !== "string") return "";
  const withBreaks = value.replace(/<\s*br\s*\/?\s*>/gi, "\n").replace(/<\/\s*(p|div|li|h[1-6]|section|article)\s*>/gi, "\n");
  const parsed = new DOMParser().parseFromString(withBreaks, "text/html");
  parsed.body.querySelectorAll("script,style,iframe,object,svg").forEach((element) => element.remove());
  return (parsed.body.textContent || "").replace(/[\t ]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const stateLabels = { draft: "Draft", published: "Dipublikasikan", closed: "Ditutup" };
const assignmentTypeLabels = { homework: "Pekerjaan rumah", quiz: "Kuis", project: "Proyek", practicum: "Praktik" };
const submissionStateLabels = {
  pending: "Belum dikumpulkan",
  submitted: "Menunggu penilaian",
  late: "Terlambat · menunggu penilaian",
  graded: "Sudah dinilai",
};
const filteredSubmissions = computed(() => submissions.value.filter((item) => {
  if (submissionStatusFilter.value === "all") return true;
  if (submissionStatusFilter.value === "awaiting_grade") return ["submitted", "late"].includes(item.state);
  if (submissionStatusFilter.value === "graded") return item.state === "graded";
  return item.state === "pending";
}));

function formatDateTime(value) {
  if (!value) return "Belum ditentukan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
  }).format(date);
}

function toLocalInput(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

async function loadAssignment() {
  const currentRequest = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  submissionError.value = "";
  actionError.value = "";
  submission.value = null;
  myFileHistory.value = null;
  submissions.value = [];
  submissionsTotal.value = null;
  try {
    const result = await getLearningAssignment(route.params.id);
    if (currentRequest !== requestId) return;
    assignment.value = result;
    materials.value = Array.isArray(result.materials) ? result.materials : [];
    editForm.value = {
      title: result.title,
      due_at: toLocalInput(result.due_at),
      description: result.description || "",
      component_id: result.component_id ?? "",
      assignment_type: result.assignment_type || "",
      max_score: result.max_score ?? "",
      rubric: result.rubric || "",
      min_words: result.min_words ?? "",
      max_words: result.max_words ?? "",
      external_links: Array.isArray(result.external_links) ? result.external_links.map((l) => ({ title: l.title || "", url: l.url || "" })) : [],
    };
    if (!Array.isArray(result.materials)) {
      getAssignmentMaterials(result.id)
        .then((list) => { if (currentRequest === requestId) materials.value = list; })
        .catch(() => {});
    }
    if (isTeacher.value && result.state === "draft") {
      try { assessmentComponents.value = (await getAssessmentComponents(result.subject_id)).data.filter((item) => item.active); componentError.value = ""; }
      catch (cause) { console.error("Katalog komponen penilaian gagal dimuat:", cause); componentError.value = userFacingError(cause, "Komponen penilaian belum dapat dimuat."); }
    }

    if (canMonitorSubmissions.value) {
      try {
        const resultPage = await getAssignmentSubmissions(result.id);
        if (currentRequest !== requestId) return;
        submissions.value = resultPage.data;
        submissionsTotal.value = resultPage.meta.total;
        gradeForms.value = Object.fromEntries(resultPage.data.map((item) => [item.id, {
          score: item.score_is_set ? item.score : "",
          feedback: item.teacher_feedback ?? "",
          reason: "",
        }]));
      } catch (error) {
        if (currentRequest !== requestId) return;
        submissionError.value = userFacingError(error, "Daftar pengumpulan belum dapat dimuat.");
      }
    } else if (["published", "closed"].includes(result.state)) {
      try {
        submission.value = await getMySubmission(result.id);
        if (submission.value.state !== "pending") {
          const history = await getMySubmissionFiles(result.id);
          myFileHistory.value = history;
          answer.value = history.revisions.at(-1)?.content || "";
        }
      } catch (error) {
        if (currentRequest !== requestId) return;
        submissionError.value = userFacingError(error, "Status pengumpulan belum dapat dimuat.");
      }
    }
  } catch (error) {
    if (currentRequest !== requestId) return;
    assignment.value = null;
    errorMessage.value = userFacingError(error, "Detail tugas belum dapat dimuat.");
  } finally {
    if (currentRequest === requestId) loading.value = false;
  }
}

async function saveDraft() {
  actionError.value = ""; saving.value = true;
  try {
    const updates = {
      title: editForm.value.title,
      due_at: new Date(editForm.value.due_at).toISOString(),
      description: editForm.value.description,
      component_id: editForm.value.component_id === "" ? null : Number(editForm.value.component_id),
      ...(editForm.value.assignment_type ? { assignment_type: editForm.value.assignment_type } : {}),
      ...(editForm.value.max_score !== "" ? { max_score: Number(editForm.value.max_score) } : {}),
      rubric: editForm.value.rubric.trim() || null,
      min_words: editForm.value.min_words === "" ? null : Number(editForm.value.min_words),
      max_words: editForm.value.max_words === "" ? null : Number(editForm.value.max_words),
      external_links: editForm.value.external_links.filter((l) => l.url && l.url.trim()),
    };
    assignment.value = await updateLearningAssignment(assignment.value.id, updates);
    editing.value = false;
    toast.success("Draft tugas berhasil diperbarui.");
  } catch (error) {
    actionError.value = "";
    toast.error(userFacingError(error, "Perubahan tugas belum berhasil disimpan."));
  } finally { saving.value = false; }
}

async function publishDraft() {
  actionError.value = ""; publishing.value = true;
  try {
    assignment.value = await publishLearningAssignment(assignment.value.id);
    toast.success("Tugas berhasil dipublikasikan.");
    await loadAssignment();
  } catch (error) {
    actionError.value = "";
    toast.error(userFacingError(error, "Tugas belum berhasil dipublikasikan."));
  } finally { publishing.value = false; }
}

async function sendSubmission() {
  if (submitting.value) return;
  const isRevision = ["submitted", "late"].includes(submission.value?.state);
  if (isRevision && !revisionReason.value.trim()) {
    actionError.value = "Tuliskan alasan revisi terlebih dahulu.";
    return;
  }
  if (!window.confirm(isRevision ? "Kirim revisi tugas ini?" : "Kirim pengumpulan tugas ini?")) return;
  actionError.value = ""; submitting.value = true;
  try {
    if (selectedFiles.value.length) {
      myFileHistory.value = await uploadMySubmissionFiles(assignment.value.id, {
        files: selectedFiles.value,
        content: answer.value,
        reason: isRevision ? revisionReason.value : "",
      });
      submission.value = await getMySubmission(assignment.value.id);
      selectedFiles.value = [];
      if (fileInput.value) fileInput.value.value = "";
    } else if (isRevision) {
      const revised = await reviseMySubmission(submission.value.id, {
        content: answer.value,
        reason: revisionReason.value,
      });
      submission.value = {
        ...submission.value,
        state: revised.state,
        submission_content: answer.value.trim(),
        submission_date: revised.submitted_at,
        revision_number: revised.revision_number,
        score: revised.score,
        teacher_feedback: revised.teacher_feedback,
      };
      revisionReason.value = "";
    } else {
      submission.value = await submitMyWork(assignment.value.id, { content: answer.value });
    }
    if (isRevision) revisionReason.value = "";
    try {
      myFileHistory.value = await getMySubmissionFiles(assignment.value.id);
      answer.value = myFileHistory.value.revisions.at(-1)?.content || answer.value;
    } catch {
      // Abaikan kegagalan muat ulang riwayat file agar tidak menimpa status sukses submit.
    }
    notifications.refreshNotifications({ force: true });
    toast.success(`Pengumpulan berhasil. Status: ${submissionStateLabels[submission.value.state] || "terkirim"}.`);
  } catch (error) {
    actionError.value = "";
    toast.error(userFacingError(error, "Pengumpulan tugas belum berhasil. Silakan coba kembali."));
  } finally { submitting.value = false; }
}

function pickSubmissionFiles(event) {
  const files = [...(event.target.files || [])];
  const invalid = files.find((file) => !isSupportedSubmissionFile(file));
  if (invalid) {
    actionError.value = "Pilih berkas PDF, Word, Excel, PowerPoint, JPG, JPEG, atau PNG yang didukung.";
    event.target.value = "";
    return;
  }
  const mergedFiles = [...selectedFiles.value, ...files];
  if (mergedFiles.length > submissionFileLimits.maxFiles || mergedFiles.some((file) => file.size > submissionFileLimits.maxFileBytes) || mergedFiles.reduce((total, file) => total + file.size, 0) > submissionFileLimits.maxTotalBytes) {
    actionError.value = "Maksimal 5 berkas, 10 MiB per berkas, dan 25 MiB seluruhnya.";
    event.target.value = "";
    return;
  }
  actionError.value = "";
  selectedFiles.value = mergedFiles;
}

function removeSubmissionFile(fileToRemove) {
  selectedFiles.value = selectedFiles.value.filter((file) => file !== fileToRemove);
  if (fileInput.value) fileInput.value.value = "";
}

function clearSubmissionFiles() {
  selectedFiles.value = [];
  if (fileInput.value) fileInput.value.value = "";
}

function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return "Ukuran tidak diketahui";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} KB`;
  return `${(value / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

async function loadSubmissionFiles(item) {
  if (fileHistoryLoading.value === item.id) return;
  fileHistoryLoading.value = item.id;
  try { submissionFileHistories.value = { ...submissionFileHistories.value, [item.id]: await getSubmissionFiles(item.id) }; }
  catch (cause) { toast.error(userFacingError(cause, "Berkas pengumpulan belum dapat dimuat.")); }
  finally { fileHistoryLoading.value = null; }
}

async function downloadFile(submissionId, revisionId, file) {
  try {
    const response = await downloadSubmissionFile(submissionId, revisionId, file);
    const href = URL.createObjectURL(response.data);
    const anchor = document.createElement("a"); anchor.href = href; anchor.download = file.name; anchor.click();
    URL.revokeObjectURL(href);
  } catch (cause) { toast.error(userFacingError(cause, "Berkas belum dapat dibuka.")); }
}

async function deleteDraft() {
  if (saving.value || assignment.value?.state !== "draft") return;
  if (!window.confirm("Hapus draft tugas ini? Draft yang sudah dihapus tidak dapat dipulihkan.")) return;
  saving.value = true;
  try { await deleteLearningAssignment(assignment.value.id); toast.success("Draft tugas berhasil dihapus."); await loadAssignment(); }
  catch (cause) { toast.error(userFacingError(cause, "Draft tugas belum berhasil dihapus.")); }
  finally { saving.value = false; }
}

async function uploadMaterials(event) {
  const files = [...(event.target?.files || [])];
  if (!files.length || !assignment.value) return;
  const invalid = files.find((file) => !isSupportedSubmissionFile(file));
  if (invalid) {
    toast.error("Format berkas materi harus PDF, Word, Excel, PowerPoint, JPG, JPEG, atau PNG.");
    event.target.value = "";
    return;
  }
  materialUploading.value = true;
  try {
    materials.value = await uploadAssignmentMaterials(assignment.value.id, files);
    toast.success("Materi tugas berhasil diunggah.");
  } catch (cause) {
    toast.error(userFacingError(cause, "Materi tugas belum berhasil diunggah."));
  } finally {
    materialUploading.value = false;
    if (event.target) event.target.value = "";
  }
}

async function removeMaterial(file) {
  if (!assignment.value || materialDeletingId.value !== null) return;
  if (!window.confirm(`Hapus materi "${file.name}"?`)) return;
  materialDeletingId.value = file.id;
  try {
    await deleteAssignmentMaterial(assignment.value.id, file.id);
    materials.value = materials.value.filter((item) => item.id !== file.id);
    toast.success("Materi tugas berhasil dihapus.");
  } catch (cause) {
    toast.error(userFacingError(cause, "Materi tugas belum berhasil dihapus."));
  } finally {
    materialDeletingId.value = null;
  }
}

async function downloadMaterial(file) {
  try {
    const response = await downloadAssignmentMaterial(assignment.value.id, file);
    const href = URL.createObjectURL(response.data);
    const anchor = document.createElement("a"); anchor.href = href; anchor.download = file.name; anchor.click();
    URL.revokeObjectURL(href);
  } catch (cause) { toast.error(userFacingError(cause, "Materi belum dapat diunduh.")); }
}

function openPreviewUrl(url) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function addExternalLinkRow() {
  editForm.value.external_links.push({ title: "", url: "" });
}

function removeExternalLinkRow(index) {
  editForm.value.external_links.splice(index, 1);
}

async function saveGrade(item) {
  if (gradingId.value === item.id) return;
  actionError.value = "";
  const isRegrade = item.state === "graded";
  const fields = gradeForms.value[item.id] || {};
  const score = Number(fields.score);
  const maxScore = assignment.value.max_score;
  if (!Number.isFinite(score) || score < 0 || (Number.isFinite(maxScore) && score > maxScore)) {
    actionError.value = !Number.isFinite(maxScore)
      ? "Nilai harus berupa angka nol atau lebih. Batas maksimum akan diperiksa saat disimpan."
      : `Nilai harus berada antara 0 dan ${maxScore}.`;
    return;
  }
  if (isRegrade && !fields.reason?.trim()) {
    actionError.value = "Alasan perubahan nilai wajib diisi saat menilai ulang.";
    return;
  }
  gradingId.value = item.id;
  try {
    const updated = await gradeSubmission(item.id, {
      score,
      feedback: fields.feedback?.trim() || null,
      ...(isRegrade ? { reason: fields.reason.trim() } : {}),
    });
    const index = submissions.value.findIndex((entry) => entry.id === item.id);
    if (index >= 0) submissions.value[index] = {
      ...submissions.value[index],
      ...updated,
    };
    if (gradeForms.value[item.id]) gradeForms.value[item.id].reason = "";
    regradingIds.value = { ...regradingIds.value, [item.id]: false };
    notifications.refreshNotifications({ force: true });
    toast.success(isRegrade ? "Penilaian ulang berhasil disimpan." : "Nilai dan feedback berhasil disimpan.");
  } catch (error) {
    actionError.value = "";
    toast.error(userFacingError(error, "Penilaian belum berhasil disimpan."));
  } finally { gradingId.value = null; }
}

watch(() => route.params.id, loadAssignment, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="assignment-detail-page">
      <div class="assignment-detail-page__back"><RouterLink :to="{ name: 'assignments' }">← Kembali ke daftar tugas</RouterLink></div>
      <header><span class="assignment-detail-page__eyebrow">AKADEMIK</span><h1>Detail Tugas</h1><p>{{ canMonitorSubmissions ? "Informasi tugas dan pengumpulan siswa." : "Informasi dan status tugasmu." }}</p></header>

      <BaseAlert v-if="errorMessage" variant="danger" title="Detail tugas gagal dimuat"><div class="assignment-detail-page__actions"><span>{{ errorMessage }}</span><BaseButton variant="outline" size="sm" @click="loadAssignment">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="assignment-detail-page__loading" aria-label="Memuat detail tugas"><BaseSkeleton variant="rounded" height="170px" :count="2" /></div>
      <template v-else-if="assignment">
        <BaseAlert v-if="actionError" variant="danger" title="Operasi gagal">{{ actionError }}</BaseAlert>
        <BaseCard>
          <template #header><div class="assignment-detail-page__title"><h2>{{ assignment.title }}</h2><span class="assignment-detail-page__state" :class="`assignment-detail-page__state--${assignment.state}`">{{ stateLabels[assignment.state] }}</span></div></template>
          <dl class="assignment-detail-page__metadata">
          <div><dt>Guru</dt><dd>{{ assignment.teacher_name || "Informasi guru belum tersedia" }}</dd></div>
            <div><dt>Kelas</dt><dd>{{ assignment.class_name || classLabel(assignment.class_id) }}</dd></div>
            <div><dt>Mata pelajaran</dt><dd>{{ assignment.subject_name || subjectLabel(assignment.subject_id) }}</dd></div>
            <div><dt>Semester</dt><dd>{{ assignment.semester_id === false ? "Sepanjang tahun" : semesterLabel(assignment.semester_id) }}</dd></div>
            <div v-if="assignment.published_at"><dt>Diberikan pada</dt><dd>{{ formatDateTime(assignment.published_at) }}</dd></div>
            <div><dt>Tenggat</dt><dd>{{ formatDateTime(assignment.due_at) }}</dd></div>
            <div v-if="assignment.assignment_type"><dt>Jenis</dt><dd>{{ assignmentTypeLabels[assignment.assignment_type] || "Tugas pembelajaran" }}</dd></div>
            <div><dt>Komponen penilaian</dt><dd>{{ assignment.component_name || assignment.component_code || (assignment.component_id ? `Komponen #${assignment.component_id}` : "Tidak tertaut ke komponen") }}</dd></div>
            <div><dt>Nilai maksimum</dt><dd>{{ assignment.max_score ?? "—" }}</dd></div>
          </dl>
          <div v-if="readableAssignmentDescription" class="assignment-detail-page__work">{{ readableAssignmentDescription }}</div>
          <BaseAlert v-else variant="info" title="Tidak ada instruksi tambahan">Guru belum menambahkan instruksi pada tugas ini.</BaseAlert>

          <div v-if="assignment.rubric" class="assignment-detail-page__extra-box">
            <strong>Rubrik Penilaian</strong>
            <p class="assignment-detail-page__work">{{ assignment.rubric }}</p>
          </div>

          <div v-if="assignment.min_words || assignment.max_words" class="assignment-detail-page__muted">
            Batas kata jawaban:
            <strong v-if="assignment.min_words">min. {{ assignment.min_words }} kata</strong>
            <span v-if="assignment.min_words && assignment.max_words"> · </span>
            <strong v-if="assignment.max_words">maks. {{ assignment.max_words }} kata</strong>
          </div>

          <div v-if="Array.isArray(assignment.external_links) && assignment.external_links.length" class="assignment-detail-page__extra-box">
            <strong>Tautan Referensi</strong>
            <ul class="assignment-detail-page__link-list">
              <li v-for="(link, idx) in assignment.external_links" :key="`${link.url}-${idx}`">
                <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title || link.url }} ↗</a>
              </li>
            </ul>
          </div>

          <div class="assignment-detail-page__extra-box">
            <div class="assignment-detail-page__actions">
              <strong>Materi &amp; Lampiran Tugas ({{ materials.length }})</strong>
              <template v-if="isTeacher && assignment.state === 'draft'">
                <input
                  ref="materialInput"
                  type="file"
                  multiple
                  style="display:none"
                  :accept="allowedFileAccept"
                  @change="uploadMaterials"
                />
                <BaseButton size="sm" variant="outline" :loading="materialUploading" @click="materialInput?.click()">
                  Unggah Materi
                </BaseButton>
              </template>
            </div>
            <p v-if="materials.length === 0" class="assignment-detail-page__muted">Belum ada berkas materi yang dilampirkan.</p>
            <ul v-else class="assignment-detail-page__material-list">
              <li v-for="file in materials" :key="file.id">
                <span>{{ file.name }} · {{ formatBytes(file.size) }} · {{ file.scan_status === 'clean' ? 'Aman dibuka' : 'Sedang diperiksa' }}</span>
                <div class="assignment-detail-page__actions">
                  <BaseButton
                    v-if="getAssignmentMaterialPreviewUrl(assignment.id, file)"
                    size="sm"
                    variant="outline"
                    @click="openPreviewUrl(getAssignmentMaterialPreviewUrl(assignment.id, file))"
                  >
                    Pratinjau
                  </BaseButton>
                  <BaseButton v-if="file.scan_status === 'clean'" size="sm" variant="outline" @click="downloadMaterial(file)">Unduh</BaseButton>
                  <BaseButton
                    v-if="isTeacher && assignment.state === 'draft'"
                    size="sm"
                    variant="ghost"
                    :loading="materialDeletingId === file.id"
                    @click="removeMaterial(file)"
                  >
                    Hapus
                  </BaseButton>
                </div>
              </li>
            </ul>
          </div>

          <form v-if="isTeacher && assignment.state === 'draft' && editing" class="assignment-detail-page__form" @submit.prevent="saveDraft">
            <label>Judul tugas<input v-model="editForm.title" required /></label>
            <label>Tenggat<input v-model="editForm.due_at" type="datetime-local" required /></label>
            <label>Instruksi<textarea v-model="editForm.description" rows="5" /></label>
            <label>Rubrik penilaian (opsional)<textarea v-model="editForm.rubric" rows="3" /></label>
            <div class="assignment-detail-page__actions">
              <label style="flex:1">Minimal kata<input v-model="editForm.min_words" type="number" min="1" /></label>
              <label style="flex:1">Maksimal kata<input v-model="editForm.max_words" type="number" min="1" /></label>
            </div>
            <div class="assignment-detail-page__extra-box">
              <div class="assignment-detail-page__actions">
                <strong>Tautan eksternal</strong>
                <BaseButton type="button" size="sm" variant="outline" @click="addExternalLinkRow">+ Tambah tautan</BaseButton>
              </div>
              <div v-for="(link, idx) in editForm.external_links" :key="idx" class="assignment-detail-page__actions">
                <input v-model="link.title" placeholder="Judul tautan" style="flex:1" />
                <input v-model="link.url" type="url" placeholder="https://..." style="flex:2" />
                <BaseButton type="button" size="sm" variant="ghost" @click="removeExternalLinkRow(idx)">Hapus</BaseButton>
              </div>
            </div>
            <label>Jenis tugas<select v-model="editForm.assignment_type"><option value="">Tidak diubah</option><option value="homework">Pekerjaan rumah</option><option value="quiz">Kuis</option><option value="project">Proyek</option><option value="practicum">Praktik</option></select></label>
            <label>Komponen penilaian<select v-model="editForm.component_id" :disabled="!!componentError"><option value="">Tanpa komponen khusus</option><option v-for="item in assessmentComponents" :key="item.id" :value="item.id">{{ item.name }} ({{ item.code }})</option></select></label>
            <p v-if="componentError" class="assignment-detail-page__muted">{{ componentError }}</p>
            <label>Nilai maksimum<input v-model="editForm.max_score" type="number" min="0.01" step="any" /></label>
            <div class="assignment-detail-page__actions"><BaseButton type="submit" :loading="saving">Simpan perubahan</BaseButton><BaseButton type="button" variant="ghost" @click="editing = false">Batal</BaseButton></div>
          </form>
          <div v-if="isTeacher && assignment.state === 'draft'" class="assignment-detail-page__actions">
            <BaseButton v-if="!editing" variant="outline" size="sm" @click="editing = true">Ubah draft</BaseButton>
            <BaseButton size="sm" :loading="publishing" @click="publishDraft">Publikasikan tugas</BaseButton>
            <BaseButton size="sm" variant="ghost" :loading="saving" @click="deleteDraft">Hapus draft</BaseButton>
          </div>
        </BaseCard>

        <BaseCard v-if="canMonitorSubmissions">
          <template #header>
            <div class="assignment-detail-page__submission-heading">
              <div>
                <h2>Pengumpulan siswa</h2>
                <p class="assignment-detail-page__muted">
                  {{ submissionsTotal ?? "—" }} pengumpulan
                  <template v-if="isTeacher">
                    · <RouterLink :to="{ name: 'grades' }" class="assignment-detail-page__inline-link">Buka rekap Nilai Akademik →</RouterLink>
                  </template>
                </p>
              </div>
              <label v-if="submissionsTotal" class="assignment-detail-page__filter">Status
                <select v-model="submissionStatusFilter" aria-label="Filter status pengumpulan">
                  <option value="all">Semua status</option>
                  <option value="awaiting_grade">Menunggu penilaian</option>
                  <option value="graded">Sudah dinilai</option>
                  <option value="pending">Belum dikumpulkan</option>
                </select>
              </label>
            </div>
          </template>
          <BaseAlert v-if="submissionError" variant="danger" title="Daftar pengumpulan belum dapat dimuat"><div class="assignment-detail-page__actions"><span>{{ submissionError }}</span><BaseButton variant="outline" size="sm" @click="loadAssignment">Coba lagi</BaseButton></div></BaseAlert>
          <BaseEmptyState v-else-if="submissionsTotal === 0" title="Belum ada pengumpulan" description="Belum ada siswa yang mengumpulkan tugas ini." />
          <div v-else-if="filteredSubmissions.length" class="assignment-detail-page__submission-list">
            <article v-for="item in filteredSubmissions" :key="item.id" class="assignment-detail-page__submission">
              <div class="assignment-detail-page__submission-summary">
                <strong>{{ item.student_name || "Identitas siswa belum tersedia" }} · {{ item.class_name || "Informasi kelas belum tersedia" }}</strong>
                <span>{{ submissionStateLabels[item.state] || "Status tidak tersedia" }} · {{ formatDateTime(item.submitted_at) }}</span>
                <span v-if="item.score_is_set">Nilai: {{ item.score }} / {{ assignment.max_score ?? "—" }}</span>
              </div>
              <BaseButton v-if="item.state !== 'pending'" type="button" size="sm" variant="outline" :loading="fileHistoryLoading === item.id" @click="loadSubmissionFiles(item)">Lihat isi dan berkas</BaseButton>
              <div v-if="submissionFileHistories[item.id]" class="assignment-detail-page__file-history"><article v-for="revision in submissionFileHistories[item.id].revisions" :key="revision.id"><strong>Revisi {{ revision.number }} · {{ formatDateTime(revision.submitted_at) }}</strong><p v-if="revision.content" class="assignment-detail-page__work">{{ revision.content }}</p><p v-if="revision.reason" class="assignment-detail-page__muted">Alasan: {{ revision.reason }}</p><ul v-if="revision.files.length"><li v-for="file in revision.files" :key="file.id"><span>{{ file.name }} · {{ formatBytes(file.size) }} · {{ file.scan_status === 'clean' ? "Aman dibuka" : "Sedang diperiksa" }}</span><div class="assignment-detail-page__actions"><BaseButton v-if="getSubmissionFilePreviewUrl(item.id, revision.id, file)" size="sm" variant="outline" @click="openPreviewUrl(getSubmissionFilePreviewUrl(item.id, revision.id, file))">Pratinjau</BaseButton><BaseButton v-if="file.scan_status === 'clean'" size="sm" variant="outline" @click="downloadFile(item.id, revision.id, file)">Unduh</BaseButton><span v-else>Berkas belum siap dibuka</span></div></li></ul></article></div>
              <form v-if="isTeacher && (['submitted', 'late'].includes(item.state) || (item.state === 'graded' && regradingIds[item.id]))" class="assignment-detail-page__grade-form" @submit.prevent="saveGrade(item)">
                <label>Nilai<span v-if="assignment.max_score !== null"> (maks. {{ assignment.max_score }})</span><input v-model="gradeForms[item.id].score" type="number" min="0" :max="assignment.max_score ?? undefined" step="any" required /><small v-if="assignment.max_score === null">Batas nilai akan diperiksa saat disimpan.</small></label>
                <label>Feedback<textarea v-model="gradeForms[item.id].feedback" rows="2" /></label>
                <label v-if="item.state === 'graded'">Alasan penilaian ulang (wajib)<textarea v-model="gradeForms[item.id].reason" rows="2" required /></label>
                <div class="assignment-detail-page__actions">
                  <BaseButton type="submit" size="sm" :loading="gradingId === item.id">{{ item.state === 'graded' ? 'Simpan penilaian ulang' : 'Simpan penilaian' }}</BaseButton>
                  <BaseButton v-if="item.state === 'graded'" type="button" size="sm" variant="ghost" @click="regradingIds[item.id] = false">Batal</BaseButton>
                </div>
              </form>
              <div v-else-if="item.state === 'graded'" class="assignment-detail-page__grade-result">
                <div class="assignment-detail-page__actions">
                  <strong>{{ item.score_is_set ? `Nilai: ${item.score} / ${assignment.max_score ?? "—"}` : "Nilai belum diisi" }}</strong>
                  <span v-if="item.graded_by_name" class="assignment-detail-page__muted">· Dinilai oleh {{ item.graded_by_name }}</span>
                  <BaseButton v-if="isTeacher" type="button" size="sm" variant="outline" @click="regradingIds[item.id] = true">Ubah nilai (Regrade)</BaseButton>
                </div>
                <p>{{ item.teacher_feedback || "Tidak ada feedback." }}</p>
                <div v-if="Array.isArray(item.grading_history) && item.grading_history.length" class="assignment-detail-page__extra-box">
                  <strong>Riwayat Penilaian</strong>
                  <ul class="assignment-detail-page__material-list">
                    <li v-for="(ev, idx) in item.grading_history" :key="idx">
                      <span>{{ ev.old_score ?? '—' }} → {{ ev.new_score ?? '—' }} · {{ ev.reason || 'Penilaian' }} ({{ formatDateTime(ev.changed_at) }})</span>
                    </li>
                  </ul>
                </div>
              </div>
            </article>
          </div>
          <BaseEmptyState v-else-if="submissionsTotal !== null" title="Tidak ada pengumpulan pada status ini" description="Pilih status lain untuk melihat pengumpulan yang tersedia." />
        </BaseCard>

        <BaseCard v-else-if="['published', 'closed'].includes(assignment.state)">
          <template #header><div><h2>Pengumpulan Saya</h2><p class="assignment-detail-page__muted">Status, nilai, dan feedback untuk tugas ini.</p></div></template>
          <BaseAlert v-if="submissionError" variant="danger" title="Status pengumpulan belum tersedia"><div class="assignment-detail-page__actions"><span>{{ submissionError }}</span><BaseButton variant="outline" size="sm" @click="loadAssignment">Coba lagi</BaseButton></div></BaseAlert>
          <BaseSkeleton v-else-if="!submission" variant="rounded" height="70px" />
          <template v-else>
            <dl class="assignment-detail-page__metadata"><div><dt>Status</dt><dd>{{ submissionStateLabels[submission.state] || "Status belum tersedia" }}</dd></div><div><dt>Waktu pengumpulan</dt><dd>{{ formatDateTime(submission.submitted_at) }}</dd></div><div><dt>Nilai</dt><dd>{{ submission.score_is_set ? `${submission.score} / ${assignment.max_score ?? "—"}` : "Belum dinilai" }}</dd></div><div><dt>Feedback guru</dt><dd>{{ submission.teacher_feedback || "Belum ada feedback" }}</dd></div><div v-if="Number.isSafeInteger(submission.revision_number)"><dt>Jumlah revisi</dt><dd>{{ submission.revision_number }}</dd></div></dl>
            <BaseAlert variant="info" title="Ketentuan berkas">Format yang didukung: PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, JPG/JPEG, dan PNG. Maksimal 5 berkas, 10 MiB per berkas, dan 25 MiB seluruhnya. Berkas hanya dapat dibuka setelah dinyatakan aman.</BaseAlert>
            <div v-if="myFileHistory?.revisions?.length" class="assignment-detail-page__file-history"><article v-for="revision in myFileHistory.revisions" :key="revision.id"><strong>Revisi {{ revision.number }} · {{ formatDateTime(revision.submitted_at) }}</strong><p v-if="revision.content" class="assignment-detail-page__work">{{ revision.content }}</p><p v-if="revision.reason" class="assignment-detail-page__muted">Alasan: {{ revision.reason }}</p><ul v-if="revision.files.length"><li v-for="file in revision.files" :key="file.id"><span>{{ file.name }} · {{ formatBytes(file.size) }} · {{ file.scan_status === 'clean' ? "Aman dibuka" : "Sedang diperiksa" }}</span><div class="assignment-detail-page__actions"><BaseButton v-if="getSubmissionFilePreviewUrl(submission.id, revision.id, file)" size="sm" variant="outline" @click="openPreviewUrl(getSubmissionFilePreviewUrl(submission.id, revision.id, file))">Pratinjau</BaseButton><BaseButton v-if="file.scan_status === 'clean'" size="sm" variant="outline" @click="downloadFile(submission.id, revision.id, file)">Unduh</BaseButton><span v-else>Berkas belum siap dibuka</span></div></li></ul></article></div>
            <form v-if="submission.state !== 'graded'" class="assignment-detail-page__form" @submit.prevent="sendSubmission">
              <label>Keterangan pengumpulan<textarea v-model="answer" rows="7" maxlength="20000" /><small>{{ wordCount }} kata · {{ answer.length }}/20.000 karakter</small></label>
              <label>Berkas pengumpulan<input ref="fileInput" type="file" multiple :accept="allowedFileAccept" @change="pickSubmissionFiles" /></label>
              <ul v-if="selectedFiles.length" class="assignment-detail-page__selected-files"><li v-for="(file, index) in selectedFiles" :key="`${file.name}-${file.size}-${file.lastModified}-${index}`"><span>{{ file.name }} · {{ formatBytes(file.size) }}</span><BaseButton type="button" size="sm" variant="ghost" @click="removeSubmissionFile(file)">Hapus</BaseButton></li></ul>
              <BaseButton v-if="selectedFiles.length" type="button" variant="ghost" size="sm" @click="clearSubmissionFiles">Batalkan semua berkas</BaseButton>
              <label v-if="['submitted', 'late'].includes(submission.state)">Alasan revisi<textarea v-model="revisionReason" rows="3" required /></label>
              <BaseButton type="submit" :loading="submitting" :disabled="submitting || (!answer.trim() && !selectedFiles.length)">{{ submission.state === "pending" ? "Kirim pengumpulan" : "Kirim revisi" }}</BaseButton>
            </form>
            <BaseAlert v-else variant="info" title="Tugas sudah dinilai">Pengumpulan tidak dapat diubah lagi. Hubungi guru jika hasilnya perlu ditinjau.</BaseAlert>
          </template>
        </BaseCard>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.assignment-detail-page{display:flex;flex-direction:column;gap:20px;min-width:0}.assignment-detail-page__back a{color:#315fe8;font-size:12px;font-weight:700;text-decoration:none}.assignment-detail-page header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.assignment-detail-page header p,.assignment-detail-page__muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.assignment-detail-page__eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.assignment-detail-page__loading{display:grid;gap:12px}.assignment-detail-page__title,.assignment-detail-page__actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.assignment-detail-page__title h2{margin:0;color:#1e2d4a;font:700 17px 'Plus Jakarta Sans',sans-serif;overflow-wrap:anywhere}.assignment-detail-page__state{padding:5px 9px;border-radius:999px;background:#f2f4f7;color:#475467;font-size:10px;font-weight:700}.assignment-detail-page__state--published{background:#eff8ff;color:#175cd3}.assignment-detail-page__state--closed{background:#fef3f2;color:#b42318}.assignment-detail-page__metadata{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0}.assignment-detail-page__metadata div{padding:13px;border:1px solid #e9edf4;border-radius:10px}.assignment-detail-page__metadata dt{color:#718096;font-size:11px}.assignment-detail-page__metadata dd{margin:6px 0 0;color:#344054;font-size:12px;font-weight:700;overflow-wrap:anywhere}.assignment-detail-page__form,.assignment-detail-page__grade-form{display:grid;gap:12px;margin-top:16px}.assignment-detail-page__form label,.assignment-detail-page__grade-form label{display:grid;gap:6px;color:#475467;font-size:12px;font-weight:700}.assignment-detail-page__form input,.assignment-detail-page__form textarea,.assignment-detail-page__grade-form input,.assignment-detail-page__grade-form textarea,.assignment-detail-page__filter select{width:100%;padding:9px;border:1px solid #d0d5dd;border-radius:7px;color:#344054;font:inherit}.assignment-detail-page__submission-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%}.assignment-detail-page__filter{display:grid;gap:5px;color:#475467;font-size:11px;font-weight:700}.assignment-detail-page__filter select{min-width:190px}.assignment-detail-page__submission-list{display:grid;gap:12px}.assignment-detail-page__submission{display:grid;gap:12px;padding:14px;border:1px solid #e9edf4;border-radius:9px;color:#344054;font-size:12px}.assignment-detail-page__submission-summary{display:grid;gap:5px}.assignment-detail-page__submission-summary span{color:#697b9a;font-size:11px}.assignment-detail-page__work{margin:0;padding:12px;border-radius:7px;background:#f8fafc;color:#344054;font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}.assignment-detail-page__grade-result p{white-space:pre-wrap}@media(max-width:560px){.assignment-detail-page__metadata{grid-template-columns:1fr}.assignment-detail-page__submission-heading{align-items:flex-start;flex-direction:column}.assignment-detail-page__filter,.assignment-detail-page__filter select{width:100%}}
.assignment-detail-page > header { display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: end; gap: 18px; padding-bottom: 20px; border-bottom: 1px solid #dfe7ed; }
.assignment-detail-page__title h2 { font-size: 21px; letter-spacing: -.025em; }
.assignment-detail-page__metadata { grid-template-columns: repeat(4,minmax(0,1fr)); gap: 10px; }
.assignment-detail-page__metadata div { padding: 15px; border-radius: 11px; background: #fff; }
.assignment-detail-page__work { padding: clamp(18px,2.5vw,27px); border: 1px solid #e1e8ed; border-radius: 14px; background: #fff; box-shadow: 0 2px 10px rgb(26 48 69 / 4%); line-height: 1.75; }
.assignment-detail-page__submission { padding: 18px; border-color: #dfe7ed; border-radius: 12px; }
.assignment-detail-page__extra-box{display:grid;gap:8px;margin-top:12px;padding:14px;border:1px solid #e6ecf3;border-radius:11px;background:#f9fbfd;font-size:12px}
.assignment-detail-page__link-list,.assignment-detail-page__material-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.assignment-detail-page__material-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 10px;border:1px solid #e7edf4;border-radius:8px;background:#fff}
.assignment-detail-page__link-list a{color:#1d4ed8;font-weight:600;text-decoration:none}
.assignment-detail-page__link-list a:hover{text-decoration:underline}
.assignment-detail-page__inline-link{color:#315fe8;font-weight:700;text-decoration:none}
.assignment-detail-page__inline-link:hover{text-decoration:underline}
@media(max-width:760px){.assignment-detail-page > header{grid-template-columns:1fr;align-items:start}.assignment-detail-page__metadata{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.assignment-detail-page__metadata{grid-template-columns:1fr}}
</style>

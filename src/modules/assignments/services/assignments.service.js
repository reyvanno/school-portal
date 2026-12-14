import api, { resolveApiUrl } from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const LEARNING_ASSIGNMENTS_ENDPOINT = "/api/v2/academy/learning-assignments";
const TEACHING_ASSIGNMENTS_ENDPOINT = "/api/v2/academy/teaching-assignments";
const SUBMISSIONS_ENDPOINT = "/api/v2/academy/submissions";
const assignmentStates = new Set(["draft", "published", "closed"]);

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isNullableDateTime(value) {
  return value === null || (typeof value === "string" && !Number.isNaN(Date.parse(value)));
}

function isAssignment(assignment) {
  return Boolean(
    assignment &&
    isPositiveInteger(assignment.id) &&
    isPositiveInteger(assignment.teaching_assignment_id) &&
    isPositiveInteger(assignment.class_id) &&
    isPositiveInteger(assignment.subject_id) &&
    (isPositiveInteger(assignment.semester_id) || assignment.semester_id === false) &&
    typeof assignment.title === "string" &&
    assignmentStates.has(assignment.state) &&
    isNullableDateTime(assignment.due_at) &&
    isNullableDateTime(assignment.published_at)
  );
}

function assertAssignmentListResponse(payload) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error("Format daftar tugas dari server tidak sesuai kontrak API.");
  }

  const validAssignments = payload.data.every(isAssignment);

  if (!validAssignments) {
    throw new Error("Struktur salah satu tugas tidak sesuai kontrak API.");
  }

  return payload;
}

function isSubmission(submission) {
  return Boolean(
    submission && isPositiveInteger(submission.id) &&
    isPositiveInteger(submission.assignment_id) &&
    isPositiveInteger(submission.student_id) &&
    (submission.enrollment_id === null || isPositiveInteger(submission.enrollment_id)) &&
    ["pending", "submitted", "late", "graded"].includes(submission.state) &&
    (submission.submitted_at === null || (typeof submission.submitted_at === "string" && !Number.isNaN(Date.parse(submission.submitted_at)))) &&
    Number.isSafeInteger(submission.revision_number) && submission.revision_number >= 0 &&
    typeof submission.is_late === "boolean" && typeof submission.score_is_set === "boolean" &&
    (submission.score === null || (typeof submission.score === "number" && Number.isFinite(submission.score))) &&
    (submission.normalized_score === null || (typeof submission.normalized_score === "number" && Number.isFinite(submission.normalized_score))) &&
    (submission.teacher_feedback === null || typeof submission.teacher_feedback === "string")
  );
}

function assertSubmission(payload) {
  if (payload?.success !== true || !isSubmission(payload.data)) {
    throw new Error("Format submission dari server tidak sesuai kontrak API.");
  }
  return payload.data;
}

function isIntegratedSubmission(item) { return isSubmission(item); }

async function mutationConfig() {
  const token = await getCsrfToken();
  return {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token },
  };
}

/** Mengambil daftar tugas untuk akun aktif; identitas ditentukan oleh sesi Odoo. */
export async function getLearningAssignments({ page = 1, perPage = 20 } = {}) {
  if (
    !Number.isSafeInteger(page) || page < 1 ||
    !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100
  ) {
    throw new Error("Parameter halaman tugas tidak valid.");
  }

  const response = await api.get(LEARNING_ASSIGNMENTS_ENDPOINT, {
    params: { page, per_page: perPage },
  });

  return assertAssignmentListResponse(response.data);
}

/** Detail tugas sesuai scope yang ditentukan oleh session Odoo aktif. */
export async function getLearningAssignment(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");

  const response = await api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}`);
  const payload = response.data;
  if (payload?.success !== true || !isAssignment(payload.data)) {
    throw new Error("Format detail tugas dari server tidak sesuai kontrak API.");
  }

  return payload.data;
}

export async function getMyTeachingAssignments({ page = 1, perPage = 100 } = {}) {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new Error("Parameter daftar penugasan mengajar tidak valid.");
  }
  const response = await api.get(TEACHING_ASSIGNMENTS_ENDPOINT, { params: { page, per_page: perPage } });
  const payload = response.data;
  const valid = Array.isArray(payload?.data) && payload.data.every((item) =>
    item && isPositiveInteger(item.id) && isPositiveInteger(item.teacher_id) &&
    isPositiveInteger(item.class_id) && isPositiveInteger(item.subject_id) &&
    isPositiveInteger(item.academic_year_id) && (isPositiveInteger(item.semester_id) || item.semester_id === null || item.semester_id === false) &&
    typeof item.active === "boolean" && typeof item.valid_from === "string" && typeof item.valid_to === "string"
  );
  if (payload?.success !== true || !valid || !payload.meta || !Number.isSafeInteger(payload.meta.page) ||
      !Number.isSafeInteger(payload.meta.per_page) || !Number.isSafeInteger(payload.meta.total) ||
      !Number.isSafeInteger(payload.meta.total_pages) || payload.meta.total_pages < 0) {
    throw new Error("Format penugasan mengajar dari server tidak sesuai kontrak API.");
  }
  return payload;
}

export async function getAllMyTeachingAssignments() {
  const first = await getMyTeachingAssignments({ page: 1, perPage: 100 });
  const assignments = [...first.data];
  for (let page = 2; page <= first.meta.total_pages; page += 1) {
    const next = await getMyTeachingAssignments({ page, perPage: 100 });
    assignments.push(...next.data);
  }
  if (assignments.length !== first.meta.total) {
    throw new Error("Daftar penugasan mengajar belum lengkap menurut metadata pagination.");
  }
  return assignments;
}

export async function getAssessmentComponents(subjectId) {
  const id = Number(subjectId);
  if (!isPositiveInteger(id)) throw new Error("Mata pelajaran tidak valid.");
  const response = await api.get("/api/v2/academy/assessment-components", { params: { subject_id: id, page: 1, per_page: 100 } });
  const payload = response.data;
  if (payload?.success !== true || !Array.isArray(payload.data) || !payload.data.every((item) =>
    isPositiveInteger(item.id) && Number(item.subject_id) === id && typeof item.subject_name === "string" &&
    typeof item.name === "string" && typeof item.code === "string" && Number.isSafeInteger(item.sequence) &&
    typeof item.weight_percentage === "number" && Number.isFinite(item.weight_percentage) && typeof item.active === "boolean") ||
    !payload.meta || !Number.isSafeInteger(payload.meta.page) || !Number.isSafeInteger(payload.meta.per_page) || !Number.isSafeInteger(payload.meta.total)) {
    throw new Error("Katalog komponen penilaian tidak sesuai kontrak API.");
  }
  return payload;
}

export async function createLearningAssignment(input) {
  const teachingAssignmentId = Number(input?.teaching_assignment_id);
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  const dueAt = input?.due_at;
  if (!isPositiveInteger(teachingAssignmentId) || !title || !dueAt || Number.isNaN(Date.parse(dueAt))) {
    throw new Error("Penugasan, judul, dan tenggat wajib diisi dengan benar.");
  }
  const body = { teaching_assignment_id: teachingAssignmentId, title, due_at: dueAt };
  if (typeof input.description === "string") body.description = input.description;
  if (input.component_id !== undefined && input.component_id !== "") body.component_id = input.component_id === null ? null : Number(input.component_id);
  if (input.assignment_type) body.assignment_type = input.assignment_type;
  if (input.max_score !== undefined && input.max_score !== "") body.max_score = Number(input.max_score);
  if ((body.component_id !== undefined && body.component_id !== null && !isPositiveInteger(body.component_id)) ||
      (body.assignment_type !== undefined && !["homework", "quiz", "project", "practicum"].includes(body.assignment_type)) ||
      (body.max_score !== undefined && (!Number.isFinite(body.max_score) || body.max_score <= 0))) throw new Error("Komponen, jenis, atau nilai maksimum tidak valid.");
  if (input.semester_id !== undefined && input.semester_id !== "") {
    const semesterId = Number(input.semester_id);
    if (!isPositiveInteger(semesterId)) throw new Error("Pilih semester penilaian yang tersedia.");
    body.semester_id = semesterId;
  }
  const response = await api.post(LEARNING_ASSIGNMENTS_ENDPOINT, body, await mutationConfig());
  if (response.data?.success !== true || !isAssignment(response.data.data)) throw new Error("Format tugas baru tidak sesuai kontrak API.");
  return response.data.data;
}

export async function updateLearningAssignment(assignmentId, input) {
  const id = Number(assignmentId);
  const body = {};
  if (input.title !== undefined) {
    if (typeof input.title !== "string" || !input.title.trim()) throw new Error("Judul tugas wajib diisi.");
    body.title = input.title.trim();
  }
  if (input.due_at !== undefined) {
    if (!input.due_at || Number.isNaN(Date.parse(input.due_at))) throw new Error("Tenggat tidak valid.");
    body.due_at = input.due_at;
  }
  if (input.description !== undefined) {
    if (input.description !== null && typeof input.description !== "string") throw new Error("Instruksi tugas tidak valid.");
    body.description = input.description;
  }
  if (input.max_score !== undefined) {
    const maxScore = Number(input.max_score);
    if (!Number.isFinite(maxScore) || maxScore <= 0) throw new Error("Nilai maksimum harus lebih dari nol.");
    body.max_score = maxScore;
  }
  if (input.component_id !== undefined) {
    const component = input.component_id === null || input.component_id === "" ? null : Number(input.component_id);
    if (component !== null && !isPositiveInteger(component)) throw new Error("Komponen penilaian tidak valid.");
    body.component_id = component;
  }
  if (input.assignment_type !== undefined) {
    if (!["homework", "quiz", "project", "practicum"].includes(input.assignment_type)) throw new Error("Jenis tugas tidak valid.");
    body.assignment_type = input.assignment_type;
  }
  if (input.rubric !== undefined) {
    body.rubric = input.rubric === null ? null : String(input.rubric);
  }
  if (input.min_words !== undefined) {
    body.min_words = input.min_words === null || input.min_words === "" ? null : Number(input.min_words);
  }
  if (input.max_words !== undefined) {
    body.max_words = input.max_words === null || input.max_words === "" ? null : Number(input.max_words);
  }
  if (input.external_links !== undefined) {
    if (!Array.isArray(input.external_links)) throw new Error("Daftar tautan eksternal tidak valid.");
    body.external_links = input.external_links
      .filter((item) => item && typeof item.url === "string" && item.url.trim())
      .map((item) => ({ title: String(item.title || item.url).trim(), url: item.url.trim() }));
  }
  if (!isPositiveInteger(id) || !Object.keys(body).length) throw new Error("Perubahan tugas tidak valid.");
  const response = await api.patch(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}`, body, await mutationConfig());
  if (response.data?.success !== true || !isAssignment(response.data.data)) throw new Error("Format tugas yang diperbarui tidak sesuai kontrak API.");
  return response.data.data;
}

export async function publishLearningAssignment(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const response = await api.post(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/publish`, {}, await mutationConfig());
  if (response.data?.success !== true || !isAssignment(response.data.data)) throw new Error("Format tugas terbit tidak sesuai kontrak API.");
  return response.data.data;
}

export async function getMySubmission(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const response = await api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/my-submission`);
  if (response.data?.success !== true || !isIntegratedSubmission(response.data.data)) throw new Error("Format submission siswa tidak sesuai kontrak API.");
  return response.data.data;
}

export async function submitMyWork(assignmentId, { content, revision_reason: revisionReason } = {}) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id) || typeof content !== "string" || !content.trim()) throw new Error("Jawaban wajib diisi.");
  const body = { content: content.trim() };
  if (content.trim().length > 20000) throw new Error("Jawaban maksimal 20.000 karakter.");
  if (revisionReason !== undefined) body.revision_reason = revisionReason === null ? null : String(revisionReason).trim();
  const response = await api.put(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/my-submission`, body, await mutationConfig());
  if (response.data?.success !== true || !isIntegratedSubmission(response.data.data)) throw new Error("Format hasil pengumpulan tidak sesuai kontrak API.");
  return response.data.data;
}

/** Creates a session-scoped, immutable revision through the Phase 2 contract. */
export async function reviseMySubmission(submissionId, { content, reason } = {}) {
  const id = Number(submissionId);
  const submissionContent = typeof content === "string" ? content.trim() : "";
  const revisionReason = typeof reason === "string" ? reason.trim() : "";
  if (!isPositiveInteger(id) || !submissionContent || !revisionReason) {
    throw new Error("Isi revisi dan alasan perubahan wajib diisi.");
  }
  const response = await api.post(
    `/api/v2/academy/submissions/${id}/revisions`,
    { content: submissionContent, reason: revisionReason },
    await mutationConfig(),
  );
  return assertSubmission(response.data);
}

export async function getAssignmentSubmissions(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const perPage = 100;
  const firstResponse = await api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/submissions`, { params: { page: 1, per_page: perPage } });
  const first = firstResponse.data;
  if (first?.success !== true || !Array.isArray(first.data) || !first.data.every(isIntegratedSubmission) ||
      !first.meta || !Number.isSafeInteger(first.meta.total) || !Number.isSafeInteger(first.meta.per_page)) {
    throw new Error("Format daftar submission dari server tidak sesuai kontrak API.");
  }
  const rows = [...first.data];
  const pages = Math.ceil(first.meta.total / first.meta.per_page);
  for (let page = 2; page <= pages; page += 1) {
    const nextResponse = await api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/submissions`, { params: { page, per_page: first.meta.per_page } });
    const next = nextResponse.data;
    if (next?.success !== true || !Array.isArray(next.data) || !next.data.every(isIntegratedSubmission)) throw new Error("Format halaman submission tidak sesuai kontrak API.");
    rows.push(...next.data);
  }
  if (rows.length !== first.meta.total) throw new Error("Daftar submission belum lengkap menurut metadata pagination.");
  return { data: rows, meta: { ...first.meta } };
}

export async function gradeSubmission(submissionId, { score, feedback = null, reason } = {}) {
  const id = Number(submissionId);
  if (!isPositiveInteger(id) || typeof score !== "number" || !Number.isFinite(score) || score < 0 ||
      !(feedback === null || typeof feedback === "string")) throw new Error("Nilai atau feedback tidak valid.");
  const payload = { score, feedback };
  if (typeof reason === "string" && reason.trim()) {
    payload.reason = reason.trim();
  }
  const response = await api.post(`${SUBMISSIONS_ENDPOINT}/${id}/grade`, payload, await mutationConfig());
  return assertSubmission(response.data);
}

const submissionFileTypes = {
  pdf: ["application/pdf"],
  doc: ["application/msword", "application/x-ole-storage"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"],
  xls: ["application/vnd.ms-excel", "application/x-ole-storage"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/zip"],
  ppt: ["application/vnd.ms-powerpoint", "application/x-ole-storage"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/zip"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
};

export const supportedSubmissionExtensions = Object.keys(submissionFileTypes);
export const submissionFileLimits = Object.freeze({ maxFiles: 5, maxFileBytes: 10 * 1024 * 1024, maxTotalBytes: 25 * 1024 * 1024 });

export function isSupportedSubmissionFile(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const acceptedTypes = submissionFileTypes[extension];
  return Boolean(acceptedTypes && (!file.type || acceptedTypes.includes(file.type)));
}

function assertSubmissionFileHistory(payload) {
  const history = payload?.data;
  if (payload?.success !== true || !history || !isPositiveInteger(history.submission_id) || !Array.isArray(history.revisions) ||
      !history.revisions.every((revision) => isPositiveInteger(revision.id) && Number.isSafeInteger(revision.number) &&
        typeof revision.content === "string" && Array.isArray(revision.files) && revision.files.every((file) =>
          isPositiveInteger(file.id) && typeof file.name === "string" && typeof file.mimetype === "string" &&
          Number.isSafeInteger(file.size) && typeof file.download_url === "string" &&
          (file.scan_status === undefined || ["clean", "unscanned"].includes(file.scan_status))))) {
    throw new Error("Riwayat file pengumpulan tidak sesuai kontrak API.");
  }
  return history;
}

export async function getMySubmissionFiles(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const response = await api.get(`/api/v2/academy/assignments/${id}/my-submission/files`);
  return assertSubmissionFileHistory(response.data);
}

export async function getSubmissionFiles(submissionId) {
  const id = Number(submissionId);
  if (!isPositiveInteger(id)) throw new Error("Pengumpulan tugas tidak dapat dibuka.");
  const response = await api.get(`${SUBMISSIONS_ENDPOINT}/${id}/files`);
  return assertSubmissionFileHistory(response.data);
}

export async function uploadMySubmissionFiles(assignmentId, { files, content = "", reason = "" } = {}) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id) || !Array.isArray(files) || files.length < 1 || !files.every(isSupportedSubmissionFile)) {
    throw new Error("Pilih setidaknya satu berkas pembelajaran dengan format yang didukung.");
  }
  if (content.length > 20000) throw new Error("Keterangan pengumpulan melebihi batas kontrak.");
  if (files.length > submissionFileLimits.maxFiles || files.some((file) => file.size > submissionFileLimits.maxFileBytes) || files.reduce((total, file) => total + file.size, 0) > submissionFileLimits.maxTotalBytes) {
    throw new Error("Batas unggah adalah 5 berkas, maksimal 10 MiB per berkas dan 25 MiB seluruhnya.");
  }
  const token = await getCsrfToken();
  const form = new FormData();
  for (const file of files) form.append("files", file, file.name);
  if (content) form.append("content", content);
  if (reason) form.append("reason", reason);
  form.append("csrf_token", token);
  const response = await api.post(`/api/v2/academy/assignments/${id}/my-submission/files`, form, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token, "Content-Type": undefined },
  });
  return assertSubmissionFileHistory(response.data);
}

export async function downloadSubmissionFile(submissionId, revisionId, attachment) {
  const id = Number(submissionId); const revision = Number(revisionId); const fileId = Number(attachment?.id);
  if (!isPositiveInteger(id) || !isPositiveInteger(revision) || !isPositiveInteger(fileId) || attachment?.scan_status !== "clean") {
    throw new Error("Berkas tidak tersedia untuk diunduh.");
  }
  return api.get(`${SUBMISSIONS_ENDPOINT}/${id}/revisions/${revision}/files/${fileId}`, { responseType: "blob" });
}

export function getSubmissionFilePreviewUrl(submissionId, revisionId, attachment) {
  if (!attachment || attachment.scan_status !== "clean") return "";
  if (typeof attachment.preview_url === "string" && attachment.preview_url) {
    return resolveApiUrl(attachment.preview_url);
  }
  const mime = String(attachment.mimetype || "").toLowerCase();
  const previewable = attachment.preview_supported === true || ["application/pdf", "image/jpeg", "image/png"].includes(mime);
  if (!previewable) return "";
  const id = Number(submissionId); const revision = Number(revisionId); const fileId = Number(attachment.id);
  if (!isPositiveInteger(id) || !isPositiveInteger(revision) || !isPositiveInteger(fileId)) return "";
  return resolveApiUrl(`${SUBMISSIONS_ENDPOINT}/${id}/revisions/${revision}/files/${fileId}/preview`);
}

/** P4 — Materi lampiran tugas guru (list, upload, delete, download, preview). */
export async function getAssignmentMaterials(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const response = await api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/materials`);
  if (response.data?.success !== true || !Array.isArray(response.data.data)) {
    throw new Error("Format daftar materi tugas tidak sesuai kontrak API.");
  }
  return response.data.data;
}

export async function uploadAssignmentMaterials(assignmentId, files) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id) || !Array.isArray(files) || files.length < 1 || !files.every(isSupportedSubmissionFile)) {
    throw new Error("Pilih setidaknya satu berkas materi dengan format yang didukung.");
  }
  const token = await getCsrfToken();
  const form = new FormData();
  for (const file of files) form.append("files", file, file.name);
  form.append("csrf_token", token);
  const response = await api.post(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/materials`, form, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token, "Content-Type": undefined },
  });
  if (response.data?.success !== true || !Array.isArray(response.data.data)) {
    throw new Error("Format hasil unggah materi tugas tidak sesuai kontrak API.");
  }
  return response.data.data;
}

export async function deleteAssignmentMaterial(assignmentId, attachmentId) {
  const id = Number(assignmentId); const fileId = Number(attachmentId);
  if (!isPositiveInteger(id) || !isPositiveInteger(fileId)) throw new Error("Materi tugas tidak valid.");
  const response = await api.delete(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/materials/${fileId}`, await mutationConfig());
  if (response.data?.success !== true) throw new Error("Penghapusan materi tugas gagal.");
  return response.data.data;
}

export async function downloadAssignmentMaterial(assignmentId, attachment) {
  const id = Number(assignmentId); const fileId = Number(attachment?.id);
  if (!isPositiveInteger(id) || !isPositiveInteger(fileId) || attachment?.scan_status !== "clean") {
    throw new Error("Berkas materi tidak tersedia untuk diunduh.");
  }
  return api.get(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/materials/${fileId}`, { responseType: "blob" });
}

export function getAssignmentMaterialPreviewUrl(assignmentId, attachment) {
  if (!attachment || attachment.scan_status !== "clean") return "";
  if (typeof attachment.preview_url === "string" && attachment.preview_url) {
    return resolveApiUrl(attachment.preview_url);
  }
  const mime = String(attachment.mimetype || "").toLowerCase();
  const previewable = attachment.preview_supported === true || ["application/pdf", "image/jpeg", "image/png"].includes(mime);
  if (!previewable) return "";
  const id = Number(assignmentId); const fileId = Number(attachment.id);
  if (!isPositiveInteger(id) || !isPositiveInteger(fileId)) return "";
  return resolveApiUrl(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}/materials/${fileId}/preview`);
}

export async function deleteLearningAssignment(assignmentId) {
  const id = Number(assignmentId);
  if (!isPositiveInteger(id)) throw new Error("Detail tugas tidak dapat dibuka.");
  const response = await api.delete(`${LEARNING_ASSIGNMENTS_ENDPOINT}/${id}`, await mutationConfig());
  if (response.data?.success !== true || typeof response.data.data?.deleted !== "boolean") throw new Error("Respons penghapusan draft tidak sesuai kontrak API.");
  return response.data.data;
}

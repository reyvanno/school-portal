import api from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const GRADEBOOKS_ENDPOINT = "/api/v2/academy/gradebooks";
const REPORT_CARDS_ENDPOINT = "/api/v2/academy/report-cards";
const LEGACY_REPORT_CARDS_ENDPOINT = "/api/v1/academy/report-cards";
const GRADEBOOK_MONITORING_ENDPOINT = "/api/v2/academy/gradebook-monitoring";

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isNullableNumber(value) {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function assertPage(payload, label, validateItem) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error(`Format daftar ${label} dari server tidak sesuai kontrak API.`);
  }

  if (!payload.data.every(validateItem)) {
    throw new Error(`Struktur data ${label} dari server tidak sesuai kontrak API.`);
  }

  return payload;
}

function isGradeComponent(component) {
  return Boolean(
    component &&
    isPositiveInteger(component.component_id) &&
    ["submission", "manual"].includes(component.source_type) &&
    isNullableNumber(component.score) &&
    typeof component.weight === "number" &&
    Number.isFinite(component.weight) &&
    component.weight >= 0 &&
    component.weight <= 100 &&
    isNullableNumber(component.weighted_score) &&
    (component.component_name === undefined || typeof component.component_name === "string") &&
    (component.component_code === undefined || typeof component.component_code === "string") &&
    (component.sequence === undefined || Number.isSafeInteger(component.sequence)) &&
    (component.score_is_set === undefined || typeof component.score_is_set === "boolean") &&
    (component.aggregation === undefined || component.aggregation === null || ["mean", "manual"].includes(component.aggregation)),
  );
}

function isGradebook(gradebook) {
  return Boolean(
    gradebook &&
    isPositiveInteger(gradebook.id) &&
    isPositiveInteger(gradebook.enrollment_id) &&
    isPositiveInteger(gradebook.semester_id) &&
    isPositiveInteger(gradebook.subject_id) &&
    (isPositiveInteger(gradebook.policy_id) || gradebook.policy_id === null) &&
    ["unconfigured", "incomplete", "complete"].includes(gradebook.configuration_status) &&
    ["draft", "submitted", "approved", "locked"].includes(gradebook.state) &&
    typeof gradebook.score_is_complete === "boolean" &&
    isNullableNumber(gradebook.final_score) &&
    Array.isArray(gradebook.components) &&
    gradebook.components.every(isGradeComponent)
  );
}

function isReportLine(line) {
  return Boolean(
    line &&
    isPositiveInteger(line.subject_id) &&
    isNullableNumber(line.final_score) &&
    isNullableNumber(line.passing_score) &&
    (typeof line.predicate === "string" || line.predicate === null)
  );
}

function isReportCard(reportCard) {
  return Boolean(
    reportCard &&
    isPositiveInteger(reportCard.id) &&
    isPositiveInteger(reportCard.enrollment_id) &&
    isPositiveInteger(reportCard.semester_id) &&
    ["draft", "generated", "verified", "published", "locked"].includes(reportCard.state) &&
    Number.isSafeInteger(reportCard.snapshot_version) &&
    reportCard.snapshot_version >= 0 &&
    (typeof reportCard.snapshot_hash === "string" || reportCard.snapshot_hash === null) &&
    (reportCard.published_at === null || (typeof reportCard.published_at === "string" && !Number.isNaN(Date.parse(reportCard.published_at)))) &&
    Array.isArray(reportCard.lines) &&
    reportCard.lines.every(isReportLine)
  );
}

function isTeacherReportCard(reportCard) {
  return Boolean(
    reportCard &&
    isPositiveInteger(reportCard.id) &&
    isPositiveInteger(reportCard.student_id) &&
    isPositiveInteger(reportCard.semester_id) &&
    ["draft", "published"].includes(reportCard.status) &&
    (reportCard.published_at === null || (typeof reportCard.published_at === "string" && !Number.isNaN(Date.parse(reportCard.published_at)))),
  );
}

function validatePagination({ page = 1, perPage = 20 } = {}) {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new Error("Parameter pagination tidak valid.");
  }
  return { page, per_page: perPage };
}

function validateListParams(params = {}, allowedStates) {
  const query = validatePagination(params);
  for (const key of ["academic_year_id", "semester_id", "class_id", "subject_id", "teaching_assignment_id", "student_id"]) {
    if (params[key] === undefined || params[key] === "") continue;
    const value = Number(params[key]);
    if (!isPositiveInteger(value)) throw new Error(`Filter ${key} tidak valid.`);
    query[key] = value;
  }
  if (typeof params.state === "string" && params.state) {
    if (!allowedStates.includes(params.state)) throw new Error("Filter status tidak valid.");
    query.state = params.state;
  }
  if (typeof params.search === "string" && params.search.trim()) query.search = params.search.trim();
  return query;
}

export async function getGradebooks(params = {}) {
  const response = await api.get(GRADEBOOKS_ENDPOINT, { params: validateListParams(params, ["draft", "submitted", "approved", "locked"]) });
  return assertPage(response.data, "gradebook", isGradebook);
}

export async function getGradebook(gradebookId) {
  if (!isPositiveInteger(Number(gradebookId))) throw new Error("Rincian nilai tidak dapat dibuka.");
  const response = await api.get(`${GRADEBOOKS_ENDPOINT}/${Number(gradebookId)}`);
  if (response.data?.success !== true || !isGradebook(response.data.data)) {
    throw new Error("Format detail gradebook dari server tidak sesuai kontrak API.");
  }
  return response.data.data;
}

function isGradebookMonitoringEntry(item) {
  return Boolean(item && isPositiveInteger(item.teaching_assignment_id) && isPositiveInteger(item.teacher_id) &&
    isPositiveInteger(item.student_id) && typeof item.student_name === "string" && isPositiveInteger(item.class_id) &&
    typeof item.class_name === "string" && isPositiveInteger(item.enrollment_id) && isPositiveInteger(item.subject_id) &&
    typeof item.subject_name === "string" && isPositiveInteger(item.semester_id) &&
    (item.gradebook_id === null || isPositiveInteger(item.gradebook_id)) &&
    ["missing", "unconfigured", "incomplete", "complete"].includes(item.configuration_status) &&
    (["draft", "submitted", "approved", "locked"].includes(item.state) || item.state === null) &&
    isNullableNumber(item.final_score));
}

export async function getGradebookMonitoring(params = {}) {
  const query = validatePagination(params);
  const semesterId = Number(params.semester_id);
  if (!isPositiveInteger(semesterId)) throw new Error("Semester wajib dipilih untuk monitoring nilai.");
  query.semester_id = semesterId;
  for (const key of ["academic_year_id", "class_id", "subject_id", "teaching_assignment_id", "student_id"]) {
    if (params[key] !== undefined && params[key] !== "") {
      const value = Number(params[key]);
      if (!isPositiveInteger(value)) throw new Error(`Filter ${key} tidak valid.`);
      query[key] = value;
    }
  }
  if (typeof params.search === "string" && params.search.trim()) query.search = params.search.trim();
  const response = await api.get(GRADEBOOK_MONITORING_ENDPOINT, { params: query });
  return assertPage(response.data, "monitoring gradebook", isGradebookMonitoringEntry);
}

export async function updateGradebookComponent(gradebookId, { component_id: componentId, raw_score: rawScore, reason } = {}) {
  const id = Number(gradebookId);
  const component = Number(componentId);
  if (!isPositiveInteger(id) || !isPositiveInteger(component) || typeof rawScore !== "number" || !Number.isFinite(rawScore) || rawScore < 0 ||
      typeof reason !== "string" || !reason.trim()) {
    throw new Error("Komponen, nilai, dan alasan perubahan wajib diisi dengan benar.");
  }
  const token = await getCsrfToken();
  const response = await api.patch(`${GRADEBOOKS_ENDPOINT}/${id}/components`, {
    component_id: component,
    raw_score: rawScore,
    reason: reason.trim(),
  }, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token },
  });
  if (response.data?.success !== true || !isGradebook(response.data.data)) {
    throw new Error("Format gradebook setelah perubahan tidak sesuai kontrak API.");
  }
  return response.data.data;
}

export async function getReportCards(params = {}) {
  const response = await api.get(REPORT_CARDS_ENDPOINT, { params: validateListParams(params, ["draft", "generated", "verified", "published", "locked"]) });
  return assertPage(response.data, "rapor", isReportCard);
}

export async function getReportCard(reportId) {
  if (!isPositiveInteger(Number(reportId))) throw new Error("Rapor tidak dapat dibuka.");
  const response = await api.get(`${REPORT_CARDS_ENDPOINT}/${Number(reportId)}`);
  if (response.data?.success !== true || !isReportCard(response.data.data)) {
    throw new Error("Format detail rapor dari server tidak sesuai kontrak API.");
  }
  return response.data.data;
}

async function homeroomMutation(url, body) {
  const token = await getCsrfToken();
  const response = url.endsWith("/review")
    ? await api.post(url, body, { params: { csrf_token: token }, headers: { "X-CSRF-Token": token } })
    : await api.patch(url, body, { params: { csrf_token: token }, headers: { "X-CSRF-Token": token } });
  if (response.data?.success !== true || !isReportCard(response.data.data)) {
    throw new Error("Respons perubahan rapor tidak sesuai kontrak API.");
  }
  return response.data.data;
}

export async function updateHomeroomNote(reportId, { note, reason } = {}) {
  const id = Number(reportId);
  if (!isPositiveInteger(id) || typeof note !== "string" || typeof reason !== "string" || !reason.trim()) {
    throw new Error("Catatan dan alasan perubahan wajib diisi dengan benar.");
  }
  return homeroomMutation(`${REPORT_CARDS_ENDPOINT}/${id}/homeroom-note`, { note, reason: reason.trim() });
}

export async function reviewHomeroomReport(reportId, { reason } = {}) {
  const id = Number(reportId);
  if (!isPositiveInteger(id) || typeof reason !== "string" || !reason.trim()) throw new Error("Alasan review wajib diisi.");
  return homeroomMutation(`${REPORT_CARDS_ENDPOINT}/${id}/review`, { reason: reason.trim() });
}

export async function getReportRevisions(reportId, params = {}) {
  const id = Number(reportId);
  if (!isPositiveInteger(id)) throw new Error("Rapor tidak dapat dibuka.");
  const response = await api.get(`${REPORT_CARDS_ENDPOINT}/${id}/revisions`, { params: validatePagination(params) });
  return assertPage(response.data, "snapshot rapor", (item) => isPositiveInteger(item.id) &&
    isPositiveInteger(item.version) && typeof item.sha256 === "string" && typeof item.reason === "string" &&
    isPositiveInteger(item.actor_user_id) && typeof item.published_at === "string" && item.payload && typeof item.payload === "object");
}

export async function getReportRevisionLogs(reportId, params = {}) {
  const id = Number(reportId);
  if (!isPositiveInteger(id)) throw new Error("Rapor tidak dapat dibuka.");
  const response = await api.get(`${REPORT_CARDS_ENDPOINT}/${id}/revision-logs`, { params: validatePagination(params) });
  return assertPage(response.data, "riwayat koreksi rapor", (item) => isPositiveInteger(item.id) &&
    Number.isSafeInteger(item.revision_number) && isPositiveInteger(item.actor_user_id) && typeof item.at === "string" &&
    typeof item.reason === "string" && (item.subject_id === null || isPositiveInteger(item.subject_id)) &&
    (item.subject_name === null || typeof item.subject_name === "string") && Number.isFinite(item.old_score) &&
    Number.isFinite(item.new_score) && (item.old_letter === null || typeof item.old_letter === "string") &&
    (item.new_letter === null || typeof item.new_letter === "string"));
}

/** Read-only report summary scoped to the subject teacher by the V1 API. */
export async function getTeacherReportCards(params = {}) {
  const response = await api.get(LEGACY_REPORT_CARDS_ENDPOINT, { params: validateListParams(params, ["draft", "published"]) });
  return assertPage(response.data, "rapor siswa", isTeacherReportCard);
}

/** V1 summary response only; it does not include subject score lines. */
export async function getTeacherReportCard(reportId) {
  const id = Number(reportId);
  if (!isPositiveInteger(id)) throw new Error("Rapor tidak dapat dibuka.");
  const response = await api.get(`${LEGACY_REPORT_CARDS_ENDPOINT}/${id}`);
  if (response.data?.success !== true || !isTeacherReportCard(response.data.data)) {
    throw new Error("Format ringkasan rapor dari server tidak sesuai kontrak API.");
  }
  return response.data.data;
}

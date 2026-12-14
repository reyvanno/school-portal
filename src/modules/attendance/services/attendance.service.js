import api from "@/api/client";
import { getSemesters } from "@/services/academic-reference.service";
import { getCsrfToken } from "@/services/auth.service";

const MY_ATTENDANCE_ENDPOINT = "/api/v1/academy/attendance/my";
const MY_ATTENDANCE_RECAP_ENDPOINT = "/api/v1/academy/attendance/my/recap";
const TEACHING_ATTENDANCE_SESSIONS_ENDPOINT = "/api/v1/academy/attendance/sessions";
const MY_SCHEDULE_ENDPOINT = "/api/v2/academy/my-schedule";
const attendanceStatuses = new Set(["present", "excused", "sick", "absent"]);

function isInteger(value, minimum = Number.MIN_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= minimum;
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isAttendanceSessionRecord(record, sessionId) {
  return Boolean(
    record &&
    typeof record === "object" &&
    isInteger(record.id, 1) &&
    record.session_id === sessionId &&
    isInteger(record.student_id, 1) &&
    isInteger(record.enrollment_id, 1) &&
    attendanceStatuses.has(record.status) &&
    (record.reason === null || typeof record.reason === "string") &&
    (record.marked_by_id === null || isInteger(record.marked_by_id, 1)),
  );
}

function isTeachingAttendanceSession(session, { includeRecords = false } = {}) {
  return Boolean(
    session &&
    typeof session === "object" &&
    isInteger(session.id, 1) &&
    isInteger(session.slot_id, 1) &&
    isDate(session.date) &&
    isInteger(session.teacher_id, 1) &&
    isInteger(session.original_teacher_id, 1) &&
    (session.exception_id === null || isInteger(session.exception_id, 1)) &&
    (session.opened_by_id === null || isInteger(session.opened_by_id, 1)) &&
    typeof session.is_substitute === "boolean" &&
    isInteger(session.class_id, 1) &&
    isInteger(session.subject_id, 1) &&
    isInteger(session.semester_id, 1) &&
    ["open", "submitted"].includes(session.state) &&
    (!includeRecords || (
      Array.isArray(session.records) &&
      session.records.every((record) => isAttendanceSessionRecord(record, session.id))
    )),
  );
}

function isNullableString(value) {
  return value === undefined || value === null || typeof value === "string";
}

function isNullablePositiveInteger(value) {
  return value === undefined || value === null || isInteger(value, 1);
}

function assertAttendanceListResponse(payload) {
  if (payload?.success !== true || !Array.isArray(payload.data) || !payload.meta ||
      typeof payload.meta !== "object" || !isInteger(payload.meta.page) ||
      !isInteger(payload.meta.per_page) || !isInteger(payload.meta.total)) {
    throw new Error("Format riwayat kehadiran dari server tidak sesuai kontrak.");
  }

  const validRecords = payload.data.every((record) => record && typeof record === "object" &&
    isInteger(record.id) && isInteger(record.session_id) &&
    isInteger(record.student_id) && isInteger(record.enrollment_id) &&
    attendanceStatuses.has(record.status) &&
    (record.reason === null || typeof record.reason === "string") &&
    (record.marked_by_id === null || isInteger(record.marked_by_id)) &&
    (record.date === undefined || record.date === null || isDate(record.date)) &&
    isNullablePositiveInteger(record.slot_id) &&
    isNullablePositiveInteger(record.slot_number) &&
    isNullablePositiveInteger(record.subject_id) &&
    isNullableString(record.subject_name) &&
    isNullablePositiveInteger(record.teacher_id) &&
    isNullableString(record.teacher_name) &&
    isNullablePositiveInteger(record.class_id) &&
    isNullableString(record.class_name) &&
    isNullableString(record.start_time) &&
    isNullableString(record.end_time) &&
    isNullableString(record.status_label) &&
    isNullablePositiveInteger(record.academic_year_id) &&
    isNullableString(record.academic_year_name) &&
    isNullablePositiveInteger(record.semester_id) &&
    isNullableString(record.semester_name) &&
    isNullablePositiveInteger(record.exception_id));

  if (!validRecords) throw new Error("Format data riwayat kehadiran tidak sesuai kontrak.");
  return payload;
}

function assertAttendanceRecapResponse(payload) {
  const recap = payload?.data;
  const counts = ["present", "excused", "sick", "absent", "total_sessions", "unmarked"];
  if (payload?.success !== true || !recap || typeof recap !== "object" ||
      !isInteger(recap.student_id) || !isInteger(recap.semester_id) ||
      !(recap.class_id === null || isInteger(recap.class_id)) ||
      !isDate(recap.date_start) || !isDate(recap.date_end) ||
      !counts.every((field) => isInteger(recap[field], 0))) {
    throw new Error("Format rekap kehadiran dari server tidak sesuai kontrak.");
  }
  return payload;
}

/** Riwayat kehadiran dari sesi siswa yang sedang aktif (mendukung filter P3). */
export async function getMyAttendance({
  date,
  dateFrom,
  dateTo,
  academicYearId,
  semesterId,
  status,
  page = 1,
  perPage = 20,
  signal,
} = {}) {
  const yearId = academicYearId !== undefined && academicYearId !== null && academicYearId !== ""
    ? Number(academicYearId)
    : undefined;
  const semId = semesterId !== undefined && semesterId !== null && semesterId !== ""
    ? Number(semesterId)
    : undefined;

  if (
    !isInteger(page, 1) ||
    !isInteger(perPage, 1) ||
    perPage > 100 ||
    (date !== undefined && date !== "" && !isDate(date)) ||
    (dateFrom !== undefined && dateFrom !== "" && !isDate(dateFrom)) ||
    (dateTo !== undefined && dateTo !== "" && !isDate(dateTo)) ||
    (yearId !== undefined && !isInteger(yearId, 1)) ||
    (semId !== undefined && !isInteger(semId, 1)) ||
    (status !== undefined && status !== "" && !attendanceStatuses.has(status))
  ) {
    throw new Error("Parameter riwayat kehadiran tidak sesuai kontrak.");
  }

  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new Error("Tanggal awal tidak boleh lebih besar daripada tanggal akhir.");
  }

  const params = { page, per_page: perPage };
  if (date) params.date = date;
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  if (yearId !== undefined) params.academic_year_id = yearId;
  if (semId !== undefined) params.semester_id = semId;
  if (status) params.status = status;

  const response = await api.get(MY_ATTENDANCE_ENDPOINT, {
    params,
    ...(signal ? { signal } : {}),
  });
  return assertAttendanceListResponse(response.data);
}

/** Rekap pribadi untuk semester yang dipilih secara sah. */
export async function getMyAttendanceRecap(semesterId) {
  if (!isInteger(semesterId, 1)) throw new Error("Pilih semester yang valid sebelum memuat rekap.");
  const response = await api.get(MY_ATTENDANCE_RECAP_ENDPOINT, { params: { semester_id: semesterId } });
  return assertAttendanceRecapResponse(response.data);
}

/** Sesi absensi dalam assignment guru pada session Odoo aktif. */
export async function getTeachingAttendanceSessions({ date, state, page = 1, perPage = 20 } = {}) {
  if (
    !isInteger(page, 1) ||
    !isInteger(perPage, 1) ||
    perPage > 100 ||
    (date !== undefined && !isDate(date)) ||
    (state !== undefined && !["open", "submitted"].includes(state))
  ) {
    throw new Error("Parameter daftar sesi kehadiran tidak valid.");
  }

  const params = { page, per_page: perPage };
  if (date !== undefined) params.date = date;
  if (state !== undefined) params.state = state;

  const response = await api.get(TEACHING_ATTENDANCE_SESSIONS_ENDPOINT, { params });
  const payload = response.data;
  const validSessions = Array.isArray(payload?.data) &&
    payload.data.every((session) => isTeachingAttendanceSession(session));

  if (
    payload?.success !== true ||
    !validSessions ||
    !payload.meta ||
    !isInteger(payload.meta.page, 1) ||
    !isInteger(payload.meta.per_page, 1) ||
    !isInteger(payload.meta.total, 0)
  ) {
    throw new Error("Format daftar sesi kehadiran dari server tidak sesuai kontrak.");
  }

  return payload;
}

/** Detail sesi serta records-nya pada cakupan penugasan guru di session Odoo aktif. */
export async function getTeachingAttendanceSession(sessionId) {
  if (!isInteger(Number(sessionId), 1)) throw new Error("Detail sesi kehadiran tidak dapat dibuka.");
  const id = Number(sessionId);
  const response = await api.get(`${TEACHING_ATTENDANCE_SESSIONS_ENDPOINT}/${id}`);
  const payload = response.data;

  if (payload?.success !== true || !isTeachingAttendanceSession(payload.data)) {
    throw new Error("Format detail sesi kehadiran dari server tidak sesuai kontrak.");
  }

  const roster = await getTeachingAttendanceRoster(id);
  return { ...payload.data, roster };
}

const ATTENDANCE_ROSTER_ENDPOINT = (sessionId) => `${TEACHING_ATTENDANCE_SESSIONS_ENDPOINT}/${sessionId}/students`;

function isRosterEntry(entry) {
  return Boolean(entry && isInteger(entry.enrollment_id, 1) && isInteger(entry.student_id, 1) &&
    typeof entry.student_name === "string" && isInteger(entry.class_id, 1) && typeof entry.class_name === "string" &&
    (entry.record_id === null || isInteger(entry.record_id, 1)) &&
    (entry.status === null || attendanceStatuses.has(entry.status)));
}

export async function getTeachingAttendanceRoster(sessionId, { page = 1, perPage = 100 } = {}) {
  const id = Number(sessionId);
  if (!isInteger(id, 1) || !isInteger(page, 1) || !isInteger(perPage, 1) || perPage > 100) {
    throw new Error("Parameter daftar siswa sesi tidak valid.");
  }
  const first = await api.get(ATTENDANCE_ROSTER_ENDPOINT(id), { params: { page, per_page: perPage } });
  const payload = first.data;
  if (payload?.success !== true || !Array.isArray(payload.data) || !payload.data.every(isRosterEntry) ||
      !payload.meta || !isInteger(payload.meta.page, 1) || !isInteger(payload.meta.per_page, 1) || !isInteger(payload.meta.total, 0)) {
    throw new Error("Format roster sesi kehadiran dari server tidak sesuai kontrak.");
  }
  const rows = [...payload.data];
  const pages = Math.ceil(payload.meta.total / payload.meta.per_page);
  for (let nextPage = 2; nextPage <= pages; nextPage += 1) {
    const next = await api.get(ATTENDANCE_ROSTER_ENDPOINT(id), { params: { page: nextPage, per_page: payload.meta.per_page } });
    if (next.data?.success !== true || !Array.isArray(next.data.data) || !next.data.data.every(isRosterEntry)) {
      throw new Error("Format halaman roster sesi tidak sesuai kontrak.");
    }
    rows.push(...next.data.data);
  }
  if (rows.length !== payload.meta.total) throw new Error("Roster sesi tidak lengkap menurut metadata pagination.");
  return rows;
}

/** Creates a session only for a teacher-owned schedule occurrence checked again by Odoo. */
export async function createTeachingAttendanceSession({ slot_id: slotId, date } = {}) {
  const slot = Number(slotId);
  if (!isInteger(slot, 1) || !isDate(date)) throw new Error("Pilih slot jadwal dan tanggal yang valid.");
  const token = await getCsrfToken();
  const response = await api.post(TEACHING_ATTENDANCE_SESSIONS_ENDPOINT, { slot_id: slot, date }, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token },
  });
  const payload = response.data;
  if (payload?.success !== true || !isTeachingAttendanceSession(payload.data)) {
    throw new Error("Format sesi kehadiran yang dibuat tidak sesuai kontrak API.");
  }
  return payload.data;
}

/** Load schedule occurrences; id is the slot ID in the source serializer used by session creation. */
export async function getMyTeachingScheduleOccurrences(date) {
  if (!isDate(date)) throw new Error("Tanggal jadwal tidak valid.");
  const response = await api.get(MY_SCHEDULE_ENDPOINT, { params: { scope: "week", date, view: "teaching" } });
  const payload = response.data;
  const valid = Array.isArray(payload?.data) && payload.data.every((item) =>
    item && isInteger(item.id, 1) && isDate(item.date) && isInteger(item.class_id, 1) &&
    isInteger(item.subject_id, 1) && typeof item.class_name === "string" &&
    typeof item.subject_name === "string" && typeof item.start_time === "string" &&
    typeof item.end_time === "string" && ["scheduled", "cancelled", "substitute"].includes(item.occurrence_status)
  );
  if (payload?.success !== true || !valid) throw new Error("Format jadwal pengajar dari server tidak sesuai kontrak API.");
  return payload.data.filter((item) => item.date === date && item.occurrence_status !== "cancelled");
}

/** Updates records returned by the teacher-scoped session detail endpoint. */
export async function updateTeachingAttendanceRecords(sessionId, records) {
  const id = Number(sessionId);
  if (!isInteger(id, 1) || !Array.isArray(records) || records.length === 0) {
    throw new Error("Sesi dan daftar catatan kehadiran wajib tersedia.");
  }
  const normalized = records.map((record) => {
    if (!record || !isInteger(record.student_id, 1) || !attendanceStatuses.has(record.status) ||
        !(record.reason === null || typeof record.reason === "string")) {
      throw new Error("Baris kehadiran tidak sesuai kontrak API.");
    }
    return { student_id: record.student_id, status: record.status, ...(record.reason ? { reason: record.reason } : {}) };
  });
  if (new Set(normalized.map((item) => item.student_id)).size !== normalized.length) {
    throw new Error("Siswa tidak boleh muncul lebih dari satu kali.");
  }
  const token = await getCsrfToken();
  const response = await api.put(`${TEACHING_ATTENDANCE_SESSIONS_ENDPOINT}/${id}/records`, { records: normalized }, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token },
  });
  const payload = response.data;
  if (payload?.success !== true || !Array.isArray(payload.data) ||
      !payload.data.every((record) => isAttendanceSessionRecord(record, id))) {
    throw new Error("Format hasil pembaruan kehadiran tidak sesuai kontrak API.");
  }
  return payload.data;
}

export async function submitTeachingAttendanceSession(sessionId) {
  const id = Number(sessionId);
  if (!isInteger(id, 1)) throw new Error("Detail sesi kehadiran tidak dapat dibuka.");
  const token = await getCsrfToken();
  const response = await api.post(`${TEACHING_ATTENDANCE_SESSIONS_ENDPOINT}/${id}/submit`, {}, {
    params: { csrf_token: token },
    headers: { "X-CSRF-Token": token },
  });
  if (response.data?.success !== true || !isTeachingAttendanceSession(response.data.data)) {
    throw new Error("Format status sesi setelah diserahkan tidak sesuai kontrak API.");
  }
  return response.data.data;
}


/** Daftar semester yang boleh dilihat oleh siswa pada sesi Odoo aktif. */
export async function getStudentSemesters({ page = 1, perPage = 100 } = {}) {
  return getSemesters({ page, perPage });
}

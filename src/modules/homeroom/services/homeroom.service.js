import api from "@/api/client";
import { getSemesters, getAllSemesters } from "@/services/academic-reference.service";
import { mockSppBill, mockSppBills, mockSppSummary } from "../mocks/spp.mock";

const HOMEROOM_ASSIGNMENTS = "/api/v1/academy/homeroom-assignments";
const STUDENTS = "/api/v1/academy/students";
const CLASS_ENROLLMENTS = "/api/v1/academy/class-enrollments";
const ATTENDANCE_RECAP = "/api/v1/academy/attendance/homeroom/recap";
const MY_SCHEDULE = "/api/v2/academy/my-schedule";
// Mode data contoh SPP (sementara). Aktif hanya bila VITE_HOMEROOM_SPP_MOCK=true di .env.local.
export const SPP_MOCK_ENABLED = import.meta.env.VITE_HOMEROOM_SPP_MOCK === "true";

const SPP_HOMEROOM_SUMMARY = "/api/v1/academy/spp/homeroom-summary";
const SPP_HOMEROOM_BILLS = "/api/v1/academy/spp/homeroom-bills";
const SPP_BILLS = "/api/v1/academy/spp/bills";

function positiveInteger(value) {
  return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function validatePage(payload, label) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error(`Format ${label} dari server tidak sesuai kontrak.`);
  }
  return payload;
}

export async function getHomeroomAssignments({ page = 1, perPage = 100 } = {}) {
  const response = await api.get(HOMEROOM_ASSIGNMENTS, {
    params: { page, per_page: perPage },
  });
  const result = validatePage(response.data, "penugasan wali kelas");
  if (!result.data.every((item) =>
    positiveInteger(item.id) && positiveInteger(item.class_id) &&
    positiveInteger(item.teacher_id) && positiveInteger(item.academic_year_id) &&
    (item.active === undefined || typeof item.active === "boolean")
  )) throw new Error("Struktur penugasan wali kelas tidak valid.");
  return result;
}

export async function getAllHomeroomAssignments() {
  const first = await getHomeroomAssignments();
  const pages = Number.isSafeInteger(first.meta.total_pages)
    ? first.meta.total_pages
    : Math.ceil(first.meta.total / first.meta.per_page);
  const assignments = [...first.data];
  for (let page = 2; page <= pages; page += 1) {
    const next = await getHomeroomAssignments({ page });
    assignments.push(...next.data);
  }
  return assignments;
}

async function getAllClassEnrollments(classId, academicYearId) {
  const params = { class_id: Number(classId), academic_year_id: Number(academicYearId), page: 1, per_page: 100 };
  const firstResponse = await api.get(CLASS_ENROLLMENTS, { params });
  const first = validatePage(firstResponse.data, "penempatan siswa");
  if (!first.data.every((row) => positiveInteger(row.id) && positiveInteger(row.student_id) &&
      Number(row.class_id) === Number(classId) && Number(row.academic_year_id) === Number(academicYearId) &&
      ["active", "completed", "cancelled"].includes(row.status))) {
    throw new Error("Struktur penempatan siswa tidak sesuai kontrak.");
  }
  const rows = [...first.data];
  const pages = Number.isSafeInteger(first.meta.total_pages) ? first.meta.total_pages : Math.ceil(first.meta.total / first.meta.per_page);
  for (let page = 2; page <= pages; page += 1) {
    const nextResponse = await api.get(CLASS_ENROLLMENTS, { params: { ...params, page } });
    const next = validatePage(nextResponse.data, "penempatan siswa");
    rows.push(...next.data);
  }
  if (rows.length !== first.meta.total) throw new Error("Daftar penempatan belum lengkap menurut metadata pagination.");
  return rows;
}

export async function getHomeroomStudents({ page = 1, perPage = 20, search = "", classId, academicYearId } = {}) {
  if (classId !== undefined && (!positiveInteger(Number(classId)) || !positiveInteger(Number(academicYearId)))) {
    throw new Error("Filter kelas dan tahun ajaran tidak valid.");
  }
  const response = await api.get(STUDENTS, {
    params: { page, per_page: perPage, ...(search.trim() ? { search: search.trim() } : {}), ...(classId !== undefined ? { class_id: Number(classId), academic_year_id: Number(academicYearId) } : {}) },
  });
  const result = validatePage(response.data, "daftar siswa");
  if (!result.data.every((item) => positiveInteger(item.id) && typeof item.name === "string" && typeof item.status === "string")) {
    throw new Error("Struktur daftar siswa tidak valid.");
  }
  if (classId !== undefined) {
    const enrollments = await getAllClassEnrollments(classId, academicYearId);
    const byStudent = new Map(enrollments.map((row) => [Number(row.student_id), row]));
    result.data = result.data.map((student) => {
      const enrollment = byStudent.get(Number(student.id));
      return { ...student, enrollment_status: enrollment?.status || null, enrollment_id: enrollment?.id || null };
    });
  }
  return result;
}

export async function getHomeroomStudent(studentId) {
  const id = Number(studentId);
  if (!positiveInteger(id)) throw new Error("ID siswa tidak valid.");
  const response = await api.get(`${STUDENTS}/${id}`);
  if (response.data?.success !== true || !response.data.data || Number(response.data.data.id) !== id) {
    throw new Error("Format detail siswa dari server tidak sesuai kontrak.");
  }
  return response.data.data;
}

export { getSemesters };

export async function getAllHomeroomSemesters() {
  return getAllSemesters();
}

export async function getAllHomeroomStudents(filters = {}) {
  const first = await getHomeroomStudents({ ...filters, perPage: 100 });
  const pages = Number.isSafeInteger(first.meta.total_pages) ? first.meta.total_pages : Math.ceil(first.meta.total / first.meta.per_page);
  const students = [...first.data];
  for (let page = 2; page <= pages; page += 1) {
    const next = await getHomeroomStudents({ ...filters, page, perPage: 100 });
    students.push(...next.data);
  }
  return students;
}

export async function getHomeroomAttendanceRecap(classId, semesterId) {
  if (!positiveInteger(classId) || !positiveInteger(semesterId)) {
    throw new Error("Pilih kelas dan semester yang valid.");
  }
  const response = await api.get(ATTENDANCE_RECAP, {
    params: { class_id: Number(classId), semester_id: Number(semesterId) },
  });
  const data = response.data?.data;
  const isRecap = (item) =>
    positiveInteger(item?.student_id) && Number(item?.semester_id) === Number(semesterId) &&
    (item?.class_id == null || Number(item.class_id) === Number(classId)) &&
    ["present", "excused", "sick", "absent", "total_sessions", "unmarked"].every((key) => Number.isSafeInteger(item[key]) && item[key] >= 0);
  if (
    response.data?.success !== true ||
    Number(data?.class_id) !== Number(classId) ||
    Number(data?.semester_id) !== Number(semesterId) ||
    typeof data?.date_start !== "string" || typeof data?.date_end !== "string" ||
    !Array.isArray(data?.students) || !data.students.every(isRecap)
  ) throw new Error("Format rekap absensi kelas tidak sesuai kontrak.");
  return data;
}

export async function getHomeroomSchedule(classId, { scope = "today", date } = {}) {
  if (!positiveInteger(classId) || !["today", "week", "semester"].includes(scope)) {
    throw new Error("Pilihan jadwal kelas tidak valid.");
  }
  const response = await api.get(MY_SCHEDULE, {
    params: { view: "homeroom", class_id: Number(classId), scope, ...(date ? { date } : {}) },
  });
  const isOccurrence = (item) =>
    positiveInteger(item?.id) && Number(item.class_id) === Number(classId) &&
    positiveInteger(item.subject_id) && typeof item.subject_name === "string" &&
    typeof item.class_name === "string" && typeof item.date === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(item.start_time) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(item.end_time) &&
    ["scheduled", "cancelled", "substitute"].includes(item.occurrence_status) &&
    (item.room_name === null || typeof item.room_name === "string");
  if (response.data?.success !== true || !Array.isArray(response.data.data) || !response.data.data.every(isOccurrence)) {
    throw new Error("Format jadwal kelas tidak sesuai kontrak.");
  }
  return response.data.data;
}

const isFiniteNumber = (value) => typeof value === "number" && Number.isFinite(value);

export async function getHomeroomSppSummary(classId) {
  if (!positiveInteger(classId)) throw new Error("Pilih kelas yang valid.");
  if (SPP_MOCK_ENABLED) return mockSppSummary(Number(classId));
  const response = await api.get(SPP_HOMEROOM_SUMMARY, { params: { class_id: Number(classId) } });
  const data = response.data?.data;
  if (
    response.data?.success !== true || Number(data?.class_id) !== Number(classId) ||
    !Number.isSafeInteger(data?.student_count) || !Number.isSafeInteger(data?.bill_count) ||
    !isFiniteNumber(data?.outstanding_amount) || !data?.status_counts || typeof data.status_counts !== "object"
  ) throw new Error("Format ringkasan SPP kelas tidak sesuai kontrak.");
  return data;
}

export async function getHomeroomSppBills(classId, { page = 1, perPage = 20 } = {}) {
  if (!positiveInteger(classId)) throw new Error("Pilih kelas yang valid.");
  if (SPP_MOCK_ENABLED) return mockSppBills(Number(classId), { page, perPage });
  const response = await api.get(SPP_HOMEROOM_BILLS, {
    params: { class_id: Number(classId), page, per_page: perPage },
  });
  const result = validatePage(response.data, "tagihan SPP kelas");
  if (!result.data.every((item) =>
    positiveInteger(item.id) && positiveInteger(item.student_id) &&
    Number.isSafeInteger(item.period_year) && Number.isSafeInteger(item.period_month) &&
    item.period_month >= 1 && item.period_month <= 12 &&
    isFiniteNumber(item.total_amount) && isFiniteNumber(item.paid_amount) && isFiniteNumber(item.balance_amount) &&
    typeof item.due_date === "string" && typeof item.payment_status === "string" && typeof item.overdue === "boolean"
  )) throw new Error("Struktur tagihan SPP kelas tidak valid.");
  return result;
}

export async function getHomeroomSppBill(billId) {
  const id = Number(billId);
  if (!positiveInteger(id)) throw new Error("ID tagihan tidak valid.");
  if (SPP_MOCK_ENABLED) return mockSppBill(id);
  const response = await api.get(`${SPP_BILLS}/${id}`);
  const item = response.data?.data;
  if (
    response.data?.success !== true || !item || Number(item.id) !== id ||
    !positiveInteger(item.student_id) ||
    !Number.isSafeInteger(item.period_year) || !Number.isSafeInteger(item.period_month) ||
    item.period_month < 1 || item.period_month > 12 ||
    !isFiniteNumber(item.total_amount) || !isFiniteNumber(item.paid_amount) || !isFiniteNumber(item.balance_amount) ||
    typeof item.due_date !== "string" || typeof item.payment_status !== "string" || typeof item.overdue !== "boolean"
  ) throw new Error("Format detail tagihan SPP tidak sesuai kontrak.");
  return item;
}
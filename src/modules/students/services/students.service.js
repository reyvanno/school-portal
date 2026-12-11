import api from "@/api/client";

const STUDENTS_ENDPOINT = "/api/v1/academy/students";

/**
 * Mengambil daftar siswa dari Odoo.
 *
 * @param {Object} options
 * @param {number} options.page
 * @param {number} options.perPage
 * @param {string} options.search
 */
export async function getStudents({
  page = 1,
  perPage = 10,
  search = "",
} = {}) {
  const response = await api.get(STUDENTS_ENDPOINT, {
    params: {
      page,
      per_page: perPage,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  return response.data;
}

export async function getStudentDetail(studentId) {
  const id = Number(studentId);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Profil siswa tidak tersedia.");
  const response = await api.get(`${STUDENTS_ENDPOINT}/${id}`);
  const payload = response.data;
  if (payload?.success !== true || payload.data?.id !== id || typeof payload.data?.name !== "string") {
    throw new Error("Format profil siswa dari server tidak sesuai kontrak API.");
  }
  return payload.data;
}


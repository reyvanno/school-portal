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


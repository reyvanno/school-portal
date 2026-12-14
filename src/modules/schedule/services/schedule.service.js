import api from "@/api/client";

const MY_SCHEDULE_ENDPOINT = "/api/v2/academy/my-schedule";
const ANNUAL_PAGE_SIZE = 100;

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value >= 1 && value <= 2147483647;
}

/**
 * Mengambil jadwal pribadi dari session pengguna yang sedang aktif.
 * Identitas siswa/guru diturunkan penuh oleh backend dari session Odoo.
 *
 * @param {Object} params
 * @param {"today"|"week"|"semester"|"year"} [params.scope]
 * @param {string} [params.date]
 * @param {number|string} [params.academic_year_id]
 * @param {number} [params.page]
 * @param {number} [params.per_page]
 * @param {"teaching"|"homeroom"} [params.view]
 * @param {number|string} [params.class_id]
 * @param {Object} [options]
 * @param {AbortSignal} [options.signal]
 */
export async function getMySchedule(params = {}, options = {}) {
  const { scope, date, academic_year_id, page, per_page, view, class_id } = params ?? {};
  const queryParams = Object.fromEntries(
    Object.entries({ scope, date, academic_year_id, page, per_page, view, class_id }).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );

  const response = await api.get(MY_SCHEDULE_ENDPOINT, {
    params: queryParams,
    ...(options?.signal ? { signal: options.signal } : {}),
  });

  return response.data;
}

/**
 * Mengambil seluruh proyeksi jadwal pribadi untuk satu tahun ajaran penuh
 * menggunakan pagination resmi (scope=year, per_page=100).
 */
export async function getMyAnnualSchedule(academicYearId, { view, class_id, signal } = {}) {
  const yearId = Number(academicYearId);
  if (!isPositiveInteger(yearId)) {
    throw new Error("Pilih tahun ajaran yang valid.");
  }

  const collected = [];
  let lastMeta = null;

  for (let page = 1; ; page += 1) {
    const payload = await getMySchedule(
      {
        academic_year_id: yearId,
        scope: "year",
        page,
        per_page: ANNUAL_PAGE_SIZE,
        ...(view ? { view } : {}),
        ...(class_id ? { class_id } : {}),
      },
      { signal },
    );

    if (payload?.success !== true || !Array.isArray(payload.data) || !payload.meta) {
      throw new Error(payload?.error?.message || "Format jadwal tahunan dari server tidak sesuai kontrak API.");
    }

    collected.push(...payload.data);
    lastMeta = payload.meta;

    const totalPages = Number.isSafeInteger(payload.meta.total_pages)
      ? payload.meta.total_pages
      : Math.ceil((payload.meta.total || 0) / (payload.meta.per_page || ANNUAL_PAGE_SIZE));

    if (totalPages <= 0 || page >= totalPages) {
      break;
    }
  }

  return {
    data: collected,
    meta: lastMeta || {
      total: collected.length,
      total_pages: collected.length > 0 ? 1 : 0,
      scope: "year",
      academic_year_id: yearId,
    },
  };
}

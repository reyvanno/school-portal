import api from "@/api/client";

const MY_SCHEDULE_ENDPOINT = "/api/v2/academy/my-schedule";

/**
 * Mengambil jadwal pribadi dari session pengguna yang sedang aktif.
 *
 * @param {Object} params
 * @param {"today"|"week"|"semester"} [params.scope]
 * @param {string} [params.date]
 * @param {"teaching"|"homeroom"} [params.view]
 * @param {number|string} [params.class_id]
 */
export async function getMySchedule(params = {}) {
  const { scope, date, view, class_id } = params ?? {};
  const queryParams = Object.fromEntries(
    Object.entries({ scope, date, view, class_id }).filter(
      ([, value]) => value !== undefined,
    ),
  );

  const response = await api.get(MY_SCHEDULE_ENDPOINT, {
    params: queryParams,
  });

  return response.data;
}

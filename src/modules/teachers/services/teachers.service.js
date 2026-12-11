import api from "@/api/client";

const TEACHERS_ENDPOINT = "/api/v1/academy/teachers";

export async function getTeachers({ page = 1, perPage = 20, search = "" } = {}) {
  const response = await api.get(TEACHERS_ENDPOINT, {
    params: {
      page,
      per_page: perPage,
      ...(search.trim() ? { search: search.trim() } : {}),
    },
  });

  return response.data;
}

export async function getTeacherDetail(teacherId) {
  const id = Number(teacherId);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Profil guru tidak tersedia.");
  const response = await api.get(`${TEACHERS_ENDPOINT}/${id}`);
  const payload = response.data;
  if (payload?.success !== true || payload.data?.id !== id || typeof payload.data?.name !== "string") {
    throw new Error("Format profil guru dari server tidak sesuai kontrak API.");
  }
  return payload.data;
}


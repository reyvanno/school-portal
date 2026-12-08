import api from "@/api/client";

const SEMESTERS_ENDPOINT = "/api/v1/academy/semesters";

function validateSemesterPage(payload) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error("Format daftar semester dari server tidak sesuai kontrak API.");
  }

  if (!payload.data.every((item) =>
    Number.isSafeInteger(item?.id) && item.id > 0 &&
    Number.isSafeInteger(item?.academic_year_id) && item.academic_year_id > 0 &&
    ["odd", "even"].includes(item.name)
  )) {
    throw new Error("Struktur daftar semester dari server tidak sesuai kontrak API.");
  }
  return payload;
}

export async function getSemesters({ page = 1, perPage = 100 } = {}) {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new Error("Parameter pagination semester tidak valid.");
  }
  const response = await api.get(SEMESTERS_ENDPOINT, { params: { page, per_page: perPage } });
  return validateSemesterPage(response.data);
}

export async function getAllSemesters() {
  const first = await getSemesters();
  const pages = Number.isSafeInteger(first.meta.total_pages)
    ? first.meta.total_pages
    : Math.ceil(first.meta.total / first.meta.per_page);
  const semesters = [...first.data];
  for (let page = 2; page <= pages; page += 1) {
    const next = await getSemesters({ page });
    semesters.push(...next.data);
  }
  if (semesters.length !== first.meta.total) {
    throw new Error("Daftar semester belum lengkap menurut metadata pagination.");
  }
  return semesters;
}

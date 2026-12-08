import api from "@/api/client";

const MY_SCHEDULE_ENDPOINT = "/api/v2/academy/my-schedule";

function getJakartaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Mengambil jadwal hari ini berdasarkan identitas pada sesi Odoo aktif. */
export async function getDashboardSchedule() {
  const response = await api.get(MY_SCHEDULE_ENDPOINT, {
    params: { scope: "today", date: getJakartaDate() },
  });

  const payload = response.data;
  if (payload?.success !== true || !Array.isArray(payload.data)) {
    throw new Error(
      payload?.error?.message || "Format ringkasan jadwal dari server tidak sesuai.",
    );
  }

  return payload.data;
}

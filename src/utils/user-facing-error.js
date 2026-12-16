const messagesByStatus = {
  401: "Sesi Anda telah berakhir. Silakan masuk kembali.",
  403: "Anda tidak memiliki izin untuk melihat informasi ini.",
  404: "Informasi yang diminta belum tersedia.",
  409: "Informasi berubah dan tindakan ini tidak dapat dilanjutkan. Muat ulang halaman lalu coba lagi.",
  413: "Ukuran berkas melebihi batas yang diizinkan.",
  422: "Informasi belum memenuhi ketentuan. Periksa kembali isian Anda.",
};

const statusesWithBackendMessage = new Set([400, 409, 422]);

function extractSafeBackendMessage(error) {
  const data = error?.response?.data;
  const raw = typeof data?.error?.message === "string"
    ? data.error.message
    : typeof data?.message === "string"
      ? data.message
      : "";
  const message = raw.trim();
  if (!message || message.length > 240) return "";
  if (/<[a-z][\s\S]*>/i.test(message) || /traceback\s*\(most recent call last\)/i.test(message)) {
    return "";
  }
  return message;
}

export function userFacingError(error, fallback = "Terjadi kendala saat memuat informasi. Silakan coba kembali.") {
  const status = Number(error?.response?.status);
  if (statusesWithBackendMessage.has(status)) {
    const backendMessage = extractSafeBackendMessage(error);
    if (backendMessage) return backendMessage;
  }
  if (messagesByStatus[status]) return messagesByStatus[status];
  if (status >= 500) return "Layanan sedang mengalami kendala. Silakan coba kembali beberapa saat lagi.";
  return fallback;
}

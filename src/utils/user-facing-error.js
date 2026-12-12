const messagesByStatus = {
  401: "Sesi Anda telah berakhir. Silakan masuk kembali.",
  403: "Anda tidak memiliki izin untuk melihat informasi ini.",
  404: "Informasi yang diminta belum tersedia.",
  409: "Informasi berubah dan tindakan ini tidak dapat dilanjutkan. Muat ulang halaman lalu coba lagi.",
  413: "Ukuran berkas melebihi batas yang diizinkan.",
  422: "Informasi belum memenuhi ketentuan. Periksa kembali isian Anda.",
};

export function userFacingError(error, fallback = "Terjadi kendala saat memuat informasi. Silakan coba kembali.") {
  const status = Number(error?.response?.status);
  if (messagesByStatus[status]) return messagesByStatus[status];
  if (status >= 500) return "Layanan sedang mengalami kendala. Silakan coba kembali beberapa saat lagi.";
  return fallback;
}

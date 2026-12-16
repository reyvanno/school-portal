export const KOPERASI_STATUS_META = {
  waiting_payment: {
    label: "Menunggu Pembayaran",
    variant: "warning",
  },
  ready_pickup: {
    label: "Siap Diambil",
    variant: "primary",
  },
  partial_pickup: {
    label: "Diambil Sebagian",
    variant: "info",
  },
  picked_up: {
    label: "Sudah Diambil",
    variant: "success",
  },
  cancelled: {
    label: "Dibatalkan",
    variant: "danger",
  },
  draft: {
    label: "Draft",
    variant: "secondary",
  },
};

export const KOPERASI_STATUS_OPTIONS = [
  { value: "all", label: "Semua Status" },
  { value: "waiting_payment", label: "Menunggu Pembayaran" },
  { value: "ready_pickup", label: "Siap Diambil" },
  { value: "partial_pickup", label: "Diambil Sebagian" },
  { value: "picked_up", label: "Sudah Diambil" },
  { value: "cancelled", label: "Dibatalkan" },
];

export const PAYMENT_METHOD_OPTIONS = [
  {
    value: "cash",
    label: "Tunai di Loket Koperasi",
    description: "Pesanan tercatat Menunggu Pembayaran. Bayar tunai langsung di loket Koperasi saat pengambilan barang.",
  },
  {
    value: "transfer",
    label: "QRIS Koperasi (Scan QRIS)",
    description: "Scan QRIS Koperasi sesuai total tagihan, unduh Invoice PDF, lalu tunjukkan bukti bayar QRIS saat ambil barang di loket.",
  },
];

export const PAYMENT_METHOD_LABELS = {
  cash: "Tunai di Loket",
  transfer: "QRIS",
};

export const PAYMENT_STATE_META = {
  paid: { label: "Lunas", variant: "success" },
  in_payment: { label: "Dalam Proses Pembayaran", variant: "success" },
  partial: { label: "Dibayar Sebagian", variant: "info" },
  not_paid: { label: "Belum Dibayar", variant: "warning" },
  reversed: { label: "Dibalik", variant: "danger" },
  invoicing_legacy: { label: "Lunas (Legacy)", variant: "secondary" },
  blocked: { label: "Diblokir", variant: "danger" },
};

export function getKoperasiStatusMeta(status) {
  return KOPERASI_STATUS_META[status] || { label: status || "Tidak diketahui", variant: "secondary" };
}

export function getPaymentStateMeta(paymentState) {
  return PAYMENT_STATE_META[paymentState] || { label: paymentState || "Belum dibayar", variant: "secondary" };
}

export function getPaymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method || "—";
}

export function formatCurrency(value, currency = "IDR") {
  const numeric = typeof value === "number" && Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currency || "IDR",
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(numeric)}`;
  }
}

export function formatQuantity(value) {
  const numeric = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return Number.isInteger(numeric)
    ? String(numeric)
    : numeric.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

export function formatDateTime(value) {
  if (!value || typeof value !== "string") return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function formatDate(value) {
  if (!value || typeof value !== "string") return "—";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00+07:00` : value;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function resolveProductImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || "/odoo-api").replace(/\/+$/, "");
  const normalizedPath = imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;
  return `${baseUrl}${normalizedPath}`;
}

const QRIS_ORDERS_STORAGE_KEY = "school_portal_koperasi_qris_orders";

export function markOrderAsQrisSelected(orderId) {
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id <= 0) return;
  try {
    const raw = window.localStorage.getItem(QRIS_ORDERS_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    const list = Array.isArray(parsed) ? parsed.filter((v) => Number.isSafeInteger(v)) : [];
    if (!list.includes(id)) {
      list.push(id);
      window.localStorage.setItem(QRIS_ORDERS_STORAGE_KEY, JSON.stringify(list.slice(-100)));
    }
  } catch {
    // Abaikan bila localStorage tidak tersedia.
  }
}

export function isOrderMarkedAsQris(orderId) {
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id <= 0) return false;
  try {
    const raw = window.localStorage.getItem(QRIS_ORDERS_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) && parsed.includes(id);
  } catch {
    return false;
  }
}

export function extractApiErrorMessage(error, fallback = "Terjadi kesalahan saat memproses permintaan.") {
  if (!error) return fallback;
  const data = error.response?.data;
  if (data && typeof data === "object" && !(data instanceof Blob)) {
    const message = data?.error?.message || data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  if (error.response?.status === 403) {
    return "Akses ditolak. Layanan koperasi hanya tersedia untuk siswa aktif terdaftar.";
  }
  if (error.response?.status === 404) {
    return "Data koperasi tidak ditemukan.";
  }
  if (typeof error.message === "string" && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

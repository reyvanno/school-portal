export const LOAN_STATUS_META = {
  requested: { label: "Menunggu Persetujuan", variant: "warning" },
  approved: { label: "Disetujui (Siap Ambil)", variant: "info" },
  borrowed: { label: "Sedang Dipinjam", variant: "primary" },
  returned: { label: "Dikembalikan", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" },
  cancelled: { label: "Dibatalkan", variant: "secondary" },
};

export const FINE_STATUS_META = {
  none: { label: "Tidak Ada", variant: "secondary" },
  unpaid: { label: "Belum Lunas", variant: "danger" },
  partial: { label: "Bayar Sebagian", variant: "warning" },
  paid: { label: "Lunas", variant: "success" },
};

export const RESERVATION_STATE_META = {
  pending: { label: "Menunggu Antrean", variant: "warning" },
  approved: { label: "Siap Diambil", variant: "info" },
  fulfilled: { label: "Dikonversi ke Pinjaman", variant: "success" },
  expired: { label: "Kedaluwarsa", variant: "secondary" },
  cancelled: { label: "Dibatalkan", variant: "secondary" },
};

export const INVOICE_STATE_META = {
  draft: { label: "Draf", variant: "secondary" },
  open: { label: "Belum Dibayar", variant: "danger" },
  partial: { label: "Dibayar Sebagian", variant: "warning" },
  paid: { label: "Lunas", variant: "success" },
  cancelled: { label: "Dibatalkan", variant: "secondary" },
};

export const NOTIFICATION_TYPE_META = {
  due_h3: { label: "Pengingat H-3", variant: "info" },
  due_h1: { label: "Pengingat H-1", variant: "warning" },
  overdue: { label: "Terlambat", variant: "danger" },
  reservation_ready: { label: "Reservasi Siap Ambil", variant: "success" },
};

export const PAYMENT_METHOD_LABELS = {
  cash: "Tunai",
  transfer: "Transfer Bank",
  qris: "QRIS",
  other: "Lainnya",
};

export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatRemainingDays(remainingDays, isOverdue, status) {
  if (status !== "borrowed") return null;
  if (remainingDays === null || remainingDays === undefined) return null;
  if (isOverdue || remainingDays < 0) {
    return {
      text: `Terlambat ${Math.abs(remainingDays)} hari`,
      variant: "danger",
    };
  }
  if (remainingDays === 0) {
    return { text: "Jatuh tempo hari ini", variant: "warning" };
  }
  if (remainingDays <= 3) {
    return { text: `Sisa ${remainingDays} hari`, variant: "warning" };
  }
  return { text: `Sisa ${remainingDays} hari`, variant: "success" };
}

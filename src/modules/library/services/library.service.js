import api from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const BASE = "/api/v1/library";

function extractErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function assertEnvelope(payload, label) {
  if (payload?.success !== true || payload.data === undefined) {
    throw new Error(
      payload?.error?.message || `Format ${label} dari server tidak sesuai kontrak.`,
    );
  }
  return payload;
}

function assertPageResponse(payload, label) {
  assertEnvelope(payload, label);
  if (
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error(`Format halaman ${label} dari server tidak sesuai kontrak.`);
  }
  return payload;
}

async function csrfHeaders(extraHeaders = {}) {
  const token = await getCsrfToken();
  return {
    ...extraHeaders,
    "X-CSRF-Token": token,
  };
}

// ============================================================================
// 1. BORROWER SELF-SERVICE API (AKTIF DI WEB VUE)
// ============================================================================

export async function getLibraryPolicy() {
  const response = await api.get(`${BASE}/policy`);
  return assertEnvelope(response.data, "kebijakan perpustakaan").data;
}

export async function getLibraryCategories({ page = 1, perPage = 100, search = "" } = {}) {
  const params = { page, per_page: perPage };
  if (search.trim()) params.search = search.trim();
  const response = await api.get(`${BASE}/categories`, { params });
  return assertPageResponse(response.data, "kategori buku");
}

export async function getLibraryBooks({
  page = 1,
  perPage = 20,
  search = "",
  categoryId = null,
  availableOnly = false,
} = {}) {
  const params = { page, per_page: perPage };
  if (search.trim()) params.search = search.trim();
  if (Number.isSafeInteger(categoryId) && categoryId > 0) params.category_id = categoryId;
  if (availableOnly) params.available_only = true;

  const response = await api.get(`${BASE}/books`, { params });
  return assertPageResponse(response.data, "katalog buku");
}

export async function getLibraryBookDetail(bookId) {
  const response = await api.get(`${BASE}/books/${bookId}`);
  return assertEnvelope(response.data, "detail buku").data;
}

export async function createLibraryLoan({ bookIds = [], note = "" } = {}) {
  const uniqueIds = [...new Set(bookIds)].filter((id) => Number.isSafeInteger(id) && id > 0);
  if (!uniqueIds.length) {
    throw new Error("Pilih minimal 1 buku sebelum mengirim pengajuan pinjaman.");
  }
  const body = { items: uniqueIds.map((book_id) => ({ book_id })) };
  if (note.trim()) body.note = note.trim();

  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans`, body, { headers });
  return assertEnvelope(response.data, "pengajuan pinjaman").data;
}

export async function getMyLibraryLoans({ page = 1, perPage = 20, status = "" } = {}) {
  const params = { page, per_page: perPage };
  if (status) params.status = status;
  const response = await api.get(`${BASE}/my-loans`, { params });
  return assertPageResponse(response.data, "pinjaman saya");
}

export async function getLibraryLoanDetail(loanId) {
  const response = await api.get(`${BASE}/loans/${loanId}`);
  return assertEnvelope(response.data, "detail pinjaman").data;
}

export async function cancelLibraryLoan(loanId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans/${loanId}/cancel`, {}, { headers });
  return assertEnvelope(response.data, "pembatalan pinjaman").data;
}

export async function requestLoanExtension(loanId, { reason = "", requestedDays = null } = {}) {
  const cleanReason = reason.trim();
  if (!cleanReason) {
    throw new Error("Alasan perpanjangan wajib diisi.");
  }
  const body = { reason: cleanReason };
  if (Number.isSafeInteger(requestedDays) && requestedDays > 0) {
    body.requested_days = requestedDays;
  }
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans/${loanId}/extensions`, body, { headers });
  return assertEnvelope(response.data, "permohonan perpanjangan").data;
}

export async function getMyLibraryReservations({ page = 1, perPage = 20, state = "" } = {}) {
  const params = { page, per_page: perPage };
  if (state) params.state = state;
  const response = await api.get(`${BASE}/my-reservations`, { params });
  return assertPageResponse(response.data, "reservasi saya");
}

export async function createLibraryReservation({ bookId, note = "" } = {}) {
  if (!Number.isSafeInteger(bookId) || bookId < 1) {
    throw new Error("Buku yang dipilih untuk reservasi tidak valid.");
  }
  const body = { book_id: bookId };
  if (note.trim()) body.note = note.trim();
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/reservations`, body, { headers });
  return assertEnvelope(response.data, "pembuatan reservasi").data;
}

export async function cancelLibraryReservation(reservationId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/reservations/${reservationId}/cancel`, {}, { headers });
  return assertEnvelope(response.data, "pembatalan reservasi").data;
}

export async function getMyFineInvoices({ page = 1, perPage = 20, state = "" } = {}) {
  const params = { page, per_page: perPage };
  if (state) params.state = state;
  const response = await api.get(`${BASE}/fines/my-invoices`, { params });
  return assertPageResponse(response.data, "tagihan denda saya");
}

export async function getFineInvoiceDetail(invoiceId) {
  const response = await api.get(`${BASE}/fines/invoices/${invoiceId}`);
  return assertEnvelope(response.data, "detail tagihan denda").data;
}

export async function getMyLibraryNotifications({
  page = 1,
  perPage = 20,
  unreadOnly = false,
} = {}) {
  const params = { page, per_page: perPage };
  if (unreadOnly) params.unread_only = true;
  const response = await api.get(`${BASE}/my-notifications`, { params });
  return assertPageResponse(response.data, "notifikasi perpustakaan");
}

export async function markLibraryNotificationRead(notificationId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/notifications/${notificationId}/read`, {}, { headers });
  return assertEnvelope(response.data, "status baca notifikasi").data;
}

/**
 * Mengunduh dokumen PDF A5 (Bukti Peminjaman / Tagihan Denda / Kuitansi)
 * menggunakan shared Axios client dengan session cookie.
 */
export async function downloadLibraryPdf(pdfPath, fallbackFilename = "dokumen-perpustakaan.pdf") {
  const response = await api.get(pdfPath, {
    responseType: "blob",
    headers: { Accept: "application/pdf" },
  });

  const contentType = response.headers?.["content-type"] || response.data?.type || "";
  if (!contentType.includes("application/pdf")) {
    let serverMessage = "Dokumen PDF belum tersedia atau gagal dibuat oleh server.";
    try {
      const text = await response.data.text();
      const parsed = JSON.parse(text);
      if (parsed?.error?.message) serverMessage = parsed.error.message;
    } catch {
      // Abaikan kegagalan parse JSON
    }
    throw new Error(serverMessage);
  }

  let filename = fallbackFilename;
  const disposition = response.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
  if (match?.[1]) {
    filename = decodeURIComponent(match[1].replace(/"/g, "").trim());
  }

  const blob = new Blob([response.data], { type: "application/pdf" });
  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
}

// ============================================================================
// 2. PREPARED STAFF API FUNCTIONS (SIAGA UNTUK KOMPONEN DORMANT components/staff)
//    Tidak dipanggil di UI Web Browser saat ini (operasional petugas via Odoo UI).
// ============================================================================

export async function getLibraryStaffLoans({ page = 1, perPage = 20, search = "", status = "", fineStatus = "", borrowerType = "" } = {}) {
  const params = { page, per_page: perPage };
  if (search.trim()) params.search = search.trim();
  if (status) params.status = status;
  if (fineStatus) params.fine_status = fineStatus;
  if (borrowerType) params.borrower_type = borrowerType;
  const response = await api.get(`${BASE}/loans`, { params });
  return assertPageResponse(response.data, "daftar transaksi petugas");
}

export async function approveLibraryLoan(loanId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans/${loanId}/approve`, {}, { headers });
  return assertEnvelope(response.data, "persetujuan pinjaman").data;
}

export async function rejectLibraryLoan(loanId, reason) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans/${loanId}/reject`, { reason }, { headers });
  return assertEnvelope(response.data, "penolakan pinjaman").data;
}

export async function checkoutLibraryLoan(loanId, items) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/loans/${loanId}/checkout`, { items }, { headers });
  return assertEnvelope(response.data, "checkout pinjaman").data;
}

export async function returnLibraryLoanItems(loanId, { copyIds, note = "" }) {
  const headers = await csrfHeaders();
  const response = await api.post(
    `${BASE}/loans/${loanId}/returns`,
    { copy_ids: copyIds, ...(note.trim() ? { note: note.trim() } : {}) },
    { headers },
  );
  return assertEnvelope(response.data, "pengembalian buku").data;
}

export async function getLibraryExtensions({ page = 1, perPage = 20, state = "" } = {}) {
  const params = { page, per_page: perPage, ...(state ? { state } : {}) };
  const response = await api.get(`${BASE}/extensions`, { params });
  return assertPageResponse(response.data, "permohonan perpanjangan");
}

export async function approveLibraryExtension(extensionId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/extensions/${extensionId}/approve`, {}, { headers });
  return assertEnvelope(response.data, "persetujuan perpanjangan").data;
}

export async function rejectLibraryExtension(extensionId, reason) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/extensions/${extensionId}/reject`, { reason }, { headers });
  return assertEnvelope(response.data, "penolakan perpanjangan").data;
}

export async function getLibraryReservations({ page = 1, perPage = 20, state = "", bookId = null } = {}) {
  const params = { page, per_page: perPage };
  if (state) params.state = state;
  if (Number.isSafeInteger(bookId) && bookId > 0) params.book_id = bookId;
  const response = await api.get(`${BASE}/reservations`, { params });
  return assertPageResponse(response.data, "daftar reservasi petugas");
}

export async function approveLibraryReservation(reservationId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/reservations/${reservationId}/approve`, {}, { headers });
  return assertEnvelope(response.data, "persetujuan reservasi").data;
}

export async function fulfillLibraryReservation(reservationId) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/reservations/${reservationId}/fulfill`, {}, { headers });
  return assertEnvelope(response.data, "konversi reservasi").data;
}

export async function getBookCopies(bookId, { page = 1, perPage = 50, state = "" } = {}) {
  const params = { page, per_page: perPage, ...(state ? { state } : {}) };
  const response = await api.get(`${BASE}/books/${bookId}/copies`, { params });
  return assertPageResponse(response.data, "daftar eksemplar fisik");
}

export async function getLibraryIncidents({ page = 1, perPage = 20, incidentType = "" } = {}) {
  const params = { page, per_page: perPage, ...(incidentType ? { incident_type: incidentType } : {}) };
  const response = await api.get(`${BASE}/incidents`, { params });
  return assertPageResponse(response.data, "insiden kerusakan/kehilangan");
}

export async function createLibraryIncident(payload) {
  const headers = await csrfHeaders();
  const response = await api.post(`${BASE}/incidents`, payload, { headers });
  return assertEnvelope(response.data, "pencatatan insiden").data;
}

export async function getStaffFineInvoices({ page = 1, perPage = 20, state = "" } = {}) {
  const params = { page, per_page: perPage, ...(state ? { state } : {}) };
  const response = await api.get(`${BASE}/fines/invoices`, { params });
  return assertPageResponse(response.data, "daftar tagihan denda");
}

export async function recordFinePayment(invoiceId, { amount, paymentMethod = "cash", reference = "", note = "", idempotencyKey = "" }) {
  const headers = await csrfHeaders(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {});
  const response = await api.post(
    `${BASE}/fines/invoices/${invoiceId}/payments`,
    { amount, payment_method: paymentMethod, reference: reference || undefined, note: note || undefined },
    { headers },
  );
  return assertEnvelope(response.data, "pembayaran denda").data;
}

export async function updateLibraryPolicy(payload) {
  const headers = await csrfHeaders();
  const response = await api.patch(`${BASE}/policy`, payload, { headers });
  return assertEnvelope(response.data, "pembaruan kebijakan").data;
}

export async function getLibrarySummary({ dateFrom = "", dateTo = "" } = {}) {
  const params = {};
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;
  const response = await api.get(`${BASE}/reports/summary`, { params });
  return assertEnvelope(response.data, "ringkasan laporan perpustakaan").data;
}

export { extractErrorMessage };

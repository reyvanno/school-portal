import api from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const BOOKS_ENDPOINT = "/api/v1/library/books";
const MY_LOANS_ENDPOINT = "/api/v1/library/my-loans";
const STAFF_LOANS_ENDPOINT = "/api/v1/library/loans";
const STAFF_SUMMARY_ENDPOINT = "/api/v1/library/reports/summary";

function assertPageResponse(payload, label) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total)
  ) {
    throw new Error(`Format ${label} dari server tidak sesuai kontrak.`);
  }

  return payload;
}

function assertLoanRecords(payload, label) {
  const result = assertPageResponse(payload, label);
  if (!result.data.every((loan) =>
    loan &&
    Number.isSafeInteger(loan.id) &&
    (loan.borrower_user_id === null || Number.isSafeInteger(loan.borrower_user_id)) &&
    typeof loan.status === "string" &&
    Array.isArray(loan.items)
  )) {
    throw new Error(`Data ${label} tidak sesuai schema API.`);
  }
  return result;
}

export async function getLibraryBooks({ page = 1, perPage = 20, search = "" } = {}) {
  const response = await api.get(BOOKS_ENDPOINT, {
    params: { page, per_page: perPage, ...(search.trim() ? { search: search.trim() } : {}) },
  });
  const payload = assertPageResponse(response.data, "katalog buku");
  if (!payload.data.every((book) => book && Number.isSafeInteger(book.id) && typeof book.title === "string" && Number.isSafeInteger(book.total_copies) && Number.isSafeInteger(book.available_copies))) {
    throw new Error("Data katalog buku tidak sesuai schema API.");
  }
  return payload;
}

export async function getMyLibraryLoans({ page = 1, perPage = 20 } = {}) {
  const response = await api.get(MY_LOANS_ENDPOINT, {
    params: { page, per_page: perPage },
  });
  return assertLoanRecords(response.data, "riwayat pinjaman");
}

/** Daftar seluruh transaksi peminjaman untuk petugas Library. */
export async function getLibraryStaffLoans({
  page = 1,
  perPage = 20,
  search = "",
  status,
  fineStatus,
} = {}) {
  const params = { page, per_page: perPage };
  if (search.trim()) params.search = search.trim();
  if (status) params.status = status;
  if (fineStatus) params.fine_status = fineStatus;

  const response = await api.get(STAFF_LOANS_ENDPOINT, { params });
  return assertLoanRecords(response.data, "daftar transaksi petugas");
}

/** Ringkasan transaksi dan denda untuk petugas Library. */
export async function getLibrarySummary() {
  const response = await api.get(STAFF_SUMMARY_ENDPOINT);
  const summary = response.data?.data;
  const details = summary?.details;

  const countFields = [
    "requested_count",
    "approved_count",
    "borrowed_count",
    "returned_count",
    "overdue_count",
  ];
  const moneyFields = ["paid_fines", "unpaid_fines"];
  const validOptionalFields = details &&
    countFields.every((key) => details[key] === undefined || Number.isSafeInteger(details[key])) &&
    moneyFields.every((key) => details[key] === undefined || typeof details[key] === "number");

  if (
    response.data?.success !== true ||
    !summary ||
    !Number.isSafeInteger(summary.transaction_count) ||
    typeof summary.revenue !== "number" ||
    !validOptionalFields
  ) {
    throw new Error("Format ringkasan perpustakaan dari server tidak sesuai kontrak.");
  }

  return summary;
}

export async function requestLibraryLoan(bookId) {
  if (!Number.isSafeInteger(bookId) || bookId < 1) {
    throw new Error("Buku yang dipilih tidak valid.");
  }
  const token = await getCsrfToken();
  const response = await api.post(
    "/api/v1/library/loans",
    { items: [{ book_id: bookId }] },
    { headers: { "X-CSRF-Token": token } },
  );
  if (response.data?.success !== true || !response.data.data || !Number.isSafeInteger(response.data.data.id)) {
    throw new Error(response.data?.error?.message || "Respons pengajuan pinjaman tidak sesuai kontrak.");
  }
  return response.data.data;
}

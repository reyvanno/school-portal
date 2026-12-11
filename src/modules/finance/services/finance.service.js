import api from "@/api/client";

const FEES_ENDPOINT = "/api/v1/academy/fees";

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isBillSummary(item) {
  return Boolean(
    item &&
      positiveInteger(item.id) &&
      positiveInteger(item.student_id) &&
      positiveInteger(item.enrollment_id) &&
      Number.isSafeInteger(item.period_year) &&
      Number.isSafeInteger(item.period_month) &&
      item.period_month >= 1 && item.period_month <= 12 &&
      ["draft", "open", "cancelled"].includes(item.state) &&
      ["unpaid", "partial", "paid", "cancelled"].includes(item.payment_status) &&
      ["required_amount", "optional_amount", "total_amount", "paid_amount", "balance_amount", "required_balance", "arrears_amount"].every((key) => finiteNumber(item[key])),
  );
}

function assertBillPage(payload) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total) ||
    !payload.data.every(isBillSummary)
  ) {
    throw new Error("Format daftar tagihan dari server tidak sesuai kontrak API.");
  }
  return payload;
}

function validatePage({ page = 1, perPage = 20 } = {}) {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100) {
    throw new Error("Parameter halaman tagihan tidak valid.");
  }
  return { page, per_page: perPage };
}

export async function getMyFeeBills(params = {}) {
  const response = await api.get(`${FEES_ENDPOINT}/bills`, { params: validatePage(params) });
  return assertBillPage(response.data);
}

export async function getMyFeeBill(billId) {
  const id = Number(billId);
  if (!positiveInteger(id)) throw new Error("Detail tagihan tidak dapat dibuka.");
  const response = await api.get(`${FEES_ENDPOINT}/bills/${id}`);
  const bill = response.data?.data;
  if (
    response.data?.success !== true ||
    !isBillSummary(bill) ||
    !Array.isArray(bill.lines) ||
    !Array.isArray(bill.payments)
  ) {
    throw new Error("Format detail tagihan dari server tidak sesuai kontrak API.");
  }
  return bill;
}

export async function getMyFeeReceipt(receiptId) {
  const id = Number(receiptId);
  if (!positiveInteger(id)) throw new Error("Kuitansi tidak dapat dibuka.");
  const response = await api.get(`${FEES_ENDPOINT}/receipts/${id}`);
  const receipt = response.data?.data;
  if (
    response.data?.success !== true ||
    !receipt ||
    !positiveInteger(receipt.id) ||
    typeof receipt.number !== "string" ||
    typeof receipt.issued_at !== "string" ||
    !receipt.payment ||
    !positiveInteger(receipt.payment.id) ||
    !finiteNumber(receipt.payment.amount)
  ) {
    throw new Error("Format kuitansi dari server tidak sesuai kontrak API.");
  }
  return receipt;
}


function isFeePayment(payment) {
  return Boolean(
    payment &&
      positiveInteger(payment.id) &&
      positiveInteger(payment.bill_id) &&
      finiteNumber(payment.amount) &&
      typeof payment.payment_date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(payment.payment_date) &&
      ["cash", "bank_transfer"].includes(payment.method) &&
      typeof payment.reference === "string" &&
      ["posted", "reversed"].includes(payment.state) &&
      (payment.receipt_id === null || positiveInteger(payment.receipt_id)) &&
      Array.isArray(payment.allocations) &&
      (payment.recorded_by_id === null || positiveInteger(payment.recorded_by_id)) &&
      (payment.reversal_reason === null || typeof payment.reversal_reason === "string") &&
      (payment.reversed_at === null || typeof payment.reversed_at === "string") &&
      (payment.reversed_by_id === null || positiveInteger(payment.reversed_by_id)),
  );
}

function assertPaymentPage(payload) {
  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.meta ||
    !Number.isSafeInteger(payload.meta.page) ||
    !Number.isSafeInteger(payload.meta.per_page) ||
    !Number.isSafeInteger(payload.meta.total) ||
    !payload.data.every(isFeePayment)
  ) {
    throw new Error("Format riwayat pembayaran dari server tidak sesuai kontrak API.");
  }
  return payload;
}

/** Riwayat pembayaran milik siswa berdasarkan session Odoo aktif. */
export async function getMyFeePayments(params = {}) {
  const { page, per_page } = validatePage(params);
  const response = await api.get(`${FEES_ENDPOINT}/payments`, {
    params: { page, per_page },
  });
  return assertPaymentPage(response.data);
}

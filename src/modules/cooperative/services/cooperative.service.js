import api from "@/api/client";
import { getCsrfToken } from "@/services/auth.service";

const KOPERASI_ENDPOINT = "/api/v1/koperasi";

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function generateIdempotencyKey(prefix = "kop") {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}-${randomPart}`.slice(0, 128);
}

function validatePageParams({ page = 1, per_page = 20 } = {}) {
  const safePage = Number(page);
  const safePerPage = Number(per_page);
  if (
    !Number.isSafeInteger(safePage) ||
    safePage < 1 ||
    !Number.isSafeInteger(safePerPage) ||
    safePerPage < 1 ||
    safePerPage > 100
  ) {
    throw new Error("Parameter halaman tidak valid.");
  }
  return { page: safePage, per_page: safePerPage };
}

function isCatalogItem(item) {
  return Boolean(
    item &&
      isPositiveInteger(item.id) &&
      isPositiveInteger(item.template_id) &&
      typeof item.name === "string" &&
      isFiniteNumber(item.price) &&
      typeof item.currency === "string" &&
      typeof item.is_storable === "boolean" &&
      isFiniteNumber(item.free_qty) &&
      typeof item.in_stock === "boolean" &&
      typeof item.is_preorder_item === "boolean" &&
      typeof item.requires_custom_name === "boolean",
  );
}

function isInvoiceSummary(invoice) {
  if (invoice === null || invoice === undefined) return true;
  return Boolean(
    typeof invoice === "object" &&
      isPositiveInteger(invoice.id) &&
      typeof invoice.name === "string" &&
      typeof invoice.state === "string" &&
      typeof invoice.payment_state === "string" &&
      isFiniteNumber(invoice.amount_total),
  );
}

function isOrderSummary(order) {
  return Boolean(
    order &&
      isPositiveInteger(order.id) &&
      typeof order.name === "string" &&
      typeof order.koperasi_status === "string" &&
      typeof order.payment_method_choice === "string" &&
      isFiniteNumber(order.amount_total) &&
      typeof order.currency === "string" &&
      Number.isSafeInteger(order.item_count) &&
      isInvoiceSummary(order.invoice),
  );
}

function isOrderDetail(order) {
  return Boolean(
    isOrderSummary(order) &&
      order.student &&
      typeof order.student === "object" &&
      (typeof order.counter_instruction === "string" || order.counter_instruction === null) &&
      (typeof order.pickup_notice === "string" || order.pickup_notice === null) &&
      Array.isArray(order.lines) &&
      order.lines.every(
        (line) =>
          line &&
          isPositiveInteger(line.id) &&
          isPositiveInteger(line.product_id) &&
          typeof line.product_name === "string" &&
          isFiniteNumber(line.qty) &&
          isFiniteNumber(line.qty_delivered) &&
          isFiniteNumber(line.qty_remaining) &&
          isFiniteNumber(line.price_unit) &&
          isFiniteNumber(line.price_subtotal),
      ),
  );
}

function assertMeta(meta) {
  return Boolean(
    meta &&
      Number.isSafeInteger(meta.page) &&
      Number.isSafeInteger(meta.per_page) &&
      Number.isSafeInteger(meta.total) &&
      Number.isSafeInteger(meta.total_pages),
  );
}

export async function getCatalog({ category = "", search = "", page = 1, per_page = 20 } = {}) {
  const pagination = validatePageParams({ page, per_page });
  const params = { ...pagination };

  if (typeof category === "string" && category.trim() && category.trim() !== "all") {
    params.category = category.trim();
  }
  if (typeof search === "string" && search.trim()) {
    params.search = search.trim();
  }

  const response = await api.get(`${KOPERASI_ENDPOINT}/catalog`, { params });
  const payload = response.data;

  if (
    payload?.success !== true ||
    !payload.data ||
    !payload.data.student ||
    !Array.isArray(payload.data.categories) ||
    !Array.isArray(payload.data.items) ||
    !payload.data.items.every(isCatalogItem) ||
    !assertMeta(payload.meta)
  ) {
    throw new Error("Format katalog koperasi dari server tidak sesuai kontrak API.");
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}

export async function createOrder({ payment_method_choice = "cash", items = [] } = {}) {
  if (!["cash", "transfer"].includes(payment_method_choice)) {
    throw new Error("Metode pembayaran harus Tunai atau QRIS.");
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Keranjang pesanan masih kosong.");
  }

  const sanitizedItems = items.map((item) => {
    const productId = Number(item?.product_id);
    const qty = Number(item?.qty);
    if (!isPositiveInteger(productId) || !isFiniteNumber(qty) || qty <= 0) {
      throw new Error("Terdapat item pesanan dengan produk atau jumlah tidak valid.");
    }
    const entry = {
      product_id: productId,
      qty,
    };
    if (typeof item?.custom_name_text === "string" && item.custom_name_text.trim()) {
      entry.custom_name_text = item.custom_name_text.trim();
    }
    return entry;
  });

  const token = await getCsrfToken();
  const idempotencyKey = generateIdempotencyKey("kop-order");
  const response = await api.post(
    `${KOPERASI_ENDPOINT}/orders`,
    {
      payment_method_choice,
      items: sanitizedItems,
    },
    {
      params: { csrf_token: token },
      headers: {
        "X-CSRF-Token": token,
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  const payload = response.data;
  if (payload?.success !== true || !isOrderDetail(payload.data)) {
    throw new Error("Format respons pembuatan pesanan tidak sesuai kontrak API.");
  }

  return payload.data;
}

export async function getOrders({ status = "", search = "", page = 1, per_page = 20 } = {}) {
  const pagination = validatePageParams({ page, per_page });
  const params = { ...pagination };

  if (typeof status === "string" && status.trim() && status.trim() !== "all") {
    params.status = status.trim();
  }
  if (typeof search === "string" && search.trim()) {
    params.search = search.trim();
  }

  const response = await api.get(`${KOPERASI_ENDPOINT}/orders`, { params });
  const payload = response.data;

  if (
    payload?.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.data.every(isOrderSummary) ||
    !assertMeta(payload.meta)
  ) {
    throw new Error("Format daftar pesanan koperasi dari server tidak sesuai kontrak API.");
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}

export async function getOrderDetail(orderId) {
  const id = Number(orderId);
  if (!isPositiveInteger(id)) {
    throw new Error("ID pesanan koperasi tidak valid.");
  }

  const response = await api.get(`${KOPERASI_ENDPOINT}/orders/${id}`);
  const payload = response.data;

  if (payload?.success !== true || !isOrderDetail(payload.data)) {
    throw new Error("Format detail pesanan koperasi dari server tidak sesuai kontrak API.");
  }

  return payload.data;
}

async function parseErrorBlob(blob, fallbackMessage) {
  if (!(blob instanceof Blob)) return fallbackMessage;
  try {
    const text = await blob.text();
    const parsed = JSON.parse(text);
    const message = parsed?.error?.message || parsed?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  } catch {
    // Non-JSON error blob; fall back to caller message.
  }
  return fallbackMessage;
}

function extractFilenameFromDisposition(disposition, fallbackName) {
  if (typeof disposition !== "string") return fallbackName;
  const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1].trim().replace(/['"]/g, ""));
    } catch {
      return fallbackName;
    }
  }
  const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].trim();
  }
  return fallbackName;
}

export async function downloadOrderInvoicePdf(orderId, fallbackFilename = "") {
  const id = Number(orderId);
  if (!isPositiveInteger(id)) {
    throw new Error("ID pesanan tidak valid untuk mengunduh invoice.");
  }

  const safeFallback = fallbackFilename
    ? `Invoice_${String(fallbackFilename).replace(/[^\w.-]+/g, "_")}.pdf`
    : `Invoice_Koperasi_${id}.pdf`;

  let response;
  try {
    response = await api.get(`${KOPERASI_ENDPOINT}/orders/${id}/invoice/pdf`, {
      responseType: "blob",
      headers: {
        Accept: "application/pdf, application/json",
      },
    });
  } catch (error) {
    const blob = error.response?.data;
    if (blob instanceof Blob) {
      const msg = await parseErrorBlob(
        blob,
        error.response?.status === 404
          ? "Invoice PDF belum tersedia atau tidak ditemukan."
          : "Gagal mengunduh invoice PDF.",
      );
      throw new Error(msg);
    }
    throw error;
  }

  const contentType = String(response.headers?.["content-type"] || "").toLowerCase();
  const blob = response.data;

  if (!(blob instanceof Blob) || !contentType.includes("application/pdf")) {
    const msg = await parseErrorBlob(blob, "Respons server bukan dokumen PDF yang valid.");
    throw new Error(msg);
  }

  const filename = extractFilenameFromDisposition(
    response.headers?.["content-disposition"],
    safeFallback,
  );

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return { filename };
}

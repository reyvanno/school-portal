<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBreadcrumb from "@/components/common/BaseBreadcrumb.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import qrisKoperasiImg from "@/assets/qris-koperasi.jpeg";
import CooperativeOrderLinesTable from "../components/CooperativeOrderLinesTable.vue";
import CooperativeStatusBadge from "../components/CooperativeStatusBadge.vue";
import { downloadOrderInvoicePdf, getOrderDetail } from "../services/cooperative.service";
import {
  extractApiErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatQuantity,
  getPaymentMethodLabel,
  isOrderMarkedAsQris,
  markOrderAsQrisSelected,
} from "../utils/cooperative.formatters";

const route = useRoute();

const order = ref(null);
const loading = ref(true);
const errorMessage = ref("");
const downloadingPdf = ref(false);
const pdfError = ref("");
const qrisModalOpen = ref(false);

let requestId = 0;

const justCreated = computed(() => route.query.created === "1");

const breadcrumbs = computed(() => [
  { label: "Koperasi", to: { name: "cooperative-catalog" } },
  { label: "Pesanan Saya", to: { name: "cooperative-orders" } },
  { label: order.value?.name || "Detail Pesanan" },
]);

const pickupAlertVariant = computed(() => {
  const status = order.value?.koperasi_status;
  if (status === "picked_up") return "success";
  if (status === "cancelled") return "danger";
  if (status === "waiting_payment") return "warning";
  return "info";
});

const hasInvoicePdf = computed(() =>
  Boolean(
    order.value?.invoice &&
      order.value.invoice.state === "posted" &&
      (order.value.invoice.pdf_url || order.value.invoice.invoice_pdf_url),
  ),
);

const isQrisOrder = computed(() => {
  if (!order.value) return false;
  return (
    order.value.payment_method_choice === "transfer" ||
    route.query.qris === "1" ||
    isOrderMarkedAsQris(order.value.id)
  );
});

const effectivePaymentMethodLabel = computed(() => {
  if (!order.value) return "—";
  if (isQrisOrder.value) return "QRIS";
  return getPaymentMethodLabel(order.value.payment_method_choice);
});

const showQrisCard = computed(
  () => isQrisOrder.value && order.value?.koperasi_status !== "cancelled",
);

const paymentGuideText = computed(() => {
  if (!order.value) return "";
  if (isQrisOrder.value) {
    return "Scan QRIS Koperasi sesuai total tagihan, simpan bukti transaksi, unduh Invoice PDF, lalu tunjukkan bukti bayar QRIS saat mengambil barang di loket Koperasi Sekolah.";
  }
  return "Pesanan tercatat dengan status Menunggu Pembayaran. Silakan bayar tunai langsung di loket Koperasi Sekolah pada saat pengambilan barang dengan menunjukkan Invoice PDF pesanan ini.";
});

async function loadDetail() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  pdfError.value = "";

  try {
    const result = await getOrderDetail(route.params.id);
    if (id !== requestId) return;
    order.value = result;
    if (route.query.qris === "1" || result.payment_method_choice === "transfer") {
      markOrderAsQrisSelected(result.id);
    }
    if (
      justCreated.value &&
      result.koperasi_status !== "cancelled" &&
      (result.payment_method_choice === "transfer" ||
        route.query.qris === "1" ||
        isOrderMarkedAsQris(result.id))
    ) {
      qrisModalOpen.value = true;
    }
  } catch (error) {
    if (id !== requestId) return;
    order.value = null;
    errorMessage.value = extractApiErrorMessage(error, "Detail pesanan koperasi gagal dimuat.");
  } finally {
    if (id === requestId) loading.value = false;
  }
}

async function handleDownloadPdf() {
  if (!order.value || downloadingPdf.value) return;
  pdfError.value = "";
  downloadingPdf.value = true;
  try {
    await downloadOrderInvoicePdf(order.value.id, order.value.invoice?.name || order.value.name);
  } catch (error) {
    pdfError.value = extractApiErrorMessage(error, "Invoice PDF gagal diunduh.");
  } finally {
    downloadingPdf.value = false;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function handlePrintInvoiceWithQris() {
  if (!order.value) return;
  const current = order.value;
  const printWin = window.open("", "_blank", "width=820,height=920");
  if (!printWin) {
    pdfError.value = "Popup cetak diblokir browser. Izinkan popup untuk mencetak Invoice + QRIS.";
    return;
  }

  const absoluteQrisUrl = new URL(qrisKoperasiImg, window.location.origin).href;
  const invoiceNumber = current.invoice?.name || current.name;
  const invoiceDate = current.invoice?.invoice_date
    ? formatDate(current.invoice.invoice_date)
    : formatDateTime(current.date_order);
  const paymentStatusText =
    current.invoice?.payment_state_label ||
    (current.koperasi_status === "waiting_payment" ? "Menunggu Pembayaran" : current.koperasi_status_label || "-");

  const rowsHtml = (current.lines || [])
    .map((line, index) => {
      const customNote = line.custom_name_text
        ? `<div class="muted">Nama Bordir: ${escapeHtml(line.custom_name_text)}</div>`
        : "";
      return `
        <tr>
          <td>${index + 1}</td>
          <td><strong>${escapeHtml(line.product_name)}</strong>${customNote}</td>
          <td class="num">${escapeHtml(formatQuantity(line.qty))}</td>
          <td class="num">${escapeHtml(formatCurrency(line.price_unit, current.currency))}</td>
          <td class="num"><strong>${escapeHtml(formatCurrency(line.price_subtotal, current.currency))}</strong></td>
        </tr>
      `;
    })
    .join("");

  const qrisSectionHtml = showQrisCard.value
    ? `
      <section class="qris-box">
        <img id="qris-print-img" src="${escapeHtml(absoluteQrisUrl)}" alt="QRIS Koperasi Sekolah" />
        <div class="qris-copy">
          <h3>Scan QRIS Koperasi Sekolah</h3>
          <p><strong>Total yang harus dibayar: ${escapeHtml(formatCurrency(current.amount_total, current.currency))}</strong></p>
          <ol>
            <li>Scan kode QRIS di samping menggunakan e-wallet atau mobile banking.</li>
            <li>Masukkan nominal tepat sebesar <strong>${escapeHtml(formatCurrency(current.amount_total, current.currency))}</strong>.</li>
            <li>Simpan bukti transaksi QRIS dan tunjukkan bersama lembar invoice ini saat mengambil barang di loket Koperasi Sekolah.</li>
          </ol>
        </div>
      </section>
    `
    : `
      <section class="cash-box">
        <strong>Pembayaran Tunai di Loket Koperasi</strong>
        <p>Tunjukkan lembar invoice ini dan lakukan pembayaran tunai sebesar <strong>${escapeHtml(formatCurrency(current.amount_total, current.currency))}</strong> saat mengambil barang di loket Koperasi Sekolah.</p>
      </section>
    `;

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Invoice Koperasi ${escapeHtml(invoiceNumber)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #18243b; margin: 0; padding: 24px; background: #fff; }
    .sheet { max-width: 760px; margin: 0 auto; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1b2c50; padding-bottom: 14px; margin-bottom: 16px; }
    .head h1 { margin: 0 0 4px; font-size: 20px; color: #1b2c50; }
    .head p { margin: 0; font-size: 12px; color: #52627d; }
    .inv-badge { text-align: right; font-size: 12px; }
    .inv-badge strong { display: block; font-size: 15px; color: #3157d5; }
    .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 20px; margin-bottom: 16px; padding: 12px; border: 1px solid #dce4ef; border-radius: 8px; background: #f8fafd; font-size: 12px; }
    .meta span { display: block; color: #66758f; font-size: 11px; }
    .meta strong { color: #18243b; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px; }
    th, td { border: 1px solid #dce4ef; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f2f5fb; color: #344563; font-weight: 700; }
    .num { text-align: right; white-space: nowrap; }
    .muted { color: #5f6f89; font-size: 11px; margin-top: 2px; }
    .total-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; border-radius: 8px; background: #eef4ff; border: 1px solid #cdddfd; font-size: 14px; margin-bottom: 16px; }
    .total-bar strong { font-size: 18px; color: #1b2c50; }
    .qris-box { display: flex; gap: 18px; align-items: flex-start; padding: 14px; border: 1.5px solid #3157d5; border-radius: 10px; background: #fafcff; page-break-inside: avoid; }
    .qris-box img { width: 210px; max-width: 42%; height: auto; border: 1px solid #dce4ef; border-radius: 8px; background: #fff; }
    .qris-copy h3 { margin: 0 0 6px; font-size: 15px; color: #1b2c50; }
    .qris-copy p { margin: 0 0 8px; font-size: 12.5px; }
    .qris-copy ol { margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.55; }
    .cash-box { padding: 12px 14px; border: 1px solid #dce4ef; border-radius: 8px; background: #f8fafd; font-size: 12px; }
    .cash-box p { margin: 6px 0 0; }
    .foot { margin-top: 18px; font-size: 10.5px; color: #718096; text-align: center; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <header class="head">
      <div>
        <h1>INVOICE KOPERASI SEKOLAH</h1>
        <p>School Portal · Bukti Pesanan &amp; Pembayaran Koperasi</p>
      </div>
      <div class="inv-badge">
        <strong>${escapeHtml(invoiceNumber)}</strong>
        <div>Pesanan: ${escapeHtml(current.name)}</div>
        <div>Tanggal: ${escapeHtml(invoiceDate)}</div>
      </div>
    </header>

    <section class="meta">
      <div><span>Nama Siswa</span><strong>${escapeHtml(current.student?.name || "-")}</strong></div>
      <div><span>NIS</span><strong>${escapeHtml(current.student?.nis || "-")}</strong></div>
      <div><span>Kelas / Jurusan</span><strong>${escapeHtml([current.student?.student_class, current.student?.major].filter(Boolean).join(" · ") || "-")}</strong></div>
      <div><span>Tahun Ajaran</span><strong>${escapeHtml(current.student?.cohort || "-")}</strong></div>
      <div><span>Metode Pembayaran</span><strong>${escapeHtml(effectivePaymentMethodLabel.value)}</strong></div>
      <div><span>Status Pembayaran</span><strong>${escapeHtml(paymentStatusText)}</strong></div>
    </section>

    <table>
      <thead>
        <tr>
          <th style="width:36px;">No</th>
          <th>Produk</th>
          <th class="num">Qty</th>
          <th class="num">Harga</th>
          <th class="num">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="total-bar">
      <span>Total Tagihan (${escapeHtml(current.item_count)} item)</span>
      <strong>${escapeHtml(formatCurrency(current.amount_total, current.currency))}</strong>
    </div>

    ${qrisSectionHtml}

    <p class="foot">Dokumen ini dicetak dari School Portal berdasarkan data pesanan resmi ${escapeHtml(current.name)}.</p>
  </div>
  <script>
    (function () {
      var img = document.getElementById("qris-print-img");
      function triggerPrint() { setTimeout(function () { window.focus(); window.print(); }, 180); }
      if (img && !img.complete) {
        img.onload = triggerPrint;
        img.onerror = triggerPrint;
      } else {
        triggerPrint();
      }
    })();
  <\/script>
</body>
</html>`;

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}

watch(() => route.params.id, loadDetail, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="kop-detail-page">
      <BaseBreadcrumb :items="breadcrumbs" />

      <header class="kop-detail-page__header">
        <div>
          <span class="kop-eyebrow">DETAIL PESANAN KOPERASI</span>
          <div class="kop-detail-page__title-row">
            <h1>{{ order ? `Pesanan ${order.name}` : "Detail Pesanan" }}</h1>
            <CooperativeStatusBadge v-if="order" :status="order.koperasi_status" size="md" />
          </div>
          <p v-if="order">Dibuat pada {{ formatDateTime(order.date_order) }}</p>
        </div>

        <div class="kop-detail-page__actions">
          <RouterLink :to="{ name: 'cooperative-orders' }" class="kop-link-btn">
            <BaseButton variant="outline" size="sm">
              ← Kembali ke Pesanan
            </BaseButton>
          </RouterLink>
          <BaseButton
            v-if="showQrisCard"
            variant="secondary"
            size="sm"
            @click="qrisModalOpen = true"
          >
            Tampilkan Kode QRIS
          </BaseButton>
          <BaseButton
            v-if="order"
            variant="outline"
            size="sm"
            @click="handlePrintInvoiceWithQris"
          >
            {{ showQrisCard ? "Cetak Invoice + QRIS" : "Cetak Invoice" }}
          </BaseButton>
          <BaseButton
            v-if="hasInvoicePdf"
            variant="primary"
            size="sm"
            :loading="downloadingPdf"
            @click="handleDownloadPdf"
          >
            Unduh Invoice (PDF)
          </BaseButton>
        </div>
      </header>

      <BaseAlert
        v-if="justCreated && order"
        variant="success"
        title="Pesanan berhasil dibuat dan dikonfirmasi"
      >
        <template v-if="isQrisOrder">
          Pesanan <strong>{{ order.name }}</strong> telah tercatat. Silakan scan <strong>QRIS Koperasi</strong> di bawah sesuai total tagihan, unduh Invoice PDF, lalu tunjukkan bukti transaksi saat mengambil barang di loket Koperasi.
        </template>
        <template v-else>
          Pesanan <strong>{{ order.name }}</strong> telah tercatat. Silakan unduh Invoice PDF dan lakukan pembayaran tunai langsung di loket Koperasi Sekolah pada saat pengambilan barang.
        </template>
      </BaseAlert>

      <BaseAlert
        v-if="pdfError"
        variant="danger"
        title="Gagal mengunduh Invoice PDF"
        dismissible
        @dismiss="pdfError = ''"
      >
        {{ pdfError }}
      </BaseAlert>

      <BaseAlert
        v-if="errorMessage"
        variant="danger"
        title="Detail pesanan tidak dapat dibuka"
      >
        <div class="kop-error-row">
          <span>{{ errorMessage }}</span>
          <div class="kop-error-actions">
            <BaseButton size="sm" variant="outline" @click="loadDetail">
              Coba lagi
            </BaseButton>
            <RouterLink :to="{ name: 'cooperative-orders' }" class="kop-link-btn">
              <BaseButton size="sm" variant="secondary">
                Daftar Pesanan
              </BaseButton>
            </RouterLink>
          </div>
        </div>
      </BaseAlert>

      <div v-else-if="loading" class="kop-skeleton">
        <BaseSkeleton variant="rounded" height="140px" :count="3" />
      </div>

      <template v-else-if="order">
        <div class="kop-notices">
          <BaseAlert :variant="pickupAlertVariant" title="Status Pengambilan Barang">
            {{ order.pickup_notice || "Pantau status pengambilan barang secara berkala di halaman ini." }}
          </BaseAlert>

          <BaseAlert
            variant="info"
            :title="isQrisOrder ? 'Petunjuk Pembayaran QRIS & Pengambilan Barang' : 'Petunjuk Pembayaran Tunai di Loket Koperasi'"
          >
            {{ paymentGuideText }}
          </BaseAlert>
        </div>

        <BaseCard v-if="showQrisCard" padding="md" class="kop-qris-card">
          <template #header>
            <div class="kop-card-head">
              <div>
                <h2>Scan QRIS Koperasi</h2>
                <p class="kop-muted">Pembayaran non-tunai manual (tanpa payment gateway) — verifikasi bukti bayar dilakukan petugas loket.</p>
              </div>
              <strong class="kop-qris-amount">{{ formatCurrency(order.amount_total, order.currency) }}</strong>
            </div>
          </template>

          <div class="kop-qris-layout">
            <div class="kop-qris-media">
              <img
                :src="qrisKoperasiImg"
                alt="QRIS Koperasi Sekolah"
                class="kop-qris-img"
              />
            </div>

            <div class="kop-qris-steps">
              <h3>Langkah Pembayaran QRIS</h3>
              <ol>
                <li>Buka aplikasi e-wallet atau mobile banking yang mendukung <strong>QRIS</strong>.</li>
                <li>Scan kode QRIS di samping dan masukkan nominal tepat sebesar <strong>{{ formatCurrency(order.amount_total, order.currency) }}</strong>.</li>
                <li>Simpan bukti transaksi QRIS setelah pembayaran berhasil, lalu unduh <strong>Invoice Resmi (PDF)</strong>.</li>
                <li>Tunjukkan bukti pembayaran QRIS dan Invoice PDF kepada petugas saat mengambil barang di loket Koperasi.</li>
              </ol>

              <BaseAlert variant="success" title="Pengambilan Barang di Koperasi">
                Setelah pembayaran QRIS selesai, silakan ambil barang di loket Koperasi Sekolah dengan menunjukkan bukti transaksi QRIS dan Invoice PDF pesanan <strong>{{ order.name }}</strong>.
              </BaseAlert>
            </div>
          </div>
        </BaseCard>

        <div class="kop-summary-grid">
          <BaseCard padding="md">
            <template #header>
              <h2>Informasi Siswa &amp; Metode Pembayaran</h2>
            </template>
            <dl class="kop-dl">
              <div>
                <dt>Nama Siswa</dt>
                <dd>{{ order.student.name }}</dd>
              </div>
              <div>
                <dt>NIS</dt>
                <dd>{{ order.student.nis || "—" }}</dd>
              </div>
              <div>
                <dt>Kelas / Jurusan</dt>
                <dd>
                  {{ order.student.student_class || "—" }}
                  <span v-if="order.student.major"> · {{ order.student.major }}</span>
                </dd>
              </div>
              <div>
                <dt>Tahun Ajaran</dt>
                <dd>{{ order.student.cohort || "—" }}</dd>
              </div>
              <div>
                <dt>Metode Pembayaran</dt>
                <dd>{{ effectivePaymentMethodLabel }}</dd>
              </div>
              <div>
                <dt>Total Pesanan</dt>
                <dd class="kop-total-emphasis">{{ formatCurrency(order.amount_total, order.currency) }}</dd>
              </div>
            </dl>
          </BaseCard>

          <BaseCard padding="md">
            <template #header>
              <div class="kop-card-head">
                <h2>Invoice Resmi Koperasi</h2>
                <CooperativeStatusBadge
                  v-if="order.invoice"
                  kind="payment"
                  :status="order.invoice.payment_state"
                  size="sm"
                />
              </div>
            </template>

            <template v-if="order.invoice">
              <dl class="kop-dl">
                <div>
                  <dt>Nomor Invoice</dt>
                  <dd>{{ order.invoice.name }}</dd>
                </div>
                <div>
                  <dt>Tanggal Invoice</dt>
                  <dd>{{ formatDate(order.invoice.invoice_date) }}</dd>
                </div>
                <div>
                  <dt>Nominal Tagihan</dt>
                  <dd class="kop-total-emphasis">{{ formatCurrency(order.invoice.amount_total, order.currency) }}</dd>
                </div>
                <div>
                  <dt>Status Pembayaran</dt>
                  <dd>{{ order.invoice.payment_state_label }}</dd>
                </div>
              </dl>

              <div v-if="showQrisCard" class="kop-invoice-qris">
                <img
                  :src="qrisKoperasiImg"
                  alt="QRIS Koperasi Sekolah"
                  class="kop-invoice-qris__thumb"
                />
                <div class="kop-invoice-qris__info">
                  <strong>Kode QRIS Pembayaran</strong>
                  <p>Scan QRIS sebesar {{ formatCurrency(order.amount_total, order.currency) }} lalu cetak atau simpan Invoice + QRIS ini sebagai bukti.</p>
                  <div class="kop-invoice-qris__btns">
                    <BaseButton size="sm" variant="outline" @click="qrisModalOpen = true">
                      Perbesar QRIS
                    </BaseButton>
                    <BaseButton size="sm" variant="secondary" @click="handlePrintInvoiceWithQris">
                      Cetak Invoice + QRIS
                    </BaseButton>
                  </div>
                </div>
              </div>

              <div v-if="hasInvoicePdf" class="kop-invoice-cta">
                <BaseButton
                  variant="primary"
                  size="md"
                  block
                  :loading="downloadingPdf"
                  @click="handleDownloadPdf"
                >
                  Unduh Invoice Resmi (PDF)
                </BaseButton>
              </div>
            </template>

            <div v-else class="kop-invoice-empty">
              <p class="kop-muted">
                {{
                  order.koperasi_status === "cancelled"
                    ? "Pesanan telah dibatalkan — tidak ada invoice aktif."
                    : "Invoice resmi Odoo belum tersedia untuk pesanan ini."
                }}
              </p>
              <div v-if="showQrisCard" class="kop-invoice-qris__btns">
                <BaseButton size="sm" variant="primary" @click="qrisModalOpen = true">
                  Buka Pop-up QRIS
                </BaseButton>
                <BaseButton size="sm" variant="outline" @click="handlePrintInvoiceWithQris">
                  Cetak Bukti Pesanan + QRIS
                </BaseButton>
              </div>
            </div>
          </BaseCard>
        </div>

        <BaseCard padding="md">
          <template #header>
            <div>
              <h2>Rincian Item &amp; Progres Pengambilan</h2>
              <p class="kop-muted">Jumlah yang telah diserahkan oleh petugas koperasi diperbarui otomatis setelah serah terima.</p>
            </div>
          </template>

          <CooperativeOrderLinesTable :lines="order.lines" :currency="order.currency" />

          <template #footer>
            <div class="kop-lines-footer">
              <span>Total Keseluruhan ({{ order.item_count }} item)</span>
              <strong>{{ formatCurrency(order.amount_total, order.currency) }}</strong>
            </div>
          </template>
        </BaseCard>

        <BaseModal
          v-model="qrisModalOpen"
          title="Scan QRIS Koperasi Sekolah"
          width="md"
        >
          <div class="kop-qris-modal">
            <div class="kop-qris-modal__head">
              <div>
                <span>Nomor Pesanan</span>
                <strong>{{ order.name }}</strong>
              </div>
              <div class="kop-qris-modal__total">
                <span>Total Tagihan</span>
                <strong>{{ formatCurrency(order.amount_total, order.currency) }}</strong>
              </div>
            </div>

            <div class="kop-qris-modal__frame">
              <img
                :src="qrisKoperasiImg"
                alt="Kode QRIS Koperasi Sekolah"
                class="kop-qris-modal__img"
              />
            </div>

            <ol class="kop-qris-modal__steps">
              <li>Scan kode QRIS di atas via e-wallet / mobile banking.</li>
              <li>Masukkan nominal tepat sebesar <strong>{{ formatCurrency(order.amount_total, order.currency) }}</strong>.</li>
              <li>Simpan bukti transfer QRIS &amp; tunjukkan saat mengambil barang di loket Koperasi Sekolah.</li>
            </ol>
          </div>

          <template #footer>
            <div class="kop-qris-modal__actions">
              <BaseButton variant="outline" size="sm" @click="handlePrintInvoiceWithQris">
                Cetak / Simpan PDF Invoice + QRIS
              </BaseButton>
              <BaseButton
                v-if="hasInvoicePdf"
                variant="secondary"
                size="sm"
                :loading="downloadingPdf"
                @click="handleDownloadPdf"
              >
                Unduh Invoice Odoo (PDF)
              </BaseButton>
              <BaseButton variant="primary" size="sm" @click="qrisModalOpen = false">
                Tutup
              </BaseButton>
            </div>
          </template>
        </BaseModal>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.kop-detail-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.kop-detail-page__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.kop-eyebrow {
  color: #3157d5;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.kop-qris-amount {
  color: #1b2c50;
  font-size: 18px;
  font-weight: 800;
  white-space: nowrap;
}

.kop-qris-layout {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.kop-qris-media {
  padding: 12px;
  border: 1px solid #dce4ef;
  border-radius: 12px;
  background: #fff;
  text-align: center;
}

.kop-qris-img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
}

.kop-qris-steps {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kop-qris-steps h3 {
  margin: 0;
  color: #1b2c50;
  font-size: 15px;
  font-weight: 700;
}

.kop-qris-steps ol {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 8px;
  color: #344054;
  font-size: 13px;
  line-height: 1.55;
}

@media (max-width: 720px) {
  .kop-qris-layout {
    grid-template-columns: 1fr;
  }
  .kop-qris-media {
    max-width: 300px;
    margin-inline: auto;
  }
}

.kop-detail-page__title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 8px 0 4px;
}

.kop-detail-page__title-row h1 {
  margin: 0;
  color: #1b2c50;
  font: 800 24px "Plus Jakarta Sans", sans-serif;
}

.kop-detail-page__header p,
.kop-muted {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
  line-height: 1.6;
}

.kop-detail-page__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.kop-link-btn {
  text-decoration: none;
}

.kop-error-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.kop-error-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.kop-skeleton {
  display: grid;
  gap: 14px;
}

.kop-notices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.kop-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.kop-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.kop-summary-grid h2 {
  margin: 0;
  color: #1b2c50;
  font-size: 16px;
  font-weight: 700;
}

.kop-dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.kop-dl div {
  padding: 10px 12px;
  border: 1px solid #edf0f5;
  border-radius: 9px;
  background: #fbfcfe;
}

.kop-dl dt {
  color: #718096;
  font-size: 11px;
}

.kop-dl dd {
  margin: 4px 0 0;
  color: #1b2c50;
  font-size: 13px;
  font-weight: 700;
}

.kop-total-emphasis {
  color: #3157d5 !important;
  font-size: 15px !important;
  font-weight: 800 !important;
}

.kop-invoice-cta {
  margin-top: 14px;
}

.kop-invoice-qris {
  margin-top: 14px;
  padding: 12px;
  border: 1px solid #d5e3fb;
  border-radius: 10px;
  background: #f5f9ff;
  display: flex;
  align-items: center;
  gap: 12px;
}

.kop-invoice-qris__thumb {
  width: 78px;
  height: 78px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #d6e0f0;
  background: #fff;
  flex-shrink: 0;
}

.kop-invoice-qris__info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.kop-invoice-qris__info strong {
  color: #1b2c50;
  font-size: 13px;
}

.kop-invoice-qris__info p {
  margin: 0;
  color: #4f607b;
  font-size: 11.5px;
  line-height: 1.45;
}

.kop-invoice-qris__btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 2px;
}

.kop-invoice-empty {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.kop-qris-modal {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kop-qris-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f5f8fe;
  border: 1px solid #dbe6fb;
}

.kop-qris-modal__head span {
  display: block;
  color: #6b7c96;
  font-size: 11px;
}

.kop-qris-modal__head strong {
  color: #1b2c50;
  font-size: 14px;
  font-weight: 800;
}

.kop-qris-modal__total {
  text-align: right;
}

.kop-qris-modal__total strong {
  color: #3157d5;
  font-size: 17px;
}

.kop-qris-modal__frame {
  display: flex;
  justify-content: center;
  padding: 12px;
  border: 1px solid #dce4ef;
  border-radius: 12px;
  background: #fff;
}

.kop-qris-modal__img {
  width: min(290px, 100%);
  height: auto;
  display: block;
  border-radius: 8px;
}

.kop-qris-modal__steps {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
  color: #344054;
  font-size: 12.5px;
  line-height: 1.5;
}

.kop-qris-modal__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.kop-lines-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: #344563;
  font-size: 13px;
}

.kop-lines-footer strong {
  color: #1b2c50;
  font-size: 17px;
  font-weight: 800;
}

@media (max-width: 900px) {
  .kop-notices,
  .kop-summary-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .kop-dl {
    grid-template-columns: 1fr;
  }
}
</style>

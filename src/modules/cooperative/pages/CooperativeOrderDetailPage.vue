<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBreadcrumb from "@/components/common/BaseBreadcrumb.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import CooperativeOrderLinesTable from "../components/CooperativeOrderLinesTable.vue";
import CooperativeStatusBadge from "../components/CooperativeStatusBadge.vue";
import { downloadOrderInvoicePdf, getOrderDetail } from "../services/cooperative.service";
import {
  extractApiErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  getPaymentMethodLabel,
} from "../utils/cooperative.formatters";

const route = useRoute();

const order = ref(null);
const loading = ref(true);
const errorMessage = ref("");
const downloadingPdf = ref(false);
const pdfError = ref("");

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

async function loadDetail() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  pdfError.value = "";

  try {
    const result = await getOrderDetail(route.params.id);
    if (id !== requestId) return;
    order.value = result;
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
            v-if="order?.invoice?.pdf_url"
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
        Pesanan <strong>{{ order.name }}</strong> telah tercatat. Silakan unduh Invoice PDF Anda dan ikuti petunjuk pembayaran di loket Koperasi Sekolah di bawah ini.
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

          <BaseAlert variant="info" title="Petunjuk Pembayaran di Loket Koperasi">
            {{ order.counter_instruction }}
          </BaseAlert>
        </div>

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
                <dd>{{ getPaymentMethodLabel(order.payment_method_choice) }}</dd>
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

              <div class="kop-invoice-cta">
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

            <p v-else class="kop-muted">
              {{
                order.koperasi_status === "cancelled"
                  ? "Pesanan telah dibatalkan — tidak ada invoice aktif."
                  : "Invoice resmi belum tersedia untuk pesanan ini."
              }}
            </p>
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

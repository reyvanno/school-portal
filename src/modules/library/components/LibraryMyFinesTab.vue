<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { useToastStore } from "@/stores/toast.store";
import {
  downloadLibraryPdf,
  extractErrorMessage,
  getFineInvoiceDetail,
  getMyFineInvoices,
} from "../services/library.service";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  INVOICE_STATE_META,
  PAYMENT_METHOD_LABELS,
} from "../utils/library.formatters";

const toast = useToastStore();

const stateFilter = ref("");
const page = ref(1);
const invoices = ref([]);
const meta = ref(null);
const loading = ref(false);
const errorMessage = ref("");

const downloadingKey = ref("");

// Detail modal
const detailModalOpen = ref(false);
const detailLoading = ref(false);
const selectedInvoice = ref(null);

let requestId = 0;

const columns = [
  { key: "invoice_number", label: "Nomor Tagihan" },
  { key: "loan_name", label: "Referensi Pinjaman" },
  { key: "total_estimated_loss", label: "Estimasi Kerugian", align: "right" },
  { key: "total_assessed_amount", label: "Tagihan Ditetapkan", align: "right" },
  { key: "paid_amount", label: "Sudah Dibayar", align: "right" },
  { key: "balance_amount", label: "Sisa Tagihan", align: "right" },
  { key: "state", label: "Status" },
  { key: "actions", label: "Aksi" },
];

async function loadInvoices() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getMyFineInvoices({
      page: page.value,
      perPage: 20,
      state: stateFilter.value,
    });
    if (currentId !== requestId) return;
    invoices.value = result.data;
    meta.value = result.meta;
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value = extractErrorMessage(error, "Daftar tagihan denda gagal dimuat.");
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

async function openInvoiceDetail(invoice) {
  selectedInvoice.value = invoice;
  detailModalOpen.value = true;
  detailLoading.value = true;
  try {
    selectedInvoice.value = await getFineInvoiceDetail(invoice.id);
  } catch (error) {
    toast.error(extractErrorMessage(error, "Detail tagihan denda gagal dimuat."));
  } finally {
    detailLoading.value = false;
  }
}

async function handleDownloadInvoicePdf(invoice) {
  const key = `inv-${invoice.id}`;
  if (downloadingKey.value) return;
  downloadingKey.value = key;
  try {
    const pdfPath = invoice.invoice_pdf_url || `/api/v1/library/fines/invoices/${invoice.id}/invoice.pdf`;
    const safeName = (invoice.invoice_number || `tagihan-${invoice.id}`).replaceAll("/", "_");
    await downloadLibraryPdf(pdfPath, `Tagihan_Denda_${safeName}.pdf`);
    toast.success("Dokumen tagihan denda PDF berhasil diunduh.");
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal mengunduh tagihan denda PDF."));
  } finally {
    downloadingKey.value = "";
  }
}

async function handleDownloadPaymentReceiptPdf(payment) {
  const key = `rcp-${payment.id}`;
  if (downloadingKey.value) return;
  downloadingKey.value = key;
  try {
    const pdfPath = payment.receipt_pdf_url || `/api/v1/library/fines/payments/${payment.id}/receipt.pdf`;
    const safeName = (payment.receipt_number || `kuitansi-${payment.id}`).replaceAll("/", "_");
    await downloadLibraryPdf(pdfPath, `Kuitansi_Denda_${safeName}.pdf`);
    toast.success("Kuitansi pembayaran PDF berhasil diunduh.");
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal mengunduh kuitansi pembayaran PDF."));
  } finally {
    downloadingKey.value = "";
  }
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadInvoices();
}

watch(stateFilter, () => {
  page.value = 1;
  loadInvoices();
});

onMounted(loadInvoices);
onBeforeUnmount(() => {
  requestId += 1;
});
</script>

<template>
  <div class="fines-tab">
    <div class="tab-toolbar">
      <select v-model="stateFilter" class="filter-select" aria-label="Filter status tagihan denda">
        <option value="">Semua status tagihan</option>
        <option value="open">Belum Dibayar</option>
        <option value="partial">Dibayar Sebagian</option>
        <option value="paid">Lunas</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
      <BaseButton variant="outline" size="sm" @click="loadInvoices">Muat Ulang</BaseButton>
    </div>

    <BaseAlert v-if="errorMessage" variant="danger" title="Tagihan denda gagal dimuat">
      <div class="error-row">
        <span>{{ errorMessage }}</span>
        <BaseButton variant="outline" size="sm" @click="loadInvoices">Coba lagi</BaseButton>
      </div>
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="invoices"
      :loading="loading"
      row-key="id"
      empty-text="Tidak ada tagihan denda pada akun Anda."
      min-width="960px"
    >
      <template #cell-invoice_number="{ row }">
        <div class="inv-cell">
          <strong>{{ row.invoice_number }}</strong>
          <small>Terbit {{ formatDate(row.issued_date) }}</small>
        </div>
      </template>

      <template #cell-loan_name="{ value }">
        {{ value || "—" }}
      </template>

      <template #cell-total_estimated_loss="{ value }">
        {{ formatCurrency(value) }}
      </template>

      <template #cell-total_assessed_amount="{ value }">
        <strong>{{ formatCurrency(value) }}</strong>
      </template>

      <template #cell-paid_amount="{ value }">
        <span class="text-success">{{ formatCurrency(value) }}</span>
      </template>

      <template #cell-balance_amount="{ value }">
        <span :class="value > 0 ? 'text-danger' : 'text-muted'">
          {{ formatCurrency(value) }}
        </span>
      </template>

      <template #cell-state="{ value }">
        <BaseBadge :variant="INVOICE_STATE_META[value]?.variant || 'secondary'" size="sm" pill>
          {{ INVOICE_STATE_META[value]?.label || value }}
        </BaseBadge>
      </template>

      <template #cell-actions="{ row }">
        <div class="action-group">
          <BaseButton variant="ghost" size="sm" @click="openInvoiceDetail(row)">Detail</BaseButton>
          <BaseButton
            variant="secondary"
            size="sm"
            :loading="downloadingKey === `inv-${row.id}`"
            @click="handleDownloadInvoicePdf(row)"
          >
            Tagihan PDF
          </BaseButton>
        </div>
      </template>
    </BaseTable>

    <BasePagination
      v-if="meta && meta.total > 0"
      :model-value="page"
      :total-items="meta.total"
      :per-page="meta.per_page"
      @page-change="onPageChange"
    />

    <!-- Invoice Detail & Payment Receipts Modal -->
    <BaseModal
      v-model="detailModalOpen"
      :title="`Tagihan Denda ${selectedInvoice?.invoice_number || ''}`"
      width="lg"
    >
      <div v-if="detailLoading" class="modal-loading">Memuat rincian tagihan...</div>
      <div v-else-if="selectedInvoice" class="invoice-detail">
        <div class="finance-grid">
          <div><span>Estimasi Kerugian</span><strong>{{ formatCurrency(selectedInvoice.total_estimated_loss) }}</strong></div>
          <div><span>Tagihan Ditetapkan</span><strong>{{ formatCurrency(selectedInvoice.total_assessed_amount) }}</strong></div>
          <div><span>Total Dibayar</span><strong class="text-success">{{ formatCurrency(selectedInvoice.paid_amount) }}</strong></div>
          <div><span>Sisa Tagihan</span><strong class="text-danger">{{ formatCurrency(selectedInvoice.balance_amount) }}</strong></div>
        </div>

        <dl class="meta-grid">
          <div><dt>Pinjaman Terkait</dt><dd>{{ selectedInvoice.loan_name || "—" }}</dd></div>
          <div><dt>Tanggal Terbit</dt><dd>{{ formatDate(selectedInvoice.issued_date) }}</dd></div>
          <div><dt>Jatuh Tempo Tagihan</dt><dd>{{ formatDate(selectedInvoice.due_date) }}</dd></div>
          <div>
            <dt>Status</dt>
            <dd>
              <BaseBadge
                :variant="INVOICE_STATE_META[selectedInvoice.state]?.variant || 'secondary'"
                size="sm"
                pill
              >
                {{ INVOICE_STATE_META[selectedInvoice.state]?.label || selectedInvoice.state }}
              </BaseBadge>
            </dd>
          </div>
        </dl>

        <div v-if="selectedInvoice.lines?.length">
          <h4 class="section-subtitle">Rincian Komponen Denda</h4>
          <div class="list-box">
            <div v-for="line in selectedInvoice.lines" :key="line.id" class="list-row">
              <div>
                <strong>{{ line.description || line.charge_type }}</strong>
                <small v-if="line.estimated_loss > 0">
                  Estimasi kerugian: {{ formatCurrency(line.estimated_loss) }}
                </small>
              </div>
              <strong>{{ formatCurrency(line.assessed_amount) }}</strong>
            </div>
          </div>
        </div>

        <div>
          <h4 class="section-subtitle">Riwayat Pembayaran & Kuitansi Resmi</h4>
          <p v-if="!selectedInvoice.payments?.length" class="empty-note">
            Belum ada pembayaran yang tercatat untuk tagihan ini. Pembayaran dilakukan melalui petugas perpustakaan.
          </p>
          <div v-else class="list-box">
            <div v-for="payment in selectedInvoice.payments" :key="payment.id" class="list-row">
              <div>
                <strong>{{ payment.receipt_number }}</strong>
                <small>
                  {{ formatDateTime(payment.payment_date) }} ·
                  {{ PAYMENT_METHOD_LABELS[payment.payment_method] || payment.payment_method }}
                  <template v-if="payment.reference"> · Ref: {{ payment.reference }}</template>
                </small>
              </div>
              <div class="payment-right">
                <strong class="text-success">{{ formatCurrency(payment.amount) }}</strong>
                <BaseButton
                  variant="outline"
                  size="sm"
                  :loading="downloadingKey === `rcp-${payment.id}`"
                  @click="handleDownloadPaymentReceiptPdf(payment)"
                >
                  Kuitansi PDF
                </BaseButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="secondary" @click="detailModalOpen = false">Tutup</BaseButton>
        <BaseButton
          v-if="selectedInvoice"
          variant="primary"
          :loading="downloadingKey === `inv-${selectedInvoice.id}`"
          @click="handleDownloadInvoicePdf(selectedInvoice)"
        >
          Unduh Tagihan PDF
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.fines-tab { display: flex; flex-direction: column; gap: 16px; }
.tab-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.filter-select {
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  background: #fff;
  color: #344054;
  font: inherit;
  font-size: 13px;
}
.inv-cell { display: flex; flex-direction: column; gap: 2px; }
.inv-cell small { color: #697b9a; font-size: 12px; }
.action-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.text-success { color: #067647; font-weight: 600; }
.text-danger { color: #b42318; font-weight: 600; }
.text-muted { color: #667085; }
.error-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.modal-loading { padding: 16px 0; color: #667085; font-size: 13px; }
.invoice-detail { display: flex; flex-direction: column; gap: 16px; }
.finance-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: #f8f9fc;
  border: 1px solid #e7ebf3;
}
.finance-grid div { display: flex; flex-direction: column; gap: 2px; }
.finance-grid span { font-size: 11px; color: #667085; }
.finance-grid strong { font-size: 14px; color: #1b2c50; }
.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin: 0;
}
.meta-grid dt { font-size: 12px; color: #667085; margin-bottom: 2px; }
.meta-grid dd { margin: 0; font-size: 13px; color: #1b2c50; font-weight: 500; }
.section-subtitle { margin: 0 0 8px; font-size: 14px; color: #1b2c50; }
.list-box { display: flex; flex-direction: column; gap: 8px; }
.list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e7ebf3;
  border-radius: 8px;
  background: #fff;
}
.list-row small { display: block; color: #667085; font-size: 12px; }
.payment-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.empty-note { margin: 0; font-size: 13px; color: #667085; }

@media (max-width: 680px) {
  .finance-grid, .meta-grid { grid-template-columns: 1fr; }
}
</style>

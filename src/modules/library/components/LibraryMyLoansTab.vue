<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseModal from "@/components/common/BaseModal.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { useToastStore } from "@/stores/toast.store";
import {
  cancelLibraryLoan,
  downloadLibraryPdf,
  extractErrorMessage,
  getLibraryLoanDetail,
  getMyLibraryLoans,
  requestLoanExtension,
} from "../services/library.service";
import {
  FINE_STATUS_META,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRemainingDays,
  LOAN_STATUS_META,
} from "../utils/library.formatters";

const props = defineProps({
  policy: {
    type: Object,
    default: null,
  },
  refreshKey: {
    type: Number,
    default: 0,
  },
});

const toast = useToastStore();

const statusFilter = ref("");
const page = ref(1);
const loans = ref([]);
const meta = ref(null);
const loading = ref(false);
const errorMessage = ref("");

const busyLoanId = ref(null);
const downloadingLoanId = ref(null);

// Detail modal
const detailModalOpen = ref(false);
const detailLoading = ref(false);
const selectedLoan = ref(null);

// Extension modal
const extensionModalOpen = ref(false);
const extensionTarget = ref(null);
const extensionReason = ref("");
const submittingExtension = ref(false);

let requestId = 0;

const maxExtensions = computed(() => props.policy?.max_extensions ?? 1);
const extensionDays = computed(() => props.policy?.extension_duration_days ?? 7);

const columns = [
  { key: "name", label: "Nomor Pinjaman" },
  { key: "items", label: "Buku" },
  { key: "due_date", label: "Jatuh Tempo & Sisa Durasi" },
  { key: "status", label: "Status" },
  { key: "fine_status", label: "Denda" },
  { key: "actions", label: "Aksi" },
];

async function loadLoans() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getMyLibraryLoans({
      page: page.value,
      perPage: 20,
      status: statusFilter.value,
    });
    if (currentId !== requestId) return;
    loans.value = result.data;
    meta.value = result.meta;
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value = extractErrorMessage(error, "Daftar pinjaman saya gagal dimuat.");
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

function canExtend(loan) {
  return (
    loan.status === "borrowed" &&
    !loan.is_overdue &&
    (loan.extension_count ?? 0) < maxExtensions.value
  );
}

function canDownloadReceipt(loan) {
  return ["borrowed", "returned"].includes(loan.status);
}

async function openDetail(loan) {
  selectedLoan.value = loan;
  detailModalOpen.value = true;
  detailLoading.value = true;
  try {
    selectedLoan.value = await getLibraryLoanDetail(loan.id);
  } catch (error) {
    toast.error(extractErrorMessage(error, "Detail pinjaman gagal dimuat."));
  } finally {
    detailLoading.value = false;
  }
}

async function handleCancelLoan(loan) {
  if (busyLoanId.value !== null) return;
  if (!window.confirm(`Batalkan pengajuan pinjaman ${loan.name || ""}?`)) return;
  busyLoanId.value = loan.id;
  try {
    await cancelLibraryLoan(loan.id);
    toast.success("Pengajuan pinjaman berhasil dibatalkan.");
    await loadLoans();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal membatalkan pengajuan pinjaman."));
  } finally {
    busyLoanId.value = null;
  }
}

function openExtensionModal(loan) {
  extensionTarget.value = loan;
  extensionReason.value = "";
  extensionModalOpen.value = true;
}

async function submitExtension() {
  if (!extensionTarget.value || submittingExtension.value) return;
  if (!extensionReason.value.trim()) {
    toast.warning("Alasan perpanjangan wajib diisi.");
    return;
  }
  submittingExtension.value = true;
  try {
    await requestLoanExtension(extensionTarget.value.id, {
      reason: extensionReason.value,
      requestedDays: extensionDays.value,
    });
    toast.success("Permohonan perpanjangan terkirim ke petugas perpustakaan.");
    extensionModalOpen.value = false;
    extensionTarget.value = null;
    extensionReason.value = "";
    await loadLoans();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal mengajukan perpanjangan pinjaman."));
  } finally {
    submittingExtension.value = false;
  }
}

async function handleDownloadReceipt(loan) {
  if (downloadingLoanId.value !== null) return;
  downloadingLoanId.value = loan.id;
  try {
    const pdfPath = loan.receipt_pdf_url || `/api/v1/library/loans/${loan.id}/receipt.pdf`;
    const safeName = (loan.name || `pinjaman-${loan.id}`).replaceAll("/", "_");
    await downloadLibraryPdf(pdfPath, `Bukti_Peminjaman_${safeName}.pdf`);
    toast.success("Bukti peminjaman PDF berhasil diunduh.");
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal mengunduh bukti peminjaman PDF."));
  } finally {
    downloadingLoanId.value = null;
  }
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadLoans();
}

watch(statusFilter, () => {
  page.value = 1;
  loadLoans();
});

watch(
  () => props.refreshKey,
  () => {
    page.value = 1;
    loadLoans();
  },
);

onMounted(loadLoans);
onBeforeUnmount(() => {
  requestId += 1;
});
</script>

<template>
  <div class="loans-tab">
    <div class="tab-toolbar">
      <select v-model="statusFilter" class="filter-select" aria-label="Filter status pinjaman">
        <option value="">Semua status pinjaman</option>
        <option value="requested">Menunggu Persetujuan</option>
        <option value="approved">Disetujui (Siap Ambil)</option>
        <option value="borrowed">Sedang Dipinjam</option>
        <option value="returned">Dikembalikan</option>
        <option value="rejected">Ditolak</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
      <BaseButton variant="outline" size="sm" @click="loadLoans">Muat Ulang</BaseButton>
    </div>

    <BaseAlert v-if="errorMessage" variant="danger" title="Data pinjaman gagal dimuat">
      <div class="error-row">
        <span>{{ errorMessage }}</span>
        <BaseButton variant="outline" size="sm" @click="loadLoans">Coba lagi</BaseButton>
      </div>
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="loans"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada transaksi peminjaman pada akun Anda."
      min-width="880px"
    >
      <template #cell-name="{ row }">
        <div class="loan-name-cell">
          <strong>{{ row.name || `#${row.id}` }}</strong>
          <small>Diajukan {{ formatDateTime(row.requested_at) }}</small>
        </div>
      </template>

      <template #cell-items="{ row }">
        <div class="loan-items-cell">
          <strong>{{ row.items?.length || 0 }} buku</strong>
          <small v-if="row.items?.length">
            {{ row.items.map((item) => item.book_title).join(", ") }}
          </small>
        </div>
      </template>

      <template #cell-due_date="{ row }">
        <div class="due-cell">
          <span>{{ row.due_date ? formatDate(row.due_date) : "Belum checkout" }}</span>
          <BaseBadge
            v-if="formatRemainingDays(row.remaining_days, row.is_overdue, row.status)"
            :variant="formatRemainingDays(row.remaining_days, row.is_overdue, row.status).variant"
            size="sm"
            pill
          >
            {{ formatRemainingDays(row.remaining_days, row.is_overdue, row.status).text }}
          </BaseBadge>
        </div>
      </template>

      <template #cell-status="{ value }">
        <BaseBadge :variant="LOAN_STATUS_META[value]?.variant || 'secondary'" size="sm" pill>
          {{ LOAN_STATUS_META[value]?.label || value }}
        </BaseBadge>
      </template>

      <template #cell-fine_status="{ row }">
        <div class="fine-cell">
          <BaseBadge :variant="FINE_STATUS_META[row.fine_status]?.variant || 'secondary'" size="sm">
            {{ FINE_STATUS_META[row.fine_status]?.label || row.fine_status || "Tidak Ada" }}
          </BaseBadge>
          <small v-if="row.total_balance_fine_amount > 0" class="fine-balance">
            Sisa {{ formatCurrency(row.total_balance_fine_amount) }}
          </small>
        </div>
      </template>

      <template #cell-actions="{ row }">
        <div class="action-group">
          <BaseButton variant="ghost" size="sm" @click="openDetail(row)">Detail</BaseButton>
          <BaseButton
            v-if="row.status === 'requested'"
            variant="danger"
            size="sm"
            :loading="busyLoanId === row.id"
            @click="handleCancelLoan(row)"
          >
            Batalkan
          </BaseButton>
          <BaseButton
            v-if="canExtend(row)"
            variant="outline"
            size="sm"
            @click="openExtensionModal(row)"
          >
            Perpanjang
          </BaseButton>
          <BaseButton
            v-if="canDownloadReceipt(row)"
            variant="secondary"
            size="sm"
            :loading="downloadingLoanId === row.id"
            @click="handleDownloadReceipt(row)"
          >
            Bukti PDF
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

    <!-- Detail Modal -->
    <BaseModal
      v-model="detailModalOpen"
      :title="`Detail Pinjaman ${selectedLoan?.name || ''}`"
      width="lg"
    >
      <div v-if="detailLoading" class="modal-loading">Memuat detail transaksi...</div>
      <div v-else-if="selectedLoan" class="loan-detail">
        <dl class="detail-grid">
          <div>
            <dt>Status</dt>
            <dd>
              <BaseBadge
                :variant="LOAN_STATUS_META[selectedLoan.status]?.variant || 'secondary'"
                size="sm"
                pill
              >
                {{ LOAN_STATUS_META[selectedLoan.status]?.label || selectedLoan.status }}
              </BaseBadge>
            </dd>
          </div>
          <div>
            <dt>Durasi Kebijakan</dt>
            <dd>{{ selectedLoan.loan_duration_days || "—" }} hari (perpanjangan: {{ selectedLoan.extension_count ?? 0 }}x)</dd>
          </div>
          <div>
            <dt>Waktu Pengajuan</dt>
            <dd>{{ formatDateTime(selectedLoan.requested_at) }}</dd>
          </div>
          <div>
            <dt>Waktu Disetujui</dt>
            <dd>{{ formatDateTime(selectedLoan.approved_at) }}</dd>
          </div>
          <div>
            <dt>Waktu Checkout (Penyerahan)</dt>
            <dd>{{ formatDateTime(selectedLoan.checked_out_at) }}</dd>
          </div>
          <div>
            <dt>Tanggal Jatuh Tempo</dt>
            <dd>{{ formatDate(selectedLoan.due_date) }}</dd>
          </div>
          <div>
            <dt>Waktu Kembali</dt>
            <dd>{{ formatDateTime(selectedLoan.returned_at) }}</dd>
          </div>
          <div v-if="selectedLoan.rejection_reason" class="detail-full">
            <dt>Alasan Penolakan</dt>
            <dd class="text-danger">{{ selectedLoan.rejection_reason }}</dd>
          </div>
          <div v-if="selectedLoan.note" class="detail-full">
            <dt>Catatan</dt>
            <dd>{{ selectedLoan.note }}</dd>
          </div>
        </dl>

        <h4 class="section-subtitle">Daftar Eksemplar Buku</h4>
        <div class="items-list">
          <div v-for="item in selectedLoan.items || []" :key="item.id" class="item-row">
            <div>
              <strong>{{ item.book_title }}</strong>
              <small v-if="item.inventory_code">Kode Eksemplar: {{ item.inventory_code }}</small>
            </div>
            <div class="item-row__meta">
              <BaseBadge variant="secondary" size="sm">{{ item.status }}</BaseBadge>
              <span v-if="item.fine_amount > 0" class="fine-balance">
                Denda: {{ formatCurrency(item.fine_amount) }}
              </span>
            </div>
          </div>
        </div>

        <div
          v-if="selectedLoan.total_fine_amount > 0 || selectedLoan.total_estimated_loss > 0"
          class="finance-summary"
        >
          <div><span>Estimasi Kerugian</span><strong>{{ formatCurrency(selectedLoan.total_estimated_loss) }}</strong></div>
          <div><span>Denda Ditetapkan</span><strong>{{ formatCurrency(selectedLoan.total_fine_amount) }}</strong></div>
          <div><span>Sudah Dibayar</span><strong>{{ formatCurrency(selectedLoan.total_paid_fine_amount) }}</strong></div>
          <div><span>Sisa Tagihan</span><strong class="text-danger">{{ formatCurrency(selectedLoan.total_balance_fine_amount) }}</strong></div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="secondary" @click="detailModalOpen = false">Tutup</BaseButton>
        <BaseButton
          v-if="selectedLoan && canDownloadReceipt(selectedLoan)"
          variant="primary"
          :loading="downloadingLoanId === selectedLoan.id"
          @click="handleDownloadReceipt(selectedLoan)"
        >
          Unduh Bukti Peminjaman (PDF)
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Extension Request Modal -->
    <BaseModal v-model="extensionModalOpen" title="Ajukan Perpanjangan Pinjaman" width="sm">
      <div v-if="extensionTarget" class="extension-form">
        <p class="extension-info">
          Pinjaman <strong>{{ extensionTarget.name }}</strong> (jatuh tempo saat ini:
          <strong>{{ formatDate(extensionTarget.due_date) }}</strong>).
          Durasi perpanjangan sesuai kebijakan adalah <strong>{{ extensionDays }} hari</strong>
          (maksimal {{ maxExtensions }} kali perpanjangan) dan memerlukan persetujuan petugas.
        </p>
        <label class="field-label" for="extension-reason">Alasan Perpanjangan (wajib)</label>
        <textarea
          id="extension-reason"
          v-model="extensionReason"
          rows="3"
          class="reason-input"
          placeholder="Jelaskan alasan perpanjangan pinjaman..."
        />
      </div>

      <template #footer>
        <BaseButton variant="secondary" @click="extensionModalOpen = false">Batal</BaseButton>
        <BaseButton
          variant="primary"
          :loading="submittingExtension"
          :disabled="!extensionReason.trim() || submittingExtension"
          @click="submitExtension"
        >
          Kirim Permohonan
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.loans-tab { display: flex; flex-direction: column; gap: 16px; }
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
.loan-name-cell, .loan-items-cell, .due-cell, .fine-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.loan-name-cell small, .loan-items-cell small { color: #697b9a; font-size: 12px; }
.fine-balance, .text-danger { color: #b42318; font-weight: 600; font-size: 12px; }
.action-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.error-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.modal-loading { padding: 16px 0; color: #667085; font-size: 13px; }
.loan-detail { display: flex; flex-direction: column; gap: 16px; }
.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
  margin: 0;
}
.detail-grid dt { font-size: 12px; color: #667085; margin-bottom: 2px; }
.detail-grid dd { margin: 0; font-size: 13px; color: #1b2c50; font-weight: 500; }
.detail-full { grid-column: 1 / -1; }
.section-subtitle { margin: 4px 0 0; font-size: 14px; color: #1b2c50; }
.items-list { display: flex; flex-direction: column; gap: 8px; }
.item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e7ebf3;
  border-radius: 8px;
  background: #f9fafb;
}
.item-row small { display: block; color: #667085; font-size: 12px; }
.item-row__meta { display: flex; align-items: center; gap: 8px; }
.finance-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: #f8f9fc;
  border: 1px solid #e7ebf3;
}
.finance-summary div { display: flex; flex-direction: column; gap: 2px; }
.finance-summary span { font-size: 11px; color: #667085; }
.finance-summary strong { font-size: 14px; color: #1b2c50; }
.extension-form { display: flex; flex-direction: column; gap: 10px; }
.extension-info { margin: 0; font-size: 13px; color: #344054; line-height: 1.5; }
.field-label { font-size: 12px; font-weight: 600; color: #344054; }
.reason-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  font: inherit;
  font-size: 13px;
}

@media (max-width: 680px) {
  .detail-grid, .finance-summary { grid-template-columns: 1fr; }
}
</style>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BaseSelect from "@/components/common/BaseSelect.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import CooperativeStatusBadge from "../components/CooperativeStatusBadge.vue";
import { downloadOrderInvoicePdf, getOrders } from "../services/cooperative.service";
import {
  KOPERASI_STATUS_OPTIONS,
  extractApiErrorMessage,
  formatCurrency,
  formatDateTime,
  getPaymentMethodLabel,
} from "../utils/cooperative.formatters";

const orders = ref([]);
const metadata = ref(null);
const selectedStatus = ref("all");
const searchQuery = ref("");
const debouncedSearch = ref("");
const currentPage = ref(1);
const perPage = 15;

const loading = ref(false);
const errorMessage = ref("");
const isForbidden = ref(false);
const pdfError = ref("");
const downloadingId = ref(null);

let requestId = 0;
let searchTimer = null;

const columns = [
  { key: "name", label: "No. Pesanan" },
  { key: "date_order", label: "Tanggal" },
  { key: "invoice", label: "Invoice" },
  { key: "payment_method_choice", label: "Pembayaran" },
  { key: "koperasi_status", label: "Status" },
  { key: "amount_total", label: "Total", align: "right" },
  { key: "actions", label: "Aksi", align: "right" },
];

const hasActiveFilter = computed(
  () => selectedStatus.value !== "all" || Boolean(debouncedSearch.value.trim()),
);

async function loadOrders() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  isForbidden.value = false;

  try {
    const result = await getOrders({
      status: selectedStatus.value,
      search: debouncedSearch.value,
      page: currentPage.value,
      per_page: perPage,
    });
    if (id !== requestId) return;
    orders.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    isForbidden.value = error.response?.status === 403;
    errorMessage.value = extractApiErrorMessage(error, "Daftar pesanan koperasi gagal dimuat.");
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function handleStatusChange(value) {
  selectedStatus.value = value || "all";
  currentPage.value = 1;
}

function handleSearchInput(value) {
  searchQuery.value = value;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    debouncedSearch.value = value.trim();
    currentPage.value = 1;
  }, 350);
}

function handleSearchSubmit(value) {
  if (searchTimer) clearTimeout(searchTimer);
  debouncedSearch.value = String(value || "").trim();
  currentPage.value = 1;
}

function handleSearchClear() {
  if (searchTimer) clearTimeout(searchTimer);
  searchQuery.value = "";
  debouncedSearch.value = "";
  currentPage.value = 1;
}

function resetFilters() {
  if (searchTimer) clearTimeout(searchTimer);
  selectedStatus.value = "all";
  searchQuery.value = "";
  debouncedSearch.value = "";
  currentPage.value = 1;
}

function changePage(page) {
  if (page !== currentPage.value) {
    currentPage.value = page;
  }
}

async function handleDownloadPdf(order) {
  if (downloadingId.value !== null) return;
  pdfError.value = "";
  downloadingId.value = order.id;
  try {
    await downloadOrderInvoicePdf(order.id, order.invoice?.name || order.name);
  } catch (error) {
    pdfError.value = extractApiErrorMessage(error, "Invoice PDF gagal diunduh.");
  } finally {
    downloadingId.value = null;
  }
}

watch([selectedStatus, debouncedSearch, currentPage], loadOrders, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <DashboardLayout>
    <section class="kop-orders-page">
      <header class="kop-orders-page__header">
        <div>
          <span class="kop-eyebrow">KOPERASI SEKOLAH</span>
          <h1>Pesanan Koperasi Saya</h1>
          <p>Pantau status pembayaran, kesiapan barang, dan unduh Invoice resmi.</p>
        </div>

        <RouterLink :to="{ name: 'cooperative-catalog' }" class="kop-link-btn">
          <BaseButton variant="primary" size="sm">
            + Pesan dari Katalog
          </BaseButton>
        </RouterLink>
      </header>

      <BaseAlert
        v-if="pdfError"
        variant="danger"
        title="Gagal mengunduh Invoice PDF"
        dismissible
        @dismiss="pdfError = ''"
      >
        {{ pdfError }}
      </BaseAlert>

      <BaseCard padding="md">
        <template #header>
          <div>
            <h2>Riwayat Pesanan</h2>
            <p class="kop-muted">Seluruh pesanan koperasi yang terhubung ke akun siswa Anda.</p>
          </div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="loadOrders">
            Muat ulang
          </BaseButton>
        </template>

        <div class="kop-filters">
          <div class="kop-filters__search">
            <BaseSearch
              :model-value="searchQuery"
              placeholder="Cari nomor pesanan atau invoice..."
              aria-label="Cari pesanan koperasi"
              :disabled="isForbidden"
              @update:model-value="handleSearchInput"
              @search="handleSearchSubmit"
              @clear="handleSearchClear"
            />
          </div>
          <div class="kop-filters__status">
            <BaseSelect
              :model-value="selectedStatus"
              :options="KOPERASI_STATUS_OPTIONS"
              placeholder="Semua Status"
              :disabled="isForbidden"
              @update:model-value="handleStatusChange"
            />
          </div>
        </div>

        <BaseAlert
          v-if="errorMessage"
          :variant="isForbidden ? 'warning' : 'danger'"
          :title="isForbidden ? 'Akses Koperasi Dibatasi' : 'Pesanan gagal dimuat'"
        >
          <div class="kop-error-row">
            <span>{{ errorMessage }}</span>
            <BaseButton v-if="!isForbidden" size="sm" variant="outline" @click="loadOrders">
              Coba lagi
            </BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="kop-skeleton">
          <BaseSkeleton variant="rounded" height="72px" :count="4" />
        </div>

        <BaseEmptyState
          v-else-if="orders.length === 0"
          title="Belum ada pesanan koperasi"
          :description="
            hasActiveFilter
              ? 'Tidak ada pesanan yang cocok dengan filter status atau kata kunci pencarian.'
              : 'Anda belum pernah membuat pesanan di koperasi sekolah.'
          "
        >
          <template #action>
            <BaseButton v-if="hasActiveFilter" size="sm" variant="outline" @click="resetFilters">
              Reset Filter
            </BaseButton>
            <RouterLink v-else :to="{ name: 'cooperative-catalog' }" class="kop-link-btn">
              <BaseButton size="sm" variant="primary">
                Buka Katalog Koperasi
              </BaseButton>
            </RouterLink>
          </template>
        </BaseEmptyState>

        <template v-else>
          <BaseTable :columns="columns" :rows="orders" min-width="780px">
            <template #cell-name="{ row }">
              <div class="kop-order-name">
                <RouterLink
                  :to="{ name: 'cooperative-order-detail', params: { id: row.id } }"
                  class="kop-order-link"
                >
                  {{ row.name }}
                </RouterLink>
                <small>{{ row.item_count }} item</small>
              </div>
            </template>

            <template #cell-date_order="{ row }">
              {{ formatDateTime(row.date_order) }}
            </template>

            <template #cell-invoice="{ row }">
              <div v-if="row.invoice" class="kop-invoice-cell">
                <strong>{{ row.invoice.name }}</strong>
                <CooperativeStatusBadge kind="payment" :status="row.invoice.payment_state" size="sm" />
              </div>
              <span v-else class="kop-muted">—</span>
            </template>

            <template #cell-payment_method_choice="{ row }">
              {{ getPaymentMethodLabel(row.payment_method_choice) }}
            </template>

            <template #cell-koperasi_status="{ row }">
              <CooperativeStatusBadge :status="row.koperasi_status" size="sm" />
            </template>

            <template #cell-amount_total="{ row }">
              <strong>{{ formatCurrency(row.amount_total, row.currency) }}</strong>
            </template>

            <template #cell-actions="{ row }">
              <div class="kop-row-actions">
                <BaseButton
                  v-if="row.invoice?.state === 'posted' && (row.invoice?.pdf_url || row.invoice?.invoice_pdf_url)"
                  size="sm"
                  variant="outline"
                  :loading="downloadingId === row.id"
                  :disabled="downloadingId !== null && downloadingId !== row.id"
                  @click="handleDownloadPdf(row)"
                >
                  Unduh PDF
                </BaseButton>
                <RouterLink
                  :to="{ name: 'cooperative-order-detail', params: { id: row.id } }"
                  class="kop-link-btn"
                >
                  <BaseButton size="sm" variant="secondary">
                    Detail
                  </BaseButton>
                </RouterLink>
              </div>
            </template>
          </BaseTable>

          <BasePagination
            v-if="metadata && metadata.total > 0"
            class="kop-pagination"
            :model-value="currentPage"
            :total-items="metadata.total"
            :per-page="metadata.per_page"
            @page-change="changePage"
          />
        </template>
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.kop-orders-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.kop-orders-page__header {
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

.kop-orders-page__header h1 {
  margin: 8px 0 6px;
  color: #1b2c50;
  font: 800 24px "Plus Jakarta Sans", sans-serif;
}

.kop-orders-page__header p,
.kop-muted {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
  line-height: 1.6;
}

.kop-link-btn {
  text-decoration: none;
}

.kop-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  gap: 12px;
  margin-bottom: 18px;
}

.kop-error-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.kop-skeleton {
  display: grid;
  gap: 12px;
}

.kop-order-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.kop-order-link {
  color: #3157d5;
  font-weight: 700;
  text-decoration: none;
}

.kop-order-link:hover {
  text-decoration: underline;
}

.kop-order-name small {
  color: #718096;
  font-size: 11px;
}

.kop-invoice-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kop-invoice-cell strong {
  color: #1b2c50;
  font-size: 12px;
}

.kop-row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.kop-pagination {
  margin-top: 18px;
}

@media (max-width: 650px) {
  .kop-filters {
    grid-template-columns: 1fr;
  }
}
</style>

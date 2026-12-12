<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { useToastStore } from "@/stores/toast.store";
import {
  cancelLibraryReservation,
  extractErrorMessage,
  getMyLibraryReservations,
} from "../services/library.service";
import {
  formatDate,
  formatDateTime,
  RESERVATION_STATE_META,
} from "../utils/library.formatters";

const props = defineProps({
  refreshKey: {
    type: Number,
    default: 0,
  },
});

const toast = useToastStore();

const stateFilter = ref("");
const page = ref(1);
const reservations = ref([]);
const meta = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const cancellingId = ref(null);

let requestId = 0;

const columns = [
  { key: "name", label: "Nomor Reservasi" },
  { key: "book_title", label: "Judul Buku" },
  { key: "queue_position", label: "Antrean FIFO" },
  { key: "state", label: "Status" },
  { key: "expiry_date", label: "Batas Pengambilan" },
  { key: "actions", label: "Aksi" },
];

async function loadReservations() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getMyLibraryReservations({
      page: page.value,
      perPage: 20,
      state: stateFilter.value,
    });
    if (currentId !== requestId) return;
    reservations.value = result.data;
    meta.value = result.meta;
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value = extractErrorMessage(error, "Daftar reservasi FIFO gagal dimuat.");
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

async function handleCancel(row) {
  if (cancellingId.value !== null) return;
  if (!window.confirm(`Batalkan reservasi ${row.name || ""} untuk buku "${row.book_title}"?`)) {
    return;
  }
  cancellingId.value = row.id;
  try {
    await cancelLibraryReservation(row.id);
    toast.success("Reservasi berhasil dibatalkan.");
    await loadReservations();
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal membatalkan reservasi."));
  } finally {
    cancellingId.value = null;
  }
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadReservations();
}

watch(stateFilter, () => {
  page.value = 1;
  loadReservations();
});

watch(
  () => props.refreshKey,
  () => {
    page.value = 1;
    loadReservations();
  },
);

onMounted(loadReservations);
onBeforeUnmount(() => {
  requestId += 1;
});
</script>

<template>
  <div class="reservations-tab">
    <div class="tab-toolbar">
      <select v-model="stateFilter" class="filter-select" aria-label="Filter status reservasi">
        <option value="">Semua status reservasi</option>
        <option value="pending">Menunggu Antrean</option>
        <option value="approved">Siap Diambil</option>
        <option value="fulfilled">Dikonversi ke Pinjaman</option>
        <option value="expired">Kedaluwarsa</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
      <BaseButton variant="outline" size="sm" @click="loadReservations">Muat Ulang</BaseButton>
    </div>

    <BaseAlert v-if="errorMessage" variant="danger" title="Reservasi gagal dimuat">
      <div class="error-row">
        <span>{{ errorMessage }}</span>
        <BaseButton variant="outline" size="sm" @click="loadReservations">Coba lagi</BaseButton>
      </div>
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="reservations"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada reservasi buku pada akun Anda."
      min-width="760px"
    >
      <template #cell-name="{ row }">
        <div class="res-cell">
          <strong>{{ row.name || `#${row.id}` }}</strong>
          <small>Dipesan {{ formatDateTime(row.reserved_at) }}</small>
        </div>
      </template>

      <template #cell-book_title="{ row }">
        <div class="res-cell">
          <strong>{{ row.book_title || "—" }}</strong>
          <small v-if="row.note">{{ row.note }}</small>
        </div>
      </template>

      <template #cell-queue_position="{ row }">
        <BaseBadge v-if="row.state === 'pending' && row.queue_position" variant="info" size="sm" pill>
          Antrean #{{ row.queue_position }}
        </BaseBadge>
        <span v-else>—</span>
      </template>

      <template #cell-state="{ value }">
        <BaseBadge :variant="RESERVATION_STATE_META[value]?.variant || 'secondary'" size="sm" pill>
          {{ RESERVATION_STATE_META[value]?.label || value }}
        </BaseBadge>
      </template>

      <template #cell-expiry_date="{ row }">
        <div class="res-cell">
          <span>{{ row.expiry_date ? formatDate(row.expiry_date) : "—" }}</span>
          <small v-if="row.fulfilled_loan_id">Pinjaman #{{ row.fulfilled_loan_id }}</small>
        </div>
      </template>

      <template #cell-actions="{ row }">
        <BaseButton
          v-if="row.state === 'pending'"
          variant="danger"
          size="sm"
          :loading="cancellingId === row.id"
          @click="handleCancel(row)"
        >
          Batalkan
        </BaseButton>
        <span v-else class="muted">—</span>
      </template>
    </BaseTable>

    <BasePagination
      v-if="meta && meta.total > 0"
      :model-value="page"
      :total-items="meta.total"
      :per-page="meta.per_page"
      @page-change="onPageChange"
    />
  </div>
</template>

<style scoped>
.reservations-tab { display: flex; flex-direction: column; gap: 16px; }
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
.res-cell { display: flex; flex-direction: column; gap: 2px; }
.res-cell small { color: #697b9a; font-size: 12px; }
.error-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.muted { color: #98a2b3; }
</style>

<script setup>
/**
 * DORMANT TEMPLATE — Antrean Sirkulasi Petugas Perpustakaan.
 * Tidak diimpor atau di-mount pada UI aktif (operasional petugas saat ini berada di Odoo Backend).
 * Lihat src/modules/library/components/staff/README.md untuk panduan aktivasi.
 */
import { onMounted, ref } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import {
  approveLibraryLoan,
  extractErrorMessage,
  getLibraryStaffLoans,
  rejectLibraryLoan,
} from "../../services/library.service";
import { formatDate, LOAN_STATUS_META } from "../../utils/library.formatters";

const loans = ref([]);
const loading = ref(false);
const errorMessage = ref("");
const statusFilter = ref("requested");

const columns = [
  { key: "name", label: "Nomor Transaksi" },
  { key: "borrower_name", label: "Peminjam" },
  { key: "status", label: "Status" },
  { key: "due_date", label: "Jatuh Tempo" },
  { key: "actions", label: "Aksi Petugas" },
];

async function loadQueue() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getLibraryStaffLoans({ page: 1, perPage: 20, status: statusFilter.value });
    loans.value = result.data;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error, "Antrean sirkulasi gagal dimuat.");
  } finally {
    loading.value = false;
  }
}

async function handleApprove(loan) {
  await approveLibraryLoan(loan.id);
  await loadQueue();
}

async function handleReject(loan) {
  const reason = window.prompt("Masukkan alasan penolakan:");
  if (!reason?.trim()) return;
  await rejectLibraryLoan(loan.id, reason.trim());
  await loadQueue();
}

onMounted(loadQueue);
</script>

<template>
  <section class="staff-stub">
    <header class="staff-stub__header">
      <h2>Antrean Sirkulasi Petugas (Template Siaga)</h2>
      <BaseButton variant="outline" size="sm" @click="loadQueue">Muat Ulang</BaseButton>
    </header>

    <BaseAlert v-if="errorMessage" variant="danger" title="Gagal memuat antrean">
      {{ errorMessage }}
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="loans"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada antrean peminjaman pada filter ini."
    >
      <template #cell-status="{ value }">
        <BaseBadge :variant="LOAN_STATUS_META[value]?.variant || 'secondary'" size="sm" pill>
          {{ LOAN_STATUS_META[value]?.label || value }}
        </BaseBadge>
      </template>
      <template #cell-due_date="{ value }">{{ formatDate(value) }}</template>
      <template #cell-actions="{ row }">
        <div class="staff-stub__actions">
          <BaseButton v-if="row.status === 'requested'" variant="primary" size="sm" @click="handleApprove(row)">
            Setujui
          </BaseButton>
          <BaseButton v-if="row.status === 'requested'" variant="danger" size="sm" @click="handleReject(row)">
            Tolak
          </BaseButton>
        </div>
      </template>
    </BaseTable>
  </section>
</template>

<style scoped>
.staff-stub { display: flex; flex-direction: column; gap: 16px; }
.staff-stub__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.staff-stub__header h2 { margin: 0; font-size: 16px; color: #1b2c50; }
.staff-stub__actions { display: flex; gap: 6px; }
</style>

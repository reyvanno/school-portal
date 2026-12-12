<script setup>
/**
 * DORMANT TEMPLATE — Pengelolaan Tagihan Denda & Pencatatan Pembayaran Petugas.
 * Tidak diimpor atau di-mount pada UI aktif (operasional petugas saat ini berada di Odoo Backend).
 * Lihat src/modules/library/components/staff/README.md untuk panduan aktivasi.
 */
import { onMounted, ref } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { extractErrorMessage, getStaffFineInvoices } from "../../services/library.service";
import { formatCurrency, INVOICE_STATE_META } from "../../utils/library.formatters";

const invoices = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const columns = [
  { key: "invoice_number", label: "Nomor Tagihan" },
  { key: "borrower_name", label: "Peminjam" },
  { key: "total_assessed_amount", label: "Tagihan", align: "right" },
  { key: "paid_amount", label: "Dibayar", align: "right" },
  { key: "balance_amount", label: "Sisa", align: "right" },
  { key: "state", label: "Status" },
];

async function loadInvoices() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getStaffFineInvoices({ page: 1, perPage: 20 });
    invoices.value = result.data;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error, "Daftar tagihan denda petugas gagal dimuat.");
  } finally {
    loading.value = false;
  }
}

onMounted(loadInvoices);
</script>

<template>
  <section class="staff-stub">
    <header class="staff-stub__header">
      <h2>Tagihan & Pembayaran Denda (Template Siaga)</h2>
      <BaseButton variant="outline" size="sm" @click="loadInvoices">Muat Ulang</BaseButton>
    </header>

    <BaseAlert v-if="errorMessage" variant="danger" title="Gagal memuat tagihan">
      {{ errorMessage }}
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="invoices"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada tagihan denda tercatat."
    >
      <template #cell-total_assessed_amount="{ value }">{{ formatCurrency(value) }}</template>
      <template #cell-paid_amount="{ value }">{{ formatCurrency(value) }}</template>
      <template #cell-balance_amount="{ value }">{{ formatCurrency(value) }}</template>
      <template #cell-state="{ value }">
        <BaseBadge :variant="INVOICE_STATE_META[value]?.variant || 'secondary'" size="sm" pill>
          {{ INVOICE_STATE_META[value]?.label || value }}
        </BaseBadge>
      </template>
    </BaseTable>
  </section>
</template>

<style scoped>
.staff-stub { display: flex; flex-direction: column; gap: 16px; }
.staff-stub__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.staff-stub__header h2 { margin: 0; font-size: 16px; color: #1b2c50; }
</style>

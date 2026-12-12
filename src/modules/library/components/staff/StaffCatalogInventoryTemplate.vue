<script setup>
/**
 * DORMANT TEMPLATE — Inventaris Eksemplar & Ledger Insiden Rusak/Hilang.
 * Tidak diimpor atau di-mount pada UI aktif (operasional petugas saat ini berada di Odoo Backend).
 * Lihat src/modules/library/components/staff/README.md untuk panduan aktivasi.
 */
import { onMounted, ref } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import { extractErrorMessage, getLibraryIncidents } from "../../services/library.service";
import { formatCurrency, formatDate } from "../../utils/library.formatters";

const incidents = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const columns = [
  { key: "incident_date", label: "Tanggal Kejadian" },
  { key: "incident_type", label: "Jenis Insiden" },
  { key: "book_title", label: "Judul Buku" },
  { key: "inventory_code", label: "Kode Eksemplar" },
  { key: "estimated_loss", label: "Estimasi Kerugian", align: "right" },
  { key: "assessed_fine_amount", label: "Denda Ditetapkan", align: "right" },
];

async function loadIncidents() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getLibraryIncidents({ page: 1, perPage: 20 });
    incidents.value = result.data;
  } catch (error) {
    errorMessage.value = extractErrorMessage(error, "Data insiden inventaris gagal dimuat.");
  } finally {
    loading.value = false;
  }
}

onMounted(loadIncidents);
</script>

<template>
  <section class="staff-stub">
    <header class="staff-stub__header">
      <h2>Inventaris & Insiden Rusak/Hilang (Template Siaga)</h2>
      <BaseButton variant="outline" size="sm" @click="loadIncidents">Muat Ulang</BaseButton>
    </header>

    <BaseAlert v-if="errorMessage" variant="danger" title="Gagal memuat insiden">
      {{ errorMessage }}
    </BaseAlert>

    <BaseTable
      :columns="columns"
      :rows="incidents"
      :loading="loading"
      row-key="id"
      empty-text="Belum ada catatan insiden kerusakan atau kehilangan."
    >
      <template #cell-incident_date="{ value }">{{ formatDate(value) }}</template>
      <template #cell-estimated_loss="{ value }">{{ formatCurrency(value) }}</template>
      <template #cell-assessed_fine_amount="{ value }">{{ formatCurrency(value) }}</template>
    </BaseTable>
  </section>
</template>

<style scoped>
.staff-stub { display: flex; flex-direction: column; gap: 16px; }
.staff-stub__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.staff-stub__header h2 { margin: 0; font-size: 16px; color: #1b2c50; }
</style>

<script setup>
/**
 * DORMANT TEMPLATE — Laporan Operasional Periodik & Kebijakan Perpustakaan.
 * Tidak diimpor atau di-mount pada UI aktif (operasional petugas saat ini berada di Odoo Backend).
 * Lihat src/modules/library/components/staff/README.md untuk panduan aktivasi.
 */
import { onMounted, ref } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import { extractErrorMessage, getLibrarySummary } from "../../services/library.service";
import { formatCurrency } from "../../utils/library.formatters";

const summary = ref(null);
const loading = ref(false);
const errorMessage = ref("");

async function loadSummary() {
  loading.value = true;
  errorMessage.value = "";
  try {
    summary.value = await getLibrarySummary();
  } catch (error) {
    errorMessage.value = extractErrorMessage(error, "Ringkasan laporan perpustakaan gagal dimuat.");
  } finally {
    loading.value = false;
  }
}

onMounted(loadSummary);
</script>

<template>
  <section class="staff-stub">
    <header class="staff-stub__header">
      <h2>Laporan Operasional & Kebijakan (Template Siaga)</h2>
      <BaseButton variant="outline" size="sm" :loading="loading" @click="loadSummary">
        Muat Ulang
      </BaseButton>
    </header>

    <BaseAlert v-if="errorMessage" variant="danger" title="Gagal memuat laporan">
      {{ errorMessage }}
    </BaseAlert>

    <div v-if="summary" class="summary-grid">
      <article class="summary-card">
        <span>Total Transaksi</span>
        <strong>{{ summary.transaction_count ?? 0 }}</strong>
      </article>
      <article class="summary-card">
        <span>Penerimaan Denda</span>
        <strong>{{ formatCurrency(summary.details?.cash_collected_fines ?? 0) }}</strong>
      </article>
      <article class="summary-card">
        <span>Piutang Denda</span>
        <strong>{{ formatCurrency(summary.details?.outstanding_fine_receivables ?? 0) }}</strong>
      </article>
    </div>
  </section>
</template>

<style scoped>
.staff-stub { display: flex; flex-direction: column; gap: 16px; }
.staff-stub__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.staff-stub__header h2 { margin: 0; font-size: 16px; color: #1b2c50; }
.summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.summary-card { display: flex; flex-direction: column; gap: 6px; padding: 14px; border: 1px solid #e7ebf3; border-radius: 10px; background: #fff; }
.summary-card span { font-size: 12px; color: #667085; }
.summary-card strong { font-size: 18px; color: #1b2c50; }
</style>

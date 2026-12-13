<script setup>
import { onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { getMyFeeBills } from "../services/finance.service";

const bills = ref([]);
const metadata = ref(null);
const currentPage = ref(1);
const loading = ref(false);
const errorMessage = ref("");
const perPage = 20;
let requestId = 0;

const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const money = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value ?? 0);
const period = (bill) => `${monthNames[bill.period_month - 1]} ${bill.period_year}`;
const statusLabel = { unpaid: "Belum dibayar", partial: "Sebagian dibayar", paid: "Lunas", cancelled: "Dibatalkan" };
const billStateLabel = { draft: "Draft", open: "Diterbitkan", cancelled: "Dibatalkan" };

async function loadBills() {
  const id = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getMyFeeBills({ page: currentPage.value, perPage });
    if (id !== requestId) return;
    bills.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (id !== requestId) return;
    errorMessage.value = userFacingError(error, "Tagihan gagal dimuat.");
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function changePage(page) { if (page !== currentPage.value) currentPage.value = page; }
watch(currentPage, loadBills, { immediate: true });
onBeforeUnmount(() => { requestId++; });
</script>

<template>
  <DashboardLayout>
    <section class="finance-page">
      <header class="finance-page__header">
        <div><span class="finance-eyebrow">KEUANGAN</span><h1>Tagihan Sekolah</h1><p>Lihat tagihan, kewajiban, dan riwayat pembayaran yang terhubung ke akunmu.</p></div>
        <div v-if="metadata" class="finance-total"><strong>{{ metadata.total }}</strong><span>Tagihan</span></div>
      </header>
      <BaseAlert variant="info" title="Informasi tagihan">Infak atau biaya opsional tidak dihitung sebagai tunggakan wajib.</BaseAlert>
      <BaseCard>
        <template #header><div><h2>Daftar Tagihan</h2><p class="finance-muted">Tagihan yang tercatat untuk akunmu.</p></div><BaseButton variant="outline" size="sm" :loading="loading" @click="loadBills">Muat ulang</BaseButton></template>
        <BaseAlert v-if="errorMessage" variant="danger" title="Tagihan gagal dimuat"><div class="finance-error"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="loadBills">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loading" class="finance-skeleton"><BaseSkeleton variant="rounded" height="104px" :count="3" /></div>
        <BaseEmptyState v-else-if="metadata && metadata.total === 0" title="Belum ada tagihan" description="Belum ada tagihan sekolah yang diterbitkan untuk akunmu." />
        <div v-else-if="metadata" class="finance-list">
          <article v-for="bill in bills" :key="bill.id" class="finance-bill">
            <div class="finance-bill__main"><div class="finance-bill__title"><h3>{{ period(bill) }}</h3><span class="finance-chip" :class="`finance-chip--${bill.payment_status}`">{{ statusLabel[bill.payment_status] }}</span></div><p>Tagihan sekolah · {{ billStateLabel[bill.state] || "Status belum tersedia" }}</p><div class="finance-bill__meta"><span>Total {{ money(bill.total_amount) }}</span><span>Terbayar {{ money(bill.paid_amount) }}</span></div></div>
            <div class="finance-bill__balance"><span>Sisa kewajiban</span><strong>{{ money(bill.required_balance) }}</strong><small v-if="bill.arrears_amount > 0">Tunggakan {{ money(bill.arrears_amount) }}</small><small v-else>Tidak ada tunggakan wajib</small><RouterLink :to="{ name: 'finance-bill-detail', params: { id: bill.id } }">Detail tagihan →</RouterLink></div>
          </article>
        </div>
        <BasePagination v-if="metadata && metadata.total > 0 && !errorMessage" :model-value="currentPage" :total-items="metadata.total" :per-page="metadata.per_page" @page-change="changePage" />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.finance-page{display:flex;flex-direction:column;gap:20px;min-width:0}.finance-page__header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}.finance-eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.finance-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.finance-page__header p,.finance-muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.finance-total{display:flex;flex-direction:column;align-items:flex-end;color:#697b9a;font-size:12px}.finance-total strong{color:#1b2c50;font-size:25px}.finance-list,.finance-skeleton{display:grid;gap:12px}.finance-bill{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px;border:1px solid #e9edf4;border-radius:11px}.finance-bill__main{min-width:0}.finance-bill__title{display:flex;align-items:center;flex-wrap:wrap;gap:9px}.finance-bill h3{margin:0;color:#243653;font-size:14px;font-weight:700}.finance-bill__main>p{margin:7px 0;color:#718096;font-size:11px}.finance-bill__meta{display:flex;flex-wrap:wrap;gap:8px 14px;color:#718096;font-size:11px}.finance-bill__balance{display:flex;flex:0 0 180px;flex-direction:column;gap:4px;color:#718096;font-size:11px}.finance-bill__balance strong{color:#1b2c50;font-size:19px}.finance-bill__balance small{font-size:10px}.finance-bill__balance a{margin-top:5px;color:#3157d5;font-size:11px;font-weight:700;text-decoration:none}.finance-chip{display:inline-flex;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:700}.finance-chip--unpaid{background:#fff1f0;color:#b42318}.finance-chip--partial{background:#fffaeb;color:#b54708}.finance-chip--paid{background:#ecfdf3;color:#027a48}.finance-chip--cancelled{background:#f2f4f7;color:#475467}.finance-error{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:650px){.finance-page__header,.finance-bill{align-items:flex-start;flex-direction:column}.finance-total{align-items:flex-start}.finance-bill__balance{flex-basis:auto}.finance-error{align-items:flex-start;flex-direction:column}}
.finance-page { gap: 20px; }
.finance-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.finance-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.finance-list { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 13px; }
.finance-bill { min-height: 155px; padding: 20px; border-radius: 13px; background: #fff; }
@media(max-width:760px){.finance-list{grid-template-columns:1fr}}
</style>

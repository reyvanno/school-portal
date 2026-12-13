<script setup>
import { onBeforeUnmount, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { getMyFeeBill } from "../services/finance.service";

const route = useRoute();
const bill = ref(null);
const loading = ref(true);
const errorMessage = ref("");
let active = true;
const money = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value ?? 0);
const date = (value) => value ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(`${value}T00:00:00+07:00`)) : "—";
const paymentStatus = { posted: "Berhasil dicatat", reversed: "Dibalik" };

async function loadBill() {
  loading.value = true; errorMessage.value = "";
  try { const result = await getMyFeeBill(route.params.id); if (active) bill.value = result; }
  catch (error) { if (active) errorMessage.value = userFacingError(error, "Detail tagihan gagal dimuat."); }
  finally { if (active) loading.value = false; }
}
loadBill();
onBeforeUnmount(() => { active = false; });
</script>

<template>
  <DashboardLayout>
    <section class="finance-page">
      <header class="finance-page__header"><div><span class="finance-eyebrow">KEUANGAN</span><h1>Detail Tagihan</h1><p>Rincian kewajiban dan pembayaran untuk tagihan yang dipilih.</p></div><RouterLink class="finance-back" :to="{ name: 'finance-bills' }">← Kembali ke tagihan</RouterLink></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Detail tagihan gagal dimuat"><div class="finance-error"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="loadBill">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="finance-skeleton"><BaseSkeleton variant="rounded" height="130px" :count="2" /></div>
      <template v-else-if="bill">
        <BaseCard><template #header><div><h2>Ringkasan Tagihan</h2><p class="finance-muted">Periode {{ bill.period_month }}/{{ bill.period_year }}</p></div></template><div class="finance-summary"><div><span>Total tagihan</span><strong>{{ money(bill.total_amount) }}</strong></div><div><span>Sudah dibayar</span><strong>{{ money(bill.paid_amount) }}</strong></div><div><span>Sisa kewajiban wajib</span><strong>{{ money(bill.required_balance) }}</strong></div><div><span>Tunggakan wajib</span><strong>{{ money(bill.arrears_amount) }}</strong></div></div><p class="finance-muted">Sisa seluruh item: {{ money(bill.balance_amount) }} · Biaya opsional: {{ money(bill.optional_amount) }}</p></BaseCard>
        <BaseCard><template #header><div><h2>Rincian Item</h2><p class="finance-muted">Nominal, pembayaran, dan jatuh tempo.</p></div></template><div v-if="bill.lines.length" class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Item</th><th>Jenis</th><th>Nominal</th><th>Dibayar</th><th>Sisa</th><th>Jatuh tempo</th></tr></thead><tbody><tr v-for="line in bill.lines" :key="line.id"><td>{{ line.item_name }}</td><td>{{ line.required_charge ? 'Wajib' : 'Opsional' }}</td><td>{{ money(line.amount) }}</td><td>{{ money(line.paid_amount) }}</td><td>{{ money(line.balance_amount) }}</td><td>{{ date(line.due_date) }}</td></tr></tbody></table></div><BaseEmptyState v-else title="Tidak ada rincian item" description="Tagihan ini belum memiliki rincian item." /></BaseCard>
        <BaseCard><template #header><div><h2>Riwayat Pembayaran</h2><p class="finance-muted">Transaksi yang dibalik tetap dipertahankan sebagai histori.</p></div></template><div v-if="bill.payments.length" class="finance-payments"><article v-for="payment in bill.payments" :key="payment.id" class="finance-payment"><div><strong>{{ money(payment.amount) }}</strong><span>{{ date(payment.payment_date) }} · {{ payment.method === 'bank_transfer' ? 'Transfer bank' : 'Tunai' }}</span><small>Referensi: {{ payment.reference || '—' }} · {{ paymentStatus[payment.state] }}</small><small v-if="payment.reversal_reason">Alasan reversal: {{ payment.reversal_reason }}</small></div><RouterLink v-if="payment.receipt_id" :to="{ name: 'finance-receipt-detail', params: { id: payment.receipt_id } }">Lihat kuitansi →</RouterLink></article></div><BaseEmptyState v-else title="Belum ada pembayaran" description="Belum ada transaksi pembayaran yang tercatat untuk tagihan ini." /></BaseCard>
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.finance-page{display:flex;flex-direction:column;gap:18px;min-width:0}.finance-page__header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}.finance-eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.finance-page__header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.finance-page__header p,.finance-muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.finance-back{color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.finance-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}.finance-summary div{display:flex;flex-direction:column;gap:6px;padding:13px;border:1px solid #e9edf4;border-radius:10px}.finance-summary span,.finance-payment span,.finance-payment small{color:#718096;font-size:11px}.finance-summary strong{color:#1b2c50;font-size:17px}.finance-table-wrap{overflow-x:auto}.finance-table{width:100%;border-collapse:collapse;white-space:nowrap}.finance-table th,.finance-table td{padding:12px;text-align:left;border-bottom:1px solid #edf0f5;font-size:12px}.finance-table th{color:#718096;font-weight:700}.finance-table td{color:#344563}.finance-payments{display:grid;gap:10px}.finance-payment{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px;border:1px solid #e9edf4;border-radius:10px}.finance-payment>div{display:flex;flex-direction:column;gap:5px}.finance-payment strong{color:#1b2c50;font-size:15px}.finance-payment a{color:#3157d5;font-size:11px;font-weight:700;text-decoration:none}.finance-skeleton{display:grid;gap:12px}.finance-error{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:800px){.finance-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.finance-page__header,.finance-payment{align-items:flex-start;flex-direction:column}.finance-error{align-items:flex-start;flex-direction:column}}
.finance-page { gap: 20px; }
.finance-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.finance-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.finance-summary { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
.finance-summary div { min-height: 92px; justify-content: center; padding: 16px; border-color: #e1e8ed; border-radius: 11px; background: #fff; }
.finance-table-wrap { border: 1px solid #e1e8ed; border-radius: 12px; }
@media(max-width:680px){.finance-summary{grid-template-columns:1fr}}
</style>

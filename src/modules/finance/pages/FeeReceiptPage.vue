<script setup>
import { onBeforeUnmount, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { getMyFeeReceipt } from "../services/finance.service";

const route = useRoute();
const receipt = ref(null);
const loading = ref(true);
const errorMessage = ref("");
let active = true;
const money = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value ?? 0);
const issuedAt = (value) => {
  const parsed = typeof value === "string" ? new Date(value) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return "Tanggal penerbitan tidak valid";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(parsed);
};
async function loadReceipt() {
  loading.value = true; errorMessage.value = "";
  try { const result = await getMyFeeReceipt(route.params.id); if (active) receipt.value = result; }
  catch (error) { if (active) errorMessage.value = userFacingError(error, "Kuitansi gagal dimuat."); }
  finally { if (active) loading.value = false; }
}
loadReceipt();
onBeforeUnmount(() => { active = false; });
</script>

<template>
  <DashboardLayout>
    <section class="receipt-page"><header class="receipt-header"><div><span class="receipt-eyebrow">KEUANGAN</span><h1>Kuitansi Pembayaran</h1><p>Rincian transaksi pembayaran.</p></div><RouterLink :to="{ name: 'finance-bills' }">← Kembali</RouterLink></header>
      <BaseAlert v-if="errorMessage" variant="danger" title="Kuitansi gagal dimuat"><div class="receipt-error"><span>{{ errorMessage }}</span><BaseButton size="sm" variant="outline" @click="loadReceipt">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="receipt-skeleton"><BaseSkeleton variant="rounded" height="220px" /></div>
      <BaseCard v-else-if="receipt" class="receipt-card"><div class="receipt-brand"><div><span class="receipt-eyebrow">SCHOOL PORTAL</span><h2>Kuitansi</h2></div><strong>{{ receipt.number }}</strong></div><div class="receipt-amount"><span>Total pembayaran</span><strong>{{ money(receipt.payment.amount) }}</strong></div><dl><div><dt>Nomor kuitansi</dt><dd>{{ receipt.number }}</dd></div><div><dt>Tanggal diterbitkan</dt><dd>{{ issuedAt(receipt.issued_at) }}</dd></div><div><dt>Tanggal pembayaran</dt><dd>{{ receipt.payment.payment_date }}</dd></div><div><dt>Metode pembayaran</dt><dd>{{ receipt.payment.method === 'bank_transfer' ? 'Transfer bank' : 'Tunai' }}</dd></div><div><dt>Referensi</dt><dd>{{ receipt.payment.reference || '—' }}</dd></div><div><dt>Status transaksi</dt><dd>{{ receipt.payment.state === 'reversed' ? 'Dibalik' : 'Berhasil dicatat' }}</dd></div></dl><p class="receipt-note">Kuitansi ini merupakan tampilan informasi transaksi dari sistem. Untuk keperluan administrasi resmi, ikuti ketentuan sekolah.</p></BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.receipt-page{display:flex;flex-direction:column;gap:18px;max-width:900px}.receipt-header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}.receipt-eyebrow{color:#3157d5;font-size:11px;font-weight:800;letter-spacing:.12em}.receipt-header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.receipt-header p{margin:0;color:#697b9a;font-size:13px}.receipt-header>a{color:#3157d5;font-size:12px;font-weight:700;text-decoration:none}.receipt-card{padding:28px}.receipt-brand{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:20px;border-bottom:1px dashed #d9e0eb}.receipt-brand h2{margin:7px 0 0;color:#1b2c50;font-size:22px}.receipt-brand>strong{color:#344563;font-size:13px}.receipt-amount{display:flex;flex-direction:column;gap:6px;padding:24px 0;color:#718096;font-size:12px}.receipt-amount strong{color:#1b2c50;font-size:30px}.receipt-card dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:0}.receipt-card dl div{padding:12px;border:1px solid #edf0f5;border-radius:9px}.receipt-card dt{color:#718096;font-size:11px}.receipt-card dd{margin:6px 0 0;color:#344563;font-size:13px;font-weight:700}.receipt-note{margin:20px 0 0;color:#718096;font-size:11px;line-height:1.6}.receipt-skeleton{display:grid;gap:12px}.receipt-error{display:flex;align-items:center;justify-content:space-between;gap:12px}@media(max-width:600px){.receipt-header{align-items:flex-start;flex-direction:column}.receipt-card dl{grid-template-columns:1fr}.receipt-card{padding:18px}.receipt-error{align-items:flex-start;flex-direction:column}}
.receipt-page { gap: 20px; }
.receipt-header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.receipt-header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.receipt-card { max-width: 820px; margin-inline: auto; padding: clamp(22px,4vw,42px); border: 1px solid #dfe7ed; box-shadow: 0 8px 30px rgb(26 48 69 / 6%); }
@media print { .receipt-card { border: 0; box-shadow: none; } }
</style>

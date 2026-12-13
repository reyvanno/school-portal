<script setup>
import { userFacingError } from "@/utils/user-facing-error";
import { onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { getMyFeePayments } from "../services/finance.service";

const payments = ref([]);
const metadata = ref(null);
const currentPage = ref(1);
const loading = ref(false);
const errorMessage = ref("");
const perPage = 20;
let requestId = 0;

const money = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);

const date = (value) => {
  if (!value) return "—";
  const parsed = new Date(`${value}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
};

const methodLabel = {
  cash: "Tunai",
  bank_transfer: "Transfer bank",
};

const stateLabel = {
  posted: "Berhasil dicatat",
  reversed: "Dibalik",
};

async function loadPayments() {
  const activeRequestId = ++requestId;
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await getMyFeePayments({
      page: currentPage.value,
      perPage,
    });

    if (activeRequestId !== requestId) return;
    payments.value = response.data;
    metadata.value = response.meta;
  } catch (error) {
    if (activeRequestId !== requestId) return;
    console.error("Gagal memuat riwayat pembayaran:", error);
    errorMessage.value =
      userFacingError(error, "Riwayat pembayaran gagal dimuat.");
  } finally {
    if (activeRequestId === requestId) loading.value = false;
  }
}

function changePage(page) {
  if (page !== currentPage.value) currentPage.value = page;
}

watch(currentPage, loadPayments, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="payments-page">
      <header class="payments-page__header">
        <div>
          <span class="payments-page__eyebrow">KEUANGAN</span>
          <h1>Riwayat Pembayaran</h1>
          <p>Seluruh transaksi pembayaran yang tercatat untuk akun siswa aktif.</p>
        </div>
        <RouterLink :to="{ name: 'finance-bills' }">Lihat tagihan →</RouterLink>
      </header>

      <BaseAlert variant="info" title="Informasi transaksi">
        Riwayat ini berasal dari ledger tagihan sekolah berbasis item. Transaksi yang dibalik
        tetap ditampilkan sebagai bagian dari histori dan tidak dihapus.
      </BaseAlert>

      <BaseCard>
        <template #header>
          <div>
            <h2 class="payments-page__card-title">Semua Transaksi</h2>
            <p class="payments-page__muted">
              Riwayat pembayaran untuk akunmu.
            </p>
          </div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="loadPayments">
            Muat ulang
          </BaseButton>
        </template>

        <BaseAlert v-if="errorMessage" variant="danger" title="Riwayat gagal dimuat">
          <div class="payments-page__error">
            <span>{{ errorMessage }}</span>
            <BaseButton size="sm" variant="outline" @click="loadPayments">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="payments-page__skeleton">
          <BaseSkeleton variant="rounded" height="94px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="metadata && metadata.total === 0"
          title="Belum ada pembayaran"
          description="Belum ada transaksi pembayaran yang tercatat untuk akunmu."
        />

        <div v-else-if="metadata" class="payments-table-wrap" role="region" aria-label="Riwayat transaksi pembayaran" tabindex="0">
          <table class="payments-table">
            <thead><tr><th scope="col">Tanggal</th><th scope="col">Nominal</th><th scope="col">Transaksi</th><th scope="col">Metode</th><th scope="col">Status</th><th scope="col">Rincian</th></tr></thead>
            <tbody>
              <tr v-for="payment in payments" :key="payment.id">
                <td>{{ date(payment.payment_date) }}</td>
                <td><strong>{{ money(payment.amount) }}</strong></td>
                <td><span>Tagihan terkait</span><small>Referensi: {{ payment.reference || "—" }}</small><small v-if="payment.reversal_reason" class="payment-row__reversal">Alasan pembalikan: {{ payment.reversal_reason }}</small></td>
                <td>{{ methodLabel[payment.method] || payment.method }}</td>
                <td><span class="payment-row__status" :class="`payment-row__status--${payment.state}`">{{ stateLabel[payment.state] || payment.state }}</span></td>
                <td><div class="payment-row__actions"><RouterLink :to="{ name: 'finance-bill-detail', params: { id: payment.bill_id } }">Detail tagihan</RouterLink><RouterLink v-if="payment.receipt_id" :to="{ name: 'finance-receipt-detail', params: { id: payment.receipt_id } }">Lihat kuitansi</RouterLink><span v-else class="payment-row__no-receipt">Kuitansi belum tersedia</span></div></td>
              </tr>
            </tbody>
          </table>
        </div>

        <BasePagination
          v-if="metadata && metadata.total > 0 && !errorMessage"
          :model-value="currentPage"
          :total-items="metadata.total"
          :per-page="metadata.per_page"
          @page-change="changePage"
        />
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.payments-page { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.payments-page__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.payments-page__eyebrow { color: #3157d5; font-size: 11px; font-weight: 800; letter-spacing: .12em; }
.payments-page__header h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 24px 'Plus Jakarta Sans', sans-serif; }
.payments-page__header p, .payments-page__muted { margin: 0; color: #697b9a; font-size: 13px; line-height: 1.6; }
.payments-page__header>a { color: #3157d5; font-size: 12px; font-weight: 700; text-decoration: none; white-space: nowrap; }
.payments-page__card-title { margin: 0 0 5px; color: #243653; font-size: 15px; font-weight: 700; }
.payments-page__error { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.payments-page__skeleton { display: grid; gap: 12px; }
.payments-table-wrap{width:100%;overflow-x:auto;border:1px solid #e5eaf0;border-radius:11px;overscroll-behavior-x:contain}
.payments-table{width:100%;min-width:760px;border-collapse:collapse;text-align:left}
.payments-table th,.payments-table td{padding:13px 14px;border-bottom:1px solid #edf0f3;color:#526374;font-size:11px;vertical-align:top}
.payments-table th{background:#f4f7f9;color:#536678;font-size:10px;font-weight:750;white-space:nowrap}
.payments-table tbody tr:last-child td{border-bottom:0}
.payments-table tbody tr:hover td{background:#fafcfd}
.payments-table td strong{color:#24384c;font-size:12px;white-space:nowrap}
.payments-table td>span,.payments-table td>small{display:block}
.payments-table td small{margin-top:5px;color:#82909e;font-size:9px;overflow-wrap:anywhere}
.payment-row__status { padding: 4px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; }
.payment-row__status--posted { color: #027a48; background: #ecfdf3; }
.payment-row__status--reversed { color: #b42318; background: #fef3f2; }
.payment-row__reversal { color: #b42318 !important; }
.payment-row__actions { display: flex; flex-direction: column; align-items: flex-start; gap: 7px; }
.payment-row__actions a { color: #3157d5; font-size: 11px; font-weight: 700; text-decoration: none; }
.payment-row__no-receipt { color: #98a2b3; font-size: 10px; }
@media (max-width: 650px) {
  .payments-page__header { align-items: flex-start; flex-direction: column; }
  .payments-page__error { align-items: flex-start; flex-direction: column; }
}
.payments-page { gap: 20px; }
.payments-page__header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.payments-page__header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.payments-page .base-card { overflow: hidden; }
.payments-table-wrap { border: 1px solid #e1e8ed; border-radius: 12px; }
</style>

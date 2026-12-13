<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRoute } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { SPP_MOCK_ENABLED, getHomeroomSppBill, getHomeroomStudent } from "../services/homeroom.service";

const route = useRoute();
const bill = ref(null);
const studentName = ref("");
const loading = ref(false);
const error = ref("");
let requestId = 0;

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const STATUS = {
  unpaid: { label: "Belum dibayar", tone: "danger" },
  partial: { label: "Dibayar sebagian", tone: "warning" },
  paid: { label: "Lunas", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};
const statusInfo = computed(() => STATUS[bill.value?.payment_status] || { label: bill.value?.payment_status || "", tone: "neutral" });
const rupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const hasValue = (value) => value !== undefined && value !== null;
function formatDate(value) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

const displayName = computed(() => studentName.value || bill.value?.student_name || "");
const title = computed(() => (bill.value ? `${MONTHS[bill.value.period_month - 1]} ${bill.value.period_year}` : ""));
const showLate = computed(() => Boolean(bill.value?.overdue) && !["paid", "cancelled"].includes(bill.value?.payment_status));
const initials = computed(() => (displayName.value || "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S");

// Baris hanya ditampilkan bila backend mengirim nilainya; tidak ada angka yang dihitung ulang di sini.
const amountRows = computed(() => {
  const row = bill.value;
  if (!row) return [];
  return [
    { label: "Tagihan awal", value: hasValue(row.original_amount) ? rupiah(row.original_amount) : null },
    { label: "Diskon", value: hasValue(row.discount_amount) ? rupiah(row.discount_amount) : null },
    { label: "Total tagihan", value: rupiah(row.total_amount) },
    { label: "Sudah dibayar", value: rupiah(row.paid_amount) },
    { label: "Sisa tagihan", value: rupiah(row.balance_amount), strong: true },
  ].filter((item) => item.value !== null);
});
const placementRows = computed(() => {
  const row = bill.value;
  if (!row) return [];
  return [
    { label: "Penempatan siswa", value: hasValue(row.enrollment_id) ? `#${row.enrollment_id}` : null },
    { label: "Kelas", value: hasValue(row.class_id) ? `Kelas #${row.class_id}` : null },
    { label: "Tahun ajaran", value: hasValue(row.academic_year_id) ? `Tahun #${row.academic_year_id}` : null },
  ].filter((item) => item.value !== null);
});

async function load() {
  const request = ++requestId;
  loading.value = true; error.value = ""; bill.value = null; studentName.value = "";
  try {
    const result = await getHomeroomSppBill(route.params.id);
    if (request !== requestId) return;
    bill.value = result;
    if (!SPP_MOCK_ENABLED) getHomeroomStudent(result.student_id)
      .then((student) => { if (request === requestId) studentName.value = student.name || ""; })
      .catch((cause) => console.error("Gagal memuat nama siswa:", cause));
  } catch (cause) {
    if (request !== requestId) return;
    console.error("Gagal memuat detail tagihan SPP:", cause);
    error.value = cause.response?.data?.error?.message || cause.message || "Detail tagihan belum dapat dimuat.";
  } finally { if (request === requestId) loading.value = false; }
}

watch(() => route.params.id, load, { immediate: true });
onBeforeUnmount(() => { requestId++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <RouterLink to="/homeroom/spp" class="back-link">← Kembali ke SPP Kelas</RouterLink>
        <h1>Rincian Tagihan SPP</h1>
        <p>Informasi baca-saja sesuai hak akses Wali Kelas.</p>
      </header>

      <BaseAlert v-if="SPP_MOCK_ENABLED" variant="info" title="Mode data contoh">Rincian ini memakai data dummy sementara, bukan dari Odoo.</BaseAlert>
      <BaseAlert v-if="error" variant="danger" title="Detail tagihan tidak dapat dimuat"><div class="alert-row"><span>{{ error }}</span><BaseButton size="sm" variant="outline" @click="load">Coba lagi</BaseButton></div></BaseAlert>
      <div v-else-if="loading" class="skeletons"><BaseSkeleton variant="rounded" height="96px" /><BaseSkeleton variant="rounded" height="220px" /></div>

      <template v-else-if="bill">
        <section class="identity-card">
          <span class="identity-avatar" aria-hidden="true">{{ initials }}</span>
          <div class="identity-copy">
            <h2>{{ displayName || `Siswa #${bill.student_id}` }}</h2>
            <p>SPP {{ title }} · Jatuh tempo {{ formatDate(bill.due_date) }}</p>
          </div>
          <div class="identity-badges">
            <span class="badge" :class="`badge--${statusInfo.tone}`">{{ statusInfo.label }}</span>
            <span v-if="showLate" class="badge badge--danger">Terlambat</span>
          </div>
        </section>

        <BaseCard>
          <template #header><div><h2>Rincian nominal</h2><p class="muted">Angka diambil langsung dari backend.</p></div></template>
          <dl class="info-list">
            <div v-for="item in amountRows" :key="item.label" class="info-row"><dt>{{ item.label }}</dt><dd :class="{ 'info-row__strong': item.strong }">{{ item.value }}</dd></div>
          </dl>
        </BaseCard>

        <BaseCard v-if="placementRows.length">
          <template #header><div><h2>Data penempatan</h2></div></template>
          <dl class="info-list">
            <div v-for="item in placementRows" :key="item.label" class="info-row"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div>
          </dl>
        </BaseCard>
      </template>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header h1{margin:8px 0 0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.back-link{color:#1d4ed8;font-size:13px;font-weight:500;text-decoration:none}
.back-link:hover{text-decoration:underline}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}

.identity-card{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.identity-avatar{display:flex;align-items:center;justify-content:center;flex:0 0 56px;width:56px;height:56px;border-radius:50%;background:#2563eb;color:#fff;font-size:18px;font-weight:600}
.identity-copy{flex:1;min-width:0}
.identity-copy h2{margin:0;overflow:hidden;color:#0f172a;font-size:18px;font-weight:700;text-overflow:ellipsis}
.identity-copy p{margin:2px 0 0;color:#475569;font-size:14px}
.identity-badges{display:flex;gap:6px;flex-wrap:wrap}

.badge{display:inline-flex;padding:4px 12px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.badge--success{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.badge--warning{border-color:#fde68a;background:#fffbeb;color:#92400e}
.badge--danger{border-color:#fecaca;background:#fef2f2;color:#b91c1c}
.badge--neutral{border-color:#e2e8f0;background:#f1f5f9;color:#334155}

.info-list{display:grid;margin:0}
.info-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:14px}
.info-row:last-child{border-bottom:0}
.info-row dt{color:#64748b}
.info-row dd{margin:0;color:#0f172a;font-weight:500;text-align:right}
.info-row__strong{font-weight:700}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:16px}
@media(max-width:600px){.alert-row{align-items:flex-start;flex-direction:column}.identity-badges{order:3}}
</style>
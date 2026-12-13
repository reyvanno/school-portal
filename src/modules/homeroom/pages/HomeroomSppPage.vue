<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { SPP_MOCK_ENABLED, getAllHomeroomAssignments, getAllHomeroomStudents, getHomeroomSppBills, getHomeroomSppSummary } from "../services/homeroom.service";

const assignments = ref([]);
const loadingAssignments = ref(false);
const assignmentError = ref("");
const selectedClass = ref("");
const summary = ref(null);
const summaryLoading = ref(false);
const summaryError = ref("");
const bills = ref([]);
const meta = ref(null);
const billsLoading = ref(false);
const billsError = ref("");
const page = ref(1);
const names = ref(new Map());
const namesError = ref("");
let assignmentRequest = 0;
let summaryRequest = 0;
let billsRequest = 0;
let namesRequest = 0;

const classes = computed(() => [...new Set(assignments.value.map((item) => item.class_id))]);
const selectedAssignment = computed(() => {
  const matches = assignments.value.filter((item) => String(item.class_id) === selectedClass.value);
  return matches.find((item) => item.active !== false) || matches[0] || null;
});

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const STATUS = {
  unpaid: { label: "Belum dibayar", tone: "danger" },
  partial: { label: "Dibayar sebagian", tone: "warning" },
  paid: { label: "Lunas", tone: "success" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};
const statusInfo = (value) => STATUS[value] || { label: value, tone: "neutral" };
const rupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const period = (item) => `${MONTHS[item.period_month - 1]} ${item.period_year}`;
function formatDate(value) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
const counts = computed(() => summary.value?.status_counts || {});
const openCount = computed(() => (Number(counts.value.unpaid) || 0) + (Number(counts.value.partial) || 0));

// Ikon (gaya garis, 24x24) untuk kartu ringkasan. Konstanta statis.
const ICONS = {
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  bills: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  outstanding: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  open: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
};

async function loadAssignments() {
  const request = ++assignmentRequest;
  loadingAssignments.value = true; assignmentError.value = "";
  try {
    const result = await getAllHomeroomAssignments();
    if (request !== assignmentRequest) return;
    assignments.value = result;
    if (!classes.value.some((id) => String(id) === selectedClass.value)) {
      selectedClass.value = classes.value.length ? String(classes.value[0]) : "";
    }
  } catch (cause) {
    if (request !== assignmentRequest) return;
    console.error("Gagal memuat penugasan wali kelas:", cause);
    assignmentError.value = cause.response?.data?.error?.message || "Informasi kelas belum dapat dimuat. Coba lagi.";
  } finally { if (request === assignmentRequest) loadingAssignments.value = false; }
}

async function loadSummary() {
  const request = ++summaryRequest;
  summary.value = null; summaryError.value = "";
  if (!selectedClass.value) return;
  summaryLoading.value = true;
  try {
    const result = await getHomeroomSppSummary(Number(selectedClass.value));
    if (request === summaryRequest) summary.value = result;
  } catch (cause) {
    if (request !== summaryRequest) return;
    console.error("Gagal memuat ringkasan SPP kelas:", cause);
    summaryError.value = cause.response?.data?.error?.message || cause.message || "Ringkasan SPP belum dapat dimuat.";
  } finally { if (request === summaryRequest) summaryLoading.value = false; }
}

async function loadBills() {
  const request = ++billsRequest;
  bills.value = []; meta.value = null; billsError.value = "";
  if (!selectedClass.value) return;
  billsLoading.value = true;
  try {
    const result = await getHomeroomSppBills(Number(selectedClass.value), { page: page.value });
    if (request !== billsRequest) return;
    bills.value = result.data; meta.value = result.meta;
  } catch (cause) {
    if (request !== billsRequest) return;
    console.error("Gagal memuat tagihan SPP kelas:", cause);
    billsError.value = cause.response?.data?.error?.message || cause.message || "Tagihan SPP belum dapat dimuat.";
  } finally { if (request === billsRequest) billsLoading.value = false; }
}

async function loadNames() {
  const request = ++namesRequest;
  names.value = new Map(); namesError.value = "";
  const selected = selectedAssignment.value;
  if (!selected || SPP_MOCK_ENABLED) return;
  try {
    const students = await getAllHomeroomStudents({ classId: selected.class_id, academicYearId: selected.academic_year_id });
    if (request === namesRequest) names.value = new Map(students.map((student) => [Number(student.id), student.name]));
  } catch (cause) {
    if (request !== namesRequest) return;
    console.error("Gagal memuat nama siswa:", cause);
    namesError.value = "Nama siswa belum dapat dimuat; data tagihan tetap berasal dari backend.";
  }
}

function reload() { loadSummary(); loadNames(); loadBills(); }

watch(selectedClass, () => {
  const pageChanged = page.value !== 1;
  page.value = 1;
  loadSummary(); loadNames();
  if (!pageChanged) loadBills();
});
watch(page, loadBills);
loadAssignments();
onBeforeUnmount(() => { assignmentRequest++; summaryRequest++; billsRequest++; namesRequest++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <div>
          <h1>SPP Kelas</h1>
          <p>Ringkasan dan daftar tagihan SPP kelas binaan. Data hanya untuk dibaca.</p>
        </div>
        <BaseButton size="sm" variant="outline" :loading="loadingAssignments || summaryLoading || billsLoading" @click="loadAssignments().then(reload)">Muat ulang</BaseButton>
      </header>

      <BaseAlert v-if="SPP_MOCK_ENABLED" variant="info" title="Mode data contoh">Tabel dan ringkasan di halaman ini memakai data dummy sementara, bukan dari Odoo.</BaseAlert>
      <BaseAlert v-if="assignmentError" variant="danger" title="Kelas belum dapat dimuat"><div class="alert-row"><span>{{ assignmentError }}</span><BaseButton size="sm" variant="outline" @click="loadAssignments">Coba lagi</BaseButton></div></BaseAlert>
      <BaseAlert v-if="summaryError" variant="warning" title="Ringkasan SPP belum tersedia"><div class="alert-row"><span>{{ summaryError }}</span><BaseButton size="sm" variant="outline" @click="loadSummary">Coba lagi</BaseButton></div></BaseAlert>

      <section v-if="summary" class="stat-grid" aria-label="Ringkasan SPP kelas">
        <article class="stat-card">
          <span class="stat-icon stat-icon--blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.users"></svg></span>
          <div class="stat-copy"><p class="stat-label">Siswa</p><p class="stat-value">{{ summary.student_count }}</p><p class="stat-hint">Dalam ringkasan SPP kelas</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--slate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.bills"></svg></span>
          <div class="stat-copy"><p class="stat-label">Total tagihan</p><p class="stat-value">{{ summary.bill_count }}</p><p class="stat-hint">{{ counts.paid || 0 }} lunas</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon" :class="summary.outstanding_amount > 0 ? 'stat-icon--red' : 'stat-icon--green'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.outstanding"></svg></span>
          <div class="stat-copy"><p class="stat-label">Tunggakan</p><p class="stat-value">{{ rupiah(summary.outstanding_amount) }}</p><p class="stat-hint">Sisa yang belum dibayar</p></div>
        </article>
        <article class="stat-card">
          <span class="stat-icon stat-icon--amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ICONS.open"></svg></span>
          <div class="stat-copy"><p class="stat-label">Belum lunas</p><p class="stat-value">{{ openCount }}</p><p class="stat-hint">{{ counts.unpaid || 0 }} belum dibayar, {{ counts.partial || 0 }} sebagian</p></div>
        </article>
      </section>

      <BaseCard>
        <template #header><div><h2>Daftar tagihan</h2><p class="muted">Tagihan per siswa dan periode, sesuai data backend.</p></div></template>
        <div class="filters">
          <label>Kelas<select v-model="selectedClass" :disabled="loadingAssignments || !classes.length"><option value="" disabled>Pilih kelas</option><option v-for="id in classes" :key="id" :value="String(id)">Kelas #{{ id }}</option></select></label>
        </div>

        <BaseAlert v-if="billsError" variant="danger" title="Tagihan SPP belum tersedia"><div class="alert-row"><span>{{ billsError }}</span><BaseButton size="sm" variant="outline" @click="loadBills">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loadingAssignments || billsLoading" class="skeletons"><BaseSkeleton variant="rounded" height="56px" :count="4" /></div>
        <BaseEmptyState v-else-if="!assignmentError && !classes.length" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas yang dapat ditampilkan untuk akun ini." />
        <BaseEmptyState v-else-if="meta && meta.total === 0" title="Belum ada tagihan" description="Backend tidak mengembalikan tagihan SPP untuk kelas ini." />
        <template v-else-if="meta">
          <BaseAlert v-if="namesError" variant="warning" title="Nama siswa belum tersedia">{{ namesError }}</BaseAlert>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Siswa</th><th>Periode</th><th>Jatuh tempo</th><th class="num">Total</th><th class="num">Dibayar</th><th class="num">Sisa</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead>
              <tbody>
                <tr v-for="item in bills" :key="item.id">
                  <td data-label="Siswa" class="name-cell">{{ names.get(Number(item.student_id)) || item.student_name || `Siswa #${item.student_id}` }}</td>
                  <td data-label="Periode">{{ period(item) }}</td>
                  <td data-label="Jatuh tempo">{{ formatDate(item.due_date) }}</td>
                  <td data-label="Total" class="num">{{ rupiah(item.total_amount) }}</td>
                  <td data-label="Dibayar" class="num">{{ rupiah(item.paid_amount) }}</td>
                  <td data-label="Sisa" class="num"><strong>{{ rupiah(item.balance_amount) }}</strong></td>
                  <td data-label="Status"><span class="badge" :class="`badge--${statusInfo(item.payment_status).tone}`">{{ statusInfo(item.payment_status).label }}</span><span v-if="item.overdue && item.payment_status !== 'paid' && item.payment_status !== 'cancelled'" class="badge badge--danger badge--spaced">Terlambat</span></td>
                  <td class="action-cell"><RouterLink :to="{ name: 'homeroom-spp-detail', params: { id: item.id } }">Rincian <span aria-hidden="true">›</span></RouterLink></td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <BasePagination v-if="meta?.total > 0 && !billsError" :model-value="page" :total-items="meta.total" :per-page="meta.per_page" @page-change="page = $event" />
      </BaseCard>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}
.muted{margin:0;color:#64748b;font-size:13px;line-height:1.6}
:deep(.base-card__heading h2){margin:0 0 2px;color:#0f172a;font-size:16px;font-weight:600}

.stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.stat-card{display:flex;align-items:center;gap:16px;min-width:0;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.stat-icon{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:8px}
.stat-icon svg{width:20px;height:20px}
.stat-icon--blue{background:#dbeafe;color:#1d4ed8}
.stat-icon--green{background:#dcfce7;color:#15803d}
.stat-icon--red{background:#fee2e2;color:#b91c1c}
.stat-icon--amber{background:#fef3c7;color:#b45309}
.stat-icon--slate{background:#f1f5f9;color:#334155}
.stat-copy{min-width:0}
.stat-copy p{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stat-label{color:#64748b;font-size:14px}
.stat-value{color:#0f172a;font-size:20px;font-weight:700;line-height:1.4}
.stat-hint{color:#64748b;font-size:12px}

.filters{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.filters label{display:grid;gap:5px;min-width:200px;color:#64748b;font-size:12px;font-weight:500}
.filters select{min-height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px}

.table-wrap{width:100%;overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
table{width:100%;min-width:960px;border-collapse:collapse}
th,td{padding:12px 16px;text-align:left;font-size:14px;color:#475569}
th{background:#f8fafc;color:#64748b;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase}
tbody tr{border-top:1px solid #e2e8f0}
tbody tr:hover td{background:#f8fafc}
.name-cell{color:#0f172a;font-weight:500}
.num{text-align:right;white-space:nowrap}
td strong{color:#0f172a;font-weight:600}
.action-cell{text-align:right}
td a{color:#1d4ed8;font-weight:500;text-decoration:none;white-space:nowrap}
td a:hover{text-decoration:underline}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}

.badge{display:inline-block;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.badge--spaced{margin-left:6px}
.badge--success{border-color:#bbf7d0;background:#f0fdf4;color:#15803d}
.badge--warning{border-color:#fde68a;background:#fffbeb;color:#92400e}
.badge--danger{border-color:#fecaca;background:#fef2f2;color:#b91c1c}
.badge--neutral{border-color:#e2e8f0;background:#f1f5f9;color:#334155}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:8px}

@media(max-width:1100px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:720px){
  .alert-row{align-items:flex-start;flex-direction:column}
  .stat-grid{grid-template-columns:1fr}
  .filters,.filters label{width:100%}
  .table-wrap{overflow:visible;border:0;background:transparent}
  table{min-width:0}
  thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
  tbody,tr,td{display:block;width:100%}
  tr{margin-bottom:10px;padding:6px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
  tbody tr{border-top:1px solid #e2e8f0}
  td{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border:0;text-align:right}
  td::before{content:attr(data-label);color:#64748b;font-size:12px;text-align:left}
  tbody tr:hover td{background:transparent}
  .action-cell{justify-content:flex-end}
  .action-cell::before{content:none}
}
</style>
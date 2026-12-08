<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSearch from "@/components/common/BaseSearch.vue";
import BaseTable from "@/components/common/BaseTable.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import {
  getLibraryBooks,
  getLibrarySummary,
  getLibraryStaffLoans,
  getMyLibraryLoans,
  requestLibraryLoan,
} from "../services/library.service";

const auth = useAuthStore();
const canManageLibrary = computed(() =>
  auth.hasRole("library_staff") || auth.hasRole("system_admin"),
);
const canBorrow = computed(() =>
  ["student", "subject_teacher", "homeroom_teacher", "library_staff"]
    .some((role) => auth.hasRole(role)),
);
const canViewMyLoans = canBorrow;

const activeTab = ref("catalog");
const search = ref("");
const staffStatus = ref("");
const fineStatus = ref("");
const page = ref(1);
const books = ref([]);
const loans = ref([]);
const bookMeta = ref(null);
const loanMeta = ref(null);
const summary = ref(null);
const loading = ref(false);
const summaryLoading = ref(false);
const errorMessage = ref("");
const summaryError = ref("");
const statusMessage = ref("");
const submittingBookId = ref(null);
let requestId = 0;
let summaryRequestId = 0;
let searchTimer;

const bookColumns = [
  { key: "title", label: "Judul" },
  { key: "author", label: "Penulis" },
  { key: "publisher", label: "Penerbit" },
  { key: "publication_year", label: "Tahun" },
  { key: "available_copies", label: "Tersedia" },
  { key: "actions", label: "Aksi" },
];
const borrowerLoanColumns = [
  { key: "id", label: "ID Pinjaman" },
  { key: "requested_at", label: "Diajukan" },
  { key: "status", label: "Status" },
  { key: "items", label: "Jumlah buku" },
];
const staffLoanColumns = [
  { key: "name", label: "Nomor transaksi" },
  { key: "borrower_name", label: "Peminjam" },
  { key: "requested_at", label: "Tanggal pengajuan" },
  { key: "status", label: "Status" },
  { key: "due_date", label: "Batas pengembalian" },
  { key: "fine_status", label: "Denda" },
  { key: "items", label: "Jumlah buku" },
];

const statusLabels = {
  requested: "Menunggu persetujuan",
  approved: "Disetujui",
  borrowed: "Dipinjam",
  returned: "Dikembalikan",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};
const fineLabels = {
  none: "Tidak ada",
  unpaid: "Belum dibayar",
  paid: "Lunas",
};

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

async function loadSummary() {
  const currentId = ++summaryRequestId;
  summaryLoading.value = true;
  summaryError.value = "";
  try {
    const result = await getLibrarySummary();
    if (currentId !== summaryRequestId) return;
    summary.value = result;
  } catch (error) {
    if (currentId !== summaryRequestId) return;
    summary.value = null;
    summaryError.value =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      "Ringkasan perpustakaan gagal dimuat.";
  } finally {
    if (currentId === summaryRequestId) summaryLoading.value = false;
  }
}

async function loadData() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    let result;
    if (activeTab.value === "catalog") {
      result = await getLibraryBooks({ page: page.value, perPage: 20, search: search.value });
    } else if (activeTab.value === "my-loans") {
      result = await getMyLibraryLoans({ page: page.value, perPage: 20 });
    } else if (activeTab.value === "staff-loans" && canManageLibrary.value) {
      result = await getLibraryStaffLoans({
        page: page.value,
        perPage: 20,
        search: search.value,
        status: staffStatus.value || undefined,
        fineStatus: fineStatus.value || undefined,
      });
    } else {
      throw new Error("Akses ke bagian perpustakaan tidak tersedia untuk akun ini.");
    }

    if (currentId !== requestId) return;
    if (activeTab.value === "catalog") {
      books.value = result.data;
      bookMeta.value = result.meta;
    } else {
      loans.value = result.data;
      loanMeta.value = result.meta;
    }
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      "Data perpustakaan gagal dimuat.";
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

function selectTab(tab) {
  if (tab === "my-loans" && !canViewMyLoans.value) return;
  if (tab === "staff-loans" && !canManageLibrary.value) return;
  activeTab.value = tab;
  page.value = 1;
  errorMessage.value = "";
  statusMessage.value = "";
  loadData();
  if (tab === "staff-loans" && !summary.value && !summaryLoading.value) loadSummary();
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadData();
}

async function submitLoan(book) {
  if (!canBorrow.value || book.available_copies < 1 || submittingBookId.value !== null) return;
  if (!window.confirm(`Ajukan pinjaman untuk “${book.title}”?`)) return;

  submittingBookId.value = book.id;
  statusMessage.value = "";
  errorMessage.value = "";
  try {
    const loan = await requestLibraryLoan(book.id);
    statusMessage.value = `Pengajuan pinjaman #${loan.id} berhasil diterima API.`;
    await loadData();
  } catch (error) {
    errorMessage.value =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      "Pengajuan pinjaman gagal.";
  } finally {
    submittingBookId.value = null;
  }
}

watch([search, staffStatus, fineStatus], () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (!["catalog", "staff-loans"].includes(activeTab.value)) return;
    page.value = 1;
    loadData();
  }, 350);
});

onMounted(() => {
  loadData();
  if (canManageLibrary.value) loadSummary();
});
onBeforeUnmount(() => {
  clearTimeout(searchTimer);
  requestId += 1;
  summaryRequestId += 1;
});
</script>

<template>
  <DashboardLayout>
    <section class="library-page">
      <header>
        <span class="welcome-kicker">LAYANAN SEKOLAH</span>
        <h1>Perpustakaan</h1>
        <p>Katalog buku, peminjaman pribadi, dan pengelolaan transaksi sesuai hak akses akun.</p>
      </header>

      <div class="library-tabs" role="tablist" aria-label="Bagian perpustakaan">
        <button type="button" role="tab" :aria-selected="activeTab === 'catalog'" @click="selectTab('catalog')">Katalog buku</button>
        <button v-if="canViewMyLoans" type="button" role="tab" :aria-selected="activeTab === 'my-loans'" @click="selectTab('my-loans')">Pinjaman saya</button>
        <button v-if="canManageLibrary" type="button" role="tab" :aria-selected="activeTab === 'staff-loans'" @click="selectTab('staff-loans')">Kelola pinjaman</button>
      </div>

      <BaseAlert v-if="errorMessage" variant="danger" title="Data gagal dimuat">
        <div class="library-error"><span>{{ errorMessage }}</span><button type="button" @click="loadData">Coba lagi</button></div>
      </BaseAlert>
      <BaseAlert v-if="statusMessage" variant="success" title="Pengajuan diproses">{{ statusMessage }}</BaseAlert>

      <template v-if="activeTab === 'catalog'">
        <BaseSearch v-model="search" placeholder="Cari judul, penulis, atau ISBN" aria-label="Cari katalog buku" />
        <BaseTable :columns="bookColumns" :rows="books" :loading="loading" row-key="id" empty-text="Belum ada buku pada katalog." min-width="760px">
          <template #cell-title="{ row }">
            <div class="book-title">{{ row.title }}<small v-if="row.isbn">ISBN {{ row.isbn }}</small></div>
          </template>
          <template #cell-available_copies="{ row }">{{ row.available_copies }} / {{ row.total_copies }}</template>
          <template #cell-actions="{ row }">
            <button v-if="canBorrow" type="button" class="loan-button" :disabled="row.available_copies < 1 || submittingBookId !== null" @click="submitLoan(row)">
              {{ submittingBookId === row.id ? "Mengirim..." : "Ajukan pinjaman" }}
            </button>
            <span v-else>—</span>
          </template>
        </BaseTable>
        <BasePagination v-if="bookMeta && bookMeta.total > 0" :model-value="page" :total-items="bookMeta.total" :per-page="bookMeta.per_page" @page-change="onPageChange" />
      </template>

      <template v-else-if="activeTab === 'my-loans'">
        <BaseTable :columns="borrowerLoanColumns" :rows="loans" :loading="loading" row-key="id" empty-text="Belum ada pinjaman untuk akunmu." min-width="600px">
          <template #cell-requested_at="{ value }">{{ formatDateTime(value) }}</template>
          <template #cell-status="{ value }">{{ statusLabels[value] || value }}</template>
          <template #cell-items="{ value }">{{ value.length }}</template>
        </BaseTable>
        <BasePagination v-if="loanMeta && loanMeta.total > 0" :model-value="page" :total-items="loanMeta.total" :per-page="loanMeta.per_page" @page-change="onPageChange" />
      </template>

      <template v-else-if="activeTab === 'staff-loans' && canManageLibrary">
        <section class="library-summary" aria-label="Ringkasan perpustakaan">
          <BaseAlert v-if="summaryError" variant="danger" title="Ringkasan gagal dimuat">
            <div class="library-error"><span>{{ summaryError }}</span><button type="button" @click="loadSummary">Coba lagi</button></div>
          </BaseAlert>
          <div v-else-if="summaryLoading" class="summary-loading">Memuat ringkasan transaksi...</div>
          <template v-else-if="summary">
            <article class="summary-card"><span>Total transaksi</span><strong>{{ summary.transaction_count }}</strong></article>
            <article class="summary-card"><span>Menunggu persetujuan</span><strong>{{ summary.details.requested_count ?? "—" }}</strong></article>
            <article class="summary-card"><span>Sedang dipinjam</span><strong>{{ summary.details.borrowed_count ?? "—" }}</strong></article>
            <article class="summary-card"><span>Terlambat</span><strong>{{ summary.details.overdue_count ?? "—" }}</strong></article>
            <article class="summary-card"><span>Denda belum lunas</span><strong>{{ summary.details.unpaid_fines === undefined ? "—" : formatCurrency(summary.details.unpaid_fines) }}</strong></article>
          </template>
        </section>

        <div class="staff-filters">
          <BaseSearch v-model="search" placeholder="Cari nomor transaksi atau peminjam" aria-label="Cari transaksi pinjaman" />
          <select v-model="staffStatus" aria-label="Filter status pinjaman">
            <option value="">Semua status</option>
            <option value="requested">Menunggu persetujuan</option>
            <option value="approved">Disetujui</option>
            <option value="borrowed">Dipinjam</option>
            <option value="returned">Dikembalikan</option>
            <option value="rejected">Ditolak</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
          <select v-model="fineStatus" aria-label="Filter status denda">
            <option value="">Semua status denda</option>
            <option value="none">Tidak ada denda</option>
            <option value="unpaid">Belum dibayar</option>
            <option value="paid">Lunas</option>
          </select>
        </div>

        <BaseTable :columns="staffLoanColumns" :rows="loans" :loading="loading" row-key="id" empty-text="Belum ada transaksi peminjaman." min-width="980px">
          <template #cell-name="{ row }">{{ row.name || `#${row.id}` }}</template>
          <template #cell-borrower_name="{ value }">{{ value || "Peminjam tidak tersedia" }}</template>
          <template #cell-requested_at="{ value }">{{ formatDateTime(value) }}</template>
          <template #cell-status="{ value }">{{ statusLabels[value] || value }}</template>
          <template #cell-due_date="{ value }">{{ value || "—" }}</template>
          <template #cell-fine_status="{ value }">{{ fineLabels[value] || value || "—" }}</template>
          <template #cell-items="{ value }">{{ value.length }}</template>
        </BaseTable>
        <BasePagination v-if="loanMeta && loanMeta.total > 0" :model-value="page" :total-items="loanMeta.total" :per-page="loanMeta.per_page" @page-change="onPageChange" />
      </template>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.library-page { display: flex; flex-direction: column; gap: 20px; }
.library-page h1 { margin: 8px 0 6px; color: #1b2c50; font: 800 24px 'Plus Jakarta Sans', sans-serif; }
.library-page header p { margin: 0; color: #697b9a; font-size: 13px; }
.library-tabs { display: flex; gap: 8px; border-bottom: 1px solid #e9edf4; overflow-x: auto; }
.library-tabs button { padding: 10px 14px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: #667085; cursor: pointer; white-space: nowrap; }
.library-tabs button[aria-selected="true"] { border-bottom-color: #315fe8; color: #315fe8; font-weight: 700; }
.book-title { display: flex; flex-direction: column; gap: 3px; font-weight: 600; }
.book-title small { color: #697b9a; font-weight: 400; }
.library-error { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
.library-error button { border: 1px solid currentColor; border-radius: 6px; padding: 6px 10px; background: transparent; color: inherit; cursor: pointer; }
.loan-button { border: 0; border-radius: 7px; padding: 8px 10px; background: #315fe8; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
.loan-button:disabled { background: #c7d2e8; cursor: not-allowed; }
.library-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.summary-card { display: flex; min-height: 86px; flex-direction: column; justify-content: space-between; gap: 12px; padding: 15px; border: 1px solid #e9edf4; border-radius: 10px; background: #fff; }
.summary-card span { color: #697b9a; font-size: 12px; }
.summary-card strong { color: #1e2d4a; font-size: 20px; }
.summary-loading { grid-column: 1 / -1; color: #697b9a; font-size: 13px; }
.staff-filters { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(170px, 220px) minmax(170px, 220px); gap: 12px; }
.staff-filters select { min-height: 40px; padding: 0 10px; border: 1px solid #d0d5dd; border-radius: 8px; background: #fff; color: #344054; font: inherit; }
@media (max-width: 760px) { .staff-filters { grid-template-columns: 1fr; } }
</style>

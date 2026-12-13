<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseTabs from "@/components/common/BaseTabs.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import LibraryCatalogTab from "../components/LibraryCatalogTab.vue";
import LibraryMyFinesTab from "../components/LibraryMyFinesTab.vue";
import LibraryMyLoansTab from "../components/LibraryMyLoansTab.vue";
import LibraryMyReservationsTab from "../components/LibraryMyReservationsTab.vue";
import LibraryNotificationsTab from "../components/LibraryNotificationsTab.vue";
import {
  extractErrorMessage,
  getLibraryPolicy,
  getMyLibraryNotifications,
} from "../services/library.service";
import { formatCurrency } from "../utils/library.formatters";

const TAB_ROUTES = {
  catalog: "/library",
  "my-loans": "/library/loans",
  "my-reservations": "/library/reservations",
  "my-fines": "/library/fines",
  notifications: "/library/notifications",
};

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const activeTab = computed({
  get: () => route.meta?.libraryTab || "catalog",
  set: (tab) => {
    const targetPath = TAB_ROUTES[tab] || "/library";
    if (route.path !== targetPath) {
      router.push(targetPath);
    }
  },
});

const policy = ref(null);
const policyError = ref("");
const unreadCount = ref(0);
const loansRefreshKey = ref(0);
const reservationsRefreshKey = ref(0);

let policyRequestId = 0;
let unreadRequestId = 0;

const isTeacher = computed(
  () => auth.hasRole("subject_teacher") || auth.hasRole("homeroom_teacher"),
);

const borrowerDurationDays = computed(() => {
  if (!policy.value) return null;
  return isTeacher.value
    ? policy.value.teacher_loan_duration_days
    : policy.value.loan_duration_days;
});

const tabs = computed(() => [
  { value: "catalog", label: "Katalog Buku" },
  { value: "my-loans", label: "Pinjaman Saya" },
  { value: "my-reservations", label: "Reservasi FIFO" },
  { value: "my-fines", label: "Tagihan & Denda" },
  {
    value: "notifications",
    label: "Notifikasi",
    count: unreadCount.value > 0 ? unreadCount.value : undefined,
  },
]);

async function loadPolicy() {
  const currentId = ++policyRequestId;
  policyError.value = "";
  try {
    const data = await getLibraryPolicy();
    if (currentId !== policyRequestId) return;
    policy.value = data;
  } catch (error) {
    if (currentId !== policyRequestId) return;
    policyError.value = extractErrorMessage(error, "Kebijakan perpustakaan gagal dimuat.");
  }
}

async function loadUnreadCount() {
  const currentId = ++unreadRequestId;
  try {
    const result = await getMyLibraryNotifications({
      page: 1,
      perPage: 1,
      unreadOnly: true,
    });
    if (currentId !== unreadRequestId) return;
    unreadCount.value = result.meta?.total ?? 0;
  } catch {
    // Badge notifikasi bersifat non-blocking jika gagal dimuat.
  }
}

function handleLoanCreated() {
  loansRefreshKey.value += 1;
  activeTab.value = "my-loans";
}

function handleReservationCreated() {
  reservationsRefreshKey.value += 1;
  activeTab.value = "my-reservations";
}

function handleUnreadChanged(nextCount) {
  if (typeof nextCount === "number") {
    unreadCount.value = nextCount;
  } else {
    loadUnreadCount();
  }
}

onMounted(() => {
  loadPolicy();
  loadUnreadCount();
});

onBeforeUnmount(() => {
  policyRequestId += 1;
  unreadRequestId += 1;
});
</script>

<template>
  <DashboardLayout>
    <section class="library-page">
      <header class="library-header">
        <span class="welcome-kicker">LAYANAN SEKOLAH</span>
        <h1>Perpustakaan</h1>
        <p>
          Jelajahi katalog buku, ajukan peminjaman atau reservasi FIFO, pantau jatuh tempo, dan unduh bukti dokumen resmi.
        </p>
      </header>

      <!-- Active Policy Strip -->
      <section v-if="policy" class="policy-strip" aria-label="Kebijakan peminjaman perpustakaan">
        <article class="policy-card">
          <span>Durasi Pinjaman ({{ isTeacher ? "Guru" : "Siswa" }})</span>
          <strong>{{ borrowerDurationDays }} hari</strong>
          <small>Dihitung sejak penyerahan fisik (checkout)</small>
        </article>
        <article class="policy-card">
          <span>Batas Perpanjangan</span>
          <strong>Maks. {{ policy.max_extensions }}x ({{ policy.extension_duration_days }} hari)</strong>
          <small>Melalui persetujuan petugas</small>
        </article>
        <article class="policy-card">
          <span>Tarif Denda Keterlambatan</span>
          <strong>{{ formatCurrency(policy.daily_late_fine_rate) }} / hari</strong>
          <small>Per eksemplar terlambat</small>
        </article>
        <article class="policy-card">
          <span>Batas Ambil Reservasi</span>
          <strong>{{ policy.reservation_pickup_expiry_days }} hari</strong>
          <small>Setelah status Siap Diambil</small>
        </article>
      </section>

      <BaseAlert v-else-if="policyError" variant="warning" title="Informasi kebijakan belum tersedia">
        {{ policyError }}
      </BaseAlert>

      <!-- Unread Due-Date / Reservation Alert -->
      <BaseAlert
        v-if="unreadCount > 0 && activeTab !== 'notifications'"
        variant="info"
        title="Pengingat Perpustakaan"
      >
        <div class="alert-row">
          <span>Anda memiliki <strong>{{ unreadCount }}</strong> notifikasi jatuh tempo atau reservasi yang belum dibaca.</span>
          <BaseButton variant="outline" size="sm" @click="activeTab = 'notifications'">
            Lihat Notifikasi
          </BaseButton>
        </div>
      </BaseAlert>

      <BaseTabs v-model="activeTab" :tabs="tabs" variant="underline" />

      <div class="library-content" :id="`tab-panel-${activeTab}`" role="tabpanel">
        <LibraryCatalogTab
          v-if="activeTab === 'catalog'"
          @loan-created="handleLoanCreated"
          @reservation-created="handleReservationCreated"
        />
        <LibraryMyLoansTab
          v-else-if="activeTab === 'my-loans'"
          :policy="policy"
          :refresh-key="loansRefreshKey"
        />
        <LibraryMyReservationsTab
          v-else-if="activeTab === 'my-reservations'"
          :refresh-key="reservationsRefreshKey"
        />
        <LibraryMyFinesTab v-else-if="activeTab === 'my-fines'" />
        <LibraryNotificationsTab
          v-else-if="activeTab === 'notifications'"
          @unread-changed="handleUnreadChanged"
        />
      </div>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.library-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.library-header h1 {
  margin: 8px 0 6px;
  color: #1b2c50;
  font: 800 24px "Plus Jakarta Sans", sans-serif;
}
.library-header p {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
}
.policy-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}
.policy-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  border: 1px solid #e7ebf3;
  border-radius: 12px;
  background: #fff;
}
.policy-card span {
  font-size: 12px;
  color: #667085;
}
.policy-card strong {
  font-size: 17px;
  color: #1b2c50;
  font-weight: 700;
}
.policy-card small {
  font-size: 11px;
  color: #98a2b3;
}
.alert-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.library-content {
  min-height: 240px;
}
</style>

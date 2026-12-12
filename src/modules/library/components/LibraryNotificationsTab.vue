<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseBadge from "@/components/common/BaseBadge.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import { useToastStore } from "@/stores/toast.store";
import {
  extractErrorMessage,
  getMyLibraryNotifications,
  markLibraryNotificationRead,
} from "../services/library.service";
import {
  formatDate,
  formatDateTime,
  NOTIFICATION_TYPE_META,
} from "../utils/library.formatters";

const emit = defineEmits(["unread-changed"]);

const toast = useToastStore();

const unreadOnly = ref(false);
const page = ref(1);
const notifications = ref([]);
const meta = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const markingId = ref(null);

let requestId = 0;

async function loadNotifications() {
  const currentId = ++requestId;
  loading.value = true;
  errorMessage.value = "";
  try {
    const result = await getMyLibraryNotifications({
      page: page.value,
      perPage: 20,
      unreadOnly: unreadOnly.value,
    });
    if (currentId !== requestId) return;
    notifications.value = result.data;
    meta.value = result.meta;
    if (unreadOnly.value) {
      emit("unread-changed", result.meta.total);
    } else {
      const unreadInPage = result.data.filter((item) => !item.is_read).length;
      if (result.meta.total <= result.meta.per_page) {
        emit("unread-changed", unreadInPage);
      }
    }
  } catch (error) {
    if (currentId !== requestId) return;
    errorMessage.value = extractErrorMessage(error, "Notifikasi perpustakaan gagal dimuat.");
  } finally {
    if (currentId === requestId) loading.value = false;
  }
}

async function handleMarkRead(item) {
  if (item.is_read || markingId.value !== null) return;
  markingId.value = item.id;
  try {
    const updated = await markLibraryNotificationRead(item.id);
    notifications.value = notifications.value.map((row) =>
      row.id === item.id ? { ...row, is_read: true, read_at: updated?.read_at || row.read_at } : row,
    );
    if (unreadOnly.value) {
      await loadNotifications();
    } else {
      emit("unread-changed");
    }
    toast.success("Notifikasi ditandai sudah dibaca.");
  } catch (error) {
    toast.error(extractErrorMessage(error, "Gagal menandai notifikasi."));
  } finally {
    markingId.value = null;
  }
}

function onPageChange(nextPage) {
  page.value = nextPage;
  loadNotifications();
}

watch(unreadOnly, () => {
  page.value = 1;
  loadNotifications();
});

onMounted(loadNotifications);
onBeforeUnmount(() => {
  requestId += 1;
});
</script>

<template>
  <div class="notifications-tab">
    <div class="tab-toolbar">
      <div class="filter-pills">
        <BaseButton
          :variant="!unreadOnly ? 'primary' : 'outline'"
          size="sm"
          @click="unreadOnly = false"
        >
          Semua Notifikasi
        </BaseButton>
        <BaseButton
          :variant="unreadOnly ? 'primary' : 'outline'"
          size="sm"
          @click="unreadOnly = true"
        >
          Belum Dibaca
        </BaseButton>
      </div>
      <BaseButton variant="outline" size="sm" @click="loadNotifications">Muat Ulang</BaseButton>
    </div>

    <BaseAlert v-if="errorMessage" variant="danger" title="Notifikasi gagal dimuat">
      <div class="error-row">
        <span>{{ errorMessage }}</span>
        <BaseButton variant="outline" size="sm" @click="loadNotifications">Coba lagi</BaseButton>
      </div>
    </BaseAlert>

    <div v-if="loading" class="loading-box">Memuat notifikasi jatuh tempo...</div>

    <BaseEmptyState
      v-else-if="!notifications.length"
      title="Tidak ada notifikasi"
      :description="unreadOnly
        ? 'Semua notifikasi perpustakaan sudah dibaca.'
        : 'Belum ada pengingat H-3, H-1, keterlambatan, atau reservasi siap ambil.'"
    />

    <ul v-else class="notif-list">
      <li
        v-for="item in notifications"
        :key="item.id"
        class="notif-card"
        :class="{ 'notif-card--unread': !item.is_read }"
      >
        <div class="notif-card__top">
          <div class="notif-card__badges">
            <BaseBadge
              :variant="NOTIFICATION_TYPE_META[item.notification_type]?.variant || 'info'"
              size="sm"
              pill
            >
              {{ NOTIFICATION_TYPE_META[item.notification_type]?.label || item.notification_type }}
            </BaseBadge>
            <BaseBadge v-if="!item.is_read" variant="primary" size="sm" dot>
              Baru
            </BaseBadge>
            <span v-if="item.loan_name" class="notif-ref">{{ item.loan_name }}</span>
          </div>
          <span class="notif-date">
            {{ item.due_date ? `Jatuh tempo: ${formatDate(item.due_date)}` : formatDate(item.target_date) }}
          </span>
        </div>

        <h4 class="notif-card__title">{{ item.title }}</h4>
        <p class="notif-card__message">{{ item.message }}</p>

        <div class="notif-card__footer">
          <small v-if="item.is_read && item.read_at">
            Dibaca {{ formatDateTime(item.read_at) }}
          </small>
          <small v-else-if="item.remaining_days !== null && item.remaining_days !== undefined">
            {{ item.remaining_days < 0 ? `Terlambat ${Math.abs(item.remaining_days)} hari` : `Sisa ${item.remaining_days} hari` }}
          </small>
          <span v-else />

          <BaseButton
            v-if="!item.is_read"
            variant="outline"
            size="sm"
            :loading="markingId === item.id"
            @click="handleMarkRead(item)"
          >
            Tandai Dibaca
          </BaseButton>
        </div>
      </li>
    </ul>

    <BasePagination
      v-if="meta && meta.total > 0"
      :model-value="page"
      :total-items="meta.total"
      :per-page="meta.per_page"
      @page-change="onPageChange"
    />
  </div>
</template>

<style scoped>
.notifications-tab { display: flex; flex-direction: column; gap: 16px; }
.tab-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.filter-pills { display: flex; align-items: center; gap: 8px; }
.error-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.loading-box { padding: 32px; text-align: center; color: #667085; font-size: 13px; border: 1px solid #e7ebf3; border-radius: 12px; background: #fff; }
.notif-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.notif-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid #e7ebf3;
  border-radius: 12px;
  background: #fff;
}
.notif-card--unread {
  border-color: #b2ccff;
  background: #f8faff;
}
.notif-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.notif-card__badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.notif-ref { font-size: 12px; font-weight: 600; color: #344054; }
.notif-date { font-size: 12px; color: #667085; }
.notif-card__title { margin: 0; font-size: 14px; font-weight: 700; color: #1b2c50; }
.notif-card__message { margin: 0; font-size: 13px; color: #475467; line-height: 1.5; }
.notif-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 4px;
}
.notif-card__footer small { color: #667085; font-size: 12px; }
</style>

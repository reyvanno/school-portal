<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useNotificationsStore } from "@/stores/notifications.store";

const emit = defineEmits(["open"]);

const route = useRoute();
const router = useRouter();
const notifications = useNotificationsStore();

const panelOpen = ref(false);
const activeFilter = ref("all");

const filterTabs = [
  { key: "all", label: "Semua" },
  { key: "priority", label: "Prioritas" },
  { key: "library", label: "Perpustakaan" },
  { key: "other", label: "Lainnya" },
];

const filteredItems = computed(() => {
  const list = notifications.items;
  if (activeFilter.value === "priority") {
    return list.filter((item) => item.priority <= 2);
  }
  if (activeFilter.value === "library") {
    return list.filter((item) => item.module === "library");
  }
  if (activeFilter.value === "other") {
    return list.filter((item) => item.module !== "library");
  }
  return list;
});

const badgeText = computed(() => {
  const count = notifications.badgeCount;
  if (count <= 0) return "";
  return count > 99 ? "99+" : String(count);
});

function closePanel() {
  panelOpen.value = false;
}

function togglePanel() {
  const next = !panelOpen.value;
  panelOpen.value = next;
  if (next) {
    emit("open");
    notifications.refreshNotifications();
  }
}

async function handleSelectItem(item) {
  if (!item.persistent && !item.isRead) {
    notifications.markAsRead(item);
  }
  closePanel();
  if (item.to) {
    await router.push(item.to);
  }
}

function handleRefresh() {
  notifications.refreshNotifications({ force: true });
}

function handleMarkAllRead() {
  notifications.markAllInfoRead();
}

function handleDocumentClick(event) {
  if (!event.target.closest?.(".notif-bell")) {
    closePanel();
  }
}

function handleKeydown(event) {
  if (event.key === "Escape") {
    closePanel();
  }
}

watch(() => route.fullPath, closePanel);

onMounted(() => {
  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleDocumentClick);
  document.removeEventListener("keydown", handleKeydown);
});

defineExpose({ closePanel });
</script>

<template>
  <div class="notif-bell">
    <button
      type="button"
      class="notif-bell__trigger"
      :class="{ 'notif-bell__trigger--open': panelOpen }"
      :aria-expanded="panelOpen"
      aria-haspopup="dialog"
      aria-label="Notifikasi"
      @click="togglePanel"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9"
        />
      </svg>
      <span
        v-if="badgeText"
        class="notif-bell__badge"
        :class="{ 'notif-bell__badge--critical': notifications.hasPriorityOne }"
      >
        {{ badgeText }}
      </span>
    </button>

    <section
      v-if="panelOpen"
      class="notif-panel"
      role="dialog"
      aria-label="Daftar Notifikasi"
    >
      <header class="notif-panel__header">
        <div>
          <strong>Notifikasi</strong>
          <span>
            {{
              notifications.badgeCount > 0
                ? `${notifications.badgeCount} perlu perhatian`
                : "Semua terkendali"
            }}
          </span>
        </div>
        <div class="notif-panel__header-actions">
          <button
            v-if="notifications.hasUnreadNonPersistent"
            type="button"
            class="notif-panel__text-btn"
            @click="handleMarkAllRead"
          >
            Tandai info dibaca
          </button>
          <button
            type="button"
            class="notif-panel__refresh-btn"
            :disabled="notifications.loading"
            aria-label="Muat ulang notifikasi"
            title="Muat ulang notifikasi"
            @click="handleRefresh"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              :class="{ 'notif-spin': notifications.loading }"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
            </svg>
          </button>
        </div>
      </header>

      <div class="notif-panel__filters" role="tablist" aria-label="Filter notifikasi">
        <button
          v-for="tab in filterTabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="activeFilter === tab.key"
          class="notif-panel__filter"
          :class="{ 'notif-panel__filter--active': activeFilter === tab.key }"
          @click="activeFilter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="notifications.partialError" class="notif-panel__notice">
        Sebagian sumber notifikasi gagal dimuat sementara. Klik muat ulang untuk mencoba lagi.
      </div>

      <div class="notif-panel__list-scroll">
        <div v-if="notifications.loading && !notifications.items.length" class="notif-panel__state">
          Memuat notifikasi terbaru...
        </div>

        <div v-else-if="!filteredItems.length" class="notif-panel__state">
          <strong>Belum ada notifikasi</strong>
          <p>
            {{
              activeFilter === "all"
                ? "Tidak ada tagihan, tenggat H-1, atau status siap ambil yang perlu ditindaklanjuti."
                : "Tidak ada notifikasi pada kategori filter ini."
            }}
          </p>
        </div>

        <ul v-else class="notif-list">
          <li v-for="item in filteredItems" :key="item.id">
            <button
              type="button"
              class="notif-item"
              :class="[
                `notif-item--p${item.priority}`,
                {
                  'notif-item--unread': item.persistent || !item.isRead,
                },
              ]"
              @click="handleSelectItem(item)"
            >
              <div class="notif-item__top">
                <span class="notif-item__pill" :class="`notif-item__pill--p${item.priority}`">
                  {{ item.categoryLabel }}
                </span>
                <span v-if="item.persistent" class="notif-item__pin">
                  {{ item.priority === 1 ? "Prioritas 1" : "Wajib Cek" }}
                </span>
                <span v-else-if="!item.isRead" class="notif-item__dot" aria-label="Belum dibaca" />
              </div>

              <strong class="notif-item__title">{{ item.title }}</strong>
              <p class="notif-item__message">{{ item.message }}</p>
              <small class="notif-item__meta">{{ item.metaLabel }}</small>
            </button>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.notif-bell {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.notif-bell__trigger {
  position: relative;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: #fff;
  color: #465973;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.notif-bell__trigger:hover,
.notif-bell__trigger--open {
  border-color: #c8d8f6;
  background: #f4f8ff;
  color: #2c5be0;
}

.notif-bell__trigger:focus-visible {
  outline: 3px solid #9bb5ff;
  outline-offset: 2px;
}

.notif-bell__trigger svg {
  width: 19px;
  height: 19px;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.notif-bell__badge {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  border: 2px solid #fff;
  background: #2f6ce5;
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  line-height: 14px;
  text-align: center;
}

.notif-bell__badge--critical {
  background: #d92d20;
}

.notif-panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 45;
  display: flex;
  flex-direction: column;
  width: min(392px, calc(100vw - 24px));
  max-height: min(540px, calc(100dvh - 96px));
  border: 1px solid #dfe6f0;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 18px 42px rgb(19 36 66 / 16%);
  overflow: hidden;
}

.notif-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid #edf1f7;
}

.notif-panel__header strong {
  display: block;
  color: #182947;
  font-size: 14px;
  font-weight: 800;
}

.notif-panel__header span {
  display: block;
  margin-top: 2px;
  color: #6c7c96;
  font-size: 11px;
}

.notif-panel__header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.notif-panel__text-btn {
  border: 0;
  background: transparent;
  color: #315fe8;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 6px;
}

.notif-panel__text-btn:hover {
  background: #eef4ff;
}

.notif-panel__refresh-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid #e3e9f3;
  border-radius: 8px;
  background: #fff;
  color: #53647f;
  cursor: pointer;
}

.notif-panel__refresh-btn:hover:not(:disabled) {
  background: #f5f8fd;
  color: #315fe8;
}

.notif-panel__refresh-btn svg {
  width: 14px;
  height: 14px;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.notif-spin {
  animation: notif-rotate 0.85s linear infinite;
}

@keyframes notif-rotate {
  to {
    transform: rotate(360deg);
  }
}

.notif-panel__filters {
  display: flex;
  gap: 6px;
  padding: 10px 14px;
  border-bottom: 1px solid #edf1f7;
  background: #f9fbfe;
  overflow-x: auto;
}

.notif-panel__filter {
  flex: 0 0 auto;
  padding: 5px 10px;
  border: 1px solid #dfe6f2;
  border-radius: 999px;
  background: #fff;
  color: #546681;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.notif-panel__filter--active {
  border-color: #315fe8;
  background: #315fe8;
  color: #fff;
}

.notif-panel__notice {
  padding: 8px 14px;
  background: #fff8eb;
  border-bottom: 1px solid #f7e1b5;
  color: #8a5600;
  font-size: 11px;
  line-height: 1.45;
}

.notif-panel__list-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 10px;
}

.notif-panel__state {
  padding: 28px 16px;
  text-align: center;
  color: #6b7c96;
  font-size: 12px;
}

.notif-panel__state strong {
  display: block;
  color: #233554;
  font-size: 13px;
  margin-bottom: 4px;
}

.notif-panel__state p {
  margin: 0;
  line-height: 1.5;
}

.notif-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notif-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 12px;
  border: 1px solid #e8edf5;
  border-left: 3px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.notif-item:hover {
  background: #f7faff;
  border-color: #cfe0ff;
}

.notif-item--unread {
  background: #fafcff;
}

.notif-item--p1 {
  border-left-color: #d92d20;
}

.notif-item--p2 {
  border-left-color: #f59e0b;
}

.notif-item--p3 {
  border-left-color: #315fe8;
}

.notif-item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notif-item__pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}

.notif-item__pill--p1 {
  background: #fef3f2;
  color: #b42318;
}

.notif-item__pill--p2 {
  background: #fffaeb;
  color: #b54708;
}

.notif-item__pill--p3 {
  background: #eef4ff;
  color: #2952cc;
}

.notif-item__pin {
  font-size: 10px;
  font-weight: 700;
  color: #7a271a;
}

.notif-item__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #315fe8;
  flex-shrink: 0;
}

.notif-item__title {
  color: #192b4b;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
}

.notif-item__message {
  margin: 0;
  color: #4f617c;
  font-size: 11.5px;
  line-height: 1.45;
}

.notif-item__meta {
  color: #7c8ca6;
  font-size: 10.5px;
  font-weight: 600;
}

@media (max-width: 760px) {
  .notif-bell__trigger {
    width: 34px;
    height: 34px;
  }

  .notif-panel {
    position: fixed;
    top: 72px;
    left: 12px;
    right: 12px;
    width: auto;
    max-height: calc(100dvh - 88px);
  }
}
</style>

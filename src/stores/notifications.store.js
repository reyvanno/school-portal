import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { useAuthStore } from "@/stores/auth.store";
import {
  fetchAggregatedNotifications,
  markLibraryNotificationRead,
} from "@/services/notifications.service";

const REFRESH_COOLDOWN_MS = 45 * 1000;

function readStorageKey(userId) {
  return `school_portal_notif_read_${userId || "anon"}`;
}

function loadReadIds(userId) {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(readStorageKey(userId));
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function saveReadIds(userId, ids) {
  if (!userId) return;
  try {
    window.localStorage.setItem(readStorageKey(userId), JSON.stringify(ids.slice(-200)));
  } catch {
    // Abaikan jika localStorage dibatasi browser.
  }
}

export const useNotificationsStore = defineStore("notifications", () => {
  const auth = useAuthStore();

  const rawItems = ref([]);
  const loading = ref(false);
  const partialError = ref(false);
  const lastFetchedAt = ref(0);
  const readIds = ref([]);
  const activeUserId = ref(null);

  let activeRequestId = 0;

  function syncReadStorageForCurrentUser() {
    const uid = auth.user?.id || auth.user?.uid || auth.user?.login || null;
    if (uid !== activeUserId.value) {
      activeUserId.value = uid;
      readIds.value = loadReadIds(uid);
    }
  }

  const items = computed(() => {
    const readSet = new Set(readIds.value);
    return rawItems.value
      .map((item) => ({
        ...item,
        // Notifikasi persistent (Tagihan P1, H-1 Tugas P2, Siap Ambil, dll.) selalu aktif sampai kondisi selesai
        isRead: item.persistent ? false : item.isRead || readSet.has(item.id),
      }))
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.persistent !== b.persistent) return a.persistent ? -1 : 1;
        if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
        return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
      });
  });

  const badgeCount = computed(
    () => items.value.filter((item) => item.persistent || !item.isRead).length,
  );

  const hasPriorityOne = computed(() =>
    items.value.some((item) => item.priority === 1 && (item.persistent || !item.isRead)),
  );

  const hasUnreadNonPersistent = computed(() =>
    items.value.some((item) => !item.persistent && !item.isRead),
  );

  async function refreshNotifications({ force = false } = {}) {
    if (!auth.isAuthenticated) {
      resetStore();
      return;
    }

    syncReadStorageForCurrentUser();

    const now = Date.now();
    if (!force && lastFetchedAt.value > 0 && now - lastFetchedAt.value < REFRESH_COOLDOWN_MS) {
      return;
    }

    const currentReq = ++activeRequestId;
    loading.value = true;

    try {
      const roles = Array.isArray(auth.user?.roles) ? auth.user.roles : [];
      const result = await fetchAggregatedNotifications({ roles });
      if (currentReq !== activeRequestId) return;
      rawItems.value = result.items;
      partialError.value = result.partialError;
      lastFetchedAt.value = Date.now();
    } catch {
      if (currentReq !== activeRequestId) return;
      partialError.value = true;
    } finally {
      if (currentReq === activeRequestId) {
        loading.value = false;
      }
    }
  }

  async function markAsRead(item) {
    if (!item || item.persistent) return;
    syncReadStorageForCurrentUser();

    if (item.serverNotificationId) {
      try {
        await markLibraryNotificationRead(item.serverNotificationId);
      } catch {
        // Tetap tandai di tampilan lokal agar responsif; refresh berikutnya sinkron dari server.
      }
      rawItems.value = rawItems.value.map((row) =>
        row.id === item.id ? { ...row, isRead: true } : row,
      );
      return;
    }

    if (!readIds.value.includes(item.id)) {
      readIds.value = [...readIds.value, item.id];
      saveReadIds(activeUserId.value, readIds.value);
    }
  }

  async function markAllInfoRead() {
    syncReadStorageForCurrentUser();
    const targets = items.value.filter((item) => !item.persistent && !item.isRead);
    if (!targets.length) return;

    const serverTargets = targets.filter((item) => item.serverNotificationId);
    const localIds = targets
      .filter((item) => !item.serverNotificationId)
      .map((item) => item.id);

    if (localIds.length) {
      const merged = Array.from(new Set([...readIds.value, ...localIds]));
      readIds.value = merged;
      saveReadIds(activeUserId.value, merged);
    }

    if (serverTargets.length) {
      await Promise.allSettled(
        serverTargets.map((item) => markLibraryNotificationRead(item.serverNotificationId)),
      );
      const serverDoneIds = new Set(serverTargets.map((item) => item.id));
      rawItems.value = rawItems.value.map((row) =>
        serverDoneIds.has(row.id) ? { ...row, isRead: true } : row,
      );
    }
  }

  function resetStore() {
    activeRequestId += 1;
    rawItems.value = [];
    loading.value = false;
    partialError.value = false;
    lastFetchedAt.value = 0;
    readIds.value = [];
    activeUserId.value = null;
  }

  return {
    items,
    loading,
    partialError,
    lastFetchedAt,
    badgeCount,
    hasPriorityOne,
    hasUnreadNonPersistent,
    refreshNotifications,
    markAsRead,
    markAllInfoRead,
    resetStore,
  };
});

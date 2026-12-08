<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";

import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import BaseTabs from "@/components/common/BaseTabs.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { getMySchedule } from "../services/schedule.service";

const activeScope = ref("today");
const selectedDate = ref(getJakartaDate());
const scheduleItems = ref([]);
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;

const scopeTabs = [
  { label: "Hari ini", value: "today" },
  { label: "Minggu ini", value: "week" },
  { label: "Semester", value: "semester" },
];

const indonesianDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function getJakartaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(value, days) {
  const parsed = parseScheduleDate(value);
  if (!parsed) return getJakartaDate();
  const shifted = new Date(parsed.timestamp + days * 86400000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

const selectedDateLabel = computed(() => formatScheduleDate(selectedDate.value));

function parseScheduleDate(value) {
  if (typeof value !== "string") return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day] = match;
  const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day));
  const date = new Date(timestamp);

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null;
  }

  return { timestamp, date };
}

function formatScheduleDate(value) {
  const parsed = parseScheduleDate(value);
  return parsed ? indonesianDateFormatter.format(parsed.date) : value;
}

function compareScheduleItems(a, b) {
  const dateA = parseScheduleDate(a.date)?.timestamp;
  const dateB = parseScheduleDate(b.date)?.timestamp;

  if (dateA != null && dateB != null && dateA !== dateB) return dateA - dateB;
  if (dateA != null && dateB == null) return -1;
  if (dateA == null && dateB != null) return 1;

  const timeA = typeof a.start_time === "string" ? a.start_time : "";
  const timeB = typeof b.start_time === "string" ? b.start_time : "";
  const validTimeA = /^\d{1,2}:\d{2}(?::\d{2})?$/.test(timeA);
  const validTimeB = /^\d{1,2}:\d{2}(?::\d{2})?$/.test(timeB);

  if (validTimeA && validTimeB && timeA !== timeB) {
    return timeA.localeCompare(timeB, "en", { numeric: true });
  }
  if (validTimeA && !validTimeB) return -1;
  if (!validTimeA && validTimeB) return 1;

  const slotA = Number(a.slot_number);
  const slotB = Number(b.slot_number);
  const validSlotA = a.slot_number != null && Number.isFinite(slotA);
  const validSlotB = b.slot_number != null && Number.isFinite(slotB);

  if (validSlotA && validSlotB) return slotA - slotB;
  if (validSlotA) return -1;
  if (validSlotB) return 1;
  return 0;
}

const scheduleGroups = computed(() => {
  const sortedItems = [...scheduleItems.value].sort(compareScheduleItems);
  const groups = [];
  const groupsByDate = new Map();

  sortedItems.forEach((item, index) => {
    const parsedDate = parseScheduleDate(item.date);
    const groupKey = parsedDate ? `date:${item.date}` : `undated:${index}`;
    let group = groupsByDate.get(groupKey);

    if (!group) {
      group = {
        key: groupKey,
        label: parsedDate
          ? formatScheduleDate(item.date)
          : item.weekday || "Tanggal tidak tersedia",
        items: [],
      };
      groupsByDate.set(groupKey, group);
      groups.push(group);
    }

    group.items.push(item);
  });

  return groups;
});

const emptyDescription = computed(() => {
  const descriptions = {
    today: "Tidak ada jadwal pelajaran untuk hari ini.",
    week: "Tidak ada jadwal pelajaran untuk minggu ini.",
    semester: "Tidak ada jadwal pelajaran untuk semester ini.",
  };

  return descriptions[activeScope.value];
});

function moveDate(direction) {
  selectedDate.value = shiftDate(
    selectedDate.value,
    activeScope.value === "week" ? direction * 7 : direction,
  );
}

async function fetchSchedule() {
  const currentRequestId = ++requestId;
  loading.value = true;
  errorMessage.value = "";

  try {
    const params = { scope: activeScope.value };
    if (activeScope.value === "today" || activeScope.value === "week") {
      params.date = selectedDate.value;
    }
    const response = await getMySchedule(params);

    if (currentRequestId !== requestId) return;

    if (response?.success !== true) {
      throw new Error(
        response?.error?.message ||
          response?.message ||
          "Gagal mengambil jadwal pelajaran.",
      );
    }

    if (!Array.isArray(response.data)) {
      throw new Error("Format data jadwal dari server tidak sesuai.");
    }

    scheduleItems.value = response.data;
  } catch (error) {
    if (currentRequestId !== requestId) return;

    console.error("Gagal mengambil jadwal pelajaran:", error);
    scheduleItems.value = [];
    errorMessage.value =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      "Terjadi kesalahan saat mengambil jadwal pelajaran.";
  } finally {
    if (currentRequestId === requestId) {
      loading.value = false;
    }
  }
}

watch([activeScope, selectedDate], fetchSchedule, { immediate: true });

onBeforeUnmount(() => {
  requestId++;
});
</script>

<template>
  <DashboardLayout>
    <section class="schedule-page">
      <header class="schedule-page__header">
        <div>
          <span class="welcome-kicker">AKADEMIK</span>
          <h2>Jadwal Pelajaran</h2>
          <p>Lihat jadwal pelajaranmu berdasarkan periode.</p>
        </div>
      </header>

      <BaseCard class="schedule-page__card">
        <div class="schedule-page__toolbar">
          <BaseTabs
            v-model="activeScope"
            :tabs="scopeTabs"
            variant="underline"
            size="md"
          />
        </div>

        <div v-if="activeScope !== 'semester'" class="schedule-page__date-controls">
          <div>
            <span class="schedule-page__date-caption">{{ activeScope === 'today' ? 'Tanggal jadwal' : 'Tanggal acuan minggu' }}</span>
            <strong>{{ selectedDateLabel }}</strong>
          </div>
          <div class="schedule-page__date-actions">
            <BaseButton variant="outline" size="sm" aria-label="Periode sebelumnya" @click="moveDate(-1)">
              Sebelumnya
            </BaseButton>
            <input v-model="selectedDate" type="date" aria-label="Pilih tanggal jadwal" />
            <BaseButton variant="outline" size="sm" @click="selectedDate = getJakartaDate()">
              Hari ini
            </BaseButton>
            <BaseButton variant="outline" size="sm" aria-label="Periode berikutnya" @click="moveDate(1)">
              Berikutnya
            </BaseButton>
          </div>
        </div>

        <BaseAlert v-if="errorMessage" variant="danger" title="Jadwal gagal dimuat">
          <div class="schedule-page__error-content">
            <span>{{ errorMessage }}</span>
            <BaseButton variant="outline" size="sm" @click="fetchSchedule">
              Coba lagi
            </BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="schedule-page__loading" aria-label="Memuat jadwal">
          <BaseSkeleton variant="rounded" height="112px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="scheduleItems.length === 0"
          title="Belum ada jadwal"
          :description="emptyDescription"
        />

        <div v-else class="schedule-list">
          <section
            v-for="group in scheduleGroups"
            :key="group.key"
            class="schedule-day"
          >
            <h3 class="schedule-day__heading">{{ group.label }}</h3>
            <article
              v-for="(item, index) in group.items"
              :key="item.id ?? `${item.date ?? item.weekday ?? 'schedule'}-${item.slot_number ?? index}`"
              class="schedule-item"
            >
              <div class="schedule-item__time">
                <strong>{{ item.start_time || "--:--" }}</strong>
                <span>{{ item.end_time || "--:--" }}</span>
              </div>

              <div class="schedule-item__details">
                <div class="schedule-item__heading">
                  <h3>{{ item.subject_name || "Mata pelajaran" }}</h3>
                  <span v-if="item.slot_number != null" class="schedule-item__slot">
                    Sesi {{ item.slot_number }}
                  </span>
                </div>

                <p class="schedule-item__teacher">
                  {{ item.teacher_name || "Guru belum tersedia" }}
                </p>

                <div class="schedule-item__meta">
                  <span v-if="item.date && !parseScheduleDate(item.date)">{{ item.date }}</span>
                  <span v-if="item.weekday && (!item.date || !parseScheduleDate(item.date))">
                    {{ item.weekday }}
                  </span>
                  <span>{{ item.class_name || "Kelas belum tersedia" }}</span>
                  <span>{{ item.room_name ?? "Ruangan belum ditetapkan" }}</span>
                </div>
              </div>
            </article>
          </section>
        </div>
      </BaseCard>
    </section>
  </DashboardLayout>
</template>

<style scoped>
.schedule-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.schedule-page__header h2 {
  margin: 8px 0 6px;
  color: #1b2c50;
  font: 800 24px 'Plus Jakarta Sans', sans-serif;
}

.schedule-page__header p {
  margin: 0;
  color: #697b9a;
  font-size: 13px;
}

.schedule-page__card :deep(.base-card__body) {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.schedule-page__toolbar {
  display: flex;
  align-items: center;
}

.schedule-page__date-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid #e9edf4;
  border-radius: 12px;
  background: #fafbfe;
}

.schedule-page__date-controls > div:first-child {
  display: grid;
  gap: 4px;
}

.schedule-page__date-caption {
  color: #8390a8;
  font-size: 11px;
}

.schedule-page__date-controls strong {
  color: #1e2d4a;
  font-size: 13px;
  text-transform: capitalize;
}

.schedule-page__date-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.schedule-page__date-actions input {
  min-height: 34px;
  padding: 5px 8px;
  border: 1px solid #dfe5ef;
  border-radius: 8px;
  background: white;
  color: #52617a;
  font: inherit;
  font-size: 11px;
}

.schedule-page__error-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.schedule-page__loading {
  display: grid;
  gap: 12px;
}

.schedule-list {
  display: grid;
  gap: 12px;
}

.schedule-day {
  display: grid;
  gap: 12px;
}

.schedule-day__heading {
  margin: 4px 0 0;
  color: #526b9a;
  font: 700 13px 'Plus Jakarta Sans', sans-serif;
  text-transform: capitalize;
}

.schedule-item {
  display: grid;
  grid-template-columns: 94px minmax(0, 1fr);
  gap: 18px;
  padding: 18px;
  border: 1px solid #e9edf4;
  border-radius: 12px;
  background: #fff;
}

.schedule-item__time {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-right: 16px;
  border-right: 1px solid #e9edf4;
  color: #526b9a;
  font-size: 12px;
}

.schedule-item__time strong {
  color: #315fe8;
  font-size: 14px;
}

.schedule-item__details {
  min-width: 0;
}

.schedule-item__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.schedule-item__heading h3 {
  margin: 0;
  color: #1e2d4a;
  font: 800 15px 'Plus Jakarta Sans', sans-serif;
}

.schedule-item__slot {
  flex-shrink: 0;
  padding: 4px 8px;
  border-radius: 999px;
  background: #edf2ff;
  color: #315fe8;
  font-size: 10px;
  font-weight: 700;
}

.schedule-item__teacher {
  margin: 7px 0 12px;
  color: #697b9a;
  font-size: 12px;
}

.schedule-item__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.schedule-item__meta span {
  padding: 5px 8px;
  border-radius: 7px;
  background: #f5f7fb;
  color: #697b9a;
  font-size: 10px;
}

@media (max-width: 560px) {
  .schedule-item {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 15px;
  }

  .schedule-item__time {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    padding: 0 0 10px;
    border-right: 0;
    border-bottom: 1px solid #e9edf4;
  }

  .schedule-item__heading {
    flex-direction: column;
  }

  .schedule-page__error-content {
    align-items: flex-start;
    flex-direction: column;
  }

  .schedule-page__date-controls {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>

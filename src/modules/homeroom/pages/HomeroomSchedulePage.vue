<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { getAllHomeroomAssignments, getHomeroomSchedule } from "../services/homeroom.service";

const assignments = ref([]);
const loadingAssignments = ref(false);
const assignmentError = ref("");
const items = ref([]);
const loading = ref(false);
const scheduleError = ref("");
const selectedClass = ref("");
const scope = ref("week");
const date = ref("");
let assignmentRequest = 0;
let scheduleRequest = 0;

const classes = computed(() => [...new Set(assignments.value.map((item) => item.class_id))]);
const SCOPES = [
  { value: "today", label: "Hari ini" },
  { value: "week", label: "Minggu ini" },
  { value: "semester", label: "Semester" },
];
const STATUS_LABELS = { scheduled: "Terjadwal", cancelled: "Dibatalkan", substitute: "Guru pengganti" };

// Jadwal dikelompokkan per tanggal, lalu diurutkan menurut jam mulai. Semua data berasal dari server.
const groups = computed(() => {
  const byDate = new Map();
  for (const item of items.value) {
    if (!byDate.has(item.date)) byDate.set(item.date, []);
    byDate.get(item.date).push(item);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, rows]) => ({ day, rows: [...rows].sort((a, b) => a.start_time.localeCompare(b.start_time)) }));
});

function dayLabel(value) {
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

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

async function loadSchedule() {
  const request = ++scheduleRequest;
  if (!selectedClass.value) { items.value = []; return; }
  loading.value = true; scheduleError.value = "";
  try {
    const result = await getHomeroomSchedule(Number(selectedClass.value), { scope: scope.value, ...(date.value ? { date: date.value } : {}) });
    if (request === scheduleRequest) items.value = result;
  } catch (cause) {
    if (request !== scheduleRequest) return;
    console.error("Gagal memuat jadwal kelas:", cause);
    items.value = [];
    scheduleError.value = cause.response?.data?.error?.message || "Jadwal kelas belum dapat dimuat.";
  } finally { if (request === scheduleRequest) loading.value = false; }
}

watch([selectedClass, scope, date], loadSchedule);
loadAssignments();
onBeforeUnmount(() => { assignmentRequest++; scheduleRequest++; });
</script>

<template>
  <DashboardLayout>
    <main class="homeroom-page">
      <header class="page-header">
        <div>
          <h1>Jadwal Kelas</h1>
          <p>Jadwal pelajaran kelas binaan sesuai penugasan wali kelas.</p>
        </div>
        <BaseButton size="sm" variant="outline" :loading="loadingAssignments || loading" @click="loadAssignments().then(loadSchedule)">Muat ulang</BaseButton>
      </header>

      <BaseAlert v-if="assignmentError" variant="danger" title="Kelas belum dapat dimuat"><div class="alert-row"><span>{{ assignmentError }}</span><BaseButton size="sm" variant="outline" @click="loadAssignments">Coba lagi</BaseButton></div></BaseAlert>

      <BaseCard>
        <div class="filters">
          <label>Kelas<select v-model="selectedClass" :disabled="loadingAssignments || !classes.length"><option value="" disabled>Pilih kelas</option><option v-for="id in classes" :key="id" :value="String(id)">Kelas #{{ id }}</option></select></label>
          <div class="scope" role="group" aria-label="Rentang jadwal"><button v-for="option in SCOPES" :key="option.value" type="button" class="scope-btn" :class="{ 'scope-btn--active': scope === option.value }" :aria-pressed="scope === option.value" @click="scope = option.value">{{ option.label }}</button></div>
          <label>Tanggal acuan<input v-model="date" type="date" /></label>
        </div>

        <BaseAlert v-if="scheduleError" variant="warning" title="Jadwal belum tersedia"><div class="alert-row"><span>{{ scheduleError }}</span><BaseButton size="sm" variant="outline" @click="loadSchedule">Coba lagi</BaseButton></div></BaseAlert>
        <div v-else-if="loadingAssignments || loading" class="skeletons"><BaseSkeleton variant="rounded" height="64px" :count="4" /></div>
        <BaseEmptyState v-else-if="!assignmentError && !classes.length" title="Belum ada kelas binaan" description="Tidak ada penugasan wali kelas yang dapat ditampilkan untuk akun ini." />
        <BaseEmptyState v-else-if="!items.length" title="Tidak ada jadwal" description="Tidak ada jadwal yang dikembalikan untuk kelas dan rentang tanggal ini." />
        <div v-else class="day-list">
          <section v-for="group in groups" :key="group.day" class="day-block">
            <h2>{{ dayLabel(group.day) }}</h2>
            <ul class="schedule-list">
              <li v-for="item in group.rows" :key="item.id" :class="{ 'is-cancelled': item.occurrence_status === 'cancelled' }">
                <strong class="schedule-time">{{ item.start_time }} - {{ item.end_time }}</strong>
                <div class="schedule-main"><span>{{ item.subject_name }}</span><small>{{ item.room_name || "Ruang belum ditentukan" }}</small></div>
                <span v-if="item.occurrence_status !== 'scheduled'" class="status" :class="`status--${item.occurrence_status}`">{{ STATUS_LABELS[item.occurrence_status] }}</span>
              </li>
            </ul>
          </section>
        </div>
      </BaseCard>
    </main>
  </DashboardLayout>
</template>

<style scoped>
.homeroom-page{display:grid;gap:24px;min-width:0}
.page-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.page-header h1{margin:0;color:#0f172a;font-size:24px;font-weight:700;line-height:1.25}
.page-header p{margin:4px 0 0;color:#64748b;font-size:14px}

.filters{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:20px}
.filters label{display:grid;gap:5px;min-width:180px;color:#64748b;font-size:12px;font-weight:500}
.filters select,.filters input{min-height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px}
.scope{display:inline-flex;padding:3px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc}
.scope-btn{padding:7px 14px;border:0;border-radius:6px;background:transparent;color:#475569;font-size:14px;font-weight:500;cursor:pointer}
.scope-btn:hover{color:#0f172a}
.scope-btn--active{background:#2563eb;color:#fff}

.day-list{display:grid;gap:20px}
.day-block h2{margin:0 0 4px;color:#0f172a;font-size:14px;font-weight:600}
.schedule-list{display:grid;margin:0;padding:0;list-style:none}
.schedule-list li{display:flex;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid #e2e8f0}
.schedule-list li:last-child{border-bottom:0}
.schedule-time{flex:0 0 112px;color:#1d4ed8;font-size:14px;font-weight:500}
.schedule-main{display:grid;flex:1;min-width:0}
.schedule-main span{overflow:hidden;color:#0f172a;font-size:14px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
.schedule-main small{overflow:hidden;color:#64748b;font-size:12px;text-overflow:ellipsis;white-space:nowrap}
.is-cancelled .schedule-main span,.is-cancelled .schedule-time{color:#94a3b8;text-decoration:line-through}
.status{display:inline-flex;padding:2px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap}
.status--cancelled{border-color:#fecaca;background:#fef2f2;color:#b91c1c}
.status--substitute{border-color:#fde68a;background:#fffbeb;color:#92400e}

.alert-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.skeletons{display:grid;gap:8px}
@media(max-width:620px){.alert-row{align-items:flex-start;flex-direction:column}.filters,.filters label{width:100%}.scope{width:100%}.scope-btn{flex:1}.schedule-list li{align-items:flex-start;flex-wrap:wrap;gap:4px 16px}.schedule-time{flex-basis:auto}}
</style>
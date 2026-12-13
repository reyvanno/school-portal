<script setup>
import { onBeforeUnmount, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseCard from "@/components/common/BaseCard.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BasePagination from "@/components/common/BasePagination.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import { userFacingError } from "@/utils/user-facing-error";
import { useAcademicLabels } from "@/composables/useAcademicLabels";
import { createTeachingAttendanceSession, getMyTeachingScheduleOccurrences, getTeachingAttendanceSessions } from "../services/attendance.service";

const sessions = ref([]);
const metadata = ref(null);
const currentPage = ref(1);
const selectedDate = ref("");
const appliedDate = ref("");
const loading = ref(false);
const errorMessage = ref("");
let requestId = 0;
let occurrenceRequestId = 0;
const sessionDate = ref(getJakartaDate());
const scheduleOccurrences = ref([]);
const selectedSlotId = ref("");
const occurrencesLoading = ref(false);
const createLoading = ref(false);
const occurrenceError = ref("");
const stateTotals = ref(null);
const stateTotalsLoading = ref(false);
const createError = ref("");
const createSuccess = ref("");
const createdSessionId = ref(null);

const stateLabels = { open: "Belum diserahkan", submitted: "Diserahkan" };
const { classLabel, subjectLabel } = useAcademicLabels({ include: ["classes", "subjects"] });

function getJakartaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function loadOccurrences() {
  const current = ++occurrenceRequestId;
  scheduleOccurrences.value = [];
  selectedSlotId.value = "";
  occurrenceError.value = "";
  if (!sessionDate.value) return;
  occurrencesLoading.value = true;
  try {
    const result = await getMyTeachingScheduleOccurrences(sessionDate.value);
    if (current === occurrenceRequestId) scheduleOccurrences.value = result;
  } catch (error) {
    if (current === occurrenceRequestId) occurrenceError.value = userFacingError(error, "Jadwal pengajar tidak dapat dimuat.");
  } finally { if (current === occurrenceRequestId) occurrencesLoading.value = false; }
}

async function createSession() {
  createError.value = ""; createSuccess.value = ""; createdSessionId.value = null;
  if (!selectedSlotId.value || !sessionDate.value) { createError.value = "Pilih tanggal dan jadwal mengajar yang valid."; return; }
  createLoading.value = true;
  try {
    const created = await createTeachingAttendanceSession({ slot_id: Number(selectedSlotId.value), date: sessionDate.value });
    createSuccess.value = "Sesi kehadiran berhasil dibuka.";
    createdSessionId.value = created.id;
    await Promise.all([loadSessions(), loadStateTotals()]);
  } catch (error) {
    createError.value = userFacingError(error, "Sesi kehadiran gagal dibuka.");
  } finally { createLoading.value = false; }
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

async function loadSessions() {
  const activeRequestId = ++requestId;
  loading.value = true;
  errorMessage.value = "";

  try {
    const result = await getTeachingAttendanceSessions({
      page: currentPage.value,
      perPage: 20,
      ...(appliedDate.value ? { date: appliedDate.value } : {}),
    });
    if (activeRequestId !== requestId) return;
    sessions.value = result.data;
    metadata.value = result.meta;
  } catch (error) {
    if (activeRequestId !== requestId) return;
    sessions.value = [];
    metadata.value = null;
    errorMessage.value = userFacingError(error, "Daftar sesi kehadiran gagal dimuat.");
  } finally {
    if (activeRequestId === requestId) loading.value = false;
  }
}

async function loadStateTotals() {
  const current = ++totalsRequestId;
  stateTotalsLoading.value = true;
  stateTotals.value = null;
  try {
    const [open, submitted] = await Promise.all([
      getTeachingAttendanceSessions({ ...(appliedDate.value ? { date: appliedDate.value } : {}), state: "open", page: 1, perPage: 1 }),
      getTeachingAttendanceSessions({ ...(appliedDate.value ? { date: appliedDate.value } : {}), state: "submitted", page: 1, perPage: 1 }),
    ]);
    if (current === totalsRequestId) stateTotals.value = { open: open.meta.total, submitted: submitted.meta.total };
  } catch (error) {
    if (current === totalsRequestId) console.error("Rekap status pencatatan kehadiran belum dapat dimuat:", error);
  } finally { if (current === totalsRequestId) stateTotalsLoading.value = false; }
}

function applyDateFilter() {
  appliedDate.value = selectedDate.value;
  currentPage.value = 1;
}

function clearDateFilter() {
  selectedDate.value = "";
  appliedDate.value = "";
  currentPage.value = 1;
}

function changePage(page) {
  if (page !== currentPage.value) currentPage.value = page;
}

let totalsRequestId = 0;
watch([currentPage, appliedDate], loadSessions, { immediate: true });
watch(appliedDate, loadStateTotals, { immediate: true });
watch(sessionDate, loadOccurrences, { immediate: true });
onBeforeUnmount(() => { requestId += 1; occurrenceRequestId += 1; totalsRequestId += 1; });
</script>

<template>
  <DashboardLayout>
    <section class="teaching-attendance-page">
      <header>
        <span class="welcome-kicker">AKADEMIK / GURU</span>
        <h1>Sesi Kehadiran</h1>
        <p>Sesi kehadiran mengikuti jadwal mengajarmu.</p>
      </header>

      <BaseCard>
        <template #header><div><h2>Buka Sesi Kehadiran</h2><p class="teaching-attendance-page__muted">Pilih jadwal mengajar untuk membuka sesi kehadiran.</p></div></template>
        <form class="teaching-attendance-page__create" @submit.prevent="createSession">
          <label for="attendance-create-date">Tanggal</label>
          <input id="attendance-create-date" v-model="sessionDate" type="date" required />
          <label for="attendance-create-slot">Jadwal</label>
          <select id="attendance-create-slot" v-model="selectedSlotId" required :disabled="occurrencesLoading || scheduleOccurrences.length === 0">
            <option value="" disabled>{{ occurrencesLoading ? "Memuat jadwal..." : "Pilih jadwal mengajar" }}</option>
            <option v-for="item in scheduleOccurrences" :key="`${item.id}-${item.date}`" :value="String(item.id)">{{ item.start_time }}–{{ item.end_time }} · {{ item.class_name }} · {{ item.subject_name }}<template v-if="item.occurrence_status === 'substitute'"> (pengganti)</template></option>
          </select>
          <BaseButton type="submit" :loading="createLoading" :disabled="occurrencesLoading || !scheduleOccurrences.length">Buka sesi</BaseButton>
        </form>
        <BaseAlert v-if="occurrenceError" variant="danger" title="Jadwal pengajar gagal dimuat"><div class="teaching-attendance-page__error"><span>{{ occurrenceError }}</span><BaseButton variant="outline" size="sm" @click="loadOccurrences">Coba lagi</BaseButton></div></BaseAlert>
        <BaseEmptyState v-else-if="!occurrencesLoading && !scheduleOccurrences.length" title="Tidak ada jadwal pada tanggal ini" description="Tidak ada jadwal mengajar aktif untuk tanggal yang dipilih." size="sm" />
        <BaseAlert v-if="createError" variant="danger" title="Sesi gagal dibuka">{{ createError }}</BaseAlert>
        <BaseAlert v-if="createSuccess" variant="success" title="Berhasil">{{ createSuccess }} <RouterLink v-if="createdSessionId" :to="{ name: 'teaching-attendance-detail', params: { id: createdSessionId } }">Buka detail sesi</RouterLink></BaseAlert>
      </BaseCard>

      <BaseCard>
        <template #header>
          <div>
            <h2>Daftar Sesi</h2>
            <p class="teaching-attendance-page__muted">Sesi sesuai cakupan penugasan akun pengajar.</p>
          </div>
          <BaseButton variant="outline" size="sm" :loading="loading" @click="loadSessions">Muat ulang</BaseButton>
        </template>

        <div v-if="stateTotals || stateTotalsLoading" class="teaching-attendance-page__totals" aria-label="Ringkasan pencatatan kehadiran">
          <div><span>Absensi diserahkan</span><strong>{{ stateTotalsLoading ? "…" : stateTotals.submitted }}</strong></div>
          <div><span>Absensi masih terbuka</span><strong>{{ stateTotalsLoading ? "…" : stateTotals.open }}</strong></div>
          <p>Status ini menunjukkan pencatatan kehadiran, bukan penyelesaian jam mengajar.</p>
        </div>

        <form class="teaching-attendance-page__filter" @submit.prevent="applyDateFilter">
          <label for="attendance-session-date">Tanggal sesi</label>
          <input id="attendance-session-date" v-model="selectedDate" type="date" />
          <BaseButton type="submit" variant="outline" size="sm">Terapkan</BaseButton>
          <BaseButton v-if="appliedDate" type="button" variant="ghost" size="sm" @click="clearDateFilter">Hapus filter</BaseButton>
        </form>

        <BaseAlert v-if="errorMessage" variant="danger" title="Sesi kehadiran gagal dimuat">
          <div class="teaching-attendance-page__error">
            <span>{{ errorMessage }}</span>
            <BaseButton variant="outline" size="sm" @click="loadSessions">Coba lagi</BaseButton>
          </div>
        </BaseAlert>

        <div v-else-if="loading" class="teaching-attendance-page__loading" aria-label="Memuat sesi kehadiran">
          <BaseSkeleton variant="rounded" height="82px" :count="3" />
        </div>

        <BaseEmptyState
          v-else-if="metadata && metadata.total === 0"
          title="Belum ada sesi kehadiran"
          description="Belum ada sesi dalam penugasan akunmu untuk tanggal atau periode yang dipilih."
        />

        <BaseEmptyState
          v-else-if="metadata && sessions.length === 0"
          title="Tidak ada sesi di halaman ini"
          description="Coba buka halaman sesi lainnya."
        />

        <div v-else-if="metadata" class="teaching-attendance-page__list">
          <article v-for="session in sessions" :key="session.id" class="teaching-attendance-session">
            <div>
              <h3>{{ formatDate(session.date) }}</h3>
              <p>{{ classLabel(session.class_id) }} · {{ subjectLabel(session.subject_id) }}</p>
            </div>
            <span class="teaching-attendance-session__state" :class="`teaching-attendance-session__state--${session.state}`">
              {{ stateLabels[session.state] }}
            </span>
            <RouterLink class="teaching-attendance-session__link" :to="{ name: 'teaching-attendance-detail', params: { id: session.id } }">
              Lihat detail <span aria-hidden="true">→</span>
            </RouterLink>
          </article>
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
.teaching-attendance-page{display:flex;flex-direction:column;gap:22px;min-width:0}.teaching-attendance-page header h1{margin:8px 0 6px;color:#1b2c50;font:800 24px 'Plus Jakarta Sans',sans-serif}.teaching-attendance-page header p,.teaching-attendance-page__muted{margin:0;color:#697b9a;font-size:13px;line-height:1.6}.teaching-attendance-page__filter{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin-bottom:16px}.teaching-attendance-page__filter label{color:#475467;font-size:12px;font-weight:700}.teaching-attendance-page__filter input{min-height:36px;padding:6px 9px;border:1px solid #d0d5dd;border-radius:7px;color:#344054;font:inherit}.teaching-attendance-page__loading,.teaching-attendance-page__list{display:grid;gap:11px}.teaching-attendance-page__error{display:flex;align-items:center;justify-content:space-between;gap:12px}.teaching-attendance-session{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px;border:1px solid #e9edf4;border-radius:10px}.teaching-attendance-session h3{margin:0;color:#263654;font-size:13px}.teaching-attendance-session p{margin:6px 0 0;color:#718096;font-size:11px}.teaching-attendance-session__state{padding:5px 9px;border-radius:999px;font-size:10px;font-weight:700;white-space:nowrap}.teaching-attendance-session__state--open{background:#fffaeb;color:#b54708}.teaching-attendance-session__state--submitted{background:#ecfdf3;color:#027a48}.teaching-attendance-session__link{color:#315fe8;font-size:11px;font-weight:700;text-decoration:none;white-space:nowrap}.teaching-attendance-session__link:hover{text-decoration:underline}.teaching-attendance-page__totals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px}.teaching-attendance-page__totals>div{display:grid;gap:5px;padding:13px;border:1px solid #e8edf4;border-radius:10px;background:#fafbfc}.teaching-attendance-page__totals span,.teaching-attendance-page__totals p{color:#718096;font-size:11px}.teaching-attendance-page__totals strong{color:#1b2c50;font-size:22px}.teaching-attendance-page__totals p{grid-column:1/-1;margin:0}@media(max-width:560px){.teaching-attendance-page__error,.teaching-attendance-session{align-items:flex-start;flex-direction:column}.teaching-attendance-page__filter input{flex:1}.teaching-attendance-page__totals{grid-template-columns:1fr}}
.teaching-attendance-page__create{display:grid;grid-template-columns:auto minmax(140px,1fr) auto minmax(220px,2fr) auto;align-items:center;gap:10px}.teaching-attendance-page__create label{color:#475467;font-size:12px;font-weight:700}.teaching-attendance-page__create input,.teaching-attendance-page__create select{min-height:36px;padding:6px 9px;border:1px solid #d0d5dd;border-radius:7px;color:#344054;font:inherit}@media(max-width:700px){.teaching-attendance-page__create{grid-template-columns:1fr}.teaching-attendance-page__create label{margin-bottom:-6px}}
.teaching-attendance-page { gap: 22px; }
.teaching-attendance-page > header { padding-bottom: 18px; border-bottom: 1px solid #dfe7ed; }
.teaching-attendance-page header h1 { font-size: clamp(27px,3vw,34px); letter-spacing: -.04em; }
.teaching-attendance-page__totals { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 12px; }
.teaching-attendance-page__totals > div { min-height: 92px; padding: 16px; border-color: #e0e7ed; border-radius: 12px; background: #fff; }
.teaching-attendance-page__filter { align-items: end; padding: 17px; border: 1px solid #e1e8ed; border-radius: 12px; background: #f8fafb; }
.teaching-attendance-session { min-height: 82px; padding: 17px 19px; border-color: #e0e7ed; border-radius: 12px; background: #fff; }
@media(max-width:680px){.teaching-attendance-page__totals{grid-template-columns:1fr}}
</style>

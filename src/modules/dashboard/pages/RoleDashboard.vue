<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { RouterLink } from "vue-router";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import BaseAlert from "@/components/common/BaseAlert.vue";
import BaseButton from "@/components/common/BaseButton.vue";
import BaseEmptyState from "@/components/common/BaseEmptyState.vue";
import BaseSkeleton from "@/components/common/BaseSkeleton.vue";
import { useAuthStore } from "@/stores/auth.store";
import { userFacingError } from "@/utils/user-facing-error";
import { getDashboardSchedule } from "../services/dashboard.service";
import { getLearningAssignments } from "@/modules/assignments/services/assignments.service";
import { getMyFeeBills } from "@/modules/finance/services/finance.service";
import { getMyAttendanceRecap, getStudentSemesters, getTeachingAttendanceSessions } from "@/modules/attendance/services/attendance.service";
import { getStudentDetail } from "@/modules/students/services/students.service";

const props = defineProps({
  audience: {
    type: String,
    required: true,
    validator: (value) => ["student", "teacher"].includes(value),
  },
});

const auth = useAuthStore();
const user = computed(() => auth.user || {});
const displayName = computed(() => user.value.name || user.value.display_name || "Pengguna");
const isStudent = computed(() => props.audience === "student");
const today = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
}).format(new Date());
const todayISO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const schedule = ref([]);
const scheduleLoading = ref(true);
const scheduleError = ref("");
const assignments = ref([]);
const assignmentsLoading = ref(true);
const assignmentsError = ref("");
const bills = ref([]);
const billsLoading = ref(true);
const billsError = ref("");
const attendanceSessionCount = ref(null);
const attendanceSessionsLoading = ref(true);
const attendanceSessionsError = ref("");
const studentProfile = ref(null);
const attendanceRecap = ref(null);
const attendanceRecapLoading = ref(false);
const activeRequests = { schedule: 0, assignments: 0, bills: 0, attendanceSessions: 0, studentExtras: 0 };

const greeting = computed(() => isStudent.value ? "Selamat datang kembali" : "Selamat beraktivitas");
const dashboardTitle = computed(() => isStudent.value ? "Dashboard Siswa" : "Dashboard Guru");
const roleLabel = computed(() => isStudent.value ? "Siswa" : "Guru Mata Pelajaran");
const hasBillsPanel = computed(() => isStudent.value);
const accountStatus = computed(() => {
  if (user.value.active === true) return "Aktif";
  if (user.value.active === false) return "Nonaktif";
  return "Status tidak tersedia";
});

function dashboardRequestError(error, fallback) {
  if (error.response?.status === 403) return "Akun ini tidak memiliki akses ke informasi tersebut.";
  if (error.response?.status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  return fallback;
}

const shortcuts = computed(() => isStudent.value
  ? [
      { title: "Jadwal Pelajaran", description: "Lihat jadwal hari ini dan minggu ini", to: "/schedule", icon: "J" },
      { title: "Kehadiran Saya", description: "Periksa riwayat kehadiran pribadi", to: "/attendance", icon: "K" },
      { title: "Tugas Pembelajaran", description: "Lihat tugas dan tenggat pengumpulan", to: "/assignments", icon: "T" },
      { title: "Nilai Akademik", description: "Periksa hasil penilaian", to: "/grades", icon: "N" },
      { title: "E-Rapor", description: "Lihat laporan hasil belajar", to: "/report-cards", icon: "R" },
      { title: "Tagihan Sekolah", description: "Periksa tagihan pendidikan", to: "/finance/bills", icon: "Rp" },
      { title: "Akun Saya", description: "Lihat informasi akun", to: "/profile", icon: "A" },
    ]
  : [
      { title: "Jadwal Mengajar", description: "Lihat jadwal mengajar pribadi", to: "/schedule", icon: "J" },
      { title: "Tugas Pembelajaran", description: "Kelola tugas pembelajaran", to: "/assignments", icon: "T" },
      { title: "Kehadiran Mengajar", description: "Lihat sesi kehadiran sesuai penugasan", to: "/teaching-attendance", icon: "K" },
      { title: "Nilai Akademik", description: "Lihat data penilaian yang tersedia", to: "/grades", icon: "N" },
      { title: "Akun Saya", description: "Lihat informasi akun", to: "/profile", icon: "A" },
    ]);
async function loadSchedule() {
  const request = ++activeRequests.schedule;
  scheduleLoading.value = true;
  scheduleError.value = "";

  try {
    const result = await getDashboardSchedule();
    if (request === activeRequests.schedule) schedule.value = result;
  } catch (error) {
    if (request !== activeRequests.schedule) return;
    scheduleError.value = userFacingError(error, "Jadwal belum dapat dimuat.");
  } finally {
    if (request === activeRequests.schedule) scheduleLoading.value = false;
  }
}

async function loadAssignments() {
  const request = ++activeRequests.assignments;
  assignmentsLoading.value = true;
  assignmentsError.value = "";
  try {
    const result = await getLearningAssignments({ page: 1, perPage: 5 });
    if (request === activeRequests.assignments) assignments.value = result.data;
  } catch (error) {
    if (request !== activeRequests.assignments) return;
    assignmentsError.value = dashboardRequestError(error, "Daftar tugas belum dapat dimuat. Coba lagi beberapa saat lagi.");
  } finally {
    if (request === activeRequests.assignments) assignmentsLoading.value = false;
  }
}

async function loadBills() {
  const request = ++activeRequests.bills;
  billsLoading.value = true;
  billsError.value = "";
  try {
    const result = await getMyFeeBills({ page: 1, perPage: 3 });
    if (request === activeRequests.bills) bills.value = result.data;
  } catch (error) {
    if (request !== activeRequests.bills) return;
    billsError.value = dashboardRequestError(error, "Informasi tagihan belum dapat dimuat. Coba lagi beberapa saat lagi.");
  } finally {
    if (request === activeRequests.bills) billsLoading.value = false;
  }
}

async function loadAttendanceSessions() {
  const request = ++activeRequests.attendanceSessions;
  attendanceSessionsLoading.value = true;
  attendanceSessionsError.value = "";
  try {
    const result = await getTeachingAttendanceSessions({ date: todayISO, page: 1, perPage: 5 });
    if (request === activeRequests.attendanceSessions) attendanceSessionCount.value = result.meta.total;
  } catch (error) {
    if (request !== activeRequests.attendanceSessions) return;
    attendanceSessionsError.value = dashboardRequestError(error, "Ringkasan sesi belum dapat dimuat. Coba lagi beberapa saat lagi.");
  } finally {
    if (request === activeRequests.attendanceSessions) attendanceSessionsLoading.value = false;
  }
}

function formatDateTime(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "Tenggat belum tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(value));
}

function formatBillPeriod(bill) {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(bill.period_year, bill.period_month - 1, 1)));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

function billStatusLabel(status) {
  return { unpaid: "Belum dibayar", partial: "Dibayar sebagian", paid: "Lunas", cancelled: "Dibatalkan" }[status] || "Status tersedia";
}

function assignmentStateLabel(state) {
  return { draft: "Draft", published: "Dipublikasikan", closed: "Ditutup" }[state] || "Tugas";
}

const latestBill = computed(() => bills.value[0] || null);

const attendancePercent = computed(() => {
  const r = attendanceRecap.value;
  if (!r) return null;
  const marked = (r.present || 0) + (r.excused || 0) + (r.sick || 0) + (r.absent || 0);
  const denom = marked > 0 ? marked : (r.total_sessions || 0);
  if (!denom) return null;
  return Math.round(((r.present || 0) / denom) * 100);
});

const donutDashOffset = computed(() => {
  const pct = attendancePercent.value ?? 0;
  const circumference = 2 * Math.PI * 38;
  return circumference * (1 - pct / 100);
});

const studentIdentityLine = computed(() => {
  if (!isStudent.value || !studentProfile.value) return "";
  const parts = [];
  if (studentProfile.value.class_name) parts.push(`Kelas ${studentProfile.value.class_name}`);
  if (studentProfile.value.nis) parts.push(`NIS: ${studentProfile.value.nis}`);
  if (studentProfile.value.academic_info?.academic_year_name) {
    parts.push(`TA ${studentProfile.value.academic_info.academic_year_name}`);
  }
  return parts.join(" · ");
});

async function loadStudentExtras() {
  const request = ++activeRequests.studentExtras;
  attendanceRecapLoading.value = true;
  try {
    if (user.value?.student_id) {
      getStudentDetail(user.value.student_id)
        .then((data) => {
          if (request === activeRequests.studentExtras) studentProfile.value = data;
        })
        .catch(() => {});
    }
    const semRes = await getStudentSemesters({ page: 1, perPage: 100 });
    if (request !== activeRequests.studentExtras) return;
    const list = Array.isArray(semRes?.data) ? semRes.data : [];
    const activeSem = list.find((s) => s.is_active === true) || list[0];
    if (activeSem?.id) {
      const recapRes = await getMyAttendanceRecap(activeSem.id);
      if (request === activeRequests.studentExtras) attendanceRecap.value = recapRes.data;
    }
  } catch {
    // Biarkan ringkasan presensi kosong bila belum tersedia
  } finally {
    if (request === activeRequests.studentExtras) attendanceRecapLoading.value = false;
  }
}

onMounted(() => {
  loadSchedule();
  loadAssignments();
  if (isStudent.value) {
    loadBills();
    loadStudentExtras();
  } else {
    loadAttendanceSessions();
  }
});
onBeforeUnmount(() => {
  Object.keys(activeRequests).forEach((key) => { activeRequests[key] += 1; });
});
</script>

<template>
  <DashboardLayout>
    <div class="role-dashboard" :class="isStudent ? 'role-dashboard--student' : 'role-dashboard--teacher'">
      <section class="role-dashboard__hero">
        <div class="role-dashboard__hero-copy">
          <span class="welcome-kicker">SCHOOL PORTAL · {{ dashboardTitle.toUpperCase() }}</span>
          <h2>{{ greeting }}, {{ displayName }} <span aria-hidden="true">👋</span></h2>
          <p v-if="studentIdentityLine" class="role-dashboard__identity-line">{{ studentIdentityLine }}</p>
          <p v-else>Semua informasi akademik yang relevan dengan akunmu, dalam satu tempat.</p>
          <div class="role-dashboard__meta">
            <span>{{ today }}</span>
            <span class="role-dashboard__role">{{ roleLabel }}</span>
          </div>
        </div>
        <div class="role-dashboard__hero-mark" aria-hidden="true"><strong>SP</strong><span>✦</span></div>
      </section>

      <section v-if="isStudent" class="role-dashboard__kpi-strip" aria-label="Ringkasan cepat siswa">
        <RouterLink class="role-dashboard__kpi-card" :to="{ name: 'finance-bills' }">
          <span class="role-dashboard__kpi-icon role-dashboard__kpi-icon--green" aria-hidden="true">Rp</span>
          <div>
            <small>Status SPP</small>
            <strong v-if="!billsLoading && latestBill">{{ billStatusLabel(latestBill.payment_status) }}</strong>
            <strong v-else-if="billsLoading">···</strong>
            <strong v-else>Belum ada tagihan</strong>
            <span v-if="latestBill">{{ formatBillPeriod(latestBill) }}</span>
          </div>
        </RouterLink>

        <RouterLink class="role-dashboard__kpi-card" to="/attendance">
          <span class="role-dashboard__kpi-icon role-dashboard__kpi-icon--teal" aria-hidden="true">%</span>
          <div>
            <small>Presensi</small>
            <strong v-if="!attendanceRecapLoading && attendancePercent !== null">{{ attendancePercent }}%</strong>
            <strong v-else-if="attendanceRecapLoading">···</strong>
            <strong v-else>—</strong>
            <span v-if="attendanceRecap">Hadir: {{ attendanceRecap.present }}, Izin: {{ attendanceRecap.excused }}, Sakit: {{ attendanceRecap.sick }}</span>
          </div>
        </RouterLink>

        <RouterLink class="role-dashboard__kpi-card" to="/assignments">
          <span class="role-dashboard__kpi-icon role-dashboard__kpi-icon--blue" aria-hidden="true">T</span>
          <div>
            <small>Tugas Pembelajaran</small>
            <strong v-if="!assignmentsLoading">{{ assignments.length }} Tugas</strong>
            <strong v-else>···</strong>
            <span>Lihat daftar &amp; tenggat tugas</span>
          </div>
        </RouterLink>
      </section>

      <section class="role-dashboard__section role-dashboard__section--assignments">
        <div class="role-dashboard__section-heading">
          <div><h2>{{ isStudent ? "Tugas untukmu" : "Tugas pembelajaran" }}</h2><p>{{ isStudent ? "Tugas yang tersedia untuk akunmu." : "Tugas dalam ruang lingkup penugasanmu." }}</p></div>
          <RouterLink class="role-dashboard__text-link" to="/assignments">Lihat semua <span aria-hidden="true">↗</span></RouterLink>
        </div>
        <BaseAlert v-if="assignmentsError" variant="warning" title="Daftar tugas belum dapat dimuat">
          <div class="role-dashboard__error"><span>{{ assignmentsError }}</span><BaseButton size="sm" variant="outline" @click="loadAssignments">Coba lagi</BaseButton></div>
        </BaseAlert>
        <div v-else-if="assignmentsLoading" class="role-dashboard__schedule-loading" aria-label="Memuat daftar tugas"><BaseSkeleton variant="rounded" height="68px" :count="2" /></div>
        <BaseEmptyState v-else-if="assignments.length === 0" title="Belum ada tugas" description="Tidak ada tugas pada daftar yang tersedia untuk sesi akun ini." size="sm" />
        <div v-else class="role-dashboard__activity-list">
          <RouterLink v-for="assignment in assignments.slice(0, 4)" :key="assignment.id" class="role-dashboard__activity-item" :to="{ name: 'assignment-detail', params: { id: assignment.id } }">
            <span class="role-dashboard__activity-mark" aria-hidden="true">{{ isStudent ? "T" : "↗" }}</span>
            <span class="role-dashboard__activity-copy"><strong>{{ assignment.title }}</strong><small>{{ assignment.due_at ? `Tenggat ${formatDateTime(assignment.due_at)}` : "Tenggat belum tersedia" }}</small></span>
            <span class="role-dashboard__activity-state" :class="`is-${assignment.state}`">{{ isStudent ? "Tersedia" : assignmentStateLabel(assignment.state) }}</span>
          </RouterLink>
        </div>
      </section>

      <section v-if="isStudent" class="role-dashboard__section role-dashboard__section--attendance">
        <div class="role-dashboard__section-heading">
          <div><h2>Kehadiran &amp; Presensi</h2><p>Ringkasan kehadiran semester aktif pada akunmu.</p></div>
          <RouterLink class="role-dashboard__text-link" to="/attendance">Lihat rincian <span aria-hidden="true">↗</span></RouterLink>
        </div>
        <div v-if="attendanceRecapLoading" class="role-dashboard__schedule-loading"><BaseSkeleton variant="rounded" height="100px" :count="1" /></div>
        <BaseEmptyState v-else-if="!attendanceRecap" title="Rekap belum tersedia" description="Belum ada data rekap presensi untuk semester aktif." size="sm" />
        <div v-else class="role-dashboard__attendance-card">
          <div class="role-dashboard__donut">
            <svg viewBox="0 0 96 96" aria-hidden="true">
              <circle cx="48" cy="48" r="38" fill="none" stroke="#e9eef5" stroke-width="10" />
              <circle
                cx="48" cy="48" r="38" fill="none" stroke="#16a34a" stroke-width="10"
                stroke-linecap="round"
                :stroke-dasharray="2 * Math.PI * 38"
                :stroke-dashoffset="donutDashOffset"
                transform="rotate(-90 48 48)"
              />
            </svg>
            <div class="role-dashboard__donut-label">
              <strong>{{ attendancePercent ?? 0 }}%</strong>
              <span>Hadir</span>
            </div>
          </div>
          <div class="role-dashboard__attendance-stats">
            <div><strong class="is-present">{{ attendanceRecap.present }}</strong><span>Hadir</span></div>
            <div><strong class="is-excused">{{ attendanceRecap.excused }}</strong><span>Izin</span></div>
            <div><strong class="is-sick">{{ attendanceRecap.sick }}</strong><span>Sakit</span></div>
            <div><strong class="is-absent">{{ attendanceRecap.absent }}</strong><span>Alfa</span></div>
          </div>
        </div>
      </section>

      <section v-if="hasBillsPanel" class="role-dashboard__section role-dashboard__section--bills">
        <div class="role-dashboard__section-heading">
          <div><h2>Informasi tagihan</h2><p>Tagihan terbaru yang dikembalikan untuk akun siswa ini.</p></div>
          <RouterLink class="role-dashboard__text-link" :to="{ name: 'finance-bills' }">Lihat tagihan <span aria-hidden="true">↗</span></RouterLink>
        </div>
        <BaseAlert v-if="billsError" variant="warning" title="Informasi tagihan belum dapat dimuat">
          <div class="role-dashboard__error"><span>{{ billsError }}</span><BaseButton size="sm" variant="outline" @click="loadBills">Coba lagi</BaseButton></div>
        </BaseAlert>
        <div v-else-if="billsLoading" class="role-dashboard__schedule-loading" aria-label="Memuat tagihan"><BaseSkeleton variant="rounded" height="68px" :count="2" /></div>
        <BaseEmptyState v-else-if="bills.length === 0" title="Belum ada tagihan" description="Belum ada tagihan pada daftar untuk akun siswa ini." size="sm" />
        <div v-else class="role-dashboard__activity-list">
          <RouterLink v-for="bill in bills" :key="bill.id" class="role-dashboard__activity-item" :to="{ name: 'finance-bill-detail', params: { id: bill.id } }">
            <span class="role-dashboard__activity-mark role-dashboard__activity-mark--gold" aria-hidden="true">Rp</span>
            <span class="role-dashboard__activity-copy"><strong>{{ formatBillPeriod(bill) }}</strong><small>Sisa tagihan {{ formatCurrency(bill.balance_amount) }}</small></span>
            <span class="role-dashboard__activity-state" :class="`is-${bill.payment_status}`">{{ billStatusLabel(bill.payment_status) }}</span>
          </RouterLink>
        </div>
      </section>

      <section class="role-dashboard__section role-dashboard__section--schedule">
        <div class="role-dashboard__section-heading">
          <div>
            <h2>{{ isStudent ? "Aktivitas akademik" : "Ringkasan mengajar" }}</h2>
            <p>{{ isStudent ? "Jadwal pelajaran yang terhubung dengan akunmu." : "Jadwal mengajar yang terhubung dengan sesi akunmu." }}</p>
          </div>
          <RouterLink class="role-dashboard__text-link" to="/schedule">Lihat jadwal <span aria-hidden="true">↗</span></RouterLink>
        </div>

        <div class="role-dashboard__stat-grid">
          <article class="role-dashboard__stat-card">
            <div class="role-dashboard__stat-icon">◷</div>
            <div>
              <span>{{ isStudent ? "Pelajaran hari ini" : "Sesi mengajar hari ini" }}</span>
              <strong v-if="!scheduleLoading">{{ schedule.length }}</strong>
              <strong v-else class="role-dashboard__loading-value">···</strong>
              <small>Data dari jadwal pribadi</small>
            </div>
          </article>
          <article class="role-dashboard__stat-card role-dashboard__stat-card--secondary">
            <div class="role-dashboard__stat-icon">◎</div>
            <div>
              <span>Status akun</span>
              <strong class="role-dashboard__status">{{ accountStatus }}</strong>
              <small v-if="user.active === true">Status akun</small>
              <small v-else-if="user.active === false">Status akun</small>
              <small v-else>Status akun tidak tersedia pada profil</small>
            </div>
          </article>
          <article v-if="!isStudent" class="role-dashboard__stat-card">
            <div class="role-dashboard__stat-icon">K</div>
            <div>
              <span>Sesi kehadiran hari ini</span>
              <strong v-if="!attendanceSessionsLoading && !attendanceSessionsError">{{ attendanceSessionCount }}</strong>
              <strong v-else class="role-dashboard__loading-value">{{ attendanceSessionsLoading ? "···" : "—" }}</strong>
              <small>Dari daftar sesi pada tanggal ini</small>
            </div>
          </article>
        </div>

        <BaseAlert v-if="!isStudent && attendanceSessionsError" variant="warning" title="Ringkasan sesi belum dapat dimuat">
          <div class="role-dashboard__error"><span>{{ attendanceSessionsError }}</span><BaseButton size="sm" variant="outline" @click="loadAttendanceSessions">Coba lagi</BaseButton></div>
        </BaseAlert>

        <BaseAlert v-if="scheduleError" variant="warning" title="Jadwal belum dapat dimuat">
          <div class="role-dashboard__error">
            <span>{{ scheduleError }}</span>
            <BaseButton size="sm" variant="outline" @click="loadSchedule">Coba lagi</BaseButton>
          </div>
        </BaseAlert>
        <div v-else-if="scheduleLoading" class="role-dashboard__schedule-loading" aria-label="Memuat jadwal">
          <BaseSkeleton variant="rounded" height="76px" :count="2" />
        </div>
        <BaseEmptyState
          v-else-if="schedule.length === 0"
          title="Belum ada jadwal hari ini"
          description="Jadwal hari ini belum tersedia. Periksa halaman jadwal untuk melihat rentang minggu."
          size="sm"
        />
        <div v-else class="role-dashboard__schedule-list">
          <article v-for="(item, index) in schedule.slice(0, 4)" :key="item.id ?? `${item.start_time}-${index}`" class="role-dashboard__schedule-item">
            <div class="role-dashboard__schedule-time">
              <strong>{{ item.start_time || "--:--" }}</strong>
              <span>{{ item.end_time || "--:--" }}</span>
            </div>
            <div class="role-dashboard__schedule-info">
              <strong>{{ item.subject_name || "Mata pelajaran" }}</strong>
              <span>{{ isStudent ? (item.teacher_name || "Guru belum tersedia") : (item.class_name || "Kelas belum tersedia") }}</span>
            </div>
            <span class="role-dashboard__room">{{ item.room_name || "Ruang belum ditetapkan" }}</span>
          </article>
        </div>
      </section>

      <section class="role-dashboard__section role-dashboard__section--shortcuts">
        <div class="role-dashboard__section-heading">
          <div><h2>Akses cepat</h2><p>Buka layanan yang tersedia untuk peranmu.</p></div>
        </div>
        <div class="role-dashboard__shortcut-grid">
          <RouterLink v-for="item in shortcuts" :key="item.to" :to="item.to" class="role-dashboard__shortcut">
            <span class="role-dashboard__shortcut-icon">{{ item.icon }}</span>
            <span class="role-dashboard__shortcut-copy"><strong>{{ item.title }}</strong><small>{{ item.description }}</small></span>
            <span class="role-dashboard__shortcut-arrow" aria-hidden="true">↗</span>
          </RouterLink>
        </div>
      </section>

    </div>
  </DashboardLayout>
</template>

<style scoped>
.role-dashboard{display:grid;gap:27px}.role-dashboard__hero{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:176px;padding:30px 34px;border:1px solid #e2eaff;border-radius:18px;background:linear-gradient(112deg,#edf3ff 0%,#f7f9ff 68%,#e7efff 100%)}.role-dashboard__hero h2{margin:10px 0 7px;color:#1b2c50;font:800 clamp(20px,2.4vw,26px) 'Plus Jakarta Sans',sans-serif}.role-dashboard__hero p{margin:0;color:#697b9a;font-size:12px}.role-dashboard__meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:17px;color:#526b9a;font-size:10px;font-weight:700}.role-dashboard__role{padding:5px 9px;border-radius:20px;background:#dce7ff;color:#315fe8}.role-dashboard__hero-mark{position:relative;display:grid;place-items:center;width:112px;height:112px;flex:0 0 112px;border:1px solid #cbd9ff;border-radius:32px;background:#ffffffa8;transform:rotate(-7deg)}.role-dashboard__hero-mark strong{color:#315fe8;font:800 30px 'Plus Jakarta Sans',sans-serif}.role-dashboard__hero-mark span{position:absolute;top:7px;right:12px;color:#e8ad39;font-size:22px}.role-dashboard__section{display:grid;gap:15px}.role-dashboard__section-heading{display:flex;align-items:center;justify-content:space-between;gap:14px}.role-dashboard__section-heading h2{margin:0;color:#1c2b49;font:800 15px 'Plus Jakarta Sans',sans-serif}.role-dashboard__section-heading p{margin:5px 0 0;color:#8490a4;font-size:10px}.role-dashboard__text-link{color:#315fe8;font-size:11px;font-weight:700;text-decoration:none;white-space:nowrap}.role-dashboard__stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.role-dashboard__stat-card{display:flex;align-items:center;gap:13px;padding:18px 17px;border:1px solid #e9edf4;border-radius:13px;background:#fff}.role-dashboard__stat-icon,.role-dashboard__shortcut-icon{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:#eaf0ff;color:#315fe8;font-size:17px;font-weight:800}.role-dashboard__stat-card span,.role-dashboard__stat-card strong,.role-dashboard__stat-card small{display:block}.role-dashboard__stat-card span{color:#748198;font-size:10px;font-weight:600}.role-dashboard__stat-card strong{margin:5px 0 3px;color:#1e2d4a;font:800 22px 'Plus Jakarta Sans',sans-serif}.role-dashboard__stat-card small{color:#9aa4b5;font-size:9px}.role-dashboard__stat-card--secondary .role-dashboard__stat-icon{background:#e3f8ef;color:#169766}.role-dashboard__stat-card strong.role-dashboard__status{color:#169766;font-size:17px}.role-dashboard__loading-value{letter-spacing:3px}.role-dashboard__schedule-loading{display:grid;gap:10px}.role-dashboard__error{display:flex;align-items:center;justify-content:space-between;gap:12px}.role-dashboard__schedule-list{display:grid;gap:9px}.role-dashboard__schedule-item{display:flex;align-items:center;gap:16px;padding:14px 16px;border:1px solid #e9edf4;border-radius:12px;background:#fff}.role-dashboard__schedule-time{display:grid;gap:3px;min-width:58px}.role-dashboard__schedule-time strong{color:#263654;font-size:12px}.role-dashboard__schedule-time span{color:#8995a8;font-size:10px}.role-dashboard__schedule-info{display:grid;gap:4px;min-width:0}.role-dashboard__schedule-info strong{overflow:hidden;color:#263654;font-size:11px;text-overflow:ellipsis;white-space:nowrap}.role-dashboard__schedule-info span,.role-dashboard__room{color:#8995a8;font-size:10px}.role-dashboard__room{margin-left:auto;text-align:right}.role-dashboard__shortcut-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.role-dashboard__shortcut{display:flex;align-items:center;gap:11px;min-width:0;padding:16px 14px;border:1px solid #e9edf4;border-radius:13px;background:#fff;text-decoration:none;transition:transform .18s,box-shadow .18s}.role-dashboard__shortcut:hover{transform:translateY(-2px);box-shadow:0 10px 24px #263d6510}.role-dashboard__shortcut-icon{width:36px;height:36px;flex-basis:36px;border-radius:10px;font-size:15px}.role-dashboard__shortcut-copy{display:grid;gap:4px;min-width:0}.role-dashboard__shortcut-copy strong{color:#263654;font-size:11px}.role-dashboard__shortcut-copy small{color:#8995a8;font-size:9px;line-height:1.5}.role-dashboard__shortcut-arrow{margin-left:auto;color:#9aa8bf}.role-dashboard__homeroom-note{display:flex;gap:12px;padding:15px;border:1px solid #dfe9ff;border-radius:12px;background:#f0f5ff}.role-dashboard__note-icon{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:#dce7ff;color:#315fe8;font-weight:800}.role-dashboard__homeroom-note strong{color:#294678;font-size:11px}.role-dashboard__homeroom-note p{margin:5px 0 0;color:#6e7f9e;font-size:10px;line-height:1.7}
@media(max-width:900px){.role-dashboard__shortcut-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.role-dashboard{gap:22px}.role-dashboard__hero{min-height:150px;padding:22px}.role-dashboard__hero-mark{width:76px;height:76px;flex-basis:76px;border-radius:23px}.role-dashboard__hero-mark strong{font-size:22px}.role-dashboard__stat-grid,.role-dashboard__shortcut-grid{grid-template-columns:1fr}.role-dashboard__section-heading{align-items:flex-start}.role-dashboard__schedule-item{gap:10px;padding:12px}.role-dashboard__room{max-width:100px}}
@media(max-width:420px){.role-dashboard__hero-mark{display:none}.role-dashboard__section-heading{flex-direction:column}.role-dashboard__text-link{white-space:normal}}
.role-dashboard__activity-list{display:grid;gap:9px}.role-dashboard__activity-item{display:flex;align-items:center;gap:12px;min-width:0;padding:13px 15px;border:1px solid #e9edf4;border-radius:12px;background:#fff;text-decoration:none;transition:border-color .16s,transform .16s}.role-dashboard__activity-item:hover{transform:translateY(-1px);border-color:#cbd8f2}.role-dashboard__activity-mark{display:grid;width:35px;height:35px;flex:0 0 35px;place-items:center;border-radius:10px;background:#eaf0ff;color:#315fe8;font-size:12px;font-weight:800}.role-dashboard__activity-mark--gold{background:#fff3d8;color:#9f6d0c}.role-dashboard__activity-copy{display:grid;gap:5px;min-width:0;flex:1}.role-dashboard__activity-copy strong{overflow:hidden;color:#263654;font-size:11px;text-overflow:ellipsis;white-space:nowrap}.role-dashboard__activity-copy small{color:#8995a8;font-size:9px;line-height:1.5}.role-dashboard__activity-state{padding:5px 8px;border-radius:20px;background:#edf1f6;color:#63718a;font-size:8px;font-weight:750;text-transform:capitalize;white-space:nowrap}.role-dashboard__activity-state.is-published,.role-dashboard__activity-state.is-paid{background:#e4f6ec;color:#148157}.role-dashboard__activity-state.is-draft,.role-dashboard__activity-state.is-unpaid{background:#fff2d8;color:#9c6e10}.role-dashboard__activity-state.is-closed,.role-dashboard__activity-state.is-cancelled{background:#f1f2f4;color:#727d8c}.role-dashboard__activity-state.is-partial{background:#eaf0ff;color:#315fe8}
@media(max-width:600px){.role-dashboard__activity-item{align-items:flex-start;padding:12px}.role-dashboard__activity-state{margin-left:auto}.role-dashboard__activity-copy strong{white-space:normal}}
.role-dashboard.role-dashboard--student{grid-template-areas:"hero hero" "kpi kpi" "schedule assignments" "attendance bills" "shortcuts shortcuts";grid-template-columns:minmax(0,1.2fr) minmax(270px,.8fr)}
.role-dashboard.role-dashboard--teacher{grid-template-areas:"hero hero" "schedule assignments" "shortcuts shortcuts";grid-template-columns:minmax(0,1.15fr) minmax(270px,.85fr)}
.role-dashboard__hero{grid-area:hero}.role-dashboard__kpi-strip{grid-area:kpi;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.role-dashboard__section--schedule{grid-area:schedule}.role-dashboard__section--assignments{grid-area:assignments}.role-dashboard__section--attendance{grid-area:attendance}.role-dashboard__section--bills{grid-area:bills}.role-dashboard__section--shortcuts{grid-area:shortcuts}
.role-dashboard__identity-line{font-weight:600;color:#3d5377 !important}
.role-dashboard__kpi-card{display:flex;align-items:center;gap:14px;padding:16px 18px;border:1px solid #e6ecf3;border-radius:14px;background:#fff;text-decoration:none;transition:transform .16s,box-shadow .16s}.role-dashboard__kpi-card:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgb(30 45 74 / 6%)}
.role-dashboard__kpi-card small{display:block;color:#748198;font-size:11px;font-weight:600}.role-dashboard__kpi-card strong{display:block;margin:3px 0 2px;color:#1b2c50;font:800 18px 'Plus Jakarta Sans',sans-serif}.role-dashboard__kpi-card span:not(.role-dashboard__kpi-icon){display:block;color:#8995a8;font-size:10px}
.role-dashboard__kpi-icon{display:grid;place-items:center;width:44px;height:44px;flex:0 0 44px;border-radius:12px;font-weight:800;font-size:16px}
.role-dashboard__kpi-icon--green{background:#e4f7ed;color:#15803d}.role-dashboard__kpi-icon--teal{background:#e0f7f4;color:#0f766e}.role-dashboard__kpi-icon--blue{background:#eaf0ff;color:#1d4ed8}
.role-dashboard__attendance-card{display:flex;align-items:center;gap:20px;padding:18px;border:1px solid #e9edf4;border-radius:14px;background:#fff}
.role-dashboard__donut{position:relative;width:96px;height:96px;flex:0 0 96px}.role-dashboard__donut svg{width:100%;height:100%}.role-dashboard__donut-label{position:absolute;inset:0;display:grid;place-content:center;text-align:center}.role-dashboard__donut-label strong{color:#15803d;font:800 18px 'Plus Jakarta Sans',sans-serif}.role-dashboard__donut-label span{color:#697b9a;font-size:10px;font-weight:600}
.role-dashboard__attendance-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;flex:1;text-align:center}.role-dashboard__attendance-stats strong{display:block;font:800 18px 'Plus Jakarta Sans',sans-serif}.role-dashboard__attendance-stats span{color:#697b9a;font-size:11px}
.role-dashboard__attendance-stats .is-present{color:#067647}.role-dashboard__attendance-stats .is-excused{color:#175cd3}.role-dashboard__attendance-stats .is-sick{color:#b54708}.role-dashboard__attendance-stats .is-absent{color:#b42318}
@media(max-width:760px){.role-dashboard.role-dashboard--student,.role-dashboard.role-dashboard--teacher{grid-template-areas:"hero" "kpi" "schedule" "assignments" "attendance" "bills" "shortcuts";grid-template-columns:minmax(0,1fr)}.role-dashboard__kpi-strip{grid-template-columns:1fr}.role-dashboard__attendance-card{flex-direction:column}}
.role-dashboard__hero { position: relative; isolation: isolate; }
.role-dashboard__hero::after { position: absolute; z-index: -1; right: -34px; bottom: -90px; width: 250px; height: 250px; border: 1px solid #dce8ef; border-radius: 50%; content: ''; }
.role-dashboard__section-heading { padding-bottom: 12px; border-bottom: 1px solid #edf1f4; }
.role-dashboard__stat-grid { grid-template-columns: repeat(3,minmax(0,1fr)); }
.role-dashboard__shortcut-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
@media(max-width:760px){.role-dashboard__stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:480px){.role-dashboard__stat-grid,.role-dashboard__shortcut-grid{grid-template-columns:1fr}}
</style>

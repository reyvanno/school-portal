import { getMyFeeBills } from "@/modules/finance/services/finance.service";
import {
  getAssignmentSubmissions,
  getLearningAssignments,
  getMySubmission,
} from "@/modules/assignments/services/assignments.service";
import { getDashboardSchedule } from "@/modules/dashboard/services/dashboard.service";
import { getReportCards } from "@/modules/grades/services/grades.service";
import { getTeachingAttendanceSessions } from "@/modules/attendance/services/attendance.service";
import {
  getAllHomeroomAssignments,
  getAllHomeroomSemesters,
  getHomeroomAttendanceRecap,
} from "@/modules/homeroom/services/homeroom.service";
import { getOrders } from "@/modules/cooperative/services/cooperative.service";
import {
  getMyFineInvoices,
  getMyLibraryLoans,
  getMyLibraryNotifications,
  getMyLibraryReservations,
  markLibraryNotificationRead,
} from "@/modules/library/services/library.service";
import { NOTIFICATION_TYPE_META } from "@/modules/library/utils/library.formatters";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const HOMEROOM_ABSENT_THRESHOLD = 3;
const MAX_ASSIGNMENT_FANOUT = 5;

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function getJakartaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatRemainingCountdown(ms) {
  if (ms <= 0) return "segera berakhir";
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `Sisa ${minutes} menit`;
  if (minutes === 0) return `Sisa ${hours} jam`;
  return `Sisa ${hours} jam ${minutes} menit`;
}

function formatBillPeriod(year, month) {
  const label = MONTH_NAMES[(Number(month) || 1) - 1] || `Bulan ${month}`;
  return `${label} ${year}`;
}

function formatShortDate(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

function formatShortDateTime(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

async function collectStudentFinanceNotifications() {
  const result = await getMyFeeBills({ page: 1, perPage: 50 });
  const bills = Array.isArray(result?.data) ? result.data : [];
  const items = [];

  for (const bill of bills) {
    if (
      bill.state === "open" &&
      ["unpaid", "partial"].includes(bill.payment_status) &&
      Number(bill.balance_amount) > 0
    ) {
      const period = formatBillPeriod(bill.period_year, bill.period_month);
      const statusText = bill.payment_status === "partial" ? "dibayar sebagian" : "belum dibayar";
      items.push({
        id: `finance-bill-${bill.id}-${bill.payment_status}`,
        module: "finance",
        categoryLabel: "Keuangan",
        priority: 1,
        persistent: true,
        serverNotificationId: null,
        isRead: false,
        title: `Tagihan Sekolah ${period} Belum Lunas`,
        message: `Status ${statusText}. Sisa tagihan ${formatRupiah(bill.balance_amount)}.`,
        metaLabel: "Prioritas 1 · Bertahan sampai dibayar",
        timestamp: `${bill.period_year}-${String(bill.period_month).padStart(2, "0")}-01`,
        to: { name: "finance-bill-detail", params: { id: bill.id } },
      });
    }
  }
  return items;
}

async function collectStudentAcademicNotifications() {
  const now = Date.now();
  const items = [];
  const [assignmentsRes, scheduleRes, reportsRes] = await Promise.allSettled([
    getLearningAssignments({ page: 1, perPage: 30 }),
    getDashboardSchedule(),
    getReportCards({ page: 1, perPage: 10, state: "published" }),
  ]);

  if (assignmentsRes.status === "fulfilled") {
    const assignments = Array.isArray(assignmentsRes.value?.data) ? assignmentsRes.value.data : [];
    const published = assignments.filter((a) => a.state === "published");

    // Prioritaskan tugas yang paling dekat tenggatnya untuk dicek status submission-nya (hemat request)
    const urgentCandidates = published
      .filter((a) => {
        if (!a.due_at) return false;
        const diff = Date.parse(a.due_at) - now;
        return diff > 0 && diff <= DAY_MS;
      })
      .sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at));

    const recentCandidates = published
      .filter((a) => !urgentCandidates.some((u) => u.id === a.id))
      .slice(0, Math.max(0, MAX_ASSIGNMENT_FANOUT - urgentCandidates.length));

    const toCheck = [...urgentCandidates.slice(0, MAX_ASSIGNMENT_FANOUT), ...recentCandidates];
    const settledSubs = await Promise.allSettled(toCheck.map((a) => getMySubmission(a.id)));

    toCheck.forEach((assignment, idx) => {
      const subRes = settledSubs[idx];
      const submission = subRes?.status === "fulfilled" ? subRes.value : null;
      const dueMs = assignment.due_at ? Date.parse(assignment.due_at) : NaN;
      const diffMs = Number.isFinite(dueMs) ? dueMs - now : NaN;

      // Opsi A: H-1 deadline bertahan sampai siswa mengumpulkan (submitted/graded) atau waktu habis
      const isUrgentH1 = Number.isFinite(diffMs) && diffMs > 0 && diffMs <= DAY_MS;
      const isUnsubmitted = !submission || submission.state === "pending";

      if (isUrgentH1 && isUnsubmitted) {
        items.push({
          id: `academic-due-h1-${assignment.id}`,
          module: "academic",
          categoryLabel: "Tugas H-1",
          priority: 2,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `Tenggat H-1: ${assignment.title}`,
          message: `${formatRemainingCountdown(diffMs)} · Batas ${formatShortDateTime(assignment.due_at)}.`,
          metaLabel: "Prioritas 2 · Segera kumpulkan",
          timestamp: assignment.due_at,
          to: { name: "assignment-detail", params: { id: assignment.id } },
        });
      } else if (submission?.state === "graded" && submission.score_is_set) {
        items.push({
          id: `academic-graded-${assignment.id}-r${submission.revision_number}-${submission.score}`,
          module: "academic",
          categoryLabel: "Nilai Tugas",
          priority: 3,
          persistent: false,
          serverNotificationId: null,
          isRead: false,
          title: `Nilai Tugas Keluar: ${assignment.title}`,
          message: `Nilai Anda ${submission.score}${assignment.max_score ? ` / ${assignment.max_score}` : ""}. Klik untuk melihat umpan balik guru.`,
          metaLabel: "Akademik · Nilai",
          timestamp: submission.submitted_at || assignment.due_at || "",
          to: { name: "assignment-detail", params: { id: assignment.id } },
        });
      }
    });
  }

  if (scheduleRes.status === "fulfilled" && Array.isArray(scheduleRes.value)) {
    const today = getJakartaDate();
    for (const slot of scheduleRes.value) {
      if (slot.occurrence_status === "substitute" || slot.occurrence_status === "cancelled") {
        const isCancelled = slot.occurrence_status === "cancelled";
        items.push({
          id: `academic-schedule-${slot.id}-${today}-${slot.occurrence_status}`,
          module: "academic",
          categoryLabel: "Jadwal Hari Ini",
          priority: 2,
          persistent: false,
          serverNotificationId: null,
          isRead: false,
          title: isCancelled
            ? `Sesi Dibatalkan: ${slot.subject_name || "Mata Pelajaran"}`
            : `Guru Pengganti: ${slot.subject_name || "Mata Pelajaran"}`,
          message: `${slot.start_time || ""}–${slot.end_time || ""}${slot.room_name ? ` · Ruang ${slot.room_name}` : ""}.`,
          metaLabel: "Jadwal Pelajaran",
          timestamp: today,
          to: { name: "schedule" },
        });
      }
    }
  }

  if (reportsRes.status === "fulfilled" && Array.isArray(reportsRes.value?.data)) {
    for (const report of reportsRes.value.data) {
      if (report.state === "published") {
        items.push({
          id: `academic-report-${report.id}-v${report.snapshot_version}`,
          module: "academic",
          categoryLabel: "Rapor",
          priority: 3,
          persistent: false,
          serverNotificationId: null,
          isRead: false,
          title: "Rapor Akademik Telah Diterbitkan",
          message: `Rapor semester telah tersedia untuk ditinjau${report.published_at ? ` (${formatShortDate(report.published_at)})` : ""}.`,
          metaLabel: "Rapor Akademik",
          timestamp: report.published_at || "",
          to: { name: "report-card-detail", params: { id: report.id } },
        });
      }
    }
  }

  return items;
}

async function collectStudentCooperativeNotifications() {
  const result = await getOrders({ page: 1, per_page: 25 });
  const orders = Array.isArray(result?.data) ? result.data : [];
  const items = [];

  for (const order of orders) {
    if (order.koperasi_status === "ready_pickup" || order.koperasi_status === "partial_pickup") {
      const isPartial = order.koperasi_status === "partial_pickup";
      items.push({
        id: `coop-pickup-${order.id}-${order.koperasi_status}`,
        module: "cooperative",
        categoryLabel: "Koperasi",
        priority: 2,
        persistent: true,
        serverNotificationId: null,
        isRead: false,
        title: isPartial
          ? `Pesanan Koperasi ${order.name} Siap Diambil (Sisa Item)`
          : `Pesanan Koperasi ${order.name} Siap Diambil`,
        message: `Silakan ambil barang pesanan Anda (${order.item_count} item) di loket Koperasi Sekolah.`,
        metaLabel: "Koperasi · Siap Diambil",
        timestamp: order.date_order || "",
        to: { name: "cooperative-order-detail", params: { id: order.id } },
      });
    } else if (order.koperasi_status === "waiting_payment") {
      const methodText = order.payment_method_choice === "transfer" ? "QRIS Koperasi" : "Tunai di loket";
      items.push({
        id: `coop-waitpay-${order.id}`,
        module: "cooperative",
        categoryLabel: "Koperasi",
        priority: 3,
        persistent: false,
        serverNotificationId: null,
        isRead: false,
        title: `Pesanan Koperasi ${order.name} Menunggu Pembayaran`,
        message: `Total ${formatRupiah(order.amount_total)} (${methodText}). Klik untuk detail & invoice.`,
        metaLabel: "Koperasi · Menunggu Bayar",
        timestamp: order.date_order || "",
        to: { name: "cooperative-order-detail", params: { id: order.id } },
      });
    }
  }

  return items;
}

async function collectBorrowerLibraryNotifications() {
  const [loansRes, reservationsRes, finesRes, nativeNotifsRes] = await Promise.allSettled([
    getMyLibraryLoans({ page: 1, perPage: 20, status: "approved" }),
    getMyLibraryReservations({ page: 1, perPage: 20, state: "approved" }),
    getMyFineInvoices({ page: 1, perPage: 20 }),
    getMyLibraryNotifications({ page: 1, perPage: 20, unreadOnly: true }),
  ]);

  const items = [];
  const coveredReservationIds = new Set();

  if (loansRes.status === "fulfilled" && Array.isArray(loansRes.value?.data)) {
    for (const loan of loansRes.value.data) {
      if (loan.status === "approved") {
        items.push({
          id: `lib-loan-approved-${loan.id}`,
          module: "library",
          categoryLabel: "Perpustakaan",
          priority: 2,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `Pinjaman ${loan.name || `#${loan.id}`} Disetujui (Siap Ambil)`,
          message: "Pengajuan peminjaman buku telah disetujui petugas. Silakan ambil buku di perpustakaan.",
          metaLabel: "Perpustakaan · Siap Ambil",
          timestamp: loan.approved_at || loan.request_date || "",
          to: { name: "library", query: { tab: "my-loans" } },
        });
      }
    }
  }

  if (reservationsRes.status === "fulfilled" && Array.isArray(reservationsRes.value?.data)) {
    for (const resv of reservationsRes.value.data) {
      if (resv.state === "approved") {
        coveredReservationIds.add(resv.id);
        const bookTitle = resv.book_title || resv.book?.title || "Buku Reservasi";
        items.push({
          id: `lib-resv-ready-${resv.id}`,
          module: "library",
          categoryLabel: "Reservasi FIFO",
          priority: 2,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `Buku Reservasi Siap Diambil: ${bookTitle}`,
          message: resv.expiry_date
            ? `Antrean FIFO Anda sudah tersedia. Segera ambil sebelum ${formatShortDate(resv.expiry_date)}.`
            : "Antrean reservasi FIFO Anda sudah tersedia di perpustakaan.",
          metaLabel: "Perpustakaan · FIFO Siap Ambil",
          timestamp: resv.approved_at || resv.reservation_date || "",
          to: { name: "library", query: { tab: "my-reservations" } },
        });
      }
    }
  }

  if (finesRes.status === "fulfilled" && Array.isArray(finesRes.value?.data)) {
    for (const fine of finesRes.value.data) {
      if (["open", "partial"].includes(fine.state)) {
        const remaining = fine.amount_residual ?? fine.balance_amount ?? fine.amount_total ?? 0;
        items.push({
          id: `lib-fine-${fine.id}-${fine.state}`,
          module: "library",
          categoryLabel: "Denda Perpustakaan",
          priority: 1,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `Tagihan Denda Perpustakaan ${fine.name || ""}`.trim(),
          message: `Tagihan denda sebesar ${formatRupiah(remaining)} belum lunas. Selesaikan di loket perpustakaan.`,
          metaLabel: "Prioritas 1 · Bertahan sampai lunas",
          timestamp: fine.issue_date || fine.created_at || "",
          to: { name: "library", query: { tab: "my-fines" } },
        });
      }
    }
  }

  if (nativeNotifsRes.status === "fulfilled" && Array.isArray(nativeNotifsRes.value?.data)) {
    for (const n of nativeNotifsRes.value.data) {
      if (n.is_read) continue;
      if (n.notification_type === "reservation_ready" && n.reservation_id && coveredReservationIds.has(n.reservation_id)) {
        continue;
      }
      const typeMeta = NOTIFICATION_TYPE_META[n.notification_type];
      const priority = n.notification_type === "overdue" ? 1 : n.notification_type === "due_h1" || n.notification_type === "reservation_ready" ? 2 : 3;
      items.push({
        id: `lib-native-${n.id}`,
        module: "library",
        categoryLabel: typeMeta?.label || "Perpustakaan",
        priority,
        persistent: false,
        serverNotificationId: n.id,
        isRead: Boolean(n.is_read),
        title: n.title || typeMeta?.label || "Notifikasi Perpustakaan",
        message: n.message || "Periksa detail notifikasi di halaman Perpustakaan.",
        metaLabel: `Perpustakaan · ${typeMeta?.label || "Info"}`,
        timestamp: n.due_date || n.target_date || "",
        to: { name: "library", query: { tab: "notifications" } },
      });
    }
  }

  return items;
}

async function collectSubjectTeacherNotifications() {
  const today = getJakartaDate();
  const now = Date.now();
  const items = [];

  const [sessionsRes, assignmentsRes, scheduleRes] = await Promise.allSettled([
    getTeachingAttendanceSessions({ date: today, state: "open", page: 1, perPage: 20 }),
    getLearningAssignments({ page: 1, perPage: 20 }),
    getDashboardSchedule(),
  ]);

  if (sessionsRes.status === "fulfilled" && Array.isArray(sessionsRes.value?.data)) {
    for (const session of sessionsRes.value.data) {
      if (session.state === "open") {
        items.push({
          id: `teacher-att-open-${session.id}`,
          module: "academic",
          categoryLabel: "Sesi Kehadiran",
          priority: 1,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `Absensi Hari Ini Belum Disubmit`,
          message: `Sesi kehadiran tanggal ${formatShortDate(session.date)} masih berstatus terbuka. Segera lengkapi dan submit.`,
          metaLabel: "Prioritas 1 · Bertahan sampai submit",
          timestamp: session.date,
          to: { name: "teaching-attendance-detail", params: { id: session.id } },
        });
      }
    }
  }

  if (assignmentsRes.status === "fulfilled" && Array.isArray(assignmentsRes.value?.data)) {
    const assignments = assignmentsRes.value.data;

    // 1. Cek tugas draft mendekati tenggat (<= 48 jam)
    for (const a of assignments) {
      if (a.state === "draft" && a.due_at) {
        const diff = Date.parse(a.due_at) - now;
        if (diff > 0 && diff <= 2 * DAY_MS) {
          items.push({
            id: `teacher-draft-due-${a.id}`,
            module: "academic",
            categoryLabel: "Draft Tugas",
            priority: 3,
            persistent: false,
            serverNotificationId: null,
            isRead: false,
            title: `Draft Tugas Belum Dipublikasikan: ${a.title}`,
            message: `Tenggat ${formatShortDateTime(a.due_at)} sudah dekat. Publikasikan agar siswa dapat mengerjakan.`,
            metaLabel: "Tugas Pembelajaran",
            timestamp: a.due_at,
            to: { name: "assignment-detail", params: { id: a.id } },
          });
        }
      }
    }

    // 2. Cek pengumpulan siswa yang menunggu penilaian pada maks. 5 tugas aktif terbaru
    const activeAssignments = assignments
      .filter((a) => a.state === "published" || a.state === "closed")
      .slice(0, MAX_ASSIGNMENT_FANOUT);

    const settledSubs = await Promise.allSettled(
      activeAssignments.map((a) => getAssignmentSubmissions(a.id)),
    );

    activeAssignments.forEach((assignment, idx) => {
      const res = settledSubs[idx];
      if (res?.status !== "fulfilled") return;
      const rows = Array.isArray(res.value?.data) ? res.value.data : [];
      const waitingCount = rows.filter(
        (s) => (s.state === "submitted" || s.state === "late") && !s.score_is_set,
      ).length;
      if (waitingCount > 0) {
        items.push({
          id: `teacher-ungraded-${assignment.id}-${waitingCount}`,
          module: "academic",
          categoryLabel: "Menunggu Penilaian",
          priority: 2,
          persistent: true,
          serverNotificationId: null,
          isRead: false,
          title: `${waitingCount} Jawaban Menunggu Dinilai`,
          message: `Tugas "${assignment.title}" memiliki ${waitingCount} pengumpulan siswa yang belum diberi nilai.`,
          metaLabel: "Prioritas 2 · Tugas Siswa",
          timestamp: assignment.due_at || "",
          to: { name: "assignment-detail", params: { id: assignment.id } },
        });
      }
    });
  }

  if (scheduleRes.status === "fulfilled" && Array.isArray(scheduleRes.value)) {
    for (const slot of scheduleRes.value) {
      if (slot.occurrence_status === "substitute" || slot.occurrence_status === "cancelled") {
        const isCancelled = slot.occurrence_status === "cancelled";
        items.push({
          id: `teacher-schedule-${slot.id}-${today}-${slot.occurrence_status}`,
          module: "academic",
          categoryLabel: "Jadwal Mengajar",
          priority: 2,
          persistent: false,
          serverNotificationId: null,
          isRead: false,
          title: isCancelled
            ? `Sesi Mengajar Dibatalkan: ${slot.subject_name || "Mapel"}`
            : `Jadwal Guru Pengganti: ${slot.subject_name || "Mapel"}`,
          message: `${slot.class_name || "Kelas"} · ${slot.start_time || ""}–${slot.end_time || ""}${slot.room_name ? ` · ${slot.room_name}` : ""}.`,
          metaLabel: "Jadwal Hari Ini",
          timestamp: today,
          to: { name: "schedule" },
        });
      }
    }
  }

  return items;
}

async function collectHomeroomTeacherNotifications() {
  const items = [];

  const [reportsRes, assignmentsRes, semestersRes] = await Promise.allSettled([
    getReportCards({ page: 1, perPage: 20, state: "generated" }),
    getAllHomeroomAssignments(),
    getAllHomeroomSemesters(),
  ]);

  if (reportsRes.status === "fulfilled" && Array.isArray(reportsRes.value?.data)) {
    const generatedCount = reportsRes.value.meta?.total ?? reportsRes.value.data.length;
    if (generatedCount > 0) {
      items.push({
        id: `homeroom-reports-generated-${generatedCount}`,
        module: "homeroom",
        categoryLabel: "Rapor Kelas",
        priority: 2,
        persistent: true,
        serverNotificationId: null,
        isRead: false,
        title: `${generatedCount} Rapor Kelas Menunggu Review Wali Kelas`,
        message: "Terdapat rapor siswa yang telah digenerate dan menunggu catatan atau verifikasi wali kelas.",
        metaLabel: "Prioritas 2 · Wali Kelas",
        timestamp: getJakartaDate(),
        to: { name: "homeroom-reports", query: { state: "generated" } },
      });
    }
  }

  if (
    assignmentsRes.status === "fulfilled" &&
    semestersRes.status === "fulfilled" &&
    Array.isArray(assignmentsRes.value) &&
    Array.isArray(semestersRes.value)
  ) {
    const activeAssignment =
      assignmentsRes.value.find((a) => a.active) || assignmentsRes.value[0];
    if (activeAssignment) {
      const matchingSemester =
        semestersRes.value.find(
          (s) =>
            Number(s.academic_year_id) === Number(activeAssignment.academic_year_id) &&
            s.active,
        ) ||
        semestersRes.value.find(
          (s) => Number(s.academic_year_id) === Number(activeAssignment.academic_year_id),
        ) ||
        semestersRes.value[0];

      if (matchingSemester) {
        try {
          const recap = await getHomeroomAttendanceRecap(
            activeAssignment.class_id,
            matchingSemester.id,
          );
          const highAbsentStudents = (recap?.students || []).filter(
            (s) => Number(s.absent) >= HOMEROOM_ABSENT_THRESHOLD,
          );
          if (highAbsentStudents.length > 0) {
            items.push({
              id: `homeroom-absent-alert-${activeAssignment.class_id}-${matchingSemester.id}-${highAbsentStudents.length}`,
              module: "homeroom",
              categoryLabel: "Absensi Kelas",
              priority: 2,
              persistent: false,
              serverNotificationId: null,
              isRead: false,
              title: `${highAbsentStudents.length} Siswa Memiliki Alpha >= ${HOMEROOM_ABSENT_THRESHOLD} Sesi`,
              message: "Periksa rekap absensi kelas perwalian Anda untuk tindak lanjut pembinaan siswa.",
              metaLabel: "Wali Kelas · Presensi",
              timestamp: getJakartaDate(),
              to: { name: "homeroom-attendance" },
            });
          }
        } catch {
          // Abaikan bila rekap kelas belum tersedia untuk semester ini.
        }
      }
    }
  }

  return items;
}

export async function fetchAggregatedNotifications({ roles = [] } = {}) {
  const roleSet = new Set(Array.isArray(roles) ? roles : []);
  const tasks = [];

  if (roleSet.has("student")) {
    tasks.push(collectStudentFinanceNotifications());
    tasks.push(collectStudentAcademicNotifications());
    tasks.push(collectStudentCooperativeNotifications());
  }

  if (roleSet.has("subject_teacher")) {
    tasks.push(collectSubjectTeacherNotifications());
  }

  if (roleSet.has("homeroom_teacher")) {
    tasks.push(collectHomeroomTeacherNotifications());
  }

  if (
    roleSet.has("student") ||
    roleSet.has("subject_teacher") ||
    roleSet.has("homeroom_teacher")
  ) {
    tasks.push(collectBorrowerLibraryNotifications());
  }

  if (!tasks.length) {
    return { items: [], partialError: false };
  }

  const settled = await Promise.allSettled(tasks);
  const items = [];
  let failedCount = 0;

  for (const res of settled) {
    if (res.status === "fulfilled" && Array.isArray(res.value)) {
      items.push(...res.value);
    } else if (res.status === "rejected") {
      failedCount += 1;
    }
  }

  const uniqueMap = new Map();
  for (const item of items) {
    if (!uniqueMap.has(item.id)) {
      uniqueMap.set(item.id, item);
    }
  }

  return {
    items: Array.from(uniqueMap.values()),
    partialError: failedCount > 0,
  };
}

export { markLibraryNotificationRead };

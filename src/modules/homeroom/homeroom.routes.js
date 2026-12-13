const homeroomRoutes = [
  {
    path: "/homeroom",
    name: "homeroom-dashboard",
    component: () => import("./pages/HomeroomDashboardPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Dashboard Wali Kelas" },
  },
  {
    path: "/homeroom/schedule",
    name: "homeroom-schedule",
    component: () => import("./pages/HomeroomSchedulePage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Jadwal Kelas" },
  },
  {
    path: "/homeroom/students",
    name: "homeroom-students",
    component: () => import("./pages/HomeroomStudentsPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Data Siswa" },
  },
  {
    path: "/homeroom/students/:id",
    name: "homeroom-student-detail",
    component: () => import("./pages/HomeroomStudentDetailPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Biodata Siswa" },
  },
  {
    path: "/homeroom/attendance",
    name: "homeroom-attendance",
    component: () => import("./pages/HomeroomAttendancePage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Absensi Kelas" },
  },
  {
    path: "/homeroom/grades",
    name: "homeroom-grades",
    component: () => import("./pages/HomeroomGradesPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Monitoring Nilai" },
  },
  {
    path: "/homeroom/spp",
    name: "homeroom-spp",
    component: () => import("./pages/HomeroomSppPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "SPP Kelas" },
  },
  {
    path: "/homeroom/spp/:id",
    name: "homeroom-spp-detail",
    component: () => import("./pages/HomeroomSppDetailPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Rincian Tagihan SPP" },
  },
  {
    path: "/homeroom/reports",
    name: "homeroom-reports",
    component: () => import("../grades/pages/ReportCardsPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Rapor Kelas" },
  },
  {
    path: "/homeroom/reports/:id",
    name: "homeroom-report-detail",
    component: () => import("./pages/HomeroomReportDetailPage.vue"),
    meta: { requiresAuth: true, allowedRoles: ["homeroom_teacher"], title: "Rincian Rapor Kelas" },
  },
];

export default homeroomRoutes;
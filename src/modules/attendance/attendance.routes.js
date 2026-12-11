const attendanceRoutes = [
  {
    path: "/attendance",
    name: "attendance",
    component: () => import("./pages/AttendancePage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student"],
      title: "Kehadiran Saya",
    },
  },
  {
    path: "/teaching-attendance",
    name: "teaching-attendance",
    component: () => import("./pages/TeachingAttendancePage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["subject_teacher"],
      title: "Sesi Kehadiran",
    },
  },
  {
    path: "/teaching-attendance/:id",
    name: "teaching-attendance-detail",
    component: () => import("./pages/TeachingAttendanceDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["subject_teacher"],
      title: "Detail Sesi Kehadiran",
    },
  },
];

export default attendanceRoutes;

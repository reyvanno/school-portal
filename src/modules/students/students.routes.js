const studentsRoutes = [
  {
    path: "/students",
    name: "students",
    component: () => import("./pages/StudentsPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["academic_admin", "system_admin"],
      title: "Manajemen Siswa",
    },
  },
];

export default studentsRoutes;

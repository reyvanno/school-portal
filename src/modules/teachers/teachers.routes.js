const teachersRoutes = [
  {
    path: "/teachers",
    name: "teachers",
    component: () => import("./pages/TeachersPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["academic_admin", "system_admin"],
      title: "Manajemen Guru",
    },
  },
];

export default teachersRoutes;

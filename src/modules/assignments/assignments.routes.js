const assignmentsRoutes = [
  {
    path: "/assignments",
    name: "assignments",
    component: () => import("./pages/AssignmentsPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "academic_admin", "system_admin"],
      title: "Tugas Pembelajaran",
    },
  },
  {
    path: "/assignments/:id",
    name: "assignment-detail",
    component: () => import("./pages/AssignmentDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "academic_admin", "system_admin"],
      title: "Detail Tugas",
    },
  },
];

export default assignmentsRoutes;

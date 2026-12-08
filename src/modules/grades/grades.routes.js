const gradesRoutes = [
  {
    path: "/grades",
    name: "grades",
    component: () => import("./pages/GradebooksPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Nilai Akademik",
    },
  },
  {
    path: "/grades/:id",
    name: "gradebook-detail",
    component: () => import("./pages/GradebookDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Detail Komponen Nilai",
    },
  },
  {
    path: "/report-cards",
    name: "report-cards",
    component: () => import("./pages/ReportCardsPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Rapor Akademik",
    },
  },
  {
    path: "/report-cards/:id",
    name: "report-card-detail",
    component: () => import("./pages/ReportCardDetailPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Detail Rapor Akademik",
    },
  },
];

export default gradesRoutes;

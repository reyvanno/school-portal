const scheduleRoutes = [
  {
    path: "/schedule",
    name: "schedule",
    component: () => import("./pages/SchedulePage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher"],
      title: "Jadwal Pelajaran",
    },
  },
];

export default scheduleRoutes;

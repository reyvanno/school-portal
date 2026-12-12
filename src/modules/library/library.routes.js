const libraryRoutes = [
  {
    path: "/library",
    name: "library",
    component: () => import("./pages/LibraryPage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: [
        "student",
        "subject_teacher",
        "homeroom_teacher",
      ],
      title: "Perpustakaan",
    },
  },
];

export default libraryRoutes;

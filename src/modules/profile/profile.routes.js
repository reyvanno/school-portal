const profileRoutes = [
  {
    path: "/profile",
    name: "profile",
    component: () => import("./pages/ProfilePage.vue"),
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Akun Saya",
    },
  },
];

export default profileRoutes;

import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import moduleRoutes from "../modules";

import Lobby from "../pages/Lobby.vue";
import Login from "../pages/Login.vue";
import Dashboard from "../pages/Dashboard.vue";
import Unauthorized from "../pages/Unauthorized.vue";

const routes = [
  {
    path: "/",
    name: "lobby",
    component: Lobby,
  },
  {
    path: "/login",
    name: "login",
    component: Login,
    meta: {
      guestOnly: true,
    },
  },
  {
    path: "/dashboard",
    name: "dashboard",
    component: Dashboard,
    meta: {
      requiresAuth: true,
      allowedRoles: ["student", "subject_teacher", "homeroom_teacher"],
      title: "Dashboard",
    },
  },
  {
    path: "/unauthorized",
    name: "unauthorized",
    component: Unauthorized,
    meta: {
      title: "Akses Ditolak",
    },
  },

  // Route dari seluruh modul
  ...moduleRoutes,

  // Component Playground hanya tersedia saat development
  ...(import.meta.env.DEV
    ? [
        {
          path: "/dev/components",
          name: "component-playground",
          component: () => import("../dev/ComponentPlayground.vue"),
          meta: { requiresAuth: true, allowedRoles: ["student", "subject_teacher", "homeroom_teacher"] },
        },
      ]
    : []),

  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,

  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;

    if (to.hash) {
      return {
        el: to.hash,
        behavior: "smooth",
      };
    }

    return { top: 0 };
  },
});

if (typeof window !== "undefined") {
  window.addEventListener("school-portal:session-expired", () => {
    const current = router.currentRoute.value;
    const isProtected =
      current.meta.requiresAuth ||
      (Array.isArray(current.meta.allowedRoles) &&
        current.meta.allowedRoles.length > 0);

    if (isProtected) {
      router.replace({
        name: "login",
        query: { redirect: current.fullPath },
      });
    }
  });
}

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  const allowedRoles = to.meta.allowedRoles;
  const requiresAuth =
    to.meta.requiresAuth ||
    (Array.isArray(allowedRoles) && allowedRoles.length > 0);

  if (requiresAuth || to.meta.guestOnly) {
    const authenticated = await auth.ensureSession();

    if (requiresAuth && !authenticated) {
      return {
        name: "login",
        query: {
          redirect: to.fullPath,
        },
      };
    }

    if (
      requiresAuth &&
      Array.isArray(allowedRoles) &&
      allowedRoles.length > 0 &&
      !allowedRoles.some((role) => auth.hasRole(role))
    ) {
      return { name: "unauthorized" };
    }

    if (to.meta.guestOnly && authenticated) {
      if (auth.hasRole("academic_admin") || auth.hasRole("system_admin")) {
        return { name: "assignments" };
      }
      return { name: "dashboard" };
    }
  }
});

export default router;

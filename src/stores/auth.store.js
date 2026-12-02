import { defineStore } from "pinia";
import { computed, ref } from "vue";

import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
} from "../services/auth.service";

function extractUser(payload) {
  if (payload?.success !== true) {
    return null;
  }

  const user = payload?.data;

  if (
    !user ||
    typeof user !== "object" ||
    !Number.isInteger(user.id) ||
    typeof user.login !== "string" ||
    !user.login ||
    typeof user.name !== "string" ||
    !user.name ||
    !Array.isArray(user.roles) ||
    !Array.isArray(user.permissions) ||
    (user.active !== undefined && typeof user.active !== "boolean") ||
    user.active === false
  ) {
    return null;
  }

  return {
    ...user,
    roles: user.roles.filter((role) => typeof role === "string"),
    permissions: user.permissions.filter((permission) => typeof permission === "string"),
  };
}

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const checked = ref(false);
  const loading = ref(false);

  const isAuthenticated = computed(() => Boolean(user.value));

  /** Mengecek apakah pengguna memiliki role dengan nama yang diberikan. */
  function hasRole(role) {
    if (
      !user.value ||
      typeof role !== "string" ||
      !Array.isArray(user.value.roles)
    ) {
      return false;
    }

    return user.value.roles.includes(role);
  }

  /** Mengecek permission persis sesuai string dari backend. */
  function hasPermission(permission) {
    return Boolean(
      user.value &&
        typeof permission === "string" &&
        Array.isArray(user.value.permissions) &&
        user.value.permissions.includes(permission),
    );
  }

  /**
   * Login menggunakan identifier dari form login.
   */
  async function login(login, password) {
    loading.value = true;
    user.value = null;
    checked.value = false;

    try {
      await loginRequest(login, password);

      const session = await getCurrentUser();
      const authenticatedUser = extractUser(session.data);

      if (session.status < 200 || session.status >= 300 || !authenticatedUser) {
        throw new Error(
          session.data?.error?.message ||
            "Login berhasil dikirim, tetapi sesi belum terverifikasi.",
        );
      }

      user.value = authenticatedUser;
      checked.value = true;

      return authenticatedUser;
    } catch (error) {
      user.value = null;
      checked.value = false;
      throw error;
    } finally {
      loading.value = false;
    }
  }

  /**
   * Memeriksa session saat aplikasi dibuka atau route diakses.
   */
  async function ensureSession() {
    if (checked.value) {
      return isAuthenticated.value;
    }

    try {
      const session = await getCurrentUser();

      if (session.status >= 200 && session.status < 300) {
        const authenticatedUser = extractUser(session.data);

        if (authenticatedUser) {
          user.value = authenticatedUser;
          checked.value = true;

          return true;
        }
      }
    } catch (error) {
      console.error("Gagal memeriksa session:", error.message);
    }

    user.value = null;
    checked.value = true;

    return false;
  }

  /** Logout pengguna dan bersihkan state sesi lokal. */
  async function logout() {
    loading.value = true;

    try {
      await logoutRequest();
    } finally {
      user.value = null;
      checked.value = true;
      loading.value = false;
    }
  }

  /**
   * Menghapus state autentikasi lokal.
   */
  function clearSession() {
    user.value = null;
    checked.value = true;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("school-portal:session-expired", clearSession);
  }

  return {
    user,
    checked,
    loading,
    isAuthenticated,
    hasRole,
    hasPermission,
    login,
    ensureSession,
    logout,
    clearSession,
  };
});

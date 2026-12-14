import { defineStore } from "pinia";
import { computed, ref } from "vue";
import api from "@/api/client";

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
  const profilePhotoUrl = ref("");
  const profilePhotoVersion = ref("");
  let photoLoadedForUserId = null;

  const isAuthenticated = computed(() => Boolean(user.value));

  function setProfilePhoto(url, version = "") {
    profilePhotoUrl.value = typeof url === "string" ? url : "";
    profilePhotoVersion.value = typeof version === "string" ? version : "";
    if (user.value?.id) photoLoadedForUserId = user.value.id;
  }

  function resetProfilePhoto() {
    profilePhotoUrl.value = "";
    profilePhotoVersion.value = "";
    photoLoadedForUserId = null;
  }

  async function loadProfilePhoto() {
    const currentUser = user.value;
    if (!currentUser?.id || photoLoadedForUserId === currentUser.id) return;
    const isStudent = Boolean(currentUser.student_id) && !currentUser.teacher_id;
    const isTeacher = Boolean(currentUser.teacher_id) && !currentUser.student_id;
    if (!isStudent && !isTeacher) {
      photoLoadedForUserId = currentUser.id;
      return;
    }
    photoLoadedForUserId = currentUser.id;
    try {
      const endpoint = isStudent
        ? `/api/v1/academy/students/${currentUser.student_id}`
        : `/api/v1/academy/teachers/${currentUser.teacher_id}`;
      const response = await api.get(endpoint);
      if (user.value?.id !== currentUser.id) return;
      const data = response.data?.data;
      profilePhotoUrl.value = typeof data?.photo_url === "string" ? data.photo_url : "";
      profilePhotoVersion.value = typeof data?.photo_version === "string" ? data.photo_version : "";
    } catch {
      // Abaikan bila detail profil tidak dapat dimuat di latar belakang
    }
  }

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
    resetProfilePhoto();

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
      resetProfilePhoto();
    }
  }

  /**
   * Menghapus state autentikasi lokal.
   */
  function clearSession() {
    user.value = null;
    checked.value = true;
    resetProfilePhoto();
  }

  if (typeof window !== "undefined") {
    window.addEventListener("school-portal:session-expired", clearSession);
  }

  return {
    user,
    checked,
    loading,
    profilePhotoUrl,
    profilePhotoVersion,
    isAuthenticated,
    hasRole,
    hasPermission,
    setProfilePhoto,
    loadProfilePhoto,
    login,
    ensureSession,
    logout,
    clearSession,
  };
});

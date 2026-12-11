<script setup>
import { computed } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import BaseBreadcrumb from "@/components/common/BaseBreadcrumb.vue";

defineProps({
  title: { type: String, default: "Dashboard" },
  userName: { type: String, default: "Pengguna" },
  initials: { type: String, default: "P" },
  breadcrumbs: { type: Array, default: () => [] },
});

const emit = defineEmits(["open-sidebar", "logout"]);
const auth = useAuthStore();
const roleLabels = {
  student: "Siswa",
  subject_teacher: "Guru Mata Pelajaran",
  homeroom_teacher: "Wali Kelas",
};
const userRole = computed(() => {
  const roles = Array.isArray(auth.user?.roles) ? auth.user.roles : [];
  const labels = roles.map((role) => roleLabels[role]).filter(Boolean);
  return labels.join(" · ") || "Pengguna portal";
});
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <button type="button" class="icon-button mobile-menu" aria-label="Buka navigasi" @click="emit('open-sidebar')">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <span class="brand-mark topbar-brand-mark" aria-hidden="true">S</span>
      <div class="topbar-product-copy">
        <strong>School Portal</strong>
        <BaseBreadcrumb :items="breadcrumbs" />
      </div>
    </div>

    <div class="topbar-user">
      <div class="user-avatar" aria-hidden="true">{{ initials }}</div>
      <div class="user-copy">
        <strong :title="userName">{{ userName }}</strong>
        <span :title="userRole">{{ userRole }}</span>
      </div>
      <button type="button" class="top-logout" aria-label="Keluar dari akun" title="Keluar" @click="emit('logout')">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M21 4v16" /></svg>
        <span>Keluar</span>
      </button>
    </div>
  </header>
</template>

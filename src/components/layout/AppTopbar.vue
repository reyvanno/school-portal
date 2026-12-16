<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { resolveApiUrl } from "@/api/client";
import { useAuthStore } from "@/stores/auth.store";
import BaseBreadcrumb from "@/components/common/BaseBreadcrumb.vue";
import AppNotificationBell from "@/components/layout/AppNotificationBell.vue";

defineProps({
  title: { type: String, default: "Dashboard" },
  userName: { type: String, default: "Pengguna" },
  initials: { type: String, default: "P" },
  breadcrumbs: { type: Array, default: () => [] },
});

const emit = defineEmits(["open-sidebar", "logout"]);
const auth = useAuthStore();
const route = useRoute();
const profileMenuOpen = ref(false);
const notificationBellRef = ref(null);
const avatarFailed = ref(false);
const avatarSrc = computed(() => resolveApiUrl(auth.profilePhotoUrl));
watch(avatarSrc, () => { avatarFailed.value = false; });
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
function closeProfileMenu() { profileMenuOpen.value = false; }
function toggleProfileMenu() {
  profileMenuOpen.value = !profileMenuOpen.value;
  if (profileMenuOpen.value) {
    notificationBellRef.value?.closePanel?.();
  }
}
function handleDocumentClick(event) {
  if (!event.target.closest?.(".topbar-user")) closeProfileMenu();
}
function handleKeydown(event) { if (event.key === "Escape") closeProfileMenu(); }
watch(() => route.fullPath, closeProfileMenu);
onMounted(() => {
  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", handleKeydown);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", handleDocumentClick);
  document.removeEventListener("keydown", handleKeydown);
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

    <div class="topbar-right">
      <AppNotificationBell ref="notificationBellRef" @open="closeProfileMenu" />

      <div class="topbar-user">
        <button type="button" class="topbar-user__trigger" :aria-expanded="profileMenuOpen" aria-haspopup="menu" @click="toggleProfileMenu">
        <div class="user-avatar" aria-hidden="true">
          <img
            v-if="avatarSrc && !avatarFailed"
            :key="auth.profilePhotoVersion || avatarSrc"
            :src="avatarSrc"
            alt=""
            class="user-avatar__img"
            referrerpolicy="no-referrer"
            @error="avatarFailed = true"
          />
          <span v-else>{{ initials }}</span>
        </div>
        <div class="user-copy">
          <strong :title="userName">{{ userName }}</strong>
          <span :title="userRole">{{ userRole }}</span>
        </div>
        <svg class="topbar-user__chevron" :class="{ 'topbar-user__chevron--open': profileMenuOpen }" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
        </button>
        <div v-if="profileMenuOpen" class="topbar-user__menu" role="menu">
          <RouterLink :to="{ name: 'profile' }" role="menuitem" @click="closeProfileMenu">Profil Saya</RouterLink>
          <button type="button" role="menuitem" @click="closeProfileMenu(); emit('logout')">Keluar</button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar-right{display:flex;align-items:center;gap:12px;flex-shrink:0}.topbar-user{position:relative}.user-avatar{overflow:hidden}.user-avatar__img{width:100%;height:100%;object-fit:cover;display:block}.topbar-user__trigger{display:flex;align-items:center;gap:10px;padding:4px;border:0;border-radius:10px;background:transparent;color:inherit;text-align:left;cursor:pointer}.topbar-user__trigger:hover{background:#f4f6fa}.topbar-user__trigger:focus-visible,.topbar-user__menu a:focus-visible,.topbar-user__menu button:focus-visible{outline:3px solid #9bb5ff;outline-offset:2px}.topbar-user__chevron{width:15px;height:15px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}.topbar-user__chevron--open{transform:rotate(180deg)}.topbar-user__menu{position:absolute;z-index:30;top:calc(100% + 9px);right:0;display:grid;min-width:170px;padding:6px;border:1px solid #e5eaf1;border-radius:11px;background:#fff;box-shadow:0 12px 32px #16243b1c}.topbar-user__menu a,.topbar-user__menu button{display:block;padding:10px 11px;border:0;border-radius:7px;background:transparent;color:#263654;font:inherit;font-size:12px;text-align:left;text-decoration:none;cursor:pointer}.topbar-user__menu a:hover,.topbar-user__menu button:hover{background:#f3f6fb}.topbar-user__menu button{color:#b42318}@media(max-width:760px){.topbar-right{gap:8px}}@media(prefers-reduced-motion:reduce){.topbar-user__chevron{transition:none}}
</style>

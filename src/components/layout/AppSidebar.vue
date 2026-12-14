<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { resolveApiUrl } from "@/api/client";
import { useAuthStore } from "@/stores/auth.store";
import { navigation } from "@/config/navigation";
import AppNavIcon from "./AppNavIcon.vue";

const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(["close", "logout"]);
const route = useRoute();
const auth = useAuthStore();
const expandedGroups = ref({});
const profileName = computed(() => auth.user?.name || auth.user?.display_name || "Pengguna");
const profileInitials = computed(() => profileName.value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "SP");
const profileRole = computed(() => auth.hasRole("student") ? "Siswa" : auth.hasRole("subject_teacher") ? "Guru Mata Pelajaran" : auth.hasRole("homeroom_teacher") ? "Wali Kelas" : "Pengguna portal");
const avatarFailed = ref(false);
const avatarSrc = computed(() => resolveApiUrl(auth.profilePhotoUrl));
watch(avatarSrc, () => { avatarFailed.value = false; });

function itemLabel(item) {
  if (item.path === "/profile") {
    if (auth.hasRole("student")) return "Profil Siswa";
    if (auth.hasRole("subject_teacher")) return "Profil Guru";
    if (auth.hasRole("homeroom_teacher")) return "Profil Wali Kelas";
  }
  return item.label;
}

function canAccess(item) {
  return auth.isAuthenticated && (!Array.isArray(item.allowedRoles) || item.allowedRoles.length === 0 ||
    item.allowedRoles.some((role) => auth.hasRole(role)));
}

const menuItems = computed(() => navigation.reduce((visible, item) => {
  if (Array.isArray(item.children)) {
    const children = item.children.filter(canAccess).map((child) => ({ ...child, label: itemLabel(child) }));
    if (children.length || (item.path && canAccess(item))) {
      visible.push({ ...item, label: itemLabel(item), children });
    }
  } else if (canAccess(item)) visible.push({ ...item, label: itemLabel(item) });
  return visible;
}, []));

function isItemActive(item) {
  const pathIsActive = Boolean(item.path && route.path === item.path) || item.activeRouteNames?.includes(route.name);
  return pathIsActive || item.children?.some(isItemActive) || false;
}

function groupId(item) {
  return `nav-group-${item.label.replaceAll(" ", "-").toLowerCase()}`;
}

function isGroupOpen(item) {
  const id = groupId(item);
  // Read the key directly so Vue tracks missing keys too. Object.hasOwn does
  // not register a reactive dependency when the group has not been toggled yet.
  const expanded = expandedGroups.value[id];
  return typeof expanded === "boolean" ? expanded : isItemActive(item);
}

function toggleGroup(item) {
  const id = groupId(item);
  expandedGroups.value[id] = !isGroupOpen(item);
}

function navigateSidebarLink(event, navigate) {
  const result = navigate(event);
  const modifiedClick = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
  if (!modifiedClick) {
    if (result && typeof result.then === "function") result.then(() => emit("close"), () => emit("close"));
    else emit("close");
  }
  return result;
}

watch(() => route.fullPath, () => {
  menuItems.value.forEach((item) => {
    if (item.children?.length && isItemActive(item)) {
      expandedGroups.value[groupId(item)] = true;
    }
  });
  if (props.open) emit("close");
});

function handleKeydown(event) {
  if (event.key === "Escape" && props.open) emit("close");
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));
</script>

<template>
  <button v-if="open" class="sidebar-overlay" type="button" aria-label="Tutup navigasi" @click.stop="emit('close')"></button>

  <aside class="sidebar" :class="{ 'sidebar--open': open }" aria-label="Navigasi School Portal">
    <div class="sidebar-brand">
      <span class="brand-mark" aria-hidden="true">S</span>
      <span class="sidebar-brand-copy"><strong>School Portal</strong><small>Portal Sekolah Digital</small></span>
      <button type="button" class="icon-button sidebar-close" aria-label="Tutup menu" @click="emit('close')">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </div>

    <div class="nav-caption">MENU UTAMA</div>
    <nav class="side-nav" aria-label="Menu utama">
      <template v-for="item in menuItems" :key="item.label">
        <RouterLink
          v-if="item.path && (!Array.isArray(item.children) || item.children.length === 0)"
          :to="item.path"
          custom
          v-slot="{ href, navigate }"
        >
          <a
            :href="href"
            class="side-link"
            :class="{ 'side-link--active': isItemActive(item) }"
            :aria-current="isItemActive(item) ? 'page' : undefined"
            @click="navigateSidebarLink($event, navigate)"
          >
            <span class="side-icon" aria-hidden="true"><AppNavIcon :name="item.icon" /></span><span>{{ item.label }}</span>
          </a>
        </RouterLink>

        <section v-else-if="item.children?.length" class="side-nav-group">
          <div class="side-nav-group__header">
            <button
              type="button"
              class="side-link side-nav-group__toggle"
              :class="{ 'side-link--active': isItemActive(item) }"
              :aria-expanded="isGroupOpen(item)"
              :aria-controls="groupId(item)"
              @click.stop="toggleGroup(item)"
            >
              <span class="side-icon" aria-hidden="true"><AppNavIcon :name="item.icon" /></span>
              <span class="side-nav-group__label">{{ item.label }}</span>
              <svg class="side-chevron" :class="{ 'side-chevron--open': isGroupOpen(item) }" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
            </button>
          </div>
          <Transition name="nav-group">
            <div v-show="isGroupOpen(item)" :id="groupId(item)" class="side-nav-group__items">
              <RouterLink
                v-for="child in item.children"
                :key="child.path"
                :to="child.path"
                custom
                v-slot="{ href, navigate }"
              >
                <a
                  :href="href"
                  class="side-link side-nav-child"
                  :class="{ 'side-link--active': isItemActive(child) }"
                  :aria-current="isItemActive(child) ? 'page' : undefined"
                  @click="navigateSidebarLink($event, navigate)"
                >
                  <span class="side-icon" aria-hidden="true"><AppNavIcon :name="child.icon" /></span><span>{{ child.label }}</span>
                </a>
              </RouterLink>
            </div>
          </Transition>
        </section>
      </template>
    </nav>

    <div class="sidebar-bottom">
      <RouterLink class="sidebar-profile" :class="{ 'side-link--active': route.path === '/profile' }" :aria-current="route.path === '/profile' ? 'page' : undefined" :to="{ name: 'profile' }" @click="emit('close')">
        <span class="sidebar-profile__avatar" aria-hidden="true">
          <img
            v-if="avatarSrc && !avatarFailed"
            :key="auth.profilePhotoVersion || avatarSrc"
            :src="avatarSrc"
            alt=""
            class="sidebar-profile__avatar-img"
            referrerpolicy="no-referrer"
            @error="avatarFailed = true"
          />
          <span v-else>{{ profileInitials }}</span>
        </span>
        <span class="sidebar-profile__copy"><strong>{{ profileName }}</strong><small>{{ profileRole }}</small></span>
        <span class="sidebar-profile__arrow" aria-hidden="true">›</span>
      </RouterLink>
      <button class="side-link logout-link" type="button" @click="emit('logout')">
        <span class="side-icon" aria-hidden="true"><AppNavIcon name="logout" /></span><span>Keluar</span>
      </button>
    </div>
  </aside>
</template>



<style scoped>
.side-nav-group__toggle{width:100%;justify-content:flex-start;text-align:left;cursor:pointer}.side-nav-group__toggle .side-nav-group__label{flex:1;min-width:0}.side-chevron{width:16px;height:16px;flex:0 0 16px;margin-left:auto;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .18s}.side-chevron--open{transform:rotate(180deg)}.side-nav-group__items{display:grid;gap:3px;padding:4px 0 7px}.side-nav-child{min-height:39px;margin-left:13px;padding-left:11px;font-size:11px}.sidebar-close svg{width:17px;height:17px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}.side-link:focus-visible,.sidebar-profile:focus-visible{outline:3px solid #a9c0ff;outline-offset:2px}
.sidebar-profile{display:flex;align-items:center;gap:10px;margin:0 2px 9px;padding:10px 9px;border:1px solid #ffffff1c;border-radius:11px;color:#fff;text-decoration:none}.sidebar-profile:hover{background:#ffffff0c}.sidebar-profile__avatar{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border-radius:50%;background:#315fe8;color:#fff;font-size:11px;font-weight:800;overflow:hidden}.sidebar-profile__avatar-img{width:100%;height:100%;object-fit:cover;display:block}.sidebar-profile__copy{display:grid;min-width:0;gap:3px}.sidebar-profile__copy strong,.sidebar-profile__copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sidebar-profile__copy strong{font-size:11px}.sidebar-profile__copy small{color:#a9bad8;font-size:9px}.sidebar-profile__arrow{margin-left:auto;color:#a9bad8;font-size:21px}
.nav-group-enter-active,.nav-group-leave-active{transition:opacity .16s ease,transform .16s ease}.nav-group-enter-from,.nav-group-leave-to{opacity:0;transform:translateY(-4px)}
@media(prefers-reduced-motion:reduce){.nav-group-enter-active,.nav-group-leave-active{transition:none}}
</style>

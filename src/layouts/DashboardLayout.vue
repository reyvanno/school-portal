
<script setup>
import { ref, computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'
import { useNotificationsStore } from '../stores/notifications.store'
import { useToastStore } from '../stores/toast.store'
import { navigation } from '../config/navigation'

import AppSidebar from '../components/layout/AppSidebar.vue'
import AppTopbar from '../components/layout/AppTopbar.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const notifications = useNotificationsStore()
const toast = useToastStore()

const sidebarOpen = ref(false)
let notifPollTimer = null

const userName = computed(() => {
  const user = auth.user

  return (
    user?.name ||
    user?.display_name ||
    user?.login ||
    'Pengguna'
  )
})

const initials = computed(() => {
  return userName.value
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
})

const pageTitle = computed(() => {
  return route.meta.title || 'Dashboard'
})

const breadcrumbs = computed(() => {
  const entries = navigation.flatMap((group) =>
    Array.isArray(group.children)
      ? group.children.map((item) => ({ ...item, groupLabel: group.label }))
      : [{ ...group, groupLabel: null }],
  )
  const currentEntry = entries
    .filter((item) => item.path && (route.path === item.path || route.path.startsWith(`${item.path}/`)))
    .sort((left, right) => right.path.length - left.path.length)[0]
  const crumbs = [{ label: 'Beranda', to: '/dashboard' }]

  if (currentEntry?.groupLabel) crumbs.push({ label: currentEntry.groupLabel })
  if (currentEntry?.path && route.path !== currentEntry.path) {
    crumbs.push({ label: currentEntry.label, to: currentEntry.path })
  }
  const currentLabel = route.name === 'dashboard'
    ? 'Dashboard Utama'
    : pageTitle.value || currentEntry?.label || 'Halaman'
  if (crumbs.at(-1)?.label !== currentLabel) crumbs.push({ label: currentLabel })
  return crumbs
})

function openSidebar() {
  sidebarOpen.value = true
}

function closeSidebar() {
  sidebarOpen.value = false
}

onMounted(() => {
  if (auth.isAuthenticated) {
    auth.loadProfilePhoto()
    notifications.refreshNotifications()
    notifPollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && auth.isAuthenticated) {
        notifications.refreshNotifications({ force: true })
      }
    }, 3 * 60 * 1000)
  }
})

onBeforeUnmount(() => {
  if (notifPollTimer) {
    window.clearInterval(notifPollTimer)
    notifPollTimer = null
  }
})

async function handleLogout() {
  try {
    await auth.logout()
    notifications.resetStore()
    toast.success('Logout berhasil.')
    await router.replace({ name: 'login' })
  } catch (error) {
    auth.clearSession()
    notifications.resetStore()
    toast.warning('Sesi lokal diakhiri. Server tidak mengonfirmasi logout.')
    await router.replace({ name: 'login' })
  }
}
</script>

<template>
  <div class="dashboard-shell">
    <AppSidebar
      :open="sidebarOpen"
      @close="closeSidebar"
      @logout="handleLogout"
    />

    <div class="dashboard-main">
      <AppTopbar
        :title="pageTitle"
        :user-name="userName"
        :initials="initials"
        :breadcrumbs="breadcrumbs"
        @open-sidebar="openSidebar"
        @logout="handleLogout"
      />

      <main class="dashboard-content">
        <slot />
      </main>

      <footer class="dashboard-footer">
        © {{ new Date().getFullYear() }}
        School Portal · Portal Sekolah Digital
      </footer>
    </div>
  </div>
</template>
